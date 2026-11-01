const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// Minimal 2D Software Rasterizer Canvas (Exact RotMG 16x16 pixel art)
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
    const alpha = (a / 255) * this.globalAlpha;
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

  setPixelHex(x, y, color) {
    const [r, g, b, a] = this.parseColor(color);
    this.setPixel(x, y, r, g, b, a);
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

  drawLine(x0, y0, x1, y1) {
    x0 = Math.round(x0);
    y0 = Math.round(y0);
    x1 = Math.round(x1);
    y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;

    const [r, g, b, a] = this.parseColor(this.fillStyle);
    while (true) {
      this.setPixel(x0, y0, r, g, b, a);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        x0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        y0 += sy;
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

  const compressed = zlib.deflateSync(scanlines, { level: 9 });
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
  console.log(`Saved: ${targetFile} (${pngBuf.length} bytes)`);
}

const outputDir = path.resolve('public/textures/maps/floors');
fs.mkdirSync(outputDir, { recursive: true });

function createTile(name, drawFn) {
  const c = new SimpleCanvas(16, 16);
  drawFn(c);
  const outPath = path.join(outputDir, `${name}.png`);
  saveCanvasPng(c, outPath);
}

// =========================================================================
// ACT 1: THE FORSAKEN VALLEY (FOREST & CASTLE)
// =========================================================================

/**
 * 1. mossy_cobblestone
 * Ancient rounded cobblestones with lush green moss thriving in the mortar crevices.
 * Palette:
 * - Crevices & Mortar: #1e293b, #334155
 * - Stone Body: #64748b, #475569
 * - Stone Highlights: #94a3b8, #cbd5e1
 * - Deep Moss: #14532d, #166534
 * - Lush Moss: #22c55e, #4ade80
 * - Moss Sprouts: #84cc16
 */
createTile('mossy_cobblestone', ctx => {
  // Base mortar crevice
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 16, 16);

  // Cobblestone 1 (Top Left: 7x6)
  ctx.fillStyle = '#475569';
  ctx.fillRect(1, 1, 6, 6);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(2, 2, 4, 4);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(2, 2, 3, 1);
  ctx.fillRect(2, 3, 1, 2);

  // Cobblestone 2 (Top Right: 7x7)
  ctx.fillStyle = '#475569';
  ctx.fillRect(9, 1, 6, 6);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(10, 2, 4, 4);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(10, 2, 3, 1);
  ctx.fillRect(10, 3, 1, 2);

  // Cobblestone 3 (Bottom Left: 8x6)
  ctx.fillStyle = '#475569';
  ctx.fillRect(1, 9, 7, 6);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(2, 10, 5, 4);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(2, 10, 4, 1);
  ctx.fillRect(2, 11, 1, 2);

  // Cobblestone 4 (Bottom Right: 6x6)
  ctx.fillStyle = '#475569';
  ctx.fillRect(10, 9, 5, 6);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(11, 10, 3, 4);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(11, 10, 2, 1);
  ctx.fillRect(11, 11, 1, 2);

  // Deep Moss Clusters in Mortar Seams
  ctx.fillStyle = '#14532d';
  ctx.fillRect(7, 2, 2, 5);
  ctx.fillRect(6, 7, 4, 2);
  ctx.fillRect(8, 8, 2, 5);
  ctx.fillRect(0, 7, 2, 2);
  ctx.fillRect(14, 7, 2, 2);
  ctx.fillRect(3, 7, 4, 2);

  // Bright Vibrant Moss Highlights
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(7, 3, 1, 3);
  ctx.fillRect(6, 8, 3, 1);
  ctx.fillRect(8, 9, 1, 3);
  ctx.fillRect(1, 7, 1, 1);
  ctx.fillRect(14, 8, 1, 1);

  // Moss Overgrowth onto stones
  ctx.fillStyle = '#4ade80';
  ctx.setPixelHex(6, 4, '#4ade80');
  ctx.setPixelHex(7, 7, '#4ade80');
  ctx.setPixelHex(9, 8, '#4ade80');
  ctx.setPixelHex(4, 9, '#84cc16');
  ctx.setPixelHex(10, 4, '#84cc16');
});

/**
 * 2. autumn_leaves
 * Dark rich loam with fallen autumn leaves scattered organically across the forest floor.
 * Palette:
 * - Earth Soil: #451a03, #5c4033, #78350f, #8c6239
 * - Scarlet Leaf: #991b1b, #dc2626
 * - Burnt Orange Leaf: #c2410c, #ea580c, #f97316
 * - Golden Amber Leaf: #d97706, #f59e0b, #fde047
 */
createTile('autumn_leaves', ctx => {
  // Rich forest loam base
  ctx.fillStyle = '#5c4033';
  ctx.fillRect(0, 0, 16, 16);

  // Texture soil grain
  ctx.fillStyle = '#451a03';
  ctx.fillRect(1, 2, 2, 2);
  ctx.fillRect(8, 0, 3, 2);
  ctx.fillRect(13, 5, 2, 2);
  ctx.fillRect(5, 8, 3, 2);
  ctx.fillRect(11, 12, 3, 2);
  ctx.fillRect(2, 14, 3, 2);

  ctx.fillStyle = '#78350f';
  ctx.fillRect(3, 4, 3, 2);
  ctx.fillRect(10, 3, 2, 2);
  ctx.fillRect(0, 9, 3, 2);
  ctx.fillRect(7, 11, 2, 2);

  // Leaf 1: Scarlet Maple Leaf (top-left)
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(2, 2, 3, 3);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(3, 2, 2, 2);
  ctx.setPixelHex(4, 1, '#ea580c');
  ctx.setPixelHex(1, 4, '#451a03'); // Stem

  // Leaf 2: Golden Amber Oak Leaf (top-right)
  ctx.fillStyle = '#b45309';
  ctx.fillRect(11, 2, 3, 3);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(11, 3, 2, 2);
  ctx.setPixelHex(12, 4, '#fde047');
  ctx.setPixelHex(14, 1, '#451a03'); // Stem

  // Leaf 3: Burnt Orange Fallen Leaf (center-right)
  ctx.fillStyle = '#c2410c';
  ctx.fillRect(9, 7, 4, 2);
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(10, 7, 2, 2);
  ctx.setPixelHex(11, 8, '#f97316');
  ctx.setPixelHex(8, 8, '#451a03'); // Stem

  // Leaf 4: Crimson Small Leaf (center-left)
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(3, 8, 2, 3);
  ctx.fillStyle = '#dc2626';
  ctx.setPixelHex(4, 9, '#dc2626');
  ctx.setPixelHex(3, 10, '#f97316');

  // Leaf 5: Golden Leaf Cluster (bottom-left)
  ctx.fillStyle = '#b45309';
  ctx.fillRect(3, 12, 3, 2);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(4, 12, 2, 1);
  ctx.setPixelHex(5, 13, '#fde047');

  // Leaf 6: Bright Orange Leaf (bottom-right)
  ctx.fillStyle = '#c2410c';
  ctx.fillRect(12, 11, 3, 3);
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(12, 12, 2, 2);
  ctx.setPixelHex(13, 11, '#f97316');
  ctx.setPixelHex(11, 14, '#451a03'); // Stem

  // Tiny scattered leaf flecks
  ctx.setPixelHex(7, 5, '#ea580c');
  ctx.setPixelHex(8, 14, '#f59e0b');
  ctx.setPixelHex(1, 11, '#dc2626');
});

/**
 * 3. ruined_tiles
 * Broken stone pavers with deep dark fracture cracks, chipped corners, and exposed gritty substrate.
 * Palette:
 * - Grout & Fissures: #09090b, #18181b
 * - Stone Base: #3f3f46, #52525b
 * - Stone Highlights: #71717a, #a1a1aa
 * - Chipped Mortar: #27272a
 */
createTile('ruined_tiles', ctx => {
  // Tile base paver
  ctx.fillStyle = '#52525b';
  ctx.fillRect(0, 0, 16, 16);

  // Grout borders (2x2 grid pavers: 8x8 each)
  ctx.fillStyle = '#18181b';
  ctx.fillRect(0, 7, 16, 2);
  ctx.fillRect(7, 0, 2, 16);

  // Bevel highlights on intact paver edges
  ctx.fillStyle = '#71717a';
  ctx.fillRect(1, 1, 5, 1);
  ctx.fillRect(1, 1, 1, 5);
  ctx.fillRect(10, 1, 5, 1);
  ctx.fillRect(10, 1, 1, 5);
  ctx.fillRect(1, 10, 5, 1);
  ctx.fillRect(1, 10, 1, 5);
  ctx.fillRect(10, 10, 5, 1);
  ctx.fillRect(10, 10, 1, 5);

  // Tile 1 (Top Left) Jagged diagonal crack
  ctx.fillStyle = '#09090b';
  ctx.setPixelHex(2, 1, '#09090b');
  ctx.setPixelHex(3, 2, '#09090b');
  ctx.setPixelHex(4, 3, '#09090b');
  ctx.setPixelHex(4, 4, '#09090b');
  ctx.setPixelHex(5, 5, '#09090b');
  ctx.setPixelHex(6, 6, '#09090b');
  // Highlight along crack edge
  ctx.setPixelHex(3, 1, '#71717a');
  ctx.setPixelHex(5, 4, '#71717a');

  // Tile 2 (Top Right) Broken chipped corner
  ctx.fillStyle = '#27272a';
  ctx.fillRect(13, 4, 3, 3);
  ctx.fillStyle = '#09090b';
  ctx.fillRect(14, 5, 2, 2);
  ctx.setPixelHex(12, 3, '#09090b');
  ctx.setPixelHex(13, 3, '#09090b');

  // Tile 3 (Bottom Left) Shattered corner & fracture branching
  ctx.fillStyle = '#09090b';
  ctx.setPixelHex(2, 14, '#09090b');
  ctx.setPixelHex(3, 13, '#09090b');
  ctx.setPixelHex(4, 12, '#09090b');
  ctx.setPixelHex(4, 11, '#09090b');
  ctx.setPixelHex(5, 10, '#09090b');
  // Branch
  ctx.setPixelHex(5, 12, '#09090b');
  ctx.setPixelHex(6, 12, '#09090b');
  ctx.fillStyle = '#27272a';
  ctx.fillRect(0, 13, 2, 3);

  // Tile 4 (Bottom Right) Heavy fracture through middle
  ctx.fillStyle = '#09090b';
  ctx.setPixelHex(10, 14, '#09090b');
  ctx.setPixelHex(11, 13, '#09090b');
  ctx.setPixelHex(12, 13, '#09090b');
  ctx.setPixelHex(13, 12, '#09090b');
  ctx.setPixelHex(14, 11, '#09090b');
  ctx.setPixelHex(15, 11, '#09090b');

  // Weathered pits / stone pockmarks
  ctx.fillStyle = '#3f3f46';
  ctx.fillRect(3, 5, 2, 1);
  ctx.fillRect(11, 4, 1, 2);
  ctx.fillRect(12, 9, 2, 1);
  ctx.fillRect(4, 14, 1, 1);

  // Pale dust glints
  ctx.setPixelHex(2, 3, '#a1a1aa');
  ctx.setPixelHex(11, 2, '#a1a1aa');
  ctx.setPixelHex(9, 12, '#a1a1aa');
});

/**
 * 4. cemetery_soil
 * Desaturated cold, dark cemetery earth with small weathered bone fragments and cold gray pebbles.
 * Palette:
 * - Cemetery Earth: #1c1917, #292524, #1e1b2e (cold undertone)
 * - Soil Loam: #44403c
 * - Bone Fragments: #e2e8f0, #f8fafc, #94a3b8
 * - Pebbles: #475569, #64748b
 */
createTile('cemetery_soil', ctx => {
  // Cold, dark cemetery soil base
  ctx.fillStyle = '#292524';
  ctx.fillRect(0, 0, 16, 16);

  // Cold purple-dark shadow patches
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(1, 1, 5, 4);
  ctx.fillRect(9, 0, 4, 3);
  ctx.fillRect(0, 8, 4, 5);
  ctx.fillRect(11, 7, 4, 4);
  ctx.fillRect(6, 12, 6, 4);

  // Cold soil loam texture
  ctx.fillStyle = '#44403c';
  ctx.fillRect(6, 2, 2, 2);
  ctx.fillRect(14, 4, 2, 2);
  ctx.fillRect(3, 7, 3, 2);
  ctx.fillRect(8, 8, 2, 2);
  ctx.fillRect(1, 14, 2, 2);
  ctx.fillRect(13, 13, 2, 2);

  // Bone Fragment 1: Broken rib / small bone shard (top center-right)
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(9, 3, 4, 2);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(9, 3, 3, 1);
  ctx.setPixelHex(12, 4, '#e2e8f0');

  // Bone Fragment 2: Small bone knuckle / vertebra (bottom left)
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(3, 11, 3, 2);
  ctx.fillStyle = '#f8fafc';
  ctx.setPixelHex(3, 11, '#f8fafc');
  ctx.setPixelHex(4, 11, '#e2e8f0');
  ctx.setPixelHex(5, 12, '#cbd5e1');

  // Cold gray pebbles scattered
  ctx.fillStyle = '#475569';
  ctx.fillRect(2, 4, 2, 2);
  ctx.setPixelHex(2, 4, '#64748b');

  ctx.fillStyle = '#475569';
  ctx.fillRect(12, 9, 2, 2);
  ctx.setPixelHex(12, 9, '#64748b');

  ctx.fillStyle = '#475569';
  ctx.fillRect(7, 14, 2, 1);
  ctx.setPixelHex(7, 14, '#64748b');

  // Single tiny bone splinter
  ctx.setPixelHex(7, 6, '#f8fafc');
  ctx.setPixelHex(8, 6, '#94a3b8');
});

// =========================================================================
// ACT 2: THE SUNKEN CATACOMBS (DOCKS, SWAMP & SUNKEN RUINS)
// =========================================================================

/**
 * 5. toxic_mud
 * Thick, murky swamp mire with foul poisonous bubbles rising and popping with venomous sheen.
 * Palette:
 * - Deep Mire: #142012, #1f2d1b
 * - Swamp Mud Base: #283618, #3b4d25
 * - Toxic Slime: #4d7c0f, #65a30d
 * - Bubble & Foam: #84cc16, #a3e635, #bef264, #f7fee7
 */
createTile('toxic_mud', ctx => {
  // Dark swamp mire base
  ctx.fillStyle = '#283618';
  ctx.fillRect(0, 0, 16, 16);

  // Deep murky silt eddies
  ctx.fillStyle = '#1a2411';
  ctx.fillRect(0, 1, 4, 4);
  ctx.fillRect(9, 0, 5, 3);
  ctx.fillRect(1, 9, 5, 4);
  ctx.fillRect(11, 8, 4, 5);
  ctx.fillRect(6, 13, 6, 3);

  // Surface toxic slime streaks
  ctx.fillStyle = '#4d7c0f';
  ctx.fillRect(4, 2, 4, 2);
  ctx.fillRect(12, 3, 3, 2);
  ctx.fillRect(6, 6, 5, 2);
  ctx.fillRect(0, 14, 4, 2);
  ctx.fillRect(7, 11, 4, 2);

  // Big Toxic Bubble 1 (Center-Left: 4x4)
  ctx.fillStyle = '#142012'; // Shadow rim
  ctx.fillRect(3, 4, 4, 4);
  ctx.fillStyle = '#65a30d'; // Bubble body
  ctx.fillRect(3, 4, 3, 3);
  ctx.fillStyle = '#84cc16';
  ctx.fillRect(4, 4, 2, 2);
  ctx.setPixelHex(4, 4, '#d9f99d'); // Specular glint
  ctx.setPixelHex(5, 5, '#bef264');

  // Small Toxic Bubble 2 (Bottom-Right: 3x3)
  ctx.fillStyle = '#142012';
  ctx.fillRect(10, 10, 3, 3);
  ctx.fillStyle = '#84cc16';
  ctx.fillRect(10, 10, 2, 2);
  ctx.setPixelHex(10, 10, '#f7fee7'); // Specular glint

  // Tiny bubbling pustule (Top-Right: 2x2)
  ctx.fillStyle = '#65a30d';
  ctx.fillRect(12, 1, 2, 2);
  ctx.setPixelHex(12, 1, '#bef264');

  // Popped Bubble Residue (ring with foam)
  ctx.fillStyle = '#65a30d';
  ctx.fillRect(7, 8, 3, 3);
  ctx.fillStyle = '#1a2411';
  ctx.fillRect(8, 9, 1, 1); // Open center
  ctx.setPixelHex(7, 8, '#a3e635');
  ctx.setPixelHex(9, 10, '#84cc16');

  // Phosphorescent venom flecks
  ctx.setPixelHex(1, 7, '#bef264');
  ctx.setPixelHex(14, 7, '#bef264');
  ctx.setPixelHex(6, 14, '#a3e635');
});

/**
 * 6. sunken_tiles
 * Decorative blue-green mosaic pavers submerged in shallow water with rippling caustic light reflections.
 * Palette:
 * - Submerged Paver: #0f4c5c, #115e59
 * - Deep Water Grout: #042f2e, #022c22
 * - Shallow Water Tint: #0d9488, #14b8a6
 * - Caustic Light Waves: #5eead4, #99f6e4, #f0fdfa
 */
createTile('sunken_tiles', ctx => {
  // Submerged aquamarine paver base
  ctx.fillStyle = '#115e59';
  ctx.fillRect(0, 0, 16, 16);

  // Submerged mosaic grid lines (4 quadrants)
  ctx.fillStyle = '#042f2e';
  ctx.fillRect(0, 7, 16, 2);
  ctx.fillRect(7, 0, 2, 16);

  // Tile depth shading
  ctx.fillStyle = '#0f4c5c';
  ctx.fillRect(2, 2, 4, 4);
  ctx.fillRect(10, 2, 4, 4);
  ctx.fillRect(2, 10, 4, 4);
  ctx.fillRect(10, 10, 4, 4);

  // Teal stone highlights
  ctx.fillStyle = '#0d9488';
  ctx.fillRect(1, 1, 4, 1);
  ctx.fillRect(1, 1, 1, 4);
  ctx.fillRect(9, 1, 4, 1);
  ctx.fillRect(9, 1, 1, 4);
  ctx.fillRect(1, 9, 4, 1);
  ctx.fillRect(1, 9, 1, 4);
  ctx.fillRect(9, 9, 4, 1);
  ctx.fillRect(9, 9, 1, 4);

  // Wavy caustic light ripple 1 (diagonal across top-left to bottom-right)
  ctx.fillStyle = '#14b8a6';
  ctx.fillRect(2, 5, 3, 1);
  ctx.fillRect(5, 4, 2, 1);
  ctx.fillRect(7, 3, 3, 1);
  ctx.fillRect(10, 2, 2, 1);

  ctx.fillStyle = '#5eead4';
  ctx.fillRect(3, 5, 2, 1);
  ctx.fillRect(7, 3, 2, 1);
  ctx.setPixelHex(4, 5, '#f0fdfa');
  ctx.setPixelHex(8, 3, '#f0fdfa');

  // Wavy caustic light ripple 2 (lower wave)
  ctx.fillStyle = '#14b8a6';
  ctx.fillRect(1, 12, 3, 1);
  ctx.fillRect(4, 11, 3, 1);
  ctx.fillRect(7, 12, 3, 1);
  ctx.fillRect(10, 13, 3, 1);
  ctx.fillRect(13, 12, 2, 1);

  ctx.fillStyle = '#5eead4';
  ctx.fillRect(5, 11, 2, 1);
  ctx.fillRect(11, 13, 2, 1);
  ctx.setPixelHex(5, 11, '#f0fdfa');
  ctx.setPixelHex(11, 13, '#f0fdfa');

  // Center mosaic accent
  ctx.setPixelHex(7, 7, '#99f6e4');
  ctx.setPixelHex(8, 8, '#5eead4');
});

/**
 * 7. wet_pebbles
 * Drenched riverbed and cavern gravel with glistening rounded stones and dark puddle water.
 * Palette:
 * - Wet Crevices & Water: #090d16, #0f172a
 * - Slate River Stones: #334155, #475569, #64748b
 * - Wet Muddy Stones: #44403c, #57534e, #78716c
 * - Wet Highlights: #94a3b8, #cbd5e1, #ffffff
 */
createTile('wet_pebbles', ctx => {
  // Puddle water / deep dark gaps base
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 16, 16);

  // Pebble 1: Large smooth slate stone (Top-Left: 6x5)
  ctx.fillStyle = '#334155';
  ctx.fillRect(1, 1, 5, 4);
  ctx.fillStyle = '#475569';
  ctx.fillRect(2, 1, 3, 3);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(2, 2, 2, 2);
  ctx.setPixelHex(2, 2, '#cbd5e1'); // Specular glint
  ctx.setPixelHex(3, 2, '#ffffff');

  // Pebble 2: Warm river stone (Top-Right: 5x5)
  ctx.fillStyle = '#44403c';
  ctx.fillRect(8, 1, 5, 4);
  ctx.fillStyle = '#57534e';
  ctx.fillRect(9, 2, 3, 3);
  ctx.fillStyle = '#78716c';
  ctx.fillRect(9, 2, 2, 2);
  ctx.setPixelHex(10, 2, '#d6d3d1');
  ctx.setPixelHex(10, 3, '#ffffff');

  // Pebble 3: Small slate stone (Top-Far Right: 2x3)
  ctx.fillStyle = '#334155';
  ctx.fillRect(14, 2, 2, 3);
  ctx.setPixelHex(14, 2, '#64748b');

  // Pebble 4: Medium round stone (Center: 5x4)
  ctx.fillStyle = '#334155';
  ctx.fillRect(5, 6, 5, 4);
  ctx.fillStyle = '#475569';
  ctx.fillRect(6, 6, 3, 3);
  ctx.setPixelHex(6, 7, '#94a3b8');
  ctx.setPixelHex(7, 7, '#ffffff');

  // Pebble 5: Elongated river pebble (Center-Left: 4x4)
  ctx.fillStyle = '#44403c';
  ctx.fillRect(0, 7, 4, 3);
  ctx.fillStyle = '#57534e';
  ctx.fillRect(1, 7, 2, 2);
  ctx.setPixelHex(2, 7, '#d6d3d1');

  // Pebble 6: Large bottom-left stone (6x5)
  ctx.fillStyle = '#334155';
  ctx.fillRect(1, 11, 5, 4);
  ctx.fillStyle = '#475569';
  ctx.fillRect(2, 11, 3, 3);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(2, 12, 2, 2);
  ctx.setPixelHex(3, 12, '#cbd5e1');
  ctx.setPixelHex(3, 13, '#ffffff');

  // Pebble 7: Medium bottom-center stone (5x4)
  ctx.fillStyle = '#44403c';
  ctx.fillRect(7, 11, 4, 4);
  ctx.fillStyle = '#57534e';
  ctx.fillRect(8, 12, 2, 2);
  ctx.setPixelHex(8, 12, '#a8a29e');

  // Pebble 8: Bottom-right stone (5x4)
  ctx.fillStyle = '#334155';
  ctx.fillRect(12, 10, 4, 4);
  ctx.fillStyle = '#475569';
  ctx.fillRect(12, 11, 3, 3);
  ctx.setPixelHex(13, 11, '#94a3b8');
  ctx.setPixelHex(14, 11, '#ffffff');

  // Tiny wet pebbles in interstitial puddles
  ctx.setPixelHex(6, 2, '#64748b');
  ctx.setPixelHex(11, 6, '#78716c');
  ctx.setPixelHex(0, 15, '#64748b');
  ctx.setPixelHex(12, 15, '#64748b');
});

