import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

/**
 * Creates a valid PNG Buffer from width, height, and a pixel function.
 */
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

/**
 * 32x32 Pixel Canvas Helper
 */
class PixelCanvas {
  constructor() {
    this.width = 32;
    this.height = 32;
    this.pixels = new Array(32 * 32).fill(null).map(() => [0, 0, 0, 0]);
  }

  setPixel(x, y, color) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || x >= 32 || y < 0 || y >= 32) return;
    if (!color || color[3] === 0) return;
    const idx = y * 32 + x;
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
    if (x < 0 || x >= 32 || y < 0 || y >= 32) return [0, 0, 0, 0];
    return this.pixels[y * 32 + x];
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
    return createPNG(32, 32, (x, y) => this.pixels[y * 32 + x]);
  }
}

// ==========================================
// 1. IRON SCRAPS (Clean 16-bit Pixel Art)
// ==========================================
function renderIronScraps() {
  const c = new PixelCanvas();
  const out = [18, 22, 28, 255];
  const sShadow = [36, 42, 52, 255];
  const sDark = [56, 66, 80, 255];
  const sMid = [84, 98, 116, 255];
  const sLight = [128, 146, 168, 255];
  const sHigh = [178, 196, 216, 255];
  const sWhite = [255, 255, 255, 255];
  const rust = [88, 52, 32, 255];
  const rustLight = [136, 80, 48, 255];
  const rivet = [14, 16, 20, 255];

  // Piece 1: Bent twisted steel hook/rebar on the right
  // Drawn with clean connected 2px thickness
  const hook = [
    { y: 5, x0: 22, x1: 23 },
    { y: 6, x0: 23, x1: 24 },
    { y: 7, x0: 24, x1: 25 },
    { y: 8, x0: 24, x1: 25 },
    { y: 9, x0: 24, x1: 25 },
    { y: 10, x0: 23, x1: 24 },
    { y: 11, x0: 22, x1: 23 },
    { y: 12, x0: 21, x1: 22 },
    { y: 13, x0: 20, x1: 21 },
    { y: 14, x0: 19, x1: 20 },
    { y: 15, x0: 18, x1: 19 },
    { y: 16, x0: 18, x1: 19 },
    { y: 17, x0: 19, x1: 20 },
    { y: 18, x0: 20, x1: 22 },
    { y: 19, x0: 21, x1: 23 },
    { y: 20, x0: 21, x1: 22 }
  ];
  for (const h of hook) {
    c.setPixel(h.x0 - 1, h.y, out);
    c.setPixel(h.x1 + 1, h.y, out);
    c.setPixel(h.x0, h.y, sHigh);
    c.setPixel(h.x1, h.y, sMid);
  }
  c.setPixel(22, 4, out);
  c.setPixel(23, 4, out);
  c.setPixel(21, 21, out);
  c.setPixel(22, 21, out);

  // Rust on hook bend
  c.setPixel(24, 7, rust);
  c.setPixel(25, 7, rustLight);
  c.setPixel(24, 8, rust);

  // Piece 2: Main Heavy Sheared Iron Plate (Left/Center)
  const plate = [
    { y: 7, x0: 9, x1: 14, edge: sWhite },
    { y: 8, x0: 7, x1: 16, edge: sWhite },
    { y: 9, x0: 6, x1: 17, edge: sHigh },
    { y: 10, x0: 5, x1: 17, edge: sHigh },
    { y: 11, x0: 5, x1: 17, edge: sLight },
    { y: 12, x0: 5, x1: 16, edge: sLight },
    { y: 13, x0: 5, x1: 16, edge: sMid },
    { y: 14, x0: 6, x1: 15, edge: sMid },
    { y: 15, x0: 6, x1: 14, edge: sDark },
    { y: 16, x0: 7, x1: 13, edge: sDark },
    { y: 17, x0: 7, x1: 12, edge: sDark }
  ];

  for (const row of plate) {
    c.setPixel(row.x0 - 1, row.y, out);
    c.setPixel(row.x1 + 1, row.y, out);
    c.setPixel(row.x0, row.y, row.edge);
    for (let x = row.x0 + 1; x <= row.x1; x++) {
      const u = (x - row.x0) / (row.x1 - row.x0 + 1);
      if (u < 0.3) c.setPixel(x, row.y, sHigh);
      else if (u < 0.6) c.setPixel(x, row.y, sMid);
      else if (u < 0.85) c.setPixel(x, row.y, sDark);
      else c.setPixel(x, row.y, sShadow);
    }
  }
  for (let x = 9; x <= 14; x++) c.setPixel(x, 6, out);
  for (let x = 7; x <= 12; x++) c.setPixel(x, 18, out);

  // Rust fracture running through plate
  c.setPixel(12, 9, rust);
  c.setPixel(13, 9, rustLight);
  c.setPixel(13, 10, rust);
  c.setPixel(14, 11, rust);
  c.setPixel(14, 12, rustLight);
  c.setPixel(15, 13, rust);

  // Rivet 1 on plate (x=9, y=11)
  c.setPixel(8, 11, out);
  c.setPixel(10, 11, out);
  c.setPixel(9, 10, out);
  c.setPixel(9, 12, out);
  c.setPixel(9, 11, rivet);
  c.setPixel(8, 10, sWhite);

  // Rivet 2 on plate (x=8, y=15)
  c.setPixel(7, 15, out);
  c.setPixel(9, 15, out);
  c.setPixel(8, 14, out);
  c.setPixel(8, 16, out);
  c.setPixel(8, 15, rivet);
  c.setPixel(7, 14, sHigh);

  // Specular glint on top plate corner
  c.drawSparkle(9, 8, 1, sWhite, sHigh);

  // Piece 3: Foreground Sharp Triangular Metal Shard
  const shard = [
    { y: 18, x0: 10, x1: 13 },
    { y: 19, x0: 9, x1: 15 },
    { y: 20, x0: 8, x1: 16 },
    { y: 21, x0: 7, x1: 17 },
    { y: 22, x0: 6, x1: 17 },
    { y: 23, x0: 6, x1: 16 },
    { y: 24, x0: 7, x1: 14 },
    { y: 25, x0: 8, x1: 12 },
    { y: 26, x0: 9, x1: 11 }
  ];
  for (const row of shard) {
    c.setPixel(row.x0 - 1, row.y, out);
    c.setPixel(row.x1 + 1, row.y, out);
    c.setPixel(row.x0, row.y, sWhite);
    for (let x = row.x0 + 1; x <= row.x1; x++) {
      const u = (x - row.x0) / (row.x1 - row.x0 + 1);
      if (u < 0.3) c.setPixel(x, row.y, sHigh);
      else if (u < 0.6) c.setPixel(x, row.y, sMid);
      else c.setPixel(x, row.y, sShadow);
    }
  }
  for (let x = 10; x <= 13; x++) c.setPixel(x, 17, out);
  for (let x = 9; x <= 11; x++) c.setPixel(x, 27, out);

  // Sharp glint on shard edge
  c.drawSparkle(6, 22, 1, sWhite, sHigh);

  // Piece 4: Loose Hexagonal Bolt / Nut (bottom-right x=22..25, y=22..25)
  c.drawHLine(22, 24, 21, out);
  c.drawHLine(22, 24, 25, out);
  c.setPixel(21, 22, out);
  c.setPixel(21, 23, out);
  c.setPixel(21, 24, out);
  c.setPixel(25, 22, out);
  c.setPixel(25, 23, out);
  c.setPixel(25, 24, out);
  // Interior
  c.setPixel(22, 22, sHigh);
  c.setPixel(23, 22, sLight);
  c.setPixel(24, 22, sMid);
  c.setPixel(22, 23, sLight);
  c.setPixel(23, 23, rivet); // Hole
  c.setPixel(24, 23, sDark);
  c.setPixel(22, 24, sMid);
  c.setPixel(23, 24, sDark);
  c.setPixel(24, 24, sShadow);

  return c.toPNG();
}

