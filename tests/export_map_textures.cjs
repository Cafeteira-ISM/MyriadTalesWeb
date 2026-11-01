const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// Minimal 2D Software Rasterizer Canvas
class SimpleCanvas {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.data = Buffer.alloc(width * height * 4); // RGBA
    this.fillStyle = '#000000';
    this.globalAlpha = 1.0;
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
      if (hex.length === 3) {
        hex = hex.split('').map(x => x + x).join('');
      }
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
    
    // Alpha blending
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

  strokeRect(x, y, w, h) {
    this.fillRect(x, y, w, 1);
    this.fillRect(x, y + h - 1, w, 1);
    this.fillRect(x, y, 1, h);
    this.fillRect(x + w - 1, y, 1, h);
  }

  beginPath() {
    this._ellipse = null;
  }

  ellipse(cx, cy, rx, ry, rotation, startAngle, endAngle) {
    this._ellipse = { cx, cy, rx, ry };
  }

  fill() {
    if (this._ellipse) {
      const { cx, cy, rx, ry } = this._ellipse;
      const [r, g, b, a] = this.parseColor(this.fillStyle);
      const startX = Math.max(0, Math.floor(cx - rx));
      const endX = Math.min(this.width, Math.ceil(cx + rx));
      const startY = Math.max(0, Math.floor(cy - ry));
      const endY = Math.min(this.height, Math.ceil(cy + ry));

      for (let py = startY; py <= endY; py++) {
        for (let px = startX; px <= endX; px++) {
          const dx = (px - cx) / rx;
          const dy = (py - cy) / ry;
          if (dx * dx + dy * dy <= 1.0) {
            this.setPixel(px, py, r, g, b, a);
          }
        }
      }
    }
  }
}

// PNG Encoder
function createPng(width, height, rgbaBuffer) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.writeUInt8(8, 8); // bit depth
  ihdr.writeUInt8(6, 9); // RGBA
  ihdr.writeUInt8(0, 10); // compression
  ihdr.writeUInt8(0, 11); // filter
  ihdr.writeUInt8(0, 12); // interlace

  const ihdrChunk = makeChunk('IHDR', ihdr);

  const scanlines = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    const rowOffset = y * (1 + width * 4);
    scanlines[rowOffset] = 0; // Filter None
    rgbaBuffer.copy(scanlines, rowOffset + 1, y * width * 4, (y + 1) * width * 4);
  }

  const compressed = zlib.deflateSync(scanlines);
  const idatChunk = makeChunk('IDAT', compressed);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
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

function saveCanvasPng(canvas, targetFile) {
  const dir = path.dirname(targetFile);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const pngBuf = createPng(canvas.width, canvas.height, canvas.data);
  fs.writeFileSync(targetFile, pngBuf);
}

// -------------------------------------------------------------
// EXECUTE DRAW CALLS FROM MAP_MOCKUP
// -------------------------------------------------------------
const TILE_SIZE = 16;
const outputBase = path.resolve('public/textures/maps');

console.log('Generating Map Textures into:', outputBase);

// --- 1. FLOOR TILES (16x16) ---
const floorTiles = {};

function createTileTexture(key, drawFn) {
  const c = new SimpleCanvas(16, 16);
  drawFn(c.getContext('2d'));
  const filePath = path.join(outputBase, 'floors', `${key}.png`);
  saveCanvasPng(c, filePath);
  floorTiles[key] = filePath;
}

// grass_light
createTileTexture('grass_light', ctx => {
  ctx.fillStyle = '#8ea604';
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = '#a2bd05';
  for (let y = 0; y < 16; y += 2) {
    for (let x = (y % 4 === 0 ? 0 : 2); x < 16; x += 4) {
      ctx.fillRect(x, y, 2, 2);
    }
  }
  ctx.fillStyle = '#7a8e03';
  ctx.fillRect(3, 4, 2, 2);
  ctx.fillRect(11, 12, 2, 2);
});

// grass_dark
createTileTexture('grass_dark', ctx => {
  ctx.fillStyle = '#4f772d';
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = '#5c8734';
  for (let y = 0; y < 16; y += 2) {
    for (let x = (y % 4 === 0 ? 0 : 2); x < 16; x += 4) {
      ctx.fillRect(x, y, 2, 2);
    }
  }
  ctx.fillStyle = '#3e5c22';
  ctx.fillRect(7, 3, 2, 2);
  ctx.fillRect(1, 11, 2, 2);
});

// dirt_path
createTileTexture('dirt_path', ctx => {
  ctx.fillStyle = '#a68a56';
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = '#bfa26b';
  ctx.fillRect(2, 2, 4, 3);
  ctx.fillRect(10, 8, 5, 4);
  ctx.fillStyle = '#8c7343';
  ctx.fillRect(1, 9, 2, 2);
  ctx.fillRect(12, 3, 2, 2);
});

