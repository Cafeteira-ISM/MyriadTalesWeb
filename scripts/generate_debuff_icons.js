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

// ==========================================
// 1. CHILL (Frostbind / Slow)
// ==========================================
const chillPalette = {
  '.': [0, 0, 0, 0],
  'R': [48, 10, 14, 255],        // Dark crimson debuff outline
  '0': [2, 132, 199, 255],       // Deep cold ice blue (#0284c7)
  '1': [56, 189, 248, 255],      // Chill cyan (#38bdf8)
  '2': [125, 211, 252, 255],     // Radiant light ice (#7dd3fc)
  '3': [224, 242, 254, 255],     // Pale frost highlight (#e0f2fe)
  'W': [255, 255, 255, 255]      // Pure starlight ice gleam
};

const chillGrid = [
  /* 0*/ "..................",
  /* 1*/ "........RR........",
  /* 2*/ "......R0WW0R......",
  /* 3*/ ".RR...R3WW3R...RR.",
  /* 4*/ ".R1RR.R1331R.RR1R.",
  /* 5*/ "..R11RR0110RR11R..",
  /* 6*/ "...R0111WW1110R...",
  /* 7*/ "..RR0112WW2110RR..",
  /* 8*/ ".R3111WWWWWW1113R.",
  /* 9*/ ".R3111WWWWWW1113R.",
  /*10*/ "..RR0112WW2110RR..",
  /*11*/ "...R0111WW1110R...",
  /*12*/ "..R11RR0110RR11R..",
  /*13*/ ".R1RR.R1331R.RR1R.",
  /*14*/ ".RR...R3WW3R...RR.",
  /*15*/ "......R0WW0R......",
  /*16*/ "........RR........",
  /*17*/ ".................."
];

// ==========================================
// 2. BLEED (Sangramento / Laceration)
// ==========================================
const bleedPalette = {
  '.': [0, 0, 0, 0],
  '0': [45, 8, 8, 255],          // Deep dark crimson outline
  'D': [120, 16, 16, 255],       // Blood shadow
  'M': [185, 28, 28, 255],       // Mid blood (#b91c1c)
  'L': [239, 68, 68, 255],       // Bright scarlet (#ef4444)
  'H': [252, 165, 165, 255],     // High light (#fca5a5)
  'W': [255, 255, 255, 255],     // Specular gleam
  'k': [20, 2, 2, 255]           // Laceration cut
};

const bleedGrid = [
  /* 0*/ "..................",
  /* 1*/ "........00........",
  /* 2*/ ".......0WW0.......",
  /* 3*/ "......0WHLL0......",
  /* 4*/ ".....0WHLMMM0.....",
  /* 5*/ "....0WLLMMMMD0....",
  /* 6*/ "...0WLLk0MMMMD0...",
  /* 7*/ "..0WHLkkk00MMMD0..",
  /* 8*/ ".0WHLM0kkkk0MMMD0.",
  /* 9*/ ".0HLMMM00kkk0MMD0.",
  /*10*/ ".0LMMMMMD00kk0MD0.",
  /*11*/ ".0LMMMMMMMDDk0MD0.",
  /*12*/ "..0LMMMMMMMMMDD0..",
  /*13*/ "...0DMMMMMMMD0....",
  /*14*/ "....00DDMDD00.00..",
  /*15*/ "......00000..0WW0.",
  /*16*/ ".............0LL0.",
  /*17*/ "..............00.."
];

// ==========================================
// 3. POISON (Veneno / Toxina)
// ==========================================
const poisonPalette = {
  '.': [0, 0, 0, 0],
  '0': [5, 38, 18, 255],         // Dark toxic outline
  'D': [20, 83, 45, 255],        // Deep viridian shadow (#14532d)
  'M': [34, 197, 94, 255],       // Toxic green (#22c55e)
  'L': [74, 222, 128, 255],      // Acid lime (#4ade80)
  'H': [134, 239, 172, 255],     // Light toxic frost (#86efac)
  'W': [255, 255, 255, 255]      // Bubble gleam
};

