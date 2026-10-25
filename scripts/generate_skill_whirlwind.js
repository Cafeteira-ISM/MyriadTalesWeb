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
   * Draws a sweeping curved crescent slash blade
   */
  drawCrescentBlade(cx, cy, radius, angleStart, angleEnd, maxThickness, palette, outlineColor) {
    const angleRange = angleEnd - angleStart;
    const steps = Math.max(80, Math.round(radius * Math.abs(angleRange) * 5));

    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const angle = angleStart + t * angleRange;
      const sinT = Math.sin(t * Math.PI);
      const thickness = Math.max(1, Math.round(maxThickness * Math.pow(sinT, 0.7)));

      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);

      const halfThick = thickness / 2;
      for (let offset = -halfThick; offset <= halfThick; offset++) {
        const curR = radius + offset;
        const px = Math.round(cx + curR * cosA);
        const py = Math.round(cy + curR * sinA);

        const normDist = (offset + halfThick) / (thickness || 1); // 0 (inner) to 1 (outer)

        let col;
        if (normDist > 0.8) {
          col = palette.outer || palette.core;
        } else if (normDist > 0.45) {
          col = palette.core;
        } else if (normDist > 0.2) {
          col = palette.inner;
        } else {
          col = palette.trailing;
        }

        this.setPixel(px, py, col);
      }

      // Outline at outer/inner rims
      if (outlineColor && outlineColor[3] > 0) {
        const outR = radius + halfThick + 1;
        const inR = radius - halfThick - 1;
        if (sinT > 0.2) {
          this.setPixel(Math.round(cx + outR * cosA), Math.round(cy + outR * sinA), outlineColor);
          this.setPixel(Math.round(cx + inR * cosA), Math.round(cy + inR * sinA), outlineColor);
        }
      }
    }
  }

  /**
   * Draws dashed circular arc
   */
  drawDashedArc(cx, cy, radius, angleStart, angleEnd, color, dashLen = 4, gapLen = 3) {
    const angleRange = angleEnd - angleStart;
    const totalSteps = Math.round(radius * Math.abs(angleRange) * 3);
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
 * Generates the full 384x64 pixel art spritesheet for Whirlwind (6 frames of 64x64).
 */
export function generateWhirlwindSpritesheet() {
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
  const KINETIC_ORANGE = [249, 115, 22, 240]; // #f97316
  const FIERY_RAGE = [234, 88, 12, 220];   // #ea580c
  const EMBER_RED = [185, 28, 28, 200];    // #b91c1c

  const STEEL_BRIGHT = [241, 245, 249, 255];// #f1f5f9
  const STEEL_MID = [203, 213, 225, 210];   // #cbd5e1
  const STEEL_DARK = [148, 163, 184, 170];  // #94a3b8
  const SLATE_SHADOW = [71, 85, 105, 130];  // #475569
  const OUTLINE_DARK = [15, 23, 42, 220];   // #0f172a

  // Deterministic RNG helper
  function seededRandom(seed) {
    let s = seed;
    return function() {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
  }

  // Draw each of the 6 frames
  for (let frame = 0; frame < FRAME_COUNT; frame++) {
    const fx = frame * FRAME_WIDTH;
    const cx = fx + 32;
    const cy = 32;

    // Base rotation angle for this frame (60 deg per frame -> 360 deg seamless loop!)
    const baseAngle = frame * ((Math.PI * 2) / FRAME_COUNT);

    // Subtle ground rotation wind ellipse (feet area y: 46)
    for (let a = 0; a < Math.PI * 2; a += 0.2) {
      const rx = 18;
      const ry = 6;
      const px = Math.round(cx + Math.cos(a + baseAngle) * rx);
      const py = Math.round(cy + 14 + Math.sin(a + baseAngle) * ry);
      canvas.setPixel(px, py, [203, 213, 225, 90]);
    }

    // Outer vortex dashed wind perimeter (R ~ 28..30)
    canvas.drawDashedArc(cx, cy, 29, baseAngle, baseAngle + Math.PI * 2, [203, 213, 225, 110], 4, 4);

    // 2 Opposing Primary Heavy Slashing Blades (offset by 180 deg / Math.PI)
    for (let arm = 0; arm < 2; arm++) {
      const armAngle = baseAngle + arm * Math.PI;

      // Arc span: covers ~130 degrees of rotational cut
      const arcSpan = Math.PI * 0.72;
      const aStart = armAngle - arcSpan * 0.5;
      const aEnd = armAngle + arcSpan * 0.5;

      const R_OUTER = 26;

      // Secondary trailing vacuum arc (slightly inside)
      canvas.drawCrescentBlade(
        cx, cy, R_OUTER - 4,
        aStart + 0.1, aEnd - 0.2,
        3.0,
        {
          outer: STEEL_BRIGHT,
          core: STEEL_MID,
          inner: STEEL_DARK,
          trailing: SLATE_SHADOW
        },
        null
      );

      // Primary heavy curved cutting blade
      canvas.drawCrescentBlade(
        cx, cy, R_OUTER,
        aStart, aEnd,
        5.5,
        {
          outer: BRIGHT_GOLD,
          core: WHITE_CORE,
          inner: STEEL_BRIGHT,
          trailing: STEEL_DARK
        },
        OUTLINE_DARK
      );

      // Leading blade tip: razor sharp glint at cutting edge (aEnd)
      const tipX = Math.round(cx + R_OUTER * Math.cos(aEnd));
      const tipY = Math.round(cy + R_OUTER * Math.sin(aEnd));
      canvas.drawSparkle(tipX, tipY, 2, WHITE_CORE, BRIGHT_GOLD);

      // Secondary glint at blade apex
      const midA = armAngle;
      const midX = Math.round(cx + R_OUTER * Math.cos(midA));
      const midY = Math.round(cy + R_OUTER * Math.sin(midA));
      canvas.setPixel(midX, midY, WHITE_CORE);
      canvas.setPixel(midX + 1, midY, BRIGHT_GOLD);

      // High-speed inner vortex swirl at R ~ 16
      const inStart = armAngle + Math.PI * 0.2;
      const inEnd = armAngle + Math.PI * 0.7;
      canvas.drawCrescentBlade(
        cx, cy, 16,
        inStart, inEnd,
        2.5,
        {
          outer: BRIGHT_GOLD,
          core: AMBER_GOLD,
          inner: STEEL_MID,
          trailing: SLATE_SHADOW
        },
        null
      );
    }

    // Tangential centrifugal friction sparks spraying outward in the direction of rotation
    const rng = seededRandom(1000 + frame * 37);
    const sparkCount = 14;
    for (let i = 0; i < sparkCount; i++) {
      // Pick random angle along the cutting edge
      const angle = baseAngle + rng() * Math.PI * 2;
      // Distance pushes outward past blade perimeter (26 to 31px)
      const dist = 26 + rng() * 5;
      const sx = Math.round(cx + dist * Math.cos(angle));
      const sy = Math.round(cy + dist * Math.sin(angle));

      const rVal = rng();
      const col = rVal > 0.6 ? WHITE_CORE : (rVal > 0.35 ? BRIGHT_GOLD : (rVal > 0.15 ? AMBER_GOLD : FIERY_RAGE));
      canvas.setPixel(sx, sy, col);
    }

    // Central whirlwind eye: small circular wind swirls (clear center for hero body)
    canvas.setPixel(cx - 2, cy - 2, BRIGHT_GOLD);
    canvas.setPixel(cx + 2, cy + 2, BRIGHT_GOLD);
    canvas.setPixel(cx - 2, cy + 2, AMBER_GOLD);
    canvas.setPixel(cx + 2, cy - 2, AMBER_GOLD);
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

const pngBuffer = generateWhirlwindSpritesheet();

// Write to public/assets/skills/warrior/whirlwind.png
const assetsFile = path.join(assetsTargetDir, 'whirlwind.png');
fs.writeFileSync(assetsFile, pngBuffer);
console.log(`Generated whirlwind.png (${pngBuffer.length} bytes, 384x64) -> ${assetsFile}`);

// Write copy to public/textures/skills/warrior/whirlwind.png
const texturesFile = path.join(texturesTargetDir, 'whirlwind.png');
fs.writeFileSync(texturesFile, pngBuffer);
console.log(`Saved copy to textures -> ${texturesFile}`);

console.log('Whirlwind spritesheet created successfully.');
