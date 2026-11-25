const fs = require('fs');
let content = fs.readFileSync('src/components/AdminStorageTools.tsx', 'utf8');
content = content.replace('(> 5MB)', '(&gt; 5MB)');
fs.writeFileSync('src/components/AdminStorageTools.tsx', content);
