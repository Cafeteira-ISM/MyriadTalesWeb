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
   * Draws a heavy iron tower shield / pavise plate anchored in ground
   */
  drawIronShield(x, y, w, h, hlColor, bodyColor, shadowColor, outlineColor) {
    x = Math.round(x);
    y = Math.round(y);

    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        // Taper bottom point slightly
        if (dy > h - 4 && (dx === 0 || dx === w - 1)) continue;

        let col = bodyColor;
        if (dx === 0 || dy === 0) col = hlColor;
        else if (dx === w - 1 || dy === h - 1) col = shadowColor;
        this.setPixel(x + dx, y + dy, col);
      }
    }

    // Steel rivets (top and bottom corners)
    this.setPixel(x + 1, y + 2, [255, 255, 255, 240]);
    this.setPixel(x + w - 2, y + 2, [255, 255, 255, 240]);
    this.setPixel(x + 1, y + h - 3, [255, 255, 255, 240]);
    this.setPixel(x + w - 2, y + h - 3, [255, 255, 255, 240]);

    // Outline
    if (outlineColor) {
      this.drawLine(x - 1, y, x - 1, y + h, outlineColor);
      this.drawLine(x + w, y, x + w, y + h, outlineColor);
      this.drawLine(x, y - 1, x + w - 1, y - 1, outlineColor);
      this.drawLine(x, y + h, x + w - 1, y + h, outlineColor);
    }
  }

  /**
   * Draws a glowing hexagonal adamantine barrier dome
   */
  drawHexDome(cx, cy, radius, color, glowColor) {
    cx = Math.round(cx);
    cy = Math.round(cy);
    const points = [];
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 6; // flat top/bottom or points
      points.push([
        Math.round(cx + Math.cos(a) * radius),
        Math.round(cy + Math.sin(a) * (radius * 0.9))
      ]);
    }

    for (let i = 0; i < 6; i++) {
      const [x0, y0] = points[i];
      const [x1, y1] = points[(i + 1) % 6];
      this.drawLine(x0, y0, x1, y1, color);
      if (glowColor) {
        this.setPixel(x0, y0, glowColor);
      }
    }
  }

  /**
   * Draws an emerald health regeneration cross (+) symbol
   */
  drawHealCross(cx, cy, size, color, coreColor) {
    cx = Math.round(cx);
    cy = Math.round(cy);
    this.setPixel(cx, cy, coreColor || color);
    for (let i = 1; i <= size; i++) {
      this.setPixel(cx + i, cy, color);
      this.setPixel(cx - i, cy, color);
      this.setPixel(cx, cy + i, color);
      this.setPixel(cx, cy - i, color);
    }
  }
}

/**
 * Generates the full 384x64 pixel art spritesheet for Iron Fortress (6 frames of 64x64).
 */
