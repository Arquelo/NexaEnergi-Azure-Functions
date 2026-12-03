/**
 * HTTP starter: inicia closeQuoteOrchestrator y espera hasta ~45s.
 * Si no termina, responde 202 con instanceId para consultar status.
 */
const df = require('durable-functions');
const { observableResult } = require('../sistemaClient');

const WAIT_MS = 45000;
const POLL_MS = 2000;
const TERMINAL = new Set(['Completed', 'Failed', 'Terminated', 'Canceled']);

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function workflowEnvelope({ success, message, statusCode, instanceId, runtimeStatus, output, error }) {
    return observableResult({
        status: statusCode,
        body: {
            success,
            message,
            data: {
                instanceId,
                runtimeStatus,
                output: output ?? null,
                error: error ?? null,
            },
        },
    });
}

df.app.client.http('startCloseQuoteWorkflow', {
    methods: ['POST'],
    authLevel: 'anonymous',
    route: 'workflows/quotes/{id}/close',
    handler: async (request, client, context) => {
        const quoteId = Number(request.params.id);
        if (!Number.isInteger(quoteId) || quoteId < 1) {
            return workflowEnvelope({
                success: false,
                message: 'id de cotización inválido',
                statusCode: 400,
                instanceId: null,
                runtimeStatus: null,
            });
        }

        const instanceId = await client.startNew('closeQuoteOrchestrator', {
            input: { quoteId },
        });
        context.log(`Started closeQuoteOrchestrator instanceId=${instanceId} quoteId=${quoteId}`);

        const deadline = Date.now() + WAIT_MS;
        let status = await client.getStatus(instanceId);

        while (!TERMINAL.has(String(status.runtimeStatus)) && Date.now() < deadline) {
            await sleep(POLL_MS);
            status = await client.getStatus(instanceId);
        }

        const runtimeStatus = String(status.runtimeStatus);

        if (runtimeStatus === 'Completed') {
            return workflowEnvelope({
                success: true,
                message: 'Cierre de cotización completado (finalizar + PDF + correo)',
                statusCode: 200,
                instanceId,
                runtimeStatus,
                output: status.output ?? null,
            });
        }

        if (runtimeStatus === 'Failed' || runtimeStatus === 'Terminated' || runtimeStatus === 'Canceled') {
            return workflowEnvelope({
                success: false,
                message: `No se pudo completar el workflow (${runtimeStatus}).`,
                statusCode: 500,
                instanceId,
                runtimeStatus,
                output: status.output ?? null,
                error: status.output ?? status.failureDetails ?? runtimeStatus,
            });
        }

        return workflowEnvelope({
            success: true,
            message: 'Workflow en progreso. Consulta obtener_estado_workflow con instanceId.',
            statusCode: 202,
            instanceId,
            runtimeStatus,
            output: status.output ?? null,
        });
    },
});
