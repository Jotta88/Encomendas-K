const fs = require('fs');
let code = fs.readFileSync('src/components/EncomendaFormView.tsx', 'utf8');

const resets = `      setIsTortaDiaDosPais(false);
      setMiniBoloTipo("");
      setMiniBoloMassa("");
      setMiniBoloSabores([]);
      setTortaSalgadaTamanho("");
      setTortaSalgadaSabor("");`;

code = code.replace('setComprovante(null);', 'setComprovante(null);\n' + resets);
fs.writeFileSync('src/components/EncomendaFormView.tsx', code);
