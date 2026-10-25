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

  drawCircleFilled(cx, cy, radius, color) {
    const rInt = Math.ceil(radius);
    for (let dy = -rInt; dy <= rInt; dy++) {
      for (let dx = -rInt; dx <= rInt; dx++) {
        if (dx * dx + dy * dy <= radius * radius) {
          this.setPixel(cx + dx, cy + dy, color);
        }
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
  }
}

const WIDTH = 384;
const HEIGHT = 64;
const canvas = new PixelCanvas(WIDTH, HEIGHT);

// Steel blade palette
const BLADE_SHADOW = [30, 41, 59, 230];
const BLADE_DARK = [71, 85, 105, 255];
const BLADE_MID = [148, 163, 184, 255];
const BLADE_LIGHT = [226, 232, 240, 255];
const BLADE_WHITE = [255, 255, 255, 255];

const SPARK_GOLD = [251, 191, 36, 255];
const SPARK_YELLOW = [254, 240, 138, 255];
const SPARK_WHITE = [255, 255, 255, 255];

// Helper to draw a curved slash arc
function drawSlashArc(cx, cy, startAngle, endAngle, radius, thickness, mainColor, highlightColor) {
  const steps = 30;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const ang = startAngle + (endAngle - startAngle) * t;
    const r = radius;
    const px = cx + Math.cos(ang) * r;
    const py = cy + Math.sin(ang) * r;

    // Outer glow
    canvas.setPixel(px, py, mainColor);
    // Tapered highlight towards center of arc
    if (t > 0.2 && t < 0.8) {
      canvas.setPixel(px + Math.cos(ang) * 1, py + Math.sin(ang) * 1, highlightColor);
    }
    if (thickness > 1) {
      canvas.setPixel(px - Math.cos(ang) * 1, py - Math.sin(ang) * 1, BLADE_DARK);
    }
  }
}

// Frame 0: First dagger slash entry (diagonal from top-left to bottom-right)
function renderFrame0(ox) {
  const cx = ox + 32;
  const cy = 32;

  // Slash 1 coming down-right (from 18, 16 down to 42, 44)
  canvas.drawLine(cx - 14, cy - 14, cx + 12, cy + 12, BLADE_MID);
  canvas.drawLine(cx - 13, cy - 15, cx + 13, cy + 11, BLADE_LIGHT);
  canvas.drawLine(cx - 12, cy - 16, cx + 14, cy + 10, BLADE_WHITE);

  // Tip gleam
  canvas.drawSparkle(cx + 14, cy + 10, 2, BLADE_WHITE, BLADE_LIGHT);

  // Second dagger entering from top-right (windup trail)
  canvas.drawLine(cx + 16, cy - 16, cx + 8, cy - 8, [148, 163, 184, 120]);
}

// Frame 1: Cross Slash Inception (Second slash cuts across forming 'X')
function renderFrame1(ox) {
  const cx = ox + 32;
  const cy = 32;

  // Slash 1 (widened and settling)
  canvas.drawLine(cx - 18, cy - 16, cx + 16, cy + 18, BLADE_LIGHT);
  canvas.drawLine(cx - 17, cy - 17, cx + 17, cy + 17, BLADE_WHITE);
  canvas.drawLine(cx - 16, cy - 18, cx + 18, cy + 16, BLADE_MID);

  // Slash 2 cutting from top-right down-left (from cx+16, cy-16 down to cx-16, cy+16)
  canvas.drawLine(cx + 16, cy - 16, cx - 14, cy + 14, BLADE_MID);
  canvas.drawLine(cx + 15, cy - 17, cx - 15, cy + 13, BLADE_LIGHT);
  canvas.drawLine(cx + 14, cy - 18, cx - 16, cy + 12, BLADE_WHITE);

  // Intersection friction spark
  canvas.drawSparkle(cx, cy, 2, SPARK_WHITE, SPARK_YELLOW);
}

// Frame 2: Apogeu do 'X' Slash (Brilliant crossing, friction burst, incision marks)
function renderFrame2(ox) {
  const cx = ox + 32;
  const cy = 32;

  // Slash 1 (full intensity)
  canvas.drawLine(cx - 20, cy - 18, cx + 18, cy + 20, BLADE_SHADOW);
  canvas.drawLine(cx - 19, cy - 19, cx + 19, cy + 19, BLADE_WHITE);
  canvas.drawLine(cx - 18, cy - 20, cx + 20, cy + 18, BLADE_LIGHT);

  // Slash 2 (full intensity)
  canvas.drawLine(cx + 20, cy - 18, cx - 18, cy + 20, BLADE_SHADOW);
  canvas.drawLine(cx + 19, cy - 19, cx - 19, cy + 19, BLADE_WHITE);
  canvas.drawLine(cx + 18, cy - 20, cx - 20, cy + 18, BLADE_LIGHT);

  // Core flash at intersection
  canvas.drawCircleFilled(cx, cy, 3, BLADE_WHITE);
  canvas.drawSparkle(cx, cy, 4, SPARK_WHITE, SPARK_GOLD);

  // Flying metallic sparks
  const sparks = [
    { dx: -12, dy: 0, c: SPARK_YELLOW },
    { dx: 12, dy: 0, c: SPARK_YELLOW },
    { dx: 0, dy: -12, c: SPARK_GOLD },
    { dx: 0, dy: 12, c: SPARK_GOLD },
    { dx: -8, dy: -8, c: SPARK_WHITE },
    { dx: 8, dy: -8, c: SPARK_WHITE },
    { dx: -8, dy: 8, c: SPARK_WHITE },
    { dx: 8, dy: 8, c: SPARK_WHITE },
  ];
  sparks.forEach(s => canvas.setPixel(cx + s.dx, cy + s.dy, s.c));
}

