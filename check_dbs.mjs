import { createClient } from '@supabase/supabase-js';
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import fs from 'fs';

const NEW_URL = "https://ynbnshwexitzzyowboex.supabase.co";
const NEW_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InluYm5zaHdleGl0enp5b3dib2V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI0MzQ3MTEsImV4cCI6MjEwODAxMDcxMX0.fFz35uYOQrp5RejzInR6gmnt-pdhyW6GAIjaedhGvQM";

const LEGACY_1_URL = "https://agkkzrvsbojpjmyoioaw.supabase.co";
const LEGACY_1_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFna2t6cnZzYm9qcGpteW9pb2F3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ5NjAyMjUsImV4cCI6MjEwMDUzNjIyNX0.pEAgR-zx6i22QBFex4H11TaZcb_vZ4k0whHv7MwKnjQ";

const LEGACY_2_URL = "https://tfjgtsqdsforybfltxua.supabase.co";
const LEGACY_2_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRmamd0c3Fkc2ZvcnliZmx0eHVhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODAwNjkxNzEsImV4cCI6MjA5NTY0NTE3MX0.MVL1itcs_H6UvXMpbwZmHCjWAo54_Ff0Kx8yuaPXEis";

async function runScan() {
  console.log("=== SCANNING ALL DATABASES FOR ORDERS ===");

  try {
    const client = createClient(NEW_URL, NEW_KEY);
    const { error, data } = await client.from("orders").select("protocol");
    console.log(`[Primary Supabase - ynbnshwexitzzyowboex]:`, error ? error.message : `Count = ${data?.length || 0}`);
  } catch (e) {
    console.log(`[Primary Supabase]: Error`, e.message);
  }

  try {
    const client1 = createClient(LEGACY_1_URL, LEGACY_1_KEY);
    const { error, data } = await client1.from("orders").select("protocol");
    console.log(`[Legacy Supabase 1 - agkkzrvsbojpjmyoioaw]:`, error ? error.message : `Count = ${data?.length || 0}`);
  } catch (e) {
    console.log(`[Legacy Supabase 1]: Error`, e.message);
  }

  try {
    const client2 = createClient(LEGACY_2_URL, LEGACY_2_KEY);
    const { error, data } = await client2.from("orders").select("protocol");
    console.log(`[Legacy Supabase 2 - tfjgtsqdsforybfltxua]:`, error ? error.message : `Count = ${data?.length || 0}`);
  } catch (e) {
    console.log(`[Legacy Supabase 2]: Error`, e.message);
  }

  try {
    const config = JSON.parse(fs.readFileSync('firebase-applet-config.json', 'utf8'));
    const app = initializeApp(config);
    const db = getFirestore(app, config.firestoreDatabaseId);
    const snap = await getDocs(collection(db, "orders"));
    console.log(`[Firebase Firestore]: Count = ${snap.size}`);
  } catch (e) {
    console.log(`[Firebase Firestore]: Error`, e.message);
  }
}

runScan();
