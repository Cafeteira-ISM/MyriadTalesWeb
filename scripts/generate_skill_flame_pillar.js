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

  drawCircleRing(cx, cy, radius, color, step = 0.05) {
    for (let a = 0; a < Math.PI * 2; a += step) {
      const px = Math.round(cx + Math.cos(a) * radius);
      const py = Math.round(cy + Math.sin(a) * radius);
      this.setPixel(px, py, color);
    }
  }
}

// Volcanic Flame Palette
const C_WHITE_CORE = [255, 255, 255, 255]; // #ffffff
const C_SOLAR_YEL  = [253, 224, 71,  255]; // #fde047
const C_MAGMA_ORG  = [249, 115, 22,  255]; // #f97316
const C_FLAME_RED  = [234, 88,  12,  255]; // #ea580c
const C_CRIMSON    = [220, 38,  38,  255]; // #dc2626
const C_BASALT     = [69,  26,  3,   255]; // #451a03
const C_SMOKE_DARK = [28,  25,  23,  200]; // #1c1917

/**
 * Generates Flame Pillar spritesheet (384x64 px, 6 frames of 64x64 px).
 * Ground base at y: 48, eruption reaches up to y: 12 with 12px safe margin.
 */
function generateFlamePillarSpritesheet() {
  const width = 384;
  const height = 64;
  const canvas = new PixelCanvas(width, height);
  const baseY = 48;

  // FRAME 0: Magma seal & ground heat cracks (cx: 32)
  {
    const ox = 0;
    const cx = 32;

    // Oval ground seal
    canvas.drawEllipseFilled(ox + cx, baseY, 12, 5, [234, 88, 12, 140]);
    canvas.drawEllipseFilled(ox + cx, baseY, 8, 3, [249, 115, 22, 210]);
    canvas.drawEllipseFilled(ox + cx, baseY, 4, 1.8, C_SOLAR_YEL);

    // Rising heat centels
    canvas.setPixel(ox + cx - 4, baseY - 5, C_SOLAR_YEL);
    canvas.setPixel(ox + cx + 5, baseY - 7, C_MAGMA_ORG);
    canvas.setPixel(ox + cx,     baseY - 9, C_WHITE_CORE);
    canvas.drawSparkle(ox + cx, baseY, 3, C_WHITE_CORE, C_SOLAR_YEL);
  }

  // FRAME 1: Geyser eruption upward (y: 48 -> 26)
  {
    const ox = 64;
    const cx = 32;

    // Base lava pool
    canvas.drawEllipseFilled(ox + cx, baseY, 13, 5, C_CRIMSON);
    canvas.drawEllipseFilled(ox + cx, baseY, 8, 3, C_MAGMA_ORG);

    // Vertical erupting flame geyser
    for (let y = 26; y <= baseY; y++) {
      const t = (y - 26) / (baseY - 26);
      const hw = Math.round(2 + t * 4);
      for (let dx = -hw; dx <= hw; dx++) {
        if (Math.abs(dx) <= 1) {
          canvas.setPixel(ox + cx + dx, y, C_WHITE_CORE);
        } else if (Math.abs(dx) <= hw - 1) {
          canvas.setPixel(ox + cx + dx, y, C_SOLAR_YEL);
        } else {
          canvas.setPixel(ox + cx + dx, y, C_MAGMA_ORG);
        }
      }
    }

    // Geyser crown
    canvas.drawSparkle(ox + cx, 25, 4, C_WHITE_CORE, C_SOLAR_YEL);
    canvas.setPixel(ox + cx - 6, 23, C_MAGMA_ORG);
    canvas.setPixel(ox + cx + 6, 23, C_MAGMA_ORG);
  }

  // FRAME 2: APEX VOLCANIC FLAME PILLAR (y: 48 -> 12)
  {
    const ox = 128;
    const cx = 32;

    // Scorching base ring
    canvas.drawEllipseFilled(ox + cx, baseY, 14, 5.5, C_BASALT);
    canvas.drawEllipseFilled(ox + cx, baseY, 11, 4, C_CRIMSON);
    canvas.drawEllipseFilled(ox + cx, baseY, 6, 2.5, C_WHITE_CORE);

    // Colossal vertical column of fire
    for (let y = 13; y <= baseY; y++) {
      const norm = (y - 13) / (baseY - 13);
      // Gentle hourglass / cylinder waist
      const w = 4.5 + Math.sin(norm * Math.PI) * 2.0;
      const wInt = Math.round(w);

      for (let dx = -wInt; dx <= wInt; dx++) {
        const dist = Math.abs(dx);
        if (dist <= 1.2 && y > 16) {
          canvas.setPixel(ox + cx + dx, y, C_WHITE_CORE);
        } else if (dist <= w * 0.5) {
          canvas.setPixel(ox + cx + dx, y, C_SOLAR_YEL);
        } else if (dist <= w * 0.8) {
          canvas.setPixel(ox + cx + dx, y, C_MAGMA_ORG);
        } else {
          canvas.setPixel(ox + cx + dx, y, C_FLAME_RED);
        }
      }
    }

    // Pillar crest head & crown flames (y: 12)
    canvas.drawSparkle(ox + cx, 13, 5, C_WHITE_CORE, C_SOLAR_YEL);
    canvas.setPixel(ox + cx - 7, 12, C_MAGMA_ORG);
    canvas.setPixel(ox + cx + 7, 12, C_MAGMA_ORG);
    canvas.setPixel(ox + cx - 9, 15, C_FLAME_RED);
    canvas.setPixel(ox + cx + 9, 15, C_FLAME_RED);
  }

  // FRAME 3: Crest explosion & mushrooming fire (y: 48 -> 14)
  {
    const ox = 192;
    const cx = 32;

    // Expanding crest flame cloud
    canvas.drawCircleFilled(ox + cx, 18, 8, C_MAGMA_ORG);
    canvas.drawCircleFilled(ox + cx, 18, 5, C_SOLAR_YEL);
    canvas.drawCircleFilled(ox + cx, 18, 2.5, C_WHITE_CORE);
    canvas.drawSparkle(ox + cx, 18, 4, C_WHITE_CORE, C_SOLAR_YEL);

    // Ground lava pool
    canvas.drawEllipseFilled(ox + cx, baseY, 13, 5, C_CRIMSON);
    canvas.drawEllipseFilled(ox + cx, baseY, 8, 3, C_MAGMA_ORG);

    // Descending flame column body
    for (let y = 24; y <= baseY; y++) {
      const w = 4;
      for (let dx = -w; dx <= w; dx++) {
        const col = Math.abs(dx) <= 1 ? C_SOLAR_YEL : (Math.abs(dx) <= 3 ? C_MAGMA_ORG : C_FLAME_RED);
        canvas.setPixel(ox + cx + dx, y, col);
      }
    }

    // Shower of volcanic embers
    const embers = [
      { x: cx - 12, y: 15, col: C_SOLAR_YEL },
      { x: cx + 12, y: 15, col: C_SOLAR_YEL },
      { x: cx - 14, y: 24, col: C_MAGMA_ORG },
      { x: cx + 14, y: 24, col: C_MAGMA_ORG },
      { x: cx - 10, y: 34, col: C_FLAME_RED },
      { x: cx + 10, y: 34, col: C_FLAME_RED },
    ];
    for (const eb of embers) {
      canvas.setPixel(ox + eb.x, eb.y, eb.col);
    }
  }

  // FRAME 4: Column collapse & smoke vortex (cx: 32)
  {
    const ox = 256;
    const cx = 32;

    // Dark smoke clouds billowing at the top
    const smokeClouds = [
      { x: cx - 7, y: 18, r: 5 },
      { x: cx + 7, y: 17, r: 5.5 },
      { x: cx,     y: 15, r: 5 },
    ];
    for (const sc of smokeClouds) {
      canvas.drawCircleFilled(ox + sc.x, sc.y, sc.r, C_SMOKE_DARK);
    }

    // Residual low fire core
    for (let y = 32; y <= baseY; y++) {
      const w = 3;
      for (let dx = -w; dx <= w; dx++) {
        canvas.setPixel(ox + cx + dx, y, Math.abs(dx) <= 1 ? C_SOLAR_YEL : C_MAGMA_ORG);
      }
    }

    // Base magma pool
    canvas.drawEllipseFilled(ox + cx, baseY, 11, 4, C_FLAME_RED);
    canvas.drawEllipseFilled(ox + cx, baseY, 6, 2, C_SOLAR_YEL);
  }

  // FRAME 5: Scorched basalt & dying smoke (cx: 32)
  {
    const ox = 320;
    const cx = 32;

    // Dissipating smoke puffs
    canvas.drawCircleFilled(ox + cx - 4, 18, 4, [28, 25, 23, 110]);
    canvas.drawCircleFilled(ox + cx + 5, 20, 4.5, [28, 25, 23, 90]);

    // Scorched floor mark
    canvas.drawEllipseFilled(ox + cx, baseY, 9, 3, [69, 26, 3, 140]);
    canvas.drawEllipseFilled(ox + cx, baseY, 4, 1.5, [234, 88, 12, 160]);

    // Fading sparklets
    canvas.setPixel(ox + cx - 6, baseY - 4, [249, 115, 22, 160]);
    canvas.setPixel(ox + cx + 6, baseY - 5, [249, 115, 22, 160]);
    canvas.setPixel(ox + cx,     baseY - 7, [253, 224, 71, 180]);
  }

  return createPNG(width, height, (x, y) => canvas.getPixel(x, y));
}

const assetsDir = path.resolve('public/assets/skills/mage');
const texturesDir = path.resolve('public/textures/skills/mage');
fs.mkdirSync(assetsDir, { recursive: true });
fs.mkdirSync(texturesDir, { recursive: true });

const pngBuffer = generateFlamePillarSpritesheet();
const assetTarget = path.join(assetsDir, 'flame_pillar.png');
const textureTarget = path.join(texturesDir, 'flame_pillar.png');

fs.writeFileSync(assetTarget, pngBuffer);
fs.writeFileSync(textureTarget, pngBuffer);

console.log(`Successfully generated Flame Pillar spritesheet:`);
console.log(`- Asset: ${assetTarget} (${pngBuffer.length} bytes)`);
console.log(`- Texture: ${textureTarget} (${pngBuffer.length} bytes)`);
