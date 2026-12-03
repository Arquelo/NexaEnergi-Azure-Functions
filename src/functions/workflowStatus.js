/**
 * Consulta el estado de una instancia Durable.
 */
const df = require('durable-functions');

df.app.client.http('getWorkflowStatus', {
    methods: ['GET'],
    authLevel: 'anonymous',
    route: 'workflows/instances/{instanceId}',
    handler: async (request, client, context) => {
        const instanceId = request.params.instanceId;
        if (!instanceId) {
            return {
                status: 400,
                jsonBody: {
                    success: false,
                    message: 'instanceId es requerido',
                    errors: null,
                },
            };
        }

        context.log(`getWorkflowStatus instanceId=${instanceId}`);
        const status = await client.getStatus(instanceId);

        if (!status || status.runtimeStatus == null) {
            return {
                status: 404,
                jsonBody: {
                    success: false,
                    message: 'Instancia de workflow no encontrada',
                    errors: null,
                },
            };
        }

        const runtimeStatus = String(status.runtimeStatus);
        const done = runtimeStatus === 'Completed';
        const failed = ['Failed', 'Terminated', 'Canceled'].includes(runtimeStatus);

        return {
            status: failed ? 500 : done ? 200 : 202,
            jsonBody: {
                success: !failed,
                message: done
                    ? 'Workflow completado'
                    : failed
                      ? `Workflow ${runtimeStatus}`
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
        };
    },
});
