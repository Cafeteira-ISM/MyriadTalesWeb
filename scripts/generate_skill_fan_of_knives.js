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

// Steel & Dagger palette
const STEEL_DARK = [71, 85, 105, 255];
const STEEL_MID = [148, 163, 184, 255];
const STEEL_LIGHT = [226, 232, 240, 255];
const STEEL_WHITE = [255, 255, 255, 255];
const HILT_BROWN = [120, 53, 15, 255];

const WIND_WHITE = [255, 255, 255, 200];
const WIND_LIGHT = [203, 213, 225, 140];
const SPARK_GOLD = [251, 191, 36, 240];
const SPARK_YELLOW = [254, 240, 138, 255];

// Helper to draw a small throwing dagger flying radially outward at angle
function drawThrowingKnife(cx, cy, dist, angle, len = 6) {
  const tipX = cx + Math.cos(angle) * dist;
  const tipY = cy + Math.sin(angle) * dist;
  const hiltX = cx + Math.cos(angle) * (dist - len);
  const hiltY = cy + Math.sin(angle) * (dist - len);

  // Blade line
  canvas.drawLine(hiltX, hiltY, tipX, tipY, STEEL_LIGHT);
  // Tip shine
  canvas.setPixel(tipX, tipY, STEEL_WHITE);
  // Hilt
  canvas.setPixel(hiltX, hiltY, HILT_BROWN);
}

// 8 directions (angles)
const ANGLES = [
  0,
  Math.PI / 4,
  Math.PI / 2,
  (3 * Math.PI) / 4,
  Math.PI,
  (5 * Math.PI) / 4,
  (3 * Math.PI) / 2,
  (7 * Math.PI) / 4,
];

// Frame 0: Inception / Spin Windup (Knives gathered close to core)
function renderFrame0(ox) {
  const cx = ox + 32;
  const cy = 32;

  // Center rotation blur
  canvas.drawCircleOutline(cx, cy, 7, WIND_LIGHT);
  canvas.drawSparkle(cx, cy, 2, STEEL_WHITE, WIND_WHITE);

  // 8 knives tightly clustered at radius 8
  ANGLES.forEach(ang => {
    drawThrowingKnife(cx, cy, 8, ang, 4);
  });
}

// Frame 1: Radial Knife Launch (Bursting outward to radius 14 with wind streaks)
function renderFrame1(ox) {
  const cx = ox + 32;
  const cy = 32;

  // Expanding central wind ring
  canvas.drawCircleOutline(cx, cy, 12, WIND_LIGHT);

  // 8 knives flying out to radius 15
  ANGLES.forEach(ang => {
    // Wind trail behind each knife
    const trailX = cx + Math.cos(ang) * 6;
    const trailY = cy + Math.sin(ang) * 6;
    const hiltX = cx + Math.cos(ang) * 10;
    const hiltY = cy + Math.sin(ang) * 10;
    canvas.drawLine(trailX, trailY, hiltX, hiltY, WIND_WHITE);

    drawThrowingKnife(cx, cy, 16, ang, 6);
  });

  // Center spark
  canvas.drawSparkle(cx, cy, 2, SPARK_YELLOW, SPARK_GOLD);
}

// Frame 2: Apogeu do Disparo em 360° (Knives at radius 22, full perimeter of steel)
function renderFrame2(ox) {
  const cx = ox + 32;
  const cy = 32;

  // Expanding pressure ring
  canvas.drawCircleOutline(cx, cy, 18, [203, 213, 225, 120]);
  canvas.drawCircleOutline(cx, cy, 10, [255, 255, 255, 160]);

  // 8 knives flying at radius 23
  ANGLES.forEach(ang => {
    // White trail
    const t0X = cx + Math.cos(ang) * 12;
    const t0Y = cy + Math.sin(ang) * 12;
    const t1X = cx + Math.cos(ang) * 17;
    const t1Y = cy + Math.sin(ang) * 17;
    canvas.drawLine(t0X, t0Y, t1X, t1Y, WIND_WHITE);

    drawThrowingKnife(cx, cy, 24, ang, 7);

    // Tip sparkle
    const tipX = cx + Math.cos(ang) * 24;
    const tipY = cy + Math.sin(ang) * 24;
    canvas.setPixel(tipX + 1, tipY, SPARK_YELLOW);
  });

  // Friction sparks around center
  canvas.drawSparkle(cx, cy, 3, STEEL_WHITE, SPARK_GOLD);
}

// Frame 3: Impacto Periférico (Knives reach outer limits, impact glints)
function renderFrame3(ox) {
  const cx = ox + 32;
  const cy = 32;

  // Outer impact shockwave ring
  canvas.drawCircleOutline(cx, cy, 25, [251, 191, 36, 150]);

  // 8 knives at maximum radius 27 (safe from 64x64 bounds)
  ANGLES.forEach(ang => {
    drawThrowingKnife(cx, cy, 27, ang, 6);

    // Impact glint at each knife tip
    const tipX = cx + Math.cos(ang) * 27;
    const tipY = cy + Math.sin(ang) * 27;
    canvas.drawSparkle(tipX, tipY, 1, STEEL_WHITE, SPARK_YELLOW);
  });

  // Secondary flying sparks
  ANGLES.forEach(ang => {
    const spX = cx + Math.cos(ang + 0.2) * 18;
    const spY = cy + Math.sin(ang + 0.2) * 18;
    canvas.setPixel(spX, spY, SPARK_GOLD);
  });
}

// Frame 4: Ruptura das Lâminas & Traços de Ar (Penetration & dispersing wind rings)
function renderFrame4(ox) {
  const cx = ox + 32;
  const cy = 32;

  // Fracturing dashed wind ring
  canvas.drawCircleOutline(cx, cy, 24, [203, 213, 225, 90]);

  // Fading knife glints at perimeter
  ANGLES.forEach(ang => {
    const tipX = cx + Math.cos(ang) * 28;
    const tipY = cy + Math.sin(ang) * 28;
    canvas.setPixel(tipX, tipY, [226, 232, 240, 180]);
    canvas.setPixel(tipX - Math.cos(ang) * 2, tipY - Math.sin(ang) * 2, [148, 163, 184, 120]);
  });

  // Cooling sparks
  canvas.setPixel(cx - 8, cy - 8, SPARK_GOLD);
  canvas.setPixel(cx + 8, cy + 8, SPARK_GOLD);
  canvas.setPixel(cx + 8, cy - 8, SPARK_GOLD);
  canvas.setPixel(cx - 8, cy + 8, SPARK_GOLD);
}

// Frame 5: Dissipação Total (Clean fade out)
function renderFrame5(ox) {
  const cx = ox + 32;
  const cy = 32;

  // Faint residual motes
  ANGLES.forEach(ang => {
    const px = cx + Math.cos(ang) * 26;
    const py = cy + Math.sin(ang) * 26;
    canvas.setPixel(px, py, [203, 213, 225, 60]);
  });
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

const assetPath = path.join(assetDir, 'fan_of_knives.png');
const texturePath = path.join(textureDir, 'fan_of_knives.png');

const pngBuffer = createPNG(WIDTH, HEIGHT, (x, y) => canvas.getPixel(x, y));
fs.writeFileSync(assetPath, pngBuffer);
fs.writeFileSync(texturePath, pngBuffer);

console.log(`Successfully generated Fan of Knives spritesheet:`);
console.log(`- Asset: ${assetPath} (${pngBuffer.length} bytes)`);
console.log(`- Texture: ${texturePath} (${pngBuffer.length} bytes)`);
