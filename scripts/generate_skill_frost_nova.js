import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

/**
 * Creates a valid PNG Buffer from width, height, and a pixel getter function.
 * Clean 16-bit pixel art with crisp alpha, zero blur.
 */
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

// Frost & Glacial Color Palette
const C_ICE_WHITE = [255, 255, 255, 255]; // #ffffff
const C_GLACIAL   = [224, 242, 254, 255]; // #e0f2fe
const C_FROST_SKY = [56,  189, 248, 255]; // #38bdf8
const C_ICE_BLUE  = [2,   132, 199, 255]; // #0284c7
const C_ABYSS_ICE = [12,  74,  110, 255]; // #0c4a6e
const C_DEEP_BLUE = [8,   47,  73,  255]; // #082f49

/**
 * Draws sharp hexagonal ice spikes bursting from center.
 */
function drawIceSpike(canvas, ox, cx, cy, angle, length, width, coreColor, edgeColor) {
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const perpX = -sinA;
  const perpY = cosA;

  const tipX = cx + cosA * length;
  const tipY = cy + sinA * length;

  const baseW = width / 2;
  const leftX = cx + perpX * baseW;
  const leftY = cy + perpY * baseW;
  const rightX = cx - perpX * baseW;
  const rightY = cy - perpY * baseW;

  // Outer edge
  canvas.drawLine(ox + leftX, leftY, ox + tipX, tipY, edgeColor);
  canvas.drawLine(ox + rightX, rightY, ox + tipX, tipY, edgeColor);

  // Core spine
  canvas.drawLine(ox + cx, cy, ox + tipX, tipY, coreColor);
  canvas.setPixel(ox + tipX, tipY, C_ICE_WHITE);
}

/**
 * Generates Frost Nova spritesheet (384x64 px, 6 frames of 64x64 px).
 * Perfectly centered at (32, 32) with 12-16px margin on all borders.
 */
