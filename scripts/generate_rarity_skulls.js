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

/**
 * 16x16 Pixel Art Skull Template (Symmetric, distinct eye sockets, nasal cavity, and teeth)
 */
const skullGrid = [
  /* 0*/ "................",
  /* 1*/ ".....000000.....",
  /* 2*/ "...00WWHHHM00...",
  /* 3*/ "..0WHHHHHMMMM0..",
  /* 4*/ ".0WHHHHMMMMMMD0.",
  /* 5*/ ".0HHHHMMMMMMMD0.",
  /* 6*/ ".0H0KK0MM0KK0D0.",
  /* 7*/ ".0M0EK0MM0KE0D0.",
  /* 8*/ ".0MD000KK000MD0.",
  /* 9*/ "..00MD0KK0MD00..",
  /*10*/ "...00MDDDMD00...",
  /*11*/ "....0T0TT0TD....",
  /*12*/ "....00000000....",
  /*13*/ "................",
  /*14*/ "................",
  /*15*/ "................"
];

// Tier Palettes
const palettes = {
  // 1. Champion (Blue: #60a5fa / #3b82f6)
  champion: {
    '.': [0, 0, 0, 0],
    '0': [10, 22, 48, 255],        // Dark outline
    'W': [235, 245, 255, 255],     // Crisp highlight
    'H': [147, 197, 253, 255],     // #93c5fd
    'M': [59, 130, 246, 255],      // #3b82f6
    'D': [29, 78, 216, 255],       // #1d4ed8
    'K': [7, 15, 35, 255],         // Hollow
    'E': [219, 234, 254, 255],     // Eye glow
    'T': [191, 219, 254, 255]      // Tooth
  },

  // 2. Elite (Yellow / Gold: #facc15 / #eab308)
  elite: {
    '.': [0, 0, 0, 0],
    '0': [42, 24, 4, 255],         // Dark outline
    'W': [255, 255, 230, 255],     // Crisp highlight
    'H': [254, 240, 138, 255],     // #fef08a
    'M': [250, 204, 21, 255],      // #facc15
    'D': [202, 138, 4, 255],       // #ca8a04
    'K': [28, 15, 2, 255],         // Hollow
    'E': [254, 249, 195, 255],     // Eye glow
    'T': [254, 240, 138, 255]      // Tooth
  },

  // 3. Miniboss (Purple: #c084fc / #a855f7)
  miniboss: {
    '.': [0, 0, 0, 0],
    '0': [32, 8, 48, 255],         // Dark outline
    'W': [255, 240, 255, 255],     // Crisp highlight
    'H': [216, 180, 254, 255],     // #d8b4fe
    'M': [168, 85, 247, 255],      // #a855f7
    'D': [126, 34, 206, 255],      // #7e22ce
    'K': [20, 4, 32, 255],         // Hollow
    'E': [243, 232, 255, 255],     // Eye glow
    'T': [233, 213, 255, 255]      // Tooth
  },

  // 4. Boss (Red: #f87171 / #dc2626)
  boss: {
    '.': [0, 0, 0, 0],
    '0': [48, 10, 10, 255],        // Dark outline
    'W': [255, 240, 240, 255],     // Crisp highlight
    'H': [252, 165, 165, 255],     // #fca5a5
    'M': [239, 68, 68, 255],       // #ef4444
    'D': [185, 28, 28, 255],       // #b91c1c
    'K': [32, 6, 6, 255],          // Hollow
    'E': [254, 202, 202, 255],     // Eye glow
    'T': [254, 202, 202, 255]      // Tooth
  }
};

const targetDir = path.resolve('public/textures/icons/rarity');
if (!fs.existsSync(targetDir)) {
  fs.mkdirSync(targetDir, { recursive: true });
}

const files = [
  { name: 'skull_champion.png', palette: palettes.champion },
  { name: 'skull_elite.png', palette: palettes.elite },
  { name: 'skull_miniboss.png', palette: palettes.miniboss },
  { name: 'skull_boss.png', palette: palettes.boss }
];

for (const file of files) {
  const filePath = path.join(targetDir, file.name);
  const pngBuffer = createPNG(16, 16, (x, y) => {
    const char = skullGrid[y][x];
    return file.palette[char] || [0, 0, 0, 0];
  });
  fs.writeFileSync(filePath, pngBuffer);
  console.log(`Generated ${file.name} (${pngBuffer.length} bytes, 16x16) -> ${filePath}`);
}

console.log('All rarity skull icons generated successfully.');
