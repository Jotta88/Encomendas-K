import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";
import fs from "fs";

const firebaseConfig = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function run() {
  const snap = await getDocs(collection(db, "orders"));
  const orders = snap.docs.map(d => d.data());
  const orders15 = orders.filter(o => o.pickupDate === "2026-08-15" || o.pickup_date === "2026-08-15");
  orders15.forEach(o => {
    console.log(`Order: ${o.protocol}, CreatedAt: ${o.createdAt || o.created_at || o.timestamp || JSON.stringify(o).substring(0, 50)}, PickupTime: ${o.pickupTime}`);
  });
  
  process.exit(0);
}

run().catch(console.error);
