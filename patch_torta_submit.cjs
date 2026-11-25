const fs = require('fs');
let code = fs.readFileSync('src/components/EncomendaFormView.tsx', 'utf8');

const regex = /tamanho: tortaTamanho,/;
code = code.replace(regex, `tamanho: isTortaDiaDosPais ? \`\${tortaTamanho} (Dia dos Pais)\` : tortaTamanho,`);

fs.writeFileSync('src/components/EncomendaFormView.tsx', code);