// stone_dungeon
createTileTexture('stone_dungeon', ctx => {
  ctx.fillStyle = '#52525b';
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = '#27272a';
  ctx.fillRect(0, 7, 16, 1);
  ctx.fillRect(0, 15, 16, 1);
  ctx.fillRect(7, 0, 1, 7);
  ctx.fillRect(12, 8, 1, 7);
  ctx.fillStyle = '#71717a';
  ctx.fillRect(1, 1, 6, 2);
  ctx.fillRect(8, 1, 7, 2);
  ctx.fillRect(1, 9, 10, 2);
});

// stone_circular
createTileTexture('stone_circular', ctx => {
  ctx.fillStyle = '#64748b';
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = '#334155';
  ctx.strokeRect(1.5, 1.5, 13, 13);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(4, 4, 8, 8);
  ctx.fillStyle = '#475569';
  ctx.fillRect(5, 5, 6, 6);
});

// wood_planks
createTileTexture('wood_planks', ctx => {
  ctx.fillStyle = '#5c4033';
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = '#2b1d17';
  ctx.fillRect(0, 5, 16, 1);
  ctx.fillRect(0, 11, 16, 1);
  ctx.fillStyle = '#8b5a2b';
  ctx.fillRect(2, 1, 12, 2);
  ctx.fillRect(1, 7, 14, 2);
  ctx.fillRect(3, 13, 11, 2);
  ctx.fillStyle = '#1a110d';
  ctx.fillRect(2, 2, 1, 1);
  ctx.fillRect(13, 8, 1, 1);
});

// water_deep
createTileTexture('water_deep', ctx => {
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(2, 4, 6, 2);
  ctx.fillRect(9, 11, 5, 2);
  ctx.fillStyle = '#60a5fa';
  ctx.fillRect(3, 4, 3, 1);
  ctx.fillRect(10, 11, 2, 1);
});

// lava_honeycomb
createTileTexture('lava_honeycomb', ctx => {
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = '#c2410c';
  ctx.strokeRect(0.5, 0.5, 15, 15);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(4, 4, 8, 8);
  ctx.fillStyle = '#fb923c';
  ctx.fillRect(3, 3, 10, 2);
});

// obsidian_ground
createTileTexture('obsidian_ground', ctx => {
  ctx.fillStyle = '#18181b';
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = '#27272a';
  ctx.fillRect(2, 2, 5, 5);
  ctx.fillRect(9, 9, 6, 5);
  ctx.fillStyle = '#581c87';
  ctx.fillRect(4, 4, 2, 2);
  ctx.fillRect(11, 11, 2, 2);
});

console.log('Generated Floors:', Object.keys(floorTiles).length);

// --- 2. DOODADS & PROPS ---
const propTextures = {};

function createPropTexture(key, w, h, drawFn) {
  const c = new SimpleCanvas(w, h);
  drawFn(c.getContext('2d'));
  const filePath = path.join(outputBase, 'props', `${key}.png`);
  saveCanvasPng(c, filePath);
  propTextures[key] = filePath;
}

