const supabaseUrl = 'https://agkkzrvsbojpjmyoioaw.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFna2t6cnZzYm9qcGpteW9pb2F3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ5NjAyMjUsImV4cCI6MjEwMDUzNjIyNX0.pEAgR-zx6i22QBFex4H11TaZcb_vZ4k0whHv7MwKnjQ';

const headers = {
  'apikey': supabaseKey,
  'Authorization': `Bearer ${supabaseKey}`,
  'Prefer': 'return=representation'
};

async function check() {
  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/orders?select=*&limit=1`, { headers });
    if (!res.ok) {
      console.log(`Table check error:`, await res.text());
    } else {
      const data = await res.json();
      console.log(`Table exists, columns from first row (or empty):`, data);
    }
  } catch (e) { console.error(e); }
}
check();
