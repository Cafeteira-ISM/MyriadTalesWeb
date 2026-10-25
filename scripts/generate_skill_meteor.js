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

// Celestial Meteor Palette
const C_WHITE_CORE = [255, 255, 255, 255]; // #ffffff
const C_SOLAR_YEL  = [253, 224, 71,  255]; // #fde047
const C_SCORCH_ORG = [234, 88,  12,  255]; // #ea580c
const C_MAGMA_RED  = [220, 38,  38,  255]; // #dc2626
const C_DEEP_MAROON= [127, 29,  29,  255]; // #7f1d1d
const C_BASALT_DRK = [28,  25,  23,  230]; // #1c1917
const C_SMOKE_MID  = [68,  64,  60,  180]; // #44403c

/**
 * Generates Meteor spritesheet (384x64 px, 6 frames of 64x64 px).
 * Celestial impact centered at (34, 36) with 12-16px margin on all borders.
 */
function generateMeteorSpritesheet() {
  const width = 384;
  const height = 64;
  const canvas = new PixelCanvas(width, height);
  const cx = 33;
  const groundY = 38;

  // FRAME 0: Targeting ground glyph & approaching shadow (x: 0..63)
  {
    const ox = 0;

    // Approaching meteor shadow
    canvas.drawEllipseFilled(ox + cx, groundY, 7, 3, [28, 25, 23, 160]);

    // Premonition heat circle
    canvas.drawDashedRing(ox + cx, groundY, 13, [234, 88, 12, 180], 6, 0.6);
    canvas.drawCircleRing(ox + cx, groundY, 8, [253, 224, 71, 200]);

    // Ground cracks
    canvas.drawLine(ox + cx - 6, groundY - 2, ox + cx + 6, groundY + 2, C_SCORCH_ORG);
    canvas.drawLine(ox + cx - 5, groundY + 3, ox + cx + 5, groundY - 3, C_SCORCH_ORG);
    canvas.drawSparkle(ox + cx, groundY, 2, C_WHITE_CORE, C_SOLAR_YEL);
  }

  // FRAME 1: Atmospheric reentry streak (diagonal descent from top-left)
  {
    const ox = 64;
    const metX = 30;
    const metY = 28;

    // Ground shadow darkening and growing
    canvas.drawEllipseFilled(ox + cx + 1, groundY + 2, 9, 3.5, [28, 25, 23, 220]);

    // Supersonic reentry tail streaming back to top-left (to x: 14, y: 13)
    canvas.drawThickLine(ox + metX, metY, ox + 15, 14, C_SCORCH_ORG, 3);
    canvas.drawLine(ox + metX, metY, ox + 17, 16, C_SOLAR_YEL);
    canvas.drawLine(ox + metX, metY, ox + 20, 19, C_WHITE_CORE);

    // Blazing meteorite head
    canvas.drawCircleFilled(ox + metX, metY, 4.5, C_DEEP_MAROON);
    canvas.drawCircleFilled(ox + metX, metY, 3.0, C_SCORCH_ORG);
    canvas.drawCircleFilled(ox + metX, metY, 1.8, C_WHITE_CORE);
    canvas.drawSparkle(ox + metX, metY, 3, C_WHITE_CORE, C_SOLAR_YEL);

    // Ejected reentry sparks
    canvas.setPixel(ox + 21, 13, C_SOLAR_YEL);
    canvas.setPixel(ox + 13, 19, C_SCORCH_ORG);
    canvas.setPixel(ox + 35, 33, C_WHITE_CORE);
  }

  // FRAME 2: GROUND ZERO COLLISION & THERMAL FLASH (x: 128..191)
  {
    const ox = 128;

    // Impact shockwave ring
    canvas.drawDashedRing(ox + cx, groundY, 15, [253, 224, 71, 230], 8, 0.7);

    // Deep collision crater
    canvas.drawEllipseFilled(ox + cx, groundY, 8, 4, C_DEEP_MAROON);

    // Blinding 8-point impact star
    canvas.drawSparkle(ox + cx, groundY, 7, C_WHITE_CORE, C_SOLAR_YEL);
    canvas.drawCircleFilled(ox + cx, groundY, 5, C_SCORCH_ORG);
    canvas.drawCircleFilled(ox + cx, groundY, 2.5, C_WHITE_CORE);

    // Initial magma ejecta shooting upwards
    canvas.drawLine(ox + cx - 2, groundY, ox + cx - 7, groundY - 12, C_SCORCH_ORG);
    canvas.drawLine(ox + cx + 2, groundY, ox + cx + 8, groundY - 11, C_SCORCH_ORG);
    canvas.setPixel(ox + cx - 7, groundY - 12, C_WHITE_CORE);
    canvas.setPixel(ox + cx + 8, groundY - 11, C_WHITE_CORE);
  }

  // FRAME 3: APEX CATACLYSMIC DETONATION (x: 192..255)
  {
    const ox = 192;

    // Concentric seismic shockwaves (radius 18 and 12)
    canvas.drawDashedRing(ox + cx, groundY, 18, [253, 224, 71, 200], 8, 0.6);
    canvas.drawCircleRing(ox + cx, groundY, 12, [234, 88, 12, 170]);

    // Exploding lava crater
    canvas.drawCircleFilled(ox + cx, groundY - 2, 8, C_SCORCH_ORG);
    canvas.drawCircleFilled(ox + cx, groundY - 2, 5, C_SOLAR_YEL);
    canvas.drawCircleFilled(ox + cx, groundY - 2, 2.5, C_WHITE_CORE);
    canvas.drawSparkle(ox + cx, groundY - 2, 5, C_WHITE_CORE, C_SOLAR_YEL);

    // Ballistic molten basalt blocks in mid-air
    const blocks = [
      { x: cx - 11, y: groundY - 13, col: C_WHITE_CORE },
      { x: cx + 11, y: groundY - 14, col: C_WHITE_CORE },
      { x: cx - 14, y: groundY - 5,  col: C_SOLAR_YEL },
      { x: cx + 14, y: groundY - 6,  col: C_SOLAR_YEL },
      { x: cx - 6,  y: groundY - 18, col: C_SCORCH_ORG },
      { x: cx + 5,  y: groundY - 17, col: C_SCORCH_ORG },
    ];
    for (const b of blocks) {
      canvas.setPixel(ox + b.x, b.y, b.col);
      canvas.setPixel(ox + b.x, b.y + 1, C_DEEP_MAROON);
    }
  }

  // FRAME 4: Expanding mushroom fireball & soot clouds (x: 256..319)
  {
    const ox = 256;

    // Dark volcanic soot puffs (contained within safe radius)
    const sootClouds = [
      { x: cx - 9, y: groundY - 11, r: 5.5 },
      { x: cx + 9, y: groundY - 12, r: 6.0 },
      { x: cx,     y: groundY - 14, r: 5.5 },
    ];
    for (const sc of sootClouds) {
      canvas.drawCircleFilled(ox + sc.x, sc.y, sc.r, C_BASALT_DRK);
      canvas.drawCircleFilled(ox + sc.x, sc.y, sc.r * 0.6, C_SMOKE_MID);
    }

    // Residual fire core at the bottom
    canvas.drawCircleFilled(ox + cx, groundY - 2, 6, C_SCORCH_ORG);
    canvas.drawCircleFilled(ox + cx, groundY - 2, 3.5, C_SOLAR_YEL);
    canvas.drawSparkle(ox + cx, groundY - 2, 3, C_WHITE_CORE, C_SOLAR_YEL);

    // Falling cooled debris
    canvas.setPixel(ox + cx - 13, groundY - 3, C_SCORCH_ORG);
    canvas.setPixel(ox + cx + 13, groundY - 4, C_SCORCH_ORG);
    canvas.setPixel(ox + cx - 7,  groundY + 3, C_DEEP_MAROON);
    canvas.setPixel(ox + cx + 7,  groundY + 3, C_DEEP_MAROON);
  }

  // FRAME 5: Scorched crater & dissipating volcanic smoke (x: 320..383)
  {
    const ox = 320;

    // Scorched crater bowl on ground
    canvas.drawEllipseFilled(ox + cx, groundY, 11, 4, [28, 25, 23, 190]);
    canvas.drawEllipseFilled(ox + cx, groundY, 6, 2, [127, 29, 29, 160]);

    // Dissipating smoke
    canvas.drawCircleFilled(ox + cx - 5, groundY - 10, 4.5, [68, 64, 60, 110]);
    canvas.drawCircleFilled(ox + cx + 5, groundY - 11, 4.0, [68, 64, 60, 90]);

    // Dying embers
    canvas.setPixel(ox + cx - 5, groundY - 1, [234, 88, 12, 170]);
    canvas.setPixel(ox + cx + 5, groundY - 1, [234, 88, 12, 170]);
    canvas.setPixel(ox + cx,     groundY - 1, [253, 224, 71, 180]);
  }

  return createPNG(width, height, (x, y) => canvas.getPixel(x, y));
}

const assetsDir = path.resolve('public/assets/skills/mage');
const texturesDir = path.resolve('public/textures/skills/mage');
fs.mkdirSync(assetsDir, { recursive: true });
fs.mkdirSync(texturesDir, { recursive: true });

const pngBuffer = generateMeteorSpritesheet();
const assetTarget = path.join(assetsDir, 'meteor.png');
const textureTarget = path.join(texturesDir, 'meteor.png');

fs.writeFileSync(assetTarget, pngBuffer);
fs.writeFileSync(textureTarget, pngBuffer);

console.log(`Successfully generated Meteor spritesheet:`);
console.log(`- Asset: ${assetTarget} (${pngBuffer.length} bytes)`);
console.log(`- Texture: ${textureTarget} (${pngBuffer.length} bytes)`);
