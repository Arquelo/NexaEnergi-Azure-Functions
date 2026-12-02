/**
 * Clientes. Equivale a ClienteController (catálogo cot_clientes).
 * El agente llama estas rutas; cada una reenvía al API Laravel /api/v1/agent/clientes.
 */
const { app } = require('@azure/functions');
const { callSistema, httpResult, pickQuery, readJson, AGENT_QUERY_COMMON } = require('../sistemaClient');

/**
 * Lista clientes.
 * Filtros: nombre, correo, telefono, servicio_cfe + limit/sort/fechas.
 * Laravel: GET /clientes
 */
app.http('listClients', {
    methods: ['GET'],
    authLevel: 'anonymous',
    route: 'clients',
    handler: async (request, context) => {
        context.log('listClients');
        const result = await callSistema({
            method: 'GET',
            path: '/clientes',
            query: pickQuery(request, [
                'nombre',
                'correo',
                'telefono',
                'servicio_cfe',
                ...AGENT_QUERY_COMMON,
            ]),
        });
        return httpResult(result);
    },
});

/**
 * Detalle de un cliente.
 * Laravel: GET /clientes/{id}
 */
app.http('getClient', {
    methods: ['GET'],
    authLevel: 'anonymous',
    route: 'clients/{id}',
    handler: async (request, context) => {
        context.log('getClient');
        const result = await callSistema({
            method: 'GET',
            path: `/clientes/${request.params.id}`,
        });
        return httpResult(result);
    },
});

/**
 * Crea un cliente.
 * Laravel: POST /clientes
 */
app.http('createClient', {
    methods: ['POST'],
    authLevel: 'anonymous',
    route: 'clients',
    handler: async (request, context) => {
        context.log('createClient');
        const result = await callSistema({
            method: 'POST',
            path: '/clientes',
            body: await readJson(request),
        });
        return httpResult(result);
    },
});

/**
 * Actualiza un cliente por id o por buscar_* en el body (sin id en path).
 * Laravel: PUT|PATCH /clientes/{id?}
 */
app.http('updateClient', {
    methods: ['PUT', 'PATCH'],
    authLevel: 'anonymous',
    route: 'clients/{id?}',
    handler: async (request, context) => {
        context.log('updateClient');
        const id = request.params.id;
        const result = await callSistema({
            method: 'PUT',
            path: id ? `/clientes/${id}` : '/clientes',
            body: await readJson(request),
        });
        return httpResult(result);
    },
});

/**
 * Elimina un cliente por id o por buscar_* en body/query.
 * Laravel: DELETE /clientes/{id?}
 */
app.http('deleteClient', {
    methods: ['DELETE'],
    authLevel: 'anonymous',
    route: 'clients/{id?}',
    handler: async (request, context) => {
        context.log('deleteClient');
        const id = request.params.id;
        const body = await readJson(request);
        const result = await callSistema({
            method: 'DELETE',
            path: id ? `/clientes/${id}` : '/clientes',
            body: id ? undefined : body,
            query: id
                ? undefined
                : pickQuery(request, [
                      'id',
                      'buscar_nombre',
                      'buscar_correo',
                      'buscar_telefono',
                      'buscar_servicio_cfe',
                  ]),
        });
        return httpResult(result);
    },
});