/**
 * 8. rotted_planks
 * Waterlogged, dark, decayed dock planks with soggy rot, mossy mildew, and rusted iron nail heads.
 * Palette:
 * - Blackened Wet Rot Gaps: #140d0a, #1c130e
 * - Waterlogged Timber: #2d1d16, #3e271e, #4a3025
 * - Weathered Grain: #5c3c2e, #734c3a
 * - Algae Mildew: #2d3a24, #3d4f31
 * - Rusted Nails: #7c2d12, #9a3412
 */
createTile('rotted_planks', ctx => {
  // Dark rotted wood base
  ctx.fillStyle = '#3e271e';
  ctx.fillRect(0, 0, 16, 16);

  // Horizontal plank seams (plank 1: y 0-4, plank 2: y 5-9, plank 3: y 10-15)
  ctx.fillStyle = '#140d0a';
  ctx.fillRect(0, 4, 16, 2);
  ctx.fillRect(0, 10, 16, 2);

  // Plank 1 (Top: y 0-3)
  ctx.fillStyle = '#4a3025';
  ctx.fillRect(0, 0, 16, 4);
  ctx.fillStyle = '#5c3c2e';
  ctx.fillRect(2, 1, 8, 2);
  ctx.fillRect(12, 1, 4, 2);
  // Rot cavity on plank 1
  ctx.fillStyle = '#1c130e';
  ctx.fillRect(6, 1, 3, 2);
  ctx.setPixelHex(7, 2, '#140d0a');
  // Algae stain
  ctx.fillStyle = '#2d3a24';
  ctx.fillRect(9, 2, 2, 2);

  // Plank 2 (Middle: y 5-9)
  ctx.fillStyle = '#2d1d16'; // Darker rotting plank
  ctx.fillRect(0, 5, 16, 5);
  ctx.fillStyle = '#3e271e';
  ctx.fillRect(1, 6, 14, 3);
  ctx.fillStyle = '#5c3c2e';
  ctx.fillRect(3, 7, 6, 1);
  ctx.fillRect(11, 7, 4, 1);
  // Large decayed hole on plank 2
  ctx.fillStyle = '#140d0a';
  ctx.fillRect(1, 7, 3, 2);
  ctx.fillRect(9, 6, 2, 2);
  // Algae mildew
  ctx.fillStyle = '#3d4f31';
  ctx.fillRect(4, 8, 3, 1);
  ctx.setPixelHex(3, 9, '#2d3a24');

  // Plank 3 (Bottom: y 11-15)
  ctx.fillStyle = '#4a3025';
  ctx.fillRect(0, 11, 16, 5);
  ctx.fillStyle = '#5c3c2e';
  ctx.fillRect(1, 12, 14, 3);
  ctx.fillStyle = '#734c3a';
  ctx.fillRect(2, 13, 9, 1);
  // Waterlogged splinter gouge
  ctx.fillStyle = '#1c130e';
  ctx.fillRect(11, 13, 4, 2);
  // Algae stain
  ctx.fillStyle = '#2d3a24';
  ctx.fillRect(12, 12, 2, 1);

  // Rusted Iron Nails
  ctx.fillStyle = '#7c2d12';
  ctx.setPixelHex(1, 2, '#7c2d12');
  ctx.setPixelHex(1, 1, '#9a3412');

  ctx.setPixelHex(14, 8, '#7c2d12');
  ctx.setPixelHex(14, 7, '#9a3412');

  ctx.setPixelHex(2, 14, '#7c2d12');
  ctx.setPixelHex(2, 13, '#9a3412');
});

