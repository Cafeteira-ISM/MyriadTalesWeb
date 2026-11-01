const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// Software rasterizer for pixel tiles
class SimpleCanvas {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.data = Buffer.alloc(width * height * 4);
    this.fillStyle = '#000000';
  }

  getContext(type) {
    return this;
  }

  parseColor(color) {
    if (typeof color !== 'string') return [0, 0, 0, 255];
    let c = color.trim();
    if (c.startsWith('rgba')) {
      const m = c.match(/rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)/);
      if (m) {
        return [parseInt(m[1]), parseInt(m[2]), parseInt(m[3]), Math.round(parseFloat(m[4]) * 255)];
      }
    } else if (c.startsWith('rgb')) {
      const m = c.match(/rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/);
      if (m) {
        return [parseInt(m[1]), parseInt(m[2]), parseInt(m[3]), 255];
      }
    } else if (c.startsWith('#')) {
      let hex = c.slice(1);
      if (hex.length === 3) hex = hex.split('').map(x => x + x).join('');
      if (hex.length === 6) {
        return [
          parseInt(hex.slice(0, 2), 16),
          parseInt(hex.slice(2, 4), 16),
          parseInt(hex.slice(4, 6), 16),
          255
        ];
      }
    }
    return [0, 0, 0, 255];
  }

  setPixel(x, y, r, g, b, a) {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return;
    const idx = (Math.floor(y) * this.width + Math.floor(x)) * 4;
    const alpha = a / 255;
    const invAlpha = 1 - alpha;
    const bgR = this.data[idx];
    const bgG = this.data[idx + 1];
    const bgB = this.data[idx + 2];
    const bgA = this.data[idx + 3] / 255;
    const outA = alpha + bgA * invAlpha;
    if (outA > 0) {
      this.data[idx] = Math.round((r * alpha + bgR * bgA * invAlpha) / outA);
      this.data[idx + 1] = Math.round((g * alpha + bgG * bgA * invAlpha) / outA);
      this.data[idx + 2] = Math.round((b * alpha + bgB * bgA * invAlpha) / outA);
      this.data[idx + 3] = Math.round(outA * 255);
    }
  }

  fillRect(x, y, w, h) {
    const [r, g, b, a] = this.parseColor(this.fillStyle);
    const startX = Math.max(0, Math.floor(x));
    const startY = Math.max(0, Math.floor(y));
    const endX = Math.min(this.width, Math.floor(x + w));
    const endY = Math.min(this.height, Math.floor(y + h));
    for (let py = startY; py < endY; py++) {
      for (let px = startX; px < endX; px++) {
        this.setPixel(px, py, r, g, b, a);
      }
    }
  }
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = data.length;
  const chunk = Buffer.alloc(4 + 4 + len + 4);
  chunk.writeUInt32BE(len, 0);
  chunk.write(type, 4);
  data.copy(chunk, 8);
  const crc = crc32(chunk.subarray(4, 8 + len));
  chunk.writeUInt32BE(crc, 8 + len);
  return chunk;
}

function createPng(width, height, rgbaBuffer) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.writeUInt8(8, 8);
  ihdr.writeUInt8(6, 9);
  ihdr.writeUInt8(0, 10);
  ihdr.writeUInt8(0, 11);
  ihdr.writeUInt8(0, 12);
  const ihdrChunk = makeChunk('IHDR', ihdr);

  const scanlines = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    const rowOffset = y * (1 + width * 4);
    scanlines[rowOffset] = 0;
    rgbaBuffer.copy(scanlines, rowOffset + 1, y * width * 4, (y + 1) * width * 4);
  }

  const compressed = zlib.deflateSync(scanlines);
  const idatChunk = makeChunk('IDAT', compressed);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));
  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

const outputDir = path.resolve(__dirname, '../public/textures/maps/floors');

function renderAndSave(key, drawFn) {
  const c = new SimpleCanvas(16, 16);
  drawFn(c.getContext('2d'));
  const png = createPng(16, 16, c.data);
  const target = path.join(outputDir, `${key}.png`);
  fs.writeFileSync(target, png);
  console.log('Saved:', target);
}

