/**
 * Activities del workflow de cierre de cotización.
 * Cada activity reenvía al API Laravel /api/v1/agent/cotizaciones.
 */
const df = require('durable-functions');
const { callSistema } = require('../sistemaClient');

/**
 * @param {{ status: number, body: object|null }} result
 * @param {string} step
 */
function assertSistemaOk(result, step) {
    const body = result.body;
    const okHttp = result.status >= 200 && result.status < 300;
    const okPayload = body && body.success === true;

    if (!okHttp || !okPayload) {
        const message =
            (body && (body.message || JSON.stringify(body.errors || body))) ||
            `HTTP ${result.status}`;
        throw new Error(`[${step}] ${message}`);
    }

    return body;
}

df.app.activity('finalizeQuoteActivity', {
    handler: async (input, context) => {
        const quoteId = input?.quoteId;
        context.log(`finalizeQuoteActivity quoteId=${quoteId}`);
        const result = await callSistema({
            method: 'POST',
            path: `/cotizaciones/${quoteId}/finalizar`,
        });
        return assertSistemaOk(result, 'finalize');
    },
});

df.app.activity('generatePdfActivity', {
    handler: async (input, context) => {
        const quoteId = input?.quoteId;
        context.log(`generatePdfActivity quoteId=${quoteId}`);
        const result = await callSistema({
            method: 'POST',
            path: `/cotizaciones/${quoteId}/pdf`,
        });
        return assertSistemaOk(result, 'pdf');
    },
});

df.app.activity('sendEmailActivity', {
    handler: async (input, context) => {
        const quoteId = input?.quoteId;
        context.log(`sendEmailActivity quoteId=${quoteId}`);
        const result = await callSistema({
            method: 'POST',
            path: `/cotizaciones/${quoteId}/enviar-correo`,
        });
        return assertSistemaOk(result, 'email');
    },
});
