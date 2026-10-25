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
}

// Split Arrow Colors
const C_STEEL_WHITE = [255, 255, 255, 255]; // #ffffff
const C_STEEL_LIGHT = [241, 245, 249, 255]; // #f1f5f9
const C_STEEL_DARK  = [71,  85,  105, 255]; // #475569
const C_WOOD_LIGHT  = [217, 119, 6,   255]; // #d97706
const C_WOOD_DARK   = [120, 53,  15,  255]; // #78350f
const C_JADE_GRN    = [52,  211, 153, 255]; // #34d399
const C_WIND_JADE   = [110, 231, 183, 160]; // #6ee7b7
const C_WIND_WHITE  = [226, 232, 240, 160]; // #e2e8f0

/**
 * Draws an angled arrow with tip at (tipX, tipY) pointing along angle.
 */
function drawAngledArrow(canvas, ox, tipX, tipY, angle, length = 16) {
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const tailX = tipX - cosA * length;
  const tailY = tipY - sinA * length;

  // Shaft
  canvas.drawLine(ox + tailX, tailY, ox + tipX - cosA * 2, tipY - sinA * 2, C_WOOD_LIGHT);

  // Broadhead steel tip
  const perpX = -sinA;
  const perpY = cosA;
  const wing1X = tipX - cosA * 3 + perpX * 2;
  const wing1Y = tipY - sinA * 3 + perpY * 2;
  const wing2X = tipX - cosA * 3 - perpX * 2;
  const wing2Y = tipY - sinA * 3 - perpY * 2;

  canvas.drawLine(ox + wing1X, wing1Y, ox + tipX, tipY, C_STEEL_LIGHT);
  canvas.drawLine(ox + wing2X, wing2Y, ox + tipX, tipY, C_STEEL_LIGHT);
  canvas.drawLine(ox + wing1X, wing1Y, ox + wing2X, wing2Y, C_STEEL_DARK);
  canvas.setPixel(ox + tipX, tipY, C_STEEL_WHITE);

  // Fletchings
  const fletch1X = tailX + perpX * 2.5;
  const fletch1Y = tailY + perpY * 2.5;
  const fletch2X = tailX - perpX * 2.5;
  const fletch2Y = tailY - perpY * 2.5;
  canvas.drawLine(ox + tailX, tailY, ox + fletch1X, fletch1Y, C_JADE_GRN);
  canvas.drawLine(ox + tailX, tailY, ox + fletch2X, fletch2Y, C_JADE_GRN);
}

/**
 * Generates Split Arrow spritesheet (384x64 px, 6 frames of 64x64 px).
 * Triple arrow spread fan with 14-16px margin on all borders.
 */
