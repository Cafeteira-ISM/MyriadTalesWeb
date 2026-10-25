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

// Crimson Adrenaline palette
const CRIMSON_DEEP = [127, 29, 29, 255]; // #7f1d1d
const CRIMSON_DARK = [153, 27, 27, 255]; // #991b1b
const CRIMSON_MID = [220, 38, 38, 255];  // #dc2626
const CRIMSON_BRIGHT = [239, 68, 68, 255]; // #ef4444
const CRIMSON_LIGHT = [248, 113, 113, 255]; // #f87171

const GOLD_SPARK = [245, 158, 11, 255];  // #f59e0b
const YELLOW_SPARK = [254, 240, 138, 255]; // #fef08a
const WHITE = [255, 255, 255, 255];

// Helper to draw an ECG / Heartbeat pulse line
function drawHeartbeatWave(cx, cy, width, color) {
  const half = Math.floor(width / 2);
  canvas.drawLine(cx - half, cy, cx - 6, cy, color);
  canvas.drawLine(cx - 6, cy, cx - 3, cy - 6, color);
  canvas.drawLine(cx - 3, cy - 6, cx, cy + 7, color);
  canvas.drawLine(cx, cy + 7, cx + 3, cy - 8, color);
  canvas.drawLine(cx + 3, cy - 8, cx + 6, cy, color);
  canvas.drawLine(cx + 6, cy, cx + half, cy, color);
}

// Frame 0: Systolic Rush / Heartbeat Spike
function renderFrame0(ox) {
  const cx = ox + 32;
  const cy = 32;

  // Ground base ring
  canvas.drawEllipseFilled(cx, 46, 12, 3, [153, 27, 27, 120]);

  // Heartbeat wave pulse
  drawHeartbeatWave(cx, cy, 22, CRIMSON_BRIGHT);

  // Core pulse burst
  canvas.drawCircleFilled(cx, cy - 2, 4, CRIMSON_DARK);
  canvas.drawCircleFilled(cx, cy - 2, 2, CRIMSON_BRIGHT);
  canvas.setPixel(cx, cy - 2, WHITE);

  // Speed sparks
  canvas.drawSparkle(cx, cy - 2, 2, WHITE, YELLOW_SPARK);
  canvas.setPixel(cx - 8, cy - 7, GOLD_SPARK);
  canvas.setPixel(cx + 8, cy - 7, GOLD_SPARK);
}

// Frame 1: Cardiovascular Surge / Pulse Ring Expansion
function renderFrame1(ox) {
  const cx = ox + 32;
  const cy = 32;

  // Ground base ring expanding
  canvas.drawEllipseFilled(cx, 46, 15, 4, [153, 27, 27, 160]);

  // Expanding blood-pulse shockwave ring
  canvas.drawCircleOutline(cx, cy, 14, CRIMSON_DARK);
  canvas.drawCircleOutline(cx, cy, 11, CRIMSON_BRIGHT);
  canvas.drawCircleOutline(cx, cy, 8, CRIMSON_LIGHT);

  // Ascending speed chevrons
  canvas.drawLine(cx - 5, cy + 8, cx, cy + 4, CRIMSON_BRIGHT);
  canvas.drawLine(cx + 5, cy + 8, cx, cy + 4, CRIMSON_BRIGHT);
  canvas.drawLine(cx - 5, cy - 2, cx, cy - 6, CRIMSON_LIGHT);
  canvas.drawLine(cx + 5, cy - 2, cx, cy - 6, CRIMSON_LIGHT);

  // Core flash
  canvas.drawSparkle(cx, cy - 1, 3, WHITE, YELLOW_SPARK);

  // Peripheral kinetic sparks
  canvas.setPixel(cx - 12, cy - 8, GOLD_SPARK);
  canvas.setPixel(cx + 12, cy - 8, GOLD_SPARK);
}

