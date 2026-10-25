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

  drawHexagon(cx, cy, radius, color) {
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const ang = (i * Math.PI) / 3 - Math.PI / 6;
      pts.push([Math.round(cx + Math.cos(ang) * radius), Math.round(cy + Math.sin(ang) * radius)]);
    }
    for (let i = 0; i < 6; i++) {
      const p0 = pts[i];
      const p1 = pts[(i + 1) % 6];
      this.drawLine(p0[0], p0[1], p1[0], p1[1], color);
    }
  }
}

// Arcane Prismatic Palette
const C_PEARL_WHITE = [255, 255, 255, 255]; // #ffffff
const C_LILAC_PALE  = [245, 208, 254, 255]; // #f5d0fe
const C_AMETHYST    = [192, 132, 252, 255]; // #c084fc
const C_ROYAL_PURP  = [126, 34,  206, 255]; // #7e22ce
const C_CYAN_MANA   = [56,  189, 248, 255]; // #38bdf8
const C_DARK_VOID   = [46,  16,  101, 255]; // #2e1065

/**
 * Generates Arcane Shield spritesheet (384x64 px, 6 frames of 64x64 px).
 * Prismatic hexagonal barrier with 12-16px margin on all borders.
 */
function generateArcaneShieldSpritesheet() {
  const width = 384;
  const height = 64;
  const canvas = new PixelCanvas(width, height);
  const cy = 30; // Centered on hero chest

  // FRAME 0: Inception & ground rune activation (cx: 32, cy: 30)
  {
    const ox = 0;
    const cx = 32;

    // Ground rune seal at feet (y: 48)
    canvas.drawCircleRing(ox + cx, 48, 10, [192, 132, 252, 160]);
    canvas.drawLine(ox + cx - 8, 48, ox + cx + 8, 48, [245, 208, 254, 180]);

    // Rising ether strands
    canvas.drawLine(ox + cx - 7, 46, ox + cx - 5, cy, [192, 132, 252, 130]);
    canvas.drawLine(ox + cx + 7, 46, ox + cx + 5, cy, [192, 132, 252, 130]);

    // 3 Condensing Mana Orbs
    const orbs = [
      { x: cx - 11, y: cy - 4 },
      { x: cx + 11, y: cy - 4 },
      { x: cx,      y: cy + 9 },
    ];
    for (const ob of orbs) {
      canvas.drawCircleFilled(ox + ob.x, ob.y, 2.5, C_CYAN_MANA);
      canvas.setPixel(ox + ob.x, ob.y, C_PEARL_WHITE);
    }

    // Core arcane heart
    canvas.drawCircleFilled(ox + cx, cy, 3, [126, 34, 206, 160]);
    canvas.drawSparkle(ox + cx, cy, 2, C_PEARL_WHITE, C_LILAC_PALE);
  }

  // FRAME 1: Hexagonal facet crystallization (cx: 32, cy: 30)
  {
    const ox = 64;
    const cx = 32;

    // Base seal
    canvas.drawCircleRing(ox + cx, 48, 11, [126, 34, 206, 140]);

    // Hexagonal crystal dome forming (radius 14)
    canvas.drawHexagon(ox + cx, cy, 14, C_AMETHYST);
    canvas.drawCircleRing(ox + cx, cy, 11, [245, 208, 254, 140]);

    // Orbiting Mana Orbs
    const orbs = [
      { x: cx - 13, y: cy + 4 },
      { x: cx + 13, y: cy + 4 },
      { x: cx,      y: cy - 12 },
    ];
    for (const ob of orbs) {
      canvas.drawCircleFilled(ox + ob.x, ob.y, 2.8, C_CYAN_MANA);
      canvas.setPixel(ox + ob.x, ob.y, C_PEARL_WHITE);
    }

    canvas.drawCircleFilled(ox + cx, cy, 4, [192, 132, 252, 140]);
    canvas.drawSparkle(ox + cx, cy, 3, C_PEARL_WHITE, C_LILAC_PALE);
  }

  // FRAME 2: APEX PRISMATIC BARRIER DOME (cx: 32, cy: 30)
  {
    const ox = 128;
    const cx = 32;

    // Solid ground seal at feet
    canvas.drawCircleRing(ox + cx, 48, 12, [192, 132, 252, 200]);
    canvas.drawLine(ox + cx - 10, 48, ox + cx + 10, 48, C_PEARL_WHITE);

    // Full faceted hexagonal aegis (radius 18, well within safe margin: y=12..48)
    canvas.drawHexagon(ox + cx, cy, 18, C_PEARL_WHITE);
    canvas.drawHexagon(ox + cx, cy, 17, C_AMETHYST);
    canvas.drawHexagon(ox + cx, cy, 12, [245, 208, 254, 150]);

    // Translucent protective field
    canvas.drawCircleFilled(ox + cx, cy, 10, [192, 132, 252, 70]);

    // 4 Glowing Mana Orbs on vertices
    const vertices = [
      { x: cx - 15, y: cy - 9 },
      { x: cx + 15, y: cy - 9 },
      { x: cx - 15, y: cy + 9 },
      { x: cx + 15, y: cy + 9 },
    ];
    for (const v of vertices) {
      canvas.drawCircleFilled(ox + v.x, v.y, 3.0, C_CYAN_MANA);
      canvas.setPixel(ox + v.x, v.y, C_PEARL_WHITE);
    }

    // Apex crown rune at top (y: 12)
    canvas.drawSparkle(ox + cx, 12, 2, C_PEARL_WHITE, C_CYAN_MANA);

    // Chest heart sparkle
    canvas.drawSparkle(ox + cx, cy, 4, C_PEARL_WHITE, C_LILAC_PALE);
  }

  // FRAME 3: Energy absorption pulse (cx: 32, cy: 30)
  {
    const ox = 192;
    const cx = 32;

    // Expanding absorption shock ring (r ~ 18px)
    canvas.drawDashedRing(ox + cx, cy, 18, [56, 189, 248, 220], 8, 0.6);
    canvas.drawHexagon(ox + cx, cy, 15, [192, 132, 252, 180]);

    // Inward drawing mana tendrils
    const tendrils = [
      { dx: 13, dy: -8 }, { dx: -13, dy: -8 },
      { dx: 13, dy: 8 },  { dx: -13, dy: 8 },
    ];
    for (const t of tendrils) {
      canvas.drawLine(ox + cx + t.dx, cy + t.dy, ox + cx, cy, [192, 132, 252, 140]);
      canvas.setPixel(ox + cx + t.dx, cy + t.dy, C_CYAN_MANA);
    }

    canvas.drawCircleFilled(ox + cx, cy, 5.5, C_ROYAL_PURP);
    canvas.drawCircleFilled(ox + cx, cy, 3.0, C_CYAN_MANA);
    canvas.drawSparkle(ox + cx, cy, 4, C_PEARL_WHITE, C_CYAN_MANA);
  }

  // FRAME 4: Fortified active defense stance (cx: 32, cy: 30)
  {
    const ox = 256;
    const cx = 32;

    // Ground seal
    canvas.drawCircleRing(ox + cx, 48, 10, [192, 132, 252, 140]);

    // Hexagonal barrier dome
    canvas.drawHexagon(ox + cx, cy, 16, C_LILAC_PALE);
    canvas.drawHexagon(ox + cx, cy, 15, C_AMETHYST);

    // 3 Orbiting Mana Orbs
    const orbs = [
      { x: cx - 12, y: cy - 7 },
      { x: cx + 12, y: cy - 7 },
      { x: cx,      y: cy + 13 },
    ];
    for (const ob of orbs) {
      canvas.drawCircleFilled(ox + ob.x, ob.y, 2.5, C_CYAN_MANA);
      canvas.setPixel(ox + ob.x, ob.y, C_PEARL_WHITE);
    }

    canvas.drawCircleFilled(ox + cx, cy, 4, [192, 132, 252, 100]);
    canvas.drawSparkle(ox + cx, cy, 3, C_PEARL_WHITE, C_LILAC_PALE);
  }

  // FRAME 5: Stabilized barrier for clean looping (cx: 32, cy: 30)
  {
    const ox = 320;
    const cx = 32;

    // Faint ground rune
    canvas.drawCircleRing(ox + cx, 48, 9, [126, 34, 206, 100]);

    // Translucent hexagonal outline
    canvas.drawHexagon(ox + cx, cy, 15, [192, 132, 252, 160]);
    canvas.drawCircleFilled(ox + cx, cy, 3, [192, 132, 252, 80]);
    canvas.drawSparkle(ox + cx, cy, 2, C_PEARL_WHITE, C_LILAC_PALE);

    // Soft orbiting motes
    canvas.setPixel(ox + cx - 11, cy - 5, C_CYAN_MANA);
    canvas.setPixel(ox + cx + 11, cy - 5, C_CYAN_MANA);
    canvas.setPixel(ox + cx, cy + 12, C_CYAN_MANA);
  }

  return createPNG(width, height, (x, y) => canvas.getPixel(x, y));
}

const assetsDir = path.resolve('public/assets/skills/mage');
const texturesDir = path.resolve('public/textures/skills/mage');
fs.mkdirSync(assetsDir, { recursive: true });
fs.mkdirSync(texturesDir, { recursive: true });

const pngBuffer = generateArcaneShieldSpritesheet();
const assetTarget = path.join(assetsDir, 'arcane_shield.png');
const textureTarget = path.join(texturesDir, 'arcane_shield.png');

fs.writeFileSync(assetTarget, pngBuffer);
fs.writeFileSync(textureTarget, pngBuffer);

console.log(`Successfully generated Arcane Shield spritesheet:`);
console.log(`- Asset: ${assetTarget} (${pngBuffer.length} bytes)`);
console.log(`- Texture: ${textureTarget} (${pngBuffer.length} bytes)`);