// Frame 3: Laceration Shockwave (Expanding rend marks, sparks spraying outward)
function renderFrame3(ox) {
  const cx = ox + 32;
  const cy = 32;

  // Expanding 'X' incisions (hollow center, slicing outward)
  canvas.drawLine(cx - 22, cy - 20, cx - 6, cy - 4, BLADE_LIGHT);
  canvas.drawLine(cx + 6, cy + 4, cx + 22, cy + 20, BLADE_LIGHT);
  canvas.drawLine(cx + 22, cy - 20, cx + 6, cy - 4, BLADE_LIGHT);
  canvas.drawLine(cx - 6, cy + 4, cx - 22, cy + 20, BLADE_LIGHT);

  // Core shock ring
  canvas.drawSparkle(cx, cy, 2, BLADE_WHITE, [251, 191, 36, 180]);

  // Outward flying sparks
  const sparks = [
    { dx: -16, dy: -2, c: SPARK_GOLD },
    { dx: 16, dy: 2, c: SPARK_GOLD },
    { dx: -2, dy: -16, c: SPARK_YELLOW },
    { dx: 2, dy: 16, c: SPARK_YELLOW },
    { dx: -14, dy: -14, c: [255, 255, 255, 180] },
    { dx: 14, dy: 14, c: [255, 255, 255, 180] },
    { dx: 14, dy: -14, c: [255, 255, 255, 180] },
    { dx: -14, dy: 14, c: [255, 255, 255, 180] },
  ];
  sparks.forEach(s => canvas.setPixel(cx + s.dx, cy + s.dy, s.c));
}

// Frame 4: Dispersing Slices & Cooling Sparks
function renderFrame4(ox) {
  const cx = ox + 32;
  const cy = 32;

  // Segmented dashed lacerations
  canvas.drawLine(cx - 20, cy - 18, cx - 12, cy - 10, [148, 163, 184, 150]);
  canvas.drawLine(cx + 12, cy + 10, cx + 20, cy + 18, [148, 163, 184, 150]);
  canvas.drawLine(cx + 20, cy - 18, cx + 12, cy - 10, [148, 163, 184, 150]);
  canvas.drawLine(cx - 12, cy + 10, cx - 20, cy + 18, [148, 163, 184, 150]);

  // Cooling amber sparks drifting away
  canvas.setPixel(cx - 15, cy - 6, [245, 158, 11, 140]);
  canvas.setPixel(cx + 15, cy + 6, [245, 158, 11, 140]);
  canvas.setPixel(cx + 6, cy - 15, [251, 191, 36, 120]);
  canvas.setPixel(cx - 6, cy + 15, [251, 191, 36, 120]);
}

// Frame 5: Dissipação Total (Clean fade out)
function renderFrame5(ox) {
  const cx = ox + 32;
  const cy = 32;

  // Faint residual spark motes
  canvas.setPixel(cx - 12, cy - 12, [203, 213, 225, 80]);
  canvas.setPixel(cx + 12, cy + 12, [203, 213, 225, 80]);
  canvas.setPixel(cx + 12, cy - 12, [203, 213, 225, 80]);
  canvas.setPixel(cx - 12, cy + 12, [203, 213, 225, 80]);
  canvas.setPixel(cx, cy, [255, 255, 255, 70]);
}

// Render frames 0 through 5
renderFrame0(0 * 64);
renderFrame1(1 * 64);
renderFrame2(2 * 64);
renderFrame3(3 * 64);
renderFrame4(4 * 64);
renderFrame5(5 * 64);

// Paths
const assetDir = path.resolve('public/assets/skills/rogue');
const textureDir = path.resolve('public/textures/skills/rogue');

fs.mkdirSync(assetDir, { recursive: true });
fs.mkdirSync(textureDir, { recursive: true });

const assetPath = path.join(assetDir, 'twin_daggers.png');
const texturePath = path.join(textureDir, 'twin_daggers.png');

const pngBuffer = createPNG(WIDTH, HEIGHT, (x, y) => canvas.getPixel(x, y));
fs.writeFileSync(assetPath, pngBuffer);
fs.writeFileSync(texturePath, pngBuffer);

console.log(`Successfully generated Twin Daggers spritesheet:`);
console.log(`- Asset: ${assetPath} (${pngBuffer.length} bytes)`);
console.log(`- Texture: ${texturePath} (${pngBuffer.length} bytes)`);
