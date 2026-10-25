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
   * Draws a curved cone wavefront arc (from angleStart to angleEnd)
   */
  drawConeArc(ox, oy, radius, angleStart, angleEnd, color, step = 0.02) {
    for (let a = angleStart; a <= angleEnd; a += step) {
      const px = Math.round(ox + Math.cos(a) * radius);
      const py = Math.round(oy + Math.sin(a) * radius);
      this.setPixel(px, py, color);
    }
  }

  /**
   * Draws a dashed cone wavefront arc
   */
  drawDashedConeArc(ox, oy, radius, angleStart, angleEnd, color, dashLen = 4, gapLen = 3) {
    const angleRange = angleEnd - angleStart;
    const totalSteps = Math.round(radius * angleRange * 4);
    let counter = 0;
    let drawing = true;

    for (let s = 0; s <= totalSteps; s++) {
      const a = angleStart + (s / totalSteps) * angleRange;
      if (drawing) {
        const px = Math.round(ox + Math.cos(a) * radius);
        const py = Math.round(oy + Math.sin(a) * radius);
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
   * Draws a sharp triangular rock spire / spike protruding from ground.
   * (baseX, baseY) is the center of the base, height is in pixels, baseWidth is width at base.
   */
  drawRockSpike(baseX, baseY, height, baseWidth, bodyColor, hlColor, shadowColor, outlineColor) {
    baseX = Math.round(baseX);
    baseY = Math.round(baseY);
    const halfW = Math.max(1, Math.floor(baseWidth / 2));
    const tipX = baseX;
    const tipY = baseY - height;

    for (let y = tipY; y <= baseY; y++) {
      const progress = (y - tipY) / (height || 1); // 0 at tip, 1 at base
      const span = Math.round(progress * halfW);

      for (let x = baseX - span; x <= baseX + span; x++) {
        let col = bodyColor;
        if (x === baseX - span) {
          col = hlColor; // illuminated left facet
        } else if (x === baseX + span) {
          col = shadowColor; // shaded right facet
        } else if (x < baseX) {
          col = hlColor;
        } else {
          col = bodyColor;
        }
        this.setPixel(x, y, col);
      }
    }

    // Outline
    if (outlineColor && outlineColor[3] > 0) {
      this.drawLine(baseX - halfW - 1, baseY + 1, tipX, tipY - 1, outlineColor);
      this.drawLine(tipX, tipY - 1, baseX + halfW + 1, baseY + 1, outlineColor);
      this.drawLine(baseX - halfW - 1, baseY + 1, baseX + halfW + 1, baseY + 1, outlineColor);
    }
  }

  /**
   * Draws soft circular dust puff
   */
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

  /**
   * Draws a small rock pebble
   */
  drawPebble(x, y, w, h, bodyColor, hlColor, shadowColor) {
    x = Math.round(x);
    y = Math.round(y);
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        let col = bodyColor;
        if (dy === 0 || dx === 0) col = hlColor;
        if (dy === h - 1 || dx === w - 1) col = shadowColor;
        this.setPixel(x + dx, y + dy, col);
      }
    }
  }
}

/**
 * Generates the full 384x64 pixel art spritesheet for Ground Slam (6 frames of 64x64).
 */
