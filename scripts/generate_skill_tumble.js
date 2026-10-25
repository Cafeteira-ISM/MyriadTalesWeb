import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

function createPNG(width, height, getPixel) {
  const rowSize = 1 + width * 4;
  const raw = Buffer.alloc(rowSize * height);
  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowSize;
    raw[rowOffset] = 0; // Filter None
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

  drawRect(x, y, w, h, color) {
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        this.setPixel(x + c, y + r, color);
      }
    }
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

  drawEllipseFilled(cx, cy, rx, ry, color) {
    const rxInt = Math.ceil(rx);
    const ryInt = Math.ceil(ry);
    for (let dy = -ryInt; dy <= ryInt; dy++) {
      for (let dx = -rxInt; dx <= rxInt; dx++) {
        const d = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
        if (d <= 1.0) {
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

// Dust & Ground palette
const DIRT_SHADOW = [28, 25, 23, 140];
const DUST_DARK = [68, 64, 60, 240];
const DUST_MID = [120, 113, 108, 240];
const DUST_LIGHT = [168, 162, 158, 220];
const DUST_PALE = [214, 211, 209, 200];

// Friction smoke & wind palette
const SMOKE_WHITE = [255, 255, 255, 230];
const SMOKE_LIGHT = [241, 245, 249, 190];
const SMOKE_MID = [203, 213, 225, 160];
const SMOKE_DARK = [148, 163, 184, 130];

// Speed lines & friction spark
const WIND_WHITE = [255, 255, 255, 210];
const WIND_CYAN = [207, 250, 254, 160];
const SPARK_GOLD = [254, 240, 138, 240];
const SPARK_AMBER = [245, 158, 11, 220];

// Frame 0: Impulse / Launch Kick!
// Player pushes off ground at (cx: 24, groundY: 44). Concentrated dust kickback, forward speed lines.
function renderFrame0(ox) {
  const launchX = ox + 22;
  const groundY = 44;

  // Ground compression shadow
  canvas.drawEllipseFilled(launchX, groundY + 2, 7, 2, DIRT_SHADOW);

  // Concentrated dust puff kicking backward (-X)
  canvas.drawCircleFilled(launchX - 4, groundY - 2, 3, DUST_MID);
  canvas.drawCircleFilled(launchX - 7, groundY - 3, 4, DUST_LIGHT);
  canvas.drawCircleFilled(launchX - 6, groundY - 4, 3, SMOKE_WHITE);
  canvas.drawCircleFilled(launchX - 10, groundY - 1, 2, DUST_DARK);

  // Ejected clods of dirt flying backward
  canvas.setPixel(launchX - 12, groundY - 3, DUST_DARK);
  canvas.setPixel(launchX - 14, groundY - 5, DUST_MID);
  canvas.setPixel(launchX - 9, groundY - 6, DUST_LIGHT);

  // Sharp forward acceleration lines (+X)
  canvas.drawLine(launchX + 4, groundY - 3, launchX + 22, groundY - 3, WIND_WHITE);
  canvas.drawLine(launchX + 6, groundY - 1, launchX + 26, groundY - 1, WIND_CYAN);
  canvas.drawLine(launchX + 2, groundY - 5, launchX + 18, groundY - 5, [255, 255, 255, 140]);

  // Tiny friction sparks at launch contact
  canvas.setPixel(launchX + 1, groundY - 1, SPARK_GOLD);
  canvas.setPixel(launchX + 3, groundY, SPARK_AMBER);
}

// Frame 1: High-speed Slipstream & Ejected Gravel
// Elongated horizontal dust wake and gravel pebbles kicked back as player dashes forward.
function renderFrame1(ox) {
  const groundY = 44;
  const trailStartX = ox + 14;
  const trailEndX = ox + 44;

  // Ground dust wake along the floor
  canvas.drawLine(trailStartX, groundY + 1, trailEndX, groundY + 1, DIRT_SHADOW);
  canvas.drawLine(trailStartX + 4, groundY, trailEndX - 2, groundY, DUST_DARK);

  // Low billowing dust puffs churning behind
  canvas.drawCircleFilled(trailStartX + 2, groundY - 2, 4, DUST_MID);
  canvas.drawCircleFilled(trailStartX + 8, groundY - 3, 5, DUST_LIGHT);
  canvas.drawCircleFilled(trailStartX + 16, groundY - 2, 4, SMOKE_LIGHT);
  canvas.drawCircleFilled(trailStartX + 24, groundY - 1, 3, SMOKE_MID);

  // Flying gravel pebbles thrown backward
  canvas.setPixel(trailStartX - 3, groundY - 4, DUST_DARK);
  canvas.setPixel(trailStartX - 5, groundY - 7, DUST_MID);
  canvas.setPixel(trailStartX + 1, groundY - 8, DUST_DARK);
  canvas.setPixel(trailStartX + 7, groundY - 9, DUST_LIGHT);

  // Horizontal wind slipstream streaks
  canvas.drawLine(trailStartX + 10, groundY - 6, trailEndX + 6, groundY - 6, WIND_WHITE);
  canvas.drawLine(trailStartX + 14, groundY - 8, trailEndX + 10, groundY - 8, WIND_CYAN);
  canvas.drawLine(trailStartX + 18, groundY - 4, trailEndX + 4, groundY - 4, [255, 255, 255, 160]);
}

// Frame 2: Apogeu do Dash / Maximum Velocity Slipstream
// Streamlined vacuum cone lines and low turbulent ground dust stretching across.
function renderFrame2(ox) {
  const groundY = 44;
  const cx = ox + 32;

  // Ground dust streak spreading out and flattening
  canvas.drawEllipseFilled(cx - 4, groundY, 18, 2, DUST_MID);
  canvas.drawEllipseFilled(cx - 2, groundY - 1, 15, 2, DUST_LIGHT);

  // Aerodynamic slipstream wind cone ripples slicing through air
  // Chevron 1
  canvas.drawLine(cx + 18, groundY - 8, cx + 8, groundY - 14, WIND_WHITE);
  canvas.drawLine(cx + 18, groundY - 8, cx + 8, groundY - 2, WIND_WHITE);
  // Chevron 2
  canvas.drawLine(cx + 8, groundY - 8, cx - 4, groundY - 13, WIND_CYAN);
  canvas.drawLine(cx + 8, groundY - 8, cx - 4, groundY - 3, WIND_CYAN);
  // Chevron 3
  canvas.drawLine(cx - 2, groundY - 8, cx - 12, groundY - 12, [255, 255, 255, 120]);
  canvas.drawLine(cx - 2, groundY - 8, cx - 12, groundY - 4, [255, 255, 255, 120]);

  // Center vacuum streamline
  canvas.drawLine(ox + 10, groundY - 8, cx + 22, groundY - 8, WIND_WHITE);

  // Rolling dust curls on floor
  canvas.drawCircleFilled(cx - 10, groundY - 2, 4, SMOKE_LIGHT);
  canvas.drawCircleFilled(cx + 2, groundY - 2, 3, SMOKE_MID);
  canvas.setPixel(cx - 16, groundY - 4, DUST_MID);
  canvas.setPixel(cx - 14, groundY - 6, DUST_LIGHT);
}

// Frame 3: Brake & Touchdown Slide!
// Player lands and brakes with feet digging in at (cx: 38, groundY: 44). Skid dust fan spraying forward.
function renderFrame3(ox) {
  const groundY = 44;
  const slideX = ox + 36;

  // Ground skid brake mark
  canvas.drawLine(slideX - 16, groundY + 1, slideX + 4, groundY + 1, DIRT_SHADOW);
  canvas.drawLine(slideX - 12, groundY, slideX + 2, groundY, DUST_DARK);

  // Violent skid dust fan spraying forward (+X)
  canvas.drawCircleFilled(slideX + 2, groundY - 2, 4, DUST_LIGHT);
  canvas.drawCircleFilled(slideX + 7, groundY - 3, 5, SMOKE_WHITE);
  canvas.drawCircleFilled(slideX + 13, groundY - 4, 4, DUST_LIGHT);
  canvas.drawCircleFilled(slideX + 17, groundY - 5, 3, DUST_PALE);

  // Upward billowing dust cloud at brake point
  canvas.drawCircleFilled(slideX - 2, groundY - 5, 5, SMOKE_LIGHT);
  canvas.drawCircleFilled(slideX - 6, groundY - 7, 4, SMOKE_MID);
  canvas.drawCircleFilled(slideX - 10, groundY - 4, 4, DUST_MID);

  // Ejected dirt clods and gravel spraying forward
  canvas.setPixel(slideX + 19, groundY - 3, DUST_MID);
  canvas.setPixel(slideX + 21, groundY - 6, DUST_DARK);
  canvas.setPixel(slideX + 15, groundY - 8, DUST_LIGHT);
  canvas.setPixel(slideX + 9, groundY - 10, SMOKE_WHITE);

  // Friction sparks from sliding heel
  canvas.setPixel(slideX - 1, groundY, SPARK_GOLD);
  canvas.setPixel(slideX + 3, groundY - 1, SPARK_AMBER);
}

// Frame 4: Dust Billowing & Rolling Upward
// The braking cloud expands into soft rounded smoke puffs lifting gently off floor.
function renderFrame4(ox) {
  const groundY = 44;
  const cloudX = ox + 38;

  // Residual settling skid mark
  canvas.drawLine(cloudX - 14, groundY + 1, cloudX + 2, groundY + 1, [28, 25, 23, 80]);

  // Soft rounded smoke puffs expanding and lifting
  canvas.drawCircleFilled(cloudX + 4, groundY - 5, 5, SMOKE_LIGHT);
  canvas.drawCircleFilled(cloudX + 11, groundY - 7, 4, SMOKE_MID);
  canvas.drawCircleFilled(cloudX - 3, groundY - 7, 5, SMOKE_LIGHT);
  canvas.drawCircleFilled(cloudX - 9, groundY - 6, 4, [168, 162, 158, 170]);

  // Upper rising dust wisps
  canvas.drawCircleFilled(cloudX + 1, groundY - 11, 4, [241, 245, 249, 140]);
  canvas.drawCircleFilled(cloudX + 7, groundY - 12, 3, [203, 213, 225, 120]);

  // Floating dirt motes settling down
  canvas.setPixel(cloudX + 16, groundY - 4, [120, 113, 108, 160]);
  canvas.setPixel(cloudX + 18, groundY - 8, [168, 162, 158, 140]);
  canvas.setPixel(cloudX - 12, groundY - 3, [120, 113, 108, 140]);
}

// Frame 5: Dissipation
// Delicate translucent wisps of fading dust motes and air ripples fading out completely.
function renderFrame5(ox) {
  const groundY = 44;
  const cloudX = ox + 38;

  // Thin wisps of fading smoke (low alpha)
  canvas.drawCircleFilled(cloudX + 2, groundY - 7, 4, [203, 213, 225, 80]);
  canvas.drawCircleFilled(cloudX + 8, groundY - 9, 3, [241, 245, 249, 60]);
  canvas.drawCircleFilled(cloudX - 4, groundY - 8, 3, [203, 213, 225, 70]);
  canvas.drawCircleFilled(cloudX + 4, groundY - 13, 3, [255, 255, 255, 50]);

  // Last settling motes
  canvas.setPixel(cloudX + 12, groundY - 5, [168, 162, 158, 90]);
  canvas.setPixel(cloudX - 6, groundY - 4, [168, 162, 158, 70]);
  canvas.setPixel(cloudX + 15, groundY - 10, [214, 211, 209, 60]);
}

// Render frames 0 to 5
renderFrame0(0 * 64);
renderFrame1(1 * 64);
renderFrame2(2 * 64);
renderFrame3(3 * 64);
renderFrame4(4 * 64);
renderFrame5(5 * 64);

// Paths
const assetDir = path.resolve('public/assets/skills/hunter');
const textureDir = path.resolve('public/textures/skills/hunter');

fs.mkdirSync(assetDir, { recursive: true });
fs.mkdirSync(textureDir, { recursive: true });

const assetPath = path.join(assetDir, 'tumble.png');
const texturePath = path.join(textureDir, 'tumble.png');

const pngBuffer = createPNG(WIDTH, HEIGHT, (x, y) => canvas.getPixel(x, y));
fs.writeFileSync(assetPath, pngBuffer);
fs.writeFileSync(texturePath, pngBuffer);

console.log(`Successfully generated Tumble spritesheet (Pure Dust & Slipstream FX):`);
console.log(`- Asset: ${assetPath} (${pngBuffer.length} bytes)`);
console.log(`- Texture: ${texturePath} (${pngBuffer.length} bytes)`);
