const { createClient } = require('@supabase/supabase-js');
const url = "https://agkkzrvsbojpjmyoioaw.supabase.co";
const key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFna2t6cnZzYm9qcGpteW9pb2F3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ5NjAyMjUsImV4cCI6MjEwMDUzNjIyNX0.pEAgR-zx6i22QBFex4H11TaZcb_vZ4k0whHv7MwKnjQ";
const supabase = createClient(url, key);

async function check() {
  const { data, error } = await supabase.from('orders').select('*').ilike('nome', '%bianca%');
  if (error) {
    console.error("Error:", error);
  } else {
    console.log("Found matches:");
    data.forEach(d => console.log(d.protocol, d.nome, d.telefone, d.dataRetirada));
  }
}
check();