// prop_tree_pine (16x24)
createPropTexture('prop_tree_pine', 16, 24, ctx => {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.beginPath();
  ctx.ellipse(8, 22, 6, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5c4033';
  ctx.fillRect(7, 16, 3, 6);
  ctx.fillStyle = '#14532d';
  ctx.fillRect(3, 12, 11, 5);
  ctx.fillStyle = '#16a34a';
  ctx.fillRect(4, 11, 9, 3);
  ctx.fillStyle = '#15803d';
  ctx.fillRect(5, 7, 7, 5);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(6, 6, 5, 2);
  ctx.fillStyle = '#166534';
  ctx.fillRect(7, 2, 3, 5);
  ctx.fillStyle = '#4ade80';
  ctx.fillRect(7, 1, 2, 2);
});

// prop_tree_dead (16x24)
createPropTexture('prop_tree_dead', 16, 24, ctx => {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.beginPath();
  ctx.ellipse(8, 22, 5, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#451a03';
  ctx.fillRect(7, 10, 3, 12);
  ctx.fillRect(4, 6, 3, 4);
  ctx.fillRect(10, 4, 3, 5);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(8, 11, 1, 10);
});

// prop_rock_gray (16x16)
createPropTexture('prop_rock_gray', 16, 16, ctx => {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(8, 14, 6, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3f3f46';
  ctx.beginPath();
  ctx.ellipse(8, 9, 6, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#71717a';
  ctx.beginPath();
  ctx.ellipse(7, 7, 4, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a1a1aa';
  ctx.fillRect(6, 5, 2, 2);
});

// prop_cross_grave (16x16)
createPropTexture('prop_cross_grave', 16, 16, ctx => {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.fillRect(5, 14, 8, 2);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(6, 2, 4, 13);
  ctx.fillRect(3, 5, 10, 4);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(7, 3, 2, 11);
  ctx.fillRect(4, 6, 8, 2);
  ctx.fillStyle = '#93c5fd';
  ctx.fillRect(7, 3, 1, 11);
});

// prop_barrel (16x16)
createPropTexture('prop_barrel', 16, 16, ctx => {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.beginPath();
  ctx.ellipse(8, 14, 5, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#78350f';
  ctx.fillRect(4, 4, 8, 10);
  ctx.fillStyle = '#334155';
  ctx.fillRect(4, 6, 8, 1);
  ctx.fillRect(4, 11, 8, 1);
  ctx.fillStyle = '#b45309';
  ctx.fillRect(5, 5, 2, 8);
});

console.log('Generated Props:', Object.keys(propTextures).length);

// --- 3. WALL SETS (16x24) ---
const wallTextures = {};

function createWallTexture(actDir, key, w, h, drawFn) {
  const c = new SimpleCanvas(w, h);
  drawFn(c.getContext('2d'));
  const filePath = path.join(outputBase, 'walls', actDir, `${key}.png`);
  saveCanvasPng(c, filePath);
  wallTextures[key] = filePath;
}

function registerWallSet(act, biome, colors) {
  const { topBase, topLit, topGroove, frontFace, mortar, shadowLeft, shadowRight } = colors;
  const actDir = (act === 'fv') ? 'act1' : (act === 'sc') ? 'act2' : 'act3';

  // 1. NORTH
  createWallTexture(actDir, `wall_${act}_${biome}_north`, 16, 24, ctx => {
    ctx.fillStyle = topBase;
    ctx.fillRect(0, 4, 16, 14);
    ctx.fillStyle = topLit;
    ctx.fillRect(0, 4, 16, 2);
    ctx.fillStyle = topGroove;
    ctx.fillRect(7, 4, 1, 14);
    ctx.fillStyle = frontFace;
    ctx.fillRect(0, 18, 16, 6);
    ctx.fillStyle = mortar;
    ctx.fillRect(0, 23, 16, 1);
  });

  // 2. SOUTH
  createWallTexture(actDir, `wall_${act}_${biome}_south`, 16, 24, ctx => {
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
    ctx.fillRect(7, 10, 1, 7);
    ctx.fillRect(3, 17, 1, 7);
    ctx.fillRect(11, 17, 1, 7);
  });

  // 3. WEST
  createWallTexture(actDir, `wall_${act}_${biome}_west`, 16, 24, ctx => {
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
  });

  // 4. EAST
  createWallTexture(actDir, `wall_${act}_${biome}_east`, 16, 24, ctx => {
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
  });

  // 5. CORNER_NW
  createWallTexture(actDir, `wall_${act}_${biome}_corner_nw`, 16, 24, ctx => {
    ctx.fillStyle = topBase;
    ctx.fillRect(0, 4, 16, 16);
    ctx.fillStyle = topLit;
    ctx.fillRect(0, 4, 16, 2);
    ctx.fillStyle = shadowLeft;
    ctx.fillRect(0, 4, 3, 20);
    ctx.fillStyle = frontFace;
    ctx.fillRect(3, 20, 13, 4);
  });

  // 6. CORNER_NE
  createWallTexture(actDir, `wall_${act}_${biome}_corner_ne`, 16, 24, ctx => {
    ctx.fillStyle = topBase;
    ctx.fillRect(0, 4, 16, 16);
    ctx.fillStyle = topLit;
    ctx.fillRect(0, 4, 16, 2);
    ctx.fillStyle = shadowRight;
    ctx.fillRect(13, 4, 3, 20);
    ctx.fillStyle = frontFace;
    ctx.fillRect(0, 20, 13, 4);
  });

  // 7. CORNER_SW
  createWallTexture(actDir, `wall_${act}_${biome}_corner_sw`, 16, 24, ctx => {
    ctx.fillStyle = topBase;
    ctx.fillRect(0, 4, 16, 6);
    ctx.fillStyle = topLit;
    ctx.fillRect(0, 4, 16, 2);
    ctx.fillStyle = frontFace;
    ctx.fillRect(0, 10, 16, 14);
    ctx.fillStyle = mortar;
    ctx.fillRect(0, 16, 16, 1);
    ctx.fillRect(0, 23, 16, 1);
    ctx.fillStyle = shadowLeft;
    ctx.fillRect(0, 4, 3, 20);
  });

  // 8. CORNER_SE
  createWallTexture(actDir, `wall_${act}_${biome}_corner_se`, 16, 24, ctx => {
    ctx.fillStyle = topBase;
    ctx.fillRect(0, 4, 16, 6);
    ctx.fillStyle = topLit;
    ctx.fillRect(0, 4, 16, 2);
    ctx.fillStyle = frontFace;
    ctx.fillRect(0, 10, 16, 14);
    ctx.fillStyle = mortar;
    ctx.fillRect(0, 16, 16, 1);
    ctx.fillRect(0, 23, 16, 1);
    ctx.fillStyle = shadowRight;
    ctx.fillRect(13, 4, 3, 20);
  });

  // 9. PILLAR
  createWallTexture(actDir, `wall_${act}_${biome}_pillar`, 16, 24, ctx => {
    ctx.fillStyle = topBase;
    ctx.fillRect(2, 4, 12, 6);
    ctx.fillStyle = topLit;
    ctx.fillRect(2, 4, 12, 2);
    ctx.fillStyle = frontFace;
    ctx.fillRect(2, 10, 12, 14);
    ctx.fillStyle = shadowLeft;
    ctx.fillRect(0, 4, 2, 20);
    ctx.fillStyle = shadowRight;
    ctx.fillRect(14, 4, 2, 20);
  });

  // 10. T_SOUTH
  createWallTexture(actDir, `wall_${act}_${biome}_t_south`, 16, 24, ctx => {
    ctx.fillStyle = topBase;
    ctx.fillRect(0, 4, 16, 6);
    ctx.fillStyle = topLit;
    ctx.fillRect(0, 4, 16, 2);
    ctx.fillStyle = frontFace;
    ctx.fillRect(0, 10, 16, 14);
    ctx.fillStyle = mortar;
    ctx.fillRect(7, 10, 2, 14);
  });
}

// Act I: The Forsaken Valley (fv)
registerWallSet('fv', 'forest', {
  topBase: '#64748b', topLit: '#94a3b8', topGroove: '#475569',
  frontFace: '#334155', mortar: '#1e293b', shadowLeft: '#1e293b', shadowRight: '#0f172a'
});
registerWallSet('fv', 'town', {
  topBase: '#78716c', topLit: '#a8a29e', topGroove: '#57534e',
  frontFace: '#44403c', mortar: '#292524', shadowLeft: '#292524', shadowRight: '#1c1917'
});
registerWallSet('fv', 'stone', {
  topBase: '#52525b', topLit: '#71717a', topGroove: '#3f3f46',
  frontFace: '#27272a', mortar: '#18181b', shadowLeft: '#18181b', shadowRight: '#09090b'
});

// Act II: The Sunken Catacombs (sc)
registerWallSet('sc', 'catacombs', {
  topBase: '#0d9488', topLit: '#2dd4bf', topGroove: '#115e59',
  frontFace: '#134e4a', mortar: '#042f2e', shadowLeft: '#042f2e', shadowRight: '#021817'
});
registerWallSet('sc', 'docks', {
  topBase: '#854d0e', topLit: '#ca8a04', topGroove: '#713f12',
  frontFace: '#451a03', mortar: '#260e02', shadowLeft: '#260e02', shadowRight: '#150801'
});

// Act III: The Molten Bastion (mb)
registerWallSet('mb', 'forge', {
  topBase: '#475569', topLit: '#f97316', topGroove: '#334155',
  frontFace: '#1e293b', mortar: '#ea580c', shadowLeft: '#0f172a', shadowRight: '#020617'
});
registerWallSet('mb', 'lava', {
  topBase: '#7c2d12', topLit: '#f59e0b', topGroove: '#451a03',
  frontFace: '#292524', mortar: '#b45309', shadowLeft: '#1c1917', shadowRight: '#0c0a09'
});

console.log('Generated Walls:', Object.keys(wallTextures).length);

// Generate manifest JSON
const manifest = {
  floors: Object.keys(floorTiles).map(k => ({
    id: k,
    width: 16,
    height: 16,
    path: `textures/maps/floors/${k}.png`
  })),
  props: Object.keys(propTextures).map(k => ({
    id: k,
    width: 16,
    height: k.includes('tree') ? 24 : 16,
    path: `textures/maps/props/${k}.png`
  })),
  walls: Object.keys(wallTextures).map(k => {
    const parts = k.split('_'); // wall, act, biome, dir
    const act = parts[1];
    const biome = parts[2];
    const dir = parts.slice(3).join('_');
    const actDir = (act === 'fv') ? 'act1' : (act === 'sc') ? 'act2' : 'act3';
    return {
      id: k,
      act,
      biome,
      direction: dir,
      width: 16,
      height: 24,
      path: `textures/maps/walls/${actDir}/${k}.png`
    };
  })
};

fs.writeFileSync(path.join(outputBase, 'maps_manifest.json'), JSON.stringify(manifest, null, 2));
console.log('Generated maps_manifest.json with', manifest.floors.length + manifest.props.length + manifest.walls.length, 'entries.');
