const fs = require('fs');

async function test() {
  try {
    const url = "https://tfjgtsqdsforybfltxua.supabase.co/rest/v1/app_settings?select=*";
    // we need the key from App.tsx
    const appTsx = fs.readFileSync('src/App.tsx', 'utf8');
    const keyMatch = appTsx.match(/FIXED_SUPABASE_KEY = "(.*?)";/);
    if (!keyMatch) {
      console.log("No key found");
      return;
    }
    const key = keyMatch[1];
    
    const res = await fetch(url, {
      headers: {
        'apikey': key,
        'Authorization': `Bearer ${key}`
      }
    });
    
    const text = await res.text();
    console.log("Status:", res.status);
    console.log("Body:", text);
  } catch (e) {
    console.error(e);
  }
}
test();