// ==========================================
// 2. ARCANE DUST (Clean 16-bit Pixel Art)
// ==========================================
function renderArcaneDust() {
  const c = new PixelCanvas();
  // Pouch
  const pOut = [14, 18, 34, 255];
  const pDark = [22, 28, 54, 255];
  const pMid = [36, 48, 90, 255];
  const pLight = [58, 76, 136, 255];
  const goldDark = [90, 60, 10, 255];
  const goldMid = [180, 130, 24, 255];
  const goldHigh = [248, 208, 55, 255];

  // Arcane Crystal Dust
  const dOut = [10, 25, 52, 255];
  const dDeep = [16, 52, 110, 255];
  const dBlue = [24, 90, 175, 255];
  const dCyan = [38, 150, 235, 255];
  const dBright = [76, 212, 250, 255];
  const dLight = [170, 244, 255, 255];
  const dWhite = [255, 255, 255, 255];

  // 1. Velvet Pouch on the left
  const pouch = [
    { y: 12, x0: 5, x1: 8 },
    { y: 13, x0: 4, x1: 9 },
    { y: 14, x0: 4, x1: 9, isGold: true }, // Gold rim
    { y: 15, x0: 3, x1: 10 },
    { y: 16, x0: 3, x1: 11 },
    { y: 17, x0: 2, x1: 11 },
    { y: 18, x0: 2, x1: 11 },
    { y: 19, x0: 2, x1: 11 },
    { y: 20, x0: 3, x1: 10 },
    { y: 21, x0: 3, x1: 10 },
    { y: 22, x0: 4, x1: 9 }
  ];
  for (const r of pouch) {
    c.setPixel(r.x0 - 1, r.y, pOut);
    c.setPixel(r.x1 + 1, r.y, pOut);
    for (let x = r.x0; x <= r.x1; x++) {
      if (r.isGold) {
        c.setPixel(x, r.y, x === 6 ? goldHigh : (x % 2 === 0 ? goldMid : goldDark));
      } else {
        const u = (x - r.x0) / (r.x1 - r.x0 + 1);
        c.setPixel(x, r.y, u < 0.35 ? pLight : (u < 0.7 ? pMid : pDark));
      }
    }
  }
  c.drawHLine(5, 8, 11, pOut);
  c.drawHLine(4, 9, 23, pOut);

  // 2. Sparkling Arcane Dust Heap (Smooth gradient + sparkling specks)
  const heap = [
    { y: 16, x0: 11, x1: 16 },
    { y: 17, x0: 10, x1: 19 },
    { y: 18, x0: 10, x1: 22 },
    { y: 19, x0: 9, x1: 24 },
    { y: 20, x0: 9, x1: 26 },
    { y: 21, x0: 8, x1: 27 },
    { y: 22, x0: 8, x1: 26 },
    { y: 23, x0: 8, x1: 25 },
    { y: 24, x0: 9, x1: 23 },
    { y: 25, x0: 10, x1: 20 }
  ];

  for (const r of heap) {
    c.setPixel(r.x0 - 1, r.y, dOut);
    c.setPixel(r.x1 + 1, r.y, dOut);
    for (let x = r.x0; x <= r.x1; x++) {
      // Top-left is bright, bottom-right is deep blue
      const depth = (r.y - 16) / 9;
      const u = (x - r.x0) / (r.x1 - r.x0 + 1);
      const val = 0.6 * depth + 0.4 * u;

      if (val < 0.25) c.setPixel(x, r.y, dLight);
      else if (val < 0.5) c.setPixel(x, r.y, dBright);
      else if (val < 0.75) c.setPixel(x, r.y, dCyan);
      else if (val < 0.9) c.setPixel(x, r.y, dBlue);
      else c.setPixel(x, r.y, dDeep);
    }
  }
  c.drawHLine(11, 16, 15, dOut);
  c.drawHLine(10, 20, 26, dOut);

  // Hand-placed sparkling stardust crystals in heap
  c.setPixel(13, 17, dWhite);
  c.setPixel(16, 18, dWhite);
  c.setPixel(12, 19, dLight);
  c.setPixel(18, 20, dWhite);
  c.setPixel(22, 20, dLight);
  c.setPixel(14, 21, dLight);
  c.setPixel(20, 22, dWhite);
  c.setPixel(11, 23, dWhite);

  // 3. Shimmering Dust Vortex wafting upward to the right
  const vortex = [
    { x: 14, y: 14, c: dBright },
    { x: 15, y: 13, c: dLight },
    { x: 16, y: 12, c: dBright },
    { x: 17, y: 11, c: dCyan },
    { x: 18, y: 10, c: dBright },
    { x: 19, y: 9, c: dLight },
    { x: 20, y: 8, c: dBright },
    { x: 21, y: 8, c: dWhite },
    { x: 22, y: 7, c: dLight }
  ];
  for (const v of vortex) {
    c.setPixel(v.x, v.y, v.c);
    c.setPixel(v.x + 1, v.y, dCyan);
    c.setPixel(v.x, v.y + 1, dBlue);
  }

  // 4. Starlight Magic Stars (4-Point glints)
  // Major star at (23, 5)
  c.drawSparkle(23, 5, 2, dWhite, dLight);
  // Medium star at (18, 6)
  c.drawSparkle(18, 6, 1, dWhite, dBright);
  // Medium star above pouch (9, 7)
  c.drawSparkle(9, 7, 1, dWhite, dBright);

  // Floating magic motes
  c.setPixel(26, 9, dLight);
  c.setPixel(27, 10, dBright);
  c.setPixel(28, 12, dWhite);
  c.setPixel(25, 14, dLight);
  c.setPixel(27, 18, dBright);

  return c.toPNG();
}

