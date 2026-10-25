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

  drawRect(x, y, w, h, color) {
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        this.setPixel(x + c, y + r, color);
      }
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

  drawCircleFilled(cx, cy, radius, color) {
    const rInt = Math.ceil(radius);
    for (let dy = -rInt; dy <= rInt; dy++) {
      for (let dx = -rInt; dx <= rInt; dx++) {
        if (dx * dx + dy * dy <= radius * radius) {
          this.setPixel(cx + dx, cy + dy, color);
        }
      }
    }
  }

  drawCircleOutline(cx, cy, radius, color) {
    const rInt = Math.ceil(radius);
    for (let dy = -rInt; dy <= rInt; dy++) {
      for (let dx = -rInt; dx <= rInt; dx++) {
        const dSq = dx * dx + dy * dy;
        if (dSq <= radius * radius && dSq >= (radius - 1.4) * (radius - 1.4)) {
          this.setPixel(cx + dx, cy + dy, color);
        }
      }
    }
  }

  drawParabolicShockwave(tipX, cy, length, spreadY, color) {
    // Draws a chevron / parabolic sonic shock cone opening backwards (-X)
    for (let dy = -spreadY; dy <= spreadY; dy++) {
      const frac = Math.abs(dy) / spreadY;
      const dx = Math.round(frac * frac * length);
      this.setPixel(tipX - dx, cy + dy, color);
      this.setPixel(tipX - dx - 1, cy + dy, [color[0], color[1], color[2], Math.round(color[3] * 0.6)]);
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
  }
}

const WIDTH = 384;
const HEIGHT = 64;
const canvas = new PixelCanvas(WIDTH, HEIGHT);

// Palette constants
const STEEL_BLACK = [15, 23, 42, 255];
const STEEL_DARK = [71, 85, 105, 255];
const STEEL_MID = [148, 163, 184, 255];
const STEEL_LIGHT = [226, 232, 240, 255];
const STEEL_WHITE = [255, 255, 255, 255];

const AERO_TEAL = [13, 148, 136, 255];
const AERO_CYAN = [20, 184, 166, 255];
const AERO_LIGHT = [94, 234, 212, 255];

const SONIC_CYAN = [56, 189, 248, 220];
const SONIC_LIGHT = [186, 230, 253, 200];
const SONIC_WHITE = [255, 255, 255, 240];

const KINETIC_GOLD = [245, 158, 11, 240];
const KINETIC_YELLOW = [254, 240, 138, 255];

// Helper to draw a heavy armor-piercing sniper bolt
function drawSniperBolt(headX, cy, length) {
  const tailX = headX - length;

  // Steel shaft (2 px thick)
  canvas.drawLine(tailX, cy, headX - 5, cy, STEEL_LIGHT);
  canvas.drawLine(tailX, cy + 1, headX - 5, cy + 1, STEEL_DARK);

  // Aerodynamic fins at tail
  canvas.setPixel(tailX + 1, cy - 2, AERO_LIGHT);
  canvas.setPixel(tailX + 2, cy - 1, AERO_CYAN);
  canvas.setPixel(tailX, cy - 1, AERO_TEAL);
  canvas.setPixel(tailX + 1, cy + 3, AERO_LIGHT);
  canvas.setPixel(tailX + 2, cy + 2, AERO_CYAN);
  canvas.setPixel(tailX, cy + 2, AERO_TEAL);

  // Armor-piercing broadhead tip
  canvas.drawRect(headX - 5, cy - 1, 3, 3, STEEL_MID);
  canvas.drawRect(headX - 2, cy, 2, 2, STEEL_LIGHT);
  canvas.setPixel(headX, cy, STEEL_WHITE);
  canvas.setPixel(headX, cy + 1, STEEL_WHITE);
}

