import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";
import fs from "fs";

const firebaseConfig = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function run() {
  console.log("Fetching users...");
  const usersSnap = await getDocs(collection(db, "app_users"));
  const users = usersSnap.docs.map(d => ({id: d.id, ...d.data()}));
  const isabellaUsers = users.filter(u => JSON.stringify(u).toLowerCase().includes("isabella"));
  console.log("Users found:", JSON.stringify(isabellaUsers, null, 2));

  console.log("Fetching orders...");
  const ordersSnap = await getDocs(collection(db, "orders"));
  const orders = ordersSnap.docs.map(d => ({id: d.id, ...d.data()}));
  const isabellaOrders = orders.filter(o => JSON.stringify(o).toLowerCase().includes("isabella"));
  console.log("Orders found:", JSON.stringify(isabellaOrders, null, 2));
  
  process.exit(0);
}

run().catch(console.error);