// ==========================================
// 3. FORGED INGOT (Clean 16-bit Pixel Art)
// ==========================================
function renderForgedIngot() {
  const c = new PixelCanvas();
  const out = [34, 20, 4, 255];
  const shadow = [24, 14, 3, 140];
  const gShadow3 = [88, 52, 10, 255];
  const gShadow2 = [130, 80, 14, 255];
  const gDark1 = [172, 112, 18, 255];
  const gMid = [215, 150, 24, 255];
  const gWarm = [240, 180, 35, 255];
  const gBright = [252, 215, 60, 255];
  const gLight = [254, 242, 140, 255];
  const gWhite = [255, 255, 255, 255];

  // Cast shadow on floor
  for (let y = 22; y <= 26; y++) {
    const minX = 4 + (y - 22);
    const maxX = 28 - (y - 22);
    c.drawHLine(minX, maxX, y, shadow);
  }

  // Top Face (Isometric flat trapezoid)
  // Rows 8 to 15
  const topRows = [
    { y: 8, x0: 11, x1: 22 },
    { y: 9, x0: 10, x1: 22 },
    { y: 10, x0: 9, x1: 22 },
    { y: 11, x0: 8, x1: 22 },
    { y: 12, x0: 7, x1: 21 },
    { y: 13, x0: 6, x1: 21 },
    { y: 14, x0: 5, x1: 20 },
    { y: 15, x0: 5, x1: 20 }
  ];

  for (const r of topRows) {
    c.setPixel(r.x0 - 1, r.y, out);
    c.setPixel(r.x0, r.y, gLight); // Top-left bevel highlight
    for (let x = r.x0 + 1; x <= r.x1; x++) {
      // Diagonal reflection streak
      const diag = x + r.y;
      if (diag >= 22 && diag <= 24) c.setPixel(x, r.y, gLight);
      else if (diag >= 20 && diag <= 26) c.setPixel(x, r.y, gBright);
      else c.setPixel(x, r.y, gWarm);
    }
  }
  c.drawHLine(11, 22, 7, out);

  // Stamped Forge Hammer / Anvil Rune in center of Top Face
  // At x=13..16, y=10..13
  c.drawHLine(12, 17, 10, gShadow3);
  c.drawHLine(13, 16, 11, gShadow3);
  c.setPixel(14, 12, gShadow3);
  c.setPixel(15, 12, gShadow3);
  c.drawHLine(13, 16, 13, gShadow3);
  // Rune bevel
  c.drawHLine(12, 17, 9, gWarm);
  c.setPixel(13, 14, gLight);
  c.setPixel(14, 14, gLight);
  c.setPixel(15, 14, gLight);
  c.setPixel(16, 14, gLight);

  // Front Face (Facing player)
  // Rows 16 to 22, width from x=5 to 20
  for (let y = 16; y <= 22; y++) {
    c.setPixel(4, y, out);
    c.setPixel(20, y, out);
    const depth = (y - 16) / 6;
    for (let x = 5; x <= 19; x++) {
      if (y === 16) c.setPixel(x, y, gBright); // Chamfer line
      else if (depth < 0.35) c.setPixel(x, y, gWarm);
      else if (depth < 0.7) c.setPixel(x, y, gMid);
      else c.setPixel(x, y, gDark1);
    }
  }
  c.drawHLine(5, 19, 23, out);

  // Right Face (Shadow side)
  // Slanting down from (22, 8) to (26, 12) down to (26, 17) to (20, 22)
  const rightRows = [
    { y: 8, x0: 23, x1: 23 },
    { y: 9, x0: 23, x1: 24 },
    { y: 10, x0: 23, x1: 25 },
    { y: 11, x0: 23, x1: 26 },
    { y: 12, x0: 22, x1: 26 },
    { y: 13, x0: 22, x1: 26 },
    { y: 14, x0: 21, x1: 26 },
    { y: 15, x0: 21, x1: 26 },
    { y: 16, x0: 21, x1: 26 },
    { y: 17, x0: 21, x1: 26 },
    { y: 18, x0: 21, x1: 25 },
    { y: 19, x0: 21, x1: 24 },
    { y: 20, x0: 21, x1: 23 },
    { y: 21, x0: 21, x1: 22 }
  ];

  for (const r of rightRows) {
    c.setPixel(r.x1 + 1, r.y, out);
    for (let x = r.x0; x <= r.x1; x++) {
      const u = (x - r.x0) / (r.x1 - r.x0 + 1);
      c.setPixel(x, r.y, u > 0.4 ? gShadow3 : gShadow2);
    }
  }
  c.setPixel(27, 12, out);
  c.setPixel(27, 13, out);
  c.setPixel(27, 14, out);
  c.setPixel(27, 15, out);
  c.setPixel(27, 16, out);
  c.setPixel(27, 17, out);
  c.drawLine(27, 17, 20, 23, out);

  // Brilliant Specular Diamond Glint on Top-Left Corner (7, 10)
  c.drawSparkle(6, 12, 2, gWhite, gLight);

  return c.toPNG();
}

