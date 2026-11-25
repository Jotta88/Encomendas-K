import 'dotenv/config';
import fetch from 'node-fetch';

async function verifyDB() {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) {
    console.error("Missing config in .env");
    return;
  }
  
  const headers = {
    "apikey": key,
    "Authorization": `Bearer ${key}`
  };
  
  const baseUrl = url.endsWith("/") ? url : `${url}/`;
  
  const res = await fetch(`${baseUrl}rest/v1/orders?select=*&limit=1`, { headers });
  if (!res.ok) {
    console.error("Error fetching orders:", res.status, await res.text());
    return;
  }
  
  const data = await res.json() as any[];
  console.log("Allowed columns in orders table:");
  if (data && data.length > 0) {
    console.log(Object.keys(data[0]));
  } else {
    console.log("No rows returned to inspect.");
    
    // Fallback: try an OPTIONS request
    const optionsRes = await fetch(`${baseUrl}rest/v1/orders`, { method: "OPTIONS", headers });
    console.log(await optionsRes.text());
  }
  
  // Also check if `or` works
  const orUrl = `${baseUrl}rest/v1/orders?or=(protocol.ilike.*123*,clientName.ilike.*123*)&select=*`;
  const orRes = await fetch(orUrl, { headers });
  if (!orRes.ok) {
    console.error("Error with OR query:", orRes.status, await orRes.text());
  } else {
    console.log("OR query successful.");
  }
}

verifyDB();
