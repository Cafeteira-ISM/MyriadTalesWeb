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
      const diagColor = [rayColor[0], rayColor[1], rayColor[2], Math.round(rayColor[3] * 0.6)];
      this.setPixel(cx + 1, cy + 1, diagColor);
      this.setPixel(cx - 1, cy + 1, diagColor);
      this.setPixel(cx + 1, cy - 1, diagColor);
      this.setPixel(cx - 1, cy - 1, diagColor);
    }
  }

  drawCircleRing(cx, cy, radius, color, step = 0.05) {
    for (let a = 0; a < Math.PI * 2; a += step) {
      const px = Math.round(cx + Math.cos(a) * radius);
      const py = Math.round(cy + Math.sin(a) * radius);
      this.setPixel(px, py, color);
    }
  }

  drawDebris(cx, cy, size, lightCol, darkCol, outlineCol) {
    // Small rock chunk
    for (let dy = -size; dy <= size; dy++) {
      for (let dx = -size; dx <= size; dx++) {
        if (Math.abs(dx) + Math.abs(dy) <= size + 1) {
          const isEdge = Math.abs(dx) + Math.abs(dy) >= size;
          if (isEdge) {
            this.setPixel(cx + dx, cy + dy, outlineCol);
          } else if (dy <= 0 && dx <= 0) {
            this.setPixel(cx + dx, cy + dy, lightCol);
          } else {
            this.setPixel(cx + dx, cy + dy, darkCol);
          }
        }
      }
    }
  }

  toPNG() {
    return createPNG(this.width, this.height, (x, y) => this.pixels[y * this.width + x]);
  }
}

/**
 * Builds the 6-frame horizontal spritesheet (384x64) for Heavy Strike.
 * 6 frames of 64x64 pixels each.
 */
