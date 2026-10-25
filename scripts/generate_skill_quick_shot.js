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

  drawThickLine(x0, y0, x1, y1, color, thickness = 2) {
    const half = Math.floor(thickness / 2);
    for (let ox = -half; ox <= half; ox++) {
      for (let oy = -half; oy <= half; oy++) {
        this.drawLine(x0 + ox, y0 + oy, x1 + ox, y1 + oy, color);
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
    if (size >= 2) {
      const diagColor = [rayColor[0], rayColor[1], rayColor[2], Math.round(rayColor[3] * 0.7)];
      this.setPixel(cx + 1, cy + 1, diagColor);
      this.setPixel(cx - 1, cy + 1, diagColor);
      this.setPixel(cx + 1, cy - 1, diagColor);
      this.setPixel(cx - 1, cy - 1, diagColor);
    }
  }

  drawCircleFilled(cx, cy, radius, color) {
    const rInt = Math.ceil(radius);
    for (let dy = -rInt; dy <= rInt; dy++) {
      for (let dx = -rInt; dx <= rInt; dx++) {
        const dSq = dx * dx + dy * dy;
        if (dSq <= radius * radius) {
          this.setPixel(cx + dx, cy + dy, color);
        }
      }
    }
  }

  drawCircleRing(cx, cy, radius, color, step = 0.05) {
    for (let a = 0; a < Math.PI * 2; a += step) {
      const px = Math.round(cx + Math.cos(a) * radius);
      const py = Math.round(cy + Math.sin(a) * radius);
      this.setPixel(px, py, color);
    }
  }

  drawDashedRing(cx, cy, radius, color, dashCount = 8, dutyCycle = 0.6) {
    const step = 0.03;
    for (let a = 0; a < Math.PI * 2; a += step) {
      const segment = (a / (Math.PI * 2)) * dashCount;
      const frac = segment - Math.floor(segment);
      if (frac <= dutyCycle) {
        const px = Math.round(cx + Math.cos(a) * radius);
        const py = Math.round(cy + Math.sin(a) * radius);
        this.setPixel(px, py, color);
      }
    }
  }
}

// Hunter Ballistic Palette
const C_STEEL_WHITE = [255, 255, 255, 255]; // #ffffff
const C_STEEL_LIGHT = [241, 245, 249, 255]; // #f1f5f9
const C_STEEL_GRAY  = [148, 163, 184, 255]; // #94a3b8
const C_STEEL_DARK  = [71,  85,  105, 255]; // #475569
const C_WOOD_LIGHT  = [217, 119, 6,   255]; // #d97706
const C_WOOD_DARK   = [120, 53,  15,  255]; // #78350f
const C_FLETCH_GRN  = [34,  197, 94,  255]; // #22c55e
const C_FLETCH_DK   = [21,  128, 61,  255]; // #15803d
const C_WIND_TRAIL  = [226, 232, 240, 160]; // #e2e8f0
const C_SPARK_GOLD  = [253, 224, 71,  255]; // #fde047

/**
 * Draws a sharp flight arrow pointed to +X.
 * tipX is arrowhead front. Length is shaft length.
 */
function drawFlightArrow(canvas, ox, tipX, cy, length = 18) {
  const tailX = tipX - length;

  // Arrow shaft
  canvas.drawLine(ox + tailX, cy, ox + tipX - 3, cy, C_WOOD_LIGHT);
  canvas.drawLine(ox + tailX, cy + 1, ox + tipX - 3, cy + 1, C_WOOD_DARK);

  // Fletching (V-shaped feathers at tail)
  canvas.drawLine(ox + tailX, cy - 2, ox + tailX + 3, cy, C_FLETCH_GRN);
  canvas.drawLine(ox + tailX, cy + 3, ox + tailX + 3, cy + 1, C_FLETCH_DK);
  canvas.drawLine(ox + tailX - 2, cy - 3, ox + tailX + 1, cy - 1, C_FLETCH_GRN);
  canvas.drawLine(ox + tailX - 2, cy + 4, ox + tailX + 1, cy + 2, C_FLETCH_DK);

  // Arrowhead (broadhead steel triangle)
  canvas.drawLine(ox + tipX - 4, cy - 2, ox + tipX, cy, C_STEEL_LIGHT);
  canvas.drawLine(ox + tipX - 4, cy + 2, ox + tipX, cy, C_STEEL_LIGHT);
  canvas.drawLine(ox + tipX - 4, cy - 2, ox + tipX - 4, cy + 2, C_STEEL_DARK);
  canvas.setPixel(ox + tipX - 2, cy, C_STEEL_WHITE);
  canvas.setPixel(ox + tipX, cy, C_STEEL_WHITE);
  canvas.setPixel(ox + tipX + 1, cy, C_STEEL_WHITE);
}

/**
 * Generates Quick Shot spritesheet (384x64 px, 6 frames of 64x64 px).
 * Clean 16-bit pixel art with 16-20px safe margins on all borders.
 */
function generateQuickShotSpritesheet() {
  const width = 384;
  const height = 64;
  const canvas = new PixelCanvas(width, height);
  const cy = 32;

  // FRAME 0: Bowstring release & kinetic muzzle flash (x: 0..63)
  {
    const ox = 0;
    const startX = 22;

    // Bowstring snap curve
    canvas.drawLine(ox + startX - 4, cy - 10, ox + startX, cy, C_STEEL_GRAY);
    canvas.drawLine(ox + startX - 4, cy + 10, ox + startX, cy, C_STEEL_GRAY);

    // Initial arrow emergence
    drawFlightArrow(canvas, ox, startX + 12, cy, 14);

    // Release flash sparkle
    canvas.drawSparkle(ox + startX + 2, cy, 3, C_STEEL_WHITE, C_WIND_TRAIL);
    canvas.setPixel(ox + startX + 14, cy, C_STEEL_WHITE);

    // Small release wind puffs
    canvas.setPixel(ox + startX - 6, cy - 5, C_WIND_TRAIL);
    canvas.setPixel(ox + startX - 6, cy + 5, C_WIND_TRAIL);
  }

  // FRAME 1: High speed flight & aerodynamic streak (x: 64..127)
  {
    const ox = 64;
    const tipX = 40;

    // Aerodynamic wind envelope
    canvas.drawLine(ox + tipX - 24, cy - 4, ox + tipX - 6, cy - 2, C_WIND_TRAIL);
    canvas.drawLine(ox + tipX - 24, cy + 4, ox + tipX - 6, cy + 2, C_WIND_TRAIL);

    // Arrow in flight
    drawFlightArrow(canvas, ox, tipX, cy, 18);

    // Speed particles
    canvas.setPixel(ox + tipX + 3, cy, C_STEEL_WHITE);
    canvas.setPixel(ox + tipX - 26, cy - 2, C_WIND_TRAIL);
    canvas.setPixel(ox + tipX - 26, cy + 2, C_WIND_TRAIL);
  }

  // FRAME 2: Peak penetration speed & cutting sparkle (x: 128..191)
  {
    const ox = 128;
    const tipX = 46;

    // Dual supersonic wind trails
    canvas.drawLine(ox + tipX - 28, cy - 5, ox + tipX - 8, cy - 2, [226, 232, 240, 200]);
    canvas.drawLine(ox + tipX - 28, cy + 5, ox + tipX - 8, cy + 2, [226, 232, 240, 200]);

    // Arrow at peak speed
    drawFlightArrow(canvas, ox, tipX, cy, 19);

    // Piercing nose sparkle
    canvas.drawSparkle(ox + tipX, cy, 2, C_STEEL_WHITE, C_STEEL_LIGHT);
    canvas.setPixel(ox + tipX + 2, cy, C_STEEL_WHITE);
    canvas.setPixel(ox + tipX + 3, cy, C_WIND_TRAIL);
  }

  // FRAME 3: Target impact & splinter eruption (x: 192..255)
  {
    const ox = 192;
    const impactX = 42;

    // Incoming arrow embedding into target
    drawFlightArrow(canvas, ox, impactX, cy, 16);

    // Impact flash star
    canvas.drawSparkle(ox + impactX, cy, 5, C_STEEL_WHITE, C_SPARK_GOLD);

    // Flying wood chips & kinetic sparks
    const splinters = [
      { dx: 4,  dy: -6, col: C_WOOD_LIGHT },
      { dx: 5,  dy: 5,  col: C_WOOD_LIGHT },
      { dx: 7,  dy: -2, col: C_STEEL_WHITE },
      { dx: 6,  dy: 3,  col: C_SPARK_GOLD },
      { dx: -4, dy: -8, col: C_WOOD_DARK },
      { dx: -5, dy: 7,  col: C_WOOD_DARK },
    ];
    for (const sp of splinters) {
      canvas.setPixel(ox + impactX + sp.dx, cy + sp.dy, sp.col);
      canvas.setPixel(ox + impactX + sp.dx + 1, cy + sp.dy, sp.col);
    }
  }

  // FRAME 4: Concussive shockwave & splinter scatter (x: 256..319)
  {
    const ox = 256;
    const impactX = 42;

    // Embedded arrow vibrating
    drawFlightArrow(canvas, ox, impactX, cy, 15);

    // Expanding shock ring (radius 11)
    canvas.drawDashedRing(ox + impactX, cy, 11, [226, 232, 240, 180], 6, 0.6);

    // Dispersed splinters
    const splinters = [
      { dx: 8,  dy: -9, col: C_WOOD_LIGHT },
      { dx: 9,  dy: 8,  col: C_WOOD_LIGHT },
      { dx: 11, dy: -1, col: C_SPARK_GOLD },
      { dx: -7, dy: -11, col: C_WOOD_DARK },
      { dx: -8, dy: 10, col: C_WOOD_DARK },
    ];
    for (const sp of splinters) {
      canvas.setPixel(ox + impactX + sp.dx, cy + sp.dy, sp.col);
    }
  }

  // FRAME 5: Settling wood dust & calm (x: 320..383)
  {
    const ox = 320;
    const impactX = 42;

    // Faint embedded arrow outline
    canvas.drawLine(ox + impactX - 14, cy, ox + impactX, cy, [120, 53, 15, 140]);
    canvas.setPixel(ox + impactX, cy, [241, 245, 249, 160]);

    // Fading dust motes
    canvas.setPixel(ox + impactX + 6, cy - 5, [226, 232, 240, 120]);
    canvas.setPixel(ox + impactX + 6, cy + 5, [226, 232, 240, 120]);
    canvas.setPixel(ox + impactX - 5, cy - 6, [217, 119, 6, 120]);
    canvas.setPixel(ox + impactX - 5, cy + 6, [217, 119, 6, 120]);
  }

  return createPNG(width, height, (x, y) => canvas.getPixel(x, y));
}

const assetsDir = path.resolve('public/assets/skills/hunter');
const texturesDir = path.resolve('public/textures/skills/hunter');
fs.mkdirSync(assetsDir, { recursive: true });
fs.mkdirSync(texturesDir, { recursive: true });

const pngBuffer = generateQuickShotSpritesheet();
const assetTarget = path.join(assetsDir, 'quick_shot.png');
const textureTarget = path.join(texturesDir, 'quick_shot.png');

fs.writeFileSync(assetTarget, pngBuffer);
fs.writeFileSync(textureTarget, pngBuffer);

console.log(`Successfully generated Quick Shot spritesheet:`);
console.log(`- Asset: ${assetTarget} (${pngBuffer.length} bytes)`);
console.log(`- Texture: ${textureTarget} (${pngBuffer.length} bytes)`);