function generateFrostNovaSpritesheet() {
  const width = 384;
  const height = 64;
  const canvas = new PixelCanvas(width, height);
  const cy = 32;

  // FRAME 0: Rime flash & freeze initiation (cx: 32, cy: 32)
  {
    const ox = 0;
    const cx = 32;

    // Cryo compression ring
    canvas.drawCircleRing(ox + cx, cy, 9, [56, 189, 248, 140]);
    canvas.drawCircleRing(ox + cx, cy, 6, [224, 242, 254, 220]);

    // Hexagonal ground frost cracks
    for (let i = 0; i < 6; i++) {
      const ang = (i * Math.PI) / 3;
      const ex = cx + Math.cos(ang) * 11;
      const ey = cy + Math.sin(ang) * 11;
      canvas.drawLine(ox + cx, cy, ox + Math.round(ex), Math.round(ey), C_FROST_SKY);
      canvas.setPixel(ox + Math.round(ex), Math.round(ey), C_GLACIAL);
    }

    canvas.drawCircleFilled(ox + cx, cy, 4, C_ICE_BLUE);
    canvas.drawCircleFilled(ox + cx, cy, 2.5, C_GLACIAL);
    canvas.drawSparkle(ox + cx, cy, 3, C_ICE_WHITE, C_GLACIAL);

    // Initial ice motes
    canvas.setPixel(ox + cx + 11, cy - 6, C_GLACIAL);
    canvas.setPixel(ox + cx - 11, cy + 6, C_GLACIAL);
    canvas.setPixel(ox + cx + 5, cy + 12, C_FROST_SKY);
    canvas.setPixel(ox + cx - 6, cy - 12, C_FROST_SKY);
  }

  // FRAME 1: Glacial spikes eruption (r ~ 14px)
  {
    const ox = 64;
    const cx = 32;

    // Expanding rime shockwave
    canvas.drawDashedRing(ox + cx, cy, 14, [224, 242, 254, 220], 6, 0.7);
    canvas.drawCircleRing(ox + cx, cy, 10, [56, 189, 248, 160]);

    // 8 Ice spikes erupting
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4 + 0.1;
      drawIceSpike(canvas, ox, cx, cy, ang, 13, 2.5, C_GLACIAL, C_FROST_SKY);
    }

    // Dense frozen ice core
    canvas.drawCircleFilled(ox + cx, cy, 5.5, C_ICE_BLUE);
    canvas.drawCircleFilled(ox + cx, cy, 3.5, C_FROST_SKY);
    canvas.drawCircleFilled(ox + cx, cy, 1.8, C_ICE_WHITE);
    canvas.drawSparkle(ox + cx, cy, 4, C_ICE_WHITE, C_GLACIAL);

    // Flying ice crystal motes
    canvas.setPixel(ox + cx + 14, cy - 5, C_ICE_WHITE);
    canvas.setPixel(ox + cx - 14, cy + 6, C_ICE_WHITE);
    canvas.setPixel(ox + cx + 7, cy + 14, C_GLACIAL);
    canvas.setPixel(ox + cx - 8, cy - 14, C_GLACIAL);
  }

  // FRAME 2: APEX FROST NOVA EXPLOSION (r ~ 18px)
  {
    const ox = 128;
    const cx = 32;

    // Full cryogenic shockwave rings
    canvas.drawDashedRing(ox + cx, cy, 18, [224, 242, 254, 240], 8, 0.65);
    canvas.drawDashedRing(ox + cx, cy, 14, [56, 189, 248, 180], 8, 0.6);
    canvas.drawCircleRing(ox + cx, cy, 8, [2, 132, 199, 130]);

    // 12 Majestic crystalline ice lances radiating outward
    for (let i = 0; i < 12; i++) {
      const ang = (i * Math.PI) / 6;
      const len = i % 2 === 0 ? 17 : 13;
      drawIceSpike(canvas, ox, cx, cy, ang, len, 3, C_ICE_WHITE, C_FROST_SKY);
    }

    // Brilliant glacial heart
    canvas.drawCircleFilled(ox + cx, cy, 6, C_FROST_SKY);
    canvas.drawCircleFilled(ox + cx, cy, 4, C_GLACIAL);
    canvas.drawCircleFilled(ox + cx, cy, 2, C_ICE_WHITE);
    canvas.drawSparkle(ox + cx, cy, 5, C_ICE_WHITE, C_GLACIAL);

    // Detached freezing shards (radius 18..19px)
    const shards = [
      { dx: 18, dy: -3 }, { dx: -18, dy: 3 },
      { dx: 3, dy: -18 }, { dx: -3, dy: 18 },
      { dx: 13, dy: 13 }, { dx: -13, dy: -13 },
      { dx: 13, dy: -13 }, { dx: -13, dy: 13 },
    ];
    for (const sh of shards) {
      canvas.setPixel(ox + cx + sh.dx, cy + sh.dy, C_ICE_WHITE);
    }
  }

  // FRAME 3: Crystal shatter & radial frost blast (r ~ 19px)
  {
    const ox = 192;
    const cx = 32;

    // Shattered shockwave breaking into fragments
    canvas.drawDashedRing(ox + cx, cy, 19, [56, 189, 248, 160], 10, 0.4);
    canvas.drawDashedRing(ox + cx, cy, 15, [224, 242, 254, 180], 8, 0.5);

    // Shattered ice shards flying outwards
    for (let i = 0; i < 12; i++) {
      const ang = (i * Math.PI) / 6 + 0.15;
      const r1 = 11;
      const r2 = 17;
      const x1 = cx + Math.cos(ang) * r1;
      const y1 = cy + Math.sin(ang) * r1;
      const x2 = cx + Math.cos(ang) * r2;
      const y2 = cy + Math.sin(ang) * r2;
      canvas.drawLine(ox + Math.round(x1), Math.round(y1), ox + Math.round(x2), Math.round(y2), C_GLACIAL);
      canvas.setPixel(ox + Math.round(x2), Math.round(y2), C_ICE_WHITE);
    }

    // Residual misty frost cloud in center
    canvas.drawCircleFilled(ox + cx, cy, 7, [56, 189, 248, 120]);
    canvas.drawCircleFilled(ox + cx, cy, 4, [224, 242, 254, 180]);
    canvas.drawCircleFilled(ox + cx, cy, 2, C_ICE_WHITE);
    canvas.drawSparkle(ox + cx, cy, 3, C_ICE_WHITE, C_GLACIAL);
  }

  // FRAME 4: Diamond dust & freezing rime mist (r ~ 16px)
  {
    const ox = 256;
    const cx = 32;

    // Fading rime ring
    canvas.drawCircleRing(ox + cx, cy, 14, [56, 189, 248, 90]);

    // Frozen mist puffs
    const mistPuffs = [
      { x: cx - 6, y: cy - 7, r: 4.5 },
      { x: cx + 7, y: cy - 6, r: 5.0 },
      { x: cx + 6, y: cy + 7, r: 4.5 },
      { x: cx - 7, y: cy + 6, r: 5.0 },
      { x: cx,     y: cy,     r: 4.0 },
    ];
    for (const m of mistPuffs) {
      canvas.drawCircleFilled(ox + m.x, m.y, m.r, [224, 242, 254, 90]);
      canvas.drawCircleFilled(ox + m.x, m.y, m.r * 0.6, [56, 189, 248, 120]);
    }

    // Floating diamond dust particles
    const motes = [
      { x: cx + 14, y: cy - 8, col: C_GLACIAL },
      { x: cx - 14, y: cy + 7, col: C_GLACIAL },
      { x: cx + 8,  y: cy + 14, col: C_FROST_SKY },
      { x: cx - 9,  y: cy - 13, col: C_FROST_SKY },
      { x: cx + 11, y: cy + 3,  col: C_ICE_WHITE },
      { x: cx - 12, y: cy - 2,  col: C_ICE_WHITE },
      { x: cx + 2,  y: cy - 14, col: C_GLACIAL },
      { x: cx - 3,  y: cy + 14, col: C_GLACIAL },
    ];
    for (const mt of motes) {
      canvas.setPixel(ox + mt.x, mt.y, mt.col);
    }
  }

  // FRAME 5: Lingering ground frost & sublimating snow (r ~ 14px)
  {
    const ox = 320;
    const cx = 32;

    // Lingering frost on the floor
    canvas.drawCircleFilled(ox + cx, cy, 5, [56, 189, 248, 60]);
    canvas.drawCircleFilled(ox + cx, cy, 2.5, [224, 242, 254, 110]);

    // Faint ground frost ring
    canvas.drawCircleRing(ox + cx, cy, 12, [56, 189, 248, 50]);

    // Sublimating ice crystals (fading out)
    const dyingFlakes = [
      { x: cx + 10, y: cy - 7, col: [224, 242, 254, 160] },
      { x: cx - 11, y: cy + 8, col: [224, 242, 254, 160] },
      { x: cx + 6,  y: cy + 11, col: [56, 189, 248, 140] },
      { x: cx - 7,  y: cy - 10, col: [56, 189, 248, 140] },
      { x: cx + 8,  y: cy + 2,  col: [255, 255, 255, 180] },
      { x: cx - 8,  y: cy - 1,  col: [255, 255, 255, 180] },
    ];
    for (const df of dyingFlakes) {
      canvas.setPixel(ox + df.x, df.y, df.col);
    }
  }

  return createPNG(width, height, (x, y) => canvas.getPixel(x, y));
}

const assetsDir = path.resolve('public/assets/skills/mage');
const texturesDir = path.resolve('public/textures/skills/mage');
fs.mkdirSync(assetsDir, { recursive: true });
fs.mkdirSync(texturesDir, { recursive: true });

const pngBuffer = generateFrostNovaSpritesheet();
const assetTarget = path.join(assetsDir, 'frost_nova.png');
const textureTarget = path.join(texturesDir, 'frost_nova.png');

fs.writeFileSync(assetTarget, pngBuffer);
fs.writeFileSync(textureTarget, pngBuffer);

console.log(`Successfully generated Frost Nova spritesheet:`);
console.log(`- Asset: ${assetTarget} (${pngBuffer.length} bytes)`);
console.log(`- Texture: ${textureTarget} (${pngBuffer.length} bytes)`);
