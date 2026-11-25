import { createClient } from '@supabase/supabase-js';
const url = "https://agkkzrvsbojpjmyoioaw.supabase.co";
const key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFna2t6cnZzYm9qcGpteW9pb2F3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ5NjAyMjUsImV4cCI6MjEwMDUzNjIyNX0.pEAgR-zx6i22QBFex4H11TaZcb_vZ4k0whHv7MwKnjQ";
const supabase = createClient(url, key);

async function check() {
  const { data, error } = await supabase.rpc('get_protocol_duplicates');
  if (error) {
     const { data: rawData } = await supabase.from('orders').select('protocol');
     const counts = {};
     rawData.forEach(r => {
       if (r.protocol) {
         counts[r.protocol] = (counts[r.protocol] || 0) + 1;
       }
     });
     const dups = Object.entries(counts).filter(([_, v]) => v > 1).sort((a,b) => b[1]-a[1]);
     console.log("Recent duplicates logic test:", dups.length > 0 ? dups.slice(0, 10) : "No duplicates found");
  }
}
check();
