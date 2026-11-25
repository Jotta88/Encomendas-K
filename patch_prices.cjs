const fs = require('fs');
let code = fs.readFileSync('src/components/EncomendaFormView.tsx', 'utf8');

const regexTotalGeral = /const totalGeral = getTortaBasePrice\(\) \+ getTortaMorangoPrice\(\) \+ getEmpadaoBasePrice\(\) \+ getEmpadaoAdicionaisPrice\(\) \+ getBoxPrice\(\) \+ getMiniSalgadosPrice\(\);/g;

const getters = `
  const getMiniBoloPrice = (): number => {
    if (!miniBoloTipo) return 0;
    // placeholder prices since image couldn't be read
    return miniBoloTipo === "1" ? 45 : 65; 
  };

  const getTortaSalgadaPrice = (): number => {
    if (!tortaSalgadaTamanho) return 0;
    if (tortaSalgadaTamanho === "P") return 110;
    if (tortaSalgadaTamanho === "M") return 160;
    if (tortaSalgadaTamanho === "G") return 210;
    return 0;
  };

  const totalGeral = getTortaBasePrice() + getTortaMorangoPrice() + getEmpadaoBasePrice() + getEmpadaoAdicionaisPrice() + getBoxPrice() + getMiniSalgadosPrice() + getMiniBoloPrice() + getTortaSalgadaPrice();
`;

code = code.replace(regexTotalGeral, getters);

// Fix hasProducts check
const regexHasProducts = /if \(\!hasTortaOrdered && \!hasEmpadaoOrdered && \!hasBoxOrdered && \!hasMiniSalgadosOrdered\) \{/;
code = code.replace(regexHasProducts, `
    const hasMiniBoloOrdered = !!miniBoloTipo;
    const hasTortaSalgadaOrdered = !!tortaSalgadaTamanho;
    if (!hasTortaOrdered && !hasEmpadaoOrdered && !hasBoxOrdered && !hasMiniSalgadosOrdered && !hasMiniBoloOrdered && !hasTortaSalgadaOrdered) {`);

// Add to generateLink payload
const regexPayload = /miniSalgados: miniSalgadoQtd \? \{/g;
const newPayload = `
      miniBolo: miniBoloTipo ? {
        tipo: miniBoloTipo,
        massa: miniBoloMassa,
        sabores: miniBoloSabores,
        price: getMiniBoloPrice()
      } : null,
      tortaSalgada: tortaSalgadaTamanho ? {
        tamanho: tortaSalgadaTamanho,
        sabor: tortaSalgadaSabor,
        price: getTortaSalgadaPrice()
      } : null,
      miniSalgados: miniSalgadoQtd ? {`;

code = code.replace(regexPayload, newPayload);

fs.writeFileSync('src/components/EncomendaFormView.tsx', code);
