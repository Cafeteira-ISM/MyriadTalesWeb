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

  /**
   * Draws wavy sonic ring with rippling acoustic distortions
   */
  drawSonicRing(cx, cy, radius, amplitude, frequency, color, step = 0.02) {
    for (let a = 0; a < Math.PI * 2; a += step) {
      const r = radius + Math.sin(a * frequency) * amplitude;
      const px = Math.round(cx + Math.cos(a) * r);
      const py = Math.round(cy + Math.sin(a) * r);
      this.setPixel(px, py, color);
    }
  }

  /**
   * Draws ancestral rune sigil in pixel art
   * type 0: Upward Chevron / Spearhead
   * type 1: Diamond / Ingot
   * type 2: Twin Horns / Aegis mark
   */
  drawRune(cx, cy, type, color, glowColor) {
    cx = Math.round(cx);
    cy = Math.round(cy);

    if (type === 0) {
      // Spearhead / Chevron (3x5)
      this.setPixel(cx, cy - 2, color);
      this.setPixel(cx - 1, cy - 1, color);
      this.setPixel(cx + 1, cy - 1, color);
      this.setPixel(cx - 2, cy, color);
      this.setPixel(cx + 2, cy, color);
      this.setPixel(cx, cy - 1, color);
      this.setPixel(cx, cy, color);
      this.setPixel(cx, cy + 1, color);
      this.setPixel(cx, cy + 2, color);
      if (glowColor) {
        this.setPixel(cx, cy - 3, glowColor);
        this.setPixel(cx - 3, cy + 1, glowColor);
        this.setPixel(cx + 3, cy + 1, glowColor);
      }
    } else if (type === 1) {
      // Diamond / Lozenge (5x5)
      this.setPixel(cx, cy - 2, color);
      this.setPixel(cx - 1, cy - 1, color);
      this.setPixel(cx, cy - 1, color);
      this.setPixel(cx + 1, cy - 1, color);
      this.setPixel(cx - 2, cy, color);
      this.setPixel(cx - 1, cy, color);
      this.setPixel(cx, cy, glowColor || color);
      this.setPixel(cx + 1, cy, color);
      this.setPixel(cx + 2, cy, color);
      this.setPixel(cx - 1, cy + 1, color);
      this.setPixel(cx, cy + 1, color);
      this.setPixel(cx + 1, cy + 1, color);
      this.setPixel(cx, cy + 2, color);
    } else if (type === 2) {
      // Aegis / Twin Horns (5x5)
      this.setPixel(cx - 2, cy - 2, color);
      this.setPixel(cx + 2, cy - 2, color);
      this.setPixel(cx - 2, cy - 1, color);
      this.setPixel(cx + 2, cy - 1, color);
      this.setPixel(cx - 1, cy, color);
      this.setPixel(cx, cy, color);
      this.setPixel(cx + 1, cy, color);
      this.setPixel(cx, cy + 1, color);
      this.setPixel(cx, cy + 2, color);
      if (glowColor) {
        this.setPixel(cx, cy - 1, glowColor);
      }
    }
  }

  /**
   * Draws a spectral shield contour around the hero (cx, cy)
   */
  drawShieldAegis(cx, cy, w, h, color, glowColor) {
    cx = Math.round(cx);
    cy = Math.round(cy);
    const halfW = Math.round(w / 2);

    // Flat top
    this.drawLine(cx - halfW, cy - h / 2, cx + halfW, cy - h / 2, color);
    // Vertical upper sides
    this.drawLine(cx - halfW, cy - h / 2, cx - halfW, cy, color);
    this.drawLine(cx + halfW, cy - h / 2, cx + halfW, cy, color);
    // Tapering bottom pointed triangle
    this.drawLine(cx - halfW, cy, cx, cy + h / 2, color);
    this.drawLine(cx + halfW, cy, cx, cy + h / 2, color);

    if (glowColor) {
      this.setPixel(cx, cy, glowColor);
      this.setPixel(cx, cy - 4, glowColor);
      this.setPixel(cx, cy + 4, glowColor);
    }
  }
}

/**
 * Generates the full 384x64 pixel art spritesheet for War Cry (6 frames of 64x64).
 */
