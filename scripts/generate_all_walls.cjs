const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// Minimal 2D Software Rasterizer Canvas for RotMG-style 2.5D walls (16x24)
class SimpleCanvas {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.data = Buffer.alloc(width * height * 4); // RGBA (0,0,0,0 initialized)
    this.fillStyle = '#000000';
    this.globalAlpha = 1.0;
  }

  getContext(type) {
    return this;
  }

  parseColor(color) {
    if (typeof color !== 'string') return [0, 0, 0, 255];
    let c = color.trim();
    if (c.startsWith('rgba')) {
      const m = c.match(/rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)/);
      if (m) {
        return [parseInt(m[1]), parseInt(m[2]), parseInt(m[3]), Math.round(parseFloat(m[4]) * 255)];
      }
    } else if (c.startsWith('rgb')) {
      const m = c.match(/rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/);
      if (m) {
        return [parseInt(m[1]), parseInt(m[2]), parseInt(m[3]), 255];
      }
    } else if (c.startsWith('#')) {
      let hex = c.slice(1);
      if (hex.length === 3) {
        hex = hex.split('').map(x => x + x).join('');
      }
      if (hex.length === 6) {
        return [
          parseInt(hex.slice(0, 2), 16),
          parseInt(hex.slice(2, 4), 16),
          parseInt(hex.slice(4, 6), 16),
          255
        ];
      }
    }
    return [0, 0, 0, 255];
  }

  setPixel(x, y, r, g, b, a) {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return;
    const idx = (Math.floor(y) * this.width + Math.floor(x)) * 4;
    const alpha = (a / 255) * this.globalAlpha;
    const invAlpha = 1 - alpha;
    
    const bgR = this.data[idx];
    const bgG = this.data[idx + 1];
    const bgB = this.data[idx + 2];
    const bgA = this.data[idx + 3] / 255;

    const outA = alpha + bgA * invAlpha;
    if (outA > 0) {
      this.data[idx] = Math.round((r * alpha + bgR * bgA * invAlpha) / outA);
      this.data[idx + 1] = Math.round((g * alpha + bgG * bgA * invAlpha) / outA);
      this.data[idx + 2] = Math.round((b * alpha + bgB * bgA * invAlpha) / outA);
      this.data[idx + 3] = Math.round(outA * 255);
    }
  }

  setPixelHex(x, y, color) {
    const [r, g, b, a] = this.parseColor(color);
    this.setPixel(x, y, r, g, b, a);
  }

  fillRect(x, y, w, h) {
    const [r, g, b, a] = this.parseColor(this.fillStyle);
    const startX = Math.max(0, Math.floor(x));
    const startY = Math.max(0, Math.floor(y));
    const endX = Math.min(this.width, Math.floor(x + w));
    const endY = Math.min(this.height, Math.floor(y + h));

    for (let py = startY; py < endY; py++) {
      for (let px = startX; px < endX; px++) {
        this.setPixel(px, py, r, g, b, a);
      }
    }
  }

  drawLine(x0, y0, x1, y1) {
    x0 = Math.round(x0);
    y0 = Math.round(y0);
    x1 = Math.round(x1);
    y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;

    const [r, g, b, a] = this.parseColor(this.fillStyle);
    while (true) {
      this.setPixel(x0, y0, r, g, b, a);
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
}

// PNG Encoder
function createPng(width, height, rgbaBuffer) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.writeUInt8(8, 8); // bit depth
  ihdr.writeUInt8(6, 9); // RGBA
  ihdr.writeUInt8(0, 10); // compression
  ihdr.writeUInt8(0, 11); // filter
  ihdr.writeUInt8(0, 12); // interlace

  const ihdrChunk = makeChunk('IHDR', ihdr);

  const scanlines = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    const rowOffset = y * (1 + width * 4);
    scanlines[rowOffset] = 0; // Filter None
    rgbaBuffer.copy(scanlines, rowOffset + 1, y * width * 4, (y + 1) * width * 4);
  }

  const compressed = zlib.deflateSync(scanlines, { level: 9 });
  const idatChunk = makeChunk('IDAT', compressed);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

