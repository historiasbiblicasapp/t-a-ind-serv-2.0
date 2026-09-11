const sharp = require('sharp');
const path = require('path');

const svgFullBleed = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" fill="#19202a" />
  <g transform="translate(56, 56) scale(2)">
    <path 
      d="M 90.93 42.71 L 91.85 22.43 L 108.15 22.43 L 109.07 42.71 L 126.33 48.32 L 139.00 32.45 L 152.19 42.03 L 141.01 58.99 L 151.68 73.67 L 171.26 68.27 L 176.30 83.78 L 157.29 90.93 L 157.29 109.07 L 176.30 116.22 L 171.26 131.73 L 151.68 126.33 L 141.01 141.01 L 152.19 157.97 L 139.00 167.55 L 126.33 151.68 L 109.07 157.29 L 108.15 177.57 L 91.85 177.57 L 90.93 157.29 L 73.67 151.68 L 61.00 167.55 L 47.81 157.97 L 58.99 141.01 L 48.32 126.33 L 28.74 131.73 L 23.70 116.22 L 42.71 109.07 L 42.71 90.93 L 23.70 83.78 L 28.74 68.27 L 48.32 73.67 L 58.99 58.99 L 47.81 42.03 L 61.00 32.45 L 73.67 48.32 Z M 100 60 A 40 40 0 1 0 100 140 A 40 40 0 1 0 100 60 Z" 
      fill="#f8fafc" 
      fill-rule="evenodd"
    />
    <polygon 
      points="112,14 148,38 112,72 138,72 92,126 116,126 55,184 82,118 64,118 86,64 66,64" 
      fill="#ffd500" 
    />
  </g>
</svg>`;

async function generate() {
  const root = path.resolve(__dirname, '..');
  const buf = Buffer.from(svgFullBleed);
  
  await sharp(buf).resize(512, 512).png().toFile(path.join(root, 'public/icon-512.png'));
  await sharp(buf).resize(512, 512).png().toFile(path.join(root, 'public/icon-maskable-512.png'));
  await sharp(buf).resize(512, 512).png().toFile(path.join(root, 'public/logo.png'));
  await sharp(buf).resize(192, 192).png().toFile(path.join(root, 'public/icon-192.png'));
  await sharp(buf).resize(192, 192).png().toFile(path.join(root, 'public/icon-maskable-192.png'));
  await sharp(buf).resize(180, 180).png().toFile(path.join(root, 'public/apple-touch-icon.png'));
  await sharp(buf).resize(64, 64).png().toFile(path.join(root, 'public/favicon.png'));
  await sharp(buf).resize(1024, 1024).jpeg({ quality: 95 }).toFile(path.join(root, 'src/assets/images/ts_industrial_logo_1788181461038.jpg'));

  console.log('All PWA and application icons successfully generated with official emblem.');
}

generate().catch(console.error);
