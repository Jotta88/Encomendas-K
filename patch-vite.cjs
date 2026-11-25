const fs = require('fs');
let content = fs.readFileSync('vite.config.ts', 'utf8');

const pwaSearch = `VitePWA({`;
const pwaReplace = `VitePWA({
      workbox: {
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },`;

content = content.replace(pwaSearch, pwaReplace);
fs.writeFileSync('vite.config.ts', content);
