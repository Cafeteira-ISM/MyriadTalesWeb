const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

class SimpleCanvas {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.data = Buffer.alloc(width * height * 4); // RGBA initialized to 0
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

const outputBase = path.resolve(__dirname, '../public/textures/maps/walls');

function renderAndSaveWall(actDir, key, drawFn) {
  const c = new SimpleCanvas(16, 24);
  drawFn(c.getContext('2d'));
  const png = createPng(16, 24, c.data);
  const targetDir = path.join(outputBase, actDir);
  if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });
  const target = path.join(targetDir, `${key}.png`);
  fs.writeFileSync(target, png);
}

function generateWallSet(act, actDir, biome, colors) {
  const { topBase, topLit, topGroove, frontFace, mortar, shadowLeft, shadowRight, trim } = colors;

  // 1. NORTH (Flat top horizontal)
  renderAndSaveWall(actDir, `wall_${act}_${biome}_north`, ctx => {
    ctx.fillStyle = topBase;
    ctx.fillRect(0, 4, 16, 14);
    ctx.fillStyle = topLit;
    ctx.fillRect(0, 4, 16, 2);
    ctx.fillStyle = topGroove;
    ctx.fillRect(7, 4, 1, 14);
    if (trim) {
      ctx.fillStyle = trim;
      ctx.fillRect(0, 5, 16, 1);
    }
    ctx.fillStyle = frontFace;
    ctx.fillRect(0, 18, 16, 6);
    ctx.fillStyle = mortar;
    ctx.fillRect(0, 23, 16, 1);
  });

  // 2. SOUTH (Full front-face drop 14px)
  renderAndSaveWall(actDir, `wall_${act}_${biome}_south`, ctx => {
    ctx.fillStyle = topBase;
    ctx.fillRect(0, 4, 16, 6);
    ctx.fillStyle = topLit;
    ctx.fillRect(0, 4, 16, 2);
    ctx.fillStyle = topGroove;
    ctx.fillRect(0, 9, 16, 1);
    ctx.fillStyle = frontFace;
    ctx.fillRect(0, 10, 16, 14);
    ctx.fillStyle = mortar;
    ctx.fillRect(0, 16, 16, 1);
    ctx.fillRect(0, 23, 16, 1);
    ctx.fillRect(7, 10, 1, 6);
    ctx.fillRect(3, 17, 1, 7);
    ctx.fillRect(11, 17, 1, 7);
    if (trim) {
      ctx.fillStyle = trim;
      ctx.fillRect(1, 11, 5, 1);
      ctx.fillRect(9, 11, 5, 1);
    }
  });

  // 3. WEST (Left vertical wall)
  renderAndSaveWall(actDir, `wall_${act}_${biome}_west`, ctx => {
    ctx.fillStyle = topBase;
    ctx.fillRect(0, 4, 16, 16);
    ctx.fillStyle = shadowLeft;
    ctx.fillRect(0, 4, 3, 20);
    ctx.fillStyle = topLit;
    ctx.fillRect(3, 4, 13, 2);
    ctx.fillStyle = topGroove;
    ctx.fillRect(3, 12, 13, 1);
    ctx.fillStyle = frontFace;
    ctx.fillRect(3, 20, 13, 4);
    if (trim) {
      ctx.fillStyle = trim;
      ctx.fillRect(3, 5, 13, 1);
    }
  });

  // 4. EAST (Right vertical wall)
  renderAndSaveWall(actDir, `wall_${act}_${biome}_east`, ctx => {
    ctx.fillStyle = topBase;
    ctx.fillRect(0, 4, 16, 16);
    ctx.fillStyle = shadowRight;
    ctx.fillRect(13, 4, 3, 20);
    ctx.fillStyle = topLit;
    ctx.fillRect(0, 4, 13, 2);
    ctx.fillStyle = topGroove;
    ctx.fillRect(0, 12, 13, 1);
    ctx.fillStyle = frontFace;
    ctx.fillRect(0, 20, 13, 4);
    if (trim) {
      ctx.fillStyle = trim;
      ctx.fillRect(0, 5, 13, 1);
    }
  });

  // 5. PILLAR (1x1 column)
  renderAndSaveWall(actDir, `wall_${act}_${biome}_pillar`, ctx => {
    ctx.fillStyle = topBase;
    ctx.fillRect(2, 4, 12, 6);
    ctx.fillStyle = topLit;
    ctx.fillRect(2, 4, 12, 2);
    ctx.fillStyle = frontFace;
    ctx.fillRect(2, 10, 12, 14);
    ctx.fillStyle = mortar;
    ctx.fillRect(2, 17, 12, 1);
    ctx.fillRect(2, 23, 12, 1);
    ctx.fillStyle = shadowLeft;
    ctx.fillRect(0, 4, 2, 20);
    ctx.fillStyle = shadowRight;
    ctx.fillRect(14, 4, 2, 20);
    if (trim) {
      ctx.fillStyle = trim;
      ctx.fillRect(3, 11, 10, 1);
    }
  });

  // Corners and T-junction (legacy 10-dir compatibility)
  renderAndSaveWall(actDir, `wall_${act}_${biome}_corner_nw`, ctx => {
    ctx.fillStyle = topBase; ctx.fillRect(0, 4, 16, 16);
    ctx.fillStyle = topLit; ctx.fillRect(0, 4, 16, 2);
    ctx.fillStyle = shadowLeft; ctx.fillRect(0, 4, 3, 20);
    ctx.fillStyle = frontFace; ctx.fillRect(3, 20, 13, 4);
  });
  renderAndSaveWall(actDir, `wall_${act}_${biome}_corner_ne`, ctx => {
    ctx.fillStyle = topBase; ctx.fillRect(0, 4, 16, 16);
    ctx.fillStyle = topLit; ctx.fillRect(0, 4, 16, 2);
    ctx.fillStyle = shadowRight; ctx.fillRect(13, 4, 3, 20);
    ctx.fillStyle = frontFace; ctx.fillRect(0, 20, 13, 4);
  });
  renderAndSaveWall(actDir, `wall_${act}_${biome}_corner_sw`, ctx => {
    ctx.fillStyle = topBase; ctx.fillRect(0, 4, 16, 6);
    ctx.fillStyle = topLit; ctx.fillRect(0, 4, 16, 2);
    ctx.fillStyle = frontFace; ctx.fillRect(0, 10, 16, 14);
    ctx.fillStyle = mortar; ctx.fillRect(0, 16, 16, 1); ctx.fillRect(0, 23, 16, 1);
    ctx.fillStyle = shadowLeft; ctx.fillRect(0, 4, 3, 20);
  });
  renderAndSaveWall(actDir, `wall_${act}_${biome}_corner_se`, ctx => {
    ctx.fillStyle = topBase; ctx.fillRect(0, 4, 16, 6);
    ctx.fillStyle = topLit; ctx.fillRect(0, 4, 16, 2);
    ctx.fillStyle = frontFace; ctx.fillRect(0, 10, 16, 14);
    ctx.fillStyle = mortar; ctx.fillRect(0, 16, 16, 1); ctx.fillRect(0, 23, 16, 1);
    ctx.fillStyle = shadowRight; ctx.fillRect(13, 4, 3, 20);
  });
  renderAndSaveWall(actDir, `wall_${act}_${biome}_t_south`, ctx => {
    ctx.fillStyle = topBase; ctx.fillRect(0, 4, 16, 6);
    ctx.fillStyle = topLit; ctx.fillRect(0, 4, 16, 2);
    ctx.fillStyle = frontFace; ctx.fillRect(0, 10, 16, 14);
    ctx.fillStyle = mortar; ctx.fillRect(7, 10, 2, 14);
  });

  console.log(`Generated wall set: ${act}_${biome} in ${actDir}`);
}

