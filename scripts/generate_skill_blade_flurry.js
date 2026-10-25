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

  drawCircleOutline(cx, cy, radius, color) {
    const rInt = Math.ceil(radius);
    for (let dy = -rInt; dy <= rInt; dy++) {
      for (let dx = -rInt; dx <= rInt; dx++) {
        const dSq = dx * dx + dy * dy;
        if (dSq <= radius * radius && dSq >= (radius - 1.4) * (radius - 1.4)) {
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

// Steel & Speed palette
const STEEL_DARK = [71, 85, 105, 255];
const STEEL_MID = [148, 163, 184, 255];
const STEEL_LIGHT = [226, 232, 240, 255];
const STEEL_WHITE = [255, 255, 255, 255];

const SONIC_CYAN = [186, 230, 253, 180];
const WIND_WHITE = [255, 255, 255, 220];
const SPARK_GOLD = [251, 191, 36, 255];
const SPARK_YELLOW = [254, 240, 138, 255];

// Helper to draw a single high-speed piercing dagger thrust vector
function drawThrustVector(startX, startY, endX, endY, showTipSparkle = false) {
  // Trail line
  canvas.drawLine(startX, startY, endX, endY, STEEL_LIGHT);
  canvas.drawLine(startX, startY - 1, endX, endY - 1, WIND_WHITE);
  // Tip
  canvas.setPixel(endX, endY, STEEL_WHITE);
  canvas.setPixel(endX - 1, endY, STEEL_WHITE);
  // Diamond blade head
  canvas.setPixel(endX - 2, endY - 1, STEEL_MID);
  canvas.setPixel(endX - 2, endY + 1, STEEL_MID);

  if (showTipSparkle) {
    canvas.drawSparkle(endX, endY, 1, STEEL_WHITE, SPARK_YELLOW);
  }
}

// Frame 0: Windup & First Stabs (2 initial thrusts emerging from left)
function renderFrame0(ox) {
  const startX = ox + 14;
  const cy = 32;

  // Thrust 1 (slightly up)
  drawThrustVector(startX, cy - 2, startX + 22, cy - 6, true);
  // Thrust 2 (slightly down)
  drawThrustVector(startX, cy + 2, startX + 18, cy + 5, true);

  // Muzzle wind ripple
  canvas.drawCircleOutline(startX + 6, cy, 6, SONIC_CYAN);
}

// Frame 1: Acceleration Flurry (3 thrusts piercing forward)
function renderFrame1(ox) {
  const startX = ox + 14;
  const cy = 32;

  // 3 piercing vectors
  drawThrustVector(startX, cy, startX + 32, cy, true);
  drawThrustVector(startX, cy - 4, startX + 28, cy - 10, true);
  drawThrustVector(startX, cy + 4, startX + 26, cy + 9, true);

  // Sonic boom rings
  canvas.drawCircleOutline(startX + 14, cy, 8, SONIC_CYAN);
  canvas.drawCircleOutline(startX + 22, cy, 6, WIND_WHITE);

  // Flying sparks
  canvas.setPixel(startX + 34, cy - 2, SPARK_GOLD);
  canvas.setPixel(startX + 30, cy + 8, SPARK_YELLOW);
}

// Frame 2: Apogeu de Estocadas (6 overlapping thrust vectors in 60° cone)
function renderFrame2(ox) {
  const startX = ox + 14;
  const cy = 32;

  // 6 violent thrusts fanning out across -14px to +14px in Y, reaching X ~50
  drawThrustVector(startX, cy - 2, startX + 36, cy - 12, true);
  drawThrustVector(startX, cy + 2, startX + 37, cy + 12, true);
  drawThrustVector(startX, cy - 1, startX + 38, cy - 6, true);
  drawThrustVector(startX, cy + 1, startX + 38, cy + 6, true);
  drawThrustVector(startX, cy, startX + 40, cy - 1, true);
  drawThrustVector(startX, cy, startX + 40, cy + 1, true);

  // Double sonic pressure rings
  canvas.drawCircleOutline(startX + 18, cy, 12, SONIC_CYAN);
  canvas.drawCircleOutline(startX + 28, cy, 10, WIND_WHITE);

  // Bursting kinetic sparks
  const sparks = [
    { dx: 38, dy: -14, c: SPARK_YELLOW },
    { dx: 39, dy: 14, c: SPARK_YELLOW },
    { dx: 42, dy: -3, c: STEEL_WHITE },
    { dx: 42, dy: 3, c: STEEL_WHITE },
    { dx: 26, dy: -10, c: SPARK_GOLD },
    { dx: 26, dy: 10, c: SPARK_GOLD },
  ];
  sparks.forEach(s => canvas.setPixel(startX + s.dx, cy + s.dy, s.c));
}

// Frame 3: Impact Wave & Target Perforation (Barrage punches through target)
function renderFrame3(ox) {
  const startX = ox + 14;
  const cy = 32;
  const impactX = startX + 36;

  // Penetration impact ring
  canvas.drawCircleOutline(impactX, cy, 14, SPARK_GOLD);
  canvas.drawCircleOutline(impactX, cy, 9, WIND_WHITE);
  canvas.drawCircleFilled(impactX, cy, 4, [255, 255, 255, 220]);

  // Thrusts completing their strike
  drawThrustVector(startX + 8, cy - 8, impactX + 8, cy - 10, true);
  drawThrustVector(startX + 8, cy + 8, impactX + 8, cy + 10, true);
  drawThrustVector(startX + 10, cy, impactX + 10, cy, true);

  // Splintering sparks spraying forward
  const sparks = [
    { dx: 12, dy: -8, c: SPARK_YELLOW },
    { dx: 12, dy: 8, c: SPARK_YELLOW },
    { dx: 14, dy: -2, c: STEEL_WHITE },
    { dx: 14, dy: 2, c: STEEL_WHITE },
    { dx: -6, dy: -12, c: SPARK_GOLD },
    { dx: -6, dy: 12, c: SPARK_GOLD },
  ];
  sparks.forEach(s => canvas.setPixel(impactX + s.dx, cy + s.dy, s.c));
}

// Frame 4: Recoil & Vacuum Collapse (Blades retracting, wake imploding)
function renderFrame4(ox) {
  const startX = ox + 14;
  const cy = 32;

  // Dispersing impact ring
  canvas.drawCircleOutline(startX + 36, cy, 16, [251, 191, 36, 120]);

  // Collapsing vacuum wake lines
  canvas.drawLine(startX + 12, cy - 6, startX + 32, cy - 6, [226, 232, 240, 160]);
  canvas.drawLine(startX + 12, cy + 6, startX + 32, cy + 6, [226, 232, 240, 160]);
  canvas.drawLine(startX + 14, cy, startX + 38, cy, [255, 255, 255, 180]);

  // Cooling sparks
  canvas.setPixel(startX + 38, cy - 10, SPARK_GOLD);
  canvas.setPixel(startX + 38, cy + 10, SPARK_GOLD);
  canvas.setPixel(startX + 44, cy, SPARK_YELLOW);
}

// Frame 5: Dissipação Total (Clean fade out)
function renderFrame5(ox) {
  const startX = ox + 14;
  const cy = 32;

  // Faint residual wake
  canvas.drawLine(startX + 20, cy, startX + 36, cy, [203, 213, 225, 90]);
  canvas.setPixel(startX + 38, cy - 4, [254, 240, 138, 100]);
  canvas.setPixel(startX + 38, cy + 4, [254, 240, 138, 100]);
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

const assetPath = path.join(assetDir, 'blade_flurry.png');
const texturePath = path.join(textureDir, 'blade_flurry.png');

const pngBuffer = createPNG(WIDTH, HEIGHT, (x, y) => canvas.getPixel(x, y));
fs.writeFileSync(assetPath, pngBuffer);
fs.writeFileSync(texturePath, pngBuffer);

console.log(`Successfully generated Blade Flurry spritesheet:`);
console.log(`- Asset: ${assetPath} (${pngBuffer.length} bytes)`);
console.log(`- Texture: ${texturePath} (${pngBuffer.length} bytes)`);
