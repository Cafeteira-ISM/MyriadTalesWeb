import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

/**
 * Creates a valid PNG Buffer from width, height, and a pixel getter function.
 * Clean 16-bit pixel art with crisp alpha, zero blur.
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

  drawThickLine(x0, y0, x1, y1, color, thickness = 2) {
    const half = Math.floor(thickness / 2);
    for (let ox = -half; ox <= half; ox++) {
      for (let oy = -half; oy <= half; oy++) {
        this.drawLine(x0 + ox, y0 + oy, x1 + ox, y1 + oy, color);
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
      const diagColor = [rayColor[0], rayColor[1], rayColor[2], Math.round(rayColor[3] * 0.7)];
      this.setPixel(cx + 1, cy + 1, diagColor);
      this.setPixel(cx - 1, cy + 1, diagColor);
      this.setPixel(cx + 1, cy - 1, diagColor);
      this.setPixel(cx - 1, cy - 1, diagColor);
    }
  }

  drawCircleFilled(cx, cy, radius, color) {
    const rInt = Math.ceil(radius);
    for (let dy = -rInt; dy <= rInt; dy++) {
      for (let dx = -rInt; dx <= rInt; dx++) {
        const dSq = dx * dx + dy * dy;
        if (dSq <= radius * radius) {
          this.setPixel(cx + dx, cy + dy, color);
        }
      }
    }
  }

  drawCircleRing(cx, cy, radius, color, step = 0.05) {
    for (let a = 0; a < Math.PI * 2; a += step) {
      const px = Math.round(cx + Math.cos(a) * radius);
      const py = Math.round(cy + Math.sin(a) * radius);
      this.setPixel(px, py, color);
    }
  }

  drawDashedRing(cx, cy, radius, color, dashCount = 8, dutyCycle = 0.6) {
    const step = 0.03;
    for (let a = 0; a < Math.PI * 2; a += step) {
      const segment = (a / (Math.PI * 2)) * dashCount;
      const frac = segment - Math.floor(segment);
      if (frac <= dutyCycle) {
        const px = Math.round(cx + Math.cos(a) * radius);
        const py = Math.round(cy + Math.sin(a) * radius);
        this.setPixel(px, py, color);
      }
    }
  }
}

// 16-bit Pixel Art Fire, Heat & Smoke Palette
const C_WHITE       = [255, 255, 255, 255];
const C_SOLAR_LIGHT = [254, 240, 138, 255]; // #fef08a
const C_YELLOW      = [250, 204, 21,  255]; // #facc15
const C_AMBER       = [251, 146, 60,  255]; // #fb923c
const C_ORANGE      = [249, 115, 22,  255]; // #f97316
const C_FLAME_RED   = [234, 88, 12,   255]; // #ea580c
const C_CRIMSON     = [220, 38, 38,   255]; // #dc2626
const C_DEEP_RUBY   = [153, 27, 27,   255]; // #991b1b
const C_CHAR_BROWN  = [69, 26, 3,     255]; // #451a03
const C_SMOKE_DARK  = [28, 25, 23,    210]; // #1c1917
const C_SMOKE_MID   = [68, 64, 60,    170]; // #44403c
const C_SMOKE_LIGHT = [120, 113, 108, 120]; // #78716c

/**
 * Draws a sharp piercing incendiary aerodynamic projectile pointed to +X.
 * Compact scaled profile with safe margins.
 */