// =========================================================================
// ACT 3: THE MOLTEN BASTION (VOLCANIC CITADEL, FORGE & MAGMA)
// =========================================================================

/**
 * 9. ash_ground
 * Dark volcanic ash and cinder bed with scattered dormant pumice and glowing hot red/amber embers smoldering.
 * Palette:
 * - Deep Charcoal Cinder: #09090b, #18181b
 * - Volcanic Ash: #27272a, #3f3f46
 * - Ash Highlights: #52525b
 * - Smoldering Embers: #7f1d1d, #b91c1c, #ea580c, #f59e0b, #fef08a
 */
createTile('ash_ground', ctx => {
  // Deep volcanic ash bed base
  ctx.fillStyle = '#27272a';
  ctx.fillRect(0, 0, 16, 16);

  // Dark charcoal cinder pits
  ctx.fillStyle = '#18181b';
  ctx.fillRect(1, 1, 4, 3);
  ctx.fillRect(8, 0, 5, 4);
  ctx.fillRect(0, 8, 4, 4);
  ctx.fillRect(10, 8, 5, 4);
  ctx.fillRect(4, 12, 7, 3);

  // Fine ash dusting layers
  ctx.fillStyle = '#3f3f46';
  ctx.fillRect(5, 2, 3, 2);
  ctx.fillRect(13, 4, 2, 3);
  ctx.fillRect(4, 6, 4, 2);
  ctx.fillRect(1, 13, 3, 2);
  ctx.fillRect(11, 12, 3, 2);

  // Soft ash highlights
  ctx.fillStyle = '#52525b';
  ctx.setPixelHex(6, 2, '#52525b');
  ctx.setPixelHex(14, 5, '#52525b');
  ctx.setPixelHex(5, 7, '#52525b');
  ctx.setPixelHex(2, 14, '#52525b');

  // Smoldering Ember Cluster 1 (Top-Left)
  ctx.fillStyle = '#7f1d1d'; // Crimson heat halo
  ctx.fillRect(2, 2, 3, 3);
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(3, 2, 2, 2);
  ctx.setPixelHex(3, 3, '#fef08a'); // White-hot core
  ctx.setPixelHex(4, 2, '#f59e0b');

  // Smoldering Ember Cluster 2 (Center-Right)
  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(9, 6, 4, 3);
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(10, 6, 3, 2);
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(10, 7, 2, 1);
  ctx.setPixelHex(11, 7, '#fef08a'); // Incandescent coal

  // Smoldering Ember Cluster 3 (Bottom-Left)
  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(6, 13, 3, 2);
  ctx.setPixelHex(7, 13, '#ea580c');
  ctx.setPixelHex(8, 14, '#f59e0b');

  // Lone burning sparks
  ctx.setPixelHex(13, 1, '#ea580c');
  ctx.setPixelHex(1, 9, '#f59e0b');
  ctx.setPixelHex(14, 11, '#ea580c');
});

