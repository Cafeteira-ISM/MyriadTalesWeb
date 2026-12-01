const sharp = require('sharp');

const width = 128;
const height = 64;

const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="shadowGrad" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#020406" stop-opacity="0.8" />
      <stop offset="35%" stop-color="#05080c" stop-opacity="0.6" />
      <stop offset="70%" stop-color="#080c12" stop-opacity="0.25" />
      <stop offset="100%" stop-color="#000000" stop-opacity="0" />
    </radialGradient>
  </defs>
  <ellipse cx="${width/2}" cy="${height/2}" rx="${width*0.42}" ry="${height*0.38}" fill="url(#shadowGrad)" />
</svg>`;

sharp(Buffer.from(svg))
  .png()
  .toFile('src/assets/items/fx_iso_contact_shadow_128x64.png')
  .then(() => console.log('Isometric soft contact shadow generated!'))
  .catch(err => console.error(err));