function drawPiercingFirebolt(canvas, ox, tipX, cy, length, maxRadius) {
  function getRadius(dx) {
    if (dx < 0 || dx > length) return -1;
    if (dx === 0) return 0.2;
    if (dx === 1) return 0.8;
    if (dx === 2) return 1.4;
    if (dx <= 5) {
      return 1.4 + (dx - 2) * ((maxRadius - 1.4) / 3);
    }
    if (dx <= 10) {
      return maxRadius;
    }
    const tProgress = (dx - 10) / (length - 10);
    return maxRadius - tProgress * (maxRadius * 0.4);
  }

  // Pass 1: Outer dark ruby/crimson heat shield & flame border
  for (let dx = 0; dx <= length; dx++) {
    const x = tipX - dx;
    const r = getRadius(dx);
    if (r < 0) continue;
    const rOuter = r + 1.0;
    const rInt = Math.ceil(rOuter);

    for (let dy = -rInt; dy <= rInt; dy++) {
      const dist = Math.abs(dy);
      if (dist <= rOuter && dist > r - 0.2) {
        const col = dx < 3 ? C_CRIMSON : (dx < 8 ? C_DEEP_RUBY : C_CHAR_BROWN);
        canvas.setPixel(ox + x, cy + dy, col);
      }
    }
  }

  // Pass 2: Main flame body (Flame Red to Orange)
  for (let dx = 0; dx <= length; dx++) {
    const x = tipX - dx;
    const r = getRadius(dx);
    if (r < 0) continue;
    const rInt = Math.ceil(r);

    for (let dy = -rInt; dy <= rInt; dy++) {
      const dist = Math.abs(dy);
      if (dist <= r) {
        if (dist > r * 0.55) {
          canvas.setPixel(ox + x, cy + dy, C_FLAME_RED);
        } else if (dist > r * 0.25) {
          canvas.setPixel(ox + x, cy + dy, C_ORANGE);
        } else {
          canvas.setPixel(ox + x, cy + dy, C_YELLOW);
        }
      }
    }
  }

  // Pass 3: Blazing white-hot core
  const coreLen = Math.round(length * 0.65);
  for (let dx = 0; dx <= coreLen; dx++) {
    const x = tipX - dx;
    const r = getRadius(dx);
    const coreR = r * 0.45;
    const rInt = Math.ceil(coreR);

    for (let dy = -rInt; dy <= rInt; dy++) {
      const dist = Math.abs(dy);
      if (dist <= coreR) {
        if (dist <= 0.5 && dx <= coreLen * 0.55) {
          canvas.setPixel(ox + x, cy + dy, C_WHITE);
        } else {
          canvas.setPixel(ox + x, cy + dy, C_SOLAR_LIGHT);
        }
      }
    }
  }

  // Ultra sharp tip point
  canvas.setPixel(ox + tipX, cy, C_WHITE);
  canvas.setPixel(ox + tipX + 1, cy, C_WHITE);
  canvas.setPixel(ox + tipX + 2, cy, C_SOLAR_LIGHT);
}

/**
 * Draws turbulent trailing flame braids and ember plumes behind the projectile.
 * Compacted to maintain margins.
 */
function drawFlameTail(canvas, ox, startX, cy, tailLen, waveFreq = 1.0, seed = 0) {
  for (let i = 0; i < tailLen; i++) {
    const x = startX - i;
    const norm = i / tailLen;

    const w1 = Math.sin(i * 0.55 * waveFreq + seed) * (1.0 + norm * 2.2);
    const w2 = -Math.sin(i * 0.50 * waveFreq + seed + 0.8) * (1.0 + norm * 2.0);
    const centerT = Math.cos(i * 0.35 + seed) * (0.5 + norm * 1.0);

    const cCol = norm < 0.3 ? C_YELLOW : (norm < 0.6 ? C_ORANGE : C_FLAME_RED);
    canvas.setPixel(ox + x, Math.round(cy + centerT), cCol);

    const tCol1 = norm < 0.4 ? C_ORANGE : (norm < 0.75 ? C_FLAME_RED : C_DEEP_RUBY);
    const tCol2 = norm < 0.35 ? C_AMBER : (norm < 0.7 ? C_CRIMSON : C_CHAR_BROWN);
    canvas.setPixel(ox + x, Math.round(cy + w1), tCol1);
    canvas.setPixel(ox + x, Math.round(cy + w2), tCol2);

    if (norm < 0.35) {
      canvas.setPixel(ox + x, cy, C_SOLAR_LIGHT);
    }

    if ((i + seed) % 3 === 0) {
      const sparkY = cy + (w1 > 0 ? w1 + 1.5 : w1 - 1.5);
      const sCol = norm < 0.5 ? C_SOLAR_LIGHT : C_ORANGE;
      canvas.setPixel(ox + x, Math.round(sparkY), sCol);
    }
  }
}

/**
 * Main generator for all 6 frames of Firebolt (384x64 px).
 * Scaled internally to ~75-80% with generous 14-20px safety margins on all borders.
 */
