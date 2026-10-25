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

// Arcane Void / Chaos Palette
const C_STAR_WHITE  = [255, 255, 255, 255]; // #ffffff
const C_ASTRAL_PALE = [250, 232, 255, 255]; // #fae8ff
const C_MAGENTA     = [217, 70,  239, 255]; // #d946ef
const C_PURPLE_VIB  = [162, 28,  175, 255]; // #a21caf
const C_DEEP_PURPLE = [134, 25,  143, 255]; // #86198f
const C_VOID_DARK   = [59,  7,   100, 255]; // #3b0764

/**
 * Generates Blink spritesheet (384x64 px, 6 frames of 64x64 px).
 * Phase teleportation sequence with clean 12-16px margin on all borders.
 */
function generateBlinkSpritesheet() {
  const width = 384;
  const height = 64;
  const canvas = new PixelCanvas(width, height);
  const cy = 32;

  // FRAME 0: Dematerialization runes & inward void pull (cx: 32, cy: 32)
  {
    const ox = 0;
    const cx = 32;

    // Outer teleport ground glyph ring
    canvas.drawDashedRing(ox + cx, cy, 12, [217, 70, 239, 180], 6, 0.6);
    canvas.drawCircleRing(ox + cx, cy, 8, [162, 28, 175, 140]);

    // Inward spiraling void tendrils
    const tendrils = [
      { ang: 0, r: 10, col: C_MAGENTA },
      { ang: Math.PI * 0.5, r: 10, col: C_MAGENTA },
      { ang: Math.PI, r: 10, col: C_PURPLE_VIB },
      { ang: Math.PI * 1.5, r: 10, col: C_PURPLE_VIB },
    ];
    for (const t of tendrils) {
      const ex = cx + Math.cos(t.ang) * t.r;
      const ey = cy + Math.sin(t.ang) * t.r;
      canvas.drawLine(ox + cx, cy, ox + Math.round(ex), Math.round(ey), t.col);
    }

    canvas.drawCircleFilled(ox + cx, cy, 4, C_DEEP_PURPLE);
    canvas.drawCircleFilled(ox + cx, cy, 2, C_ASTRAL_PALE);
    canvas.drawSparkle(ox + cx, cy, 3, C_STAR_WHITE, C_ASTRAL_PALE);

    // Phase motes
    canvas.setPixel(ox + cx + 11, cy - 6, C_MAGENTA);
    canvas.setPixel(ox + cx - 11, cy + 6, C_MAGENTA);
    canvas.setPixel(ox + cx + 6, cy + 11, C_ASTRAL_PALE);
    canvas.setPixel(ox + cx - 6, cy - 11, C_ASTRAL_PALE);
  }

  // FRAME 1: Vacuum collapse & vertical translocating beam (cx: 32, cy: 32)
  {
    const ox = 64;
    const cx = 32;

    // Translocation vertical rift beam (contained: y = 17..47)
    canvas.drawLine(ox + cx, cy - 14, ox + cx, cy + 14, C_STAR_WHITE);
    canvas.drawLine(ox + cx - 1, cy - 11, ox + cx - 1, cy + 11, C_ASTRAL_PALE);
    canvas.drawLine(ox + cx + 1, cy - 11, ox + cx + 1, cy + 11, C_ASTRAL_PALE);
    canvas.drawLine(ox + cx - 2, cy - 7, ox + cx - 2, cy + 7, [217, 70, 239, 180]);
    canvas.drawLine(ox + cx + 2, cy - 7, ox + cx + 2, cy + 7, [217, 70, 239, 180]);

    // Imploding vacuum ring
    canvas.drawCircleRing(ox + cx, cy, 14, [162, 28, 175, 160]);
    canvas.drawCircleFilled(ox + cx, cy, 5, C_PURPLE_VIB);
    canvas.drawCircleFilled(ox + cx, cy, 2.5, C_STAR_WHITE);
    canvas.drawSparkle(ox + cx, cy, 5, C_STAR_WHITE, C_ASTRAL_PALE);

    // Ejected void sparks
    canvas.setPixel(ox + cx + 13, cy - 4, C_MAGENTA);
    canvas.setPixel(ox + cx - 13, cy + 4, C_MAGENTA);
    canvas.setPixel(ox + cx + 10, cy + 9, C_ASTRAL_PALE);
    canvas.setPixel(ox + cx - 10, cy - 9, C_ASTRAL_PALE);
  }

  // FRAME 2: Hyperspace astral streak (cx: 32, cy: 32)
  {
    const ox = 128;
    const cx = 32;

    // Horizontal & diagonal space-warp lines
    canvas.drawLine(ox + cx - 16, cy, ox + cx + 16, cy, C_ASTRAL_PALE);
    canvas.drawLine(ox + cx - 12, cy - 1, ox + cx + 12, cy - 1, C_STAR_WHITE);
    canvas.drawLine(ox + cx - 12, cy + 1, ox + cx + 12, cy + 1, C_STAR_WHITE);
    canvas.drawLine(ox + cx - 11, cy - 6, ox + cx + 11, cy + 6, [217, 70, 239, 170]);
    canvas.drawLine(ox + cx - 11, cy + 6, ox + cx + 11, cy - 6, [217, 70, 239, 170]);

    // Cosmic singularity core
    canvas.drawCircleFilled(ox + cx, cy, 4, C_PURPLE_VIB);
    canvas.drawCircleFilled(ox + cx, cy, 2, C_STAR_WHITE);
    canvas.drawSparkle(ox + cx, cy, 4, C_STAR_WHITE, C_MAGENTA);

    // Orbiting astral dust
    canvas.setPixel(ox + cx + 15, cy - 3, C_STAR_WHITE);
    canvas.setPixel(ox + cx - 15, cy + 3, C_STAR_WHITE);
    canvas.setPixel(ox + cx + 7, cy - 12, C_MAGENTA);
    canvas.setPixel(ox + cx - 7, cy + 12, C_MAGENTA);
  }

  // FRAME 3: APEX REMATERIALIZATION IMPACT (cx: 32, cy: 32)
  {
    const ox = 192;
    const cx = 32;

    // Brilliant 8-point flash star & phase shockwave (r ~ 16px)
    canvas.drawDashedRing(ox + cx, cy, 16, [250, 232, 255, 230], 8, 0.7);
    canvas.drawCircleRing(ox + cx, cy, 11, [217, 70, 239, 180]);

    // Star rays
    const rays = [
      { dx: 15, dy: 0 }, { dx: -15, dy: 0 },
      { dx: 0, dy: 15 }, { dx: 0, dy: -15 },
      { dx: 11, dy: 11 }, { dx: -11, dy: -11 },
      { dx: 11, dy: -11 }, { dx: -11, dy: 11 },
    ];
    for (const r of rays) {
      canvas.drawLine(ox + cx, cy, ox + cx + r.dx, cy + r.dy, C_MAGENTA);
      canvas.setPixel(ox + cx + r.dx, cy + r.dy, C_STAR_WHITE);
    }

    // Superheated arcane center
    canvas.drawCircleFilled(ox + cx, cy, 6, C_PURPLE_VIB);
    canvas.drawCircleFilled(ox + cx, cy, 4, C_MAGENTA);
    canvas.drawCircleFilled(ox + cx, cy, 2, C_STAR_WHITE);
    canvas.drawSparkle(ox + cx, cy, 6, C_STAR_WHITE, C_ASTRAL_PALE);
  }

  // FRAME 4: Expanding phase shockwave & rune dissipation (cx: 32, cy: 32)
  {
    const ox = 256;
    const cx = 32;

    // Expanding shock ring (r ~ 17px)
    canvas.drawDashedRing(ox + cx, cy, 17, [217, 70, 239, 140], 8, 0.5);
    canvas.drawCircleRing(ox + cx, cy, 12, [134, 25, 143, 110]);

    // Dissipating ether clouds
    const puffs = [
      { x: cx - 6, y: cy - 6, r: 4.5 },
      { x: cx + 6, y: cy - 6, r: 4.5 },
      { x: cx + 6, y: cy + 6, r: 4.5 },
      { x: cx - 6, y: cy + 6, r: 4.5 },
    ];
    for (const p of puffs) {
      canvas.drawCircleFilled(ox + p.x, p.y, p.r, [162, 28, 175, 100]);
    }

    canvas.drawCircleFilled(ox + cx, cy, 4, C_MAGENTA);
    canvas.drawCircleFilled(ox + cx, cy, 2, C_ASTRAL_PALE);
    canvas.drawSparkle(ox + cx, cy, 3, C_STAR_WHITE, C_ASTRAL_PALE);

    // Scattered teleport sparks
    const sparks = [
      { x: cx + 13, y: cy - 9 }, { x: cx - 13, y: cy + 9 },
      { x: cx + 9, cy: cy + 13 }, { x: cx - 9, cy: cy - 13 },
      { x: cx + 15, cy: cy + 1 }, { x: cx - 15, cy: cy - 1 },
    ];
    for (const sp of sparks) {
      canvas.setPixel(ox + sp.x, sp.y, C_ASTRAL_PALE);
    }
  }

  // FRAME 5: Settling cosmic stardust & total fade (cx: 32, cy: 32)
  {
    const ox = 320;
    const cx = 32;

    // Faint ground rune ring fading
    canvas.drawCircleRing(ox + cx, cy, 13, [162, 28, 175, 50]);
    canvas.drawCircleFilled(ox + cx, cy, 3, [217, 70, 239, 80]);
    canvas.drawCircleFilled(ox + cx, cy, 1.5, [250, 232, 255, 140]);

    // Lingering dying particles
    const dyingMotes = [
      { x: cx + 11, y: cy - 7, col: [217, 70, 239, 140] },
      { x: cx - 11, y: cy + 7, col: [217, 70, 239, 140] },
      { x: cx + 7,  y: cy + 11, col: [250, 232, 255, 160] },
      { x: cx - 7,  y: cy - 11, col: [250, 232, 255, 160] },
      { x: cx + 12, y: cy + 2,  col: [255, 255, 255, 170] },
      { x: cx - 12, y: cy - 2,  col: [255, 255, 255, 170] },
    ];
    for (const dm of dyingMotes) {
      canvas.setPixel(ox + dm.x, dm.y, dm.col);
    }
  }

  return createPNG(width, height, (x, y) => canvas.getPixel(x, y));
}

const assetsDir = path.resolve('public/assets/skills/mage');
const texturesDir = path.resolve('public/textures/skills/mage');
fs.mkdirSync(assetsDir, { recursive: true });
fs.mkdirSync(texturesDir, { recursive: true });

const pngBuffer = generateBlinkSpritesheet();
const assetTarget = path.join(assetsDir, 'blink.png');
const textureTarget = path.join(texturesDir, 'blink.png');

fs.writeFileSync(assetTarget, pngBuffer);
fs.writeFileSync(textureTarget, pngBuffer);

console.log(`Successfully generated Blink spritesheet:`);
console.log(`- Asset: ${assetTarget} (${pngBuffer.length} bytes)`);
console.log(`- Texture: ${textureTarget} (${pngBuffer.length} bytes)`);
