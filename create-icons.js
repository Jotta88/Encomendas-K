import { Jimp } from "jimp";

async function createIcon(size) {
  const image = new Jimp({ width: size, height: size, color: '#ff007f' }); 
  await image.write(`public/pwa-${size}x${size}.png`);
}

async function run() {
  await createIcon(192);
  await createIcon(512);
}

run();
