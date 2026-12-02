/**
 * Productos. Equivale a ProductoController.
 * El agente llama estas rutas; cada una reenvía al API Laravel /api/v1/agent/productos.
 */
const { app } = require('@azure/functions');
const { callSistema, httpResult, pickQuery, readJson, AGENT_QUERY_COMMON } = require('../sistemaClient');

/**
 * Lista productos.
 * Filtros + limit/sort/fechas.
 * Laravel: GET /productos
 */
app.http('listProducts', {
    methods: ['GET'],
    authLevel: 'anonymous',
    route: 'products',
    handler: async (request, context) => {
        context.log('listProducts');
        const result = await callSistema({
            method: 'GET',
            path: '/productos',
            query: pickQuery(request, [
                'producto',
                'caracteristicas',
                'marca',
                'categoria_id',
                'moneda_id',
                'tipo_producto_id',
                ...AGENT_QUERY_COMMON,
            ]),
        });
        return httpResult(result);
    },
});

/**
 * Detalle de un producto.
 * Laravel: GET /productos/{id}
 */
app.http('getProduct', {
    methods: ['GET'],
    authLevel: 'anonymous',
    route: 'products/{id}',
    handler: async (request, context) => {
        context.log('getProduct');
        const result = await callSistema({
            method: 'GET',
            path: `/productos/${request.params.id}`,
        });
        return httpResult(result);
    },
});

/**
 * Crea un producto (admite buscar_categoria / buscar_moneda).
 * Laravel: POST /productos
 */
app.http('createProduct', {
    methods: ['POST'],
    authLevel: 'anonymous',
    route: 'products',
    handler: async (request, context) => {
        context.log('createProduct');
        const result = await callSistema({
            method: 'POST',
            path: '/productos',
            body: await readJson(request),
        });
        return httpResult(result);
    },
});

/**
 * Actualiza un producto por id o por buscar_* sin id.
 * Laravel: PUT|PATCH /productos/{id?}
 */
app.http('updateProduct', {
    methods: ['PUT', 'PATCH'],
    authLevel: 'anonymous',
    route: 'products/{id?}',
    handler: async (request, context) => {
        context.log('updateProduct');
        const id = request.params.id;
        const result = await callSistema({
            method: 'PUT',
            path: id ? `/productos/${id}` : '/productos',
            body: await readJson(request),
        });
        return httpResult(result);
    },
});

/**
 * Elimina un producto por id o por buscar_*.
 * Laravel: DELETE /productos/{id?}
 */
app.http('deleteProduct', {
    methods: ['DELETE'],
    authLevel: 'anonymous',
    route: 'products/{id?}',
    handler: async (request, context) => {
        context.log('deleteProduct');
        const id = request.params.id;
        const body = await readJson(request);
        const result = await callSistema({
            method: 'DELETE',
            path: id ? `/productos/${id}` : '/productos',
            body: id ? undefined : body,
            query: id
                ? undefined
                : pickQuery(request, ['id', 'buscar_producto', 'buscar_marca']),
        });
        return httpResult(result);
    },
});
