import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

/**
 * Creates a valid PNG Buffer from width, height, and a pixel function.
 */
function createPNG(width, height, getPixel) {
  const rowSize = 1 + width * 4;
  const raw = Buffer.alloc(rowSize * height);
  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowSize;
    raw[rowOffset] = 0; // Filter: None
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
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    // Enforce 2px padding on all sides to avoid any border clipping
    if (ix < 2 || ix >= this.width - 2 || iy < 2 || iy >= this.height - 2) return;
    const idx = iy * this.width + ix;
    const cur = this.pixels[idx];
    const srcA = color[3] / 255.0;
    if (srcA <= 0) return;
    if (cur[3] === 0) {
      this.pixels[idx] = [color[0], color[1], color[2], color[3]];
      return;
    }
    const outA = srcA + (cur[3] / 255.0) * (1 - srcA);
    const outR = Math.round((color[0] * srcA + cur[0] * (cur[3] / 255.0) * (1 - srcA)) / outA);
    const outG = Math.round((color[1] * srcA + cur[1] * (cur[3] / 255.0) * (1 - srcA)) / outA);
    const outB = Math.round((color[2] * srcA + cur[2] * (cur[3] / 255.0) * (1 - srcA)) / outA);
    this.pixels[idx] = [outR, outG, outB, Math.round(outA * 255)];
  }

  getPixel(x, y) {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return [0, 0, 0, 0];
    return this.pixels[y * this.width + x];
  }
}

// Color Palette for Solar Corona: 16-bit Fiery Solar Sun Theme
const PALETTE = {
  whiteCore: [255, 255, 240, 255],
  brightYellow: [254, 240, 138, 245],
  solarGold: [251, 191, 36, 230],
  blazeOrange: [249, 115, 22, 210],
  deepCrimson: [220, 38, 38, 180],
  ambientGaze: [185, 28, 28, 120]
};

const FRAME_SIZE = 64;
const TOTAL_FRAMES = 6;
const SHEET_WIDTH = FRAME_SIZE * TOTAL_FRAMES; // 384
const SHEET_HEIGHT = FRAME_SIZE; // 64

const canvas = new PixelCanvas(SHEET_WIDTH, SHEET_HEIGHT);

for (let f = 0; f < TOTAL_FRAMES; f++) {
  const frameOffsetX = f * FRAME_SIZE;
  const centerX = frameOffsetX + 32;
  const centerY = 32;
  const t = f / TOTAL_FRAMES; // 0.0 to 1.0 progression
  const baseAngle = t * Math.PI * 2; // full rotation cycle

  // 1. Draw glowing outer coronal rays / solar flares radiating outward
  const rayCount = 8;
  const baseRayRadius = 24.0; // Stays well within 32 with 2px padding limit (radius max 29)

  for (let r = 0; r < rayCount; r++) {
    const angle = baseAngle + (r * (Math.PI * 2 / rayCount));
    // Pulsing flare length
    const flarePulse = Math.sin(baseAngle * 2 + r * 1.5) * 3.5;
    const rayLength = 16.0 + flarePulse;

    // Trace flare line with gradient
    for (let d = 8; d <= rayLength; d += 0.8) {
      const swirl = Math.sin(d * 0.25 - baseAngle) * 2.2;
      const px = centerX + Math.cos(angle) * d - Math.sin(angle) * swirl;
      const py = centerY + Math.sin(angle) * d + Math.cos(angle) * swirl;

      const normDist = d / (rayLength + 0.1);
      let col = PALETTE.solarGold;
      if (normDist > 0.85) col = PALETTE.ambientGaze;
      else if (normDist > 0.6) col = PALETTE.deepCrimson;
      else if (normDist > 0.35) col = PALETTE.blazeOrange;

      canvas.setPixel(px, py, col);
      // Corona flame thickness
      if (normDist < 0.7) {
        canvas.setPixel(px + 1, py, col);
        canvas.setPixel(px, py + 1, col);
      }
    }
  }

  // 2. Draw rotating solar ring / corona circle
  const ringRadius = 14.0 + Math.sin(baseAngle * 3) * 1.5;
  const ringSteps = 48;
  for (let s = 0; s < ringSteps; s++) {
    const sAngle = (s / ringSteps) * Math.PI * 2;
    const rx = centerX + Math.cos(sAngle) * ringRadius;
    const ry = centerY + Math.sin(sAngle) * ringRadius;

    canvas.setPixel(rx, ry, PALETTE.brightYellow);
    canvas.setPixel(rx - 1, ry, PALETTE.solarGold);
    canvas.setPixel(rx + 1, ry, PALETTE.blazeOrange);
    canvas.setPixel(rx, ry - 1, PALETTE.solarGold);
    canvas.setPixel(rx, ry + 1, PALETTE.blazeOrange);
  }

  // 3. Draw luminous solar core
  const coreRadius = 7.0;
  for (let dy = -coreRadius; dy <= coreRadius; dy++) {
    for (let dx = -coreRadius; dx <= coreRadius; dx++) {
      const dist = Math.hypot(dx, dy);
      if (dist <= coreRadius) {
        let col = PALETTE.whiteCore;
        if (dist > 5.0) col = PALETTE.solarGold;
        else if (dist > 3.0) col = PALETTE.brightYellow;
        canvas.setPixel(centerX + dx, centerY + dy, col);
      }
    }
  }

  // 4. Add dynamic orbiting solar sparks / embers
  const emberCount = 6;
  for (let e = 0; e < emberCount; e++) {
    const eAngle = baseAngle * 1.5 + (e * Math.PI * 2 / emberCount);
    const eDist = 18.0 + Math.cos(baseAngle * 2 + e) * 6.0;
    const ex = centerX + Math.cos(eAngle) * eDist;
    const ey = centerY + Math.sin(eAngle) * eDist;

    canvas.setPixel(ex, ey, PALETTE.brightYellow);
    canvas.setPixel(ex + 1, ey, PALETTE.blazeOrange);
  }
}

const outDir = path.resolve('public', 'assets', 'passives');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}
const outPath = path.join(outDir, 'solar_corona.png');

const pngBuffer = createPNG(SHEET_WIDTH, SHEET_HEIGHT, (x, y) => canvas.getPixel(x, y));
fs.writeFileSync(outPath, pngBuffer);
console.log(`Successfully generated Solar Corona spritesheet at: ${outPath} (${SHEET_WIDTH}x${SHEET_HEIGHT})`);