const poisonGrid = [
  /* 0*/ "..............00..",
  /* 1*/ ".............0WH0.",
  /* 2*/ ".......00....0LM0.",
  /* 3*/ "......0WH0....00..",
  /* 4*/ ".....0WHLM0.......",
  /* 5*/ "....0WHLMMM0..00..",
  /* 6*/ "...0WHLMMMMD00WH0.",
  /* 7*/ "..0WHLMMMMMM0LL0..",
  /* 8*/ ".0WHLMM00MMMD000..",
  /* 9*/ ".0HLMM0WW0MMMD0...",
  /*10*/ ".0LMM0W00W0MMMD0..",
  /*11*/ ".0LMMM0000MMMMD0..",
  /*12*/ ".0LMMMMMMMMMMMD0..",
  /*13*/ "..0LMMMMMMMMMD0...",
  /*14*/ "...0DMMMMMMMD0....",
  /*15*/ "....00DDMDD00.....",
  /*16*/ "......00000.......",
  /*17*/ ".................."
];

// ==========================================
// 4. BURN (Queimadura / Ignite)
// ==========================================
const burnPalette = {
  '.': [0, 0, 0, 0],
  '0': [48, 10, 10, 255],        // Dark volcanic outline
  'D': [153, 27, 27, 255],       // Burnt red shadow (#991b1b)
  'M': [234, 88, 12, 255],       // Crimson flame (#ea580c)
  'L': [249, 115, 22, 255],      // Orange flame (#f97316)
  'H': [250, 204, 21, 255],      // Yellow flame (#facc15)
  'W': [255, 255, 255, 255]      // White core
};

const burnGrid = [
  /* 0*/ ".........00.......",
  /* 1*/ "........0WH0......",
  /* 2*/ ".......0WHL0..00..",
  /* 3*/ "..00..0WHLM0.0LH0.",
  /* 4*/ ".0LH0.0WHLMM0.0M0.",
  /* 5*/ ".0LM00WHLMMM00LM0.",
  /* 6*/ ".0LMM0WHLMMMLMM0..",
  /* 7*/ "..0LMMWHLMMMMMD0..",
  /* 8*/ ".00LMMWHLMMMMMD0..",
  /* 9*/ ".0HLMWWHLMMMMMD0..",
  /*10*/ ".0HLLWWHLMMMMMD0..",
  /*11*/ ".0HHLLWHLMMMMDD0..",
  /*12*/ "..0HLLLLMMMMDD0...",
  /*13*/ "...0LLLLMMMDD0....",
  /*14*/ "....00LLMMDD0.....",
  /*15*/ "......00MDD0......",
  /*16*/ "........000.......",
  /*17*/ ".................."
];

// ==========================================
// 5. SHOCK (Choque / Eletrificado)
// ==========================================
const shockPalette = {
  '.': [0, 0, 0, 0],
  '0': [8, 20, 48, 255],         // Dark electric navy outline
  'D': [29, 78, 216, 255],       // Cobalt blue (#1d4ed8)
  'M': [56, 189, 248, 255],      // Cyan (#38bdf8)
  'Y': [250, 204, 21, 255],      // Electric yellow (#facc15)
  'H': [254, 240, 138, 255],     // Light yellow (#fef08a)
  'W': [255, 255, 255, 255]      // Electric white core
};

const shockGrid = [
  /* 0*/ "............00....",
  /* 1*/ "...........0WH0...",
  /* 2*/ "..........0WH0....",
  /* 3*/ ".........0WHY0....",
  /* 4*/ "........0WHMD0....",
  /* 5*/ ".......0WHMD0.00..",
  /* 6*/ "......0WHMD0.0WH0.",
  /* 7*/ ".....0WHMD000WH0..",
  /* 8*/ "....0WHMMYYYYD0...",
  /* 9*/ "...0WHMWWWWYD0....",
  /*10*/ "....00000WHMD0....",
  /*11*/ "........0WHMD0....",
  /*12*/ ".......0WHMD0.00..",
  /*13*/ "......0WHMD0.0WH0.",
  /*14*/ ".....0WHMD0...00..",
  /*15*/ "....0WHMD0........",
  /*16*/ "...0WH00..........",
  /*17*/ "...00............."
];

// ==========================================
// 6. STUN (Atordoamento / Daze)
// ==========================================
const stunPalette = {
  '.': [0, 0, 0, 0],
  '0': [36, 20, 4, 255],         // Dark bronze outline
  'D': [133, 77, 14, 255],       // Deep bronze shadow (#854d0e)
  'M': [202, 138, 4, 255],       // Warm gold (#ca8a04)
  'L': [234, 179, 8, 255],       // Bright gold (#eab308)
  'H': [254, 240, 138, 255],     // Pale starlight gold (#fef08a)
  'W': [255, 255, 255, 255]      // Specular white
};

