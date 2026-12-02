/**
 * Tarifas. Equivale a TarifaController. Solo consulta y actualización;
 * Sistema no expone alta ni baja para el agente.
 */
const { app } = require('@azure/functions');
const { callSistema, httpResult, pickQuery, readJson, AGENT_QUERY_COMMON } = require('../sistemaClient');

/**
 * Lista tarifas.
 * Laravel: GET /tarifas
 */
app.http('listTariffs', {
    methods: ['GET'],
    authLevel: 'anonymous',
    route: 'tariffs',
    handler: async (request, context) => {
        context.log('listTariffs');
        const result = await callSistema({
            method: 'GET',
            path: '/tarifas',
            query: pickQuery(request, ['tarifa', 'tipo_tarifa_id', ...AGENT_QUERY_COMMON]),
        });
        return httpResult(result);
    },
});

/**
 * Detalle de una tarifa.
 * Laravel: GET /tarifas/{id}
 */
app.http('getTariff', {
    methods: ['GET'],
    authLevel: 'anonymous',
    route: 'tariffs/{id}',
    handler: async (request, context) => {
        context.log('getTariff');
        const result = await callSistema({
            method: 'GET',
            path: `/tarifas/${request.params.id}`,
        });
        return httpResult(result);
    },
});

/**
 * Actualiza una tarifa por id o por buscar_tarifa sin id.
 * Laravel: PUT|PATCH /tarifas/{id?}
 */
app.http('updateTariff', {
    methods: ['PUT', 'PATCH'],
    authLevel: 'anonymous',
    route: 'tariffs/{id?}',
    handler: async (request, context) => {
        context.log('updateTariff');
        const id = request.params.id;
        const result = await callSistema({
            method: 'PUT',
            path: id ? `/tarifas/${id}` : '/tarifas',
            body: await readJson(request),
        });
        return httpResult(result);
    },
});