function makeChunk(type, data) {
  const len = data.length;
  const chunk = Buffer.alloc(4 + 4 + len + 4);
  chunk.writeUInt32BE(len, 0);
  chunk.write(type, 4);
  data.copy(chunk, 8);
  const crc = crc32(chunk.subarray(4, 8 + len));
  chunk.writeUInt32BE(crc, 8 + len);
  return chunk;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function saveCanvasPng(canvas, targetFile) {
  const dir = path.dirname(targetFile);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const pngBuf = createPng(canvas.width, canvas.height, canvas.data);
  fs.writeFileSync(targetFile, pngBuf);
  console.log(`Saved: ${targetFile} (${pngBuf.length} bytes)`);
}

const baseDir = path.resolve('public/textures/maps/walls');

function saveWall(actDir, filename, drawFn) {
  const c = new SimpleCanvas(16, 24);
  drawFn(c);
  const outPath = path.join(baseDir, actDir, filename);
  saveCanvasPng(c, outPath);
}

// =========================================================================
// WALL SET BUILDER HELPER
// =========================================================================

function generateWallSet(actDir, actPrefix, biome, theme) {
  // 1. NORTH (16x24): Wide illuminated horizontal top with base transition to floor
  saveWall(actDir, `wall_${actPrefix}_${biome}_north.png`, ctx => {
    // Top surface (y: 4..17)
    ctx.fillStyle = theme.topBase;
    ctx.fillRect(0, 4, 16, 14);

    // Top rim highlight (y: 4..5)
    ctx.fillStyle = theme.topLit;
    ctx.fillRect(0, 4, 16, 2);

    // Subtle edge highlight ridge (y: 4)
    ctx.fillStyle = theme.topHighlight || theme.topLit;
    ctx.fillRect(0, 4, 16, 1);

    // Central paver groove (y: 4..17 at x: 7)
    ctx.fillStyle = theme.topGroove;
    ctx.fillRect(7, 4, 1, 14);

    // Biome-specific top surface details
    if (theme.onDrawTop) {
      theme.onDrawTop(ctx, 0, 4, 16, 14);
    }

    // Front transition lip (y: 18..22)
    ctx.fillStyle = theme.frontFace;
    ctx.fillRect(0, 18, 16, 5);

    // Lip highlight
    ctx.fillStyle = theme.topGroove;
    ctx.fillRect(0, 18, 16, 1);

    // Bottom floor joint / mortar (y: 23)
    ctx.fillStyle = theme.mortar;
    ctx.fillRect(0, 23, 16, 1);

    if (theme.onDrawBottomJoint) {
      theme.onDrawBottomJoint(ctx, 0, 18, 16, 6);
    }
  });

  // 2. SOUTH (16x24): Narrow top parapet (y: 4..9) + 14px tall vertical front face drop (y: 10..23)
  saveWall(actDir, `wall_${actPrefix}_${biome}_south.png`, ctx => {
    // Top parapet coping (y: 4..9)
    ctx.fillStyle = theme.topBase;
    ctx.fillRect(0, 4, 16, 6);

    // Top rim highlight (y: 4..5)
    ctx.fillStyle = theme.topLit;
    ctx.fillRect(0, 4, 16, 2);
    ctx.fillStyle = theme.topHighlight || theme.topLit;
    ctx.fillRect(0, 4, 16, 1);

    // Top groove before vertical drop
    ctx.fillStyle = theme.topGroove;
    ctx.fillRect(0, 9, 16, 1);

    // Front face drop (y: 10..23) - 14 pixels tall
    ctx.fillStyle = theme.frontFace;
    ctx.fillRect(0, 10, 16, 14);

    // Mortar courses (Brick row 1: y: 10..14, Row 2: y: 15..19, Row 3: y: 20..22, Ground: y: 23)
    ctx.fillStyle = theme.mortar;
    ctx.fillRect(0, 14, 16, 1);
    ctx.fillRect(0, 19, 16, 1);
    ctx.fillRect(0, 23, 16, 1);

    // Vertical joints (staggered)
    // Row 1 vertical joints
    ctx.fillRect(7, 10, 1, 4);
    // Row 2 vertical joints
    ctx.fillRect(3, 15, 1, 4);
    ctx.fillRect(11, 15, 1, 4);
    // Row 3 vertical joints
    ctx.fillRect(7, 20, 1, 3);

    // Chiseled highlights on tops of bricks
    ctx.fillStyle = theme.frontHighlight || theme.topGroove;
    ctx.fillRect(0, 10, 7, 1);
    ctx.fillRect(8, 10, 8, 1);
    ctx.fillRect(0, 15, 3, 1);
    ctx.fillRect(4, 15, 7, 1);
    ctx.fillRect(12, 15, 4, 1);
    ctx.fillRect(0, 20, 7, 1);
    ctx.fillRect(8, 20, 8, 1);

    // Biome-specific front face decorations
    if (theme.onDrawFrontFace) {
      theme.onDrawFrontFace(ctx, 0, 10, 16, 14);
    }
  });

  // 3. WEST (16x24): Vertical side wall with dark exterior shadow border on the left (x: 0..2)
  saveWall(actDir, `wall_${actPrefix}_${biome}_west.png`, ctx => {
    // Main wall body (x: 3..15, y: 4..19 top surface, y: 20..23 lower lip)
    ctx.fillStyle = theme.topBase;
    ctx.fillRect(3, 4, 13, 16);

    // Top lit highlight
    ctx.fillStyle = theme.topLit;
    ctx.fillRect(3, 4, 13, 2);
    ctx.fillStyle = theme.topHighlight || theme.topLit;
    ctx.fillRect(3, 4, 13, 1);

    // Horizontal top groove
    ctx.fillStyle = theme.topGroove;
    ctx.fillRect(3, 12, 13, 1);

    // Front lip drop
    ctx.fillStyle = theme.frontFace;
    ctx.fillRect(3, 20, 13, 4);
    ctx.fillStyle = theme.mortar;
    ctx.fillRect(3, 23, 13, 1);

    // Left exterior shadow border (x: 0..2, y: 4..23)
    ctx.fillStyle = theme.shadowLeft;
    ctx.fillRect(0, 4, 3, 20);

    // Inner bevel shadow edge on x: 2
    ctx.fillStyle = theme.shadowDeep || theme.shadowLeft;
    ctx.fillRect(0, 4, 1, 20);

    if (theme.onDrawSide) {
      theme.onDrawSide(ctx, 'west');
    }
  });

  // 4. EAST (16x24): Vertical side wall with dark exterior shadow border on the right (x: 13..15)
  saveWall(actDir, `wall_${actPrefix}_${biome}_east.png`, ctx => {
    // Main wall body (x: 0..12, y: 4..19 top surface, y: 20..23 lower lip)
    ctx.fillStyle = theme.topBase;
    ctx.fillRect(0, 4, 13, 16);

    // Top lit highlight
    ctx.fillStyle = theme.topLit;
    ctx.fillRect(0, 4, 13, 2);
    ctx.fillStyle = theme.topHighlight || theme.topLit;
    ctx.fillRect(0, 4, 13, 1);

    // Horizontal top groove
    ctx.fillStyle = theme.topGroove;
    ctx.fillRect(0, 12, 13, 1);

    // Front lip drop
    ctx.fillStyle = theme.frontFace;
    ctx.fillRect(0, 20, 13, 4);
    ctx.fillStyle = theme.mortar;
    ctx.fillRect(0, 23, 13, 1);

    // Right exterior shadow border (x: 13..15, y: 4..23)
    ctx.fillStyle = theme.shadowRight;
    ctx.fillRect(13, 4, 3, 20);

    // Outer shadow edge on x: 15
    ctx.fillStyle = theme.shadowDeep || theme.shadowRight;
    ctx.fillRect(15, 4, 1, 20);

    if (theme.onDrawSide) {
      theme.onDrawSide(ctx, 'east');
    }
  });

  // 5. PILLAR (16x24): Isolated 1x1 wall column centered with shadows on both sides
  saveWall(actDir, `wall_${actPrefix}_${biome}_pillar.png`, ctx => {
    // Column capital / top (x: 2..13, y: 4..9)
    ctx.fillStyle = theme.topBase;
    ctx.fillRect(2, 4, 12, 6);
    ctx.fillStyle = theme.topLit;
    ctx.fillRect(2, 4, 12, 2);
    ctx.fillStyle = theme.topHighlight || theme.topLit;
    ctx.fillRect(3, 4, 10, 1);
    ctx.fillStyle = theme.topGroove;
    ctx.fillRect(2, 9, 12, 1);

    // Column shaft / front face (x: 3..12, y: 10..22)
    ctx.fillStyle = theme.frontFace;
    ctx.fillRect(3, 10, 10, 13);

    // Shaft vertical shading: left highlight, right shadow
    ctx.fillStyle = theme.frontHighlight || theme.topGroove;
    ctx.fillRect(3, 10, 2, 12);
    ctx.fillStyle = theme.mortar;
    ctx.fillRect(11, 10, 2, 12);

    // Base footing plinth (x: 2..13, y: 20..22)
    ctx.fillStyle = theme.topBase;
    ctx.fillRect(2, 20, 12, 3);
    ctx.fillStyle = theme.topGroove;
    ctx.fillRect(2, 20, 12, 1);

    // Ground mortar / base shadow (y: 23)
    ctx.fillStyle = theme.mortar;
    ctx.fillRect(2, 23, 12, 1);

    // Left exterior shadow (x: 0..1, y: 4..23)
    ctx.fillStyle = theme.shadowLeft;
    ctx.fillRect(0, 4, 2, 20);
    // Right exterior shadow (x: 14..15, y: 4..23)
    ctx.fillStyle = theme.shadowRight;
    ctx.fillRect(14, 4, 2, 20);

    if (theme.onDrawPillar) {
      theme.onDrawPillar(ctx);
    }
  });
}

// =========================================================================
// ACT 1: THE FORSAKEN VALLEY (fv)
// =========================================================================

// 1. fv_forest: Slate gray stone with gothic lichen & lush green moss
generateWallSet('act1', 'fv', 'forest', {
  topBase: '#64748b',
  topLit: '#94a3b8',
  topHighlight: '#cbd5e1',
  topGroove: '#475569',
  frontFace: '#334155',
  frontHighlight: '#475569',
  mortar: '#1e293b',
  shadowLeft: '#1e293b',
  shadowRight: '#0f172a',
  shadowDeep: '#090d16',
  onDrawTop: (ctx, x, y, w, h) => {
    // Creeping moss on top
    ctx.fillStyle = '#15803d';
    ctx.setPixelHex(2, 6, '#16a34a');
    ctx.setPixelHex(3, 6, '#22c55e');
    ctx.setPixelHex(3, 7, '#15803d');
    ctx.setPixelHex(12, 8, '#16a34a');
    ctx.setPixelHex(13, 8, '#22c55e');
    ctx.setPixelHex(12, 9, '#15803d');
    ctx.setPixelHex(8, 12, '#84cc16');
  },
  onDrawBottomJoint: (ctx, x, y, w, h) => {
    // Base moss
    ctx.setPixelHex(2, 22, '#16a34a');
    ctx.setPixelHex(9, 22, '#22c55e');
  },
  onDrawFrontFace: (ctx, x, y, w, h) => {
    // Moss clusters in brick crevices & mortar lines
    ctx.fillStyle = '#15803d';
    ctx.setPixelHex(7, 12, '#16a34a');
    ctx.setPixelHex(7, 13, '#22c55e');
    ctx.setPixelHex(8, 14, '#15803d');
    ctx.setPixelHex(6, 14, '#16a34a');

    ctx.setPixelHex(3, 17, '#16a34a');
    ctx.setPixelHex(3, 18, '#22c55e');
    ctx.setPixelHex(4, 19, '#15803d');
    ctx.setPixelHex(11, 18, '#16a34a');
    ctx.setPixelHex(12, 19, '#22c55e');

    // Base moss tufts
    ctx.fillStyle = '#16a34a';
    ctx.setPixelHex(2, 22, '#22c55e');
    ctx.setPixelHex(3, 22, '#84cc16');
    ctx.setPixelHex(8, 22, '#22c55e');
    ctx.setPixelHex(13, 22, '#16a34a');
  },
  onDrawSide: (ctx, dir) => {
    ctx.setPixelHex(dir === 'west' ? 4 : 11, 14, '#16a34a');
    ctx.setPixelHex(dir === 'west' ? 5 : 10, 15, '#22c55e');
  },
  onDrawPillar: (ctx) => {
    // Central diamond carved emblem on pillar
    ctx.fillStyle = '#1e293b';
    ctx.setPixelHex(7, 15, '#1e293b');
    ctx.setPixelHex(8, 15, '#1e293b');
    ctx.setPixelHex(6, 16, '#1e293b');
    ctx.setPixelHex(9, 16, '#1e293b');
    ctx.setPixelHex(7, 16, '#475569');
    ctx.setPixelHex(8, 16, '#475569');
    ctx.setPixelHex(7, 17, '#1e293b');
    ctx.setPixelHex(8, 17, '#1e293b');
    // Moss on base
    ctx.setPixelHex(3, 21, '#16a34a');
    ctx.setPixelHex(4, 21, '#22c55e');
  }
});

// 2. fv_town: Aged village masonry with earthy mortar and plaster
generateWallSet('act1', 'fv', 'town', {
  topBase: '#78716c',
  topLit: '#a8a29e',
  topHighlight: '#d6d3d1',
  topGroove: '#57534e',
  frontFace: '#44403c',
  frontHighlight: '#57534e',
  mortar: '#292524',
  shadowLeft: '#292524',
  shadowRight: '#1c1917',
  shadowDeep: '#0c0a09',
  onDrawTop: (ctx, x, y, w, h) => {
    // Warm terracotta/mortar flecks
    ctx.setPixelHex(4, 7, '#92400e');
    ctx.setPixelHex(11, 10, '#92400e');
    ctx.setPixelHex(12, 10, '#b45309');
  },
  onDrawBottomJoint: (ctx, x, y, w, h) => {
    ctx.setPixelHex(5, 22, '#78350f');
  },
  onDrawFrontFace: (ctx, x, y, w, h) => {
    // Plaster weathering patches & terracotta bricks
    ctx.fillStyle = '#57534e';
    ctx.fillRect(4, 11, 2, 2);
    ctx.setPixelHex(4, 11, '#78716c');

    ctx.fillStyle = '#78350f';
    ctx.fillRect(9, 16, 2, 2);
    ctx.setPixelHex(9, 16, '#92400e');

    // Chipped stone corner
    ctx.setPixelHex(6, 13, '#1c1917');
    ctx.setPixelHex(14, 17, '#78716c');
  },
  onDrawSide: (ctx, dir) => {
    ctx.setPixelHex(dir === 'west' ? 5 : 9, 16, '#92400e');
  },
  onDrawPillar: (ctx) => {
    // Weathered timber strap on pillar
    ctx.fillStyle = '#78350f';
    ctx.fillRect(4, 14, 8, 2);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(4, 14, 8, 1);
    ctx.setPixelHex(5, 14, '#d97706');
    ctx.setPixelHex(10, 14, '#d97706');
  }
});

// 3. fv_stone: Dark chiseled dungeon and crypt stone (dungeon stone)
generateWallSet('act1', 'fv', 'stone', {
  topBase: '#52525b',
  topLit: '#71717a',
  topHighlight: '#a1a1aa',
  topGroove: '#3f3f46',
  frontFace: '#27272a',
  frontHighlight: '#3f3f46',
  mortar: '#18181b',
  shadowLeft: '#18181b',
  shadowRight: '#09090b',
  shadowDeep: '#040405',
  onDrawTop: (ctx, x, y, w, h) => {
    // Sharp diagonal fracture in stone
    ctx.fillStyle = '#18181b';
    ctx.drawLine(3, 6, 6, 12);
    ctx.setPixelHex(2, 6, '#71717a');
  },
  onDrawBottomJoint: (ctx, x, y, w, h) => {
    ctx.setPixelHex(7, 21, '#18181b');
  },
  onDrawFrontFace: (ctx, x, y, w, h) => {
    // Chiseled crypt cracks and bone-dust specks
    ctx.fillStyle = '#09090b';
    ctx.drawLine(4, 11, 2, 14);
    ctx.drawLine(12, 16, 14, 19);

    // Chiseled highlight ridges
    ctx.setPixelHex(5, 11, '#52525b');
    ctx.setPixelHex(11, 16, '#52525b');

    // Weathered white bone dust specks
    ctx.setPixelHex(6, 12, '#a1a1aa');
    ctx.setPixelHex(10, 21, '#a1a1aa');
  },
  onDrawSide: (ctx, dir) => {
    ctx.setPixelHex(dir === 'west' ? 5 : 9, 13, '#09090b');
    ctx.setPixelHex(dir === 'west' ? 6 : 10, 13, '#52525b');
  },
  onDrawPillar: (ctx) => {
    // Crypt gothic cross carved in stone
    ctx.fillStyle = '#09090b';
    ctx.fillRect(7, 13, 2, 6);
    ctx.fillRect(5, 15, 6, 2);
    ctx.fillStyle = '#52525b';
    ctx.setPixelHex(7, 13, '#71717a');
    ctx.setPixelHex(8, 13, '#71717a');
    ctx.setPixelHex(5, 15, '#71717a');
    ctx.setPixelHex(10, 15, '#3f3f46');
  }
});

// =========================================================================
// ACT 2: THE SUNKEN CATACOMBS (sc)
// =========================================================================

// 4. sc_catacombs: Submerged teal/petroleum bricks with sea algae and dampness
generateWallSet('act2', 'sc', 'catacombs', {
  topBase: '#0d9488',
  topLit: '#2dd4bf',
  topHighlight: '#5eead4',
  topGroove: '#115e59',
  frontFace: '#134e4a',
  frontHighlight: '#0f766e',
  mortar: '#042f2e',
  shadowLeft: '#042f2e',
  shadowRight: '#021817',
  shadowDeep: '#010c0c',
  onDrawTop: (ctx, x, y, w, h) => {
    // Bioluminescent caustic ripple on top
    ctx.fillStyle = '#5eead4';
    ctx.setPixelHex(5, 6, '#5eead4');
    ctx.setPixelHex(6, 6, '#ccfbf1');
    ctx.setPixelHex(10, 10, '#5eead4');
    ctx.setPixelHex(11, 10, '#ccfbf1');
  },
  onDrawBottomJoint: (ctx, x, y, w, h) => {
    ctx.setPixelHex(4, 21, '#15803d');
    ctx.setPixelHex(11, 22, '#22c55e');
  },
  onDrawFrontFace: (ctx, x, y, w, h) => {
    // Bioluminescent caustic reflections & white calcified barnacles
    ctx.fillStyle = '#14b8a6';
    ctx.setPixelHex(5, 11, '#2dd4bf');
    ctx.setPixelHex(6, 11, '#5eead4');
    ctx.setPixelHex(9, 16, '#2dd4bf');
    ctx.setPixelHex(10, 16, '#5eead4');

    // Encrusted barnacles
    ctx.fillStyle = '#cbd5e1';
    ctx.setPixelHex(2, 13, '#f8fafc');
    ctx.setPixelHex(13, 17, '#f8fafc');

    // Dripping sea algae / slime on bottom
    ctx.fillStyle = '#15803d';
    ctx.setPixelHex(3, 19, '#16a34a');
    ctx.setPixelHex(3, 20, '#22c55e');
    ctx.setPixelHex(7, 21, '#16a34a');
    ctx.setPixelHex(7, 22, '#22c55e');
    ctx.setPixelHex(12, 22, '#15803d');
  },
  onDrawSide: (ctx, dir) => {
    ctx.setPixelHex(dir === 'west' ? 5 : 10, 13, '#2dd4bf');
    ctx.setPixelHex(dir === 'west' ? 4 : 11, 18, '#16a34a');
  },
  onDrawPillar: (ctx) => {
    // Caustic rune of the deep sea
    ctx.fillStyle = '#042f2e';
    ctx.fillRect(6, 14, 4, 4);
    ctx.fillStyle = '#2dd4bf';
    ctx.fillRect(7, 15, 2, 2);
    ctx.setPixelHex(7, 15, '#ffffff');
    // Algae base
    ctx.setPixelHex(3, 21, '#22c55e');
    ctx.setPixelHex(11, 21, '#16a34a');
  }
});

// 5. sc_docks: Heavy harbor/pier timber and nautical pilings with maritime beams
generateWallSet('act2', 'sc', 'docks', {
  topBase: '#854d0e',
  topLit: '#ca8a04',
  topHighlight: '#facc15',
  topGroove: '#713f12',
  frontFace: '#451a03',
  frontHighlight: '#78350f',
  mortar: '#1c1917',
  shadowLeft: '#1c1917',
  shadowRight: '#0f0a07',
  shadowDeep: '#080503',
  onDrawTop: (ctx, x, y, w, h) => {
    // Wood grain lines
    ctx.fillStyle = '#713f12';
    ctx.fillRect(4, 4, 1, 14);
    ctx.fillRect(11, 4, 1, 14);
    ctx.setPixelHex(5, 7, '#d97706');
    ctx.setPixelHex(12, 11, '#d97706');
  },
  onDrawBottomJoint: (ctx, x, y, w, h) => {
    ctx.setPixelHex(6, 22, '#15803d');
  },
  onDrawFrontFace: (ctx, x, y, w, h) => {
    // Wood grain on horizontal beams
    ctx.fillStyle = '#78350f';
    ctx.fillRect(1, 11, 5, 1);
    ctx.fillRect(9, 11, 6, 1);
    ctx.fillRect(4, 16, 6, 1);
    ctx.fillRect(1, 21, 5, 1);

    // Heavy iron square bolts with rust
    ctx.fillStyle = '#334155';
    ctx.fillRect(2, 12, 2, 2);
    ctx.fillRect(12, 12, 2, 2);
    ctx.fillRect(6, 17, 2, 2);

    ctx.fillStyle = '#64748b';
    ctx.setPixelHex(2, 12, '#94a3b8');
    ctx.setPixelHex(12, 12, '#94a3b8');
    ctx.setPixelHex(6, 17, '#94a3b8');

    // Rust streaks under bolts
    ctx.fillStyle = '#9a3412';
    ctx.setPixelHex(3, 14, '#b45309');
    ctx.setPixelHex(13, 14, '#b45309');

    // Waterline green slime on bottom planks
    ctx.fillStyle = '#15803d';
    ctx.setPixelHex(2, 22, '#16a34a');
    ctx.setPixelHex(3, 22, '#22c55e');
    ctx.setPixelHex(9, 22, '#16a34a');
    ctx.setPixelHex(10, 22, '#22c55e');
  },
  onDrawSide: (ctx, dir) => {
    ctx.setPixelHex(dir === 'west' ? 5 : 10, 13, '#64748b');
    ctx.setPixelHex(dir === 'west' ? 5 : 10, 14, '#9a3412');
  },
  onDrawPillar: (ctx) => {
    // Heavy iron mooring band wrapped around timber post
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(3, 14, 10, 3);
    ctx.fillStyle = '#475569';
    ctx.fillRect(3, 14, 10, 1);
    ctx.fillStyle = '#94a3b8';
    ctx.setPixelHex(4, 15, '#cbd5e1');
    ctx.setPixelHex(11, 15, '#cbd5e1');
    // Algae at base
    ctx.setPixelHex(4, 21, '#22c55e');
    ctx.setPixelHex(10, 21, '#16a34a');
  }
});

// =========================================================================
// ACT 3: THE MOLTEN BASTION (mb)
// =========================================================================

// 6. mb_forge: Dark cast iron / anthracite with glowing ember seams and incandescent rivets
generateWallSet('act3', 'mb', 'forge', {
  topBase: '#334155',
  topLit: '#64748b',
  topHighlight: '#f97316',
  topGroove: '#1e293b',
  frontFace: '#1e293b',
  frontHighlight: '#334155',
  mortar: '#0f172a',
  shadowLeft: '#0f172a',
  shadowRight: '#020617',
  shadowDeep: '#000205',
  onDrawTop: (ctx, x, y, w, h) => {
    // Glowing heat vent slit on top
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(5, 8, 6, 1);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(6, 8, 4, 1);
    ctx.setPixelHex(7, 8, '#ffffff');
  },
  onDrawBottomJoint: (ctx, x, y, w, h) => {
    ctx.setPixelHex(6, 22, '#ea580c');
    ctx.setPixelHex(7, 22, '#facc15');
  },
  onDrawFrontFace: (ctx, x, y, w, h) => {
    // Glowing incandescent plate seams
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 14, 16, 1);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(2, 14, 12, 1);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(5, 14, 6, 1);
    ctx.setPixelHex(7, 14, '#ffffff');

    // Vertical glowing seam
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(7, 10, 1, 4);
    ctx.fillRect(3, 15, 1, 4);
    ctx.fillRect(11, 15, 1, 4);

    // Steel rivets on plate corners
    ctx.fillStyle = '#64748b';
    ctx.setPixelHex(2, 11, '#94a3b8');
    ctx.setPixelHex(13, 11, '#94a3b8');
    ctx.setPixelHex(1, 16, '#94a3b8');
    ctx.setPixelHex(6, 16, '#94a3b8');
    ctx.setPixelHex(9, 16, '#94a3b8');
    ctx.setPixelHex(14, 16, '#94a3b8');
    ctx.setPixelHex(2, 21, '#94a3b8');
    ctx.setPixelHex(13, 21, '#94a3b8');

    // Molten heat glow reflection on bottom
    ctx.fillStyle = '#ea580c';
    ctx.setPixelHex(6, 23, '#facc15');
    ctx.setPixelHex(7, 23, '#facc15');
    ctx.setPixelHex(8, 23, '#ea580c');
  },
  onDrawSide: (ctx, dir) => {
    ctx.setPixelHex(dir === 'west' ? 6 : 9, 14, '#f97316');
    ctx.setPixelHex(dir === 'west' ? 5 : 10, 11, '#94a3b8');
  },
  onDrawPillar: (ctx) => {
    // Molten furnace grate in center of pillar
    ctx.fillStyle = '#020617';
    ctx.fillRect(5, 13, 6, 5);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(6, 14, 4, 3);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(6, 14, 4, 2);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(7, 14, 2, 2);
    ctx.fillStyle = '#ffffff';
    ctx.setPixelHex(7, 14, '#ffffff');
    ctx.setPixelHex(8, 14, '#ffffff');

    // Grate iron bars
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(6, 13, 1, 5);
    ctx.fillRect(8, 13, 1, 5);
  }
});