// ================= ACT 1 (fv) =================
// 1. Forest: Slate gray gothic rock with moss
generateWallSet('fv', 'act1', 'forest', {
  topBase: '#64748b', topLit: '#94a3b8', topGroove: '#475569',
  frontFace: '#334155', mortar: '#1e293b', shadowLeft: '#1e293b', shadowRight: '#0f172a',
  trim: '#22c55e'
});
// 2. Town: Weathered rustic masonry with clay mortar
generateWallSet('fv', 'act1', 'town', {
  topBase: '#78716c', topLit: '#a8a29e', topGroove: '#57534e',
  frontFace: '#44403c', mortar: '#292524', shadowLeft: '#292524', shadowRight: '#1c1917',
  trim: '#d97706'
});
// 3. Stone: Ancient crypt castle cut stone
generateWallSet('fv', 'act1', 'stone', {
  topBase: '#52525b', topLit: '#71717a', topGroove: '#3f3f46',
  frontFace: '#27272a', mortar: '#18181b', shadowLeft: '#18181b', shadowRight: '#09090b',
  trim: '#38bdf8'
});

// ================= ACT 2 (sc) =================
// 4. Catacombs: Submerged dark teal marine bricks with sea moss
generateWallSet('sc', 'act2', 'catacombs', {
  topBase: '#0d9488', topLit: '#2dd4bf', topGroove: '#115e59',
  frontFace: '#134e4a', mortar: '#042f2e', shadowLeft: '#042f2e', shadowRight: '#021817',
  trim: '#5eead4'
});
// 5. Docks: Heavy wooden seawall logs and timber bulwarks
generateWallSet('sc', 'act2', 'docks', {
  topBase: '#854d0e', topLit: '#ca8a04', topGroove: '#713f12',
  frontFace: '#451a03', mortar: '#260e02', shadowLeft: '#260e02', shadowRight: '#150801',
  trim: '#facc15'
});

// ================= ACT 3 (mb) =================
// 6. Forge: Industrial black iron with glowing molten heat vents
generateWallSet('mb', 'act3', 'forge', {
  topBase: '#475569', topLit: '#f97316', topGroove: '#334155',
  frontFace: '#1e293b', mortar: '#ea580c', shadowLeft: '#0f172a', shadowRight: '#020617',
  trim: '#f97316'
});
// 7. Lava: Scorched black basalt with incandescence
generateWallSet('mb', 'act3', 'lava', {
  topBase: '#7c2d12', topLit: '#f59e0b', topGroove: '#451a03',
  frontFace: '#292524', mortar: '#b45309', shadowLeft: '#1c1917', shadowRight: '#0c0a09',
  trim: '#ef4444'
});

console.log('All wall sets for Acts 1, 2, and 3 exported successfully.');