/**
 * 10. metal_grate
 * Heavy industrial wrought iron drainage grate with metallic highlights spanning over an abyss.
 * Palette:
 * - Abyss Pit: #020617, #09090b
 * - Iron Grate Bar Shadows: #0f172a, #1e293b
 * - Industrial Iron Body: #334155, #475569
 * - Metal Highlights: #64748b, #94a3b8, #cbd5e1
 * - Rivet Studs: #f1f5f9
 */
createTile('metal_grate', ctx => {
  // Deep bottomless abyss under grate
  ctx.fillStyle = '#020617';
  ctx.fillRect(0, 0, 16, 16);

  // Outer border rim of iron frame
  ctx.fillStyle = '#334155';
  ctx.strokeRect(0, 0, 16, 16);
  ctx.fillStyle = '#475569';
  ctx.strokeRect(1, 1, 14, 14);

  // Bevel highlight on outer frame (top & left)
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, 0, 16, 1);
  ctx.fillRect(0, 0, 1, 16);
  ctx.fillStyle = '#1e293b'; // Shadow on bottom & right
  ctx.fillRect(0, 15, 16, 1);
  ctx.fillRect(15, 0, 1, 16);

  // Horizontal iron bars (y = 5, y = 10)
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(2, 6, 12, 1);
  ctx.fillRect(2, 11, 12, 1);
  ctx.fillStyle = '#475569';
  ctx.fillRect(2, 5, 12, 1);
  ctx.fillRect(2, 10, 12, 1);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(3, 5, 10, 1);
  ctx.fillRect(3, 10, 10, 1);

  // Vertical iron bars (x = 5, x = 10)
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(6, 2, 1, 12);
  ctx.fillRect(11, 2, 1, 12);
  ctx.fillStyle = '#475569';
  ctx.fillRect(5, 2, 1, 12);
  ctx.fillRect(10, 2, 1, 12);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(5, 3, 1, 10);
  ctx.fillRect(10, 3, 1, 10);

  // Cross intersections & heavy steel rivets
  ctx.fillStyle = '#64748b';
  ctx.fillRect(4, 4, 3, 3);
  ctx.fillRect(9, 4, 3, 3);
  ctx.fillRect(4, 9, 3, 3);
  ctx.fillRect(9, 9, 3, 3);

  // Bright rivet shine
  ctx.setPixelHex(5, 5, '#cbd5e1');
  ctx.setPixelHex(10, 5, '#cbd5e1');
  ctx.setPixelHex(5, 10, '#cbd5e1');
  ctx.setPixelHex(10, 10, '#cbd5e1');

  // Corner rivets on frame
  ctx.setPixelHex(1, 1, '#f1f5f9');
  ctx.setPixelHex(14, 1, '#f1f5f9');
  ctx.setPixelHex(1, 14, '#94a3b8');
  ctx.setPixelHex(14, 14, '#94a3b8');
});

