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
    // CRITICAL: 2px safety padding border to prevent any edge clipping
    if (x < 2 || x >= this.width - 2 || y < 2 || y >= this.height - 2) return;
    const idx = Math.floor(y) * this.width + Math.floor(x);
    if (color[3] === 0) return;
    if (color[3] === 255) {
      this.pixels[idx] = [...color];
    } else {
      const src = color;
      const dst = this.pixels[idx];
      const alpha = src[3] / 255;
      const invAlpha = 1 - alpha;
      this.pixels[idx] = [
        Math.round(src[0] * alpha + dst[0] * invAlpha),
        Math.round(src[1] * alpha + dst[1] * invAlpha),
        Math.round(src[2] * alpha + dst[2] * invAlpha),
        Math.min(255, Math.round(src[3] + dst[3] * invAlpha))
      ];
    }
  }

  getPixel(x, y) {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return [0, 0, 0, 0];
    return this.pixels[y * this.width + x];
  }
}

// 6 frames of 64x64 = 384 x 64
const FRAME_SIZE = 64;
const TOTAL_FRAMES = 6;
const SHEET_WIDTH = FRAME_SIZE * TOTAL_FRAMES;
const SHEET_HEIGHT = FRAME_SIZE;

const canvas = new PixelCanvas(SHEET_WIDTH, SHEET_HEIGHT);

// Colors for Seismic Shockwave (Earth rupture, molten core, electric thunder spark)
const ROCK_DARK = [40, 24, 18, 255];
const ROCK_MID = [85, 48, 30, 255];
const ROCK_LIGHT = [135, 80, 45, 255];
const GOLD_SPARK = [254, 240, 138, 255];
const AMBER_GLOW = [245, 158, 11, 230];
const CYAN_THUNDER = [56, 189, 248, 255];
const WHITE_FLASH = [255, 255, 255, 255];

