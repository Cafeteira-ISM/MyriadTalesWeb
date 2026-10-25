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

// Palette constants
const GOLD_DARK = [120, 53, 15, 255];
const GOLD_MID = [217, 119, 6, 255];
const GOLD_BRIGHT = [245, 158, 11, 255];
const GOLD_LIGHT = [252, 211, 77, 255];
const GOLD_PALE = [254, 240, 138, 255];
const WHITE = [255, 255, 255, 255];

const PUPIL_BLACK = [17, 24, 39, 255];
const TARGET_RED = [220, 38, 38, 255];
const TARGET_ORANGE = [249, 115, 22, 255];
const FEATHER_TEAL = [16, 185, 129, 200];

// Helper to draw an almond-shaped eagle eye
function drawEagleEye(cx, cy, openFactor, pupilW, pupilH) {
  // Eye sclera / golden glow (width ~20, height ~10 * openFactor)
  const halfW = 10;
  const halfH = Math.max(1, Math.round(5 * openFactor));

  // Outer dark rim
  for (let dx = -halfW; dx <= halfW; dx++) {
    const factor = 1 - (dx * dx) / (halfW * halfW);
    const currH = Math.round(halfH * factor);
    for (let dy = -currH; dy <= currH; dy++) {
      if (Math.abs(dy) === currH || Math.abs(dx) >= halfW - 1) {
        canvas.setPixel(cx + dx, cy + dy, GOLD_DARK);
      } else {
        // Iris golden gradient
        canvas.setPixel(cx + dx, cy + dy, GOLD_BRIGHT);
      }
    }
  }

  // Inner bright golden iris
  if (halfH >= 2) {
    for (let dx = -halfW + 3; dx <= halfW - 3; dx++) {
      const factor = 1 - (dx * dx) / ((halfW - 3) * (halfW - 3));
      const currH = Math.max(1, Math.round((halfH - 1) * factor));
      for (let dy = -currH; dy <= currH; dy++) {
        canvas.setPixel(cx + dx, cy + dy, GOLD_LIGHT);
      }
    }
  }

  // Slit pupil
  if (openFactor > 0.3) {
    canvas.drawRect(cx - Math.floor(pupilW / 2), cy - Math.floor(pupilH / 2), pupilW, pupilH, PUPIL_BLACK);
    // Gleam dot
    canvas.setPixel(cx - 1, cy - 1, WHITE);
  }

  // Eyebrow feather crest arching above
  const crestY = cy - halfH - 2;
  canvas.drawLine(cx - 12, crestY + 2, cx - 2, crestY - 1, GOLD_MID);
  canvas.drawLine(cx - 2, crestY - 1, cx + 8, crestY - 2, GOLD_BRIGHT);
  canvas.drawLine(cx + 8, crestY - 2, cx + 13, crestY, GOLD_MID);
  // Crest highlight
  canvas.drawLine(cx - 1, crestY - 2, cx + 7, crestY - 3, GOLD_LIGHT);
  canvas.setPixel(cx + 9, crestY - 3, FEATHER_TEAL);
}

// Draw target reticle crosshairs
function drawReticle(cx, cy, radius, color) {
  canvas.drawCircleOutline(cx, cy, radius, color);
  // Crosshair ticks
  canvas.drawLine(cx, cy - radius - 3, cx, cy - radius + 2, color);
  canvas.drawLine(cx, cy + radius - 2, cx, cy + radius + 3, color);
  canvas.drawLine(cx - radius - 3, cy, cx - radius + 2, cy, color);
  canvas.drawLine(cx + radius - 2, cy, cx + radius + 3, cy, color);
}

