const fs = require('fs');

async function test() {
  try {
    const url = "https://tfjgtsqdsforybfltxua.supabase.co/rest/v1/app_settings?key=eq.blocked_configs";
    const appTsx = fs.readFileSync('src/App.tsx', 'utf8');
    const keyMatch = appTsx.match(/FIXED_SUPABASE_KEY = "(.*?)";/);
    const key = keyMatch[1];
    
    const payload = "{\"isStoreClosed\":false,\"dates\":[],\"hours\":[\"2026-06-26|12:00\",\"2026-06-26|13:00\",\"2026-06-26|14:00\",\"2026-06-26|15:00\",\"2026-06-26|16:00\",\"2026-06-26|17:00\",\"2026-06-26|18:00\",\"2026-06-26|19:00\",\"2026-06-28|19:00\",\"2026-06-28|18:00\"],\"sizes\":[],\"models\":[],\"massas\":[],\"recheiosTradicionais\":[],\"recheiosEspeciais\":[\"red_velvet\"],\"adicionaisTorta\":[],\"empadaoFormas\":[],\"empadaoRecheios\":[],\"empadaoAdicionais\":[],\"boxTamanhos\":[],\"boxSabores\":[\"surpresa_uva\",\"maracuja_choc_preto\",\"limao\",\"maracuja_choc_branco\"],\"miniSalgadoQtds\":[],\"miniSalgadoSabores\":[]}";

    let res = await fetch(url, {
      method: "PATCH",
      headers: {
        'apikey': key,
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ value: payload })
    });

    const text = await res.text();
    console.log("Status:", res.status);
    console.log("Body:", text);
  } catch (e) {
    console.error(e);
  }
}
test();