/**
 * 11. sulfur_crust
 * Toxic volcanic hydrothermal crust coated in vivid crystalline yellow sulfur with jagged burnt-orange fissures.
 * Palette:
 * - Scorched Rock Base: #292524, #451a03
 * - Fissure Crevices: #713f12, #854d0e
 * - Ochre Mineral: #a16207, #ca8a04
 * - Vivid Sulfur Yellow: #eab308, #facc15
 * - Crystalline Pale Sulfur: #fef08a, #fef9c3
 */
createTile('sulfur_crust', ctx => {
  // Volcanic sulfur rock base
  ctx.fillStyle = '#ca8a04';
  ctx.fillRect(0, 0, 16, 16);

  // Scorched basalt patches
  ctx.fillStyle = '#451a03';
  ctx.fillRect(1, 1, 4, 3);
  ctx.fillRect(10, 0, 4, 4);
  ctx.fillRect(0, 10, 4, 4);
  ctx.fillRect(11, 10, 4, 4);

  ctx.fillStyle = '#713f12';
  ctx.fillRect(3, 2, 3, 2);
  ctx.fillRect(12, 2, 3, 2);
  ctx.fillRect(2, 11, 3, 2);
  ctx.fillRect(10, 12, 3, 2);

  // Deep mineral sulfur fields
  ctx.fillStyle = '#eab308';
  ctx.fillRect(4, 3, 6, 6);
  ctx.fillRect(1, 5, 5, 5);
  ctx.fillRect(8, 6, 6, 5);

  // Bright yellow crust layers
  ctx.fillStyle = '#facc15';
  ctx.fillRect(5, 4, 4, 4);
  ctx.fillRect(2, 7, 3, 3);
  ctx.fillRect(9, 7, 4, 3);
  ctx.fillRect(6, 11, 4, 3);

  // Crystalline Pale Yellow Highlights
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(6, 5, 2, 2);
  ctx.fillRect(10, 8, 2, 1);
  ctx.fillRect(3, 8, 1, 1);
  ctx.fillRect(7, 12, 2, 1);

  // Brilliant crystalline glints
  ctx.setPixelHex(6, 5, '#fef9c3');
  ctx.setPixelHex(10, 8, '#fef9c3');

  // Jagged hydrothermal vent fissure line (branching across tile)
  ctx.fillStyle = '#451a03';
  ctx.setPixelHex(7, 0, '#451a03');
  ctx.setPixelHex(7, 1, '#713f12');
  ctx.setPixelHex(8, 2, '#451a03');
  ctx.setPixelHex(8, 3, '#713f12');
  ctx.setPixelHex(9, 4, '#451a03');
  // Branching to center
  ctx.setPixelHex(8, 5, '#713f12');
  ctx.setPixelHex(8, 6, '#451a03');
  ctx.setPixelHex(7, 7, '#713f12');
  ctx.setPixelHex(7, 8, '#451a03');
  ctx.setPixelHex(6, 9, '#713f12');
  ctx.setPixelHex(6, 10, '#451a03');
  ctx.setPixelHex(5, 11, '#713f12');
  ctx.setPixelHex(5, 12, '#451a03');
});

