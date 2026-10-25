import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

function createPNG(width, height, getPixel) {
  const rowSize = 1 + width * 4;
  const raw = Buffer.alloc(rowSize * height);
  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowSize;
    raw[rowOffset] = 0;
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = getPixel(x, y);
      const pxOffset = rowOffset + 1 + x * 4;
      raw[pxOffset] = r;
      raw[pxOffset + 1] = g;
      raw[pxOffset + 2] = b;
      raw[pxOffset + 3] = a;
    }
  }

  function makeChunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type);
    const typeAndData = Buffer.concat([typeBuf, data]);
    const crcVal = zlib.crc32(typeAndData);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crcVal >>> 0, 0);
    return Buffer.concat([len, typeAndData, crc]);
  }

  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8;
  ihdrData[9] = 6;
  ihdrData[10] = 0;
  ihdrData[11] = 0;
  ihdrData[12] = 0;

  const ihdr = makeChunk('IHDR', ihdrData);
  const compressed = zlib.deflateSync(raw, { level: 9 });
  const idat = makeChunk('IDAT', compressed);
  const iend = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([sig, ihdr, idat, iend]);
}

class PixelCanvas {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.pixels = new Array(width * height).fill(null).map(() => [0, 0, 0, 0]);
  }

  setPixel(x, y, color) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return;
    if (!color || color[3] === 0) return;
    const idx = y * this.width + x;
    const bg = this.pixels[idx];
    if (color[3] === 255 || bg[3] === 0) {
      this.pixels[idx] = [...color];
    } else {
      const a = color[3] / 255;
      const invA = 1 - a;
      this.pixels[idx] = [
        Math.round(color[0] * a + bg[0] * invA),
        Math.round(color[1] * a + bg[1] * invA),
        Math.round(color[2] * a + bg[2] * invA),
        Math.min(255, Math.round(color[3] + bg[3] * invA))
      ];
    }
  }

  getPixel(x, y) {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return [0, 0, 0, 0];
    return this.pixels[y * this.width + x];
  }

  drawLine(x0, y0, x1, y1, color) {
    x0 = Math.round(x0);
    y0 = Math.round(y0);
    x1 = Math.round(x1);
    y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;

    while (true) {
      this.setPixel(x0, y0, color);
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

  drawThickLine(x0, y0, x1, y1, color, thickness = 2) {
    const half = Math.floor(thickness / 2);
    for (let ox = -half; ox <= half; ox++) {
      for (let oy = -half; oy <= half; oy++) {
        this.drawLine(x0 + ox, y0 + oy, x1 + ox, y1 + oy, color);
      }
    }
  }

  drawSparkle(cx, cy, size, coreColor, rayColor) {
    this.setPixel(cx, cy, coreColor);
    for (let i = 1; i <= size; i++) {
      this.setPixel(cx + i, cy, rayColor);
      this.setPixel(cx - i, cy, rayColor);
      this.setPixel(cx, cy + i, rayColor);
      this.setPixel(cx, cy - i, rayColor);
    }
    if (size >= 2) {
      const diagColor = [rayColor[0], rayColor[1], rayColor[2], Math.round(rayColor[3] * 0.7)];
      this.setPixel(cx + 1, cy + 1, diagColor);
      this.setPixel(cx - 1, cy + 1, diagColor);
      this.setPixel(cx + 1, cy - 1, diagColor);
      this.setPixel(cx - 1, cy - 1, diagColor);
    }
  }

  drawCircleFilled(cx, cy, radius, color) {
    const rInt = Math.ceil(radius);
    for (let dy = -rInt; dy <= rInt; dy++) {
      for (let dx = -rInt; dx <= rInt; dx++) {
        const dSq = dx * dx + dy * dy;
        if (dSq <= radius * radius) {
          this.setPixel(cx + dx, cy + dy, color);
        }
      }
    }
  }

  drawCircleRing(cx, cy, radius, color, step = 0.05) {
    for (let a = 0; a < Math.PI * 2; a += step) {
      const px = Math.round(cx + Math.cos(a) * radius);
      const py = Math.round(cy + Math.sin(a) * radius);
      this.setPixel(px, py, color);
    }
  }

  drawDashedRing(cx, cy, radius, color, dashCount = 8, dutyCycle = 0.6) {
    const step = 0.03;
    for (let a = 0; a < Math.PI * 2; a += step) {
      const segment = (a / (Math.PI * 2)) * dashCount;
      const frac = segment - Math.floor(segment);
      if (frac <= dutyCycle) {
        const px = Math.round(cx + Math.cos(a) * radius);
        const py = Math.round(cy + Math.sin(a) * radius);
        this.setPixel(px, py, color);
      }
    }
  }
}

// Electric Plasma & Lightning Palette
const C_VOLT_WHITE = [255, 255, 255, 255]; // #ffffff
const C_ELEC_YELLOW = [254, 240, 138, 255]; // #fef08a
const C_LEMON_BOLT = [253, 224, 71,  255]; // #fde047
const C_CYAN_ION   = [103, 232, 249, 255]; // #67e8f9
const C_ELEC_BLUE  = [2,   132, 199, 255]; // #0284c7
const C_STORM_DARK = [30,  27,  75,  255]; // #1e1b4b

/**
 * Draws a jagged segmented electric bolt through coordinate points.
 */
function drawJaggedBolt(canvas, ox, points, coreColor, outerColor, thickness = 1) {
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    if (thickness > 1) {
      canvas.drawThickLine(ox + p0[0], p0[1], ox + p1[0], p1[1], outerColor, thickness + 1);
    }
    canvas.drawLine(ox + p0[0], p0[1], ox + p1[0], p1[1], coreColor);
  }
}