const stunGrid = [
  /* 0*/ "........00........",
  /* 1*/ ".......0WH0.......",
  /* 2*/ "......00WW00......",
  /* 3*/ ".....0HWWHLL0.....",
  /* 4*/ "....0HLLMDDLL0....",
  /* 5*/ "...0HLMD000DLL0...",
  /* 6*/ "..0HLMD0.000DLL0..",
  /* 7*/ "..0LMD0.0WH0.DLL0.",
  /* 8*/ ".0LMD0.00WW00.DLL0",
  /* 9*/ ".0LMD0.0HWW00.DLL0",
  /*10*/ "..0LMD0.0000.DLL0.",
  /*11*/ "..0HLMD0....DLL0..",
  /*12*/ "...0HLMD000DLL0...",
  /*13*/ "....0HLLMDDLL0....",
  /*14*/ ".....0HLLMDL0.....",
  /*15*/ "......000LL0......",
  /*16*/ "........000.......",
  /*17*/ ".................."
];

// ==========================================
// 7. CURSE (Maldicao / Vulnerabilidade)
// ==========================================
const cursePalette = {
  '.': [0, 0, 0, 0],
  '0': [24, 6, 38, 255],         // Dark abyss purple outline
  'D': [88, 28, 135, 255],       // Deep shadow purple (#581c87)
  'M': [147, 51, 234, 255],      // Curse violet (#9333ea)
  'L': [192, 132, 252, 255],     // Neon magenta (#c084fc)
  'H': [233, 213, 255, 255],     // Pale spectral lavender (#e9d5ff)
  'W': [255, 255, 255, 255],     // Glowing white pupil
  'k': [10, 2, 16, 255]          // Dark pupil slit
};

const curseGrid = [
  /* 0*/ "..................",
  /* 1*/ "........00........",
  /* 2*/ ".......0LH0.......",
  /* 3*/ "......0LMH0.......",
  /* 4*/ ".....00LM000......",
  /* 5*/ "...000LLMMLL000...",
  /* 6*/ "..00LLMMMMMMLL00..",
  /* 7*/ ".00LMMDD00DDMMLL0.",
  /* 8*/ "0LLMMD00WW00DMMLL0",
  /* 9*/ "0LLMMD0kWkk0DMMLL0",
  /*10*/ ".00LMMDD00DDMMLL0.",
  /*11*/ "..00LLMMMMMMLL00..",
  /*12*/ "...000LLMMLL000...",
  /*13*/ "......00LM00......",
  /*14*/ ".......0LMH0......",
  /*15*/ ".......0LH0.......",
  /*16*/ "........00........",
  /*17*/ ".................."
];

const targetDir = path.resolve('public/textures/icons/debuffs');
if (!fs.existsSync(targetDir)) {
  fs.mkdirSync(targetDir, { recursive: true });
}

const debuffs = [
  { name: 'debuff_chill.png', grid: chillGrid, palette: chillPalette },
  { name: 'debuff_bleed.png', grid: bleedGrid, palette: bleedPalette },
  { name: 'debuff_poison.png', grid: poisonGrid, palette: poisonPalette },
  { name: 'debuff_burn.png', grid: burnGrid, palette: burnPalette },
  { name: 'debuff_shock.png', grid: shockGrid, palette: shockPalette },
  { name: 'debuff_stun.png', grid: stunGrid, palette: stunPalette },
  { name: 'debuff_curse.png', grid: curseGrid, palette: cursePalette }
];

for (const debuff of debuffs) {
  if (debuff.grid.length !== 18) {
    throw new Error(`${debuff.name} row count is ${debuff.grid.length}, expected 18`);
  }
  for (let y = 0; y < 18; y++) {
    if (debuff.grid[y].length !== 18) {
      throw new Error(`${debuff.name} row ${y} length is ${debuff.grid[y].length}, expected 18`);
    }
  }

  const targetFile = path.join(targetDir, debuff.name);
  const pngBuffer = createPNG(18, 18, (x, y) => {
    const char = debuff.grid[y][x];
    const col = debuff.palette[char];
    if (!col) throw new Error(`Unknown char '${char}' at (${x}, ${y}) in ${debuff.name}`);
    return col;
  });

  fs.writeFileSync(targetFile, pngBuffer);
  console.log(`Generated ${debuff.name} (${pngBuffer.length} bytes, 18x18) -> ${targetFile}`);
}

console.log('All 7 debuff icons generated and saved successfully.');
