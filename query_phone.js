import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";
import fs from "fs";

const firebaseConfig = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function run() {
  const ordersSnap = await getDocs(collection(db, "orders"));
  const orders = ordersSnap.docs.map(d => ({id: d.id, ...d.data()}));
  
  // Find orders where client_phone matches 98999346879 or client_name contains isabella
  const matches = orders.filter(o => {
    const str = JSON.stringify(o).toLowerCase();
    return str.includes("98999346879") || str.includes("346879") || str.includes("isabella");
  });
  console.log("Orders found:", matches.map(o => ({ id: o.id, client_name: o.client_name || o.clientName, client_phone: o.client_phone || o.clientPhone, protocol: o.protocol, status: o.status })));
  
  process.exit(0);
}

run().catch(console.error);
