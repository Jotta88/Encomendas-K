const fs = require('fs');
let content = fs.readFileSync('src/components/AdminStorageTools.tsx', 'utf8');
content = content.replace(/\\\`/g, '`');
content = content.replace(/\\\$/g, '$');
fs.writeFileSync('src/components/AdminStorageTools.tsx', content);
