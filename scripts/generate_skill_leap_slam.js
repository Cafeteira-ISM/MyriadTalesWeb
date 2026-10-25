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

  drawCircleRing(cx, cy, radius, color, step = 0.03) {
    for (let a = 0; a < Math.PI * 2; a += step) {
      const px = Math.round(cx + Math.cos(a) * radius);
      const py = Math.round(cy + Math.sin(a) * radius);
      this.setPixel(px, py, color);
    }
  }

  drawEllipseRing(cx, cy, rx, ry, color, step = 0.03) {
    for (let a = 0; a < Math.PI * 2; a += step) {
      const px = Math.round(cx + Math.cos(a) * rx);
      const py = Math.round(cy + Math.sin(a) * ry);
      this.setPixel(px, py, color);
    }
  }

  drawDashedCircleRing(cx, cy, radius, color, dashLen = 5, gapLen = 3) {
    const totalSteps = Math.round(radius * Math.PI * 2 * 3);
    let counter = 0;
    let drawing = true;

    for (let s = 0; s <= totalSteps; s++) {
      const a = (s / totalSteps) * Math.PI * 2;
      if (drawing) {
        const px = Math.round(cx + Math.cos(a) * radius);
        const py = Math.round(cy + Math.sin(a) * radius);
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

  drawRock(x, y, w, h, bodyColor, hlColor, shadowColor) {
    x = Math.round(x);
    y = Math.round(y);
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        // Cut jagged corners
        if ((dx === 0 && dy === 0) || (dx === w - 1 && dy === 0) || (dx === 0 && dy === h - 1 && w > 2)) {
          continue;
        }
        let col = bodyColor;
        if (dy === 0 || (dx === 0 && dy < h / 2)) {
          col = hlColor;
        } else if (dy === h - 1 || dx === w - 1) {
          col = shadowColor;
        }
        this.setPixel(x + dx, y + dy, col);
      }
    }
  }

  drawDustPuff(cx, cy, radius, color) {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const d2 = dx * dx + dy * dy;
        if (d2 <= radius * radius) {
          const factor = 1 - Math.sqrt(d2) / (radius + 0.1);
          const col = [color[0], color[1], color[2], Math.round(color[3] * factor)];
          this.setPixel(cx + dx, cy + dy, col);
        }
      }
    }
  }
}

/**
 * Generates the full 384x64 pixel art spritesheet for Leap Slam (6 frames of 64x64).
 */