// Frame 0: Focus gathering, circular reticle forms, eagle eye closed/slight slit
function renderFrame0(ox) {
  const cx = ox + 32;
  const cy = 32;

  // Gathering golden rings
  drawReticle(cx, cy, 18, [217, 119, 6, 120]);
  drawReticle(cx, cy, 14, [245, 158, 11, 180]);

  // Closed eye line / slight slit
  drawEagleEye(cx, cy, 0.2, 1, 2);

  // Soft gathering aura sparks
  canvas.setPixel(cx - 16, cy - 8, GOLD_LIGHT);
  canvas.setPixel(cx + 17, cy + 9, GOLD_LIGHT);
  canvas.setPixel(cx + 9, cy - 15, GOLD_PALE);
  canvas.setPixel(cx - 12, cy + 14, GOLD_PALE);
}

// Frame 1: Eagle eye opens! Radiant golden iris, feathered crest
function renderFrame1(ox) {
  const cx = ox + 32;
  const cy = 32;

  // Outer reticle tightening
  drawReticle(cx, cy, 16, GOLD_BRIGHT);

  // Eagle eye opening (50%)
  drawEagleEye(cx, cy, 0.6, 2, 4);

  // Crosshair center marks
  canvas.setPixel(cx, cy - 9, TARGET_ORANGE);
  canvas.setPixel(cx, cy + 9, TARGET_ORANGE);
  canvas.setPixel(cx - 9, cy, TARGET_ORANGE);
  canvas.setPixel(cx + 9, cy, TARGET_ORANGE);

  // Energy glints
  canvas.drawSparkle(cx - 11, cy - 7, 1, WHITE, GOLD_LIGHT);
  canvas.drawSparkle(cx + 12, cy - 6, 1, WHITE, GOLD_LIGHT);
}

// Frame 2: Full eagle gaze! Piercing white-gold pupil flare, radiating aura
function renderFrame2(ox) {
  const cx = ox + 32;
  const cy = 32;

  // Concentric precision rings
  canvas.drawCircleOutline(cx, cy, 20, [245, 158, 11, 100]);
  drawReticle(cx, cy, 15, GOLD_LIGHT);

  // Full eagle eye wide open
  drawEagleEye(cx, cy, 1.0, 3, 7);

  // Piercing pupil flare (horizontal shine streak through center)
  canvas.drawLine(cx - 7, cy, cx + 7, cy, [255, 255, 255, 200]);
  canvas.drawLine(cx - 3, cy, cx + 3, cy, WHITE);
  canvas.setPixel(cx, cy - 1, WHITE);
  canvas.setPixel(cx, cy + 1, WHITE);

  // Radiant corner sparkles
  canvas.drawSparkle(cx - 14, cy - 10, 2, WHITE, GOLD_PALE);
  canvas.drawSparkle(cx + 14, cy - 10, 2, WHITE, GOLD_PALE);
}

// Frame 3: Peak Lock-On! Red/gold diamond brackets, laser crosshairs, massive lens flare
function renderFrame3(ox) {
  const cx = ox + 32;
  const cy = 32;

  // Precision target brackets (corners at radius 14)
  const r = 13;
  // Top-left bracket
  canvas.drawLine(cx - r, cy - r, cx - r + 5, cy - r, TARGET_RED);
  canvas.drawLine(cx - r, cy - r, cx - r, cy - r + 5, TARGET_RED);
  // Top-right bracket
  canvas.drawLine(cx + r, cy - r, cx + r - 5, cy - r, TARGET_RED);
  canvas.drawLine(cx + r, cy - r, cx + r, cy - r + 5, TARGET_RED);
  // Bottom-left bracket
  canvas.drawLine(cx - r, cy + r, cx - r + 5, cy + r, TARGET_RED);
  canvas.drawLine(cx - r, cy + r, cx - r, cy + r - 5, TARGET_RED);
  // Bottom-right bracket
  canvas.drawLine(cx + r, cy + r, cx + r - 5, cy + r, TARGET_RED);
  canvas.drawLine(cx + r, cy + r, cx + r, cy + r - 5, TARGET_RED);

  // Inner reticle circle
  canvas.drawCircleOutline(cx, cy, 8, TARGET_ORANGE);

  // Eye in center
  drawEagleEye(cx, cy, 1.0, 2, 7);

  // Brilliant crosshair laser rays
  canvas.drawLine(cx - 18, cy, cx + 18, cy, [254, 240, 138, 220]);
  canvas.drawLine(cx - 10, cy, cx + 10, cy, WHITE);
  canvas.drawLine(cx, cy - 12, cx, cy + 12, [254, 240, 138, 200]);
  canvas.drawLine(cx, cy - 6, cx, cy + 6, WHITE);

  // Lock-on center dot
  canvas.setPixel(cx, cy, TARGET_RED);
}

