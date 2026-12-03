/**
 * Consulta el estado de una instancia Durable.
 */
const df = require('durable-functions');
const { observableResult } = require('../sistemaClient');

df.app.client.http('getWorkflowStatus', {
    methods: ['GET'],
    authLevel: 'anonymous',
    route: 'workflows/instances/{instanceId}',
    handler: async (request, client, context) => {
        const instanceId = request.params.instanceId;
        if (!instanceId) {
            return observableResult({
                status: 400,
                body: {
                    success: false,
                    message: 'instanceId es requerido',
                    errors: null,
                },
            });
        }

        context.log(`getWorkflowStatus instanceId=${instanceId}`);
        const status = await client.getStatus(instanceId);

        if (!status || status.runtimeStatus == null) {
            return observableResult({
                status: 404,
                body: {
                    success: false,
                    message: 'No se encontró un workflow con esas características.',
                    errors: null,
                },
            });
        }

        const runtimeStatus = String(status.runtimeStatus);
        const done = runtimeStatus === 'Completed';
        const failed = ['Failed', 'Terminated', 'Canceled'].includes(runtimeStatus);

        return observableResult({
            status: failed ? 500 : done ? 200 : 202,
            body: {
                success: !failed,
                message: done
                    ? 'Workflow completado'
                    : failed
                      ? `No se pudo completar el workflow (${runtimeStatus}).`
                      : `Workflow en estado ${runtimeStatus}`,
                data: {
                    instanceId,
                    runtimeStatus,
                    createdTime: status.createdTime ?? null,
                    lastUpdatedTime: status.lastUpdatedTime ?? null,
                    output: status.output ?? null,
                    error: failed ? status.output ?? status.failureDetails ?? runtimeStatus : null,
                },
            },
        });
    },
});
