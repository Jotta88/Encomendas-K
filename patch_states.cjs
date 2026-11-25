const fs = require('fs');
let code = fs.readFileSync('src/components/EncomendaFormView.tsx', 'utf8');

const statesToAdd = `
  const [isTortaDiaDosPais, setIsTortaDiaDosPais] = useState(false);

  // PRODUCT 5: MINI BOLO STATES
  const [miniBoloTipo, setMiniBoloTipo] = useState(""); // "", "1", "2"
  const [miniBoloMassa, setMiniBoloMassa] = useState("");
  const [miniBoloSabores, setMiniBoloSabores] = useState<string[]>([]);
  
  // PRODUCT 6: TORTA SALGADA STATES
  const [tortaSalgadaTamanho, setTortaSalgadaTamanho] = useState(""); // "P", "M", "G"
  const [tortaSalgadaSabor, setTortaSalgadaSabor] = useState(""); // "Frango", etc.
`;

code = code.replace('// PRODUCT 1: TORTA INTEIRA STATES', statesToAdd + '\n  // PRODUCT 1: TORTA INTEIRA STATES');
fs.writeFileSync('src/components/EncomendaFormView.tsx', code);