// Frame 4: Infusing user, eagle eye spirit ascends into radiant crest
function renderFrame4(ox) {
  const cx = ox + 32;
  const cy = 30; // ascends slightly

  // Subtler target ring
  canvas.drawCircleOutline(cx, cy + 2, 12, [245, 158, 11, 140]);

  // Eagle eye slightly soft/translucent
  drawEagleEye(cx, cy, 0.8, 2, 5);

  // Feathered golden wings ascending
  canvas.drawLine(cx - 14, cy - 3, cx - 8, cy - 7, GOLD_LIGHT);
  canvas.drawLine(cx - 8, cy - 7, cx - 2, cy - 9, GOLD_PALE);
  canvas.drawLine(cx + 14, cy - 3, cx + 8, cy - 7, GOLD_LIGHT);
  canvas.drawLine(cx + 8, cy - 7, cx + 2, cy - 9, GOLD_PALE);

  // Drifting golden motes/sparkles down
  canvas.drawSparkle(cx - 9, cy + 12, 1, GOLD_PALE, GOLD_LIGHT);
  canvas.drawSparkle(cx + 10, cy + 14, 1, GOLD_PALE, GOLD_LIGHT);
  canvas.setPixel(cx, cy + 16, GOLD_BRIGHT);
}

// Frame 5: Persistent buff aura, sharp eagle glint, hovering golden perception crest
function renderFrame5(ox) {
  const cx = ox + 32;
  const cy = 29;

  // Feathered crest hovering
  canvas.drawLine(cx - 12, cy - 1, cx - 6, cy - 5, [245, 158, 11, 180]);
  canvas.drawLine(cx - 6, cy - 5, cx, cy - 7, [252, 211, 77, 220]);
  canvas.drawLine(cx + 12, cy - 1, cx + 6, cy - 5, [245, 158, 11, 180]);
  canvas.drawLine(cx + 6, cy - 5, cx, cy - 7, [252, 211, 77, 220]);

  // Sharp golden eye gem / focal glint in center
  canvas.drawSparkle(cx, cy, 3, WHITE, GOLD_PALE);
  canvas.setPixel(cx - 1, cy, GOLD_LIGHT);
  canvas.setPixel(cx + 1, cy, GOLD_LIGHT);

  // Subtle corner crosshairs
  canvas.setPixel(cx - 14, cy - 14, TARGET_ORANGE);
  canvas.setPixel(cx + 14, cy - 14, TARGET_ORANGE);
  canvas.setPixel(cx - 14, cy + 14, TARGET_ORANGE);
  canvas.setPixel(cx + 14, cy + 14, TARGET_ORANGE);

  // Soft perception particles
  canvas.setPixel(cx - 8, cy + 15, [254, 240, 138, 150]);
  canvas.setPixel(cx + 7, cy + 17, [254, 240, 138, 150]);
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

const assetPath = path.join(assetDir, 'eagle_eye.png');
const texturePath = path.join(textureDir, 'eagle_eye.png');

const pngBuffer = createPNG(WIDTH, HEIGHT, (x, y) => canvas.getPixel(x, y));
fs.writeFileSync(assetPath, pngBuffer);
fs.writeFileSync(texturePath, pngBuffer);

console.log(`Successfully generated Eagle Eye spritesheet:`);
console.log(`- Asset: ${assetPath} (${pngBuffer.length} bytes)`);
console.log(`- Texture: ${texturePath} (${pngBuffer.length} bytes)`);
