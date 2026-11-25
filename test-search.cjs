const fs = require('fs');

async function test() {
  try {
    const appTsx = fs.readFileSync('src/App.tsx', 'utf8');
    const keyMatch = appTsx.match(/FIXED_SUPABASE_KEY = "(.*?)";/);
    if (!keyMatch) {
      console.log("No key found");
      return;
    }
    const key = keyMatch[1];
    const baseUrl = "https://tfjgtsqdsforybfltxua.supabase.co/rest/v1";

    // Test with '*' wildcard
    const queryAsterisk = "Joana";
    const ilikeAsterisk = encodeURIComponent(`*${queryAsterisk}*`);
    const urlAsterisk = `${baseUrl}/orders?or=(protocol.ilike.${ilikeAsterisk},client_name.ilike.${ilikeAsterisk})&select=*`;
    
    console.log("Testando com '*' como curinga...");
    const resAst = await fetch(urlAsterisk, {
      headers: { 'apikey': key, 'Authorization': `Bearer ${key}` }
    });
    const dataAst = await resAst.json();
    console.log("Resultados encontrados com '*':", dataAst.length);

    // Test with '%' wildcard
    const ilikePercent = encodeURIComponent(`%${queryAsterisk}%`);
    const urlPercent = `${baseUrl}/orders?or=(protocol.ilike.${ilikePercent},client_name.ilike.${ilikePercent})&select=*`;
    
    console.log("Testando com '%' como curinga...");
    const resPct = await fetch(urlPercent, {
      headers: { 'apikey': key, 'Authorization': `Bearer ${key}` }
    });
    const dataPct = await resPct.json();
    console.log("Resultados encontrados com '%':", dataPct.length);
  } catch (e) {
    console.error("Erro:", e);
  }
}
test();