for (let f = 0; f < TOTAL_FRAMES; f++) {
  const frameOffsetX = f * FRAME_SIZE;
  const centerX = frameOffsetX + 32;
  const centerY = 32;
  const progress = (f + 1) / TOTAL_FRAMES; // 0.16 to 1.0

  // Frame progression:
  // F0: Hammer strike impact point, ground fracture starts, bright central golden flash
  // F1: Circular seismic shockwave ring expands to radius 12, fissures branching outward, spark sparks
  // F2: Shockwave expands to radius 20, rock debris bursts outward, cyan electric arc sparks
  // F3: Full shockwave wave crest (radius 26), shattered stone shards, lightning crackle
  // F4: Wave disperses into glowing dust & shock tremors (radius 28), debris falling
  // F5: Fissures cooling to dark earth, fading golden dust particles

  const radius = 6 + progress * 22; // max radius ~28px inside 32px half-frame, guaranteeing >= 3px safe padding!
  const numFractures = 8;

  if (f === 0) {
    // Concentrated hammer ground impact point
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const d = Math.hypot(dx, dy);
        if (d <= 3.5) {
          canvas.setPixel(centerX + dx, centerY + dy, WHITE_FLASH);
        } else if (d <= 5.0) {
          canvas.setPixel(centerX + dx, centerY + dy, GOLD_SPARK);
        }
      }
    }
  }

  // Draw expanding fractured ring
  if (f >= 1 && f <= 4) {
    const ringThickness = f === 1 ? 3 : (f === 2 ? 3.5 : 2.5);
    const step = 0.08;
    for (let angle = 0; angle < Math.PI * 2; angle += step) {
      // Irregular jagged perimeter
      const noise = Math.sin(angle * 7 + f) * 2.2 + Math.cos(angle * 4) * 1.5;
      const currentR = radius + noise;
      for (let t = -ringThickness / 2; t <= ringThickness / 2; t += 0.8) {
        const rx = Math.round(Math.cos(angle) * (currentR + t));
        const ry = Math.round(Math.sin(angle) * (currentR + t) * 0.75); // slight isometric flattening
        const color = t < 0 ? GOLD_SPARK : (Math.random() > 0.4 ? AMBER_GLOW : ROCK_MID);
        canvas.setPixel(centerX + rx, centerY + ry, color);
      }
    }

    // Branching ground fissure cracks radiating outward
    for (let b = 0; b < numFractures; b++) {
      const baseAngle = (b / numFractures) * Math.PI * 2 + (f * 0.2);
      let curX = 0;
      let curY = 0;
      const crackLength = radius * 0.85;
      for (let stepDist = 3; stepDist < crackLength; stepDist += 2.0) {
        const wobble = (Math.sin(stepDist * 1.5 + b) * 2.0);
        curX = Math.round(Math.cos(baseAngle) * stepDist - Math.sin(baseAngle) * wobble);
        curY = Math.round(Math.sin(baseAngle) * stepDist * 0.75 + Math.cos(baseAngle) * wobble * 0.75);
        canvas.setPixel(centerX + curX, centerY + curY, ROCK_DARK);
        if (f <= 2 && stepDist < crackLength * 0.6) {
          canvas.setPixel(centerX + curX + 1, centerY + curY, GOLD_SPARK);
        }
      }
    }

    // Thor's Wrath Thunder Arcs (Cyan / White lightning jumping between fissures)
    if (f >= 1 && f <= 3) {
      for (let a = 0; a < 3; a++) {
        const sparkAngle = (a / 3) * Math.PI * 2 + f * 1.2;
        const sparkR = radius * (0.4 + Math.random() * 0.5);
        const sx = Math.round(Math.cos(sparkAngle) * sparkR);
        const sy = Math.round(Math.sin(sparkAngle) * sparkR * 0.75);
        canvas.setPixel(centerX + sx, centerY + sy, CYAN_THUNDER);
        canvas.setPixel(centerX + sx + 1, centerY + sy - 1, WHITE_FLASH);
        canvas.setPixel(centerX + sx - 1, centerY + sy, CYAN_THUNDER);
      }
    }

    // Flying rock debris chunks
    const debrisCount = f * 4;
    for (let d = 0; d < debrisCount; d++) {
      const debrisAngle = (d / debrisCount) * Math.PI * 2 + d;
      const debrisDist = (radius + 2 + d * 1.5);
      if (debrisDist < 29) {
        const dx = Math.round(Math.cos(debrisAngle) * debrisDist);
        const dy = Math.round(Math.sin(debrisAngle) * debrisDist * 0.75) - (f * 1.2); // flying upward
        canvas.setPixel(centerX + dx, centerY + dy, ROCK_LIGHT);
        canvas.setPixel(centerX + dx, centerY + dy + 1, ROCK_DARK);
      }
    }
  }

  // Frame 5: Fading cooling fissures and golden embers
  if (f === 5) {
    for (let b = 0; b < numFractures; b++) {
      const baseAngle = (b / numFractures) * Math.PI * 2;
      for (let stepDist = 6; stepDist < 24; stepDist += 3.0) {
        const curX = Math.round(Math.cos(baseAngle) * stepDist);
        const curY = Math.round(Math.sin(baseAngle) * stepDist * 0.75);
        canvas.setPixel(centerX + curX, centerY + curY, [ROCK_DARK[0], ROCK_DARK[1], ROCK_DARK[2], 140]);
      }
    }
    // Lingering sparks
    for (let s = 0; s < 6; s++) {
      const ang = s * 1.1;
      const dist = 10 + s * 2.5;
      const sx = Math.round(Math.cos(ang) * dist);
      const sy = Math.round(Math.sin(ang) * dist * 0.75);
      canvas.setPixel(centerX + sx, centerY + sy, [GOLD_SPARK[0], GOLD_SPARK[1], GOLD_SPARK[2], 180]);
    }
  }
}

const outDir = path.resolve('public/assets/passives');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

const outPath = path.join(outDir, 'thors_wrath_shockwave.png');
const pngBuffer = createPNG(SHEET_WIDTH, SHEET_HEIGHT, (x, y) => canvas.getPixel(x, y));
fs.writeFileSync(outPath, pngBuffer);
console.log(`Generated Thor's Wrath shockwave spritesheet at: ${outPath} (${SHEET_WIDTH}x${SHEET_HEIGHT})`);
