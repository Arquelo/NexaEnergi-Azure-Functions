/**
 * Cotizaciones. Equivale a CotizacionController.
 * Cada función reenvía al API Laravel /api/v1/agent/cotizaciones.
 */
const { app } = require('@azure/functions');
const { callSistema, httpResult, pickQuery, readJson, AGENT_QUERY_COMMON } = require('../sistemaClient');

/**
 * Lista cotizaciones.
 * Laravel: GET /cotizaciones
 */
app.http('listQuotes', {
    methods: ['GET'],
    authLevel: 'anonymous',
    route: 'quotes',
    handler: async (request, context) => {
        context.log('listQuotes');
        const result = await callSistema({
            method: 'GET',
            path: '/cotizaciones',
            query: pickQuery(request, [
                'cliente_id',
                'status_id',
                'numero_servicio',
                ...AGENT_QUERY_COMMON,
            ]),
        });
        return httpResult(result);
    },
});

/**
 * Detalle de una cotización.
 * Laravel: GET /cotizaciones/{id}
 */
app.http('getQuote', {
    methods: ['GET'],
    authLevel: 'anonymous',
    route: 'quotes/{id}',
    handler: async (request, context) => {
        context.log('getQuote');
        const result = await callSistema({
            method: 'GET',
            path: `/cotizaciones/${request.params.id}`,
        });
        return httpResult(result);
    },
});

/**
 * Crea una cotización (admite buscar_cliente_* / buscar_tarifa).
 * Laravel: POST /cotizaciones
 */
app.http('createQuote', {
    methods: ['POST'],
    authLevel: 'anonymous',
    route: 'quotes',
    handler: async (request, context) => {
        context.log('createQuote');
        const result = await callSistema({
            method: 'POST',
            path: '/cotizaciones',
            body: await readJson(request),
        });
        return httpResult(result);
    },
});

/**
 * Actualiza cabecera por id o por buscar_* sin id.
 * Laravel: PUT|PATCH /cotizaciones/{id?}
 */
app.http('updateQuote', {
    methods: ['PUT', 'PATCH'],
    authLevel: 'anonymous',
    route: 'quotes/{id?}',
    handler: async (request, context) => {
        context.log('updateQuote');
        const id = request.params.id;
        const result = await callSistema({
            method: 'PUT',
            path: id ? `/cotizaciones/${id}` : '/cotizaciones',
            body: await readJson(request),
        });
        return httpResult(result);
    },
});

/**
 * Registra el panel (producto_id o buscar_producto).
 * Laravel: POST /cotizaciones/{id}/panel
 */
app.http('registerQuotePanel', {
    methods: ['POST'],
    authLevel: 'anonymous',
    route: 'quotes/{id}/panel',
    handler: async (request, context) => {
        context.log('registerQuotePanel');
        const result = await callSistema({
            method: 'POST',
            path: `/cotizaciones/${request.params.id}/panel`,
            body: await readJson(request),
        });
        return httpResult(result);
    },
});

/**
 * Registra el inversor (producto_id o buscar_producto).
 * Laravel: POST /cotizaciones/{id}/inversor
 */
app.http('registerQuoteInverter', {
    methods: ['POST'],
    authLevel: 'anonymous',
    route: 'quotes/{id}/inverter',
    handler: async (request, context) => {
        context.log('registerQuoteInverter');
        const result = await callSistema({
            method: 'POST',
            path: `/cotizaciones/${request.params.id}/inversor`,
            body: await readJson(request),
        });
        return httpResult(result);
    },
});

/**
 * Finaliza cotización.
 * Laravel: POST /cotizaciones/{id}/finalizar
 */
app.http('finalizeQuote', {
    methods: ['POST'],
    authLevel: 'anonymous',
    route: 'quotes/{id}/finalize',
    handler: async (request, context) => {
        context.log('finalizeQuote');
        const result = await callSistema({
            method: 'POST',
            path: `/cotizaciones/${request.params.id}/finalizar`,
        });
        return httpResult(result);
    },
});

/**
 * Genera PDF.
 * Laravel: POST /cotizaciones/{id}/pdf
 */
app.http('generateQuotePdf', {
    methods: ['POST'],
    authLevel: 'anonymous',
    route: 'quotes/{id}/pdf',
    handler: async (request, context) => {
        context.log('generateQuotePdf');
        const result = await callSistema({
            method: 'POST',
            path: `/cotizaciones/${request.params.id}/pdf`,
        });
        return httpResult(result);
    },
});

/**
 * Envía correo.
 * Laravel: POST /cotizaciones/{id}/enviar-correo
 */
app.http('sendQuoteEmail', {
    methods: ['POST'],
    authLevel: 'anonymous',
    route: 'quotes/{id}/email',
    handler: async (request, context) => {
        context.log('sendQuoteEmail');
        const result = await callSistema({
            method: 'POST',
            path: `/cotizaciones/${request.params.id}/enviar-correo`,
        });
        return httpResult(result);
    },
});
