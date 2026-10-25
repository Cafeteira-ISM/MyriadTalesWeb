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

  drawRect(x, y, w, h, color) {
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        this.setPixel(x + c, y + r, color);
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

  drawEllipseFilled(cx, cy, rx, ry, color) {
    const rxInt = Math.ceil(rx);
    const ryInt = Math.ceil(ry);
    for (let dy = -ryInt; dy <= ryInt; dy++) {
      for (let dx = -rxInt; dx <= rxInt; dx++) {
        const d = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
        if (d <= 1.0) {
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

// Smoke palette
const SMOKE_DEEP = [30, 27, 75, 240];    // #1e1b4b
const SMOKE_VIOLET = [59, 7, 100, 230];  // #3b0764
const SMOKE_CHARCOAL = [71, 85, 105, 230]; // #475569
const SMOKE_SLATE = [100, 116, 139, 210]; // #64748b
const SMOKE_LIGHT = [148, 163, 184, 180]; // #94a3b8
const SMOKE_PURPLE_RIM = [192, 132, 252, 170]; // #c084fc

const GLASS_SHARD = [226, 232, 240, 255];
const CHEMICAL_SPARK = [245, 208, 254, 255];
const SHADOW_GROUND = [15, 23, 42, 130];

// Frame 0: Flask Shatter & Impact
function renderFrame0(ox) {
  const cx = ox + 32;
  const groundY = 44;

  // Ground shadow
  canvas.drawEllipseFilled(cx, groundY + 2, 8, 3, SHADOW_GROUND);

  // Shattering flask in center
  canvas.drawRect(cx - 2, groundY - 3, 4, 3, [147, 51, 234, 255]);
  canvas.setPixel(cx, groundY - 4, [216, 180, 254, 255]);

  // Flying glass shards
  canvas.setPixel(cx - 5, groundY - 6, GLASS_SHARD);
  canvas.setPixel(cx + 6, groundY - 7, GLASS_SHARD);
  canvas.setPixel(cx - 8, groundY - 2, GLASS_SHARD);
  canvas.setPixel(cx + 7, groundY - 3, GLASS_SHARD);

  // Initial burst of chemical smoke escaping
  canvas.drawCircleFilled(cx - 3, groundY - 3, 4, SMOKE_VIOLET);
  canvas.drawCircleFilled(cx + 3, groundY - 4, 3.5, SMOKE_CHARCOAL);

  // Chemical sparks
  canvas.drawSparkle(cx, groundY - 3, 2, [255, 255, 255, 255], CHEMICAL_SPARK);
}

// Frame 1: Violent Smoke Eruption (Dense volumetric billows erupting)
function renderFrame1(ox) {
  const cx = ox + 32;
  const groundY = 44;
  const cy = groundY - 8;

  // Ground shadow expanding
  canvas.drawEllipseFilled(cx, groundY + 2, 14, 4, SHADOW_GROUND);

  // Expanding billowing smoke lobes
  canvas.drawCircleFilled(cx - 7, cy, 6, SMOKE_DEEP);
  canvas.drawCircleFilled(cx + 7, cy - 1, 6.5, SMOKE_VIOLET);
  canvas.drawCircleFilled(cx, cy - 6, 7, SMOKE_CHARCOAL);
  canvas.drawCircleFilled(cx - 2, cy - 1, 6, SMOKE_SLATE);
  canvas.drawCircleFilled(cx + 4, cy - 8, 4, SMOKE_LIGHT);

  // Violet smoke rim highlights
  canvas.setPixel(cx - 10, cy - 4, SMOKE_PURPLE_RIM);
  canvas.setPixel(cx + 11, cy - 5, SMOKE_PURPLE_RIM);
  canvas.setPixel(cx, cy - 12, SMOKE_PURPLE_RIM);

  // Flying glass shards dispersing
  canvas.setPixel(cx - 13, groundY - 10, GLASS_SHARD);
  canvas.setPixel(cx + 14, groundY - 11, GLASS_SHARD);
}

// Frame 2: Apogeu da Cortina de Fumaça (Full dense spherical concealment cloud)
function renderFrame2(ox) {
  const cx = ox + 32;
  const groundY = 44;
  const cy = groundY - 10;

  // Ground shadow
  canvas.drawEllipseFilled(cx, groundY + 2, 18, 4, SHADOW_GROUND);

  // Massive layered billowing smoke cloud
  canvas.drawCircleFilled(cx - 11, cy + 2, 7, SMOKE_DEEP);
  canvas.drawCircleFilled(cx + 11, cy + 1, 7, SMOKE_DEEP);
  canvas.drawCircleFilled(cx, cy + 3, 9, SMOKE_VIOLET);

  canvas.drawCircleFilled(cx - 7, cy - 4, 8, SMOKE_CHARCOAL);
  canvas.drawCircleFilled(cx + 7, cy - 5, 8, SMOKE_CHARCOAL);
  canvas.drawCircleFilled(cx, cy - 8, 8, SMOKE_SLATE);

  // Top and side puffy highlights
  canvas.drawCircleFilled(cx - 3, cy - 11, 5, SMOKE_LIGHT);
  canvas.drawCircleFilled(cx + 5, cy - 10, 5, SMOKE_LIGHT);
  canvas.drawCircleFilled(cx - 13, cy - 1, 4, SMOKE_PURPLE_RIM);
  canvas.drawCircleFilled(cx + 13, cy - 2, 4, SMOKE_PURPLE_RIM);
  canvas.drawCircleFilled(cx, cy - 14, 4, [216, 180, 254, 180]);
}

// Frame 3: Nuvem em Expansão e Elevação (Spreading outward & lifting slightly)
function renderFrame3(ox) {
  const cx = ox + 32;
  const groundY = 44;
  const cy = groundY - 12;

  // Ground shadow flattening
  canvas.drawEllipseFilled(cx, groundY + 2, 16, 3, [15, 23, 42, 90]);

  // Wide spreading smoke puffs
  canvas.drawCircleFilled(cx - 13, cy + 1, 6.5, SMOKE_VIOLET);
  canvas.drawCircleFilled(cx + 13, cy + 2, 6.5, SMOKE_VIOLET);
  canvas.drawCircleFilled(cx - 6, cy - 3, 7, SMOKE_CHARCOAL);
  canvas.drawCircleFilled(cx + 6, cy - 4, 7, SMOKE_CHARCOAL);
  canvas.drawCircleFilled(cx, cy - 7, 7, SMOKE_SLATE);

  // Lifting upper wisps
  canvas.drawCircleFilled(cx - 2, cy - 11, 5, [148, 163, 184, 150]);
  canvas.drawCircleFilled(cx + 5, cy - 12, 4.5, [192, 132, 252, 140]);
  canvas.drawCircleFilled(cx - 9, cy - 8, 4, [100, 116, 139, 150]);
  canvas.drawCircleFilled(cx + 9, cy - 7, 4, [100, 116, 139, 150]);
}

// Frame 4: Fumaça Esgarçando (Thinning into rolling wisps)
function renderFrame4(ox) {
  const cx = ox + 32;
  const cy = 30;

  // Dispersed smoke puffs with gaps forming
  canvas.drawCircleFilled(cx - 11, cy - 2, 5, [71, 85, 105, 140]);
  canvas.drawCircleFilled(cx + 11, cy - 1, 5, [71, 85, 105, 140]);
  canvas.drawCircleFilled(cx - 4, cy - 7, 5, [100, 116, 139, 130]);
  canvas.drawCircleFilled(cx + 5, cy - 8, 4.5, [192, 132, 252, 110]);
  canvas.drawCircleFilled(cx, cy - 12, 4, [148, 163, 184, 110]);

  // Settling purple dust motes on floor
  canvas.setPixel(cx - 8, 44, [147, 51, 234, 120]);
  canvas.setPixel(cx + 6, 44, [147, 51, 234, 120]);
}

// Frame 5: Dissipação Final (Faint translucent wisps fading away)
function renderFrame5(ox) {
  const cx = ox + 32;
  const cy = 28;

  // Thin wisps of fading smoke (low alpha)
  canvas.drawCircleFilled(cx - 6, cy - 4, 4, [100, 116, 139, 60]);
  canvas.drawCircleFilled(cx + 7, cy - 6, 3.5, [148, 163, 184, 50]);
  canvas.drawCircleFilled(cx + 1, cy - 10, 3, [192, 132, 252, 40]);

  // Last floating motes
  canvas.setPixel(cx - 9, cy - 8, [148, 163, 184, 70]);
  canvas.setPixel(cx + 11, cy - 4, [148, 163, 184, 70]);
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

const assetPath = path.join(assetDir, 'smoke_screen.png');
const texturePath = path.join(textureDir, 'smoke_screen.png');

const pngBuffer = createPNG(WIDTH, HEIGHT, (x, y) => canvas.getPixel(x, y));
fs.writeFileSync(assetPath, pngBuffer);
fs.writeFileSync(texturePath, pngBuffer);

console.log(`Successfully generated Smoke Screen spritesheet:`);
console.log(`- Asset: ${assetPath} (${pngBuffer.length} bytes)`);
console.log(`- Texture: ${texturePath} (${pngBuffer.length} bytes)`);
