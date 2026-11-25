import fetch from 'node-fetch';

async function test() {
  const url = "https://tfjgtsqdsforybfltxua.supabase.co/rest/v1/orders";
  const key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRmamd0c3Fkc2ZvcnliZmx0eHVhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODAwNjkxNzEsImV4cCI6MjA5NTY0NTE3MX0.MVL1itcs_H6UvXMpbwZmHCjWAo54_Ff0Kx8yuaPXEis";
  
  const headers = {
    "apikey": key,
    "Authorization": `Bearer ${key}`
  };
  
  const test1 = `${url}?select=*&limit=1`;
  const res1 = await fetch(test1, { headers });
  if (res1.ok) {
    const data = await res1.json() as any[];
    if (data && data.length > 0) {
      console.log(Object.keys(data[0]));
    } else {
      console.log("No data");
    }
  } else {
    console.log(res1.status, await res1.text());
  }
}

test();