function generateHeavyStrikeSpritesheet() {
  const c = new PixelCanvas(384, 64);

  // Color Palette
  const outSlash = [15, 23, 42, 255];        // Deep slate outline (#0f172a)
  const steelShadow = [51, 65, 85, 255];     // Dark steel (#334155)
  const steelMid = [100, 116, 139, 255];     // Mid steel (#64748b)
  const steelLight = [203, 213, 225, 255];   // Light steel silver (#cbd5e1)
  const steelWhite = [255, 255, 255, 255];   // Specular flash
  const sparkGold = [254, 240, 138, 255];    // Bright kinetic spark (#fef08a)
  const sparkAmber = [245, 158, 11, 255];    // Amber friction spark (#f59e0b)
  const sparkOrange = [217, 119, 6, 255];    // Deep orange spark (#d97706)
  const rockDark = [41, 24, 16, 255];        // Shattered ground rock dark (#291810)
  const rockMid = [84, 53, 36, 255];         // Shattered rock mid (#543524)
  const rockLight = [148, 107, 82, 255];     // Rock highlight (#946b52)
  const dustPuff = [148, 163, 184, 180];     // Billowing dust cloud
  const shockwaveCol = [248, 250, 252, 220]; // Kinetic pressure ring

  // =========================================================================
  // FRAME 0 (x: 0..63): Windup & Initial Slashing Arc
  // =========================================================================
  const f0 = 0;
  // Crescent slash slicing downwards-right (angle ~45 deg)
  const arc0 = [
    { x: 18, y: 12, r: 2 },
    { x: 23, y: 15, r: 3 },
    { x: 28, y: 20, r: 3 },
    { x: 33, y: 26, r: 4 },
    { x: 37, y: 34, r: 3 },
    { x: 40, y: 43, r: 2 }
  ];

  for (let i = 0; i < arc0.length - 1; i++) {
    const p0 = arc0[i];
    const p1 = arc0[i + 1];
    c.drawThickLine(f0 + p0.x, p0.y, f0 + p1.x, p1.y, steelMid, p0.r + 2);
    c.drawThickLine(f0 + p0.x, p0.y, f0 + p1.x, p1.y, steelLight, p0.r);
    c.drawLine(f0 + p0.x, p0.y, f0 + p1.x, p1.y, steelWhite);
  }
  // Kinetic speed lines
  c.drawLine(f0 + 14, 10, f0 + 26, 18, steelLight);
  c.drawLine(f0 + 16, 8, f0 + 32, 20, steelWhite);
  c.drawLine(f0 + 25, 30, f0 + 38, 40, steelMid);
  c.drawSparkle(f0 + 40, 43, 1, steelWhite, sparkGold);

  // =========================================================================
  // FRAME 1 (x: 64..127): Maximum Heavy Cleave & Initial Target Impact Flash
  // =========================================================================
  const f1 = 64;
  // Full heavy cleave blade trail
  const arc1 = [
    { x: 12, y: 8, w: 2 },
    { x: 18, y: 12, w: 4 },
    { x: 25, y: 18, w: 5 },
    { x: 32, y: 26, w: 6 },
    { x: 38, y: 35, w: 6 },
    { x: 42, y: 45, w: 4 },
    { x: 45, y: 52, w: 2 }
  ];

  for (let i = 0; i < arc1.length - 1; i++) {
    const p0 = arc1[i];
    const p1 = arc1[i + 1];
    c.drawThickLine(f1 + p0.x, p0.y, f1 + p1.x, p1.y, outSlash, p0.w + 4);
    c.drawThickLine(f1 + p0.x, p0.y, f1 + p1.x, p1.y, steelMid, p0.w + 2);
    c.drawThickLine(f1 + p0.x, p0.y, f1 + p1.x, p1.y, steelLight, p0.w);
    c.drawThickLine(f1 + p0.x, p0.y, f1 + p1.x, p1.y, steelWhite, Math.max(1, p0.w - 2));
  }

  // Brilliant kinetic impact star at bottom impact zone (42, 45)
  c.drawSparkle(f1 + 42, 45, 4, steelWhite, sparkGold);
  c.drawSparkle(f1 + 42, 45, 2, steelWhite, steelLight);
  // Initial impact shock arc
  c.drawCircleRing(f1 + 42, 45, 7, sparkGold, 0.08);
  c.drawCircleRing(f1 + 42, 45, 12, steelLight, 0.1);

  // Flying sparks
  c.setPixel(f1 + 48, 40, sparkGold);
  c.setPixel(f1 + 52, 42, sparkAmber);
  c.setPixel(f1 + 36, 48, sparkGold);
  c.setPixel(f1 + 45, 36, sparkOrange);

  // =========================================================================
  // FRAME 2 (x: 128..191): Ground / Armor Slam & Explosive Kinetic Detonation
  // =========================================================================
  const f2 = 128;
  const ix2 = 36, iy2 = 44;

  // Expanding kinetic shockwave blast
  c.drawCircleRing(f2 + ix2, iy2, 9, steelWhite, 0.05);
  c.drawCircleRing(f2 + ix2, iy2, 16, sparkGold, 0.06);
  c.drawCircleRing(f2 + ix2, iy2, 22, sparkAmber, 0.08);

  // Brilliant central cross flash
  c.drawSparkle(f2 + ix2, iy2, 6, steelWhite, sparkGold);

  // Jagged ground fissures / crack lines
  c.drawLine(f2 + ix2, iy2, f2 + ix2 - 14, iy2 + 6, rockDark);
  c.drawLine(f2 + ix2 - 14, iy2 + 6, f2 + ix2 - 24, iy2 + 8, rockDark);
  c.drawLine(f2 + ix2, iy2, f2 + ix2 + 15, iy2 + 5, rockDark);
  c.drawLine(f2 + ix2 + 15, iy2 + 5, f2 + ix2 + 25, iy2 + 7, rockDark);

  // Shattered rock debris blasting upwards
  c.drawDebris(f2 + ix2 - 12, iy2 - 14, 2, rockLight, rockMid, rockDark);
  c.drawDebris(f2 + ix2 + 14, iy2 - 16, 2, rockLight, rockMid, rockDark);
  c.drawDebris(f2 + ix2 + 2, iy2 - 20, 2, steelLight, rockLight, rockDark);
  c.drawDebris(f2 + ix2 - 20, iy2 - 6, 1, rockLight, rockMid, rockDark);
  c.drawDebris(f2 + ix2 + 22, iy2 - 8, 1, rockLight, rockMid, rockDark);

  // Lingering blade slash ghost
  c.drawLine(f2 + 24, 18, f2 + 36, 32, [203, 213, 225, 120]);

  // High velocity sparks
  c.drawSparkle(f2 + ix2 - 18, iy2 - 18, 1, steelWhite, sparkGold);
  c.drawSparkle(f2 + ix2 + 20, iy2 - 14, 1, steelWhite, sparkGold);
  c.drawSparkle(f2 + ix2 + 8, iy2 - 26, 1, steelWhite, sparkAmber);

  // =========================================================================
  // FRAME 3 (x: 192..255): Expanding Shockwave Ring & Heavy Debris Scattering
  // =========================================================================
  const f3 = 192;
  const ix3 = 34, iy3 = 44;

  // Expanding shockwave pressure wave
  c.drawCircleRing(f3 + ix3, iy3, 18, steelWhite, 0.04);
  c.drawCircleRing(f3 + ix3, iy3, 25, shockwaveCol, 0.05);

  // Broken fissure lines
  c.drawLine(f3 + ix3, iy3, f3 + ix3 - 16, iy3 + 6, rockDark);
  c.drawLine(f3 + ix3, iy3, f3 + ix3 + 18, iy3 + 5, rockDark);
  c.drawLine(f3 + ix3 - 16, iy3 + 6, f3 + ix3 - 26, iy3 + 8, rockMid);

  // Tumbling rock chunks continuing their parabolic arc
  c.drawDebris(f3 + ix3 - 16, iy3 - 20, 2, rockLight, rockMid, rockDark);
  c.drawDebris(f3 + ix3 + 18, iy3 - 22, 2, rockLight, rockMid, rockDark);
  c.drawDebris(f3 + ix3 + 3, iy3 - 26, 2, rockLight, rockMid, rockDark);
  c.drawDebris(f3 + ix3 - 24, iy3 - 10, 1, rockLight, rockMid, rockDark);
  c.drawDebris(f3 + ix3 + 26, iy3 - 12, 1, rockLight, rockMid, rockDark);

  // Billowing dust puffs at ground level
  c.drawCircleRing(f3 + ix3 - 14, iy3 + 1, 6, dustPuff, 0.1);
  c.drawCircleRing(f3 + ix3 + 14, iy3 + 1, 6, dustPuff, 0.1);

  // Center impact fading sparkle
  c.drawSparkle(f3 + ix3, iy3, 2, steelWhite, sparkGold);

  // Sparks scattering
  c.setPixel(f3 + ix3 - 22, iy3 - 24, sparkGold);
  c.setPixel(f3 + ix3 + 24, iy3 - 25, sparkAmber);
  c.setPixel(f3 + ix3 + 8, iy3 - 30, sparkGold);

  // =========================================================================
  // FRAME 4 (x: 256..319): Shockwave Dissipation & Debris Descending
  // =========================================================================
  const f4 = 256;
  const ix4 = 34, iy4 = 44;

  // Dissipating shockwave (segmented fading arc)
  for (let a = 0; a < Math.PI * 2; a += 0.15) {
    if (Math.sin(a * 4) > -0.2) {
      const rx = Math.round(ix4 + Math.cos(a) * 28);
      const ry = Math.round(iy4 + Math.sin(a) * 22);
      c.setPixel(f4 + rx, ry, [248, 250, 252, 140]);
    }
  }

  // Debris falling down toward ground
  c.drawDebris(f4 + ix4 - 18, iy4 - 10, 2, rockMid, rockDark, rockDark);
  c.drawDebris(f4 + ix4 + 20, iy4 - 12, 2, rockMid, rockDark, rockDark);
  c.drawDebris(f4 + ix4 + 4, iy4 - 16, 1, rockMid, rockDark, rockDark);
  c.drawDebris(f4 + ix4 - 26, iy4 - 2, 1, rockMid, rockDark, rockDark);
  c.drawDebris(f4 + ix4 + 28, iy4 - 3, 1, rockMid, rockDark, rockDark);

  // Expanding dust clouds fading
  c.drawCircleRing(f4 + ix4 - 16, iy4, 8, [148, 163, 184, 120], 0.1);
  c.drawCircleRing(f4 + ix4 + 16, iy4, 8, [148, 163, 184, 120], 0.1);
  c.drawCircleRing(f4 + ix4, iy4 - 2, 6, [148, 163, 184, 90], 0.12);

  // Fading sparks
  c.setPixel(f4 + ix4 - 14, iy4 - 18, sparkOrange);
  c.setPixel(f4 + ix4 + 16, iy4 - 20, sparkOrange);

  // =========================================================================
  // FRAME 5 (x: 320..383): Final Dust Settling & Smoke Dissipation
  // =========================================================================
  const f5 = 320;
  const ix5 = 34, iy5 = 44;

  // Tiny settling pebbles
  c.setPixel(f5 + ix5 - 18, iy5 + 3, rockDark);
  c.setPixel(f5 + ix5 - 19, iy5 + 3, rockMid);
  c.setPixel(f5 + ix5 + 20, iy5 + 3, rockDark);
  c.setPixel(f5 + ix5 + 21, iy5 + 3, rockMid);
  c.setPixel(f5 + ix5 + 5, iy5 + 2, rockDark);

  // Soft faint smoke puffs
  for (let a = 0; a < Math.PI * 2; a += 0.25) {
    const rx1 = Math.round(ix5 - 14 + Math.cos(a) * 6);
    const ry1 = Math.round(iy5 - 4 + Math.sin(a) * 4);
    c.setPixel(f5 + rx1, ry1, [148, 163, 184, 60]);

    const rx2 = Math.round(ix5 + 14 + Math.cos(a) * 6);
    const ry2 = Math.round(iy5 - 4 + Math.sin(a) * 4);
    c.setPixel(f5 + rx2, ry2, [148, 163, 184, 60]);
  }

  return c.toPNG();
}

// Ensure target directories exist
const assetsTargetDir = path.resolve('public/assets/skills/warrior');
if (!fs.existsSync(assetsTargetDir)) {
  fs.mkdirSync(assetsTargetDir, { recursive: true });
}

const texturesTargetDir = path.resolve('public/textures/skills/warrior');
if (!fs.existsSync(texturesTargetDir)) {
  fs.mkdirSync(texturesTargetDir, { recursive: true });
}

const pngBuffer = generateHeavyStrikeSpritesheet();

// Write to public/assets/skills/warrior/heavy_strike.png
const assetsFile = path.join(assetsTargetDir, 'heavy_strike.png');
fs.writeFileSync(assetsFile, pngBuffer);
console.log(`Generated heavy_strike.png (${pngBuffer.length} bytes, 384x64) -> ${assetsFile}`);

// Write copy to public/textures/skills/warrior/heavy_strike.png
const texturesFile = path.join(texturesTargetDir, 'heavy_strike.png');
fs.writeFileSync(texturesFile, pngBuffer);
console.log(`Saved copy to textures -> ${texturesFile}`);

console.log('Heavy Strike spritesheet created successfully.');