export function generateLeapSlamSpritesheet() {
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
  const ORANGE_BLAST = [249, 115, 22, 255]; // #f97316
  const FIERY_ORANGE = [234, 88, 12, 255];  // #ea580c
  const EMBER_RED = [185, 28, 28, 220];    // #b91c1c

  const ROCK_HL = [168, 162, 158, 255];     // #a8a29e
  const ROCK_BODY = [120, 113, 108, 255];   // #78716c
  const ROCK_DARK = [68, 64, 60, 255];      // #44403c
  const CRATER_DEEP = [28, 25, 23, 255];    // #1c1917

  const DUST_LIGHT = [203, 213, 225, 170];  // #cbd5e1
  const DUST_MID = [148, 163, 184, 140];    // #94a3b8
  const DUST_DARK = [71, 85, 105, 110];     // #475569

  // Deterministic RNG helper
  function seededRandom(seed) {
    let s = seed;
    return function() {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
  }

  // FRAME 0: Touchdown Flash & Initial Ground Fracture (x: 0..63)
  // Downward kinetic slam hits the ground: blinding white-gold impact glint, initial fissures cracking out
  {
    const fx = 0;
    const cx = fx + 32;
    const cy = 36;

    // Ground impact oval shadow
    canvas.drawEllipseRing(cx, cy + 2, 8, 4, CRATER_DEEP);

    // Initial radial ground fissures cracking outwards
    const crackLines = [
      [cx, cy, cx - 11, cy - 4],
      [cx, cy, cx + 13, cy - 3],
      [cx, cy, cx - 8, cy + 9],
      [cx, cy, cx + 10, cy + 8],
      [cx, cy, cx - 3, cy + 11],
      [cx, cy, cx + 2, cy - 10]
    ];
    crackLines.forEach(([x0, y0, x1, y1]) => {
      canvas.drawLine(x0, y0, x1, y1, CRATER_DEEP);
      // Highlights on crack edges
      canvas.setPixel(x1, y1, ROCK_HL);
    });

    // Vertical downward kinetic force streaks
    canvas.drawLine(cx - 3, cy - 24, cx - 1, cy - 2, [254, 240, 138, 200]);
    canvas.drawLine(cx, cy - 28, cx, cy, WHITE_CORE);
    canvas.drawLine(cx + 3, cy - 24, cx + 1, cy - 2, [254, 240, 138, 200]);

    // Blinding central 4-point impact star
    canvas.drawSparkle(cx, cy, 5, WHITE_CORE, BRIGHT_GOLD);
    canvas.drawSparkle(cx, cy - 1, 3, WHITE_CORE, AMBER_GOLD);

    // Ejected initial friction sparks
    canvas.setPixel(cx - 6, cy - 8, AMBER_GOLD);
    canvas.setPixel(cx + 7, cy - 7, BRIGHT_GOLD);
    canvas.setPixel(cx - 9, cy - 2, FIERY_ORANGE);
    canvas.setPixel(cx + 8, cy + 3, AMBER_GOLD);
  }

  // FRAME 1: Crater Detonation & Upward Rock Eruption (x: 64..127)
  // Bedrock shatters, chunks of stone launch up into the air, stun shockwave ring begins expanding
  {
    const fx = 64;
    const cx = fx + 32;
    const cy = 36;

    // Deep jagged crater epicenter
    for (let dy = -2; dy <= 3; dy++) {
      for (let dx = -5; dx <= 5; dx++) {
        if (dx * dx * 0.5 + dy * dy * 1.5 < 10) {
          canvas.setPixel(cx + dx, cy + dy, CRATER_DEEP);
        }
      }
    }

    // Extended jagged ground fissures
    const cracks = [
      [cx - 5, cy, cx - 16, cy - 6, cx - 21, cy - 4],
      [cx + 5, cy, cx + 18, cy - 5, cx + 23, cy - 2],
      [cx - 4, cy + 2, cx - 14, cy + 12, cx - 18, cy + 15],
      [cx + 4, cy + 2, cx + 15, cy + 13, cx + 20, cy + 16],
      [cx - 1, cy + 3, cx - 2, cy + 16, cx - 4, cy + 20]
    ];
    cracks.forEach(([x0, y0, x1, y1, x2, y2]) => {
      canvas.drawLine(x0, y0, x1, y1, CRATER_DEEP);
      canvas.drawLine(x1, y1, x2, y2, ROCK_DARK);
      canvas.setPixel(x2, y2, ROCK_HL);
    });

    // Expanding concussive shockwave ring (radius ~16px)
    canvas.drawCircleRing(cx, cy, 15, [254, 240, 138, 220]);
    canvas.drawCircleRing(cx, cy, 16, WHITE_CORE);
    canvas.drawCircleRing(cx, cy, 17, [250, 204, 21, 180]);

    // Rock boulders flying upward into the air
    // Central big rock
    canvas.drawRock(cx - 2, cy - 18, 4, 4, ROCK_BODY, ROCK_HL, ROCK_DARK);
    // Left rock
    canvas.drawRock(cx - 12, cy - 14, 3, 3, ROCK_BODY, ROCK_HL, ROCK_DARK);
    // Right rock
    canvas.drawRock(cx + 9, cy - 15, 3, 4, ROCK_BODY, ROCK_HL, ROCK_DARK);
    // Flying stone shards
    canvas.drawRock(cx - 18, cy - 6, 2, 2, ROCK_DARK, ROCK_HL, CRATER_DEEP);
    canvas.drawRock(cx + 17, cy - 7, 2, 3, ROCK_DARK, ROCK_HL, CRATER_DEEP);
    canvas.drawRock(cx + 4, cy - 22, 2, 2, ROCK_BODY, ROCK_HL, ROCK_DARK);

    // Initial dust puffs at crater base
    canvas.drawDustPuff(cx - 10, cy + 4, 4, DUST_MID);
    canvas.drawDustPuff(cx + 10, cy + 4, 4, DUST_MID);

    // Central residual burst flash
    canvas.drawSparkle(cx, cy, 3, WHITE_CORE, BRIGHT_GOLD);

    // Stun sparks spraying out
    const rng = seededRandom(111);
    for (let i = 0; i < 14; i++) {
      const a = rng() * Math.PI * 2;
      const d = 16 + rng() * 6;
      canvas.setPixel(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d), rng() > 0.4 ? BRIGHT_GOLD : AMBER_GOLD);
    }
  }

  // FRAME 2: Apex Shockwave Ring & Stun Nova (x: 128..191)
  // Maximum AoE concussive ring (radius ~26px), rocks at peak trajectory, stun starlets around rim
  {
    const fx = 128;
    const cx = fx + 32;
    const cy = 36;

    // Cracked ground crater base
    canvas.drawEllipseRing(cx, cy, 12, 6, CRATER_DEEP);
    canvas.drawEllipseRing(cx, cy, 8, 4, CRATER_DEEP);

    // Full AoE Stun shockwave ring (radius ~26px, near frame edges)
    canvas.drawCircleRing(cx, cy, 25, [254, 240, 138, 210]);
    canvas.drawCircleRing(cx, cy, 26, WHITE_CORE);
    canvas.drawCircleRing(cx, cy, 27, [250, 204, 21, 190]);
    canvas.drawCircleRing(cx, cy, 28, [249, 115, 22, 130]);

    // 4 Stun starlets / daze stars orbiting the shockwave perimeter (at 0, 90, 180, 270 deg)
    canvas.drawSparkle(cx + 26, cy, 2, WHITE_CORE, BRIGHT_GOLD);
    canvas.drawSparkle(cx - 26, cy, 2, WHITE_CORE, BRIGHT_GOLD);
    canvas.drawSparkle(cx, cy - 26, 2, WHITE_CORE, BRIGHT_GOLD);
    canvas.drawSparkle(cx, cy + 26, 2, WHITE_CORE, BRIGHT_GOLD);

    // Diagonal stun starlets (45, 135, 225, 315 deg)
    const diagD = 25 * 0.707;
    canvas.drawSparkle(Math.round(cx + diagD), Math.round(cy + diagD), 1, BRIGHT_GOLD, AMBER_GOLD);
    canvas.drawSparkle(Math.round(cx - diagD), Math.round(cy + diagD), 1, BRIGHT_GOLD, AMBER_GOLD);
    canvas.drawSparkle(Math.round(cx + diagD), Math.round(cy - diagD), 1, BRIGHT_GOLD, AMBER_GOLD);
    canvas.drawSparkle(Math.round(cx - diagD), Math.round(cy - diagD), 1, BRIGHT_GOLD, AMBER_GOLD);

    // Rocks at apex suspension height
    // Central high rock
    canvas.drawRock(cx - 3, cy - 24, 4, 4, ROCK_BODY, ROCK_HL, ROCK_DARK);
    // Left high rock
    canvas.drawRock(cx - 15, cy - 20, 3, 3, ROCK_BODY, ROCK_HL, ROCK_DARK);
    // Right high rock
    canvas.drawRock(cx + 12, cy - 21, 3, 4, ROCK_BODY, ROCK_HL, ROCK_DARK);
    // Outward flung shards
    canvas.drawRock(cx - 22, cy - 10, 2, 2, ROCK_DARK, ROCK_HL, CRATER_DEEP);
    canvas.drawRock(cx + 21, cy - 11, 2, 2, ROCK_DARK, ROCK_HL, CRATER_DEEP);
  }

  // FRAME 3: Expanding Dissipation & Falling Debris (x: 192..255)
  // Shockwave ring breaks into segmented dashed arc (radius ~30px), rocks falling downwards, dust expanding
  {
    const fx = 192;
    const cx = fx + 32;
    const cy = 36;

    // Crater settling
    canvas.drawEllipseRing(cx, cy, 10, 5, ROCK_DARK);

    // Segmented dashed dissipating stun ring (radius ~30px)
    canvas.drawDashedCircleRing(cx, cy, 30, [250, 204, 21, 160], 5, 3);
    canvas.drawDashedCircleRing(cx, cy, 31, [203, 213, 225, 120], 3, 4);

    // Rocks falling back toward ground
    canvas.drawRock(cx - 4, cy - 14, 4, 3, ROCK_BODY, ROCK_HL, ROCK_DARK);
    canvas.drawRock(cx - 14, cy - 10, 3, 2, ROCK_BODY, ROCK_HL, ROCK_DARK);
    canvas.drawRock(cx + 11, cy - 11, 3, 3, ROCK_BODY, ROCK_HL, ROCK_DARK);
    canvas.drawRock(cx - 20, cy - 3, 2, 2, ROCK_DARK, ROCK_HL, CRATER_DEEP);
    canvas.drawRock(cx + 19, cy - 4, 2, 2, ROCK_DARK, ROCK_HL, CRATER_DEEP);

    // Dust ring rolling outward
    canvas.drawDustPuff(cx - 18, cy + 6, 6, DUST_MID);
    canvas.drawDustPuff(cx + 18, cy + 6, 6, DUST_MID);
    canvas.drawDustPuff(cx, cy + 10, 5, DUST_LIGHT);
    canvas.drawDustPuff(cx - 10, cy - 6, 5, DUST_MID);
    canvas.drawDustPuff(cx + 10, cy - 6, 5, DUST_MID);

    // Fading stun sparks drifting
    const rng = seededRandom(333);
    for (let i = 0; i < 8; i++) {
      const a = rng() * Math.PI * 2;
      const d = 26 + rng() * 5;
      canvas.setPixel(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d), [254, 240, 138, 150]);
    }
  }

  // FRAME 4: Ground Rubble & Rolling Dust Clouds (x: 256..319)
  // Rocks hit ground and shatter into scattered rubble, dust clouds expand and roll across floor
  {
    const fx = 256;
    const cx = fx + 32;
    const cy = 36;

    // Residual cracked fissures on ground
    const groundCracks = [
      [cx - 12, cy - 2, cx - 4, cy],
      [cx + 12, cy - 2, cx + 4, cy],
      [cx - 8, cy + 6, cx - 2, cy + 2],
      [cx + 8, cy + 6, cx + 2, cy + 2]
    ];
    groundCracks.forEach(([x0, y0, x1, y1]) => {
      canvas.drawLine(x0, y0, x1, y1, ROCK_DARK);
    });

    // Settled rubble chunks on ground
    canvas.drawRock(cx - 6, cy - 2, 3, 2, ROCK_BODY, ROCK_HL, ROCK_DARK);
    canvas.drawRock(cx + 5, cy - 1, 3, 2, ROCK_BODY, ROCK_HL, ROCK_DARK);
    canvas.drawRock(cx - 12, cy + 3, 2, 2, ROCK_DARK, ROCK_HL, CRATER_DEEP);
    canvas.drawRock(cx + 11, cy + 2, 2, 2, ROCK_DARK, ROCK_HL, CRATER_DEEP);
    canvas.drawRock(cx, cy + 5, 2, 1, ROCK_BODY, ROCK_HL, ROCK_DARK);

    // Rolling translucent dust clouds
    canvas.drawDustPuff(cx - 20, cy + 4, 6, DUST_DARK);
    canvas.drawDustPuff(cx + 20, cy + 4, 6, DUST_DARK);
    canvas.drawDustPuff(cx - 12, cy - 4, 5, DUST_DARK);
    canvas.drawDustPuff(cx + 12, cy - 4, 5, DUST_DARK);
    canvas.drawDustPuff(cx, cy + 8, 4, DUST_DARK);

    // Dying tiny embers
    canvas.setPixel(cx - 4, cy + 1, FIERY_ORANGE);
    canvas.setPixel(cx + 3, cy, EMBER_RED);
  }

  // FRAME 5: Settling Vapor & Fading Crater Residual (x: 320..383)
  // Faint residual cracks and soft dissolving dust vapor, transitioning smoothly to full transparency
  {
    const fx = 320;
    const cx = fx + 32;
    const cy = 36;

    // Faint rubble pebbles
    canvas.setPixel(cx - 5, cy - 1, ROCK_DARK);
    canvas.setPixel(cx + 4, cy, ROCK_DARK);
    canvas.setPixel(cx - 2, cy + 3, ROCK_DARK);
    canvas.setPixel(cx + 2, cy + 2, ROCK_DARK);

    // Very faint dissolving dust vapor
    canvas.drawDustPuff(cx - 16, cy + 3, 4, [148, 163, 184, 50]);
    canvas.drawDustPuff(cx + 16, cy + 3, 4, [148, 163, 184, 50]);
    canvas.drawDustPuff(cx - 8, cy - 3, 3, [148, 163, 184, 40]);
    canvas.drawDustPuff(cx + 8, cy - 3, 3, [148, 163, 184, 40]);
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

const pngBuffer = generateLeapSlamSpritesheet();

// Write to public/assets/skills/warrior/leap_slam.png
const assetsFile = path.join(assetsTargetDir, 'leap_slam.png');
fs.writeFileSync(assetsFile, pngBuffer);
console.log(`Generated leap_slam.png (${pngBuffer.length} bytes, 384x64) -> ${assetsFile}`);

// Write copy to public/textures/skills/warrior/leap_slam.png
const texturesFile = path.join(texturesTargetDir, 'leap_slam.png');
fs.writeFileSync(texturesFile, pngBuffer);
console.log(`Saved copy to textures -> ${texturesFile}`);

console.log('Leap Slam spritesheet created successfully.');
