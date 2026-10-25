import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

function createPNG(width, height, getPixel) {
  const rowSize = 1 + width * 4;
  const raw = Buffer.alloc(rowSize * height);
  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowSize;
    raw[rowOffset] = 0; // Filter None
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
        if (dSq <= radius * radius && dSq >= (radius - 1.5) * (radius - 1.5)) {
          this.setPixel(cx + dx, cy + dy, color);
        }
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
  }
}

const WIDTH = 384;
const HEIGHT = 64;
const canvas = new PixelCanvas(WIDTH, HEIGHT);

// Palette constants
const TRAP_DARK = [30, 41, 59, 255];
const TRAP_IRON = [71, 85, 105, 255];
const TRAP_STEEL = [148, 163, 184, 255];
const TRAP_TEETH = [241, 245, 249, 255];
const BRASS_DARK = [180, 83, 9, 255];
const BRASS_LIGHT = [252, 211, 77, 255];

const VIAL_RED = [185, 28, 28, 255];
const VIAL_CORE = [239, 68, 68, 255];
const VIAL_HIGHLIGHT = [254, 240, 138, 255];

const FIRE_WHITE = [255, 255, 255, 255];
const FIRE_YELLOW = [254, 240, 138, 255];
const FIRE_AMBER = [251, 191, 36, 255];
const FIRE_ORANGE = [249, 115, 22, 255];
const FIRE_RED = [220, 38, 38, 255];
const FIRE_CRIMSON = [153, 27, 27, 255];

const SMOKE_DARK = [31, 41, 55, 220];
const SMOKE_GREY = [75, 85, 99, 180];
const SMOKE_LIGHT = [156, 163, 175, 130];
const SHADOW_GROUND = [15, 23, 42, 110];

function drawTrapBase(ox, cx, cy, jawsOpen) {
  // Ground shadow
  canvas.drawRect(ox + cx - 9, cy + 5, 18, 3, SHADOW_GROUND);
  canvas.drawRect(ox + cx - 7, cy + 4, 14, 4, SHADOW_GROUND);

  // Base plates (iron metal)
  canvas.drawRect(ox + cx - 8, cy + 2, 16, 3, TRAP_DARK);
  canvas.drawRect(ox + cx - 7, cy + 2, 14, 2, TRAP_IRON);
  canvas.drawRect(ox + cx - 5, cy + 3, 10, 1, TRAP_STEEL);

  // Brass mechanism
  canvas.drawRect(ox + cx - 2, cy + 1, 4, 3, BRASS_DARK);
  canvas.drawRect(ox + cx - 1, cy + 2, 2, 1, BRASS_LIGHT);

  if (jawsOpen) {
    // Open jaws
    canvas.drawRect(ox + cx - 10, cy - 1, 3, 4, TRAP_DARK);
    canvas.drawRect(ox + cx - 9, cy - 1, 2, 3, TRAP_IRON);
    canvas.setPixel(ox + cx - 9, cy - 3, TRAP_TEETH);
    canvas.setPixel(ox + cx - 7, cy - 2, TRAP_TEETH);
    canvas.setPixel(ox + cx - 5, cy - 1, TRAP_TEETH);

    canvas.drawRect(ox + cx + 7, cy - 1, 3, 4, TRAP_DARK);
    canvas.drawRect(ox + cx + 7, cy - 1, 2, 3, TRAP_IRON);
    canvas.setPixel(ox + cx + 8, cy - 3, TRAP_TEETH);
    canvas.setPixel(ox + cx + 6, cy - 2, TRAP_TEETH);
    canvas.setPixel(ox + cx + 4, cy - 1, TRAP_TEETH);
  } else {
    // Snapped jaws
    canvas.drawRect(ox + cx - 6, cy - 2, 12, 4, TRAP_DARK);
    canvas.drawRect(ox + cx - 5, cy - 1, 10, 2, TRAP_IRON);
    canvas.setPixel(ox + cx - 4, cy - 3, TRAP_TEETH);
    canvas.setPixel(ox + cx - 2, cy - 3, TRAP_TEETH);
    canvas.setPixel(ox + cx, cy - 3, TRAP_TEETH);
    canvas.setPixel(ox + cx + 2, cy - 3, TRAP_TEETH);
    canvas.setPixel(ox + cx + 4, cy - 3, TRAP_TEETH);
  }

  // Central explosive vial
  canvas.drawRect(ox + cx - 2, cy - 1, 4, 3, VIAL_RED);
  canvas.drawRect(ox + cx - 1, cy, 2, 2, VIAL_CORE);
  canvas.setPixel(ox + cx, cy, VIAL_HIGHLIGHT);
}

