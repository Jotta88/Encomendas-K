const https = require('https');

const url = "https://tfjgtsqdsforybfltxua.supabase.co/rest/v1/saks_tickets?select=*&limit=1";
const key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRmamd0c3Fkc2ZvcnliZmx0eHVhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODAwNjkxNzEsImV4cCI6MjA5NTY0NTE3MX0.MVL1itcs_H6UvXMpbwZmHCjWAo54_Ff0Kx8yuaPXEis";

const headers = {
  "apikey": key,
  "Authorization": `Bearer ${key}`
};

https.get(url, { headers }, (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    let parsed = JSON.parse(data);
    if(parsed.length > 0) {
      console.log(Object.keys(parsed[0]));
    } else {
      console.log('No data', data);
    }
  });
});
