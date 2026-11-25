const fs = require('fs');
let content = fs.readFileSync('src/components/EncomendaFormView.tsx', 'utf8');

const orderDataSearch = `receipt_base64: receipt_url || comprovanteBase64,
        comprovante_base64: receipt_url || comprovanteBase64,
        comprovante: receipt_url || comprovanteBase64
      };`;

const orderDataReplace = `receipt_base64: receipt_url || comprovanteBase64,
        comprovante_base64: receipt_url || comprovanteBase64,
        comprovante: receipt_url || comprovanteBase64,
        // Novos metadados de compressão
        original_file_name: comprovante ? comprovante.name : null,
        stored_file_name: receipt_url ? receipt_url.split('/').pop() : null,
        original_size: optimizationResult ? optimizationResult.originalSize : null,
        compressed_size: optimizationResult ? optimizationResult.finalSize : null,
        compression_percentage: optimizationResult ? optimizationResult.reductionPercentage : null,
        mime_type: comprovante ? comprovante.type : null,
        bucket_name: "comprovantes",
        storage_path: receipt_url || null
      };`;

content = content.replace(orderDataSearch, orderDataReplace);
fs.writeFileSync('src/components/EncomendaFormView.tsx', content);