// Frame 2: Apogeu de Adrenalina / Full Power Surge
function renderFrame2(ox) {
  const cx = ox + 32;
  const cy = 32;

  // Double pulse shockwaves
  canvas.drawCircleOutline(cx, cy, 21, [153, 27, 27, 180]);
  canvas.drawCircleOutline(cx, cy, 17, CRIMSON_MID);
  canvas.drawCircleOutline(cx, cy, 13, CRIMSON_BRIGHT);

  // Vertical adrenaline rush lines (surging upward through core)
  canvas.drawLine(cx - 2, cy + 14, cx - 2, cy - 14, CRIMSON_LIGHT);
  canvas.drawLine(cx + 2, cy + 14, cx + 2, cy - 14, CRIMSON_LIGHT);
  canvas.drawLine(cx, cy + 16, cx, cy - 16, WHITE);

  // Brilliant starburst core
  canvas.drawSparkle(cx, cy, 5, WHITE, YELLOW_SPARK);

  // Golden agility sparks surrounding body
  const sparks = [
    { dx: -15, dy: -6, c: GOLD_SPARK },
    { dx: 15, dy: -6, c: GOLD_SPARK },
    { dx: -12, dy: 10, c: YELLOW_SPARK },
    { dx: 12, dy: 10, c: YELLOW_SPARK },
    { dx: -7, dy: -16, c: WHITE },
    { dx: 7, dy: -16, c: WHITE },
  ];
  sparks.forEach(s => canvas.setPixel(cx + s.dx, cy + s.dy, s.c));
}

// Frame 3: Reflex Aura & Speed Motes (Ascending columnar aura)
function renderFrame3(ox) {
  const cx = ox + 32;
  const cy = 30;

  // Expanding aura ring
  canvas.drawCircleOutline(cx, cy + 2, 18, [220, 38, 38, 140]);

  // Ascending speed columns
  canvas.drawLine(cx - 6, cy + 12, cx - 6, cy - 10, CRIMSON_MID);
  canvas.drawLine(cx + 6, cy + 12, cx + 6, cy - 10, CRIMSON_MID);
  canvas.drawLine(cx - 1, cy + 10, cx - 1, cy - 12, CRIMSON_LIGHT);
  canvas.drawLine(cx + 1, cy + 10, cx + 1, cy - 12, CRIMSON_LIGHT);

  // Ascending chevron runes
  canvas.drawLine(cx - 4, cy - 12, cx, cy - 15, YELLOW_SPARK);
  canvas.drawLine(cx + 4, cy - 12, cx, cy - 15, YELLOW_SPARK);

  // Shimmering speed motes
  canvas.drawSparkle(cx - 8, cy - 4, 1, WHITE, YELLOW_SPARK);
  canvas.drawSparkle(cx + 8, cy - 4, 1, WHITE, YELLOW_SPARK);
}

// Frame 4: Sustained Vigor Stance (Encircling agility ring & speed sparks)
function renderFrame4(ox) {
  const cx = ox + 32;
  const cy = 31;

  // Persistent subtle aura ring
  canvas.drawCircleOutline(cx, cy + 1, 14, [220, 38, 38, 110]);

  // Speed streaks
  canvas.drawLine(cx - 4, cy + 8, cx - 4, cy - 6, [239, 68, 68, 150]);
  canvas.drawLine(cx + 4, cy + 8, cx + 4, cy - 6, [239, 68, 68, 150]);

  // Soft agility motes
  canvas.setPixel(cx, cy - 10, YELLOW_SPARK);
  canvas.setPixel(cx - 7, cy + 3, GOLD_SPARK);
  canvas.setPixel(cx + 7, cy + 3, GOLD_SPARK);
  canvas.setPixel(cx, cy, WHITE);
}

// Frame 5: Lingering Reflex Sparks (Loop transition ready)
function renderFrame5(ox) {
  const cx = ox + 32;
  const cy = 31;

  // Subtle ground pulse
  canvas.drawEllipseFilled(cx, 46, 10, 2, [153, 27, 27, 70]);

  // Lingering agility glints
  canvas.drawSparkle(cx, cy, 2, WHITE, [254, 240, 138, 160]);
  canvas.setPixel(cx - 6, cy - 8, [245, 158, 11, 130]);
  canvas.setPixel(cx + 6, cy - 8, [245, 158, 11, 130]);
  canvas.setPixel(cx - 8, cy + 6, [220, 38, 38, 110]);
  canvas.setPixel(cx + 8, cy + 6, [220, 38, 38, 110]);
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

const assetPath = path.join(assetDir, 'adrenaline.png');
const texturePath = path.join(textureDir, 'adrenaline.png');

const pngBuffer = createPNG(WIDTH, HEIGHT, (x, y) => canvas.getPixel(x, y));
fs.writeFileSync(assetPath, pngBuffer);
fs.writeFileSync(texturePath, pngBuffer);

console.log(`Successfully generated Adrenaline spritesheet:`);
console.log(`- Asset: ${assetPath} (${pngBuffer.length} bytes)`);
console.log(`- Texture: ${texturePath} (${pngBuffer.length} bytes)`);
