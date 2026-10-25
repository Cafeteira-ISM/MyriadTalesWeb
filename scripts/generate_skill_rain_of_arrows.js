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

  drawEllipseOutline(cx, cy, rx, ry, color) {
    const rxInt = Math.ceil(rx);
    const ryInt = Math.ceil(ry);
    for (let dy = -ryInt; dy <= ryInt; dy++) {
      for (let dx = -rxInt; dx <= rxInt; dx++) {
        const d = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
        if (d <= 1.0 && d >= 0.65) {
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

// Palette constants
const WOOD_DARK = [120, 53, 15, 255];
const WOOD_MID = [180, 83, 9, 255];
const WOOD_LIGHT = [217, 119, 6, 255];

const FLETCH_DARK = [5, 150, 105, 255];
const FLETCH_MID = [16, 185, 129, 255];
const FLETCH_LIGHT = [52, 211, 153, 255];

const STEEL_DARK = [30, 41, 59, 255];
const STEEL_MID = [100, 116, 139, 255];
const STEEL_LIGHT = [203, 213, 225, 255];
const STEEL_SHINE = [255, 255, 255, 255];

const DUST_DARK = [120, 113, 108, 160];
const DUST_MID = [168, 162, 158, 200];
const DUST_LIGHT = [214, 211, 209, 220];

const SHADOW_ELLIPSE = [15, 23, 42, 90];
const TRAIL_WHITE = [255, 255, 255, 120];

// Helper to draw an incoming arrow (airborne or impacting)
// Angle downwards towards left/ground: e.g. from (startX, startY) down to (endX, endY)
function drawFallingArrow(startX, startY, endX, endY) {
  // Shaft
  canvas.drawLine(startX, startY, endX, endY, WOOD_MID);
  // Highlight
  canvas.drawLine(startX, startY - 1, endX, endY - 1, WOOD_LIGHT);
  // Fletching at tail (startX, startY)
  canvas.setPixel(startX, startY - 2, FLETCH_MID);
  canvas.setPixel(startX + 1, startY - 3, FLETCH_LIGHT);
  canvas.setPixel(startX + 1, startY - 1, FLETCH_DARK);
  // Steel tip at head (endX, endY)
  canvas.setPixel(endX, endY, STEEL_LIGHT);
  canvas.setPixel(endX - 1, endY, STEEL_SHINE);
}

// Helper to draw an arrow impaled in the ground
function drawImpaledArrow(groundX, groundY, shaftLength, tiltX) {
  const topX = groundX + tiltX;
  const topY = groundY - shaftLength;
  
  // Embedded point in dirt
  canvas.setPixel(groundX, groundY, STEEL_DARK);
  canvas.setPixel(groundX, groundY - 1, STEEL_MID);

  // Shaft
  canvas.drawLine(topX, topY, groundX, groundY - 2, WOOD_MID);
  canvas.drawLine(topX - 1, topY, groundX - 1, groundY - 2, WOOD_DARK);

  // Feathers at top
  canvas.setPixel(topX, topY, FLETCH_MID);
  canvas.setPixel(topX + 1, topY - 1, FLETCH_LIGHT);
  canvas.setPixel(topX - 1, topY - 1, FLETCH_DARK);
  canvas.setPixel(topX, topY - 2, FLETCH_MID);

  // Small dirt clod at base
  canvas.setPixel(groundX - 1, groundY, DUST_DARK);
  canvas.setPixel(groundX + 1, groundY, DUST_MID);
}

// Frame 0: Shadows gather, initial incoming arrow streaks
function renderFrame0(ox) {
  const cx = ox + 32;
  const cy = 46;

  // Ground targeting shadow ellipse
  canvas.drawEllipseFilled(cx, cy, 18, 6, SHADOW_ELLIPSE);
  canvas.drawEllipseOutline(cx, cy, 17, 5, [148, 163, 184, 80]);

  // First incoming high-altitude arrows piercing down
  drawFallingArrow(cx + 8, 12, cx + 1, 26);
  canvas.drawLine(cx + 10, 8, cx + 8, 12, TRAIL_WHITE);

  drawFallingArrow(cx - 6, 14, cx - 12, 28);
  canvas.drawLine(cx - 4, 10, cx - 6, 14, TRAIL_WHITE);

  drawFallingArrow(cx + 16, 16, cx + 10, 29);

  // Airborne wind lines
  canvas.drawLine(cx - 15, 20, cx - 18, 25, [255, 255, 255, 80]);
  canvas.drawLine(cx + 12, 10, cx + 8, 17, [255, 255, 255, 100]);
}

// Frame 1: First volley impacts! Ground dust puffs, vibrating shafts
function renderFrame1(ox) {
  const cx = ox + 32;
  const cy = 46;

  canvas.drawEllipseFilled(cx, cy, 20, 7, SHADOW_ELLIPSE);

  // Two arrows hit the ground!
  drawImpaledArrow(cx - 7, cy, 16, 4);
  drawImpaledArrow(cx + 6, cy - 1, 15, 3);

  // Impact dust / puffs
  canvas.drawCircleFilled(cx - 7, cy - 2, 3, DUST_MID);
  canvas.drawCircleFilled(cx + 6, cy - 3, 3, DUST_LIGHT);
  canvas.setPixel(cx - 9, cy - 4, DUST_DARK);
  canvas.setPixel(cx + 8, cy - 5, DUST_MID);

  // Sparkles on impact
  canvas.drawSparkle(cx - 7, cy - 1, 1, STEEL_SHINE, STEEL_LIGHT);
  canvas.drawSparkle(cx + 6, cy - 2, 1, STEEL_SHINE, STEEL_LIGHT);

  // Next wave descending rapidly
  drawFallingArrow(cx - 1, 15, cx - 8, 32);
  drawFallingArrow(cx + 15, 14, cx + 8, 30);
  drawFallingArrow(cx - 12, 16, cx - 18, 33);
}

// Frame 2: Heavy barrage strikes! Arrow density climbs, dust spreading
function renderFrame2(ox) {
  const cx = ox + 32;
  const cy = 46;

  canvas.drawEllipseFilled(cx, cy, 21, 7, SHADOW_ELLIPSE);

  // 4 stuck arrows
  drawImpaledArrow(cx - 13, cy + 1, 14, 4);
  drawImpaledArrow(cx - 5, cy, 17, 3);
  drawImpaledArrow(cx + 4, cy - 1, 16, 5);
  drawImpaledArrow(cx + 12, cy, 15, 2);

  // Multiple dust clouds billowing across ground
  canvas.drawCircleFilled(cx - 12, cy - 1, 4, DUST_MID);
  canvas.drawCircleFilled(cx + 5, cy - 2, 5, DUST_LIGHT);
  canvas.drawCircleFilled(cx + 13, cy - 1, 3, DUST_DARK);
  canvas.drawCircleFilled(cx, cy - 1, 4, DUST_MID);

  // More arrows plunging into dirt
  drawFallingArrow(cx + 3, 16, cx - 2, 35);
  drawFallingArrow(cx + 16, 17, cx + 9, 36);
  drawFallingArrow(cx - 8, 15, cx - 14, 34);

  // Impact glints
  canvas.drawSparkle(cx - 5, cy - 1, 1, STEEL_SHINE, STEEL_LIGHT);
  canvas.drawSparkle(cx + 12, cy - 1, 1, STEEL_SHINE, STEEL_LIGHT);
}

// Frame 3: Climax of storm! Peak barrage saturation, thick ground volley
function renderFrame3(ox) {
  const cx = ox + 32;
  const cy = 46;

  canvas.drawEllipseFilled(cx, cy, 22, 8, SHADOW_ELLIPSE);

  // 7 stuck arrows at various heights and angles
  drawImpaledArrow(cx - 16, cy + 1, 15, 4);
  drawImpaledArrow(cx - 10, cy - 1, 18, 3);
  drawImpaledArrow(cx - 4, cy + 1, 16, 5);
  drawImpaledArrow(cx + 2, cy - 2, 19, 2);
  drawImpaledArrow(cx + 8, cy, 15, 4);
  drawImpaledArrow(cx + 14, cy - 1, 17, 3);
  drawImpaledArrow(cx + 18, cy + 1, 14, 2);

  // Active falling arrows completing their strike
  drawFallingArrow(cx - 1, 18, cx - 6, 38);
  drawFallingArrow(cx + 11, 20, cx + 5, 39);

  // Big billow of dust along ground plane
  canvas.drawCircleFilled(cx - 14, cy - 2, 5, DUST_MID);
  canvas.drawCircleFilled(cx - 2, cy - 3, 6, DUST_LIGHT);
  canvas.drawCircleFilled(cx + 10, cy - 2, 5, DUST_MID);
  canvas.drawCircleFilled(cx + 16, cy - 1, 4, DUST_DARK);

  // Shimmering impact glints
  canvas.drawSparkle(cx - 10, cy - 2, 1, STEEL_SHINE, STEEL_LIGHT);
  canvas.drawSparkle(cx + 2, cy - 3, 1, STEEL_SHINE, STEEL_LIGHT);
  canvas.drawSparkle(cx + 8, cy - 1, 1, STEEL_SHINE, STEEL_LIGHT);
}

// Frame 4: Storm ends, stuck arrows vibrate and settle in the soil
function renderFrame4(ox) {
  const cx = ox + 32;
  const cy = 46;

  canvas.drawEllipseFilled(cx, cy, 21, 7, SHADOW_ELLIPSE);

  // 7 firmly stuck arrows
  drawImpaledArrow(cx - 16, cy + 1, 15, 4);
  drawImpaledArrow(cx - 10, cy - 1, 18, 3);
  drawImpaledArrow(cx - 5, cy, 16, 4);
  drawImpaledArrow(cx + 1, cy - 2, 19, 2);
  drawImpaledArrow(cx + 7, cy, 15, 3);
  drawImpaledArrow(cx + 13, cy - 1, 17, 3);
  drawImpaledArrow(cx + 18, cy + 1, 14, 2);

  // Dust settling down into lower wisps
  canvas.drawCircleFilled(cx - 12, cy - 1, 3, [168, 162, 158, 140]);
  canvas.drawCircleFilled(cx - 1, cy - 2, 4, [214, 211, 209, 130]);
  canvas.drawCircleFilled(cx + 9, cy - 1, 3, [168, 162, 158, 140]);

  // Lingering arrow vibrations (tiny motion blur)
  canvas.setPixel(cx - 6, cy - 15, [180, 83, 9, 100]);
  canvas.setPixel(cx + 2, cy - 18, [180, 83, 9, 100]);
}

// Frame 5: Aftermath, pinned arrows remain, dust cleared, metal glints
function renderFrame5(ox) {
  const cx = ox + 32;
  const cy = 46;

  canvas.drawEllipseFilled(cx, cy, 19, 6, [15, 23, 42, 60]);

  // 6 standing arrows
  drawImpaledArrow(cx - 15, cy + 1, 15, 4);
  drawImpaledArrow(cx - 9, cy - 1, 18, 3);
  drawImpaledArrow(cx - 4, cy, 16, 4);
  drawImpaledArrow(cx + 2, cy - 2, 19, 2);
  drawImpaledArrow(cx + 8, cy, 15, 3);
  drawImpaledArrow(cx + 15, cy - 1, 16, 3);

  // Settled dirt clods
  canvas.setPixel(cx - 14, cy + 1, DUST_DARK);
  canvas.setPixel(cx - 3, cy, DUST_DARK);
  canvas.setPixel(cx + 9, cy, DUST_DARK);

  // Subtle light glint on center arrow fletching
  canvas.setPixel(cx + 3, cy - 19, STEEL_SHINE);
}

// Render frames 0 to 5
renderFrame0(0 * 64);
renderFrame1(1 * 64);
renderFrame2(2 * 64);
renderFrame3(3 * 64);
renderFrame4(4 * 64);
renderFrame5(5 * 64);

// Paths
const assetDir = path.resolve('public/assets/skills/hunter');
const textureDir = path.resolve('public/textures/skills/hunter');

fs.mkdirSync(assetDir, { recursive: true });
fs.mkdirSync(textureDir, { recursive: true });

const assetPath = path.join(assetDir, 'rain_of_arrows.png');
const texturePath = path.join(textureDir, 'rain_of_arrows.png');

const pngBuffer = createPNG(WIDTH, HEIGHT, (x, y) => canvas.getPixel(x, y));
fs.writeFileSync(assetPath, pngBuffer);
fs.writeFileSync(texturePath, pngBuffer);

console.log(`Successfully generated Rain of Arrows spritesheet:`);
console.log(`- Asset: ${assetPath} (${pngBuffer.length} bytes)`);
console.log(`- Texture: ${texturePath} (${pngBuffer.length} bytes)`);