/**
 * Generates Chain Lightning spritesheet (384x64 px, 6 frames of 64x64 px).
 * High-voltage directional arcs with 12-16px margin on all borders.
 */
function generateChainLightningSpritesheet() {
  const width = 384;
  const height = 64;
  const canvas = new PixelCanvas(width, height);
  const cy = 32;

  // FRAME 0: Precursor ionization & electric bead (x: 0..63)
  {
    const ox = 0;
    const startX = 18;

    // Ionization ring
    canvas.drawCircleRing(ox + startX, cy, 8, [103, 232, 249, 140]);

    // Precursor lightning step
    const pts = [
      [startX, cy],
      [startX + 5, cy - 4],
      [startX + 9, cy + 3],
      [startX + 14, cy - 2],
    ];
    drawJaggedBolt(canvas, ox, pts, C_VOLT_WHITE, C_CYAN_ION, 1);

    canvas.drawCircleFilled(ox + startX, cy, 3.5, C_ELEC_BLUE);
    canvas.drawCircleFilled(ox + startX, cy, 1.8, C_VOLT_WHITE);
    canvas.drawSparkle(ox + startX, cy, 3, C_VOLT_WHITE, C_ELEC_YELLOW);

    // Initial sparks
    canvas.setPixel(ox + startX + 17, cy - 5, C_ELEC_YELLOW);
    canvas.setPixel(ox + startX + 16, cy + 6, C_CYAN_ION);
  }

  // FRAME 1: Leader stroke darting forward (x: 64..127)
  {
    const ox = 64;

    const mainPts = [
      [14, cy],
      [20, cy - 6],
      [26, cy + 5],
      [31, cy - 3],
      [38, cy + 4],
    ];
    drawJaggedBolt(canvas, ox, mainPts, C_VOLT_WHITE, C_CYAN_ION, 2);

    // Minor fork
    const forkPts = [
      [26, cy + 5],
      [30, cy + 11],
      [36, cy + 9],
    ];
    drawJaggedBolt(canvas, ox, forkPts, C_ELEC_YELLOW, C_ELEC_BLUE, 1);

    canvas.drawSparkle(ox + 38, cy + 4, 3, C_VOLT_WHITE, C_ELEC_YELLOW);
    canvas.setPixel(ox + 42, cy + 2, C_VOLT_WHITE);
    canvas.setPixel(ox + 21, cy - 10, C_CYAN_ION);
  }

  // FRAME 2: APEX RETURN STROKE (Full high-voltage channel) (x: 128..191)
  {
    const ox = 128;

    // Main thick electrical channel
    const mainPts = [
      [12, cy],
      [18, cy - 7],
      [24, cy + 6],
      [31, cy - 5],
      [38, cy + 6],
      [44, cy - 2],
      [48, cy + 1],
    ];
    drawJaggedBolt(canvas, ox, mainPts, C_VOLT_WHITE, C_LEMON_BOLT, 2);

    // Upper violent fork
    const upperFork = [
      [24, cy + 6],
      [28, cy + 12],
      [34, cy + 10],
    ];
    drawJaggedBolt(canvas, ox, upperFork, C_ELEC_YELLOW, C_CYAN_ION, 1);

    // Lower violent fork
    const lowerFork = [
      [38, cy + 6],
      [42, cy - 10],
      [46, cy - 8],
    ];
    drawJaggedBolt(canvas, ox, lowerFork, C_ELEC_YELLOW, C_CYAN_ION, 1);

    // Sparkles on junction nodes
    canvas.drawSparkle(ox + 24, cy + 6, 2, C_VOLT_WHITE, C_ELEC_YELLOW);
    canvas.drawSparkle(ox + 38, cy + 6, 2, C_VOLT_WHITE, C_CYAN_ION);
    canvas.drawSparkle(ox + 48, cy + 1, 4, C_VOLT_WHITE, C_ELEC_YELLOW);
  }

  // FRAME 3: IMPACT & CHAIN FORK DETONATION (x: 192..255)
  {
    const ox = 192;
    const impactX = 44;
    const impactY = cy;

    // Residual feeding arc in the back
    const feedPts = [
      [15, cy - 2],
      [23, cy + 4],
      [32, cy - 3],
      [impactX, impactY],
    ];
    drawJaggedBolt(canvas, ox, feedPts, C_ELEC_YELLOW, C_CYAN_ION, 1);

    // Concentrated electrical impact burst
    canvas.drawDashedRing(ox + impactX, impactY, 13, [103, 232, 249, 210], 6, 0.7);
    canvas.drawCircleFilled(ox + impactX, impactY, 5, C_ELEC_BLUE);
    canvas.drawCircleFilled(ox + impactX, impactY, 2.5, C_VOLT_WHITE);
    canvas.drawSparkle(ox + impactX, impactY, 6, C_VOLT_WHITE, C_LEMON_BOLT);

    // 3 Chain Arcs shooting forward to chain to new targets
    const chain1 = [
      [impactX, impactY],
      [impactX + 6, impactY - 8],
      [impactX + 13, impactY - 6],
    ];
    const chain2 = [
      [impactX, impactY],
      [impactX + 7, impactY + 7],
      [impactX + 14, impactY + 9],
    ];
    const chain3 = [
      [impactX, impactY],
      [impactX + 9, impactY],
      [impactX + 15, impactY + 1],
    ];
    drawJaggedBolt(canvas, ox, chain1, C_VOLT_WHITE, C_CYAN_ION, 1);
    drawJaggedBolt(canvas, ox, chain2, C_VOLT_WHITE, C_CYAN_ION, 1);
    drawJaggedBolt(canvas, ox, chain3, C_VOLT_WHITE, C_LEMON_BOLT, 1);

    canvas.setPixel(ox + impactX + 14, impactY - 6, C_VOLT_WHITE);
    canvas.setPixel(ox + impactX + 15, impactY + 9, C_VOLT_WHITE);
    canvas.setPixel(ox + impactX + 16, impactY + 1, C_VOLT_WHITE);
  }

  // FRAME 4: Plasma breakup into glowing beads (x: 256..319)
  {
    const ox = 256;
    const impactX = 44;

    // Disintegrating beads along the former channel
    const beads = [
      [18, cy - 1], [25, cy + 3], [32, cy - 2], [38, cy + 2],
    ];
    for (const b of beads) {
      canvas.drawCircleFilled(ox + b[0], b[1], 1.5, C_ELEC_YELLOW);
      canvas.setPixel(ox + b[0], b[1], C_VOLT_WHITE);
    }

    // Residual target ionization ring
    canvas.drawCircleRing(ox + impactX, cy, 11, [103, 232, 249, 130]);
    canvas.drawCircleFilled(ox + impactX, cy, 3, C_CYAN_ION);
    canvas.drawCircleFilled(ox + impactX, cy, 1.5, C_VOLT_WHITE);
    canvas.drawSparkle(ox + impactX, cy, 3, C_VOLT_WHITE, C_CYAN_ION);

    // Chain arc fading tips
    canvas.setPixel(ox + impactX + 10, cy - 7, C_CYAN_ION);
    canvas.setPixel(ox + impactX + 11, cy + 7, C_CYAN_ION);
  }

  // FRAME 5: Dying ozone & dispersing sparks (x: 320..383)
  {
    const ox = 320;
    const impactX = 44;

    canvas.drawCircleRing(ox + impactX, cy, 8, [103, 232, 249, 60]);
    canvas.drawCircleFilled(ox + impactX, cy, 2, [103, 232, 249, 120]);
    canvas.setPixel(ox + impactX, cy, C_VOLT_WHITE);

    // Floating static sparks fading out
    const dyingSparks = [
      { x: impactX - 10, y: cy + 3 },
      { x: impactX + 7,  y: cy - 6 },
      { x: impactX + 8,  y: cy + 6 },
      { x: impactX - 4,  y: cy - 7 },
    ];
    for (const s of dyingSparks) {
      canvas.setPixel(ox + s.x, s.y, [254, 240, 138, 150]);
    }
  }

  return createPNG(width, height, (x, y) => canvas.getPixel(x, y));
}

const assetsDir = path.resolve('public/assets/skills/mage');
const texturesDir = path.resolve('public/textures/skills/mage');
fs.mkdirSync(assetsDir, { recursive: true });
fs.mkdirSync(texturesDir, { recursive: true });

const pngBuffer = generateChainLightningSpritesheet();
const assetTarget = path.join(assetsDir, 'chain_lightning.png');
const textureTarget = path.join(texturesDir, 'chain_lightning.png');

fs.writeFileSync(assetTarget, pngBuffer);
fs.writeFileSync(textureTarget, pngBuffer);

console.log(`Successfully generated Chain Lightning spritesheet:`);
console.log(`- Asset: ${assetTarget} (${pngBuffer.length} bytes)`);
console.log(`- Texture: ${textureTarget} (${pngBuffer.length} bytes)`);
