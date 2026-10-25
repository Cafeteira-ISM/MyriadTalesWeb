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

  /**
   * Draws a smooth crescent blade arc band with zero blur pixel art styling.
   * angleStart and angleEnd in radians.
   * maxThickness is the thickness in pixels at the apex.
   */
  drawCrescentBlade(cx, cy, radius, angleStart, angleEnd, maxThickness, palette, outlineColor) {
    const angleRange = angleEnd - angleStart;
    const steps = Math.max(120, Math.round(radius * Math.abs(angleRange) * 5));

    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const angle = angleStart + t * angleRange;
      const sinT = Math.sin(t * Math.PI);
      const thickness = Math.max(1, Math.round(maxThickness * Math.pow(sinT, 0.65)));

      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);

      // Draw each layer of the crescent cross-section
      const halfThick = thickness / 2;
      for (let offset = -halfThick; offset <= halfThick; offset++) {
        const curR = radius + offset;
        const px = Math.round(cx + curR * cosA);
        const py = Math.round(cy + curR * sinA);

        const normDist = (offset + halfThick) / (thickness || 1); // 0 (inner) to 1 (outer)

        let col;
        if (normDist > 0.85) {
          col = palette.outer || palette.core;
        } else if (normDist > 0.5) {
          col = palette.core;
        } else if (normDist > 0.2) {
          col = palette.inner;
        } else {
          col = palette.trailing;
        }

        this.setPixel(px, py, col);
      }

      // Outline at outer and inner rims
      if (outlineColor && outlineColor[3] > 0) {
        const outR = radius + halfThick + 1;
        const inR = radius - halfThick - 1;
        if (sinT > 0.15) {
          this.setPixel(Math.round(cx + outR * cosA), Math.round(cy + outR * sinA), outlineColor);
          this.setPixel(Math.round(cx + inR * cosA), Math.round(cy + inR * sinA), outlineColor);
        }
      }
    }
  }

  /**
   * Draws a detached thin air cutter / shock wave arc
   */
  drawAirWave(cx, cy, radius, angleStart, angleEnd, color, step = 0.02) {
    for (let a = angleStart; a <= angleEnd; a += step) {
      const px = Math.round(cx + radius * Math.cos(a));
      const py = Math.round(cy + radius * Math.sin(a));
      this.setPixel(px, py, color);
    }
  }

  /**
   * Draws dashed air cutter arc
   */
  drawDashedAirWave(cx, cy, radius, angleStart, angleEnd, color, dashLen = 4, gapLen = 3) {
    const angleRange = angleEnd - angleStart;
    const totalSteps = Math.round(radius * angleRange * 3);
    let counter = 0;
    let drawing = true;

    for (let s = 0; s <= totalSteps; s++) {
      const angle = angleStart + (s / totalSteps) * angleRange;
      if (drawing) {
        const px = Math.round(cx + radius * Math.cos(angle));
        const py = Math.round(cy + radius * Math.sin(angle));
        this.setPixel(px, py, color);
      }
      counter++;
      if (drawing && counter >= dashLen) {
        drawing = false;
        counter = 0;
      } else if (!drawing && counter >= gapLen) {
        drawing = true;
        counter = 0;
      }
    }
  }
}

/**
 * Generates the full 384x64 pixel art spritesheet for Cleave (6 frames of 64x64).
 */
