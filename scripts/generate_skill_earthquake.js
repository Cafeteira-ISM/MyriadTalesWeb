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
   * Draws a vertical erupting magma geyser plume
   */
  drawMagmaGeyser(baseX, baseY, height, width, coreCol, midCol, outerCol) {
    baseX = Math.round(baseX);
    baseY = Math.round(baseY);
    const halfW = Math.max(1, Math.floor(width / 2));
    const tipY = baseY - height;

    for (let y = tipY; y <= baseY; y++) {
      const t = (y - tipY) / (height || 1); // 0 at tip, 1 at base
      const span = Math.max(1, Math.round(halfW * (0.3 + 0.7 * t)));

      for (let x = baseX - span; x <= baseX + span; x++) {
        const dist = Math.abs(x - baseX);
        let col = outerCol;
        if (dist === 0 && t > 0.2) {
          col = coreCol;
        } else if (dist <= 1) {
          col = midCol;
        }
        this.setPixel(x, y, col);
      }
    }
  }

  /**
   * Draws a jagged basalt boulder / rock chunk
   */
  drawBasaltRock(x, y, w, h, bodyCol, hlCol, shadowCol) {
    x = Math.round(x);
    y = Math.round(y);
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        if ((dx === 0 && dy === 0) || (dx === w - 1 && dy === 0 && w > 2) || (dx === 0 && dy === h - 1 && h > 2)) {
          continue;
        }
        let col = bodyCol;
        if (dy === 0 || dx === 0) col = hlCol;
        else if (dy === h - 1 || dx === w - 1) col = shadowCol;
        this.setPixel(x + dx, y + dy, col);
      }
    }
  }

  /**
   * Draws soft circular volcanic smoke cloud
   */
  drawSmokeCloud(cx, cy, radius, color) {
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
 * Generates the full 384x64 pixel art spritesheet for Earthquake (6 frames of 64x64).
 */
export function generateEarthquakeSpritesheet() {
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
  const MAGMA_ORANGE = [249, 115, 22, 255];// #f97316
  const FIERY_RED = [220, 38, 38, 255];    // #dc2626
  const DEEP_LAVA = [153, 27, 27, 240];    // #991b1b

  // Charred Basalt Bedrock
  const BASALT_HL = [168, 162, 158, 255];  // #a8a29e
  const BASALT_BODY = [100, 116, 139, 255];// #64748b
  const BASALT_DARK = [41, 37, 36, 255];   // #292524
  const TRENCH_BLACK = [15, 23, 42, 255];  // #0f172a

  // Volcanic Smoke & Ash
  const SMOKE_DARK = [41, 37, 36, 160];
  const SMOKE_MID = [100, 116, 139, 140];
  const SMOKE_LIGHT = [148, 163, 184, 110];

  // Deterministic RNG helper
  function seededRandom(seed) {
    let s = seed;
    return function() {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
  }

  // FRAME 0: Tectonic Rupture & Fault Genesis (x: 0..63)
  // Epicenter shatters, radial cracks split open exposing molten magma, white-hot impact star
  {
    const fx = 0;
    const cx = fx + 32;
    const cy = 34;

    // Radial ground cracks in 8 directions (cross + X)
    const fissures = [
      [cx, cy, cx - 18, cy],
      [cx, cy, cx + 18, cy],
      [cx, cy, cx, cy - 16],
      [cx, cy, cx, cy + 16],
      [cx, cy, cx - 14, cy - 12],
      [cx, cy, cx + 14, cy - 12],
      [cx, cy, cx - 14, cy + 12],
      [cx, cy, cx + 14, cy + 12]
    ];

    fissures.forEach(([x0, y0, x1, y1]) => {
      canvas.drawLine(x0, y0, x1, y1, TRENCH_BLACK);
      // Molten magma glow line inside crack
      const midX = Math.round((x0 + x1) / 2);
      const midY = Math.round((y0 + y1) / 2);
      canvas.setPixel(midX, midY, MAGMA_ORANGE);
      canvas.setPixel(x1, y1, FIERY_RED);
    });

    // Initial kinetic pressure ring (radius ~10)
    canvas.drawCircleRing(cx, cy, 9, [254, 240, 138, 200]);
    canvas.drawCircleRing(cx, cy, 10, WHITE_CORE);
    canvas.drawCircleRing(cx, cy, 11, [249, 115, 22, 180]);

    // Blinding 8-point tectonic impact star at epicenter
    canvas.drawSparkle(cx, cy, 5, WHITE_CORE, BRIGHT_GOLD);

    // Initial magma sparks along cracks
    canvas.setPixel(cx - 10, cy - 2, AMBER_GOLD);
    canvas.setPixel(cx + 10, cy - 2, AMBER_GOLD);
    canvas.setPixel(cx - 2, cy - 10, MAGMA_ORANGE);
    canvas.setPixel(cx + 2, cy + 10, MAGMA_ORANGE);
  }

  // FRAME 1: Magma Eruption & Primary Shockwave (x: 64..127)
  // Geysers of lava shoot upward, boulders launch into air, primary shockwave (radius ~20)
  {
    const fx = 64;
    const cx = fx + 32;
    const cy = 34;

    // Deep glowing fault trenches
    const fissures = [
      [cx, cy, cx - 24, cy - 2],
      [cx, cy, cx + 24, cy - 2],
      [cx, cy, cx - 2, cy - 22],
      [cx, cy, cx + 2, cy + 22],
      [cx, cy, cx - 18, cy - 16],
      [cx, cy, cx + 18, cy - 16],
      [cx, cy, cx - 18, cy + 16],
      [cx, cy, cx + 18, cy + 16]
    ];
    fissures.forEach(([x0, y0, x1, y1]) => {
      canvas.drawLine(x0, y0, x1, y1, TRENCH_BLACK);
      canvas.setPixel(Math.round(x0 * 0.4 + x1 * 0.6), Math.round(y0 * 0.4 + y1 * 0.6), MAGMA_ORANGE);
      canvas.setPixel(Math.round(x0 * 0.2 + x1 * 0.8), Math.round(y0 * 0.2 + y1 * 0.8), FIERY_RED);
    });

    // Expanding primary shockwave ring (radius ~20)
    canvas.drawCircleRing(cx, cy, 19, [254, 240, 138, 220]);
    canvas.drawCircleRing(cx, cy, 20, WHITE_CORE);
    canvas.drawCircleRing(cx, cy, 21, [249, 115, 22, 220]);
    canvas.drawCircleRing(cx, cy, 22, [220, 38, 38, 160]);

    // Magma geyser plumes erupting from fissures
    canvas.drawMagmaGeyser(cx, cy, 18, 5, WHITE_CORE, AMBER_GOLD, FIERY_RED);
    canvas.drawMagmaGeyser(cx - 12, cy - 4, 12, 4, AMBER_GOLD, MAGMA_ORANGE, DEEP_LAVA);
    canvas.drawMagmaGeyser(cx + 12, cy - 4, 12, 4, AMBER_GOLD, MAGMA_ORANGE, DEEP_LAVA);
    canvas.drawMagmaGeyser(cx, cy + 8, 10, 4, AMBER_GOLD, MAGMA_ORANGE, DEEP_LAVA);

    // Ballistic basalt boulders flying into air
    canvas.drawBasaltRock(cx - 8, cy - 22, 4, 4, BASALT_BODY, BASALT_HL, BASALT_DARK);
    canvas.drawBasaltRock(cx + 8, cy - 22, 4, 4, BASALT_BODY, BASALT_HL, BASALT_DARK);
    canvas.drawBasaltRock(cx - 16, cy - 14, 3, 3, BASALT_DARK, BASALT_HL, TRENCH_BLACK);
    canvas.drawBasaltRock(cx + 16, cy - 14, 3, 3, BASALT_DARK, BASALT_HL, TRENCH_BLACK);

    // Initial volcanic smoke puffs
    canvas.drawSmokeCloud(cx - 12, cy - 10, 4, SMOKE_DARK);
    canvas.drawSmokeCloud(cx + 12, cy - 10, 4, SMOKE_DARK);

    // Ejected burning cinders
    const rng = seededRandom(111);
    for (let i = 0; i < 14; i++) {
      const a = rng() * Math.PI * 2;
      const d = 16 + rng() * 8;
      canvas.setPixel(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d), rng() > 0.5 ? BRIGHT_GOLD : MAGMA_ORANGE);
    }
  }

  // FRAME 2: Cataclysmic Apex & Triple Shockwave Nova (x: 128..191)
  // Maximum upheaval: Cascading triple shockwaves (R ~ 30, R ~ 20, R ~ 11), peak magma geysers, rocks at apex
  {
    const fx = 128;
    const cx = fx + 32;
    const cy = 34;

    // Full gaping molten trenches spanning to frame borders
    const trenches = [
      [cx, cy, cx - 28, cy],
      [cx, cy, cx + 28, cy],
      [cx, cy, cx, cy - 26],
      [cx, cy, cx, cy + 26],
      [cx, cy, cx - 22, cy - 20],
      [cx, cy, cx + 22, cy - 20],
      [cx, cy, cx - 22, cy + 20],
      [cx, cy, cx + 22, cy + 20]
    ];
    trenches.forEach(([x0, y0, x1, y1]) => {
      canvas.drawLine(x0, y0, x1, y1, TRENCH_BLACK);
      canvas.drawLine(x0, y0, Math.round((x0 + x1) / 2), Math.round((y0 + y1) / 2), MAGMA_ORANGE);
      canvas.setPixel(x1, y1, FIERY_RED);
    });

    // Cascading Triple Shockwave Nova:
    // Wave 1 (Outer - R ~ 29)
    canvas.drawCircleRing(cx, cy, 28, [254, 240, 138, 220]);
    canvas.drawCircleRing(cx, cy, 29, WHITE_CORE);
    canvas.drawCircleRing(cx, cy, 30, [249, 115, 22, 200]);
    canvas.drawCircleRing(cx, cy, 31, [220, 38, 38, 140]);

    // Wave 2 (Mid - R ~ 19)
    canvas.drawCircleRing(cx, cy, 18, [254, 240, 138, 190]);
    canvas.drawCircleRing(cx, cy, 19, WHITE_CORE);
    canvas.drawCircleRing(cx, cy, 20, [250, 204, 21, 200]);

    // Wave 3 (Inner - R ~ 10)
    canvas.drawCircleRing(cx, cy, 9, WHITE_CORE);
    canvas.drawCircleRing(cx, cy, 10, [254, 240, 138, 240]);

    // Massive central magma fountain (height 26, reaching y: 8)
    canvas.drawMagmaGeyser(cx, cy, 24, 6, WHITE_CORE, BRIGHT_GOLD, MAGMA_ORANGE);
    canvas.drawMagmaGeyser(cx - 14, cy - 4, 18, 5, BRIGHT_GOLD, MAGMA_ORANGE, FIERY_RED);
    canvas.drawMagmaGeyser(cx + 14, cy - 4, 18, 5, BRIGHT_GOLD, MAGMA_ORANGE, FIERY_RED);

    // Huge basalt rocks suspended at highest peak (y: 6..12)
    canvas.drawBasaltRock(cx - 6, 6, 5, 5, BASALT_BODY, BASALT_HL, BASALT_DARK);
    canvas.drawBasaltRock(cx + 6, 8, 4, 5, BASALT_BODY, BASALT_HL, BASALT_DARK);
    canvas.drawBasaltRock(cx - 20, 14, 4, 4, BASALT_DARK, BASALT_HL, TRENCH_BLACK);
    canvas.drawBasaltRock(cx + 20, 14, 4, 4, BASALT_DARK, BASALT_HL, TRENCH_BLACK);

    // Stun / Impact sparkles at the outer perimeter
    canvas.drawSparkle(cx + 29, cy, 2, WHITE_CORE, BRIGHT_GOLD);
    canvas.drawSparkle(cx - 29, cy, 2, WHITE_CORE, BRIGHT_GOLD);
    canvas.drawSparkle(cx, cy - 29, 2, WHITE_CORE, BRIGHT_GOLD);
    canvas.drawSparkle(cx, cy + 29, 2, WHITE_CORE, BRIGHT_GOLD);

    // 22 Burning embers spraying in 360 degrees
    const rng = seededRandom(222);
    for (let i = 0; i < 22; i++) {
      const a = rng() * Math.PI * 2;
      const d = 22 + rng() * 9;
      const rVal = rng();
      const col = rVal > 0.6 ? WHITE_CORE : (rVal > 0.35 ? BRIGHT_GOLD : (rVal > 0.15 ? MAGMA_ORANGE : FIERY_RED));
      canvas.setPixel(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d), col);
    }
  }

  // FRAME 3: Subducting Upheaval & Falling Basalt (x: 192..255)
  // Outer shockwave breaks into dashed ripples (R ~ 31), rocks plunge down, magma pools in trenches, thick smoke
  {
    const fx = 192;
    const cx = fx + 32;
    const cy = 34;

    // Glowing trenches on floor
    const trenches = [
      [cx, cy, cx - 26, cy],
      [cx, cy, cx + 26, cy],
      [cx, cy, cx, cy - 24],
      [cx, cy, cx, cy + 24],
      [cx, cy, cx - 20, cy - 18],
      [cx, cy, cx + 20, cy - 18],
      [cx, cy, cx - 20, cy + 18],
      [cx, cy, cx + 20, cy + 18]
    ];
    trenches.forEach(([x0, y0, x1, y1]) => {
      canvas.drawLine(x0, y0, x1, y1, TRENCH_BLACK);
      canvas.setPixel(Math.round(x0 * 0.5 + x1 * 0.5), Math.round(y0 * 0.5 + y1 * 0.5), MAGMA_ORANGE);
    });

    // Dashed outer dissipating shockwave arc (R ~ 31)
    canvas.drawDashedCircleRing(cx, cy, 31, [250, 204, 21, 160], 5, 3);
    canvas.drawDashedCircleRing(cx, cy, 32, [249, 115, 22, 120], 3, 4);

    // Subsided bubbling lava pool at center
    canvas.drawCircleRing(cx, cy, 6, MAGMA_ORANGE);
    canvas.drawCircleRing(cx, cy, 5, AMBER_GOLD);
    canvas.setPixel(cx, cy, WHITE_CORE);

    // Falling basalt boulders plunging downward (y: 18..28)
    canvas.drawBasaltRock(cx - 7, 20, 5, 4, BASALT_BODY, BASALT_HL, BASALT_DARK);
    canvas.drawBasaltRock(cx + 7, 22, 4, 4, BASALT_BODY, BASALT_HL, BASALT_DARK);
    canvas.drawBasaltRock(cx - 18, 24, 4, 3, BASALT_DARK, BASALT_HL, TRENCH_BLACK);
    canvas.drawBasaltRock(cx + 18, 24, 4, 3, BASALT_DARK, BASALT_HL, TRENCH_BLACK);

    // Mushrooming dark volcanic smoke clouds
    canvas.drawSmokeCloud(cx - 16, cy - 12, 6, SMOKE_DARK);
    canvas.drawSmokeCloud(cx + 16, cy - 12, 6, SMOKE_DARK);
    canvas.drawSmokeCloud(cx, cy - 18, 6, SMOKE_MID);
    canvas.drawSmokeCloud(cx - 10, cy + 8, 5, SMOKE_DARK);
    canvas.drawSmokeCloud(cx + 10, cy + 8, 5, SMOKE_DARK);

    // Cooling embers drifting
    const rng = seededRandom(333);
    for (let i = 0; i < 12; i++) {
      const a = rng() * Math.PI * 2;
      const d = 16 + rng() * 12;
      canvas.setPixel(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d), rng() > 0.5 ? MAGMA_ORANGE : FIERY_RED);
    }
  }

  // FRAME 4: Ground Collapse & Smoking Rubble (x: 256..319)
  // Boulders hit floor and shatter into rubble, ash rolls across ground, cooling ember veins
  {
    const fx = 256;
    const cx = fx + 32;
    const cy = 34;

    // Cooling fissure trenches
    const trenches = [
      [cx, cy, cx - 22, cy],
      [cx, cy, cx + 22, cy],
      [cx, cy, cx, cy - 20],
      [cx, cy, cx, cy + 20],
      [cx, cy, cx - 16, cy - 14],
      [cx, cy, cx + 16, cy - 14],
      [cx, cy, cx - 16, cy + 14],
      [cx, cy, cx + 16, cy + 14]
    ];
    trenches.forEach(([x0, y0, x1, y1]) => {
      canvas.drawLine(x0, y0, x1, y1, TRENCH_BLACK);
      canvas.setPixel(Math.round(x0 * 0.6 + x1 * 0.4), Math.round(y0 * 0.6 + y1 * 0.4), DEEP_LAVA);
    });

    // Shattered basalt rubble chunks on ground
    canvas.drawBasaltRock(cx - 8, cy - 4, 4, 3, BASALT_BODY, BASALT_HL, BASALT_DARK);
    canvas.drawBasaltRock(cx + 8, cy - 4, 4, 3, BASALT_BODY, BASALT_HL, BASALT_DARK);
    canvas.drawBasaltRock(cx - 16, cy + 6, 3, 2, BASALT_DARK, BASALT_HL, TRENCH_BLACK);
    canvas.drawBasaltRock(cx + 16, cy + 6, 3, 2, BASALT_DARK, BASALT_HL, TRENCH_BLACK);
    canvas.drawBasaltRock(cx, cy + 8, 3, 2, BASALT_BODY, BASALT_HL, BASALT_DARK);

    // Expanding rolling volcanic smoke & ash
    canvas.drawSmokeCloud(cx - 20, cy - 6, 6, SMOKE_MID);
    canvas.drawSmokeCloud(cx + 20, cy - 6, 6, SMOKE_MID);
    canvas.drawSmokeCloud(cx - 8, cy - 14, 5, SMOKE_LIGHT);
    canvas.drawSmokeCloud(cx + 8, cy - 14, 5, SMOKE_LIGHT);
    canvas.drawSmokeCloud(cx, cy + 12, 5, SMOKE_DARK);

    // Fading red embers in trenches
    canvas.setPixel(cx - 6, cy, FIERY_RED);
    canvas.setPixel(cx + 6, cy, FIERY_RED);
    canvas.setPixel(cx, cy - 6, DEEP_LAVA);
    canvas.setPixel(cx, cy + 6, DEEP_LAVA);
  }

  // FRAME 5: Smoldering Fissures & Dissipating Ash (x: 320..383)
  // Deep cold fault trenches, settled rubble, fading smoke wisps, clean return to full transparency
  {
    const fx = 320;
    const cx = fx + 32;
    const cy = 34;

    // Cold dark bedrock fissures
    const trenches = [
      [cx, cy, cx - 18, cy],
      [cx, cy, cx + 18, cy],
      [cx, cy, cx, cy - 16],
      [cx, cy, cx, cy + 16],
      [cx, cy, cx - 12, cy - 10],
      [cx, cy, cx + 12, cy - 10],
      [cx, cy, cx - 12, cy + 10],
      [cx, cy, cx + 12, cy + 10]
    ];
    trenches.forEach(([x0, y0, x1, y1]) => {
      canvas.drawLine(x0, y0, x1, y1, [41, 37, 36, 180]);
    });

    // Settled basalt pebbles
    canvas.setPixel(cx - 8, cy - 2, BASALT_DARK);
    canvas.setPixel(cx + 8, cy - 2, BASALT_DARK);
    canvas.setPixel(cx - 12, cy + 4, BASALT_DARK);
    canvas.setPixel(cx + 12, cy + 4, BASALT_DARK);
    canvas.setPixel(cx, cy + 6, BASALT_DARK);

    // Dissolving smoke wisps
    canvas.drawSmokeCloud(cx - 14, cy - 8, 4, [100, 116, 139, 60]);
    canvas.drawSmokeCloud(cx + 14, cy - 8, 4, [100, 116, 139, 60]);
    canvas.drawSmokeCloud(cx, cy - 12, 3, [148, 163, 184, 45]);
    canvas.drawSmokeCloud(cx, cy + 8, 3, [100, 116, 139, 50]);

    // Faint dying embers
    canvas.setPixel(cx - 3, cy, [153, 27, 27, 100]);
    canvas.setPixel(cx + 3, cy, [153, 27, 27, 100]);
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

const pngBuffer = generateEarthquakeSpritesheet();

// Write to public/assets/skills/warrior/earthquake.png
const assetsFile = path.join(assetsTargetDir, 'earthquake.png');
fs.writeFileSync(assetsFile, pngBuffer);
console.log(`Generated earthquake.png (${pngBuffer.length} bytes, 384x64) -> ${assetsFile}`);

// Write copy to public/textures/skills/warrior/earthquake.png
const texturesFile = path.join(texturesTargetDir, 'earthquake.png');
fs.writeFileSync(texturesFile, pngBuffer);
console.log(`Saved copy to textures -> ${texturesFile}`);

console.log('Earthquake spritesheet created successfully.');
