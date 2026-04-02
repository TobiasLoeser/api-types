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
    
    // TODO 1: GraphQL Query formulieren und Request senden
    // Ziel: Menü abrufen, um ID für Pizza Salami zu erhalten
    // Host: http://localhost:3000/graphql

    // ---------------------------------------------------------
    // SCHRITT 2: gRPC (Pizza bestellen)
    // ---------------------------------------------------------
    console.log("\n2️⃣  Bestelle Pizza (gRPC)...");

    // TODO 2: Pizza Salami per gRPC bestellen
    // Tipp: grpcClient nutzen
    // Anschließend checkOrderStatus(orderId); aufrufen, um den Status zu überwachen    
}

// ---------------------------------------------------------
// SCHRITT 3: REST (Status abfragen)
// ---------------------------------------------------------
async function checkOrderStatus(orderId: string) {
    console.log("\n3️⃣  Frage Bestellstatus ab (REST)...");
    
    // Polling: frage jede Sekunde den Status ab, bis 'Zugestellt' erreicht ist
    const restUrl = `http://localhost:3000/order/${orderId}/status`;

    const interval = setInterval(async () => {
        // TODO: GET-Request an den REST-Endpunkt senden und den Status der Pizza abfragen

        const status = "Unbekannt";

        console.log(`   Aktueller Status: ${status}`);

        if (status === "Zugestellt") {
            console.log("\n🎉 Demo erfolgreich beendet!\n");
            clearInterval(interval);
        }
    }, 1000);
}

// Start!
runDemo();