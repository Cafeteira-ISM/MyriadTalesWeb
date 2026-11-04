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

// 16-bit Poison & Toxic Miasma Palette (Virulent Green / Cosmic Violet / Toxic Spores)
const PALETTE = {
  brightSpore: [187, 247, 208, 240], // #bbf7d0
  vileGreen: [74, 222, 128, 235],    // #4ade80
  toxicEmerald: [34, 197, 94, 220],  // #22c55e
  deepVenom: [22, 101, 52, 200],     // #166534
  cosmicPurple: [192, 132, 252, 190],// #c084fc
  darkAbyss: [15, 23, 42, 160]       // #0f172a
};

const FRAME_SIZE = 64;
const TOTAL_FRAMES = 6;
const SHEET_WIDTH = FRAME_SIZE * TOTAL_FRAMES; // 384
const SHEET_HEIGHT = FRAME_SIZE; // 64

const canvas = new PixelCanvas(SHEET_WIDTH, SHEET_HEIGHT);

for (let frame = 0; frame < TOTAL_FRAMES; frame++) {
  const frameOffsetX = frame * FRAME_SIZE;
  const centerX = frameOffsetX + 32;
  const centerY = 32;
  const t = frame / (TOTAL_FRAMES - 1); // 0.0 to 1.0

  // Cloud expansion radius: bursts outward then swirls
  const maxRadius = 14 + t * 14; // 14px up to 28px
  const puffCount = 12;

  // 1. Concentric gaseous puffs with swirling noise
  for (let p = 0; p < puffCount; p++) {
    const angle = (p / puffCount) * Math.PI * 2 + t * 1.2;
    const dist = (maxRadius * 0.45) + (Math.sin(p * 2.5 + frame) * 0.35 + 0.5) * (maxRadius * 0.55);
    const px = centerX + Math.cos(angle) * dist;
    const py = centerY + Math.sin(angle) * dist * 0.85; // slightly isometric flattening
    const puffRadius = 5.0 + Math.sin(p + frame) * 2.0;

    for (let dy = -puffRadius; dy <= puffRadius; dy++) {
      for (let dx = -puffRadius; dx <= puffRadius; dx++) {
        const d = Math.hypot(dx, dy);
        if (d <= puffRadius) {
          const norm = d / puffRadius;
          const alphaFade = Math.max(0, 1.0 - t * 0.5); // stays thick, gentle fade in frame 5
          let col;
          if (norm < 0.3) {
            col = [...PALETTE.brightSpore];
          } else if (norm < 0.6) {
            col = [...PALETTE.vileGreen];
          } else if (norm < 0.85) {
            col = [...PALETTE.toxicEmerald];
          } else {
            col = (p % 3 === 0) ? [...PALETTE.cosmicPurple] : [...PALETTE.deepVenom];
          }
          col[3] = Math.round(col[3] * (1.0 - norm * 0.6) * alphaFade);
          canvas.setPixel(px + dx, py + dy, col);
        }
      }
    }
  }

  // 2. Toxic bubbling spores erupting outwards
  const sporeCount = 8;
  for (let s = 0; s < sporeCount; s++) {
    const sAngle = (s / sporeCount) * Math.PI * 2 + (frame * 0.4);
    const sDist = 6 + (t * 22) + ((s * 7) % 8);
    const sx = centerX + Math.cos(sAngle) * sDist;
    const sy = centerY + Math.sin(sAngle) * sDist * 0.8;

    canvas.setPixel(sx, sy, PALETTE.brightSpore);
    canvas.setPixel(sx + 1, sy, PALETTE.vileGreen);
    canvas.setPixel(sx, sy + 1, PALETTE.vileGreen);
    canvas.setPixel(sx - 1, sy, PALETTE.toxicEmerald);
  }

  // 3. Dense rotting center core
  const coreR = Math.max(3, 10 - t * 6);
  for (let cy = -coreR; cy <= coreR; cy++) {
    for (let cx = -coreR; cx <= coreR; cx++) {
      const cd = Math.hypot(cx, cy);
      if (cd <= coreR) {
        const cNorm = cd / coreR;
        const col = cNorm < 0.4 ? PALETTE.brightSpore : PALETTE.vileGreen;
        canvas.setPixel(centerX + cx, centerY + cy, col);
      }
    }
  }
}

const outDir = path.join(process.cwd(), 'public', 'textures', 'skills');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

const outFile = path.join(outDir, 'toxic_miasma.png');
const buffer = createPNG(SHEET_WIDTH, SHEET_HEIGHT, (x, y) => canvas.getPixel(x, y));
fs.writeFileSync(outFile, buffer);

console.log('Generated toxic miasma spritesheet at:', outFile);