// Frame 0: Placed trap, armed on ground, ticking spark
function renderFrame0(ox) {
  const cx = 32;
  const cy = 40;
  drawTrapBase(ox, cx, cy, true);

  // Tiny ticking spark
  canvas.setPixel(ox + cx, cy - 3, FIRE_AMBER);
  canvas.setPixel(ox + cx + 1, cy - 4, FIRE_YELLOW);

  // Small ground pebbles
  canvas.setPixel(ox + cx - 11, cy + 4, [120, 113, 108, 180]);
  canvas.setPixel(ox + cx + 12, cy + 5, [168, 162, 158, 180]);
}

// Frame 1: Triggered! Warning circle pulse, snapped jaws, fuse flare
function renderFrame1(ox) {
  const cx = 32;
  const cy = 40;

  // Warning pulse ground rings
  canvas.drawCircleOutline(ox + cx, cy + 3, 15, [239, 68, 68, 100]);
  canvas.drawCircleOutline(ox + cx, cy + 3, 12, FIRE_RED);
  canvas.drawCircleOutline(ox + cx, cy + 3, 8, FIRE_ORANGE);

  // Closed jaws
  drawTrapBase(ox, cx, cy, false);

  // Fierce ignition core
  canvas.drawCircleFilled(ox + cx, cy, 3, FIRE_RED);
  canvas.drawCircleFilled(ox + cx, cy, 2, FIRE_ORANGE);
  canvas.drawCircleFilled(ox + cx, cy, 1, FIRE_YELLOW);

  // Sparks popping
  canvas.drawSparkle(ox + cx - 3, cy - 6, 2, FIRE_WHITE, FIRE_YELLOW);
  canvas.drawSparkle(ox + cx + 4, cy - 5, 1, FIRE_YELLOW, FIRE_ORANGE);
}

// Frame 2: Blast eruption! Fiery shockwave ring, exploding shrapnel
function renderFrame2(ox) {
  const cx = 32;
  const cy = 36;

  // Expanding fiery shockwave ring
  canvas.drawCircleOutline(ox + cx, cy + 4, 18, FIRE_CRIMSON);
  canvas.drawCircleOutline(ox + cx, cy + 4, 16, FIRE_ORANGE);
  canvas.drawCircleOutline(ox + cx, cy + 4, 14, FIRE_AMBER);

  // Inner eruption fireball
  canvas.drawCircleFilled(ox + cx, cy, 9, FIRE_RED);
  canvas.drawCircleFilled(ox + cx, cy, 7, FIRE_ORANGE);
  canvas.drawCircleFilled(ox + cx, cy, 5, FIRE_AMBER);
  canvas.drawCircleFilled(ox + cx, cy, 3, FIRE_YELLOW);
  canvas.drawCircleFilled(ox + cx, cy, 1, FIRE_WHITE);

  // Shrapnel sparks flying
  const shrapnel = [
    { dx: -12, dy: -11, c: FIRE_YELLOW },
    { dx: 11, dy: -12, c: FIRE_YELLOW },
    { dx: -14, dy: 2, c: FIRE_ORANGE },
    { dx: 13, dy: 1, c: FIRE_ORANGE },
    { dx: -7, dy: -15, c: FIRE_RED },
    { dx: 6, dy: -16, c: FIRE_RED },
    { dx: -15, dy: -5, c: TRAP_DARK },
    { dx: 14, dy: -6, c: TRAP_DARK },
  ];
  shrapnel.forEach(s => {
    canvas.setPixel(ox + cx + s.dx, cy + s.dy, s.c);
    canvas.setPixel(ox + cx + Math.floor(s.dx * 0.8), cy + Math.floor(s.dy * 0.8), FIRE_RED);
  });

  // Scorch crater forming
  canvas.drawRect(ox + cx - 8, cy + 8, 16, 3, [30, 41, 59, 200]);
}

// Frame 3: Peak explosion fire cloud & fireball!
function renderFrame3(ox) {
  const cx = 32;
  const cy = 32;

  // Outer smoke billowing perimeter
  canvas.drawCircleFilled(ox + cx - 8, cy - 6, 8, SMOKE_DARK);
  canvas.drawCircleFilled(ox + cx + 8, cy - 6, 8, SMOKE_DARK);
  canvas.drawCircleFilled(ox + cx, cy - 9, 8, SMOKE_GREY);
  canvas.drawCircleFilled(ox + cx - 9, cy + 3, 7, SMOKE_GREY);
  canvas.drawCircleFilled(ox + cx + 9, cy + 3, 7, SMOKE_GREY);

  // Intense fire cloud core
  canvas.drawCircleFilled(ox + cx - 4, cy - 3, 7, FIRE_RED);
  canvas.drawCircleFilled(ox + cx + 4, cy - 3, 7, FIRE_RED);
  canvas.drawCircleFilled(ox + cx, cy + 1, 8, FIRE_ORANGE);
  canvas.drawCircleFilled(ox + cx - 2, cy - 2, 5, FIRE_AMBER);
  canvas.drawCircleFilled(ox + cx + 2, cy - 1, 5, FIRE_AMBER);
  canvas.drawCircleFilled(ox + cx, cy - 2, 3, FIRE_YELLOW);
  canvas.drawCircleFilled(ox + cx, cy - 2, 1, FIRE_WHITE);

  // Flying embers
  const embers = [
    { dx: -16, dy: -9, c: FIRE_ORANGE },
    { dx: 15, dy: -10, c: FIRE_ORANGE },
    { dx: -13, dy: -16, c: FIRE_RED },
    { dx: 12, dy: -17, c: FIRE_YELLOW },
    { dx: 0, dy: -18, c: FIRE_YELLOW },
    { dx: -17, dy: 1, c: FIRE_ORANGE },
    { dx: 16, dy: 2, c: FIRE_ORANGE },
  ];
  embers.forEach(e => {
    canvas.setPixel(ox + cx + e.dx, cy + e.dy, e.c);
  });

  // Blackened ground blast crater
  canvas.drawRect(ox + cx - 11, cy + 12, 22, 3, [15, 23, 42, 220]);
  canvas.drawRect(ox + cx - 8, cy + 13, 16, 2, [30, 41, 59, 240]);
}