// 7. mb_lava: Black volcanic basalt with oozing magma and glowing fissures
generateWallSet('act3', 'mb', 'lava', {
  topBase: '#451a03',
  topLit: '#ea580c',
  topHighlight: '#facc15',
  topGroove: '#1c1917',
  frontFace: '#18181b',
  frontHighlight: '#27272a',
  mortar: '#09090b',
  shadowLeft: '#18181b',
  shadowRight: '#09090b',
  shadowDeep: '#020203',
  onDrawTop: (ctx, x, y, w, h) => {
    // Magma vein across top
    ctx.fillStyle = '#b91c1c';
    ctx.drawLine(3, 7, 8, 11);
    ctx.fillStyle = '#f97316';
    ctx.drawLine(4, 7, 7, 10);
    ctx.setPixelHex(5, 8, '#facc15');
    ctx.setPixelHex(6, 9, '#ffffff');
  },
  onDrawBottomJoint: (ctx, x, y, w, h) => {
    ctx.setPixelHex(6, 22, '#ea580c');
    ctx.setPixelHex(7, 22, '#facc15');
    ctx.setPixelHex(8, 22, '#ea580c');
  },
  onDrawFrontFace: (ctx, x, y, w, h) => {
    // Jagged basalt rock texture
    ctx.fillStyle = '#27272a';
    ctx.fillRect(2, 11, 4, 2);
    ctx.fillRect(9, 11, 4, 2);
    ctx.fillRect(4, 16, 5, 2);
    ctx.fillRect(11, 16, 4, 2);

    // Intense glowing magma fissure branching down the rock
    ctx.fillStyle = '#991b1b';
    ctx.drawLine(7, 10, 6, 15);
    ctx.drawLine(6, 15, 8, 22);
    ctx.drawLine(6, 15, 3, 19);

    ctx.fillStyle = '#dc2626';
    ctx.drawLine(7, 10, 6, 14);
    ctx.drawLine(6, 15, 7, 21);
    ctx.drawLine(6, 15, 4, 18);

    ctx.fillStyle = '#f97316';
    ctx.drawLine(7, 11, 6, 14);
    ctx.drawLine(6, 16, 7, 20);

    ctx.fillStyle = '#facc15';
    ctx.setPixelHex(7, 12, '#facc15');
    ctx.setPixelHex(6, 14, '#facc15');
    ctx.setPixelHex(6, 16, '#facc15');
    ctx.setPixelHex(7, 18, '#facc15');

    // Incandescent white-hot core
    ctx.fillStyle = '#ffffff';
    ctx.setPixelHex(7, 12, '#ffffff');
    ctx.setPixelHex(6, 15, '#ffffff');
    ctx.setPixelHex(7, 19, '#ffffff');

    // Magma pool at the bottom
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(5, 23, 6, 1);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(6, 23, 4, 1);
    ctx.setPixelHex(7, 23, '#ffffff');
    ctx.setPixelHex(8, 23, '#ffffff');
  },
  onDrawSide: (ctx, dir) => {
    ctx.setPixelHex(dir === 'west' ? 5 : 9, 14, '#ea580c');
    ctx.setPixelHex(dir === 'west' ? 6 : 10, 14, '#facc15');
    ctx.setPixelHex(dir === 'west' ? 5 : 9, 15, '#ffffff');
  },
  onDrawPillar: (ctx) => {
    // Volcanic basalt obelisk with vertical magma fissure
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(7, 11, 2, 10);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(7, 12, 2, 8);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(7, 13, 2, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(7, 14, 2, 3);

    // Glowing magma base
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(4, 22, 8, 1);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(5, 22, 6, 1);
    ctx.setPixelHex(7, 22, '#ffffff');
    ctx.setPixelHex(8, 22, '#ffffff');
  }
});

console.log('All 35 procedural 2.5D wall textures successfully generated across 3 Acts!');
