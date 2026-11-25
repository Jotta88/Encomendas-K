const fs = require('fs');
let code = fs.readFileSync('src/types.ts', 'utf8');

const additionalTypes = `
  hasMiniBolo?: boolean;
  miniBoloTipo?: string;
  miniBoloMassa?: string;
  miniBoloSabores?: string[];
  
  hasTortaSalgada?: boolean;
  tortaSalgadaTamanho?: string;
  tortaSalgadaSabor?: string;
`;

code = code.replace('hasMiniSalgados?: boolean;', additionalTypes + '\n  hasMiniSalgados?: boolean;');
fs.writeFileSync('src/types.ts', code);