// Frame 4: Fire dissipating into billowing smoke & crater
function renderFrame4(ox) {
  const cx = 32;
  const cy = 31;

  // Expanding charcoal smoke cloud
  canvas.drawCircleFilled(ox + cx - 6, cy - 7, 7, SMOKE_DARK);
  canvas.drawCircleFilled(ox + cx + 7, cy - 6, 7, SMOKE_GREY);
  canvas.drawCircleFilled(ox + cx, cy - 9, 6, SMOKE_GREY);
  canvas.drawCircleFilled(ox + cx - 6, cy + 2, 6, SMOKE_DARK);
  canvas.drawCircleFilled(ox + cx + 6, cy + 2, 6, [31, 41, 55, 160]);

  // Residual glowing fire pocket inside smoke
  canvas.drawCircleFilled(ox + cx, cy - 2, 4, FIRE_CRIMSON);
  canvas.drawCircleFilled(ox + cx, cy - 2, 2, FIRE_ORANGE);
  canvas.drawCircleFilled(ox + cx, cy - 2, 1, FIRE_AMBER);

  // Rising embers
  canvas.setPixel(ox + cx - 10, cy - 15, FIRE_ORANGE);
  canvas.setPixel(ox + cx + 8, cy - 16, FIRE_YELLOW);
  canvas.setPixel(ox + cx - 2, cy - 17, FIRE_RED);
  canvas.setPixel(ox + cx + 11, cy - 11, FIRE_AMBER);

  // Ground crater with smoking crack
  canvas.drawRect(ox + cx - 11, cy + 13, 22, 3, [15, 23, 42, 200]);
  canvas.drawRect(ox + cx - 6, cy + 14, 12, 2, [24, 24, 27, 220]);
  canvas.setPixel(ox + cx - 2, cy + 14, FIRE_RED);
  canvas.setPixel(ox + cx + 3, cy + 14, FIRE_ORANGE);
}

// Frame 5: Fading wisps of smoke, cooling ember crater
function renderFrame5(ox) {
  const cx = 32;
  const cy = 30;

  // Thin wisps of fading smoke
  canvas.drawCircleFilled(ox + cx - 4, cy - 8, 4, [75, 85, 99, 110]);
  canvas.drawCircleFilled(ox + cx + 4, cy - 11, 3, [107, 114, 128, 90]);
  canvas.drawCircleFilled(ox + cx + 1, cy - 14, 2, [156, 163, 175, 60]);

  // Dying embers
  canvas.setPixel(ox + cx - 5, cy - 13, [234, 88, 12, 150]);
  canvas.setPixel(ox + cx + 6, cy - 16, [251, 191, 36, 120]);

  // Residual ground scorch mark
  canvas.drawRect(ox + cx - 9, cy + 14, 18, 2, [15, 23, 42, 110]);
  canvas.drawRect(ox + cx - 5, cy + 14, 10, 2, [24, 24, 27, 150]);
  canvas.setPixel(ox + cx - 1, cy + 14, [185, 28, 28, 130]);
}

// Render frames 0 through 5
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

const assetPath = path.join(assetDir, 'explosive_trap.png');
const texturePath = path.join(textureDir, 'explosive_trap.png');

const pngBuffer = createPNG(WIDTH, HEIGHT, (x, y) => canvas.getPixel(x, y));
fs.writeFileSync(assetPath, pngBuffer);
fs.writeFileSync(texturePath, pngBuffer);

console.log(`Successfully generated Explosive Trap spritesheet:`);
console.log(`- Asset: ${assetPath} (${pngBuffer.length} bytes)`);
console.log(`- Texture: ${texturePath} (${pngBuffer.length} bytes)`);
