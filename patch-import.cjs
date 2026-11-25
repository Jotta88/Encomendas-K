const fs = require('fs');
let content = fs.readFileSync('src/components/EncomendaFormView.tsx', 'utf8');
content = content.replace(
  'import { BlockedConfigs } from "../types";',
  'import { BlockedConfigs } from "../types";\nimport { prepareFileForUpload, MAX_IMAGE_SIZE_BEFORE_COMPRESSION, MAX_PDF_SIZE_BEFORE_COMPRESSION, PreparedUpload } from "../utils/fileOptimization";'
);
fs.writeFileSync('src/components/EncomendaFormView.tsx', content);
