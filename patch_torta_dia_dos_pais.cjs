const fs = require('fs');
let code = fs.readFileSync('src/components/EncomendaFormView.tsx', 'utf8');

const regex = /<label className="block mb-1\.5">Selecione o tamanho desejado da torta:<\/label>\s*<div className="grid grid-cols-1 sm:grid-cols-3 gap-2">/g;

code = code.replace(regex, `<label className="block mb-1.5">É para o Dia dos Pais?</label>
              <div className="flex gap-4 mb-4">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={isTortaDiaDosPais} onChange={(e) => setIsTortaDiaDosPais(e.target.checked)} className="rounded text-pink-600 focus:ring-pink-500" />
                  Especial Dia dos Pais
                </label>
              </div>
              <label className="block mb-1.5">Selecione o tamanho desejado da torta:</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">`);

// Now let's fix getTortaBasePrice
const priceRegex = /const getTortaBasePrice = \(\): number => \{\s*if \(\!tortaTamanho\) return 0;/;
const newPriceLogic = `const getTortaBasePrice = (): number => {
    if (!tortaTamanho) return 0;
    let base = PRECOS_TORTAS[tortaTamanho as keyof typeof PRECOS_TORTAS] || 0;
    if (isTortaDiaDosPais) {
      if (tortaTamanho === "P") base = 150; // Use values from image (estimated)
      if (tortaTamanho === "M") base = 200; // Use values from image (estimated)
    }
    return base;`;

code = code.replace(priceRegex, newPriceLogic);

// Add clear logic for isTortaDiaDosPais
code = code.replace('setTortaTamanho("");', 'setTortaTamanho("");\n    setIsTortaDiaDosPais(false);');

fs.writeFileSync('src/components/EncomendaFormView.tsx', code);
