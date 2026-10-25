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

// Blizzard Arctic Colors
const C_ICE_WHITE = [255, 255, 255, 255]; // #ffffff
const C_FROST_PALE= [240, 249, 255, 255]; // #f0f9ff
const C_BLIZZ_SKY = [125, 211, 252, 255]; // #7dd3fc
const C_GLACIAL   = [2,   132, 199, 255]; // #0284c7
const C_DARK_SNOW = [15,  23,  42,  255]; // #0f172a

/**
 * Draws a spiral arm of the blizzard vortex.
 */
function drawVortexArm(canvas, ox, cx, cy, startAngle, maxRadius, color, innerColor) {
  const steps = 24;
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const r = 3 + t * (maxRadius - 3);
    const ang = startAngle + t * Math.PI * 1.4;
    const px = Math.round(cx + Math.cos(ang) * r);
    const py = Math.round(cy + Math.sin(ang) * r);
    canvas.setPixel(ox + px, py, t > 0.4 ? color : innerColor);
    if (t > 0.5) {
      canvas.setPixel(ox + px + 1, py, color);
    }
  }
}

/**
 * Generates Blizzard spritesheet (384x64 px, 6 frames of 64x64 px).
 * Seamless 60-degree rotational loop per frame with 14px safe margin.
 */
function generateBlizzardSpritesheet() {
  const width = 384;
  const height = 64;
  const canvas = new PixelCanvas(width, height);
  const cy = 32;

  for (let f = 0; f < 6; f++) {
    const ox = f * 64;
    const cx = 32;
    const rot = (f * Math.PI) / 3; // 60 degrees rotation per frame

    // Outer cryogenic wind ring (radius 18)
    canvas.drawDashedRing(ox + cx, cy, 18, [125, 211, 252, 140], 6, 0.5);
    canvas.drawCircleRing(ox + cx, cy, 14, [2, 132, 199, 100]);

    // 3 Swirling spiral arms rotated by rot
    for (let a = 0; a < 3; a++) {
      const armAng = rot + (a * Math.PI * 2) / 3;
      drawVortexArm(canvas, ox, cx, cy, armAng, 17, C_BLIZZ_SKY, C_FROST_PALE);
    }

    // Falling / spiraling icicles & hail motes
    const motes = [
      { r: 12, ang: rot + 0.3, col: C_ICE_WHITE },
      { r: 15, ang: rot + 1.2, col: C_FROST_PALE },
      { r: 9,  ang: rot + 2.1, col: C_ICE_WHITE },
      { r: 16, ang: rot + 3.2, col: C_BLIZZ_SKY },
      { r: 11, ang: rot + 4.0, col: C_FROST_PALE },
      { r: 14, ang: rot + 5.1, col: C_ICE_WHITE },
    ];
    for (const m of motes) {
      const mx = Math.round(cx + Math.cos(m.ang) * m.r);
      const my = Math.round(cy + Math.sin(m.ang) * m.r);
      canvas.setPixel(ox + mx, my, m.col);
      canvas.setPixel(ox + mx, my + 1, C_BLIZZ_SKY);
    }

    // Eye of the blizzard (frozen calm center)
    canvas.drawCircleFilled(ox + cx, cy, 4, [2, 132, 199, 180]);
    canvas.drawCircleFilled(ox + cx, cy, 2, C_FROST_PALE);
    canvas.drawSparkle(ox + cx, cy, 3, C_ICE_WHITE, C_BLIZZ_SKY);
  }

  return createPNG(width, height, (x, y) => canvas.getPixel(x, y));
}

const assetsDir = path.resolve('public/assets/skills/mage');
const texturesDir = path.resolve('public/textures/skills/mage');
fs.mkdirSync(assetsDir, { recursive: true });
fs.mkdirSync(texturesDir, { recursive: true });

const pngBuffer = generateBlizzardSpritesheet();
const assetTarget = path.join(assetsDir, 'blizzard.png');
const textureTarget = path.join(texturesDir, 'blizzard.png');

fs.writeFileSync(assetTarget, pngBuffer);
fs.writeFileSync(textureTarget, pngBuffer);

console.log(`Successfully generated Blizzard spritesheet:`);
console.log(`- Asset: ${assetTarget} (${pngBuffer.length} bytes)`);
console.log(`- Texture: ${textureTarget} (${pngBuffer.length} bytes)`);
