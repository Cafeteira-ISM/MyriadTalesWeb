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

// Color Palette for Stormcaller Electric Shock (Electric Blue & Golden Lightning)
const PALETTE = {
  pureWhite: [255, 255, 255, 255],
  electricCyan: [186, 230, 253, 245],
  electricYellow: [254, 240, 138, 245],
  goldenBolt: [250, 204, 21, 230],
  stormAmber: [245, 158, 11, 200],
  deepElectricBlue: [56, 189, 248, 180]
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
  const phase = (f / TOTAL_FRAMES) * Math.PI * 2;

  // 1. Draw 4 jagged lightning arcs crackling across the center
  const arcCount = 4;
  for (let a = 0; a < arcCount; a++) {
    const baseAngle = phase + (a * Math.PI / 2.0);
    let curX = centerX + Math.cos(baseAngle) * 5.0;
    let curY = centerY + Math.sin(baseAngle) * 5.0;

    const steps = 14;
    const arcRadius = 24.0;
    for (let s = 1; s <= steps; s++) {
      const prog = s / steps;
      const angle = baseAngle + (Math.sin(s * 1.8 + phase * 3) * 0.45);
      const dist = prog * arcRadius;
      
      const nextX = centerX + Math.cos(angle) * dist + (Math.cos(s * 3.1 + phase * 4) * 2.5);
      const nextY = centerY + Math.sin(angle) * dist + (Math.sin(s * 2.7 + phase * 4) * 2.5);

      // Line interpolation between curX, curY and nextX, nextY
      const lineLen = Math.hypot(nextX - curX, nextY - curY);
      const lineSteps = Math.max(1, Math.ceil(lineLen * 1.5));
      for (let l = 0; l <= lineSteps; l++) {
        const lt = l / lineSteps;
        const px = curX + (nextX - curX) * lt;
        const py = curY + (nextY - curY) * lt;

        let col = PALETTE.goldenBolt;
        if (prog < 0.3) col = PALETTE.pureWhite;
        else if (prog < 0.6) col = PALETTE.electricYellow;
        else if (prog > 0.85) col = PALETTE.deepElectricBlue;

        canvas.setPixel(px, py, col);
        // Thickness for high-energy core
        if (prog < 0.5) {
          canvas.setPixel(px + 1, py, PALETTE.electricCyan);
          canvas.setPixel(px, py + 1, PALETTE.stormAmber);
        }
      }

      curX = nextX;
      curY = nextY;
    }
  }

  // 2. High-voltage central spark ring / plasma orb
  const sparkCount = 8;
  for (let sp = 0; sp < sparkCount; sp++) {
    const spAngle = phase * 2.0 + (sp * Math.PI * 2 / sparkCount);
    const spDist = 8.0 + Math.sin(phase * 4 + sp) * 4.0;
    const sx = centerX + Math.cos(spAngle) * spDist;
    const sy = centerY + Math.sin(spAngle) * spDist;

    canvas.setPixel(sx, sy, PALETTE.pureWhite);
    canvas.setPixel(sx + 1, sy, PALETTE.electricCyan);
    canvas.setPixel(sx - 1, sy, PALETTE.goldenBolt);
    canvas.setPixel(sx, sy + 1, PALETTE.electricYellow);
  }

  // 3. Central pulsing electrical node
  for (let dy = -3; dy <= 3; dy++) {
    for (let dx = -3; dx <= 3; dx++) {
      if (Math.hypot(dx, dy) <= 3) {
        canvas.setPixel(centerX + dx, centerY + dy, PALETTE.electricYellow);
      }
    }
  }
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      canvas.setPixel(centerX + dx, centerY + dy, PALETTE.pureWhite);
    }
  }
}

const outDir = path.resolve('public', 'assets', 'passives');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}
const outPath = path.join(outDir, 'stormcaller_shock.png');

const pngBuffer = createPNG(SHEET_WIDTH, SHEET_HEIGHT, (x, y) => canvas.getPixel(x, y));
fs.writeFileSync(outPath, pngBuffer);
console.log(`Successfully generated Stormcaller Shock spritesheet at: ${outPath} (${SHEET_WIDTH}x${SHEET_HEIGHT})`);