// ==========================================
// 4. VOID CORE (Clean 16-bit Pixel Art)
// ==========================================
function renderVoidCore() {
  const c = new PixelCanvas();
  const voidBlack = [4, 1, 8, 255];
  const purpleDark = [24, 6, 42, 255];
  const purpleMid = [58, 14, 94, 255];
  const violetRoyal = [105, 22, 160, 255];
  const magentaVibrant = [168, 32, 212, 255];
  const magentaNeon = [224, 58, 238, 255];
  const pinkRadiant = [248, 120, 225, 255];
  const lavenderStar = [252, 215, 255, 255];
  const cosmicWhite = [255, 255, 255, 255];

  const cx = 16, cy = 16;
  const a = 12.5, b = 4.2;
  const rot = -0.38;

  // 1. Accretion Disk (Cosmic Ring) - BACK HALF (y <= 16)
  for (let angle = 0; angle < Math.PI * 2; angle += 0.03) {
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const rx = a * cosA;
    const ry = b * sinA;
    const px = Math.round(cx + rx * Math.cos(rot) - ry * Math.sin(rot));
    const py = Math.round(cy + rx * Math.sin(rot) + ry * Math.cos(rot));

    if (py <= 16) {
      c.setPixel(px, py, magentaVibrant);
      c.setPixel(px, py - 1, purpleMid);
      if (Math.abs(cosA) > 0.6) {
        c.setPixel(px, py, magentaNeon);
        c.setPixel(px, py - 1, pinkRadiant);
      }
    }
  }

  // 2. Central Singularity Sphere (Radius ~7.8)
  for (let y = 8; y <= 24; y++) {
    for (let x = 8; x <= 24; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= 7.8) {
        if (dist > 7.0) c.setPixel(x, y, purpleDark);
        else if (dist > 5.4) c.setPixel(x, y, purpleMid);
        else if (dist > 4.0) c.setPixel(x, y, violetRoyal);
        else c.setPixel(x, y, voidBlack);
      }
    }
  }

  // 3. Pulsing Core Eye / Singularity Nucleus in Center
  const nucleus = [
    { y: 14, x0: 15, x1: 17, color: magentaVibrant },
    { y: 15, x0: 13, x1: 19, color: magentaNeon },
    { y: 16, x0: 12, x1: 20, color: cosmicWhite, inner: true },
    { y: 17, x0: 13, x1: 19, color: magentaNeon },
    { y: 18, x0: 15, x1: 17, color: magentaVibrant }
  ];
  for (const row of nucleus) {
    for (let x = row.x0; x <= row.x1; x++) {
      if (row.inner) {
        if (x >= 15 && x <= 17) c.setPixel(x, row.y, cosmicWhite);
        else if (x >= 14 && x <= 18) c.setPixel(x, row.y, lavenderStar);
        else c.setPixel(x, row.y, pinkRadiant);
      } else {
        c.setPixel(x, row.y, row.color);
      }
    }
  }

  // 4. Accretion Disk (Cosmic Ring) - FRONT HALF (y > 16)
  for (let angle = 0; angle < Math.PI * 2; angle += 0.03) {
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const rx = a * cosA;
    const ry = b * sinA;
    const px = Math.round(cx + rx * Math.cos(rot) - ry * Math.sin(rot));
    const py = Math.round(cy + rx * Math.sin(rot) + ry * Math.cos(rot));

    if (py > 16) {
      c.setPixel(px, py, cosmicWhite);
      c.setPixel(px, py - 1, pinkRadiant);
      c.setPixel(px, py + 1, magentaNeon);
      c.setPixel(px - 1, py, magentaVibrant);
      c.setPixel(px + 1, py, magentaVibrant);
    }
  }

  // 5. Coronal Tendrils & Cosmic Motes
  c.drawSparkle(5, 8, 1, lavenderStar, magentaNeon);
  c.drawSparkle(26, 7, 2, cosmicWhite, pinkRadiant);
  c.drawSparkle(27, 24, 1, lavenderStar, magentaNeon);
  c.drawSparkle(6, 23, 1, pinkRadiant, violetRoyal);

  c.setPixel(16, 3, lavenderStar);
  c.setPixel(17, 3, cosmicWhite);
  c.setPixel(16, 29, magentaNeon);
  c.setPixel(29, 16, lavenderStar);
  c.setPixel(3, 16, violetRoyal);

  return c.toPNG();
}

// Generate all items
const materialsDir = path.resolve('public/textures/items/materials');
if (!fs.existsSync(materialsDir)) {
  fs.mkdirSync(materialsDir, { recursive: true });
}

const items = [
  { name: 'iron_scraps.png', generator: renderIronScraps },
  { name: 'arcane_dust.png', generator: renderArcaneDust },
  { name: 'forged_ingot.png', generator: renderForgedIngot },
  { name: 'void_core.png', generator: renderVoidCore }
];

for (const item of items) {
  const filePath = path.join(materialsDir, item.name);
  const pngBuffer = item.generator();
  fs.writeFileSync(filePath, pngBuffer);
  console.log(`Generated ${item.name} (${pngBuffer.length} bytes) -> ${filePath}`);
}

console.log('All material sprites generated and saved successfully.');
