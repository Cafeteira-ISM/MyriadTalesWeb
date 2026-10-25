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

// Shadow & Chaos palette
const SHADOW_BLACK = [24, 8, 40, 255];     // #180828
const SHADOW_VOID = [59, 7, 100, 240];     // #3b0764
const SHADOW_PURPLE = [126, 34, 206, 255]; // #7e22ce
const SHADOW_MAGENTA = [217, 70, 239, 255];// #d946ef
const SHADOW_LILAC = [245, 208, 254, 255]; // #f5d0fe
const SHADOW_WHITE = [255, 255, 255, 255]; // #ffffff

// Frame 0: Desmaterialização nas Sombras (Swirling shadow vortex at origin)
function renderFrame0(ox) {
  const cx = ox + 32;
  const cy = 32;

  // Swirling vortex tendrils
  canvas.drawCircleFilled(cx, cy, 6, SHADOW_VOID);
  canvas.drawCircleFilled(cx - 2, cy - 2, 4, SHADOW_PURPLE);
  canvas.drawCircleFilled(cx + 2, cy + 2, 3, SHADOW_BLACK);

  // Swirling outer smoke tendrils
  canvas.drawLine(cx - 10, cy + 6, cx - 4, cy + 8, SHADOW_VOID);
  canvas.drawLine(cx + 10, cy - 6, cx + 4, cy - 8, SHADOW_VOID);
  canvas.drawLine(cx - 8, cy - 8, cx - 3, cy - 6, SHADOW_PURPLE);
  canvas.drawLine(cx + 8, cy + 8, cx + 3, cy + 6, SHADOW_PURPLE);

  // Inward spark motes
  canvas.setPixel(cx - 8, cy + 2, SHADOW_MAGENTA);
  canvas.setPixel(cx + 7, cy - 3, SHADOW_MAGENTA);
  canvas.setPixel(cx, cy, SHADOW_LILAC);
}

// Frame 1: Fenda Sombria em Vácuo (Void tear collapsing)
function renderFrame1(ox) {
  const cx = ox + 32;
  const cy = 32;

  // Sharp vertical void rift
  canvas.drawLine(cx, cy - 14, cx, cy + 14, SHADOW_BLACK);
  canvas.drawLine(cx - 1, cy - 10, cx - 1, cy + 10, SHADOW_VOID);
  canvas.drawLine(cx + 1, cy - 10, cx + 1, cy + 10, SHADOW_VOID);
  canvas.drawLine(cx, cy - 6, cx, cy + 6, SHADOW_MAGENTA);
  canvas.drawLine(cx, cy - 2, cx, cy + 2, SHADOW_WHITE);

  // Imploding vacuum tendrils
  canvas.drawLine(cx - 12, cy - 4, cx - 3, cy - 1, SHADOW_PURPLE);
  canvas.drawLine(cx + 12, cy + 4, cx + 3, cy + 1, SHADOW_PURPLE);
  canvas.drawLine(cx - 8, cy + 10, cx - 2, cy + 4, [217, 70, 239, 180]);
  canvas.drawLine(cx + 8, cy - 10, cx + 2, cy - 4, [217, 70, 239, 180]);

  // Dimensional sparks
  canvas.drawSparkle(cx, cy, 2, SHADOW_WHITE, SHADOW_LILAC);
}

// Frame 2: Rematerialização Súbita no Destino (Emergence with burst of shadow tendrils)
function renderFrame2(ox) {
  const cx = ox + 32;
  const cy = 32;

  // Expanding shadow aura
  canvas.drawCircleFilled(cx, cy, 8, SHADOW_BLACK);
  canvas.drawCircleFilled(cx, cy, 5, SHADOW_VOID);
  canvas.drawCircleFilled(cx, cy, 2, SHADOW_PURPLE);

  // Shadow blades / tendrils bursting out
  const tendrils = [
    { x0: cx - 16, y0: cy - 10, x1: cx - 4, y1: cy - 2 },
    { x0: cx + 16, y0: cy - 8, x1: cx + 5, y1: cy - 2 },
    { x0: cx - 12, y0: cy + 12, x1: cx - 3, y1: cy + 3 },
    { x0: cx + 14, y0: cy + 10, x1: cx + 4, y1: cy + 3 },
  ];
  tendrils.forEach(t => {
    canvas.drawLine(t.x0, t.y0, t.x1, t.y1, SHADOW_MAGENTA);
    canvas.drawLine(t.x0 + 1, t.y0, t.x1, t.y1, SHADOW_PURPLE);
  });

  // Sharp eye of emergence
  canvas.drawSparkle(cx, cy, 3, SHADOW_WHITE, SHADOW_MAGENTA);
}