function generateSplitArrowSpritesheet() {
  const width = 384;
  const height = 64;
  const canvas = new PixelCanvas(width, height);
  const cy = 32;

  // FRAME 0: Triple nock & draw release (x: 0..63)
  {
    const ox = 0;
    const startX = 20;

    // Bowstring snap
    canvas.drawLine(ox + startX - 4, cy - 11, ox + startX, cy, [148, 163, 184, 200]);
    canvas.drawLine(ox + startX - 4, cy + 11, ox + startX, cy, [148, 163, 184, 200]);

    // 3 bundled arrows releasing together
    drawAngledArrow(canvas, ox, startX + 10, cy - 2, -0.1, 12);
    drawAngledArrow(canvas, ox, startX + 11, cy, 0, 13);
    drawAngledArrow(canvas, ox, startX + 10, cy + 2, 0.1, 12);

    canvas.drawSparkle(ox + startX + 2, cy, 3, C_STEEL_WHITE, C_WIND_JADE);
  }

  // FRAME 1: Fan spread initiation (x: 64..127)
  {
    const ox = 64;

    // Diverging trajectories (angles: -0.35 rad, 0 rad, +0.35 rad)
    drawAngledArrow(canvas, ox, 36, cy - 8, -0.32, 15);
    drawAngledArrow(canvas, ox, 38, cy, 0, 16);
    drawAngledArrow(canvas, ox, 36, cy + 8, 0.32, 15);

    // Initial wind ribbons
    canvas.drawLine(ox + 16, cy - 2, ox + 26, cy - 6, C_WIND_JADE);
    canvas.drawLine(ox + 16, cy, ox + 26, cy, C_WIND_WHITE);
    canvas.drawLine(ox + 16, cy + 2, ox + 26, cy + 6, C_WIND_JADE);
  }

  // FRAME 2: APEX TRIPLE PIERCING FAN (x: 128..191)
  // Perfectly bounded: upper y=19, lower y=45 (19px top/bottom padding!)
  {
    const ox = 128;

    // Center arrow
    drawAngledArrow(canvas, ox, 46, cy, 0, 17);
    canvas.drawSparkle(ox + 46, cy, 2, C_STEEL_WHITE, C_WIND_WHITE);

    // Upper arrow (-22 degrees)
    drawAngledArrow(canvas, ox, 43, cy - 13, -0.38, 16);
    canvas.drawSparkle(ox + 43, cy - 13, 2, C_STEEL_WHITE, C_WIND_JADE);

    // Lower arrow (+22 degrees)
    drawAngledArrow(canvas, ox, 43, cy + 13, 0.38, 16);
    canvas.drawSparkle(ox + 43, cy + 13, 2, C_STEEL_WHITE, C_WIND_JADE);

    // Trailing jade & white supersonic wind trails
    canvas.drawLine(ox + 18, cy - 3, ox + 32, cy - 9, C_WIND_JADE);
    canvas.drawLine(ox + 16, cy, ox + 33, cy, C_WIND_WHITE);
    canvas.drawLine(ox + 18, cy + 3, ox + 32, cy + 9, C_WIND_JADE);
  }

  // FRAME 3: Penetration & air cleavage (x: 192..255)
  {
    const ox = 192;

    // Arrows piercing forward
    drawAngledArrow(canvas, ox, 47, cy, 0, 15);
    drawAngledArrow(canvas, ox, 44, cy - 14, -0.38, 15);
    drawAngledArrow(canvas, ox, 44, cy + 14, 0.38, 15);

    // Cutting air flash stars on each tip
    canvas.drawSparkle(ox + 47, cy, 3, C_STEEL_WHITE, C_WIND_WHITE);
    canvas.drawSparkle(ox + 44, cy - 14, 2, C_STEEL_WHITE, C_WIND_JADE);
    canvas.drawSparkle(ox + 44, cy + 14, 2, C_STEEL_WHITE, C_WIND_JADE);

    // Vapor cones
    canvas.setPixel(ox + 49, cy, C_STEEL_WHITE);
    canvas.setPixel(ox + 46, cy - 15, C_STEEL_WHITE);
    canvas.setPixel(ox + 46, cy + 15, C_STEEL_WHITE);
  }

  // FRAME 4: Dissipation of wind wakes (x: 256..319)
  {
    const ox = 256;

    // Fading arrow streaks
    canvas.drawLine(ox + 34, cy, ox + 45, cy, [217, 119, 6, 160]);
    canvas.drawLine(ox + 32, cy - 11, ox + 42, cy - 15, [217, 119, 6, 140]);
    canvas.drawLine(ox + 32, cy + 11, ox + 42, cy + 15, [217, 119, 6, 140]);

    // Dissipating wind vortices
    canvas.setPixel(ox + 46, cy - 2, C_WIND_WHITE);
    canvas.setPixel(ox + 46, cy + 2, C_WIND_WHITE);
    canvas.setPixel(ox + 43, cy - 16, C_WIND_JADE);
    canvas.setPixel(ox + 43, cy + 16, C_WIND_JADE);
  }

  // FRAME 5: Calm breeze settling (x: 320..383)
  {
    const ox = 320;

    // Faint lingering motes
    canvas.setPixel(ox + 40, cy, [226, 232, 240, 130]);
    canvas.setPixel(ox + 38, cy - 11, [110, 231, 183, 110]);
    canvas.setPixel(ox + 38, cy + 11, [110, 231, 183, 110]);
  }

  return createPNG(width, height, (x, y) => canvas.getPixel(x, y));
}

const assetsDir = path.resolve('public/assets/skills/hunter');
const texturesDir = path.resolve('public/textures/skills/hunter');
fs.mkdirSync(assetsDir, { recursive: true });
fs.mkdirSync(texturesDir, { recursive: true });

const pngBuffer = generateSplitArrowSpritesheet();
const assetTarget = path.join(assetsDir, 'split_arrow.png');
const textureTarget = path.join(texturesDir, 'split_arrow.png');

fs.writeFileSync(assetTarget, pngBuffer);
fs.writeFileSync(textureTarget, pngBuffer);

console.log(`Successfully generated Split Arrow spritesheet:`);
console.log(`- Asset: ${assetTarget} (${pngBuffer.length} bytes)`);
console.log(`- Texture: ${textureTarget} (${pngBuffer.length} bytes)`);
