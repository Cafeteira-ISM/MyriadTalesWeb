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

// Shadow Clone palette
const SHADOW_PUDDLE = [15, 23, 42, 170];
const CLONE_VOID = [9, 5, 20, 255];        // #090514
const CLONE_DARK = [24, 8, 40, 255];       // #180828
const CLONE_VIOLET = [59, 7, 100, 255];    // #3b0764
const CLONE_PURPLE = [126, 34, 206, 255];  // #7e22ce
const CLONE_LILAC = [192, 132, 252, 255];  // #c084fc
const EYE_MAGENTA = [245, 208, 254, 255];  // #f5d0fe
const WHITE = [255, 255, 255, 255];

// Helper to draw the shadow clone humanoid silhouette
// Height ~26 px, head at topY, ground at groundY
function drawCloneFigure(cx, groundY, opacity = 1.0, eyeGlow = true) {
  const cVoid = [9, 5, 20, Math.round(255 * opacity)];
  const cDark = [24, 8, 40, Math.round(255 * opacity)];
  const cViolet = [59, 7, 100, Math.round(255 * opacity)];
  const cPurple = [126, 34, 206, Math.round(255 * opacity)];

  // Ground shadow pool
  canvas.drawEllipseFilled(cx, groundY + 2, 12, 3, [15, 23, 42, Math.round(180 * opacity)]);

  // Cloaked body / legs (y: 28 to 44)
  canvas.drawRect(cx - 5, groundY - 14, 10, 14, cDark);
  canvas.drawRect(cx - 4, groundY - 13, 8, 12, cVoid);

  // Flowing ragged cloak edges
  canvas.drawLine(cx - 6, groundY - 10, cx - 7, groundY - 2, cViolet);
  canvas.drawLine(cx + 6, groundY - 10, cx + 7, groundY - 2, cViolet);
  canvas.drawLine(cx - 8, groundY - 4, cx - 6, groundY, cPurple);
  canvas.drawLine(cx + 8, groundY - 4, cx + 6, groundY, cPurple);

  // Torso & Shoulders (y: 20 to 28)
  canvas.drawRect(cx - 6, groundY - 22, 12, 8, cDark);
  canvas.drawRect(cx - 5, groundY - 21, 10, 6, cVoid);

  // Hooded head (y: 14 to 20)
  canvas.drawRect(cx - 4, groundY - 28, 8, 6, cDark);
  canvas.drawRect(cx - 3, groundY - 27, 6, 5, cVoid);
  // Cowl peak
  canvas.setPixel(cx, groundY - 29, cViolet);

  // Glowing eyes under the cowl
  if (eyeGlow) {
    canvas.setPixel(cx - 2, groundY - 25, EYE_MAGENTA);
    canvas.setPixel(cx + 2, groundY - 25, EYE_MAGENTA);
    canvas.setPixel(cx - 1, groundY - 25, CLONE_LILAC);
    canvas.setPixel(cx + 1, groundY - 25, CLONE_LILAC);
  }

  // Dual shadow daggers held in hands (left and right)
  // Left dagger pointing down/forward
  canvas.drawLine(cx - 7, groundY - 18, cx - 11, groundY - 12, cViolet);
  canvas.drawLine(cx - 11, groundY - 12, cx - 13, groundY - 8, CLONE_PURPLE);
  canvas.setPixel(cx - 13, groundY - 8, CLONE_LILAC);

  // Right dagger pointing up/forward
  canvas.drawLine(cx + 7, groundY - 18, cx + 11, groundY - 14, cViolet);
  canvas.drawLine(cx + 11, groundY - 14, cx + 14, groundY - 10, CLONE_PURPLE);
  canvas.setPixel(cx + 14, groundY - 10, CLONE_LILAC);
}

// Frame 0: Rift Manifestation (Shadow pool & rising void vapor)
function renderFrame0(ox) {
  const cx = ox + 32;
  const groundY = 44;

  // Expanding shadow puddle
  canvas.drawEllipseFilled(cx, groundY + 1, 14, 4, [15, 23, 42, 220]);
  canvas.drawEllipseFilled(cx, groundY, 10, 3, CLONE_DARK);
  canvas.drawEllipseFilled(cx, groundY - 1, 6, CLONE_VOID);

  // Rising shadow tendrils from ground
  canvas.drawLine(cx - 6, groundY, cx - 4, groundY - 8, CLONE_VIOLET);
  canvas.drawLine(cx + 6, groundY, cx + 4, groundY - 8, CLONE_VIOLET);
  canvas.drawLine(cx - 2, groundY, cx - 1, groundY - 12, CLONE_PURPLE);
  canvas.drawLine(cx + 2, groundY, cx + 1, groundY - 12, CLONE_PURPLE);

  // Core rift sparks
  canvas.setPixel(cx, groundY - 2, CLONE_LILAC);
  canvas.setPixel(cx - 3, groundY - 6, EYE_MAGENTA);
  canvas.setPixel(cx + 3, groundY - 6, EYE_MAGENTA);
}

