/**
 * Servicios. Equivale a ServiciosController. Solo consulta.
 */
const { app } = require('@azure/functions');
const { callSistema, httpResult, pickQuery, AGENT_QUERY_COMMON } = require('../sistemaClient');

/**
 * Lista servicios.
 * Laravel: GET /servicios
 */
app.http('listServices', {
    methods: ['GET'],
    authLevel: 'anonymous',
    route: 'services',
    handler: async (request, context) => {
        context.log('listServices');
        const result = await callSistema({
            method: 'GET',
            path: '/servicios',
            query: pickQuery(request, ['servicio', 'descripcion', ...AGENT_QUERY_COMMON]),
        });
        return httpResult(result);
    },
});

/**
 * Detalle de un servicio.
 * Laravel: GET /servicios/{id}
 */
app.http('getService', {
    methods: ['GET'],
    authLevel: 'anonymous',
    route: 'services/{id}',
    handler: async (request, context) => {
        context.log('getService');
        const result = await callSistema({
            method: 'GET',
            path: `/servicios/${request.params.id}`,
        });
        return httpResult(result);
    },
});