// Frame 0: Bow release / muzzle blast! Concentrated pressure cone, bolt breaking free
function renderFrame0(ox) {
  const cy = 32;
  const blastX = ox + 14;

  // Concentrated muzzle pressure ring
  canvas.drawCircleOutline(blastX, cy, 7, SONIC_LIGHT);
  canvas.drawCircleFilled(blastX, cy, 4, [255, 255, 255, 200]);
  canvas.drawCircleFilled(blastX, cy, 2, STEEL_WHITE);

  // Arrow emerging from flash
  drawSniperBolt(blastX + 14, cy, 18);

  // Initial sonic cone shockwave
  canvas.drawParabolicShockwave(blastX + 14, cy, 10, 8, SONIC_CYAN);

  // Kinetic flash sparkles
  canvas.drawSparkle(blastX, cy, 3, STEEL_WHITE, KINETIC_YELLOW);
  canvas.setPixel(blastX + 5, cy - 6, KINETIC_GOLD);
  canvas.setPixel(blastX + 5, cy + 7, KINETIC_GOLD);
}

// Frame 1: Hypersonic acceleration! Sonic boom cone expanding, vacuum trails
function renderFrame1(ox) {
  const cy = 32;
  const boltHeadX = ox + 36;

  // Vacuum wake lines behind bolt
  canvas.drawLine(ox + 8, cy - 1, boltHeadX - 22, cy - 1, [255, 255, 255, 120]);
  canvas.drawLine(ox + 6, cy + 2, boltHeadX - 22, cy + 2, [56, 189, 248, 120]);

  // Sonic boom cones
  canvas.drawParabolicShockwave(boltHeadX, cy, 16, 14, SONIC_WHITE);
  canvas.drawParabolicShockwave(boltHeadX - 8, cy, 14, 11, SONIC_CYAN);
  canvas.drawParabolicShockwave(boltHeadX - 16, cy, 12, 8, [56, 189, 248, 140]);

  // Heavy sniper bolt
  drawSniperBolt(boltHeadX, cy, 22);

  // Sharp tip gleam
  canvas.drawSparkle(boltHeadX, cy, 2, STEEL_WHITE, SONIC_LIGHT);
}

// Frame 2: Maximum velocity flight! Double sonic cones, supersonic rings
function renderFrame2(ox) {
  const cy = 32;
  const boltHeadX = ox + 46;

  // Horizontal high-velocity vacuum trail
  canvas.drawLine(ox + 10, cy, boltHeadX - 24, cy, STEEL_WHITE);
  canvas.drawLine(ox + 12, cy - 2, boltHeadX - 20, cy - 2, [186, 230, 253, 140]);
  canvas.drawLine(ox + 12, cy + 3, boltHeadX - 20, cy + 3, [186, 230, 253, 140]);

  // Large parabolic shockwave cone
  canvas.drawParabolicShockwave(boltHeadX, cy, 22, 17, SONIC_WHITE);
  canvas.drawParabolicShockwave(boltHeadX - 10, cy, 18, 13, SONIC_CYAN);
  canvas.drawParabolicShockwave(boltHeadX - 20, cy, 14, 9, [56, 189, 248, 150]);

  // Transonic ring expanding behind
  canvas.drawCircleOutline(ox + 18, cy, 11, [186, 230, 253, 150]);

  // Heavy sniper bolt
  drawSniperBolt(boltHeadX, cy, 24);

  // Piercing head gleam
  canvas.drawSparkle(boltHeadX, cy, 3, STEEL_WHITE, SONIC_LIGHT);
}