// Frame 1: Ascending Shadow Form (Torso and head solidifying upward)
function renderFrame1(ox) {
  const cx = ox + 32;
  const groundY = 44;

  // Partial shadowy figure rising (semi-translucent 60%)
  drawCloneFigure(cx, groundY, 0.65, false);

  // Swirling ascension wisps
  canvas.drawLine(cx - 8, groundY - 6, cx - 6, groundY - 18, CLONE_VIOLET);
  canvas.drawLine(cx + 8, groundY - 6, cx + 6, groundY - 18, CLONE_VIOLET);
  canvas.drawCircleFilled(cx, groundY - 14, 5, [24, 8, 40, 200]);

  // Eye sparks beginning to ignite
  canvas.setPixel(cx - 2, groundY - 25, [192, 132, 252, 180]);
  canvas.setPixel(cx + 2, groundY - 25, [192, 132, 252, 180]);
}

// Frame 2: Awakening & Glowing Eyes (Fully solidified, eyes ignite)
function renderFrame2(ox) {
  const cx = ox + 32;
  const groundY = 44;

  // Full solid figure
  drawCloneFigure(cx, groundY, 0.95, true);

  // Eye gleam sparks
  canvas.drawSparkle(cx - 2, groundY - 25, 2, WHITE, EYE_MAGENTA);
  canvas.drawSparkle(cx + 2, groundY - 25, 2, WHITE, EYE_MAGENTA);

  // Dagger tips glint
  canvas.setPixel(cx - 14, groundY - 8, EYE_MAGENTA);
  canvas.setPixel(cx + 15, groundY - 10, EYE_MAGENTA);
}

// Frame 3: Apogeu de Prontidão (Dual slash ready, energy flare)
function renderFrame3(ox) {
  const cx = ox + 32;
  const groundY = 44;

  // Solid figure
  drawCloneFigure(cx, groundY, 1.0, true);

  // Chaos energy aura flares around shoulders and blades
  canvas.drawCircleOutline(cx, groundY - 18, 14, [126, 34, 206, 120]);
  canvas.drawCircleOutline(cx, groundY - 18, 18, [59, 7, 100, 100]);

  // Radiant dagger slash auras
  canvas.drawLine(cx - 12, groundY - 14, cx - 16, groundY - 4, CLONE_LILAC);
  canvas.drawLine(cx + 12, groundY - 16, cx + 17, groundY - 6, CLONE_LILAC);

  // Sparks
  canvas.setPixel(cx - 16, groundY - 22, CLONE_PURPLE);
  canvas.setPixel(cx + 16, groundY - 22, CLONE_PURPLE);
}

// Frame 4: Combat Idle / Vigilant Shadow (Stabilized autonomous clone)
function renderFrame4(ox) {
  const cx = ox + 32;
  const groundY = 44;

  // Solid figure in combat stance
  drawCloneFigure(cx, groundY, 1.0, true);

  // Steady shadow mist at feet
  canvas.drawEllipseFilled(cx, groundY + 1, 14, 3, [24, 8, 40, 200]);
  canvas.setPixel(cx - 10, groundY - 2, CLONE_VIOLET);
  canvas.setPixel(cx + 10, groundY - 2, CLONE_VIOLET);

  // Subtle eye glow
  canvas.setPixel(cx - 2, groundY - 25, WHITE);
  canvas.setPixel(cx + 2, groundY - 25, WHITE);
}

// Frame 5: Idle Loop Reset (Continuous vigilant presence)
function renderFrame5(ox) {
  const cx = ox + 32;
  const groundY = 44;

  // Solid figure in combat stance
  drawCloneFigure(cx, groundY, 1.0, true);

  // Subtle floating shadow motes
  canvas.setPixel(cx - 12, groundY - 14, [126, 34, 206, 160]);
  canvas.setPixel(cx + 12, groundY - 14, [126, 34, 206, 160]);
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

const assetPath = path.join(assetDir, 'shadow_clone.png');
const texturePath = path.join(textureDir, 'shadow_clone.png');

const pngBuffer = createPNG(WIDTH, HEIGHT, (x, y) => canvas.getPixel(x, y));
fs.writeFileSync(assetPath, pngBuffer);
fs.writeFileSync(texturePath, pngBuffer);

console.log(`Successfully generated Shadow Clone spritesheet:`);
console.log(`- Asset: ${assetPath} (${pngBuffer.length} bytes)`);
console.log(`- Texture: ${texturePath} (${pngBuffer.length} bytes)`);
