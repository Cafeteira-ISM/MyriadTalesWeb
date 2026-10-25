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

// Poison palette
const TOXIC_DARK = [20, 83, 45, 255];   // #14532d
const TOXIC_EMERALD = [22, 163, 74, 255]; // #16a34a
const TOXIC_BRIGHT = [74, 222, 128, 255]; // #4ade80
const TOXIC_LIME = [163, 230, 53, 255];   // #a3e635
const TOXIC_WHITE = [255, 255, 255, 255];
const TOXIC_BUBBLE = [190, 242, 100, 230];

const STEEL_LIGHT = [203, 213, 225, 255];
const STEEL_WHITE = [255, 255, 255, 255];

// Frame 0: Poison Blade Entry
function renderFrame0(ox) {
  const cx = ox + 32;
  const cy = 32;

  // Blade edge slicing down
  canvas.drawLine(cx - 16, cy - 18, cx + 4, cy + 2, STEEL_LIGHT);
  canvas.drawLine(cx - 15, cy - 19, cx + 5, cy + 1, STEEL_WHITE);

  // Toxic coating adhering to blade
  canvas.drawLine(cx - 17, cy - 17, cx + 3, cy + 3, TOXIC_EMERALD);
  canvas.drawLine(cx - 18, cy - 16, cx + 2, cy + 4, TOXIC_DARK);

  // Dripping poison droplets
  canvas.drawCircleFilled(cx - 10, cy - 4, 1.5, TOXIC_BRIGHT);
  canvas.drawCircleFilled(cx - 4, cy + 4, 2, TOXIC_LIME);
  canvas.setPixel(cx - 3, cy + 7, TOXIC_EMERALD);
  canvas.setPixel(cx + 6, cy + 5, TOXIC_BRIGHT);
}

// Frame 1: Venomous Strike Impact
function renderFrame1(ox) {
  const cx = ox + 32;
  const cy = 32;

  // Full razor slice through center
  canvas.drawLine(cx - 20, cy - 16, cx + 18, cy + 18, TOXIC_DARK);
  canvas.drawLine(cx - 19, cy - 17, cx + 19, cy + 17, TOXIC_BRIGHT);
  canvas.drawLine(cx - 18, cy - 18, cx + 20, cy + 16, TOXIC_LIME);

  // Sharp blade impact flash
  canvas.drawSparkle(cx, cy, 3, TOXIC_WHITE, TOXIC_LIME);

  // Viscous poison splashes bursting perpendicular
  canvas.drawCircleFilled(cx - 6, cy + 6, 2.5, TOXIC_EMERALD);
  canvas.drawCircleFilled(cx + 6, cy - 6, 2.5, TOXIC_EMERALD);
  canvas.drawCircleFilled(cx + 10, cy - 8, 2, TOXIC_BRIGHT);
  canvas.drawCircleFilled(cx - 10, cy + 8, 2, TOXIC_BRIGHT);

  // Droplet trails
  canvas.setPixel(cx + 14, cy - 12, TOXIC_LIME);
  canvas.setPixel(cx - 14, cy + 12, TOXIC_LIME);
}

// Frame 2: Apogeu Tóxico / Acid Burst
function renderFrame2(ox) {
  const cx = ox + 32;
  const cy = 32;

  // Deep corrosive laceration
  canvas.drawLine(cx - 22, cy - 16, cx + 20, cy + 18, TOXIC_DARK);
  canvas.drawLine(cx - 21, cy - 17, cx + 21, cy + 17, TOXIC_LIME);
  canvas.drawLine(cx - 20, cy - 18, cx + 22, cy + 16, TOXIC_BRIGHT);

  // Core acid eruption
  canvas.drawCircleFilled(cx, cy, 4, TOXIC_BRIGHT);
  canvas.drawCircleFilled(cx, cy, 2, TOXIC_LIME);
  canvas.setPixel(cx, cy, TOXIC_WHITE);

  // Toxic droplets spraying in wide radius
  const drops = [
    { dx: -14, dy: -10, r: 2, c: TOXIC_LIME },
    { dx: 14, dy: -12, r: 2, c: TOXIC_BRIGHT },
    { dx: -16, dy: 8, r: 2, c: TOXIC_EMERALD },
    { dx: 16, dy: 10, r: 2, c: TOXIC_LIME },
    { dx: -8, dy: -18, r: 1.5, c: TOXIC_BRIGHT },
    { dx: 8, dy: -18, r: 1.5, c: TOXIC_LIME },
    { dx: 0, dy: 16, r: 2, c: TOXIC_EMERALD },
  ];
  drops.forEach(d => {
    canvas.drawCircleFilled(cx + d.dx, cy + d.dy, d.r, d.c);
    canvas.setPixel(cx + d.dx, cy + d.dy, TOXIC_WHITE);
  });
}