/**
 * 12. molten_cracks
 * Black obsidian rock heavily fractured with intense incandescent flowing magma glowing in the cracks.
 * Palette:
 * - Obsidian Rock: #09090b, #18181b, #27272a
 * - Purple Glass Sheen: #2e1065, #3b0764
 * - Molten Lava Heat Halo: #7f1d1d, #991b1b
 * - Flowing Magma: #dc2626, #ea580c, #f97316
 * - Incandescent Core: #facc15, #fef08a, #ffffff
 */
createTile('molten_cracks', ctx => {
  // Black obsidian rock base
  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, 0, 16, 16);

  // Obsidian facet blocks
  ctx.fillStyle = '#18181b';
  ctx.fillRect(1, 1, 6, 6);
  ctx.fillRect(9, 1, 6, 5);
  ctx.fillRect(1, 9, 5, 6);
  ctx.fillRect(9, 9, 6, 6);

  // Glassy obsidian highlights
  ctx.fillStyle = '#27272a';
  ctx.fillRect(2, 2, 4, 2);
  ctx.fillRect(10, 2, 4, 2);
  ctx.fillRect(2, 10, 3, 2);
  ctx.fillRect(10, 10, 4, 2);

  // Obsidian purple sheen dot
  ctx.setPixelHex(3, 2, '#3b0764');
  ctx.setPixelHex(11, 2, '#3b0764');
  ctx.setPixelHex(11, 10, '#3b0764');

  // Heat Halo (Crimson bleed around fissures)
  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(6, 0, 3, 16);
  ctx.fillRect(0, 6, 16, 3);
  // Diagonal branching halo
  ctx.fillRect(4, 7, 2, 2);
  ctx.fillRect(11, 6, 2, 2);

  // Red Magma Layer
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(7, 0, 1, 16);
  ctx.fillRect(0, 7, 16, 1);
  ctx.fillRect(8, 0, 1, 8);
  ctx.fillRect(6, 8, 1, 8);
  // Branch
  ctx.setPixelHex(3, 6, '#dc2626');
  ctx.setPixelHex(2, 5, '#dc2626');
  ctx.setPixelHex(12, 7, '#dc2626');
  ctx.setPixelHex(13, 8, '#dc2626');

  // Orange Hot Magma
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(7, 1, 1, 14);
  ctx.fillRect(1, 7, 14, 1);
  ctx.fillRect(6, 5, 3, 3); // Magma pool at intersection

  // Incandescent Yellow Core
  ctx.fillStyle = '#facc15';
  ctx.fillRect(7, 3, 1, 4);
  ctx.fillRect(7, 8, 1, 4);
  ctx.fillRect(3, 7, 4, 1);
  ctx.fillRect(8, 7, 4, 1);

  // Blinding White/Yellow core epicenter
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(6, 6, 3, 3);
  ctx.setPixelHex(7, 7, '#ffffff');
  ctx.setPixelHex(7, 4, '#fef08a');
  ctx.setPixelHex(10, 7, '#fef08a');
});

console.log('All 12 new procedural map floor tiles successfully generated!');