// ---------------- ACT 1 TILES ----------------
// 1. mossy_cobblestone
renderAndSave('mossy_cobblestone', ctx => {
  ctx.fillStyle = '#3a3f35';
  ctx.fillRect(0, 0, 16, 16);
  // Cobble stones
  const stones = [
    {x:1, y:1, w:6, h:5, c:'#4e5549'},
    {x:8, y:1, w:7, h:6, c:'#444b40'},
    {x:1, y:7, w:7, h:4, c:'#41473b'},
    {x:9, y:8, w:6, h:4, c:'#4c5346'},
    {x:2, y:12, w:6, h:3, c:'#464d42'},
    {x:9, y:13, w:6, h:2, c:'#3f4639'}
  ];
  for (const s of stones) {
    ctx.fillStyle = s.c;
    ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.fillRect(s.x, s.y, s.w, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(s.x, s.y + s.h - 1, s.w, 1);
  }
  // Moss patches
  ctx.fillStyle = '#2f6628';
  ctx.fillRect(5, 4, 3, 3);
  ctx.fillRect(1, 10, 4, 2);
  ctx.fillRect(12, 10, 3, 2);
  ctx.fillStyle = '#4c8a38';
  ctx.fillRect(6, 4, 1, 2);
  ctx.fillRect(2, 10, 2, 1);
});

// 2. autumn_leaves
renderAndSave('autumn_leaves', ctx => {
  ctx.fillStyle = '#5a3d24'; // rich autumn loam
  ctx.fillRect(0, 0, 16, 16);
  // Small ground variations
  ctx.fillStyle = '#49301a';
  ctx.fillRect(2, 3, 4, 3);
  ctx.fillRect(9, 9, 5, 4);
  // Fallen leaves (red, orange, yellow-gold)
  const leaves = [
    {x: 2, y: 1, c: '#c85a17'},
    {x: 3, y: 2, c: '#e07822'},
    {x: 8, y: 2, c: '#a02e12'},
    {x: 9, y: 3, c: '#d4431d'},
    {x: 13, y: 5, c: '#d99b26'},
    {x: 14, y: 6, c: '#e8b838'},
    {x: 5, y: 7, c: '#ba4318'},
    {x: 6, y: 8, c: '#d96120'},
    {x: 11, y: 9, c: '#e5a82e'},
    {x: 1, y: 11, c: '#b33215'},
    {x: 7, y: 13, c: '#c9541a'},
    {x: 8, y: 14, c: '#df7924'},
    {x: 13, y: 12, c: '#a83014'}
  ];
  for (const l of leaves) {
    ctx.fillStyle = l.c;
    ctx.fillRect(l.x, l.y, 2, 1);
    ctx.fillRect(l.x, l.y + 1, 1, 1);
  }
});

// 3. ruined_tiles
renderAndSave('ruined_tiles', ctx => {
  ctx.fillStyle = '#282b26'; // dark mortar
  ctx.fillRect(0, 0, 16, 16);
  // Broken square pavers
  ctx.fillStyle = '#525a50';
  ctx.fillRect(1, 1, 6, 6);
  ctx.fillStyle = '#485046';
  ctx.fillRect(9, 1, 6, 6);
  ctx.fillRect(1, 9, 6, 6);
  ctx.fillStyle = '#41483f';
  ctx.fillRect(9, 9, 6, 6);
  // Cracks and missing chunks
  ctx.fillStyle = '#1c1e1a';
  ctx.fillRect(4, 3, 2, 3);
  ctx.fillRect(12, 4, 3, 2);
  ctx.fillRect(2, 12, 3, 2);
  ctx.fillRect(10, 10, 2, 2);
  // Highlights on tile edges
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(1, 1, 5, 1);
  ctx.fillRect(9, 1, 4, 1);
  ctx.fillRect(1, 9, 4, 1);
  ctx.fillRect(9, 9, 4, 1);
});

// 4. cemetery_soil
renderAndSave('cemetery_soil', ctx => {
  ctx.fillStyle = '#262429'; // dark cold purple-tinted soil
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = '#1c1b1f';
  ctx.fillRect(1, 2, 5, 3);
  ctx.fillRect(8, 7, 6, 4);
  ctx.fillRect(2, 11, 4, 3);
  // Little bone splinters and dead gray grass tufts
  ctx.fillStyle = '#7a7682';
  ctx.fillRect(10, 2, 3, 1);
  ctx.fillRect(11, 3, 1, 2);
  ctx.fillRect(4, 8, 2, 1);
  ctx.fillRect(13, 13, 2, 1);
  // Pale bone fragments
  ctx.fillStyle = '#c5c2b8';
  ctx.fillRect(5, 6, 2, 1);
  ctx.fillRect(11, 12, 1, 1);
});

// ---------------- ACT 2 TILES ----------------
// 5. toxic_mud
renderAndSave('toxic_mud', ctx => {
  ctx.fillStyle = '#1e2d1d'; // dark murky marsh mud
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = '#293e27';
  ctx.fillRect(2, 2, 5, 4);
  ctx.fillRect(9, 8, 5, 5);
  // Toxic green ooze bubbles
  ctx.fillStyle = '#3ebd3e';
  ctx.fillRect(4, 4, 3, 2);
  ctx.fillRect(11, 10, 2, 2);
  ctx.fillRect(1, 12, 2, 1);
  // Bright highlights on bubbles
  ctx.fillStyle = '#8df567';
  ctx.fillRect(5, 4, 1, 1);
  ctx.fillRect(11, 10, 1, 1);
  // Murky highlights
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(4, 6, 3, 1);
  ctx.fillRect(11, 12, 2, 1);
});

// 6. sunken_tiles
renderAndSave('sunken_tiles', ctx => {
  // Flagstones submerged in shallow murky teal/blue water
  ctx.fillStyle = '#17363f'; // murky water base
  ctx.fillRect(0, 0, 16, 16);
  // Submerged stones
  ctx.fillStyle = '#234a54';
  ctx.fillRect(1, 1, 6, 6);
  ctx.fillRect(9, 1, 6, 6);
  ctx.fillRect(1, 9, 6, 6);
  ctx.fillRect(9, 9, 6, 6);
  // Water caustic reflections
  ctx.fillStyle = '#3da3ab';
  ctx.fillRect(3, 2, 3, 1);
  ctx.fillRect(11, 3, 2, 1);
  ctx.fillRect(2, 11, 3, 1);
  ctx.fillRect(12, 12, 2, 1);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(4, 2, 1, 1);
  ctx.fillRect(3, 11, 1, 1);
});

// 7. wet_pebbles
renderAndSave('wet_pebbles', ctx => {
  ctx.fillStyle = '#1f2a30'; // damp shore gravel
  ctx.fillRect(0, 0, 16, 16);
  const pebbles = [
    {x:1, y:1, w:3, h:2, c:'#3c4e57', s:'#5b727d'},
    {x:6, y:2, w:4, h:3, c:'#34444d', s:'#4e6470'},
    {x:12, y:1, w:3, h:3, c:'#3a4a52', s:'#556a75'},
    {x:2, y:6, w:4, h:3, c:'#2e3e47', s:'#4a5e6b'},
    {x:8, y:7, w:3, h:2, c:'#384a54', s:'#576d7a'},
    {x:13, y:6, w:2, h:3, c:'#32424a', s:'#4e626e'},
    {x:1, y:11, w:3, h:3, c:'#3a4b54', s:'#566c78'},
    {x:6, y:12, w:4, h:3, c:'#2d3d45', s:'#495d69'},
    {x:11, y:11, w:4, h:3, c:'#364852', s:'#546975'}
  ];
  for (const p of pebbles) {
    ctx.fillStyle = p.c;
    ctx.fillRect(p.x, p.y, p.w, p.h);
    // wet specular sheen
    ctx.fillStyle = p.s;
    ctx.fillRect(p.x, p.y, p.w, 1);
    ctx.fillStyle = '#9fc3d4';
    ctx.fillRect(p.x + 1, p.y, 1, 1);
  }
});

// 8. rotted_planks
renderAndSave('rotted_planks', ctx => {
  ctx.fillStyle = '#1c1b18'; // dark gaps
  ctx.fillRect(0, 0, 16, 16);
  // Horizontal soggy wooden planks
  const planks = [
    {y: 0, h: 4, c: '#363028'},
    {y: 4, h: 4, c: '#2f2b23'},
    {y: 8, h: 4, c: '#3b342b'},
    {y: 12, h: 4, c: '#312c24'}
  ];
  for (const p of planks) {
    ctx.fillStyle = p.c;
    ctx.fillRect(0, p.y, 16, p.h - 1);
    // Wood grain
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(2, p.y + 1, 6, 1);
    ctx.fillRect(10, p.y + 2, 5, 1);
    // Wet green mildew/algae on edges
    ctx.fillStyle = '#2c4029';
    ctx.fillRect(12, p.y, 3, 1);
    ctx.fillRect(1, p.y + 1, 2, 1);
    // Rusted iron nail
    ctx.fillStyle = '#6e4428';
    ctx.fillRect(3, p.y + 1, 1, 1);
    ctx.fillRect(13, p.y + 1, 1, 1);
  }
});

// ---------------- ACT 3 TILES ----------------
// 9. ash_ground
renderAndSave('ash_ground', ctx => {
  ctx.fillStyle = '#211e20'; // scorched ash base
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = '#2b2729';
  ctx.fillRect(1, 2, 6, 4);
  ctx.fillRect(9, 7, 6, 5);
  ctx.fillRect(2, 11, 5, 3);
  // Gray ash mounds
  ctx.fillStyle = '#403b3d';
  ctx.fillRect(3, 3, 3, 2);
  ctx.fillRect(10, 8, 3, 2);
  // Tiny glowing embers
  ctx.fillStyle = '#ff4d00';
  ctx.fillRect(6, 4, 1, 1);
  ctx.fillRect(12, 10, 1, 1);
  ctx.fillRect(3, 13, 1, 1);
  ctx.fillStyle = '#ffaa33';
  ctx.fillRect(7, 4, 1, 1);
  ctx.fillRect(12, 9, 1, 1);
});

// 10. metal_grate
renderAndSave('metal_grate', ctx => {
  ctx.fillStyle = '#140c06'; // dark fiery abyss beneath
  ctx.fillRect(0, 0, 16, 16);
  // Orange glow from underneath
  ctx.fillStyle = '#4a1e08';
  ctx.fillRect(2, 2, 4, 4);
  ctx.fillRect(10, 2, 4, 4);
  ctx.fillRect(2, 10, 4, 4);
  ctx.fillRect(10, 10, 4, 4);
  // Iron framework grid
  ctx.fillStyle = '#474a52';
  ctx.fillRect(0, 0, 16, 2);
  ctx.fillRect(0, 7, 16, 2);
  ctx.fillRect(0, 14, 16, 2);
  ctx.fillRect(0, 0, 2, 16);
  ctx.fillRect(7, 0, 2, 16);
  ctx.fillRect(14, 0, 2, 16);
  // Metal highlights
  ctx.fillStyle = '#6b7280';
  ctx.fillRect(0, 0, 16, 1);
  ctx.fillRect(0, 7, 16, 1);
  ctx.fillRect(0, 0, 1, 16);
  ctx.fillRect(7, 0, 1, 16);
  // Rivets on intersections
  ctx.fillStyle = '#9ca3af';
  ctx.fillRect(0, 0, 1, 1);
  ctx.fillRect(7, 0, 1, 1);
  ctx.fillRect(14, 0, 1, 1);
  ctx.fillRect(7, 7, 1, 1);
  ctx.fillRect(14, 7, 1, 1);
  ctx.fillRect(7, 14, 1, 1);
  ctx.fillRect(14, 14, 1, 1);
});

// 11. sulfur_crust
renderAndSave('sulfur_crust', ctx => {
  ctx.fillStyle = '#3d3016'; // scorched earth with yellow sulfur minerals
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = '#5c4819';
  ctx.fillRect(1, 1, 7, 5);
  ctx.fillRect(8, 7, 7, 6);
  // Bright yellow/lime sulfur deposits
  ctx.fillStyle = '#b8a31f';
  ctx.fillRect(3, 2, 4, 3);
  ctx.fillRect(10, 8, 4, 3);
  ctx.fillRect(2, 11, 4, 2);
  ctx.fillStyle = '#dfcb2f';
  ctx.fillRect(4, 2, 2, 2);
  ctx.fillRect(11, 9, 2, 1);
  ctx.fillRect(3, 11, 2, 1);
  // Dark fissure lines
  ctx.fillStyle = '#211808';
  ctx.fillRect(7, 1, 1, 6);
  ctx.fillRect(8, 6, 5, 1);
  ctx.fillRect(4, 9, 1, 4);
});

// 12. molten_cracks
renderAndSave('molten_cracks', ctx => {
  ctx.fillStyle = '#1c1517'; // cooled black basalt
  ctx.fillRect(0, 0, 16, 16);
  // Basalt texture blocks
  ctx.fillStyle = '#2a2225';
  ctx.fillRect(1, 1, 6, 6);
  ctx.fillRect(9, 1, 6, 5);
  ctx.fillRect(1, 9, 6, 6);
  ctx.fillRect(9, 8, 6, 7);
  // Molten magma cracks running through
  ctx.fillStyle = '#991b1b'; // dark red heat
  ctx.fillRect(7, 0, 2, 16);
  ctx.fillRect(0, 7, 16, 2);
  // Intense orange/yellow lava core
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(7, 1, 1, 14);
  ctx.fillRect(1, 7, 14, 1);
  ctx.fillStyle = '#fef08a'; // bright yellow hotspot
  ctx.fillRect(7, 7, 2, 2);
  ctx.fillRect(7, 3, 1, 2);
  ctx.fillRect(12, 7, 2, 1);
});

console.log('All 12 floor tiles rendered successfully.');