export function generateCleaveSpritesheet() {
  const FRAME_WIDTH = 64;
  const FRAME_HEIGHT = 64;
  const FRAME_COUNT = 6;
  const SHEET_WIDTH = FRAME_WIDTH * FRAME_COUNT; // 384 px
  const SHEET_HEIGHT = FRAME_HEIGHT; // 64 px

  const canvas = new PixelCanvas(SHEET_WIDTH, SHEET_HEIGHT);

  // Palettes (16-bit Crisp Pixel Art)
  const WHITE_CORE = [255, 255, 255, 255];
  const BRIGHT_GOLD = [254, 240, 138, 255]; // #fef08a
  const AMBER_GOLD = [250, 204, 21, 255];  // #facc15
  const ORANGE_BURST = [249, 115, 22, 255]; // #f97316
  const FIERY_ORANGE = [234, 88, 12, 255];  // #ea580c
  const DEEP_EMBER = [185, 28, 28, 240];    // #b91c1c
  const STEEL_BRIGHT = [241, 245, 249, 255];// #f1f5f9
  const STEEL_MID = [203, 213, 225, 220];   // #cbd5e1
  const STEEL_DARK = [148, 163, 184, 180];  // #94a3b8
  const SLATE_SHADOW = [71, 85, 105, 140];  // #475569
  const OUTLINE_DARK = [15, 23, 42, 220];   // #0f172a
  const OUTLINE_FAINT = [30, 41, 59, 140];

  // Helper for pseudo-random deterministic sparks per frame
  function seededRandom(seed) {
    let s = seed;
    return function() {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
  }

  // FRAME 0: Windup & Razor Start (x: 0..63)
  // Initiation of swing: blade enters from top/rear (-85 deg) to -20 deg.
  {
    const fx = 0;
    const cx = fx + 18;
    const cy = 32;
    const R = 28;

    // Swift initial crescent
    canvas.drawCrescentBlade(
      cx, cy, R,
      -Math.PI * 0.47, -Math.PI * 0.12,
      4.5,
      {
        outer: BRIGHT_GOLD,
        core: WHITE_CORE,
        inner: STEEL_BRIGHT,
        trailing: STEEL_DARK
      },
      OUTLINE_DARK
    );

    // Tip sparkle at cutting edge (-0.12 PI)
    const tipA = -Math.PI * 0.12;
    const tipX = Math.round(cx + R * Math.cos(tipA));
    const tipY = Math.round(cy + R * Math.sin(tipA));
    canvas.drawSparkle(tipX, tipY, 2, WHITE_CORE, BRIGHT_GOLD);

    // 4 early sparks from friction
    canvas.setPixel(tipX + 2, tipY - 1, AMBER_GOLD);
    canvas.setPixel(tipX + 4, tipY - 2, FIERY_ORANGE);
    canvas.setPixel(tipX + 1, tipY + 2, BRIGHT_GOLD);
    canvas.setPixel(tipX + 3, tipY + 4, ORANGE_BURST);

    // Pre-cut faint air ripple
    canvas.drawAirWave(cx, cy, R + 3, -Math.PI * 0.38, -Math.PI * 0.08, [241, 245, 249, 130]);
  }

  // FRAME 1: High-Velocity Cleave Sweep (x: 64..127)
  // Explosive swing covering -90 deg down to +40 deg (~130 degrees of the 180 frontal cone)
  {
    const fx = 64;
    const cx = fx + 18;
    const cy = 32;
    const R = 29;

    // Secondary trailing vacuum arc (behind main blade)
    canvas.drawCrescentBlade(
      cx - 2, cy, R - 3,
      -Math.PI * 0.48, +Math.PI * 0.15,
      3.0,
      {
        outer: STEEL_BRIGHT,
        core: STEEL_MID,
        inner: STEEL_DARK,
        trailing: SLATE_SHADOW
      },
      null
    );

    // Main heavy crescent blade
    canvas.drawCrescentBlade(
      cx, cy, R,
      -Math.PI * 0.50, +Math.PI * 0.22,
      6.5,
      {
        outer: BRIGHT_GOLD,
        core: WHITE_CORE,
        inner: STEEL_BRIGHT,
        trailing: STEEL_DARK
      },
      OUTLINE_DARK
    );

    // Air wave shooting forward
    canvas.drawAirWave(cx + 1, cy, R + 4, -Math.PI * 0.40, +Math.PI * 0.15, [254, 240, 138, 190]);

    // Leading edge flash at ~ +0.22 PI
    const leadA = +Math.PI * 0.22;
    const leadX = Math.round(cx + R * Math.cos(leadA));
    const leadY = Math.round(cy + R * Math.sin(leadA));
    canvas.drawSparkle(leadX, leadY, 3, WHITE_CORE, BRIGHT_GOLD);

    // Friction sparks sprayed forward along the cutting vector
    const rng = seededRandom(101);
    for (let i = 0; i < 12; i++) {
      const a = -Math.PI * 0.4 + rng() * (Math.PI * 0.65);
      const dist = R + 2 + rng() * 10;
      const sx = Math.round(cx + dist * Math.cos(a));
      const sy = Math.round(cy + dist * Math.sin(a));
      const col = rng() > 0.5 ? BRIGHT_GOLD : (rng() > 0.3 ? AMBER_GOLD : FIERY_ORANGE);
      canvas.setPixel(sx, sy, col);
    }
  }

  // FRAME 2: Full 180° Cleave Arc Impact (x: 128..191)
  // The absolute apex: complete 180-degree frontal semicircle (-90 deg to +90 deg)
  {
    const fx = 128;
    const cx = fx + 18;
    const cy = 32;
    const R = 30;

    // Full 180-degree main crescent blade with maximum breadth
    canvas.drawCrescentBlade(
      cx, cy, R,
      -Math.PI * 0.50, +Math.PI * 0.50,
      8.0,
      {
        outer: BRIGHT_GOLD,
        core: WHITE_CORE,
        inner: STEEL_BRIGHT,
        trailing: STEEL_MID
      },
      OUTLINE_DARK
    );

    // Detached supersonic air cutter ahead of apex
    canvas.drawAirWave(cx + 3, cy, R + 3, -Math.PI * 0.44, +Math.PI * 0.44, [255, 255, 255, 230]);
    canvas.drawAirWave(cx + 5, cy, R + 6, -Math.PI * 0.28, +Math.PI * 0.28, [254, 240, 138, 200]);

    // Massive 4-point cross star flash at the center front (x: cx + R, y: cy)
    const apexX = cx + R;
    const apexY = cy;
    canvas.drawSparkle(apexX, apexY, 4, WHITE_CORE, BRIGHT_GOLD);
    canvas.drawSparkle(apexX + 2, apexY, 2, WHITE_CORE, AMBER_GOLD);

    // Secondary glints at extreme top and bottom tips (-90 deg and +90 deg)
    canvas.drawSparkle(cx, cy - R, 2, WHITE_CORE, BRIGHT_GOLD);
    canvas.drawSparkle(cx, cy + R, 2, WHITE_CORE, BRIGHT_GOLD);

    // Ejected sparks in a 180-degree forward spray
    const rng = seededRandom(202);
    for (let i = 0; i < 22; i++) {
      const a = -Math.PI * 0.48 + rng() * (Math.PI * 0.96);
      const dist = R + 4 + rng() * 12;
      const sx = Math.round(cx + dist * Math.cos(a));
      const sy = Math.round(cy + dist * Math.sin(a));
      const rVal = rng();
      const col = rVal > 0.6 ? WHITE_CORE : (rVal > 0.35 ? BRIGHT_GOLD : (rVal > 0.15 ? AMBER_GOLD : FIERY_ORANGE));
      canvas.setPixel(sx, sy, col);
    }
  }

  // FRAME 3: Vacuum Detachment & Sonic Blade (x: 192..255)
  // Blade body swings through, leaving advancing sonic shockwaves and dispersing sparks
  {
    const fx = 192;
    const cx = fx + 22; // advancing forward
    const cy = 32;
    const R = 32;

    // Expanding, thinner crescent blade
    canvas.drawCrescentBlade(
      cx, cy, R,
      -Math.PI * 0.45, +Math.PI * 0.45,
      5.0,
      {
        outer: AMBER_GOLD,
        core: BRIGHT_GOLD,
        inner: STEEL_MID,
        trailing: SLATE_SHADOW
      },
      OUTLINE_FAINT
    );

    // Segmented air cutter waves
    canvas.drawAirWave(cx + 4, cy, R + 4, -Math.PI * 0.35, +Math.PI * 0.35, [254, 240, 138, 180]);
    canvas.drawDashedAirWave(cx + 6, cy, R + 8, -Math.PI * 0.25, +Math.PI * 0.25, [241, 245, 249, 150], 4, 2);

    // Central flash fading into kinetic streak
    canvas.drawSparkle(cx + R, cy, 2, BRIGHT_GOLD, AMBER_GOLD);

    // Cooling sparks traveling outward
    const rng = seededRandom(303);
    for (let i = 0; i < 18; i++) {
      const a = -Math.PI * 0.42 + rng() * (Math.PI * 0.84);
      const dist = R + 6 + rng() * 10;
      const sx = Math.round(cx + dist * Math.cos(a));
      const sy = Math.round(cy + dist * Math.sin(a));
      const rVal = rng();
      const col = rVal > 0.5 ? AMBER_GOLD : (rVal > 0.25 ? FIERY_ORANGE : DEEP_EMBER);
      canvas.setPixel(sx, sy, col);
    }
  }

  // FRAME 4: Wave Fragmentation & Friction Cooling (x: 256..319)
  // Shockwave breaks into thin dashed kinetic arcs, sparks become embers
  {
    const fx = 256;
    const cx = fx + 25;
    const cy = 32;
    const R = 34;

    // Dashed primary arc
    canvas.drawDashedAirWave(cx, cy, R, -Math.PI * 0.38, +Math.PI * 0.38, [250, 204, 21, 160], 5, 3);
    // Outer trailing dissipation line
    canvas.drawDashedAirWave(cx + 3, cy, R + 4, -Math.PI * 0.28, +Math.PI * 0.28, [203, 213, 225, 120], 3, 3);

    // Residual vacuum wisps in the interior
    canvas.drawAirWave(cx - 4, cy, R - 6, -Math.PI * 0.20, +Math.PI * 0.20, [148, 163, 184, 90]);

    // Fading ember specks
    const rng = seededRandom(404);
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI * 0.35 + rng() * (Math.PI * 0.70);
      const dist = R + 4 + rng() * 8;
      const sx = Math.round(cx + dist * Math.cos(a));
      const sy = Math.round(cy + dist * Math.sin(a));
      const col = rng() > 0.4 ? FIERY_ORANGE : DEEP_EMBER;
      canvas.setPixel(sx, sy, col);
    }
  }

  // FRAME 5: Settling Vapor & Final Fade (x: 320..383)
  // Lingering fine air dust and fading micro-embers
  {
    const fx = 320;
    const cx = fx + 27;
    const cy = 32;
    const R = 35;

    // Faint wisps of air
    canvas.drawDashedAirWave(cx, cy, R, -Math.PI * 0.25, +Math.PI * 0.25, [148, 163, 184, 75], 3, 4);
    canvas.drawDashedAirWave(cx + 2, cy, R + 3, -Math.PI * 0.15, +Math.PI * 0.15, [203, 213, 225, 50], 2, 4);

    // 5 dying embers
    const rng = seededRandom(505);
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI * 0.2 + rng() * (Math.PI * 0.4);
      const dist = R + 2 + rng() * 6;
      const sx = Math.round(cx + dist * Math.cos(a));
      const sy = Math.round(cy + dist * Math.sin(a));
      canvas.setPixel(sx, sy, [185, 28, 28, 90]);
    }
  }

  return createPNG(SHEET_WIDTH, SHEET_HEIGHT, (x, y) => canvas.getPixel(x, y));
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

const pngBuffer = generateCleaveSpritesheet();

// Write to public/assets/skills/warrior/cleave.png
const assetsFile = path.join(assetsTargetDir, 'cleave.png');
fs.writeFileSync(assetsFile, pngBuffer);
console.log(`Generated cleave.png (${pngBuffer.length} bytes, 384x64) -> ${assetsFile}`);

// Write copy to public/textures/skills/warrior/cleave.png
const texturesFile = path.join(texturesTargetDir, 'cleave.png');
fs.writeFileSync(texturesFile, pngBuffer);
console.log(`Saved copy to textures -> ${texturesFile}`);

console.log('Cleave spritesheet created successfully.');
