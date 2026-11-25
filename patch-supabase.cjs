const fs = require('fs');
let content = fs.readFileSync('src/utils/supabase.ts', 'utf8');

const snakeCasePayloadSearch = `receipt_url: order.receipt_url || order.comprovante || order.receipt_base64,
      origin: "app-android-karolicias"
    };`;

const snakeCasePayloadReplace = `receipt_url: order.receipt_url || order.comprovante || order.receipt_base64,
      origin: "app-android-karolicias",
      original_file_name: order.original_file_name,
      stored_file_name: order.stored_file_name,
      original_size: order.original_size,
      compressed_size: order.compressed_size,
      compression_percentage: order.compression_percentage,
      mime_type: order.mime_type,
      bucket_name: order.bucket_name,
      storage_path: order.storage_path
    };`;

content = content.replace(snakeCasePayloadSearch, snakeCasePayloadReplace);
fs.writeFileSync('src/utils/supabase.ts', content);
