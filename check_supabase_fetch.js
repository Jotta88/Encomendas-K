const supabaseUrl = 'https://agkkzrvsbojpjmyoioaw.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFna2t6cnZzYm9qcGpteW9pb2F3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ5NjAyMjUsImV4cCI6MjEwMDUzNjIyNX0.pEAgR-zx6i22QBFex4H11TaZcb_vZ4k0whHv7MwKnjQ';

const headers = {
  'apikey': supabaseKey,
  'Authorization': `Bearer ${supabaseKey}`
};

async function check() {
  console.log("Checking storage buckets...");
  try {
    const res = await fetch(`${supabaseUrl}/storage/v1/bucket`, { headers });
    if (!res.ok) console.log("Bucket error:", await res.text());
    else {
      const data = await res.json();
      console.log("Buckets:", data.map(b => b.name));
    }
  } catch (e) { console.error(e); }

  const tables = ['orders', 'saks_tickets', 'support_messages', 'app_users', 'chat_messages', 'storage_exports', 'storage_export_items'];
  for (const table of tables) {
    try {
      const res = await fetch(`${supabaseUrl}/rest/v1/${table}?select=*&limit=1`, { headers });
      if (!res.ok) {
        console.log(`Table ${table} check error:`, await res.text());
      } else {
        console.log(`Table ${table} exists!`);
      }
    } catch (e) { console.error(e); }
  }
}
check();