export function generateGroundSlamSpritesheet() {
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

  const STONE_HL = [214, 211, 209, 255];    // #d6d3d1
  const STONE_LIGHT = [168, 162, 158, 255]; // #a8a29e
  const STONE_BODY = [120, 113, 108, 255];  // #78716c
  const STONE_DARK = [68, 64, 60, 255];     // #44403c
  const CRACK_BLACK = [28, 25, 23, 255];    // #1c1917

  const DUST_LIGHT = [203, 213, 225, 170];  // #cbd5e1
  const DUST_MID = [148, 163, 184, 140];    // #94a3b8
  const DUST_DARK = [71, 85, 105, 100];     // #475569

  const CONE_A_MIN = -Math.PI / 6; // -30 deg
  const CONE_A_MAX = +Math.PI / 6; // +30 deg

  // Deterministic RNG helper
  function seededRandom(seed) {
    let s = seed;
    return function() {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
  }

  // FRAME 0: Origin Strike & Initial Fissure Split (x: 0..63)
  // Slam strikes down at origin (ox: 8, oy: 32). Flash of impact, fissures cracking outward into cone
  {
    const fx = 0;
    const ox = fx + 8;
    const oy = 32;

    // Center fissure cracking forward
    canvas.drawLine(ox, oy, ox + 16, oy, CRACK_BLACK);
    canvas.drawLine(ox + 16, oy, ox + 22, oy - 1, CRACK_BLACK);
    canvas.setPixel(ox + 22, oy - 1, STONE_LIGHT);

    // Diagonal fissures spreading along 60 deg cone
    canvas.drawLine(ox, oy, ox + 14, oy - 6, CRACK_BLACK);
    canvas.drawLine(ox + 14, oy - 6, ox + 18, oy - 8, CRACK_BLACK);
    canvas.setPixel(ox + 18, oy - 8, STONE_LIGHT);

    canvas.drawLine(ox, oy, ox + 14, oy + 6, CRACK_BLACK);
    canvas.drawLine(ox + 14, oy + 6, ox + 18, oy + 8, CRACK_BLACK);
    canvas.setPixel(ox + 18, oy + 8, STONE_LIGHT);

    // Downward & forward kinetic force streaks
    canvas.drawLine(ox - 3, oy - 14, ox, oy, [254, 240, 138, 220]);
    canvas.drawLine(ox, oy - 18, ox, oy, WHITE_CORE);
    canvas.drawLine(ox, oy, ox + 12, oy - 4, [250, 204, 21, 200]);
    canvas.drawLine(ox, oy, ox + 12, oy + 4, [250, 204, 21, 200]);

    // Initial small rock spike budding at x: ox + 12
    canvas.drawRockSpike(ox + 12, oy + 2, 5, 3, STONE_BODY, STONE_HL, STONE_DARK, CRACK_BLACK);

    // Central impact glint
    canvas.drawSparkle(ox + 2, oy, 4, WHITE_CORE, BRIGHT_GOLD);

    // Friction sparks
    canvas.setPixel(ox + 6, oy - 5, AMBER_GOLD);
    canvas.setPixel(ox + 7, oy + 5, BRIGHT_GOLD);
    canvas.setPixel(ox + 14, oy - 2, FIERY_ORANGE);
    canvas.setPixel(ox + 15, oy + 3, AMBER_GOLD);
  }

  // FRAME 1: Near-Zone Eruption & Seismic Wave Surge (x: 64..127)
  // Shockwave pushes into D ~ 22px, near-zone spikes erupt violently, fissures branch forward
  {
    const fx = 64;
    const ox = fx + 8;
    const oy = 32;

    // Deep fissures expanding through cone
    canvas.drawLine(ox, oy, ox + 18, oy, CRACK_BLACK);
    canvas.drawLine(ox + 18, oy, ox + 32, oy, CRACK_BLACK);
    canvas.drawLine(ox + 18, oy, ox + 28, oy - 10, CRACK_BLACK);
    canvas.drawLine(ox + 18, oy, ox + 28, oy + 10, CRACK_BLACK);

    // Near-zone rock spikes bursting up
    // Central spike (tallest)
    canvas.drawRockSpike(ox + 18, oy + 2, 8, 4, STONE_BODY, STONE_HL, STONE_DARK, CRACK_BLACK);
    // Upper spike
    canvas.drawRockSpike(ox + 24, oy - 8, 6, 3, STONE_BODY, STONE_HL, STONE_DARK, CRACK_BLACK);
    // Lower spike
    canvas.drawRockSpike(ox + 24, oy + 8, 6, 3, STONE_BODY, STONE_HL, STONE_DARK, CRACK_BLACK);

    // Primary seismic shockwave arc (radius ~22px) spanning -30 to +30 deg
    canvas.drawConeArc(ox, oy, 21, CONE_A_MIN, CONE_A_MAX, [254, 240, 138, 200]);
    canvas.drawConeArc(ox, oy, 22, CONE_A_MIN, CONE_A_MAX, WHITE_CORE);
    canvas.drawConeArc(ox, oy, 23, CONE_A_MIN, CONE_A_MAX, [250, 204, 21, 220]);
    canvas.drawConeArc(ox, oy, 24, CONE_A_MIN, CONE_A_MAX, [249, 115, 22, 160]);

    // Stun sparkle on the wavefront
    canvas.drawSparkle(ox + 22, oy, 2, WHITE_CORE, BRIGHT_GOLD);
    canvas.drawSparkle(Math.round(ox + 22 * Math.cos(CONE_A_MIN)), Math.round(oy + 22 * Math.sin(CONE_A_MIN)), 1, BRIGHT_GOLD, AMBER_GOLD);
    canvas.drawSparkle(Math.round(ox + 22 * Math.cos(CONE_A_MAX)), Math.round(oy + 22 * Math.sin(CONE_A_MAX)), 1, BRIGHT_GOLD, AMBER_GOLD);

    // Ejected rock shards
    canvas.drawPebble(ox + 14, oy - 12, 2, 2, STONE_DARK, STONE_HL, CRACK_BLACK);
    canvas.drawPebble(ox + 14, oy + 11, 2, 2, STONE_DARK, STONE_HL, CRACK_BLACK);
    canvas.drawPebble(ox + 26, oy - 14, 2, 2, STONE_BODY, STONE_HL, STONE_DARK);
    canvas.drawPebble(ox + 26, oy + 13, 2, 2, STONE_BODY, STONE_HL, STONE_DARK);

    // Dust puffs at spike roots
    canvas.drawDustPuff(ox + 18, oy + 4, 3, DUST_MID);
    canvas.drawDustPuff(ox + 24, oy - 6, 3, DUST_MID);
    canvas.drawDustPuff(ox + 24, oy + 10, 3, DUST_MID);
  }

  // FRAME 2: Mid-Cone Spire Thrust & Shock Expansion (x: 128..191)
  // Wave advances to D ~ 38px, massive mid spires emerge, intense golden stun shockwave
  {
    const fx = 128;
    const ox = fx + 8;
    const oy = 32;

    // Fissures fully spanning toward D ~ 44px
    canvas.drawLine(ox, oy, ox + 36, oy, CRACK_BLACK);
    canvas.drawLine(ox + 36, oy, ox + 44, oy, CRACK_BLACK);
    canvas.drawLine(ox + 18, oy - 7, ox + 36, oy - 14, CRACK_BLACK);
    canvas.drawLine(ox + 18, oy + 7, ox + 36, oy + 14, CRACK_BLACK);

    // Residual older spikes in near zone (now settling slightly)
    canvas.drawRockSpike(ox + 18, oy + 2, 6, 4, STONE_DARK, STONE_BODY, CRACK_BLACK, CRACK_BLACK);

    // Major mid-cone spires erupting
    // Central huge spike
    canvas.drawRockSpike(ox + 32, oy + 3, 12, 5, STONE_BODY, STONE_HL, STONE_DARK, CRACK_BLACK);
    // Upper mid spike
    canvas.drawRockSpike(ox + 34, oy - 12, 9, 4, STONE_BODY, STONE_HL, STONE_DARK, CRACK_BLACK);
    // Lower mid spike
    canvas.drawRockSpike(ox + 34, oy + 13, 9, 4, STONE_BODY, STONE_HL, STONE_DARK, CRACK_BLACK);

    // Advancing main shockwave arc (radius ~38px)
    canvas.drawConeArc(ox, oy, 36, CONE_A_MIN - 0.05, CONE_A_MAX + 0.05, [254, 240, 138, 200]);
    canvas.drawConeArc(ox, oy, 37, CONE_A_MIN, CONE_A_MAX, WHITE_CORE);
    canvas.drawConeArc(ox, oy, 38, CONE_A_MIN, CONE_A_MAX, [250, 204, 21, 230]);
    canvas.drawConeArc(ox, oy, 39, CONE_A_MIN, CONE_A_MAX, [249, 115, 22, 170]);

    // Secondary inner shockwave arc (radius ~24px)
    canvas.drawConeArc(ox, oy, 24, CONE_A_MIN, CONE_A_MAX, [203, 213, 225, 140]);

    // Stun starlets / daze stars on wavefront
    canvas.drawSparkle(ox + 37, oy, 3, WHITE_CORE, BRIGHT_GOLD);
    const tipUpperX = Math.round(ox + 37 * Math.cos(CONE_A_MIN));
    const tipUpperY = Math.round(oy + 37 * Math.sin(CONE_A_MIN));
    canvas.drawSparkle(tipUpperX, tipUpperY, 2, WHITE_CORE, BRIGHT_GOLD);

    const tipLowerX = Math.round(ox + 37 * Math.cos(CONE_A_MAX));
    const tipLowerY = Math.round(oy + 37 * Math.sin(CONE_A_MAX));
    canvas.drawSparkle(tipLowerX, tipLowerY, 2, WHITE_CORE, BRIGHT_GOLD);

    // Flying rock debris
    canvas.drawPebble(ox + 28, oy - 18, 3, 2, STONE_DARK, STONE_HL, CRACK_BLACK);
    canvas.drawPebble(ox + 28, oy + 17, 3, 2, STONE_DARK, STONE_HL, CRACK_BLACK);
    canvas.drawPebble(ox + 40, oy - 4, 2, 2, STONE_BODY, STONE_HL, STONE_DARK);
    canvas.drawPebble(ox + 40, oy + 5, 2, 2, STONE_BODY, STONE_HL, STONE_DARK);

    // Billowing dust clouds in cone
    canvas.drawDustPuff(ox + 30, oy - 10, 4, DUST_LIGHT);
    canvas.drawDustPuff(ox + 30, oy + 12, 4, DUST_LIGHT);
    canvas.drawDustPuff(ox + 22, oy, 4, DUST_MID);
  }

  // FRAME 3: Terminal Eruption & Maximum Cone Reach (x: 192..255)
  // Apex of the 60° cone! Spans forward to D ~ 52px (touching frame limits y: 8..56)
  {
    const fx = 192;
    const ox = fx + 8;
    const oy = 32;

    // Full fissure web throughout the cone
    canvas.drawLine(ox, oy, ox + 48, oy, CRACK_BLACK);
    canvas.drawLine(ox + 24, oy - 10, ox + 46, oy - 18, CRACK_BLACK);
    canvas.drawLine(ox + 24, oy + 10, ox + 46, oy + 18, CRACK_BLACK);

    // Mid spires standing
    canvas.drawRockSpike(ox + 30, oy + 3, 10, 5, STONE_BODY, STONE_HL, STONE_DARK, CRACK_BLACK);

    // Terminal outer rock spires erupting at cone perimeter
    // Central terminal column
    canvas.drawRockSpike(ox + 46, oy + 3, 13, 5, STONE_BODY, STONE_HL, STONE_DARK, CRACK_BLACK);
    // Upper outer spike
    canvas.drawRockSpike(ox + 44, oy - 18, 10, 4, STONE_BODY, STONE_HL, STONE_DARK, CRACK_BLACK);
    // Lower outer spike
    canvas.drawRockSpike(ox + 44, oy + 19, 10, 4, STONE_BODY, STONE_HL, STONE_DARK, CRACK_BLACK);

    // Terminal shockwave arc at maximum distance (radius ~50px)
    canvas.drawConeArc(ox, oy, 49, CONE_A_MIN - 0.04, CONE_A_MAX + 0.04, [254, 240, 138, 220]);
    canvas.drawConeArc(ox, oy, 50, CONE_A_MIN, CONE_A_MAX, WHITE_CORE);
    canvas.drawConeArc(ox, oy, 51, CONE_A_MIN, CONE_A_MAX, [250, 204, 21, 200]);
    canvas.drawConeArc(ox, oy, 52, CONE_A_MIN, CONE_A_MAX, [249, 115, 22, 140]);

    // Stun stars erupting at perimeter
    canvas.drawSparkle(ox + 50, oy, 3, WHITE_CORE, BRIGHT_GOLD);
    const termUpX = Math.round(ox + 50 * Math.cos(CONE_A_MIN));
    const termUpY = Math.round(oy + 50 * Math.sin(CONE_A_MIN));
    canvas.drawSparkle(termUpX, termUpY, 2, WHITE_CORE, BRIGHT_GOLD);

    const termDownX = Math.round(ox + 50 * Math.cos(CONE_A_MAX));
    const termDownY = Math.round(oy + 50 * Math.sin(CONE_A_MAX));
    canvas.drawSparkle(termDownX, termDownY, 2, WHITE_CORE, BRIGHT_GOLD);

    // Intermediate stun sparks along arc
    const midUpX = Math.round(ox + 50 * Math.cos(CONE_A_MIN / 2));
    const midUpY = Math.round(oy + 50 * Math.sin(CONE_A_MIN / 2));
    canvas.drawSparkle(midUpX, midUpY, 1, BRIGHT_GOLD, AMBER_GOLD);

    const midDownX = Math.round(ox + 50 * Math.cos(CONE_A_MAX / 2));
    const midDownY = Math.round(oy + 50 * Math.sin(CONE_A_MAX / 2));
    canvas.drawSparkle(midDownX, midDownY, 1, BRIGHT_GOLD, AMBER_GOLD);

    // Dense dust billows across entire cone
    canvas.drawDustPuff(ox + 40, oy - 14, 5, DUST_LIGHT);
    canvas.drawDustPuff(ox + 40, oy + 15, 5, DUST_LIGHT);
    canvas.drawDustPuff(ox + 46, oy, 5, DUST_LIGHT);
    canvas.drawDustPuff(ox + 28, oy, 4, DUST_MID);
  }

  // FRAME 4: Shockwave Dissipation & Sinking Spikes (x: 256..319)
  // Shockwave breaks into segmented dashed ripples at x ~ 54..60, spires begin crumbling into rubble
  {
    const fx = 256;
    const ox = fx + 8;
    const oy = 32;

    // Residual fissures
    canvas.drawLine(ox, oy, ox + 42, oy, STONE_DARK);
    canvas.drawLine(ox + 20, oy - 8, ox + 40, oy - 14, STONE_DARK);
    canvas.drawLine(ox + 20, oy + 8, ox + 40, oy + 14, STONE_DARK);

    // Crumbling spires (reduced heights)
    canvas.drawRockSpike(ox + 28, oy + 2, 5, 4, STONE_DARK, STONE_BODY, CRACK_BLACK, null);
    canvas.drawRockSpike(ox + 42, oy + 2, 7, 4, STONE_BODY, STONE_LIGHT, STONE_DARK, CRACK_BLACK);
    canvas.drawRockSpike(ox + 40, oy - 12, 5, 3, STONE_BODY, STONE_LIGHT, STONE_DARK, CRACK_BLACK);
    canvas.drawRockSpike(ox + 40, oy + 13, 5, 3, STONE_BODY, STONE_LIGHT, STONE_DARK, CRACK_BLACK);

    // Dispersing dashed shockwave arcs at perimeter
    canvas.drawDashedConeArc(ox, oy, 53, CONE_A_MIN, CONE_A_MAX, [250, 204, 21, 150], 4, 3);
    canvas.drawDashedConeArc(ox, oy, 55, CONE_A_MIN - 0.05, CONE_A_MAX + 0.05, [203, 213, 225, 110], 3, 3);

    // Scattered rubble chunks on ground
    canvas.drawPebble(ox + 22, oy - 6, 3, 2, STONE_BODY, STONE_HL, STONE_DARK);
    canvas.drawPebble(ox + 22, oy + 5, 3, 2, STONE_BODY, STONE_HL, STONE_DARK);
    canvas.drawPebble(ox + 34, oy - 4, 2, 2, STONE_DARK, STONE_HL, CRACK_BLACK);
    canvas.drawPebble(ox + 34, oy + 3, 2, 2, STONE_DARK, STONE_HL, CRACK_BLACK);
    canvas.drawPebble(ox + 48, oy - 10, 2, 2, STONE_DARK, STONE_HL, CRACK_BLACK);
    canvas.drawPebble(ox + 48, oy + 9, 2, 2, STONE_DARK, STONE_HL, CRACK_BLACK);

    // Expanding rolling dust clouds
    canvas.drawDustPuff(ox + 36, oy - 10, 6, DUST_DARK);
    canvas.drawDustPuff(ox + 36, oy + 11, 6, DUST_DARK);
    canvas.drawDustPuff(ox + 46, oy - 4, 5, DUST_DARK);
    canvas.drawDustPuff(ox + 46, oy + 5, 5, DUST_DARK);
    canvas.drawDustPuff(ox + 26, oy, 4, DUST_DARK);

    // Dying stun motes
    const rng = seededRandom(444);
    for (let i = 0; i < 6; i++) {
      const a = CONE_A_MIN + rng() * (CONE_A_MAX - CONE_A_MIN);
      const d = 40 + rng() * 12;
      canvas.setPixel(Math.round(ox + Math.cos(a) * d), Math.round(oy + Math.sin(a) * d), [254, 240, 138, 120]);
    }
  }

  // FRAME 5: Rubble Field & Settling Dust Vapor (x: 320..383)
  // Final settling phase: ground rubble settling, dust thinning to soft vapor, clean return to transparency
  {
    const fx = 320;
    const ox = fx + 8;
    const oy = 32;

    // Faint residual fracture lines
    canvas.drawLine(ox + 12, oy, ox + 36, oy, [68, 64, 60, 100]);
    canvas.drawLine(ox + 20, oy - 6, ox + 36, oy - 10, [68, 64, 60, 80]);
    canvas.drawLine(ox + 20, oy + 6, ox + 36, oy + 10, [68, 64, 60, 80]);

    // Settled rubble pebbles on floor
    canvas.drawPebble(ox + 24, oy - 2, 2, 2, STONE_DARK, STONE_BODY, CRACK_BLACK);
    canvas.drawPebble(ox + 32, oy + 2, 2, 2, STONE_DARK, STONE_BODY, CRACK_BLACK);
    canvas.drawPebble(ox + 40, oy - 6, 2, 1, STONE_DARK, STONE_BODY, CRACK_BLACK);
    canvas.drawPebble(ox + 40, oy + 7, 2, 1, STONE_DARK, STONE_BODY, CRACK_BLACK);

    // Dissolving soft dust vapor
    canvas.drawDustPuff(ox + 38, oy - 8, 4, [148, 163, 184, 50]);
    canvas.drawDustPuff(ox + 38, oy + 9, 4, [148, 163, 184, 50]);
    canvas.drawDustPuff(ox + 46, oy, 4, [148, 163, 184, 45]);
    canvas.drawDustPuff(ox + 28, oy, 3, [148, 163, 184, 40]);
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

const pngBuffer = generateGroundSlamSpritesheet();

// Write to public/assets/skills/warrior/ground_slam.png
const assetsFile = path.join(assetsTargetDir, 'ground_slam.png');
fs.writeFileSync(assetsFile, pngBuffer);
console.log(`Generated ground_slam.png (${pngBuffer.length} bytes, 384x64) -> ${assetsFile}`);

// Write copy to public/textures/skills/warrior/ground_slam.png
const texturesFile = path.join(texturesTargetDir, 'ground_slam.png');
fs.writeFileSync(texturesFile, pngBuffer);
console.log(`Saved copy to textures -> ${texturesFile}`);

console.log('Ground Slam spritesheet created successfully.');
