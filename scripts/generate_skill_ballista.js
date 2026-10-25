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

  drawEllipseFilled(cx, cy, rx, ry, color) {
    const rxInt = Math.ceil(rx);
    const ryInt = Math.ceil(ry);
    for (let dy = -ryInt; dy <= ryInt; dy++) {
      for (let dx = -rxInt; dx <= rxInt; dx++) {
        const d = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
        if (d <= 1.0) {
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
const TIMBER_DARK = [69, 26, 3, 255];
const TIMBER_MID = [120, 53, 15, 255];
const TIMBER_LIGHT = [180, 83, 9, 255];
const TIMBER_HIGHLIGHT = [217, 119, 6, 255];

const IRON_DARK = [30, 41, 59, 255];
const IRON_MID = [71, 85, 105, 255];
const IRON_LIGHT = [148, 163, 184, 255];
const STEEL_LIGHT = [203, 213, 225, 255];
const STEEL_WHITE = [255, 255, 255, 255];

const BRASS_DARK = [146, 64, 14, 255];
const BRASS_MID = [217, 119, 6, 255];
const BRASS_LIGHT = [251, 191, 36, 255];

const SIGHT_TEAL_DARK = [4, 120, 87, 255];
const SIGHT_TEAL = [16, 185, 129, 255];
const SIGHT_TEAL_BRIGHT = [52, 211, 153, 255];

const CORD_WHITE = [241, 245, 249, 255];
const DUST_CLOD = [120, 113, 108, 180];
const SMOKE_PUFF = [203, 213, 225, 180];
const SHADOW_GROUND = [15, 23, 42, 110];

// Draw the ballista tripod base and central mount
function drawTripodBase(cx, groundY, unfoldedRatio) {
  // Shadow
  canvas.drawEllipseFilled(cx, groundY + 3, Math.round(14 * unfoldedRatio), 4, SHADOW_GROUND);

  // Left leg
  const leftFootX = cx - Math.round(12 * unfoldedRatio);
  canvas.drawLine(leftFootX, groundY + 2, cx - 2, groundY - 10, TIMBER_MID);
  canvas.drawLine(leftFootX - 1, groundY + 2, cx - 3, groundY - 10, TIMBER_DARK);
  // Iron shoe on left foot
  canvas.drawRect(leftFootX - 1, groundY + 1, 3, 2, IRON_DARK);

  // Right leg
  const rightFootX = cx + Math.round(12 * unfoldedRatio);
  canvas.drawLine(rightFootX, groundY + 2, cx + 2, groundY - 10, TIMBER_MID);
  canvas.drawLine(rightFootX + 1, groundY + 2, cx + 3, groundY - 10, TIMBER_DARK);
  // Iron shoe on right foot
  canvas.drawRect(rightFootX - 1, groundY + 1, 3, 2, IRON_DARK);

  // Center rear leg
  canvas.drawLine(cx, groundY + 4, cx, groundY - 10, TIMBER_DARK);
  canvas.drawRect(cx - 1, groundY + 3, 2, 2, IRON_DARK);

  // Central swivel mount (vertical post + brass gear ring)
  canvas.drawRect(cx - 3, groundY - 12, 6, 4, IRON_DARK);
  canvas.drawRect(cx - 2, groundY - 11, 4, 3, BRASS_MID);
  canvas.setPixel(cx, groundY - 10, BRASS_LIGHT);
}

// Draw the ballista crossbow assembly (turret head, limbs, bowstring, bolt)
function drawTurretHead(cx, cy, limbRecoil, hasBolt, bowstringTension) {
  // Main guide rail / stock (facing right, +X)
  canvas.drawRect(cx - 6, cy - 2, 18, 5, TIMBER_MID);
  canvas.drawRect(cx - 5, cy - 1, 16, 3, TIMBER_LIGHT);
  canvas.drawLine(cx - 6, cy + 3, cx + 12, cy + 3, TIMBER_DARK);
  // Top flight groove
  canvas.drawLine(cx - 4, cy, cx + 11, cy, IRON_DARK);

  // Brass gear ratchet box at rear
  canvas.drawRect(cx - 8, cy - 3, 4, 6, BRASS_DARK);
  canvas.drawRect(cx - 7, cy - 2, 3, 4, BRASS_MID);
  canvas.setPixel(cx - 6, cy - 1, BRASS_LIGHT);

  // Crossbow prods / steel limbs
  // Normal span: reaches out to cx + 2, curves up to (cy - 12) and down to (cy + 12)
  // When cocked / recoiled, tips pull back (-X)
  const tipX = cx + 2 - Math.round(limbRecoil * 4);
  const limbSpan = 12;

  // Upper limb
  canvas.drawLine(cx + 4, cy - 1, tipX, cy - limbSpan, IRON_MID);
  canvas.drawLine(cx + 3, cy - 1, tipX - 1, cy - limbSpan, IRON_DARK);
  canvas.setPixel(tipX, cy - limbSpan, IRON_LIGHT);

  // Lower limb
  canvas.drawLine(cx + 4, cy + 1, tipX, cy + limbSpan, IRON_MID);
  canvas.drawLine(cx + 3, cy + 1, tipX - 1, cy + limbSpan, IRON_DARK);
  canvas.setPixel(tipX, cy + limbSpan, IRON_LIGHT);

  // Bowstring
  // Attached at limb tips (tipX, cy - limbSpan) and (tipX, cy + limbSpan)
  // Drawn back to nockX depending on tension (0: resting at cx + 4, 1: pulled back to cx - 4)
  const nockX = Math.round((cx + 4) * (1 - bowstringTension) + (cx - 4) * bowstringTension);
  canvas.drawLine(tipX, cy - limbSpan, nockX, cy, CORD_WHITE);
  canvas.drawLine(tipX, cy + limbSpan, nockX, cy, CORD_WHITE);

  // Heavy bolt if loaded
  if (hasBolt) {
    canvas.drawLine(nockX, cy, cx + 15, cy, STEEL_LIGHT);
    canvas.drawLine(nockX, cy + 1, cx + 14, cy + 1, IRON_MID);
    // Broadhead
    canvas.drawRect(cx + 15, cy - 1, 3, 3, IRON_LIGHT);
    canvas.setPixel(cx + 18, cy, STEEL_WHITE);
    // Green fletching
    canvas.setPixel(nockX + 2, cy - 1, SIGHT_TEAL);
    canvas.setPixel(nockX + 2, cy + 1, SIGHT_TEAL);
  }

  // Targeting sight optic lens on top
  canvas.drawRect(cx - 1, cy - 5, 4, 3, IRON_DARK);
  canvas.setPixel(cx, cy - 4, SIGHT_TEAL);
  canvas.setPixel(cx + 1, cy - 4, SIGHT_TEAL_BRIGHT);
}

// Frame 0: Deployment / tripod unfolding onto ground with dust clods
function renderFrame0(ox) {
  const cx = ox + 32;
  const groundY = 44;
  const cy = groundY - 14;

  // Unfolding tripod legs (~60% open)
  drawTripodBase(cx, groundY, 0.6);

  // Partial turret assembly
  drawTurretHead(cx, cy, 0.0, false, 0.0);

  // Ground dust puffs
  canvas.drawCircleFilled(cx - 8, groundY + 2, 3, DUST_CLOD);
  canvas.drawCircleFilled(cx + 8, groundY + 2, 3, DUST_CLOD);
  canvas.setPixel(cx - 10, groundY + 3, [168, 162, 158, 220]);
  canvas.setPixel(cx + 10, groundY + 3, [168, 162, 158, 220]);
}

// Frame 1: Crossbow assembly & bowstring pull! Dual curved limbs open, gears whirl
function renderFrame1(ox) {
  const cx = ox + 32;
  const groundY = 44;
  const cy = groundY - 14;

  // Tripod fully locked down (100%)
  drawTripodBase(cx, groundY, 1.0);

  // Winding mechanism pulling bowstring halfway back
  drawTurretHead(cx, cy, 0.5, false, 0.5);

  // Brass gear spark from winch
  canvas.drawSparkle(cx - 7, cy - 1, 1, BRASS_LIGHT, BRASS_MID);
}

// Frame 2: Loaded & Target Lock! Heavy bolt seated, optic laser lens glints
function renderFrame2(ox) {
  const cx = ox + 32;
  const groundY = 44;
  const cy = groundY - 14;

  drawTripodBase(cx, groundY, 1.0);

  // Bowstring fully cocked back, heavy bolt loaded!
  drawTurretHead(cx, cy, 1.0, true, 1.0);

  // Sight optic lock-on glint
  canvas.drawSparkle(cx + 1, cy - 4, 2, STEEL_WHITE, SIGHT_TEAL_BRIGHT);

  // Laser aiming beam dotted line (+X)
  canvas.setPixel(cx + 22, cy, [52, 211, 153, 160]);
  canvas.setPixel(cx + 25, cy, [52, 211, 153, 160]);
  canvas.setPixel(cx + 28, cy, [52, 211, 153, 160]);
}

// Frame 3: FIRE! Bowstring snaps forward, massive bolt launched, muzzle blast!
function renderFrame3(ox) {
  const cx = ox + 32;
  const groundY = 44;
  const cy = groundY - 14;

  drawTripodBase(cx, groundY, 1.0);

  // Recoil! Bowstring released (slack at front), limbs vibrating
  drawTurretHead(cx, cy, -0.3, false, 0.0);

  // Launched bolt streaking forward (+X)
  const boltX = cx + 22;
  canvas.drawLine(boltX - 10, cy, boltX + 6, cy, STEEL_LIGHT);
  canvas.drawLine(boltX - 10, cy + 1, boltX + 5, cy + 1, IRON_MID);
  canvas.drawRect(cx + 28, cy - 1, 3, 3, STEEL_WHITE);
  canvas.drawSparkle(cx + 30, cy, 2, STEEL_WHITE, [251, 191, 36, 255]);

  // Muzzle wind shockwave & smoke burst
  canvas.drawCircleFilled(cx + 14, cy, 4, SMOKE_PUFF);
  canvas.drawCircleFilled(cx + 16, cy - 3, 3, [241, 245, 249, 200]);
  canvas.drawCircleFilled(cx + 16, cy + 3, 3, [241, 245, 249, 200]);
  canvas.drawSparkle(cx + 15, cy, 1, STEEL_WHITE, BRASS_LIGHT);
}

// Frame 4: Recoil & Reload cycle! Limbs spring forward, new bolt feeds into track
function renderFrame4(ox) {
  const cx = ox + 32;
  const groundY = 44;
  const cy = groundY - 14;

  drawTripodBase(cx, groundY, 1.0);

  // Reloading: limbs settling, winch winding new string
  drawTurretHead(cx, cy, 0.4, true, 0.4);

  // Dissipating muzzle smoke puffs floating away
  canvas.drawCircleFilled(cx + 20, cy - 4, 3, [203, 213, 225, 120]);
  canvas.drawCircleFilled(cx + 25, cy + 2, 2, [203, 213, 225, 80]);

  // Gear click spark
  canvas.setPixel(cx - 6, cy - 2, BRASS_LIGHT);
}

// Frame 5: Armed Idle / Vigilant loop! Ballista fully cocked, ready for next target
function renderFrame5(ox) {
  const cx = ox + 32;
  const groundY = 44;
  const cy = groundY - 14;

  drawTripodBase(cx, groundY, 1.0);

  // Armed state: bolt loaded, cocked, vigilant
  drawTurretHead(cx, cy, 0.9, true, 0.9);

  // Optic lens idle glow
  canvas.setPixel(cx + 1, cy - 4, SIGHT_TEAL_BRIGHT);
  canvas.setPixel(cx + 2, cy - 4, SIGHT_TEAL);

  // Tiny ground pebble
  canvas.setPixel(cx - 13, groundY + 3, DUST_CLOD);
  canvas.setPixel(cx + 14, groundY + 3, DUST_CLOD);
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

const assetPath = path.join(assetDir, 'ballista.png');
const texturePath = path.join(textureDir, 'ballista.png');

const pngBuffer = createPNG(WIDTH, HEIGHT, (x, y) => canvas.getPixel(x, y));
fs.writeFileSync(assetPath, pngBuffer);
fs.writeFileSync(texturePath, pngBuffer);

console.log(`Successfully generated Ballista spritesheet:`);
console.log(`- Asset: ${assetPath} (${pngBuffer.length} bytes)`);
console.log(`- Texture: ${texturePath} (${pngBuffer.length} bytes)`);
