const { app } = require('@azure/functions');

app.http('HttpExample', {
    methods: ['GET', 'POST'],
    authLevel: 'anonymous',
    route: 'HttpExample',
    handler: async (request, context) => {
        context.log('Node.js HTTP trigger function processed a request.');

        let name = request.query.get('name');

        if (!name) {
            try {
                const body = await request.json();
                name = body && body.name;
            } catch {
                // Cuerpo vacío o no JSON: se responde el mensaje genérico.
            }
        }

        if (name) {
            return {
                status: 200,
                body: `Hello, ${name}. This HTTP triggered function executed successfully.`,
            };
        }

        return {
            status: 200,
            body: 'This HTTP triggered function executed successfully. Pass a name in the query string or in the request body for a personalized response.',
        };
    },
});