export function generateWarCrySpritesheet() {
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
  const WARM_ORANGE = [249, 115, 22, 240];  // #f97316
  const FIERY_RAGE = [234, 88, 12, 220];   // #ea580c
  const CRIMSON_FURY = [239, 68, 68, 220];  // #ef4444
  const DEEP_BURGUNDY = [159, 18, 57, 180]; // #9f1239
  const SHIELD_AURA = [254, 240, 138, 170]; // #fef08a semi-transparent
  const RUNIC_FAINT = [250, 204, 21, 100];

  // Deterministic RNG
  function seededRandom(seed) {
    let s = seed;
    return function() {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
  }

  // FRAME 0: Vocal Inception & Throat Flash (x: 0..63)
  // Hero bellows the initial roar: brilliant central flash at mouth/chest, tight sonic ring, ground rumble
  {
    const fx = 0;
    const cx = fx + 32;
    const cy = 30; // chest/throat level

    // Ground stance ring initiating at feet (y: 48)
    canvas.drawEllipseRing(cx, 48, 14, 5, AMBER_GOLD);
    canvas.setPixel(cx - 14, 48, BRIGHT_GOLD);
    canvas.setPixel(cx + 14, 48, BRIGHT_GOLD);

    // Tight initial sonic compression ring (radius ~9px)
    canvas.drawCircleRing(cx, cy, 8, [254, 240, 138, 200]);
    canvas.drawCircleRing(cx, cy, 9, WHITE_CORE);
    canvas.drawCircleRing(cx, cy, 10, [250, 204, 21, 190]);

    // Blinding 4-point sonic detonation flash at center
    canvas.drawSparkle(cx, cy, 4, WHITE_CORE, BRIGHT_GOLD);

    // Initial 2 rising rune sparks
    canvas.setPixel(cx - 8, cy - 8, BRIGHT_GOLD);
    canvas.setPixel(cx + 8, cy - 8, BRIGHT_GOLD);
    canvas.setPixel(cx - 12, cy + 4, WARM_ORANGE);
    canvas.setPixel(cx + 12, cy + 4, WARM_ORANGE);
  }

  // FRAME 1: Acoustic Blast Wave & Ascending Runes (x: 64..127)
  // Expanding sonic wave (radius ~18px), pillars of light and rising runes left/right
  {
    const fx = 64;
    const cx = fx + 32;
    const cy = 30;

    // Expanding ground stance circle with runic notches
    canvas.drawEllipseRing(cx, 48, 20, 7, AMBER_GOLD);
    canvas.drawEllipseRing(cx, 48, 21, [249, 115, 22, 160]);
    canvas.setPixel(cx - 20, 48, WHITE_CORE);
    canvas.setPixel(cx + 20, 48, WHITE_CORE);
    canvas.setPixel(cx, 48 - 7, BRIGHT_GOLD);
    canvas.setPixel(cx, 48 + 7, BRIGHT_GOLD);

    // Vertical ascending fury light beams
    canvas.drawLine(cx - 8, cy - 16, cx - 8, cy + 14, [254, 240, 138, 140]);
    canvas.drawLine(cx + 8, cy - 16, cx + 8, cy + 14, [254, 240, 138, 140]);
    canvas.drawLine(cx, cy - 20, cx, cy + 16, [255, 255, 255, 180]);

    // Wavy sonic acoustic wave (radius ~18px, 6 peaks)
    canvas.drawSonicRing(cx, cy, 17, 1.5, 6, [254, 240, 138, 210]);
    canvas.drawSonicRing(cx, cy, 18, 1.5, 6, WHITE_CORE);
    canvas.drawSonicRing(cx, cy, 19, 1.5, 6, [250, 204, 21, 210]);
    canvas.drawSonicRing(cx, cy, 20, 1.5, 6, [249, 115, 22, 140]);

    // Rising ancestral runes:
    // Left: Chevron at y: 16
    canvas.drawRune(cx - 14, 16, 0, BRIGHT_GOLD, WHITE_CORE);
    // Right: Twin horns at y: 16
    canvas.drawRune(cx + 14, 16, 2, BRIGHT_GOLD, WHITE_CORE);

    // Radiant chest core
    canvas.drawSparkle(cx, cy, 3, WHITE_CORE, BRIGHT_GOLD);

    // Radiating fury sparks
    const rng = seededRandom(101);
    for (let i = 0; i < 10; i++) {
      const a = rng() * Math.PI * 2;
      const d = 12 + rng() * 10;
      canvas.setPixel(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d), rng() > 0.4 ? BRIGHT_GOLD : WARM_ORANGE);
    }
  }

  // FRAME 2: Apex Sonic Nova & Ascended Runes (x: 128..191)
  // Maximum sonic reach (radius ~28px), 4 ascended runes at peak, spectral aegis silhouette forming
  {
    const fx = 128;
    const cx = fx + 32;
    const cy = 30;

    // Full ground fortress ring with 8 rune marks
    canvas.drawEllipseRing(cx, 48, 24, 8, AMBER_GOLD);
    canvas.drawEllipseRing(cx, 48, 25, BRIGHT_GOLD);
    canvas.drawEllipseRing(cx, 48, 26, [249, 115, 22, 160]);
    // 4 cardinal rune marks on ground
    canvas.setPixel(cx - 24, 48, WHITE_CORE);
    canvas.setPixel(cx + 24, 48, WHITE_CORE);
    canvas.setPixel(cx, 48 - 8, WHITE_CORE);
    canvas.setPixel(cx, 48 + 8, WHITE_CORE);

    // Full sonic acoustic nova ring (radius ~28px, reaching frame borders)
    canvas.drawSonicRing(cx, cy, 27, 2.0, 8, [254, 240, 138, 220]);
    canvas.drawSonicRing(cx, cy, 28, 2.0, 8, WHITE_CORE);
    canvas.drawSonicRing(cx, cy, 29, 2.0, 8, [250, 204, 21, 200]);
    canvas.drawSonicRing(cx, cy, 30, 2.0, 8, [249, 115, 22, 130]);

    // Secondary inner sonic ripple (radius ~16px)
    canvas.drawCircleRing(cx, cy, 16, [203, 213, 225, 120]);

    // 4 Ascended battle runes at maximum height (y: 8..14)
    canvas.drawRune(cx - 18, 12, 0, BRIGHT_GOLD, WHITE_CORE);
    canvas.drawRune(cx + 18, 12, 2, BRIGHT_GOLD, WHITE_CORE);
    canvas.drawRune(cx - 6, 8, 1, WHITE_CORE, BRIGHT_GOLD);
    canvas.drawRune(cx + 6, 8, 1, WHITE_CORE, BRIGHT_GOLD);

    // Spectral warrior aegis shield silhouette forming around hero (width 22, height 26)
    canvas.drawShieldAegis(cx, cy + 2, 22, 26, BRIGHT_GOLD, WHITE_CORE);

    // Central radiant battle glow
    canvas.drawSparkle(cx, cy, 4, WHITE_CORE, BRIGHT_GOLD);

    // Stun / empowering starlets at the sonic perimeter
    canvas.drawSparkle(cx + 28, cy, 2, WHITE_CORE, BRIGHT_GOLD);
    canvas.drawSparkle(cx - 28, cy, 2, WHITE_CORE, BRIGHT_GOLD);
    canvas.drawSparkle(cx, cy - 28, 2, WHITE_CORE, BRIGHT_GOLD);
    canvas.drawSparkle(cx, cy + 28, 2, WHITE_CORE, BRIGHT_GOLD);
  }

  // FRAME 3: Sonic Dissipation & Aegis Condensation (x: 192..255)
  // Sonic rings break into dashed ripples, runes shatter inward into defensive armor barrier (+35% Armor)
  {
    const fx = 192;
    const cx = fx + 32;
    const cy = 30;

    // Solidifying ground fortress circle
    canvas.drawEllipseRing(cx, 48, 22, 7, AMBER_GOLD);
    canvas.drawEllipseRing(cx, 48, 23, [249, 115, 22, 180]);

    // Dashed dissipating outer acoustic wave (radius ~31px)
    canvas.drawDashedCircleRing(cx, cy, 31, [250, 204, 21, 150], 5, 3);
    canvas.drawDashedCircleRing(cx, cy, 32, [203, 213, 225, 100], 3, 4);

    // Solid, fortified spectral aegis shield (width 20, height 24)
    canvas.drawShieldAegis(cx, cy + 2, 20, 24, BRIGHT_GOLD, WHITE_CORE);
    canvas.drawShieldAegis(cx, cy + 2, 22, 26, [249, 115, 22, 160], null);

    // Empowering battle motes absorbing inwards towards hero
    const rng = seededRandom(303);
    for (let i = 0; i < 14; i++) {
      const a = rng() * Math.PI * 2;
      const d = 10 + rng() * 12;
      const col = rng() > 0.5 ? WHITE_CORE : (rng() > 0.25 ? BRIGHT_GOLD : CRIMSON_FURY);
      canvas.setPixel(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d), col);
    }

    // Central pulsing warrior sigil
    canvas.drawRune(cx, cy - 2, 1, WHITE_CORE, BRIGHT_GOLD);
  }

  // FRAME 4: Fortified Stance & Radiant Aura Shield (x: 256..319)
  // Protective armor barrier fully active, crimson & gold fury particles hovering around shoulders
  {
    const fx = 256;
    const cx = fx + 32;
    const cy = 30;

    // Calibrated ground circle with steady glow
    canvas.drawEllipseRing(cx, 48, 18, 6, AMBER_GOLD);
    canvas.drawEllipseRing(cx, 48, 19, [249, 115, 22, 140]);

    // Active defensive aegis outline
    canvas.drawShieldAegis(cx, cy + 2, 18, 22, [254, 240, 138, 220], WHITE_CORE);

    // Vertical aura streaks rising gently
    canvas.drawLine(cx - 7, cy - 10, cx - 7, cy + 8, [254, 240, 138, 160]);
    canvas.drawLine(cx + 7, cy - 10, cx + 7, cy + 8, [254, 240, 138, 160]);

    // Warrior fury embers orbiting shoulders (y: 20..26)
    canvas.setPixel(cx - 10, cy - 6, CRIMSON_FURY);
    canvas.setPixel(cx - 11, cy - 4, WARM_ORANGE);
    canvas.setPixel(cx + 10, cy - 6, CRIMSON_FURY);
    canvas.setPixel(cx + 11, cy - 4, WARM_ORANGE);
    canvas.setPixel(cx - 6, cy - 14, BRIGHT_GOLD);
    canvas.setPixel(cx + 6, cy - 14, BRIGHT_GOLD);

    // Diamond rune emblem resting on chest
    canvas.drawRune(cx, cy, 1, BRIGHT_GOLD, AMBER_GOLD);
  }

  // FRAME 5: Settled Buff Aura & Residual Glow (x: 320..383)
  // Clean looping / persistent buff state: soft shield outline, faint ground rune, orbiting embers
  {
    const fx = 320;
    const cx = fx + 32;
    const cy = 30;

    // Faint ground circle decal
    canvas.drawEllipseRing(cx, 48, 16, 5, [250, 204, 21, 120]);
    canvas.setPixel(cx - 16, 48, [254, 240, 138, 140]);
    canvas.setPixel(cx + 16, 48, [254, 240, 138, 140]);

    // Soft protective shield aegis
    canvas.drawShieldAegis(cx, cy + 2, 16, 20, [254, 240, 138, 140], [250, 204, 21, 100]);

    // 4 Faint residual fury motes
    canvas.setPixel(cx - 8, cy - 4, [249, 115, 22, 130]);
    canvas.setPixel(cx + 8, cy - 4, [249, 115, 22, 130]);
    canvas.setPixel(cx - 5, cy - 10, [254, 240, 138, 120]);
    canvas.setPixel(cx + 5, cy - 10, [254, 240, 138, 120]);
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

const pngBuffer = generateWarCrySpritesheet();

// Write to public/assets/skills/warrior/war_cry.png
const assetsFile = path.join(assetsTargetDir, 'war_cry.png');
fs.writeFileSync(assetsFile, pngBuffer);
console.log(`Generated war_cry.png (${pngBuffer.length} bytes, 384x64) -> ${assetsFile}`);

// Write copy to public/textures/skills/warrior/war_cry.png
const texturesFile = path.join(texturesTargetDir, 'war_cry.png');
fs.writeFileSync(texturesFile, pngBuffer);
console.log(`Saved copy to textures -> ${texturesFile}`);

console.log('War Cry spritesheet created successfully.');
