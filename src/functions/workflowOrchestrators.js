/**
 * Orchestrator Durable: finalizar → PDF → correo.
 * Las activities se registran en workflowActivities.js (cargado por el host).
 */
const df = require('durable-functions');

/** Reintentos para PDF (fallos transitorios / cold start). */
const PDF_RETRY = new df.RetryOptions(5000, 3);
PDF_RETRY.backoffCoefficient = 2;
PDF_RETRY.maxRetryIntervalInMilliseconds = 30000;

/**
 * Correo: máximo 2 intentos para limitar reenvíos duplicados.
 */
const EMAIL_RETRY = new df.RetryOptions(5000, 2);
EMAIL_RETRY.backoffCoefficient = 2;

df.app.orchestration('closeQuoteOrchestrator', function* (context) {
    const input = context.df.getInput() || {};
    const quoteId = input.quoteId;

    if (!quoteId) {
        throw new Error('quoteId es requerido');
    }

    context.log(`closeQuoteOrchestrator start quoteId=${quoteId}`);

    const finalize = yield context.df.callActivity('finalizeQuoteActivity', { quoteId });
    const pdf = yield context.df.callActivityWithRetry('generatePdfActivity', PDF_RETRY, {
        quoteId,
    });
    const email = yield context.df.callActivityWithRetry('sendEmailActivity', EMAIL_RETRY, {
        quoteId,
    });

    return {
        quoteId,
        finalize,
        pdf,
        email,
    };
});