function generateFireboltSpritesheet() {
  const width = 384;
  const height = 64;
  const canvas = new PixelCanvas(width, height);
  const cy = 32;

  // =========================================================================
  // FRAME 0: IGNITION & MUZZLE CAST (x: 0..63)
  // Centered at cx=28, cy=32. Compact swirling flame petals, compression ring, piercing spark.
  // Margins: ~16px left/right, ~20px top/bottom.
  // =========================================================================
  {
    const ox = 0;
    const cx = 28;

    // Heat compression shock ring (compact radius 11 and 8)
    canvas.drawCircleRing(ox + cx, cy, 11, [234, 88, 12, 110]);
    canvas.drawCircleRing(ox + cx, cy, 8, [251, 146, 60, 190]);

    // Swirling ignition flame petals
    const flameArms = [
      { ang: 0, r: 9, col: C_WHITE, w: 2 },
      { ang: Math.PI * 0.25, r: 8, col: C_SOLAR_LIGHT, w: 1 },
      { ang: -Math.PI * 0.22, r: 8, col: C_SOLAR_LIGHT, w: 1 },
      { ang: Math.PI * 0.55, r: 6.5, col: C_YELLOW, w: 1 },
      { ang: -Math.PI * 0.55, r: 6.5, col: C_YELLOW, w: 1 },
      { ang: Math.PI * 0.85, r: 7, col: C_ORANGE, w: 1.5 },
      { ang: -Math.PI * 0.85, r: 7, col: C_ORANGE, w: 1.5 },
      { ang: Math.PI, r: 8.5, col: C_FLAME_RED, w: 1.5 },
    ];

    for (const arm of flameArms) {
      const px = cx + Math.cos(arm.ang) * arm.r;
      const py = cy + Math.sin(arm.ang) * arm.r;
      canvas.drawThickLine(ox + cx, cy, ox + Math.round(px), Math.round(py), arm.col, arm.w);
    }

    // Concentrated fireball embryo
    canvas.drawCircleFilled(ox + cx, cy, 5.0, C_ORANGE);
    canvas.drawCircleFilled(ox + cx + 1, cy, 3.5, C_YELLOW);
    canvas.drawCircleFilled(ox + cx + 1, cy, 2.0, C_WHITE);

    // Initial forward thrust needle
    canvas.drawLine(ox + cx + 4, cy - 1, ox + cx + 8, cy, C_SOLAR_LIGHT);
    canvas.drawLine(ox + cx + 4, cy + 1, ox + cx + 8, cy, C_SOLAR_LIGHT);
    canvas.setPixel(ox + cx + 9, cy, C_WHITE);
    canvas.setPixel(ox + cx + 10, cy, C_SOLAR_LIGHT);

    // Cardinal sparkles
    canvas.drawSparkle(ox + cx, cy, 3, C_WHITE, C_SOLAR_LIGHT);

    // Ejected ignition sparks (well within 14px radius)
    canvas.setPixel(ox + cx + 12, cy - 4, C_YELLOW);
    canvas.setPixel(ox + cx + 12, cy + 5, C_ORANGE);
    canvas.setPixel(ox + cx - 8, cy - 6, C_FLAME_RED);
    canvas.setPixel(ox + cx - 9, cy + 5, C_AMBER);
    canvas.setPixel(ox + cx - 12, cy - 2, C_DEEP_RUBY);
  }

  // =========================================================================
  // FRAME 1: SUPERSONIC ACCELERATION & ELONGATION (x: 64..127)
  // Sharp tip at x=44, bulletLen=16, tailLen=15.
  // Span: x=13..46 (padded 13px on left, 17px on right, 25px top/bottom).
  // =========================================================================
  {
    const ox = 64;
    const tipX = 44;
    const bulletLen = 16;
    const maxR = 3.8;
    const tailLen = 15;

    // Supersonic shockwave envelope (compact angle)
    canvas.drawLine(ox + tipX - 2, cy - 1, ox + tipX - 18, cy - 6, [254, 240, 138, 140]);
    canvas.drawLine(ox + tipX - 2, cy + 1, ox + tipX - 18, cy + 6, [254, 240, 138, 140]);

    // Aerodynamic piercing firebolt
    drawPiercingFirebolt(canvas, ox, tipX, cy, bulletLen, maxR);

    // Sinuous flame tail
    drawFlameTail(canvas, ox, tipX - bulletLen, cy, tailLen, 1.2, 0.5);

    // Piercing nose sparkle
    canvas.drawSparkle(ox + tipX, cy, 2, C_WHITE, C_SOLAR_LIGHT);

    // Kinetic sparks along supersonic slipstream
    canvas.setPixel(ox + tipX + 3, cy, C_WHITE);
    canvas.setPixel(ox + tipX - 5, cy - 5, C_SOLAR_LIGHT);
    canvas.setPixel(ox + tipX - 8, cy + 5, C_YELLOW);
    canvas.setPixel(ox + tipX - 16, cy - 6, C_AMBER);
    canvas.setPixel(ox + tipX - 22, cy + 6, C_FLAME_RED);
    canvas.setPixel(ox + tipX - 27, cy - 2, C_DEEP_RUBY);
  }

  // =========================================================================
  // FRAME 2: APEX VELOCITY & AIR CLEAVAGE (x: 128..191)
  // Blazing needle tip at x=47, cy=32. bulletLen=18, tailLen=17.
  // Span: x=12..49 (padded 12px left, 14px right, 23px top/bottom).
  // =========================================================================
  {
    const ox = 128;
    const tipX = 47;
    const bulletLen = 18;
    const maxR = 4.2;
    const tailLen = 17;

    // Mach shock cone (Sonic cleavage lines, tightly contained: |dy| <= 7)
    canvas.drawLine(ox + tipX - 1, cy - 1, ox + tipX - 20, cy - 7, [254, 240, 138, 190]);
    canvas.drawLine(ox + tipX - 1, cy + 1, ox + tipX - 20, cy + 7, [254, 240, 138, 190]);
    canvas.drawLine(ox + tipX - 6, cy - 3, ox + tipX - 24, cy - 8, [234, 88, 12, 130]);
    canvas.drawLine(ox + tipX - 6, cy + 3, ox + tipX - 24, cy + 8, [234, 88, 12, 130]);

    // Aerodynamic piercing firebolt
    drawPiercingFirebolt(canvas, ox, tipX, cy, bulletLen, maxR);

    // Dynamic flame vortices behind
    drawFlameTail(canvas, ox, tipX - bulletLen, cy, tailLen, 1.3, 2.0);

    // Mach shock diamond in slipstream
    const diamondX = tipX - 12;
    canvas.setPixel(ox + diamondX, cy, C_WHITE);
    canvas.setPixel(ox + diamondX - 1, cy - 1, C_SOLAR_LIGHT);
    canvas.setPixel(ox + diamondX - 1, cy + 1, C_SOLAR_LIGHT);
    canvas.setPixel(ox + diamondX - 2, cy, C_SOLAR_LIGHT);

    // Forward puncture flare & sparkle
    canvas.drawSparkle(ox + tipX, cy, 2, C_WHITE, C_SOLAR_LIGHT);
    canvas.setPixel(ox + tipX + 1, cy, C_WHITE);
    canvas.setPixel(ox + tipX + 2, cy, C_SOLAR_LIGHT);

    // High velocity embers ejected backward (contained within |dy| <= 7)
    canvas.setPixel(ox + tipX - 4, cy - 6, C_WHITE);
    canvas.setPixel(ox + tipX - 11, cy - 7, C_YELLOW);
    canvas.setPixel(ox + tipX - 14, cy + 7, C_AMBER);
    canvas.setPixel(ox + tipX - 22, cy - 7, C_FLAME_RED);
    canvas.setPixel(ox + tipX - 28, cy + 6, C_CRIMSON);
    canvas.setPixel(ox + tipX - 33, cy - 2, C_DEEP_RUBY);
  }

  // =========================================================================
  // FRAME 3: DIRECT IMPACT & THERMAL RUPTURE (x: 192..255)
  // Perfectly centered at cx=32, cy=32.
  // Compacted jets and shock rings: max radius ~15px.
  // Span: x=15..49, y=18..46 (15-18px safe margin on all borders).
  // =========================================================================
  {
    const ox = 192;
    const cx = 32;

    // Dissipating wake streak in the rear (contained)
    const wakeSparks = [
      { x: cx - 18, y: cy, col: C_DEEP_RUBY },
      { x: cx - 15, y: cy - 1, col: C_CRIMSON },
      { x: cx - 12, y: cy + 1, col: C_FLAME_RED },
      { x: cx - 9,  y: cy - 1, col: C_ORANGE },
      { x: cx - 6,  y: cy + 1, col: C_YELLOW },
    ];
    for (const ws of wakeSparks) {
      canvas.setPixel(ox + ws.x, ws.y, ws.col);
      canvas.setPixel(ox + ws.x + 1, ws.y, ws.col);
    }

    // Expanding jagged shock ring with breaks (radii 11 and 15)
    canvas.drawDashedRing(ox + cx, cy, 11, [254, 240, 138, 220], 8, 0.7);
    canvas.drawDashedRing(ox + cx, cy, 15, [249, 115, 22, 160], 7, 0.5);

    // Forward-biased explosive flame jets (contained within max reach 15px)
    const jets = [
      // Forward piercing jets (shooting past target)
      { dx: 15, dy: -1,  w: 2.5, col: C_WHITE, tipCol: C_SOLAR_LIGHT },
      { dx: 14, dy: 4,   w: 2,   col: C_SOLAR_LIGHT, tipCol: C_YELLOW },
      { dx: 12, dy: -7,  w: 2,   col: C_SOLAR_LIGHT, tipCol: C_YELLOW },
      { dx: 11, dy: 9,   w: 1.8, col: C_YELLOW, tipCol: C_AMBER },
      // Vertical & diagonal bursts (|dy| <= 13)
      { dx: 2,  dy: -13, w: 2,   col: C_YELLOW, tipCol: C_ORANGE },
      { dx: 1,  dy: 13,  w: 2,   col: C_YELLOW, tipCol: C_ORANGE },
      { dx: 8,  dy: -12, w: 1.8, col: C_AMBER, tipCol: C_FLAME_RED },
      { dx: 7,  dy: 12,  w: 1.8, col: C_AMBER, tipCol: C_FLAME_RED },
      // Backward recoil jets
      { dx: -9, dy: -8,  w: 1.8, col: C_ORANGE, tipCol: C_FLAME_RED },
      { dx: -9, dy: 7,   w: 1.8, col: C_ORANGE, tipCol: C_FLAME_RED },
      { dx: -11, dy: 0,  w: 1.8, col: C_FLAME_RED, tipCol: C_DEEP_RUBY },
    ];

    for (const jet of jets) {
      canvas.drawThickLine(ox + cx, cy, ox + cx + jet.dx, cy + jet.dy, jet.col, jet.w);
      canvas.setPixel(ox + cx + jet.dx + Math.sign(jet.dx), cy + jet.dy + Math.sign(jet.dy), jet.tipCol);
    }

    // Superheated plasma burst core
    canvas.drawCircleFilled(ox + cx, cy, 6.0, C_ORANGE);
    canvas.drawCircleFilled(ox + cx, cy, 4.0, C_YELLOW);
    canvas.drawCircleFilled(ox + cx, cy, 2.0, C_WHITE);

    // Blinding impact star (size 5)
    canvas.drawSparkle(ox + cx, cy, 5, C_WHITE, C_SOLAR_LIGHT);

    // Forward splatter sparks (within 16px radius)
    canvas.setPixel(ox + cx + 16, cy - 3, C_WHITE);
    canvas.setPixel(ox + cx + 17, cy + 3, C_SOLAR_LIGHT);
    canvas.setPixel(ox + cx + 14, cy - 9, C_YELLOW);
    canvas.setPixel(ox + cx + 14, cy + 10, C_AMBER);
    canvas.setPixel(ox + cx + 5,  cy - 14, C_SOLAR_LIGHT);
    canvas.setPixel(ox + cx + 4,  cy + 14, C_YELLOW);
  }

  // =========================================================================
  // FRAME 4: EXPANDING CONFLAGRATION & ROARING FIRE (x: 256..319)
  // Perfectly centered at cx=32, cy=32.
  // Compact flame lobes (r=5.0..5.5), flame tips reaching max 16px from center.
  // Span: x=16..48, y=16..48 (16px safe margin on all 4 borders).
  // =========================================================================
  {
    const ox = 256;
    const cx = 32;

    // Dark smoke clouds rolling around the fire perimeter (r=4.5..5.0, distance ~12px)
    const smokePuffs = [
      { x: cx - 11, y: cy - 10, r: 4.5 },
      { x: cx + 11, y: cy - 11, r: 5.0 },
      { x: cx - 12, y: cy + 10, r: 4.5 },
      { x: cx + 12, y: cy + 11, r: 5.0 },
      { x: cx + 14, y: cy - 1,  r: 4.0 },
      { x: cx - 14, y: cy + 1,  r: 4.0 },
      { x: cx + 1,  y: cy - 13, r: 4.5 },
      { x: cx - 1,  y: cy + 13, r: 4.5 },
    ];
    for (const sp of smokePuffs) {
      canvas.drawCircleFilled(ox + sp.x, sp.y, sp.r, C_SMOKE_DARK);
      canvas.drawCircleFilled(ox + sp.x, sp.y, sp.r * 0.55, C_SMOKE_MID);
    }

    // Billowing flame lobes with organic, asymmetrical clusters (r=5.0..5.5, offset ~7-10px)
    const flameLobes = [
      { x: cx + 1,  y: cy - 10, r: 5.5, col: C_FLAME_RED, inner: C_ORANGE },
      { x: cx + 9,  y: cy - 7,  r: 5.8, col: C_ORANGE, inner: C_YELLOW },
      { x: cx + 11, y: cy + 1,  r: 6.0, col: C_AMBER,  inner: C_YELLOW },
      { x: cx + 8,  y: cy + 9,  r: 5.8, col: C_ORANGE, inner: C_YELLOW },
      { x: cx - 1,  y: cy + 11, r: 5.5, col: C_FLAME_RED, inner: C_ORANGE },
      { x: cx - 9,  y: cy + 6,  r: 5.2, col: C_CRIMSON, inner: C_FLAME_RED },
      { x: cx - 11, y: cy - 2,  r: 5.5, col: C_CRIMSON, inner: C_FLAME_RED },
      { x: cx - 6,  y: cy - 9,  r: 5.2, col: C_FLAME_RED, inner: C_ORANGE },
    ];

    for (const fl of flameLobes) {
      canvas.drawCircleFilled(ox + fl.x, fl.y, fl.r, fl.col);
      canvas.drawCircleFilled(ox + fl.x, fl.y, fl.r * 0.6, fl.inner);
    }

    // Leaping flame tips (max distance 15px from center)
    const flameTips = [
      { x: cx + 2,  y: cy - 15, col: C_YELLOW },
      { x: cx + 14, y: cy - 10, col: C_SOLAR_LIGHT },
      { x: cx + 16, y: cy + 2,  col: C_SOLAR_LIGHT },
      { x: cx + 12, y: cy + 12, col: C_YELLOW },
      { x: cx - 2,  y: cy + 15, col: C_ORANGE },
      { x: cx - 12, y: cy + 10, col: C_FLAME_RED },
      { x: cx - 15, y: cy - 2,  col: C_CRIMSON },
      { x: cx - 10, y: cy - 12, col: C_FLAME_RED },
    ];
    for (const ft of flameTips) {
      canvas.setPixel(ox + ft.x, ft.y, ft.col);
      canvas.setPixel(ox + ft.x - Math.sign(ft.x - cx), ft.y - Math.sign(ft.y - cy), C_WHITE);
    }

    // Central superheated furnace heart
    canvas.drawCircleFilled(ox + cx, cy, 8.0, C_AMBER);
    canvas.drawCircleFilled(ox + cx, cy, 5.5, C_YELLOW);
    canvas.drawCircleFilled(ox + cx, cy, 3.5, C_SOLAR_LIGHT);
    canvas.drawCircleFilled(ox + cx, cy, 1.8, C_WHITE);

    // Center cross sparkle (size 3)
    canvas.drawSparkle(ox + cx, cy, 3, C_WHITE, C_SOLAR_LIGHT);

    // Dispersed incendiary embers (within 16px radius)
    const embers = [
      { x: cx + 15, y: cy - 9,  col: C_SOLAR_LIGHT },
      { x: cx + 16, y: cy + 7,  col: C_YELLOW },
      { x: cx + 17, y: cy - 1,  col: C_AMBER },
      { x: cx + 1,  y: cy - 16, col: C_SOLAR_LIGHT },
      { x: cx + 3,  y: cy + 16, col: C_YELLOW },
      { x: cx - 15, y: cy - 8,  col: C_ORANGE },
      { x: cx - 14, y: cy + 11, col: C_FLAME_RED },
      { x: cx - 16, y: cy,      col: C_CRIMSON },
    ];
    for (const eb of embers) {
      canvas.setPixel(ox + eb.x, eb.y, eb.col);
    }
  }

  // =========================================================================
  // FRAME 5: SMOKE, ASHES & SMOLDERING EMBERS (x: 320..383)
  // Perfectly centered at cx=32, cy=32.
  // Compact volumetric smoke clouds (r=5..6), hearth core, smoldering embers.
  // Span: x=17..47, y=17..47 (17px safe margin on all borders).
  // =========================================================================
  {
    const ox = 320;
    const cx = 32;

    // Organic volumetric smoke puffs overlapping naturally (r=5.5..6.0, offset ~8-10px)
    const smokePuffs = [
      { x: cx - 8, y: cy - 9,  r: 5.5, col: C_SMOKE_LIGHT },
      { x: cx + 7, y: cy - 10, r: 6.0, col: C_SMOKE_MID },
      { x: cx + 10, y: cy - 1, r: 5.5, col: C_SMOKE_DARK },
      { x: cx + 7, y: cy + 8,  r: 5.5, col: C_SMOKE_MID },
      { x: cx - 7, y: cy + 8,  r: 5.2, col: C_SMOKE_LIGHT },
      { x: cx - 10, y: cy - 1, r: 5.2, col: C_SMOKE_DARK },
      { x: cx,     y: cy,      r: 4.5, col: C_SMOKE_DARK },
    ];
    for (const sp of smokePuffs) {
      canvas.drawCircleFilled(ox + sp.x, sp.y, sp.r, sp.col);
    }

    // Residual heat rings dissipating (radii 10 and 14)
    canvas.drawCircleRing(ox + cx, cy, 10, [234, 88, 12, 120]);
    canvas.drawCircleRing(ox + cx, cy, 14, [153, 27, 27, 70]);

    // Warm hearth center fading
    canvas.drawCircleFilled(ox + cx, cy, 3.5, [234, 88, 12, 190]);
    canvas.drawCircleFilled(ox + cx, cy, 2.0, [249, 115, 22, 230]);
    canvas.drawCircleFilled(ox + cx, cy, 1.0, [250, 204, 21, 255]);

    // Floating smoldering embers and sparks (contained within 15px radius)
    const dyingEmbers = [
      { x: cx + 13, y: cy - 10, col: C_AMBER },
      { x: cx + 15, y: cy - 3,  col: C_FLAME_RED },
      { x: cx + 13, y: cy + 9,  col: C_CRIMSON },
      { x: cx + 3,  y: cy + 15, col: C_FLAME_RED },
      { x: cx - 11, y: cy + 12, col: C_DEEP_RUBY },
      { x: cx - 14, y: cy - 3,  col: C_DEEP_RUBY },
      { x: cx - 10, y: cy - 12, col: C_CRIMSON },
      { x: cx + 1,  y: cy - 15, col: C_AMBER },
      { x: cx + 6,  y: cy - 5,  col: C_YELLOW },
      { x: cx - 4,  y: cy + 4,  col: C_ORANGE },
      { x: cx + 6,  y: cy + 5,  col: C_AMBER },
      { x: cx - 5,  y: cy - 5,  col: C_FLAME_RED },
      { x: cx + 10, y: cy - 14, col: C_YELLOW },
      { x: cx - 8,  y: cy + 14, col: C_CRIMSON },
    ];
    for (const de of dyingEmbers) {
      canvas.setPixel(ox + de.x, de.y, de.col);
    }
  }

  return createPNG(width, height, (x, y) => canvas.getPixel(x, y));
}

// Ensure target directories exist
const assetsDir = path.resolve('public/assets/skills/mage');
const texturesDir = path.resolve('public/textures/skills/mage');

fs.mkdirSync(assetsDir, { recursive: true });
fs.mkdirSync(texturesDir, { recursive: true });

const pngBuffer = generateFireboltSpritesheet();
const assetTarget = path.join(assetsDir, 'firebolt.png');
const textureTarget = path.join(texturesDir, 'firebolt.png');

fs.writeFileSync(assetTarget, pngBuffer);
fs.writeFileSync(textureTarget, pngBuffer);

console.log(`Successfully generated Firebolt spritesheet (compact & centered):`);
console.log(`- Asset: ${assetTarget} (${pngBuffer.length} bytes)`);
console.log(`- Texture: ${textureTarget} (${pngBuffer.length} bytes)`);