// Frame 3: Penetration / Impact shockwave! Bolt impacts/punches target
function renderFrame3(ox) {
  const cy = 32;
  const impactX = ox + 48;

  // Impact flash starburst & shockwave ring
  canvas.drawCircleOutline(impactX, cy, 14, KINETIC_GOLD);
  canvas.drawCircleOutline(impactX, cy, 10, SONIC_WHITE);
  canvas.drawCircleFilled(impactX, cy, 6, [255, 255, 255, 220]);
  canvas.drawCircleFilled(impactX, cy, 3, STEEL_WHITE);

  // Bolt punching through center
  drawSniperBolt(impactX + 4, cy, 24);

  // Exploding kinetic shrapnel sparks
  const sparks = [
    { dx: -10, dy: -10, c: STEEL_WHITE },
    { dx: -12, dy: 9, c: STEEL_WHITE },
    { dx: 6, dy: -11, c: KINETIC_YELLOW },
    { dx: 7, dy: 10, c: KINETIC_YELLOW },
    { dx: -15, dy: -3, c: KINETIC_GOLD },
    { dx: -14, dy: 4, c: KINETIC_GOLD },
  ];
  sparks.forEach(s => {
    canvas.setPixel(impactX + s.dx, cy + s.dy, s.c);
  });

  // Vacuum wake line behind
  canvas.drawLine(ox + 10, cy, impactX - 14, cy, [186, 230, 253, 160]);
}

// Frame 4: Piercing exit / vacuum collapse! Bolt flies forward, trail implodes
function renderFrame4(ox) {
  const cy = 32;

  // Expanding impact shockwave dispersing
  canvas.drawCircleOutline(ox + 48, cy, 18, [245, 158, 11, 140]);
  canvas.drawCircleOutline(ox + 48, cy, 13, [186, 230, 253, 120]);

  // Vacuum trail collapsing into pulsing ripples
  canvas.drawLine(ox + 16, cy, ox + 42, cy, [255, 255, 255, 180]);
  canvas.drawLine(ox + 20, cy - 3, ox + 38, cy - 3, [56, 189, 248, 110]);
  canvas.drawLine(ox + 20, cy + 4, ox + 38, cy + 4, [56, 189, 248, 110]);

  // Kinetic sparks fading
  canvas.setPixel(ox + 38, cy - 13, KINETIC_GOLD);
  canvas.setPixel(ox + 42, cy + 14, KINETIC_GOLD);
  canvas.setPixel(ox + 55, cy - 8, STEEL_LIGHT);
  canvas.setPixel(ox + 56, cy + 7, STEEL_LIGHT);
}

// Frame 5: Dissipating sonic trail, fading horizontal wind turbulence ripples
function renderFrame5(ox) {
  const cy = 32;

  // Faint residual vacuum smoke trail
  canvas.drawLine(ox + 20, cy, ox + 46, cy, [186, 230, 253, 90]);
  canvas.drawLine(ox + 26, cy - 2, ox + 40, cy - 2, [56, 189, 248, 60]);
  canvas.drawLine(ox + 26, cy + 3, ox + 40, cy + 3, [56, 189, 248, 60]);

  // Last kinetic spark motes
  canvas.setPixel(ox + 34, cy - 6, [254, 240, 138, 100]);
  canvas.setPixel(ox + 44, cy + 7, [254, 240, 138, 100]);
}

// Render frames 0 to 5
renderFrame0(0 * 64);
renderFrame1(1 * 64);
renderFrame2(2 * 64);
renderFrame3(3 * 64);
renderFrame4(4 * 64);
renderFrame5(5 * 64);

// Paths
const assetDir = path.resolve('public/assets/skills/hunter');
const textureDir = path.resolve('public/textures/skills/hunter');

fs.mkdirSync(assetDir, { recursive: true });
fs.mkdirSync(textureDir, { recursive: true });

const assetPath = path.join(assetDir, 'snipe.png');
const texturePath = path.join(textureDir, 'snipe.png');

const pngBuffer = createPNG(WIDTH, HEIGHT, (x, y) => canvas.getPixel(x, y));
fs.writeFileSync(assetPath, pngBuffer);
fs.writeFileSync(texturePath, pngBuffer);

console.log(`Successfully generated Snipe spritesheet:`);
console.log(`- Asset: ${assetPath} (${pngBuffer.length} bytes)`);
console.log(`- Texture: ${texturePath} (${pngBuffer.length} bytes)`);
