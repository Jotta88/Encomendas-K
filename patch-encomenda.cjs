const fs = require('fs');
let content = fs.readFileSync('src/components/EncomendaFormView.tsx', 'utf8');

// Add import
if (!content.includes('prepareFileForUpload')) {
  content = content.replace(
    'import { generatePixPayload } from "../utils/pix";',
    'import { generatePixPayload } from "../utils/pix";\nimport { prepareFileForUpload, MAX_IMAGE_SIZE_BEFORE_COMPRESSION, MAX_PDF_SIZE_BEFORE_COMPRESSION, PreparedUpload } from "../utils/fileOptimization";'
  );
}

// Add state
if (!content.includes('const [optimizationResult')) {
  content = content.replace(
    'const [comprovante, setComprovante] = useState<File | null>(null);',
    'const [comprovante, setComprovante] = useState<File | null>(null);\n  const [optimizationResult, setOptimizationResult] = useState<PreparedUpload | null>(null);\n  const [isOptimizing, setIsOptimizing] = useState(false);'
  );
}

// Update validateAndSetFile
const newValidate = `const validateAndSetFile = async (file: File) => {
    const validTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp", "application/pdf", "image/heic", "image/heif"];
    if (!validTypes.includes(file.type) && !file.name.toLowerCase().endsWith(".pdf")) {
      setGenericError("Comprovante rejeitado! Por favor selecione um arquivo válido (JPG, PNG, WEBP, PDF).");
      return;
    }
    
    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    const maxSize = isPdf ? MAX_PDF_SIZE_BEFORE_COMPRESSION : MAX_IMAGE_SIZE_BEFORE_COMPRESSION;
    
    if (file.size > maxSize) {
      setGenericError(\`Arquivo grande demais! O tamanho limite permitido antes da compressão é de \${maxSize / (1024 * 1024)}MB.\`);
      return;
    }
    
    setIsOptimizing(true);
    setGenericError("");
    setOptimizationResult(null);
    setComprovante(null);

    try {
      const prepared = await prepareFileForUpload(file);
      setOptimizationResult(prepared);
      setComprovante(prepared.file);
    } catch (err) {
      console.error(err);
      setGenericError("Falha na otimização do arquivo. Tente selecionar uma imagem ou PDF com tamanho menor.");
    } finally {
      setIsOptimizing(false);
    }
  };`;

content = content.replace(
  /const validateAndSetFile = \(file: File\) => {[\s\S]*?};\n/,
  newValidate + "\n"
);

// Update UI
const uiSearch = `              <span className="font-black text-xs text-neutral-800 block">
                {comprovante ? "Comprovante Recibado Com Sucesso!" : "Clique para selecionar ou arraste o comprovante"}
              </span>`;
const uiReplace = `              <span className="font-black text-xs text-neutral-800 block">
                {isOptimizing ? "Otimizando arquivo..." : comprovante ? "Comprovante Recebido Com Sucesso!" : "Clique para selecionar ou arraste o comprovante"}
              </span>`;
content = content.replace(uiSearch, uiReplace);

const uiSizeSearch = `<span className="text-[10px] text-gray-500 font-bold block">Tamanho: {(comprovante.size / 1024 / 1024).toFixed(2)} MB</span>`;
const uiSizeReplace = `<span className="text-[10px] text-gray-500 font-bold block">
                    Tamanho: {(comprovante.size / 1024 / 1024).toFixed(2)} MB
                    {optimizationResult?.wasCompressed && (
                      <span className="ml-1 text-emerald-600 font-black">
                        (Economia de {optimizationResult.reductionPercentage.toFixed(0)}%)
                      </span>
                    )}
                  </span>
                  {optimizationResult?.wasCompressed ? (
                    <span className="text-[10px] text-emerald-600 block">
                      Tamanho original: {(optimizationResult.originalSize / 1024 / 1024).toFixed(2)} MB → Final: {(optimizationResult.finalSize / 1024 / 1024).toFixed(2)} MB
                    </span>
                  ) : (
                    <span className="text-[10px] text-emerald-600 block">
                      O arquivo já está otimizado e será enviado sem alterações.
                    </span>
                  )}`;
content = content.replace(uiSizeSearch, uiSizeReplace);

// Disable submit button when optimizing
const btnSearch = `className="w-full py-4 bg-pink-600 hover:bg-pink-700 text-white font-black rounded-xl text-sm transition-all duration-150 shadow-md hover:shadow-lg flex items-center justify-center space-x-2 cursor-pointer"`;
const btnReplace = `className={\`w-full py-4 \${isOptimizing ? 'bg-gray-400 cursor-not-allowed' : 'bg-pink-600 hover:bg-pink-700 cursor-pointer'} text-white font-black rounded-xl text-sm transition-all duration-150 shadow-md hover:shadow-lg flex items-center justify-center space-x-2\`}
            disabled={isOptimizing}`;
content = content.replace(btnSearch, btnReplace);

// Reset state
const resetSearch = `setBoxSabor("");
      setComprovante(null);`;
const resetReplace = `setBoxSabor("");
      setComprovante(null);
      setOptimizationResult(null);`;
content = content.replace(resetSearch, resetReplace);

fs.writeFileSync('src/components/EncomendaFormView.tsx', content);
