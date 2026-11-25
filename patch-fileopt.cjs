const fs = require('fs');
let content = fs.readFileSync('src/utils/fileOptimization.ts', 'utf8');

content = content.replace(
  'const pdfDocument = await pdfjsLib.getDocument(arrayBuffer).promise;',
  'const pdfDocument = await pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) } as any).promise;'
);

content = content.replace(
  'await page.render({ canvasContext: ctx, viewport }).promise;',
  'await page.render({ canvasContext: ctx, viewport } as any).promise;'
);

fs.writeFileSync('src/utils/fileOptimization.ts', content);