// Frame 3: Golpe Crítico Letal / Backstab Ambush (Dazzling magenta/purple curved critical slash)
function renderFrame3(ox) {
  const cx = ox + 32;
  const cy = 32;

  // Violent critical slash arc slicing across (from cx-22, cy-14 down to cx+20, cy+18)
  canvas.drawLine(cx - 22, cy - 16, cx + 20, cy + 18, SHADOW_BLACK);
  canvas.drawLine(cx - 21, cy - 17, cx + 21, cy + 17, SHADOW_PURPLE);
  canvas.drawLine(cx - 20, cy - 18, cx + 22, cy + 16, SHADOW_MAGENTA);
  canvas.drawLine(cx - 19, cy - 19, cx + 23, cy + 15, SHADOW_LILAC);
  canvas.drawLine(cx - 18, cy - 20, cx + 24, cy + 14, SHADOW_WHITE);

  // Cross slash counter-slice (crucial for backstab feeling)
  canvas.drawLine(cx + 12, cy - 14, cx - 10, cy + 12, SHADOW_MAGENTA);
  canvas.drawLine(cx + 11, cy - 15, cx - 11, cy + 11, SHADOW_LILAC);

  // Critical flash starburst at backstab core
  canvas.drawCircleFilled(cx, cy, 4, SHADOW_WHITE);
  canvas.drawSparkle(cx, cy, 6, SHADOW_WHITE, SHADOW_LILAC);

  // Exploding critical sparks
  const sparks = [
    { dx: -14, dy: -6, c: SHADOW_LILAC },
    { dx: 14, dy: 6, c: SHADOW_LILAC },
    { dx: -10, dy: 14, c: SHADOW_MAGENTA },
    { dx: 10, dy: -14, c: SHADOW_MAGENTA },
    { dx: -16, dy: 6, c: SHADOW_PURPLE },
    { dx: 16, dy: -6, c: SHADOW_PURPLE },
  ];
  sparks.forEach(s => canvas.setPixel(cx + s.dx, cy + s.dy, s.c));
}

// Frame 4: Onda de Choque de Sangria / Sombra (Shadow tendrils dispersing, incision glowing)
function renderFrame4(ox) {
  const cx = ox + 32;
  const cy = 32;

  // Laceration fading into dashed purple energy
  canvas.drawLine(cx - 18, cy - 14, cx - 8, cy - 6, [217, 70, 239, 160]);
  canvas.drawLine(cx + 8, cy + 6, cx + 18, cy + 14, [217, 70, 239, 160]);

  // Dispersing shadow clouds
  canvas.drawCircleFilled(cx - 8, cy - 6, 5, [59, 7, 100, 150]);
  canvas.drawCircleFilled(cx + 8, cy + 6, 5, [59, 7, 100, 150]);
  canvas.drawCircleFilled(cx + 4, cy - 8, 4, [126, 34, 206, 130]);
  canvas.drawCircleFilled(cx - 4, cy + 8, 4, [126, 34, 206, 130]);

  // Lingering critical spark glints
  canvas.drawSparkle(cx, cy, 2, SHADOW_LILAC, [217, 70, 239, 160]);
  canvas.setPixel(cx + 12, cy - 10, SHADOW_MAGENTA);
  canvas.setPixel(cx - 12, cy + 10, SHADOW_MAGENTA);
}

// Frame 5: Dissipação do Éter (Pure fade out)
function renderFrame5(ox) {
  const cx = ox + 32;
  const cy = 32;

  // Faint translucent violet smoke wisps
  canvas.drawCircleFilled(cx - 6, cy - 4, 3, [59, 7, 100, 70]);
  canvas.drawCircleFilled(cx + 6, cy + 4, 3, [59, 7, 100, 70]);
  canvas.drawCircleFilled(cx, cy, 3, [126, 34, 206, 60]);

  // Last dissolving spark motes
  canvas.setPixel(cx - 8, cy - 8, [245, 208, 254, 80]);
  canvas.setPixel(cx + 8, cy + 8, [245, 208, 254, 80]);
}

// Render frames 0 to 5
renderFrame0(0 * 64);
renderFrame1(1 * 64);
renderFrame2(2 * 64);
renderFrame3(3 * 64);
renderFrame4(4 * 64);
renderFrame5(5 * 64);

// Paths
const assetDir = path.resolve('public/assets/skills/rogue');
const textureDir = path.resolve('public/textures/skills/rogue');

fs.mkdirSync(assetDir, { recursive: true });
fs.mkdirSync(textureDir, { recursive: true });

const assetPath = path.join(assetDir, 'shadow_step.png');
const texturePath = path.join(textureDir, 'shadow_step.png');

const pngBuffer = createPNG(WIDTH, HEIGHT, (x, y) => canvas.getPixel(x, y));
fs.writeFileSync(assetPath, pngBuffer);
fs.writeFileSync(texturePath, pngBuffer);

console.log(`Successfully generated Shadow Step spritesheet:`);
console.log(`- Asset: ${assetPath} (${pngBuffer.length} bytes)`);
console.log(`- Texture: ${texturePath} (${pngBuffer.length} bytes)`);