export function generateIronFortressSpritesheet() {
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
  const ADAMANTINE_CYAN = [224, 242, 254, 220]; // #e0f2fe
  const CYAN_GLOW = [56, 189, 248, 200];       // #38bdf8

  // Emerald Vitality (+8% HP/s)
  const HEAL_WHITE = [255, 255, 255, 255];
  const HEAL_MINT = [134, 239, 172, 255];  // #86efac
  const HEAL_EMERALD = [74, 222, 128, 255];// #4ade80
  const HEAL_DEEP = [34, 197, 94, 240];    // #22c55e

  // Iron and Steel Fortress Plates
  const STEEL_HL = [241, 245, 249, 255];   // #f1f5f9
  const STEEL_BODY = [203, 213, 225, 255]; // #cbd5e1
  const IRON_BODY = [100, 116, 139, 255];  // #64748b
  const IRON_SHADOW = [51, 65, 85, 255];   // #334155
  const OUTLINE_DARK = [15, 23, 42, 240];  // #0f172a

  // Deterministic RNG helper
  function seededRandom(seed) {
    let s = seed;
    return function() {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
  }

  // FRAME 0: Stance Impact & Plates Dropping (x: 0..63)
  // Iron plates drop and hit ground at feet level (y: 46), sparks where spikes dig in, initial hexagon
  {
    const fx = 0;
    const cx = fx + 32;
    const cy = 30;

    // Ground fortification stance oval at feet
    canvas.drawEllipseRing(cx, 48, 18, 6, IRON_BODY);
    canvas.setPixel(cx - 18, 48, BRIGHT_GOLD);
    canvas.setPixel(cx + 18, 48, BRIGHT_GOLD);

    // Left iron plate slamming into ground (y: 34..47)
    canvas.drawIronShield(cx - 16, 32, 5, 14, STEEL_HL, IRON_BODY, IRON_SHADOW, OUTLINE_DARK);
    // Right iron plate slamming into ground (y: 34..47)
    canvas.drawIronShield(cx + 11, 32, 5, 14, STEEL_HL, IRON_BODY, IRON_SHADOW, OUTLINE_DARK);

    // Small ground collision sparks at bottom of plates
    canvas.setPixel(cx - 15, 48, AMBER_GOLD);
    canvas.setPixel(cx - 13, 49, BRIGHT_GOLD);
    canvas.setPixel(cx + 13, 48, AMBER_GOLD);
    canvas.setPixel(cx + 15, 49, BRIGHT_GOLD);

    // Initial vitality spark at hero heart (cx: 32, cy: 30)
    canvas.drawSparkle(cx, cy, 3, HEAL_WHITE, HEAL_EMERALD);
  }

  // FRAME 1: Bulwark Erection & Dome Genesis (x: 64..127)
  // Full iron shields lock, hexagonal adamantine dome begins rising, life pulse expanding
  {
    const fx = 64;
    const cx = fx + 32;
    const cy = 30;

    // Fortified ground ring with iron brackets
    canvas.drawEllipseRing(cx, 48, 21, 7, STEEL_BODY);
    canvas.drawEllipseRing(cx, 48, 22, OUTLINE_DARK);
    canvas.setPixel(cx - 21, 48, WHITE_CORE);
    canvas.setPixel(cx + 21, 48, WHITE_CORE);
    canvas.setPixel(cx, 48 - 7, BRIGHT_GOLD);
    canvas.setPixel(cx, 48 + 7, BRIGHT_GOLD);

    // Left iron tower shield (height 17)
    canvas.drawIronShield(cx - 18, 28, 6, 17, STEEL_HL, STEEL_BODY, IRON_SHADOW, OUTLINE_DARK);
    // Right iron tower shield (height 17)
    canvas.drawIronShield(cx + 12, 28, 6, 17, STEEL_HL, STEEL_BODY, IRON_SHADOW, OUTLINE_DARK);

    // Hexagonal adamantine barrier dome forming (radius ~18)
    canvas.drawHexDome(cx, cy, 18, ADAMANTINE_CYAN, CYAN_GLOW);

    // Expanding emerald-gold vitality pulse ring (radius ~12)
    canvas.drawCircleRing(cx, cy, 11, [134, 239, 172, 180]);
    canvas.drawCircleRing(cx, cy, 12, HEAL_EMERALD);
    canvas.drawCircleRing(cx, cy, 13, [254, 240, 138, 160]);

    // Healing crosses inside dome
    canvas.drawHealCross(cx - 6, cy - 6, 1, HEAL_EMERALD, HEAL_WHITE);
    canvas.drawHealCross(cx + 6, cy - 6, 1, HEAL_EMERALD, HEAL_WHITE);

    // Central heart glow
    canvas.drawSparkle(cx, cy, 3, WHITE_CORE, BRIGHT_GOLD);
  }

  // FRAME 2: Full Adamantine Fortress & Apex Vitality Nova (x: 128..191)
  // Maximum dome extent (radius ~26), heavy locked shields, radiant emerald-gold healing wave (+8% HP/s)
  {
    const fx = 128;
    const cx = fx + 32;
    const cy = 30;

    // Heavy iron fortress ground base
    canvas.drawEllipseRing(cx, 48, 24, 8, STEEL_HL);
    canvas.drawEllipseRing(cx, 48, 25, BRIGHT_GOLD);
    canvas.drawEllipseRing(cx, 48, 26, OUTLINE_DARK);

    // Full interlocking iron tower shields on flanks
    canvas.drawIronShield(cx - 20, 26, 6, 19, STEEL_HL, STEEL_BODY, IRON_SHADOW, OUTLINE_DARK);
    canvas.drawIronShield(cx + 14, 26, 6, 19, STEEL_HL, STEEL_BODY, IRON_SHADOW, OUTLINE_DARK);
    // Front central lower pavise bar
    canvas.drawLine(cx - 8, 44, cx + 8, 44, STEEL_HL);
    canvas.drawLine(cx - 8, 45, cx + 8, 45, IRON_BODY);
    canvas.drawLine(cx - 8, 46, cx + 8, 46, OUTLINE_DARK);

    // Full adamantine hexagonal barrier dome (radius ~25, reaching y: 8..52)
    canvas.drawHexDome(cx, cy, 25, ADAMANTINE_CYAN, CYAN_GLOW);
    canvas.drawHexDome(cx, cy, 26, [255, 255, 255, 220], BRIGHT_GOLD);

    // Vitality Nova ring expanding to radius ~22px
    canvas.drawCircleRing(cx, cy, 21, [134, 239, 172, 200]);
    canvas.drawCircleRing(cx, cy, 22, HEAL_EMERALD);
    canvas.drawCircleRing(cx, cy, 23, [254, 240, 138, 210]);

    // Ascending healing crosses (+) around hero
    canvas.drawHealCross(cx - 10, cy - 10, 2, HEAL_EMERALD, HEAL_WHITE);
    canvas.drawHealCross(cx + 10, cy - 10, 2, HEAL_EMERALD, HEAL_WHITE);
    canvas.drawHealCross(cx, cy - 14, 2, HEAL_MINT, HEAL_WHITE);
    canvas.drawHealCross(cx - 8, cy + 6, 1, HEAL_DEEP, HEAL_MINT);
    canvas.drawHealCross(cx + 8, cy + 6, 1, HEAL_DEEP, HEAL_MINT);

    // Golden fortress crest at apex
    canvas.drawSparkle(cx, cy - 25, 2, WHITE_CORE, BRIGHT_GOLD);
    canvas.drawSparkle(cx, cy, 4, WHITE_CORE, HEAL_EMERALD);
  }

  // FRAME 3: Fortified Bastion & Life Infusion (x: 192..255)
  // Outer pulse settles into the dome, steady adamantine facet lines, vertical healing energy streams
  {
    const fx = 192;
    const cx = fx + 32;
    const cy = 30;

    // Ground fortification circle
    canvas.drawEllipseRing(cx, 48, 22, 7, STEEL_BODY);
    canvas.drawEllipseRing(cx, 48, 23, [56, 189, 248, 160]);

    // Left and right iron shields firmly planted
    canvas.drawIronShield(cx - 19, 27, 6, 18, STEEL_HL, STEEL_BODY, IRON_SHADOW, OUTLINE_DARK);
    canvas.drawIronShield(cx + 13, 27, 6, 18, STEEL_HL, STEEL_BODY, IRON_SHADOW, OUTLINE_DARK);
    canvas.drawLine(cx - 6, 44, cx + 6, 44, STEEL_HL);
    canvas.drawLine(cx - 6, 45, cx + 6, 45, IRON_SHADOW);

    // Solidified hexagonal adamantine dome (radius ~24)
    canvas.drawHexDome(cx, cy, 24, ADAMANTINE_CYAN, CYAN_GLOW);

    // Dashed outer ripple dispersing (radius ~28)
    canvas.drawDashedCircleRing(cx, cy, 28, [134, 239, 172, 130], 4, 3);

    // Vertical life infusion streams
    canvas.drawLine(cx - 6, cy - 12, cx - 6, cy + 8, [74, 222, 128, 180]);
    canvas.drawLine(cx + 6, cy - 12, cx + 6, cy + 8, [74, 222, 128, 180]);
    canvas.drawLine(cx, cy - 16, cx, cy + 10, [254, 240, 138, 160]);

    // Floating healing crosses
    canvas.drawHealCross(cx - 8, cy - 4, 1, HEAL_MINT, HEAL_WHITE);
    canvas.drawHealCross(cx + 8, cy - 4, 1, HEAL_MINT, HEAL_WHITE);
    canvas.drawHealCross(cx, cy - 8, 1, HEAL_EMERALD, HEAL_WHITE);

    // Fortress crest emblem
    canvas.setPixel(cx, cy, WHITE_CORE);
    canvas.setPixel(cx, cy - 1, BRIGHT_GOLD);
    canvas.setPixel(cx, cy + 1, BRIGHT_GOLD);
  }

  // FRAME 4: Sustained Iron Aegis & Rising Healing Motes (x: 256..319)
  // Stable fortress stance (-50% DMG / +8% HP/s): heavy flanking shields, faceted dome shimmer, healing particles
  {
    const fx = 256;
    const cx = fx + 32;
    const cy = 30;

    // Steady ground base
    canvas.drawEllipseRing(cx, 48, 20, 6, IRON_BODY);
    canvas.drawEllipseRing(cx, 48, 21, [56, 189, 248, 140]);

    // Solid iron tower shields
    canvas.drawIronShield(cx - 18, 28, 5, 17, STEEL_HL, IRON_BODY, IRON_SHADOW, OUTLINE_DARK);
    canvas.drawIronShield(cx + 13, 28, 5, 17, STEEL_HL, IRON_BODY, IRON_SHADOW, OUTLINE_DARK);

    // Faceted adamantine dome outline (radius ~22)
    canvas.drawHexDome(cx, cy, 22, [224, 242, 254, 170], [56, 189, 248, 140]);

    // Floating healing sparkles & motes rising
    const rng = seededRandom(404);
    for (let i = 0; i < 8; i++) {
      const rx = (rng() - 0.5) * 18;
      const ry = -14 + rng() * 24;
      const col = rng() > 0.5 ? HEAL_MINT : (rng() > 0.25 ? HEAL_EMERALD : BRIGHT_GOLD);
      canvas.setPixel(Math.round(cx + rx), Math.round(cy + ry), col);
    }

    // Single healing cross floating near top
    canvas.drawHealCross(cx - 4, cy - 12, 1, HEAL_EMERALD, HEAL_WHITE);
    canvas.drawHealCross(cx + 4, cy - 8, 1, HEAL_MINT, HEAL_WHITE);
  }

  // FRAME 5: Aegis Equilibrium & Looping Transition (x: 320..383)
  // Clean equilibrium state: anchored shields, soft dome outline, subtle healing motes, loops smoothly
  {
    const fx = 320;
    const cx = fx + 32;
    const cy = 30;

    // Soft ground circle
    canvas.drawEllipseRing(cx, 48, 18, 6, [100, 116, 139, 180]);
    canvas.setPixel(cx - 18, 48, BRIGHT_GOLD);
    canvas.setPixel(cx + 18, 48, BRIGHT_GOLD);

    // Anchored iron pavises
    canvas.drawIronShield(cx - 17, 29, 5, 16, STEEL_HL, IRON_BODY, IRON_SHADOW, OUTLINE_DARK);
    canvas.drawIronShield(cx + 12, 29, 5, 16, STEEL_HL, IRON_BODY, IRON_SHADOW, OUTLINE_DARK);

    // Faint adamantine dome contour
    canvas.drawHexDome(cx, cy, 21, [224, 242, 254, 110], null);

    // 4 Subtle residual healing motes
    canvas.setPixel(cx - 6, cy - 10, HEAL_MINT);
    canvas.setPixel(cx + 6, cy - 10, HEAL_MINT);
    canvas.setPixel(cx - 2, cy - 4, HEAL_EMERALD);
    canvas.setPixel(cx + 2, cy - 4, HEAL_EMERALD);
    canvas.setPixel(cx, cy, BRIGHT_GOLD);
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

const pngBuffer = generateIronFortressSpritesheet();

// Write to public/assets/skills/warrior/iron_fortress.png
const assetsFile = path.join(assetsTargetDir, 'iron_fortress.png');
fs.writeFileSync(assetsFile, pngBuffer);
console.log(`Generated iron_fortress.png (${pngBuffer.length} bytes, 384x64) -> ${assetsFile}`);

// Write copy to public/textures/skills/warrior/iron_fortress.png
const texturesFile = path.join(texturesTargetDir, 'iron_fortress.png');
fs.writeFileSync(texturesFile, pngBuffer);
console.log(`Saved copy to textures -> ${texturesFile}`);

console.log('Iron Fortress spritesheet created successfully.');
