import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

function createPNG(width, height, getPixel) {
  const rowSize = 1 + width * 4;
  const raw = Buffer.alloc(rowSize * height);
  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowSize;
    raw[rowOffset] = 0; // Filter: None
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
  constructor(width = 32, height = 64) {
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

  drawHLine(x0, x1, y, color) {
    const minX = Math.min(x0, x1);
    const maxX = Math.max(x0, x1);
    for (let x = minX; x <= maxX; x++) {
      this.setPixel(x, y, color);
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

  toPNG() {
    return createPNG(this.width, this.height, (x, y) => this.pixels[y * this.width + x]);
  }
}

/**
 * Builds the 32x64 skills.png sprite sheet.
 * Frame 0 (y = 0..31): Normal state
 * Frame 1 (y = 32..63): Hover/active state with yellow aura glow
 */
function generateSkillsSheet() {
  const c = new PixelCanvas(32, 64);

  // Palettes
  const out = [15, 17, 28, 255];            // Dark contour outline
  const bookCover = [42, 20, 32, 255];      // Dark crimson/plum leather
  const bookCoverMid = [78, 30, 48, 255];   // Mid crimson leather
  const bookGold = [205, 155, 35, 255];     // Gold corners & clasp
  const bookGoldHigh = [252, 220, 80, 255]; // Bright gold highlight
  const pageDark = [160, 150, 130, 255];    // Aged parchment shadow
  const pageMid = [215, 205, 185, 255];     // Parchment midtone
  const pageLight = [245, 240, 225, 255];   // Bright parchment
  const runeInk = [60, 45, 65, 255];        // Runic ink on pages

  // Sword colors
  const bladeHigh = [255, 255, 255, 255];
  const bladeLight = [210, 225, 240, 255];
  const bladeMid = [150, 170, 195, 255];
  const bladeDark = [85, 105, 130, 255];
  const hiltGold = [225, 175, 40, 255];

  // Flame colors
  const flameCore = [255, 255, 255, 255];
  const flameYellow = [254, 240, 90, 255];
  const flameOrange = [249, 115, 22, 255];
  const flameRed = [220, 38, 38, 255];
  const flameDark = [135, 20, 25, 255];

  // Aura glow colors for active/hover state
  const auraInner = [255, 255, 150, 220];
  const auraOuter = [253, 224, 71, 150];

  function drawBookAndSword(yOffset, isHover) {
    // 1. Open Grimoire at the bottom (y: 16..27 + yOffset)
    // Leather cover under pages
    const coverRows = [
      { y: 17, x0: 4, x1: 27 },
      { y: 18, x0: 4, x1: 27 },
      { y: 19, x0: 4, x1: 27 },
      { y: 20, x0: 3, x1: 28 },
      { y: 21, x0: 3, x1: 28 },
      { y: 22, x0: 3, x1: 28 },
      { y: 23, x0: 4, x1: 27 },
      { y: 24, x0: 4, x1: 27 },
      { y: 25, x0: 5, x1: 26 },
      { y: 26, x0: 6, x1: 25 }
    ];

    for (const r of coverRows) {
      c.setPixel(r.x0 - 1, r.y + yOffset, out);
      c.setPixel(r.x1 + 1, r.y + yOffset, out);
      for (let x = r.x0; x <= r.x1; x++) {
        c.setPixel(x, r.y + yOffset, bookCover);
      }
    }
    c.drawHLine(4, 27, 16 + yOffset, out);
    c.drawHLine(6, 25, 27 + yOffset, out);

    // Golden corner clasps
    c.setPixel(4, 17 + yOffset, bookGoldHigh);
    c.setPixel(5, 17 + yOffset, bookGold);
    c.setPixel(4, 18 + yOffset, bookGold);

    c.setPixel(27, 17 + yOffset, bookGoldHigh);
    c.setPixel(26, 17 + yOffset, bookGold);
    c.setPixel(27, 18 + yOffset, bookGold);

    c.setPixel(5, 25 + yOffset, bookGold);
    c.setPixel(26, 25 + yOffset, bookGold);

    // 2. Open Parchment Pages
    // Left Page (x: 5..14, y: 18..24)
    const leftPage = [
      { y: 18, x0: 6, x1: 14 },
      { y: 19, x0: 5, x1: 14 },
      { y: 20, x0: 5, x1: 14 },
      { y: 21, x0: 5, x1: 14 },
      { y: 22, x0: 5, x1: 14 },
      { y: 23, x0: 6, x1: 14 },
      { y: 24, x0: 7, x1: 14 }
    ];
    for (const r of leftPage) {
      c.setPixel(r.x0 - 1, r.y + yOffset, out);
      for (let x = r.x0; x <= r.x1; x++) {
        const u = (x - r.x0) / (r.x1 - r.x0 + 1);
        c.setPixel(x, r.y + yOffset, u < 0.4 ? pageLight : (u < 0.8 ? pageMid : pageDark));
      }
    }

    // Right Page (x: 17..26, y: 18..24)
    const rightPage = [
      { y: 18, x0: 17, x1: 25 },
      { y: 19, x0: 17, x1: 26 },
      { y: 20, x0: 17, x1: 26 },
      { y: 21, x0: 17, x1: 26 },
      { y: 22, x0: 17, x1: 26 },
      { y: 23, x0: 17, x1: 25 },
      { y: 24, x0: 17, x1: 24 }
    ];
    for (const r of rightPage) {
      c.setPixel(r.x1 + 1, r.y + yOffset, out);
      for (let x = r.x0; x <= r.x1; x++) {
        const u = (x - r.x0) / (r.x1 - r.x0 + 1);
        c.setPixel(x, r.y + yOffset, u > 0.6 ? pageLight : (u > 0.2 ? pageMid : pageDark));
      }
    }

    // Book spine / crevice (x: 15..16)
    for (let y = 18; y <= 25; y++) {
      c.setPixel(15, y + yOffset, out);
      c.setPixel(16, y + yOffset, bookCover);
    }
    // Golden bookmark ribbon hanging below spine
    c.setPixel(15, 26 + yOffset, bookGoldHigh);
    c.setPixel(16, 26 + yOffset, bookGold);
    c.setPixel(15, 27 + yOffset, bookGold);
    c.setPixel(16, 27 + yOffset, out);
    c.setPixel(15, 28 + yOffset, out);

    // Arcane runes / text lines on pages
    c.drawHLine(7, 12, 19 + yOffset, runeInk);
    c.drawHLine(6, 11, 21 + yOffset, runeInk);
    c.drawHLine(7, 10, 23 + yOffset, runeInk);

    c.drawHLine(19, 24, 19 + yOffset, runeInk);
    c.drawHLine(20, 25, 21 + yOffset, runeInk);
    c.drawHLine(19, 23, 23 + yOffset, runeInk);

    // 3. Blazing Sword & Magical Flame rising from book center
    // Sword Blade (Center at x=15..16, y=6..18)
    // Crossguard at y=17
    c.drawHLine(12, 19, 17 + yOffset, hiltGold);
    c.setPixel(11, 17 + yOffset, out);
    c.setPixel(20, 17 + yOffset, out);

    // Blade core
    for (let y = 6; y <= 16; y++) {
      c.setPixel(15, y + yOffset, bladeHigh);
      c.setPixel(16, y + yOffset, bladeLight);
      c.setPixel(14, y + yOffset, bladeMid);
    }
    // Sword tip at (15, 5)
    c.setPixel(15, 5 + yOffset, bladeHigh);
    c.setPixel(15, 4 + yOffset, out);

    // 4. Magical Flame wrapping around sword
    // Flame contour & body
    const flames = [
      // Flame tongue left
      { y: 14, x: 12, c: flameRed },
      { y: 13, x: 12, c: flameOrange },
      { y: 12, x: 13, c: flameYellow },
      { y: 11, x: 13, c: flameYellow },
      { y: 10, x: 12, c: flameOrange },
      { y: 9, x: 13, c: flameYellow },
      { y: 8, x: 13, c: flameCore },
      { y: 7, x: 14, c: flameYellow },
      // Flame tongue right
      { y: 15, x: 18, c: flameRed },
      { y: 14, x: 18, c: flameOrange },
      { y: 13, x: 18, c: flameYellow },
      { y: 12, x: 17, c: flameOrange },
      { y: 11, x: 18, c: flameYellow },
      { y: 10, x: 18, c: flameOrange },
      { y: 9, x: 17, c: flameYellow },
      { y: 8, x: 17, c: flameCore },
      { y: 7, x: 16, c: flameYellow },
      // Flame tips curling up
      { y: 5, x: 16, c: flameYellow },
      { y: 4, x: 16, c: flameOrange },
      { y: 3, x: 15, c: flameYellow },
      { y: 2, x: 15, c: flameCore }
    ];

    for (const f of flames) {
      c.setPixel(f.x, f.y + yOffset, f.c);
    }

    // Flame outer outline
    const flameOutlines = [
      [14, 1], [15, 1], [16, 1],
      [14, 2], [16, 2],
      [13, 3], [16, 3],
      [13, 4], [17, 4],
      [12, 7], [18, 7],
      [11, 9], [19, 9],
      [11, 10], [19, 10],
      [11, 13], [19, 13]
    ];
    for (const [ox, oy] of flameOutlines) {
      if (c.getPixel(ox, oy + yOffset)[3] === 0) {
        c.setPixel(ox, oy + yOffset, flameDark);
      }
    }

    // Starlight embers / sparks floating above
    c.drawSparkle(21, 6 + yOffset, 1, flameCore, flameYellow);
    c.drawSparkle(9, 8 + yOffset, 1, flameCore, flameYellow);
    c.setPixel(16, 0 + yOffset, flameYellow);
    c.setPixel(23, 11 + yOffset, flameOrange);
    c.setPixel(8, 12 + yOffset, flameOrange);

    // If active / hover state, enhance brightness of blade and flames
    if (isHover) {
      c.setPixel(15, 5 + yOffset, [255, 255, 255, 255]);
      c.setPixel(15, 6 + yOffset, [255, 255, 255, 255]);
      c.setPixel(16, 6 + yOffset, [255, 255, 255, 255]);
      c.setPixel(15, 7 + yOffset, [255, 255, 255, 255]);
      c.setPixel(16, 7 + yOffset, [255, 255, 255, 255]);
      c.setPixel(14, 8 + yOffset, flameYellow);
      c.setPixel(17, 8 + yOffset, flameYellow);
    }
  }

  // Draw Frame 0: Normal state at yOffset = 0
  drawBookAndSword(0, false);

  // Draw Frame 1: Active/Hover state at yOffset = 32
  // First, draw the icon in the bottom frame
  drawBookAndSword(32, true);

  // Now add the signature yellow aura halo around all non-transparent pixels in Frame 1
  // Collect all occupied pixels in Frame 1
  const occupied = new Set();
  for (let y = 32; y < 64; y++) {
    for (let x = 0; x < 32; x++) {
      if (c.getPixel(x, y)[3] > 100) {
        occupied.add(`${x},${y}`);
      }
    }
  }

  // Draw 1-pixel outer halo around occupied pixels
  for (const key of occupied) {
    const [px, py] = key.split(',').map(Number);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = px + dx;
        const ny = py + dy;
        if (nx >= 0 && nx < 32 && ny >= 32 && ny < 64) {
          if (!occupied.has(`${nx},${ny}`)) {
            // Only set if transparent or softer
            const current = c.getPixel(nx, ny);
            if (current[3] === 0) {
              const isDiag = dx !== 0 && dy !== 0;
              c.setPixel(nx, ny, isDiag ? auraOuter : auraInner);
            }
          }
        }
      }
    }
  }

  return c.toPNG();
}

// Ensure directory exists
const targetDir = path.resolve('public/textures/icons/actions');
if (!fs.existsSync(targetDir)) {
  fs.mkdirSync(targetDir, { recursive: true });
}

const targetPath = path.join(targetDir, 'skills.png');
const pngBuffer = generateSkillsSheet();
fs.writeFileSync(targetPath, pngBuffer);
console.log(`Generated skills.png (${pngBuffer.length} bytes, 32x64) -> ${targetPath}`);