// Frame 3: Corrosive Fizz & Bubble Pop
function renderFrame3(ox) {
  const cx = ox + 32;
  const cy = 32;

  // Laceration bubbling with acid
  canvas.drawLine(cx - 18, cy - 14, cx + 16, cy + 16, TOXIC_DARK);
  canvas.drawLine(cx - 16, cy - 12, cx + 14, cy + 14, TOXIC_EMERALD);

  // Toxic bubbles foaming and expanding
  canvas.drawCircleFilled(cx - 4, cy - 3, 3, TOXIC_BUBBLE);
  canvas.drawCircleFilled(cx + 5, cy + 2, 3.5, TOXIC_BRIGHT);
  canvas.drawCircleFilled(cx + 2, cy - 6, 2.5, TOXIC_LIME);
  canvas.drawCircleFilled(cx - 7, cy + 5, 2.5, TOXIC_EMERALD);

  // Bubble gleams
  canvas.setPixel(cx - 5, cy - 4, TOXIC_WHITE);
  canvas.setPixel(cx + 4, cy + 1, TOXIC_WHITE);

  // Rising acidic vapors
  canvas.drawCircleFilled(cx - 2, cy - 12, 3, [74, 222, 128, 160]);
  canvas.drawCircleFilled(cx + 7, cy - 14, 2.5, [163, 230, 53, 140]);
  canvas.drawCircleFilled(cx - 10, cy - 10, 2, [22, 163, 74, 150]);
}

// Frame 4: Névoa Venenosa em Elevação (Billowing toxic mist)
function renderFrame4(ox) {
  const cx = ox + 32;
  const cy = 32;

  // Residual wound fading
  canvas.drawLine(cx - 14, cy - 10, cx + 12, cy + 12, [20, 83, 45, 140]);

  // Expanding venomous gas clouds drifting up
  canvas.drawCircleFilled(cx - 5, cy - 14, 4, [74, 222, 128, 130]);
  canvas.drawCircleFilled(cx + 6, cy - 16, 4.5, [163, 230, 53, 110]);
  canvas.drawCircleFilled(cx, cy - 9, 5, [22, 163, 74, 120]);
  canvas.drawCircleFilled(cx - 10, cy - 6, 3, [20, 83, 45, 100]);

  // Settling poison droplets falling towards floor
  canvas.setPixel(cx + 8, cy + 12, [22, 163, 74, 180]);
  canvas.setPixel(cx - 7, cy + 15, [22, 163, 74, 180]);
  canvas.setPixel(cx + 2, cy + 18, [74, 222, 128, 160]);
}

// Frame 5: Dissipação dos Vapores (Clean fade out)
function renderFrame5(ox) {
  const cx = ox + 32;
  const cy = 32;

  // Faint translucent wisps of poison mist
  canvas.drawCircleFilled(cx - 4, cy - 16, 3.5, [74, 222, 128, 60]);
  canvas.drawCircleFilled(cx + 5, cy - 18, 3, [163, 230, 53, 50]);
  canvas.drawCircleFilled(cx + 1, cy - 12, 3, [22, 163, 74, 50]);

  // Last dissolving toxic particles
  canvas.setPixel(cx - 8, cy - 14, [163, 230, 53, 70]);
  canvas.setPixel(cx + 9, cy - 15, [74, 222, 128, 70]);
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

const assetPath = path.join(assetDir, 'poison_blade.png');
const texturePath = path.join(textureDir, 'poison_blade.png');

const pngBuffer = createPNG(WIDTH, HEIGHT, (x, y) => canvas.getPixel(x, y));
fs.writeFileSync(assetPath, pngBuffer);
fs.writeFileSync(texturePath, pngBuffer);

console.log(`Successfully generated Poison Blade spritesheet:`);
console.log(`- Asset: ${assetPath} (${pngBuffer.length} bytes)`);
console.log(`- Texture: ${texturePath} (${pngBuffer.length} bytes)`);
