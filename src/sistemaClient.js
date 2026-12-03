/**
 * Cliente HTTP hacia el API de agentes de Sistema (Laravel).
 *
 * SISTEMA_API_URL: origen del sitio, por ejemplo https://nexaenergi-production.up.railway.app
 * Las rutas de los controladores viven en /api/v1/agent y se agregan aquí.
 * SISTEMA_API_TOKEN: token Sanctum que exige ese grupo de rutas.
 */

function getConfig() {
    const origin = (process.env.SISTEMA_API_URL || '').replace(/\/$/, '');
    const token = process.env.SISTEMA_API_TOKEN || '';
    if (!origin) {
        return { baseUrl: '', token };
    }
    const baseUrl = origin.endsWith('/api/v1/agent') ? origin : `${origin}/api/v1/agent`;
    return { baseUrl, token };
}

/** Params comunes de paginación/orden/fechas del API de agentes. */
const AGENT_QUERY_COMMON = [
    'limit',
    'sort_by',
    'sort_dir',
    'created_at_from',
    'created_at_to',
    'updated_at_from',
    'updated_at_to',
];

/**
 * Copia solo los query params que el controlador de ese dominio usa como filtro.
 * @param {import('@azure/functions').HttpRequest} request
 * @param {string[]} keys
 */
function pickQuery(request, keys) {
    const query = {};
    for (const key of keys) {
        const value = request.query.get(key);
        if (value) {
            query[key] = value;
        }
    }
    return query;
}

/**
 * Lee el JSON del body. Un body vacío o inválido se trata como objeto vacío
 * para que Laravel responda la validación.
 * @param {import('@azure/functions').HttpRequest} request
 */
async function readJson(request) {
    try {
        const body = await request.json();
        return body && typeof body === 'object' ? body : {};
    } catch {
        return {};
    }
}

/**
 * Ejecuta la llamada al controlador de Sistema y devuelve status + JSON.
 * @param {{ method: string, path: string, query?: Record<string, string>, body?: object }} options
 */
async function callSistema({ method, path, query, body }) {
    const { baseUrl, token } = getConfig();

    if (!baseUrl || !token) {
        return {
            status: 500,
            body: {
                success: false,
                message: 'Configura SISTEMA_API_URL y SISTEMA_API_TOKEN para llamar al API de Sistema.',
            },
        };
    }

    const url = new URL(`${baseUrl}${path.startsWith('/') ? path : `/${path}`}`);
    for (const [key, value] of Object.entries(query || {})) {
        if (value !== undefined && value !== null && value !== '') {
            url.searchParams.set(key, String(value));
        }
    }

    try {
        const response = await fetch(url, {
            method,
            headers: {
                Accept: 'application/json',
                Authorization: `Bearer ${token}`,
                ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
            },
            body: body !== undefined ? JSON.stringify(body) : undefined,
        });

        const text = await response.text();
        let payload = null;
        if (text) {
            try {
                payload = JSON.parse(text);
            } catch {
                payload = { success: false, message: text };
            }
        }

        return { status: response.status, body: payload };
    } catch (error) {
        return {
            status: 502,
            body: {
                success: false,
                message: 'No se pudo contactar el API de Sistema.',
                errors: error.message,
            },
        };
    }
}

const MODEL_LABELS = {
    Cliente: 'cliente',
    Producto: 'producto',
    Tarifa: 'tarifa',
    Servicio: 'servicio',
    Cotizacion: 'cotización',
};

/**
 * Traduce mensajes de framework a una frase que el modelo puede decirle al usuario.
 * @param {unknown} message
 * @param {number} status
 */
function humanizeMessage(message, status) {
    const text = typeof message === 'string' ? message.trim() : '';
    const modelMatch = text.match(/No query results for model \[([^\]]+)\]\s*(.*)$/);
    if (modelMatch) {
        const base = modelMatch[1].split('\\').pop();
        const label = MODEL_LABELS[base] || 'registro';
        const id = (modelMatch[2] || '').trim();
        return id
            ? `No se encontró un ${label} con esas características (id ${id}).`
            : `No se encontró un ${label} con esas características.`;
    }

    if (
        !text ||
        text.startsWith('The route ') ||
        text.includes('could not be found') ||
        text.includes('SQLSTATE') ||
        text.includes('SQL:')
    ) {
        return defaultMessage(status);
    }

    return text;
}

function defaultMessage(status) {
    if (status === 404) {
        return 'No se encontró un registro con esas características.';
    }
    if (status === 401 || status === 403) {
        return 'No se pudo autorizar la operación.';
    }
    if (status === 422) {
        return 'Error de validación.';
    }
    if (status === 409) {
        return 'La operación entra en conflicto con el estado actual.';
    }
    if (status >= 500) {
        return 'No se pudo completar la operación en el sistema.';
    }
    return 'No se pudo completar la operación.';
}

/**
 * Foundry trata un HTTP 4xx/5xx como tool fallida y el modelo no lee el JSON.
 * Los errores de negocio salen en HTTP 200 con success=false para que los explique.
 * El 202 de un workflow en progreso se conserva.
 * @param {{ status?: number, body?: unknown, jsonBody?: unknown }} result
 */
function observableResult(result) {
    const status = Number(result.status) || 500;
    const body = result.body !== undefined ? result.body : result.jsonBody;

    if (status === 202 || (status >= 200 && status < 300)) {
        return { status, jsonBody: body };
    }

    const source = body && typeof body === 'object' ? body : {};
    const rawMessage = typeof source.message === 'string' ? source.message : typeof body === 'string' ? body : '';

    return {
        status: 200,
        jsonBody: {
            success: false,
            message: humanizeMessage(rawMessage, status),
            ...(source.data !== undefined ? { data: source.data } : {}),
            errors: source.errors !== undefined ? source.errors : null,
            http_status: status,
        },
    };
}

function httpResult(result) {
    return observableResult(result);
}

module.exports = {
    callSistema,
    httpResult,
    observableResult,
    pickQuery,
    readJson,
    AGENT_QUERY_COMMON,
};
