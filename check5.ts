async function run() {
  const url = "https://tfjgtsqdsforybfltxua.supabase.co/rest/v1/saks_tickets?id=eq.1";
  const key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRmamd0c3Fkc2ZvcnliZmx0eHVhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODAwNjkxNzEsImV4cCI6MjA5NTY0NTE3MX0.MVL1itcs_H6UvXMpbwZmHCjWAo54_Ff0Kx8yuaPXEis";

  const headers = {
    "apikey": key,
    "Authorization": `Bearer ${key}`,
    "Content-Type": "application/json",
    "Prefer": "return=representation"
  };

  const response = await fetch(url, { method: 'PATCH', headers, body: JSON.stringify({ status: "Em Progresso" }) });
  console.log(response.status, response.statusText);
  console.log(await response.text());
}
run();
