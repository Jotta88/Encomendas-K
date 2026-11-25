const fs = require('fs');
let code = fs.readFileSync('src/components/EncomendaFormView.tsx', 'utf8');

const regexPriceFix = /return base;\s*return PRECOS_TORTAS\[tortaTamanho as keyof typeof PRECOS_TORTAS\] \|\| 0;/;
code = code.replace(regexPriceFix, 'return base;');

fs.writeFileSync('src/components/EncomendaFormView.tsx', code);
