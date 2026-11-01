const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// Minimal 2D Software Rasterizer Canvas for RotMG-style pixel art props
class SimpleCanvas {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.data = Buffer.alloc(width * height * 4); // RGBA (0,0,0,0 initialized)
    this.fillStyle = '#000000';
    this.globalAlpha = 1.0;
    this._ellipse = null;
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

  beginPath() {
    this._ellipse = null;
  }

  ellipse(cx, cy, rx, ry, rotation = 0, startAngle = 0, endAngle = Math.PI * 2) {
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

  fillCircle(cx, cy, r) {
    this.beginPath();
    this.ellipse(cx, cy, r, r);
    this.fill();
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

const outputDir = path.resolve('public/textures/maps/props');
fs.mkdirSync(outputDir, { recursive: true });

function createProp(name, width, height, drawFn) {
  const c = new SimpleCanvas(width, height);
  drawFn(c);
  const outPath = path.join(outputDir, `${name}.png`);
  saveCanvasPng(c, outPath);
}

// =========================================================================
// ACT 1: THE FORSAKEN VALLEY (FOREST & CASTLE)
// =========================================================================

/**
 * 1. prop_torch_post (16x24)
 * Tall wooden post with iron bracket supporting a blazing torch with golden embers.
 */
createProp('prop_torch_post', 16, 24, ctx => {
  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(8, 22, 5, 2);
  ctx.fill();

  // Wooden post base & shaft
  // Dark silhouette/outline
  ctx.fillStyle = '#271708';
  ctx.fillRect(6, 9, 4, 13);
  // Post wood body
  ctx.fillStyle = '#5c3a21';
  ctx.fillRect(7, 10, 2, 12);
  // Wood grain highlights
  ctx.fillStyle = '#854d0e';
  ctx.fillRect(7, 11, 1, 10);
  ctx.setPixelHex(7, 14, '#a16207');
  ctx.setPixelHex(7, 18, '#a16207');

  // Iron base ring / spikes in ground
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(6, 20, 4, 2);
  ctx.fillStyle = '#475569';
  ctx.setPixelHex(7, 20, '#64748b');

  // Iron bracket / torch sconce at the top
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(5, 7, 6, 3);
  ctx.fillRect(6, 8, 4, 2);
  ctx.fillStyle = '#334155';
  ctx.fillRect(5, 7, 6, 1);
  ctx.fillStyle = '#64748b';
  ctx.setPixelHex(5, 7, '#94a3b8');
  ctx.setPixelHex(10, 7, '#94a3b8');

  // Torch head / charcoal core
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(6, 6, 4, 2);

  // Blazing flame layers
  // Outer flame / fiery red-orange
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(6, 3, 4, 4);
  ctx.fillRect(7, 2, 2, 5);
  ctx.setPixelHex(5, 4, '#ea580c');
  ctx.setPixelHex(10, 4, '#ea580c');

  // Mid flame / bright orange
  ctx.fillStyle = '#f97316';
  ctx.fillRect(6, 3, 4, 3);
  ctx.fillRect(7, 2, 2, 4);

  // Inner flame / yellow
  ctx.fillStyle = '#facc15';
  ctx.fillRect(7, 3, 2, 3);
  ctx.setPixelHex(7, 2, '#facc15');

  // White-hot core
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(7, 4, 2, 2);
  ctx.setPixelHex(8, 3, '#fef08a');

  // Floating embers
  ctx.setPixelHex(6, 1, '#f97316');
  ctx.setPixelHex(9, 1, '#facc15');
  ctx.setPixelHex(5, 2, '#ea580c');
});

/**
 * 2. prop_crate_wood (16x16)
 * Sturdy wooden supply crate with iron corners, dark iron bands and steel rivets.
 */
createProp('prop_crate_wood', 16, 16, ctx => {
  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(8, 14, 6, 2);
  ctx.fill();

  // Dark outline / box background
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(2, 4, 12, 10);

  // Wooden planks body
  ctx.fillStyle = '#78350f';
  ctx.fillRect(3, 5, 10, 8);

  // Individual wood plank divisions (horizontal)
  ctx.fillStyle = '#451a03';
  ctx.fillRect(3, 7, 10, 1);
  ctx.fillRect(3, 10, 10, 1);

  // Wood highlights on planks
  ctx.fillStyle = '#92400e';
  ctx.fillRect(3, 5, 10, 1);
  ctx.fillRect(3, 8, 10, 1);
  ctx.fillRect(3, 11, 10, 1);

  ctx.fillStyle = '#b45309';
  ctx.setPixelHex(5, 5, '#d97706');
  ctx.setPixelHex(9, 8, '#d97706');

  // Iron frame / Corner reinforcements
  ctx.fillStyle = '#1e293b';
  // Top & bottom bands
  ctx.fillRect(2, 4, 12, 1);
  ctx.fillRect(2, 13, 12, 1);
  // Left & right bands
  ctx.fillRect(2, 4, 1, 10);
  ctx.fillRect(13, 4, 1, 10);

  // Diagonal iron brace (X-strap)
  ctx.fillStyle = '#334155';
  ctx.drawLine(3, 5, 12, 12);
  ctx.drawLine(3, 12, 12, 5);

  // Top highlight on iron
  ctx.fillStyle = '#64748b';
  ctx.fillRect(3, 4, 10, 1);

  // Steel rivets in corners & center
  ctx.fillStyle = '#cbd5e1';
  ctx.setPixelHex(3, 5, '#cbd5e1');
  ctx.setPixelHex(12, 5, '#cbd5e1');
  ctx.setPixelHex(3, 12, '#cbd5e1');
  ctx.setPixelHex(12, 12, '#cbd5e1');
  ctx.setPixelHex(7, 8, '#f8fafc');
  ctx.setPixelHex(8, 9, '#94a3b8');
});

/**
 * 3. prop_hay_bale (16x16)
 * Golden rolled hay bale tied with binding rope, loose straw fibers on edges.
 */
createProp('prop_hay_bale', 16, 16, ctx => {
  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(8, 14, 6, 2);
  ctx.fill();

  // Dark outline / shadow base of hay
  ctx.fillStyle = '#451a03';
  ctx.fillRect(2, 5, 12, 9);
  ctx.fillRect(3, 4, 10, 11);

  // Deep shadow underside
  ctx.fillStyle = '#713f12';
  ctx.fillRect(3, 6, 10, 8);

  // Rich golden straw body
  ctx.fillStyle = '#ca8a04';
  ctx.fillRect(3, 5, 10, 8);
  ctx.fillRect(4, 4, 8, 10);

  // Bright straw texture / flecks
  ctx.fillStyle = '#eab308';
  ctx.fillRect(3, 5, 10, 4);
  ctx.fillRect(4, 4, 8, 3);
  ctx.setPixelHex(4, 9, '#facc15');
  ctx.setPixelHex(7, 10, '#facc15');
  ctx.setPixelHex(11, 8, '#facc15');

  // Straw top highlights
  ctx.fillStyle = '#fde047';
  ctx.setPixelHex(4, 4, '#fef08a');
  ctx.setPixelHex(6, 4, '#fef08a');
  ctx.setPixelHex(8, 4, '#fef08a');
  ctx.setPixelHex(10, 4, '#fef08a');
  ctx.setPixelHex(5, 5, '#fde047');
  ctx.setPixelHex(9, 5, '#fde047');

  // Binding ropes wrapped around bale (x=5 and x=10)
  ctx.fillStyle = '#271708';
  ctx.fillRect(5, 4, 1, 10);
  ctx.fillRect(10, 4, 1, 10);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(6, 4, 1, 10);
  ctx.fillRect(11, 4, 1, 10);

  // Rope knot highlights
  ctx.fillStyle = '#d97706';
  ctx.setPixelHex(6, 8, '#f59e0b');
  ctx.setPixelHex(11, 8, '#f59e0b');

  // Loose straw strands sticking out
  ctx.setPixelHex(1, 8, '#ca8a04');
  ctx.setPixelHex(1, 11, '#eab308');
  ctx.setPixelHex(14, 7, '#eab308');
  ctx.setPixelHex(14, 10, '#ca8a04');
  ctx.setPixelHex(5, 3, '#fde047');
  ctx.setPixelHex(9, 3, '#facc15');
});

/**
 * 4. prop_shrine_stone (16x24)
 * Ancient slate obelisk shrine on stepped stone plinth, carved with glowing cyan rune.
 */
createProp('prop_shrine_stone', 16, 24, ctx => {
  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(8, 22, 6, 2);
  ctx.fill();

  // Tier 1 Base Plinth (12x3)
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(2, 20, 12, 3);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(3, 20, 10, 2);
  ctx.fillStyle = '#475569';
  ctx.fillRect(3, 20, 10, 1);

  // Tier 2 Middle Step (10x3)
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(3, 17, 10, 3);
  ctx.fillStyle = '#334155';
  ctx.fillRect(4, 17, 8, 2);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(4, 17, 8, 1);

  // Obelisk Monolith Shaft (x=5..10, y=4..16)
  // Dark slate outline
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(5, 4, 6, 13);
  // Pointed pyramidion cap
  ctx.fillRect(6, 2, 4, 2);
  ctx.setPixelHex(7, 1, '#0f172a');
  ctx.setPixelHex(8, 1, '#0f172a');

  // Stone body
  ctx.fillStyle = '#334155';
  ctx.fillRect(6, 4, 4, 13);
  ctx.fillRect(7, 2, 2, 2);

  // Left side light / highlight
  ctx.fillStyle = '#64748b';
  ctx.fillRect(6, 4, 1, 13);
  ctx.setPixelHex(6, 3, '#64748b');
  ctx.setPixelHex(7, 2, '#94a3b8');

  // Right side shadow
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(9, 4, 1, 13);

  // Ancient moss creeping on stone base
  ctx.fillStyle = '#14532d';
  ctx.setPixelHex(3, 20, '#15803d');
  ctx.setPixelHex(4, 21, '#16a34a');
  ctx.setPixelHex(11, 21, '#15803d');
  ctx.setPixelHex(5, 17, '#166534');
  ctx.setPixelHex(10, 18, '#14532d');

  // Glowing Celestial Rune carved in center (y=7..13)
  // Outer ambient glow
  ctx.fillStyle = 'rgba(6, 182, 212, 0.4)';
  ctx.fillRect(6, 7, 4, 7);

  // Rune glyph lines
  ctx.fillStyle = '#0891b2';
  ctx.setPixelHex(7, 7, '#0891b2');
  ctx.setPixelHex(8, 7, '#0891b2');
  ctx.setPixelHex(7, 8, '#06b6d4');
  ctx.setPixelHex(8, 8, '#06b6d4');
  ctx.setPixelHex(7, 9, '#22d3ee');
  ctx.setPixelHex(8, 9, '#22d3ee');
  ctx.setPixelHex(6, 9, '#0891b2');
  ctx.setPixelHex(9, 9, '#0891b2');
  ctx.setPixelHex(7, 10, '#06b6d4');
  ctx.setPixelHex(8, 10, '#06b6d4');
  ctx.setPixelHex(7, 11, '#22d3ee');
  ctx.setPixelHex(8, 11, '#22d3ee');
  ctx.setPixelHex(6, 12, '#0891b2');
  ctx.setPixelHex(9, 12, '#0891b2');
  ctx.setPixelHex(7, 13, '#0891b2');
  ctx.setPixelHex(8, 13, '#0891b2');

  // Intense glowing white-blue core
  ctx.fillStyle = '#ffffff';
  ctx.setPixelHex(7, 9, '#ffffff');
  ctx.setPixelHex(8, 9, '#cffafe');
  ctx.setPixelHex(7, 10, '#cffafe');
  ctx.setPixelHex(8, 10, '#ffffff');
});

// =========================================================================
// ACT 2: THE SUNKEN CATACOMBS / DOCKS
// =========================================================================

/**
 * 5. prop_dock_bollard (16x16)
 * Wooden harbor mooring bollard with thick coiled hemp rope and wet waterline algae.
 */
createProp('prop_dock_bollard', 16, 16, ctx => {
  // Ground / dock puddle shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(8, 14, 6, 2);
  ctx.fill();

  // Dark timber outline
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(4, 4, 8, 10);
  ctx.fillRect(5, 3, 6, 11);

  // Waterlogged timber body
  ctx.fillStyle = '#44403c';
  ctx.fillRect(5, 4, 6, 10);

  // Timber top beveled cap
  ctx.fillStyle = '#78716c';
  ctx.fillRect(5, 3, 6, 2);
  ctx.fillStyle = '#a8a29e';
  ctx.fillRect(6, 3, 4, 1);

  // Left shadow / right highlight on wood
  ctx.fillStyle = '#292524';
  ctx.fillRect(5, 5, 1, 9);
  ctx.fillStyle = '#57534e';
  ctx.fillRect(10, 5, 1, 9);

  // Coiled hemp mooring ropes wrapped around the bollard (y=7..11)
  // Deep rope crevice shadow
  ctx.fillStyle = '#451a03';
  ctx.fillRect(3, 7, 10, 5);

  // Rope turn 1 (top coil)
  ctx.fillStyle = '#92400e';
  ctx.fillRect(3, 7, 10, 1);
  ctx.fillStyle = '#d97706';
  ctx.setPixelHex(4, 7, '#f59e0b');
  ctx.setPixelHex(7, 7, '#f59e0b');
  ctx.setPixelHex(10, 7, '#f59e0b');

  // Rope turn 2 (mid coil)
  ctx.fillStyle = '#b45309';
  ctx.fillRect(3, 9, 10, 1);
  ctx.fillStyle = '#f59e0b';
  ctx.setPixelHex(5, 9, '#fbbf24');
  ctx.setPixelHex(8, 9, '#fbbf24');
  ctx.setPixelHex(11, 9, '#fbbf24');

  // Rope turn 3 (bottom coil)
  ctx.fillStyle = '#78350f';
  ctx.fillRect(4, 11, 8, 1);
  ctx.fillStyle = '#d97706';
  ctx.setPixelHex(6, 11, '#f59e0b');
  ctx.setPixelHex(9, 11, '#f59e0b');

  // Hanging loose rope end trailing to ground
  ctx.fillStyle = '#92400e';
  ctx.drawLine(12, 8, 13, 14);
  ctx.setPixelHex(13, 10, '#f59e0b');
  ctx.setPixelHex(13, 13, '#f59e0b');

  // Wet green algae and slime at the base
  ctx.fillStyle = '#14532d';
  ctx.fillRect(4, 12, 3, 2);
  ctx.fillRect(9, 12, 3, 2);
  ctx.fillStyle = '#16a34a';
  ctx.setPixelHex(4, 13, '#22c55e');
  ctx.setPixelHex(10, 13, '#22c55e');
});

/**
 * 6. prop_urn_sunken (16x16)
 * Ancient sunken terracotta/bronze amphora covered in sea moss, kelp and white barnacles.
 */
createProp('prop_urn_sunken', 16, 16, ctx => {
  // Water puddle / ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(8, 14, 6, 2);
  ctx.fill();

  // Dark silhouette outline
  ctx.fillStyle = '#042f2e';
  // Flared rim & neck
  ctx.fillRect(4, 2, 8, 3);
  ctx.fillRect(5, 4, 6, 2);
  // Wide amphora belly
  ctx.fillRect(3, 6, 10, 6);
  ctx.fillRect(4, 11, 8, 3);
  // Handles
  ctx.fillRect(2, 5, 2, 5);
  ctx.fillRect(12, 5, 2, 5);

  // Weathered bronze/patina ceramic body
  ctx.fillStyle = '#115e59';
  ctx.fillRect(5, 3, 6, 2);
  ctx.fillRect(4, 6, 8, 6);
  ctx.fillRect(5, 11, 6, 2);

  // Left highlight / specular volume
  ctx.fillStyle = '#14b8a6';
  ctx.fillRect(4, 6, 2, 5);
  ctx.fillRect(5, 3, 2, 2);
  ctx.fillStyle = '#5eead4';
  ctx.fillRect(5, 7, 1, 3);
  ctx.setPixelHex(5, 8, '#ccfbf1');

  // Right deep shade
  ctx.fillStyle = '#0f766e';
  ctx.fillRect(9, 6, 3, 6);
  ctx.fillRect(8, 3, 2, 2);
  ctx.fillStyle = '#042f2e';
  ctx.fillRect(10, 7, 2, 4);

  // Flared amphora rim with light edge
  ctx.fillStyle = '#0d9488';
  ctx.fillRect(4, 2, 8, 1);
  ctx.fillStyle = '#2dd4bf';
  ctx.fillRect(5, 2, 5, 1);
  ctx.setPixelHex(6, 2, '#ccfbf1');

  // Amphora hollow mouth
  ctx.fillStyle = '#021e1d';
  ctx.fillRect(6, 3, 4, 1);

  // Arched side loop handles
  ctx.fillStyle = '#0d9488';
  ctx.setPixelHex(2, 6, '#14b8a6');
  ctx.setPixelHex(2, 7, '#14b8a6');
  ctx.setPixelHex(3, 5, '#0d9488');
  ctx.setPixelHex(13, 6, '#0f766e');
  ctx.setPixelHex(13, 7, '#0f766e');
  ctx.setPixelHex(12, 5, '#0d9488');

  // Encrusted white calcified barnacles
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(4, 9, 2, 2);
  ctx.setPixelHex(4, 9, '#ffffff');
  ctx.setPixelHex(5, 10, '#cbd5e1');

  ctx.fillRect(8, 10, 2, 2);
  ctx.setPixelHex(9, 10, '#ffffff');
  ctx.setPixelHex(8, 11, '#94a3b8');

  ctx.setPixelHex(10, 8, '#f8fafc');
  ctx.setPixelHex(6, 12, '#cbd5e1');

  // Clinging emerald sea moss & kelp tendrils
  ctx.fillStyle = '#15803d';
  ctx.setPixelHex(3, 11, '#22c55e');
  ctx.setPixelHex(3, 12, '#16a34a');
  ctx.setPixelHex(4, 13, '#15803d');
  ctx.setPixelHex(7, 13, '#22c55e');
  ctx.setPixelHex(11, 12, '#16a34a');
  ctx.setPixelHex(12, 11, '#22c55e');
});

/**
 * 7. prop_toxic_mushroom (16x16)
 * Cluster of bioluminescent emerald/lime swamp fungi with glowing spore pustules.
 */
createProp('prop_toxic_mushroom', 16, 16, ctx => {
  // Ground shadow & toxic mire
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(8, 14, 6, 2);
  ctx.fill();

  // Toxic puddle ring
  ctx.fillStyle = '#064e3b';
  ctx.fillRect(3, 13, 10, 2);

  // Stalks (pale damp fungal flesh)
  // Big mushroom stalk
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(5, 8, 3, 6);
  ctx.fillStyle = '#334155';
  ctx.fillRect(6, 8, 2, 6);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(6, 9, 1, 4);

  // Small mushroom stalk (right)
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(10, 10, 2, 4);
  ctx.fillStyle = '#475569';
  ctx.setPixelHex(11, 10, '#64748b');

  // Big Mushroom Cap (center-left)
  // Dark silhouette outline
  ctx.fillStyle = '#022c22';
  ctx.fillRect(2, 4, 8, 5);
  ctx.fillRect(3, 3, 6, 6);

  // Emerald green flesh
  ctx.fillStyle = '#047857';
  ctx.fillRect(3, 4, 6, 4);
  ctx.fillRect(4, 3, 4, 5);

  // Virulent neon highlight
  ctx.fillStyle = '#10b981';
  ctx.fillRect(3, 4, 3, 2);
  ctx.fillRect(4, 3, 3, 2);

  // Luminescent toxic pustules (spores)
  ctx.fillStyle = '#84cc16';
  ctx.setPixelHex(4, 4, '#bef264');
  ctx.setPixelHex(6, 3, '#bef264');
  ctx.setPixelHex(7, 5, '#bef264');
  ctx.setPixelHex(3, 6, '#84cc16');

  // Small Mushroom Cap (right)
  ctx.fillStyle = '#022c22';
  ctx.fillRect(9, 7, 5, 4);
  ctx.fillStyle = '#059669';
  ctx.fillRect(10, 7, 3, 3);
  ctx.fillStyle = '#34d399';
  ctx.fillRect(10, 7, 2, 2);
  ctx.setPixelHex(11, 7, '#bef264');

  // Tiny Baby Fungi (far left)
  ctx.fillStyle = '#047857';
  ctx.fillRect(1, 11, 2, 2);
  ctx.setPixelHex(1, 11, '#84cc16');

  // Floating spores in air
  ctx.setPixelHex(5, 1, '#84cc16');
  ctx.setPixelHex(13, 4, '#bef264');
  ctx.setPixelHex(8, 2, '#d9f99d');
});

/**
 * 8. prop_ribcage_bones (16x16)
 * Ancient behemoth ribcage half-submerged in swamp mire with exposed ivory bones.
 */
createProp('prop_ribcage_bones', 16, 16, ctx => {
  // Mud puddle & ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.beginPath();
  ctx.ellipse(8, 14, 7, 2);
  ctx.fill();

  // Dark swamp mire pool
  ctx.fillStyle = '#064e3b';
  ctx.fillRect(1, 12, 14, 3);
  ctx.fillStyle = '#022c22';
  ctx.fillRect(2, 11, 12, 2);

  // Central spine column / vertebrae (horizontal segment at y=7..8)
  ctx.fillStyle = '#18181b';
  ctx.fillRect(2, 7, 12, 3);
  ctx.fillStyle = '#71717a';
  ctx.fillRect(3, 7, 10, 2);
  ctx.fillStyle = '#e4e4e7';
  ctx.fillRect(3, 7, 10, 1);
  ctx.fillStyle = '#ffffff';
  ctx.setPixelHex(4, 7, '#ffffff');
  ctx.setPixelHex(7, 7, '#ffffff');
  ctx.setPixelHex(10, 7, '#ffffff');

  // Prominent arched rib bones (bright ivory with solid dark under-shading)
  // Rib 1 (Far left)
  ctx.fillStyle = '#18181b';
  ctx.fillRect(2, 8, 2, 4);
  ctx.fillStyle = '#d4d4d8';
  ctx.fillRect(2, 8, 1, 4);
  ctx.setPixelHex(2, 7, '#ffffff');

  // Rib 2 (Left arch, curves high)
  ctx.fillStyle = '#18181b';
  ctx.fillRect(4, 3, 2, 6);
  ctx.fillRect(3, 5, 2, 4);
  ctx.fillStyle = '#f4f4f5';
  ctx.fillRect(4, 3, 1, 5);
  ctx.fillRect(3, 6, 1, 3);
  ctx.setPixelHex(4, 3, '#ffffff');
  ctx.setPixelHex(5, 3, '#ffffff');

  // Rib 3 (Center arch, tallest peak)
  ctx.fillStyle = '#18181b';
  ctx.fillRect(7, 2, 3, 7);
  ctx.fillStyle = '#f4f4f5';
  ctx.fillRect(8, 2, 1, 6);
  ctx.setPixelHex(7, 2, '#ffffff');
  ctx.setPixelHex(8, 2, '#ffffff');
  ctx.setPixelHex(9, 2, '#ffffff');

  // Rib 4 (Right arch, curves high)
  ctx.fillStyle = '#18181b';
  ctx.fillRect(10, 3, 2, 6);
  ctx.fillRect(11, 5, 2, 4);
  ctx.fillStyle = '#f4f4f5';
  ctx.fillRect(11, 3, 1, 5);
  ctx.fillRect(12, 6, 1, 3);
  ctx.setPixelHex(10, 3, '#ffffff');
  ctx.setPixelHex(11, 3, '#ffffff');

  // Rib 5 (Far right)
  ctx.fillStyle = '#18181b';
  ctx.fillRect(12, 8, 2, 4);
  ctx.fillStyle = '#d4d4d8';
  ctx.fillRect(13, 8, 1, 4);
  ctx.setPixelHex(13, 7, '#ffffff');

  // Swamp decay and algae clinging to bone roots
  ctx.fillStyle = '#14532d';
  ctx.setPixelHex(2, 12, '#16a34a');
  ctx.setPixelHex(5, 12, '#22c55e');
  ctx.setPixelHex(8, 12, '#16a34a');
  ctx.setPixelHex(11, 12, '#22c55e');
  ctx.setPixelHex(13, 12, '#15803d');
});

// =========================================================================
// ACT 3: THE MOLTEN BASTION / FORGES
// =========================================================================

/**
 * 9. prop_anvil_iron (16x16)
 * Heavy wrought-iron blacksmith anvil mounted on carved basalt stone with hot spark glow.
 */
createProp('prop_anvil_iron', 16, 16, ctx => {
  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath();
  ctx.ellipse(8, 14, 6, 2);
  ctx.fill();

  // Basalt stone block plinth (y=10..14)
  ctx.fillStyle = '#09090b';
  ctx.fillRect(3, 10, 10, 5);
  ctx.fillStyle = '#27272a';
  ctx.fillRect(4, 11, 8, 3);
  ctx.fillStyle = '#3f3f46';
  ctx.fillRect(4, 10, 8, 1);
  ctx.setPixelHex(4, 10, '#52525b');
  ctx.setPixelHex(11, 10, '#52525b');

  // Iron Anvil Base & Waist (y=7..10)
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(5, 7, 6, 3);
  ctx.fillRect(4, 9, 8, 2);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(6, 7, 4, 3);

  // Anvil Top Body (Horn, Face, Heel: y=4..7)
  // Dark silhouette outline
  ctx.fillStyle = '#020617';
  ctx.fillRect(2, 5, 12, 3);
  ctx.fillRect(1, 4, 4, 2); // Left horn tip
  ctx.fillRect(4, 4, 9, 3); // Face and heel

  // Forged steel body
  ctx.fillStyle = '#334155';
  ctx.fillRect(4, 5, 8, 2);
  ctx.fillStyle = '#475569';
  ctx.fillRect(4, 4, 8, 1);

  // Left tapered horn
  ctx.fillStyle = '#475569';
  ctx.fillRect(2, 5, 3, 1);
  ctx.fillStyle = '#64748b';
  ctx.setPixelHex(2, 4, '#64748b');
  ctx.setPixelHex(1, 5, '#334155');

  // Steel top strike face highlight
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(5, 4, 7, 1);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(7, 4, 3, 1);

  // Pritchel/Hardie hole on heel
  ctx.fillStyle = '#0f172a';
  ctx.setPixelHex(12, 4, '#0f172a');

  // Glowing hot iron billet / hammer strike mark in center
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(6, 4, 2, 1);
  ctx.setPixelHex(6, 4, '#facc15');
  ctx.setPixelHex(7, 4, '#ffffff');

  // Tiny fiery spark flying off
  ctx.setPixelHex(8, 2, '#f97316');
  ctx.setPixelHex(9, 1, '#fef08a');
});

/**
 * 10. prop_lava_geyser (16x16)
 * Volcanic cinder fumarole venting glowing incandescent magma and dark ash smoke plumes.
 */
createProp('prop_lava_geyser', 16, 16, ctx => {
  // Ground scorch / shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath();
  ctx.ellipse(8, 14, 7, 2);
  ctx.fill();

  // Ash-scorched base ring
  ctx.fillStyle = '#18181b';
  ctx.fillRect(2, 12, 12, 3);

  // Volcanic Cinder Cone flanks (y=8..13)
  ctx.fillStyle = '#09090b';
  ctx.fillRect(3, 10, 10, 3);
  ctx.fillRect(4, 8, 8, 3);

  // Jagged basalt rock texture
  ctx.fillStyle = '#27272a';
  ctx.fillRect(3, 11, 4, 2);
  ctx.fillRect(9, 11, 4, 2);
  ctx.fillRect(4, 9, 3, 2);
  ctx.fillRect(9, 9, 3, 2);

  ctx.fillStyle = '#3f3f46';
  ctx.setPixelHex(4, 10, '#52525b');
  ctx.setPixelHex(11, 10, '#52525b');

  // Magma fissure running down side
  ctx.fillStyle = '#b91c1c';
  ctx.drawLine(7, 9, 6, 13);
  ctx.fillStyle = '#f97316';
  ctx.setPixelHex(7, 10, '#f97316');
  ctx.setPixelHex(6, 12, '#facc15');

  // Vent Crater Caldera Opening (y=6..8)
  ctx.fillStyle = '#09090b';
  ctx.fillRect(5, 7, 6, 2);

  // Glowing liquid magma inside caldera
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(5, 7, 6, 2);
  ctx.fillStyle = '#f97316';
  ctx.fillRect(6, 7, 4, 2);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(7, 7, 2, 2);
  ctx.fillStyle = '#ffffff';
  ctx.setPixelHex(7, 7, '#ffffff');
  ctx.setPixelHex(8, 7, '#ffffff');

  // Smoke plume / ash puff venting upward (y=1..6)
  ctx.fillStyle = 'rgba(63, 63, 70, 0.7)';
  ctx.fillRect(6, 4, 4, 3);
  ctx.fillRect(5, 2, 6, 3);
  ctx.fillRect(7, 1, 3, 2);

  ctx.fillStyle = 'rgba(113, 113, 122, 0.6)';
  ctx.fillRect(6, 2, 3, 2);
  ctx.setPixelHex(7, 3, '#a1a1aa');

  // Glowing sparks in plume
  ctx.setPixelHex(7, 5, '#ea580c');
  ctx.setPixelHex(8, 3, '#facc15');
  ctx.setPixelHex(10, 2, '#f97316');
});

/**
 * 11. prop_crystal_sulfur (16x16)
 * Cluster of sharp geometric sulfur crystal spires emerging from volcanic rock.
 */
createProp('prop_crystal_sulfur', 16, 16, ctx => {
  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.beginPath();
  ctx.ellipse(8, 14, 6, 2);
  ctx.fill();

  // Dark volcanic stone bed
  ctx.fillStyle = '#09090b';
  ctx.fillRect(2, 11, 12, 4);
  ctx.fillStyle = '#18181b';
  ctx.fillRect(3, 11, 10, 3);
  ctx.fillStyle = '#27272a';
  ctx.fillRect(4, 12, 8, 2);

  // Crystal 1: Leftward angled crystal (tip at 3, 6)
  ctx.fillStyle = '#713f12';
  ctx.drawLine(2, 12, 3, 6);
  ctx.drawLine(5, 12, 3, 6);
  ctx.fillStyle = '#ca8a04';
  ctx.fillRect(3, 8, 2, 4);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(3, 7, 1, 3);
  ctx.fillStyle = '#facc15';
  ctx.setPixelHex(3, 6, '#fef08a');

  // Crystal 2: Main center tall spire (tip at 8, 1)
  // Dark silhouette outline
  ctx.fillStyle = '#451a03';
  ctx.fillRect(6, 3, 4, 9);
  ctx.drawLine(6, 11, 8, 1);
  ctx.drawLine(9, 11, 8, 1);

  // Deep amber facet shading
  ctx.fillStyle = '#a16207';
  ctx.fillRect(8, 3, 2, 8);

  // Brilliant yellow body
  ctx.fillStyle = '#eab308';
  ctx.fillRect(7, 3, 2, 8);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(7, 2, 1, 8);

  // Specular facet highlight ridge
  ctx.fillStyle = '#fef08a';
  ctx.drawLine(7, 3, 8, 1);
  ctx.setPixelHex(8, 1, '#ffffff');
  ctx.setPixelHex(7, 2, '#ffffff');

  // Crystal 3: Rightward angled spire (tip at 12, 5)
  ctx.fillStyle = '#713f12';
  ctx.drawLine(10, 12, 12, 5);
  ctx.drawLine(13, 12, 12, 5);
  ctx.fillStyle = '#ca8a04';
  ctx.fillRect(11, 7, 2, 5);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(11, 6, 1, 4);
  ctx.fillStyle = '#fef08a';
  ctx.setPixelHex(12, 5, '#ffffff');

  // Foreground small crystal shards (y=9..13)
  ctx.fillStyle = '#a16207';
  ctx.fillRect(5, 9, 2, 4);
  ctx.fillStyle = '#facc15';
  ctx.setPixelHex(5, 9, '#fef08a');

  ctx.fillStyle = '#ca8a04';
  ctx.fillRect(9, 10, 2, 3);
  ctx.fillStyle = '#facc15';
  ctx.setPixelHex(10, 10, '#fef08a');
});

/**
 * 12. prop_chain_spire (16x24)
 * Gothic industrial iron spire with heavy hanging chain links and iron hooks.
 */
createProp('prop_chain_spire', 16, 24, ctx => {
  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath();
  ctx.ellipse(8, 22, 6, 2);
  ctx.fill();

  // Spire plinth base (x=4..11, y=19..22)
  ctx.fillStyle = '#020617';
  ctx.fillRect(4, 19, 8, 4);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(5, 19, 6, 3);
  ctx.fillStyle = '#334155';
  ctx.fillRect(5, 19, 6, 1);
  // Rivets on base
  ctx.fillStyle = '#64748b';
  ctx.setPixelHex(5, 20, '#94a3b8');
  ctx.setPixelHex(10, 20, '#94a3b8');

  // Vertical Spire Post (x=6..9, y=4..19)
  // Dark wrought iron outline
  ctx.fillStyle = '#020617';
  ctx.fillRect(6, 4, 4, 15);
  // Spire iron body
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(7, 4, 2, 15);
  // Left highlight line
  ctx.fillStyle = '#475569';
  ctx.fillRect(7, 4, 1, 15);
  // Right shadow line
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(8, 4, 1, 15);

  // Spire Crown / Tip (y=1..4)
  ctx.fillStyle = '#020617';
  ctx.fillRect(7, 2, 2, 2);
  ctx.setPixelHex(7, 1, '#020617');
  ctx.setPixelHex(8, 1, '#020617');
  ctx.fillStyle = '#64748b';
  ctx.setPixelHex(7, 2, '#94a3b8');
  ctx.setPixelHex(7, 1, '#cbd5e1');

  // Horizontal Crossbar / Gallows Arm (x=2..13, y=5..6)
  ctx.fillStyle = '#020617';
  ctx.fillRect(2, 5, 12, 2);
  ctx.fillStyle = '#334155';
  ctx.fillRect(2, 5, 12, 1);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(3, 5, 10, 1);
  // End brackets with anchor eyelets
  ctx.fillStyle = '#94a3b8';
  ctx.setPixelHex(2, 5, '#cbd5e1');
  ctx.setPixelHex(13, 5, '#cbd5e1');

  // Left Hanging Chain (dangling from 2, 6 down to 2, 16)
  for (let y = 6; y <= 16; y++) {
    if (y % 2 === 0) {
      ctx.fillStyle = '#020617';
      ctx.fillRect(1, y, 3, 1);
      ctx.fillStyle = '#64748b';
      ctx.setPixelHex(2, y, '#cbd5e1');
    } else {
      ctx.fillStyle = '#1e293b';
      ctx.setPixelHex(2, y, '#475569');
    }
  }
  // Left chain bottom weight / shackle
  ctx.fillStyle = '#020617';
  ctx.fillRect(1, 16, 3, 2);
  ctx.fillStyle = '#475569';
  ctx.setPixelHex(2, 16, '#94a3b8');

  // Right Hanging Chain (dangling from 13, 6 down to 13, 14)
  for (let y = 6; y <= 14; y++) {
    if (y % 2 === 0) {
      ctx.fillStyle = '#020617';
      ctx.fillRect(12, y, 3, 1);
      ctx.fillStyle = '#64748b';
      ctx.setPixelHex(13, y, '#cbd5e1');
    } else {
      ctx.fillStyle = '#1e293b';
      ctx.setPixelHex(13, y, '#475569');
    }
  }
  // Right heavy iron meat hook / anchor clamp at bottom (y=15..17)
  ctx.fillStyle = '#020617';
  ctx.fillRect(12, 15, 3, 2);
  ctx.fillRect(11, 16, 2, 2);
  ctx.setPixelHex(11, 17, '#64748b');
  ctx.fillStyle = '#94a3b8';
  ctx.setPixelHex(13, 15, '#cbd5e1');

  // Orange molten reflection on the bottom base from volcanic ground
  ctx.fillStyle = 'rgba(234, 88, 12, 0.4)';
  ctx.fillRect(4, 21, 8, 1);
});

console.log('All 12 new procedural map props successfully generated!');
