import express from 'express';
import { buildSchema, graphql } from 'graphql';
import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';

// ==========================================
// 0. DATENBANK (Mock)
// ==========================================
const menu = [
    { id: 1, name: 'Margherita', ingredients: ['Tomaten', 'Käse'], price: 8.50 },
    { id: 2, name: 'Salami', ingredients: ['Tomaten', 'Käse', 'Salami'], price: 10.00 },
    { id: 3, name: 'Hawaii', ingredients: ['Tomaten', 'Käse', 'Schinken', 'Ananas'], price: 9.50 }
];

const orders: Record<string, string> = {};

// ==========================================
// 1. GRAPHQL SERVER (Port 3000)
// ==========================================
const app = express();
app.use(express.json());

// GraphQL Schema
const schema = buildSchema(`
  type Pizza {
    id: ID!
    name: String!
    ingredients: [String!]!
    price: Float!
  }

  type Query {
    menu(ingredient: String): [Pizza!]!
  }
`);

// GraphQL Resolver
const root = {
    menu: ({ ingredient }: { ingredient?: string }) => {
        if (!ingredient) return menu;
        return menu.filter(pizza => pizza.ingredients.includes(ingredient));
    }
};

// GraphQL Endpoint
app.post('/graphql', async (req, res) => {
    const result = await graphql({
        schema: schema,
        source: req.body.query,
        rootValue: root
    });
    res.json(result);
});

// ==========================================
// 2. REST SERVER (Ebenfalls Port 3000)
// ==========================================
app.get('/order/:id/status', (req, res) => {
    const orderId = req.params.id;
    const status = orders[orderId];
    
    if (status) {
        res.json({ orderId, status });
    } else {
        res.status(404).json({ error: 'Bestellung nicht gefunden' });
    }
});

app.listen(3000, () => {
    console.log('✅ REST & GraphQL Server läuft auf http://localhost:3000');
});

// ==========================================
// 3. gRPC SERVER (Port 50051)
// ==========================================
const packageDefinition = protoLoader.loadSync('pizza.proto');
const protoDescriptor = grpc.loadPackageDefinition(packageDefinition) as any;

const grpcServer = new grpc.Server();

grpcServer.addService(protoDescriptor.pizza.PizzaService.service, {
    OrderPizza: (call: any, callback: any) => {
        // Debug: log the raw request to inspect field naming
        console.log('[gRPC] Raw request:', call.request);

        // `proto-loader` converts snake_case to camelCase by default,
        // so accept both variants to be robust.
        const pizzaId = call.request.pizzaId || call.request.pizza_id;

        // Prüfe, ob die Pizza-ID im Menü existiert
        const pizza = menu.find(p => p.id === pizzaId);
        if (!pizza) {
            // Ungültige ID -> Fehler zurückgeben
            console.log(`[gRPC] Ungültige Pizza-ID angefragt: ${pizzaId}`);
            callback({ code: grpc.status.INVALID_ARGUMENT, message: 'Pizza ID nicht gefunden' });
            return;
        }

        const pizzaName = pizza.name;

        // Generiere eine zufällige Bestell-ID
        const orderId = Math.random().toString(36).substring(2, 9);

        // Speichere den initialen Status
        orders[orderId] = 'Wird zubereitet';
        console.log(`[gRPC] Neue Bestellung: ${pizzaName} (PizzaID: ${pizzaId}) (ID: ${orderId})`);

        // Simuliere Statuswechsel
        setTimeout(() => {
            orders[orderId] = 'Im Ofen';
            console.log(`[gRPC] Bestellung ${orderId} Status: Im Ofen`);
        }, 5000);

        setTimeout(() => {
            orders[orderId] = 'In Zustellung';
            console.log(`[gRPC] Bestellung ${orderId} Status: In Zustellung`);
        }, 7000);

        setTimeout(() => {
            orders[orderId] = 'Zugestellt';
            console.log(`[gRPC] Bestellung ${orderId} Status: Zugestellt`);
        }, 20000);

        // Antwort an den Client senden
        callback(null, {
            orderId: orderId,
            message: `${pizzaName} wird für dich zubereitet!`
        });
    }
});

grpcServer.bindAsync('0.0.0.0:50051', grpc.ServerCredentials.createInsecure(), () => {
    console.log('✅ gRPC Server läuft auf Port 50051');
});