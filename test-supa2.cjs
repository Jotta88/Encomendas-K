const fs = require('fs');

async function test() {
  try {
    const url = "https://tfjgtsqdsforybfltxua.supabase.co/rest/v1/app_settings?on_conflict=key";
    const appTsx = fs.readFileSync('src/App.tsx', 'utf8');
    const keyMatch = appTsx.match(/FIXED_SUPABASE_KEY = "(.*?)";/);
    const key = keyMatch[1];
    
    const payload = { key: "blocked_configs", value: "{}" };

    let res = await fetch(url, {
      method: "POST",
      headers: {
        'apikey': key,
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json',
        'Prefer': 'resolution=merge-duplicates'
      },
      body: JSON.stringify(payload)
    });
    
    if (!res.ok) {
       console.log("POST failed, trying PATCH");
       const patchUrl = "https://tfjgtsqdsforybfltxua.supabase.co/rest/v1/app_settings?key=eq.blocked_configs";
       res = await fetch(patchUrl, {
          method: "PATCH",
          headers: {
            'apikey': key,
            'Authorization': `Bearer ${key}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ value: "{}" })
       });
    }

    const text = await res.text();
    console.log("Status:", res.status);
    console.log("Body:", text);
  } catch (e) {
    console.error(e);
  }
}
test();
