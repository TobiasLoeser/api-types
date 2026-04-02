import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';

// Initialisierung des gRPC-Clients
const packageDefinition = protoLoader.loadSync('pizza.proto');
const proto = grpc.loadPackageDefinition(packageDefinition) as any;
const grpcClient = new proto.pizza.PizzaService('localhost:50051', grpc.credentials.createInsecure());

async function runDemo() {
    console.log("=========================================");
    console.log("🍕 Willkommen bei der Microservice-Pizzeria!");
    console.log("=========================================\n");

    // ---------------------------------------------------------
    // SCHRITT 1: GRAPHQL (Menü abrufen & filtern)
    // ---------------------------------------------------------
    console.log("1️⃣  Lade das Menü (GraphQL)...");
    
    // TODO 1: Schreibe eine GraphQL Query, die das 'menu' aufruft.
    // - Übergib den Parameter: ingredient: "Salami"
    // - Fordere die Felder an: name, price, ingredients
    const graphqlQuery = `
        query {
            menu(ingredient: "Salami") {
                id
                name
                price
                ingredients
            }
        }
    `;

    // Wird später aus der GraphQL-Antwort gefüllt
    let selectedPizzaId: number | null = null;

    try {
        const menuRes = await fetch('http://localhost:3000/graphql', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: graphqlQuery })
        });
        const menuData = await menuRes.json();
        console.log("   Ergebnis:", JSON.stringify(menuData.data, null, 2));

        // Wähle die erste zurückgegebene Pizza und verwende ihre ID
        const items = menuData.data && menuData.data.menu ? menuData.data.menu : [];
        if (items.length > 0) {
            selectedPizzaId = items[0].id;
            console.log(`   Gewählte Pizza-ID: ${selectedPizzaId}`);
        } else {
            console.error('   Kein Menüeintrag mit Salami gefunden. Verwende Fallback-ID.');
        }
    } catch (e) {
        console.error("   Fehler bei GraphQL:", e);
    }

    // ---------------------------------------------------------
    // SCHRITT 2: gRPC (Pizza bestellen)
    // ---------------------------------------------------------
    console.log("\n2️⃣  Bestelle Pizza (gRPC)...");

    // TODO 2: Fülle das Payload-Objekt für den gRPC-Aufruf.
    // `proto-loader` maps snake_case to camelCase, so use camelCase here.
        const grpcPayload = {
            pizzaId: selectedPizzaId
        };

    grpcClient.OrderPizza(grpcPayload, (error: any, response: any) => {
        if (error) {
            console.error("   Fehler bei gRPC:", error);
            return;
        }
        
        console.log(`   Bestellung erfolgreich! Server sagt: "${response.message}"`);
        console.log('   gRPC raw response:', response);
        // `proto-loader` converts response fields to camelCase
        const orderId = response.orderId || response.order_id;
        console.log(`   Deine Bestell-ID lautet: ${orderId}`);
        
        // Gehe zu Schritt 3
        checkOrderStatus(orderId);
    });
}

// ---------------------------------------------------------
// SCHRITT 3: REST (Status abfragen)
// ---------------------------------------------------------
async function checkOrderStatus(orderId: string) {
    console.log("\n3️⃣  Frage Bestellstatus ab (REST)...");
    
    // Polling: frage jede Sekunde den Status ab, bis 'Zugestellt' erreicht ist
    const restUrl = `http://localhost:3000/order/${orderId}/status`;

    const interval = setInterval(async () => {
        try {
            const statusRes = await fetch(restUrl);
            if (!statusRes.ok) {
                console.error(`   REST-Fehler: ${statusRes.status}`);
                return;
            }
            const statusData = await statusRes.json();
            console.log(`   Aktueller Status: ${statusData.status}`);

            if (statusData.status === 'Zugestellt') {
                console.log("\n🎉 Demo erfolgreich beendet!\n");
                clearInterval(interval);
            }
        } catch (e) {
            console.error("   Fehler bei REST:", e);
        }
    }, 1000);
}

// Start!
runDemo();