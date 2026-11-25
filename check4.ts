async function run() {
  const url = "https://tfjgtsqdsforybfltxua.supabase.co/rest/v1/saks_tickets?id=eq.1";
  const key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRmamd0c3Fkc2ZvcnliZmx0eHVhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODAwNjkxNzEsImV4cCI6MjA5NTY0NTE3MX0.MVL1itcs_H6UvXMpbwZmHCjWAo54_Ff0Kx8yuaPXEis";

  const headers = {
    "apikey": key,
    "Authorization": `Bearer ${key}`
  };

  const response = await fetch(url, { headers });
  const data = await response.json();
  console.log(data);
}
run();
