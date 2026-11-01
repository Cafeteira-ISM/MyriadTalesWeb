const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

class SimpleCanvas {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.data = Buffer.alloc(width * height * 4); // RGBA initialized to 0
    this.fillStyle = '#000000';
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
      if (hex.length === 3) hex = hex.split('').map(x => x + x).join('');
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
    const alpha = a / 255;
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

  beginPath() {
    this._ellipse = null;
  }

  ellipse(cx, cy, rx, ry) {
    this._ellipse = { cx, cy, rx, ry };
  }

  fill() {
    if (this._ellipse) {
      const { cx, cy, rx, ry } = this._ellipse;
      const [r, g, b, a] = this.parseColor(this.fillStyle);
      const startX = Math.max(0, Math.floor(cx - rx));
      const endX = Math.min(this.width, Math.ceil(cx + rx));
      const startY = Math.max(0, Math.floor(cy - ry));
      const endY = Math.min(this.height, Math.ceil(cy + ry));
      for (let py = startY; py <= endY; py++) {
        for (let px = startX; px <= endX; px++) {
          const dx = (px - cx) / rx;
          const dy = (py - cy) / ry;
          if (dx * dx + dy * dy <= 1.0) {
            this.setPixel(px, py, r, g, b, a);
          }
        }
      }
    }
  }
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

function createPng(width, height, rgbaBuffer) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.writeUInt8(8, 8);
  ihdr.writeUInt8(6, 9);
  ihdr.writeUInt8(0, 10);
  ihdr.writeUInt8(0, 11);
  ihdr.writeUInt8(0, 12);
  const ihdrChunk = makeChunk('IHDR', ihdr);

  const scanlines = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    const rowOffset = y * (1 + width * 4);
    scanlines[rowOffset] = 0;
    rgbaBuffer.copy(scanlines, rowOffset + 1, y * width * 4, (y + 1) * width * 4);
  }

  const compressed = zlib.deflateSync(scanlines);
  const idatChunk = makeChunk('IDAT', compressed);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));
  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

const outputDir = path.resolve(__dirname, '../public/textures/maps/props');

function renderAndSave(key, w, h, drawFn) {
  const c = new SimpleCanvas(w, h);
  drawFn(c.getContext('2d'));
  const png = createPng(w, h, c.data);
  const target = path.join(outputDir, `${key}.png`);
  fs.writeFileSync(target, png);
  console.log(`Saved: ${key} (${w}x${h})`);
}

// ---------------- ACT 1 PROPS ----------------
// 1. prop_torch_post (16x24)
renderAndSave('prop_torch_post', 16, 24, ctx => {
  // Post shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(5, 22, 6, 2);
  // Wooden vertical post
  ctx.fillStyle = '#4a2f13';
  ctx.fillRect(7, 8, 3, 15);
  ctx.fillStyle = '#6b461f';
  ctx.fillRect(7, 8, 1, 15);
  // Metal sconce bracket
  ctx.fillStyle = '#2b2d42';
  ctx.fillRect(6, 7, 5, 2);
  ctx.fillRect(5, 6, 7, 1);
  // Torch wrap / head
  ctx.fillStyle = '#3a2e2b';
  ctx.fillRect(6, 4, 4, 3);
  // Fire aura / outer glow
  ctx.fillStyle = 'rgba(234, 88, 12, 0.4)';
  ctx.fillRect(4, 0, 8, 5);
  // Fire flame
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(6, 1, 4, 4);
  ctx.fillRect(7, 0, 2, 2);
  // Inner hot flame
  ctx.fillStyle = '#facc15';
  ctx.fillRect(7, 2, 2, 3);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(7, 3, 1, 1);
});

// 2. prop_crate_wood (16x16)
renderAndSave('prop_crate_wood', 16, 16, ctx => {
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(1, 14, 14, 2);
  // Crate wood base
  ctx.fillStyle = '#6b461f';
  ctx.fillRect(2, 2, 12, 12);
  // Inner planks
  ctx.fillStyle = '#855829';
  ctx.fillRect(3, 3, 10, 10);
  ctx.fillStyle = '#543616';
  ctx.fillRect(3, 7, 10, 1);
  // Iron borders
  ctx.fillStyle = '#374151';
  ctx.fillRect(2, 2, 12, 2);
  ctx.fillRect(2, 12, 12, 2);
  ctx.fillRect(2, 2, 2, 12);
  ctx.fillRect(12, 2, 2, 12);
  // Diagonal cross brace
  ctx.fillStyle = '#4b5563';
  for (let i = 0; i < 8; i++) {
    ctx.fillRect(4 + i, 4 + i, 1, 1);
  }
  // Iron corner studs
  ctx.fillStyle = '#9ca3af';
  ctx.fillRect(2, 2, 1, 1);
  ctx.fillRect(13, 2, 1, 1);
  ctx.fillRect(2, 13, 1, 1);
  ctx.fillRect(13, 13, 1, 1);
});

// 3. prop_hay_bale (16x16)
renderAndSave('prop_hay_bale', 16, 16, ctx => {
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(1, 13, 14, 3);
  // Hay roll body
  ctx.fillStyle = '#ca8a04';
  ctx.fillRect(2, 3, 12, 11);
  // Straw textures
  ctx.fillStyle = '#eab308';
  ctx.fillRect(2, 3, 12, 4);
  ctx.fillRect(3, 8, 10, 3);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(4, 4, 3, 1);
  ctx.fillRect(9, 5, 4, 1);
  ctx.fillRect(3, 9, 3, 1);
  // Binding twine ropes
  ctx.fillStyle = '#78350f';
  ctx.fillRect(5, 3, 1, 11);
  ctx.fillRect(10, 3, 1, 11);
  // Stray straw bits
  ctx.fillStyle = '#facc15';
  ctx.fillRect(1, 6, 1, 2);
  ctx.fillRect(14, 8, 1, 2);
});

// 4. prop_shrine_stone (16x24)
renderAndSave('prop_shrine_stone', 16, 24, ctx => {
  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(2, 21, 12, 3);
  // Base pedestal
  ctx.fillStyle = '#374151';
  ctx.fillRect(3, 18, 10, 4);
  ctx.fillStyle = '#4b5563';
  ctx.fillRect(4, 18, 8, 1);
  // Vertical obelisk pillar
  ctx.fillStyle = '#475569';
  ctx.fillRect(5, 5, 6, 13);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(5, 5, 2, 13);
  // Pointed obelisk top
  ctx.fillStyle = '#475569';
  ctx.fillRect(6, 3, 4, 2);
  ctx.fillRect(7, 2, 2, 1);
  // Glowing mystic rune
  ctx.fillStyle = '#06b6d4';
  ctx.fillRect(7, 8, 2, 5);
  ctx.fillRect(6, 10, 4, 1);
  ctx.fillStyle = '#67e8f9';
  ctx.fillRect(7, 9, 2, 2);
  // Rune glow aura
  ctx.fillStyle = 'rgba(6, 182, 212, 0.25)';
  ctx.fillRect(4, 7, 8, 7);
});

// ---------------- ACT 2 PROPS ----------------
// 5. prop_dock_bollard (16x16)
renderAndSave('prop_dock_bollard', 16, 16, ctx => {
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(3, 13, 10, 3);
  // Wooden post base
  ctx.fillStyle = '#3f2c1d';
  ctx.fillRect(5, 4, 6, 10);
  ctx.fillStyle = '#5c4033';
  ctx.fillRect(5, 4, 2, 10);
  // Rounded top cap
  ctx.fillStyle = '#6e4f3c';
  ctx.fillRect(4, 3, 8, 2);
  ctx.fillRect(5, 2, 6, 1);
  // Coiled hemp mooring rope
  ctx.fillStyle = '#92785c';
  ctx.fillRect(4, 7, 8, 2);
  ctx.fillRect(4, 10, 8, 2);
  ctx.fillStyle = '#bfa588';
  ctx.fillRect(4, 7, 8, 1);
  ctx.fillRect(4, 10, 8, 1);
  // Rope hanging down to pier
  ctx.fillStyle = '#92785c';
  ctx.fillRect(11, 8, 2, 6);
  ctx.fillRect(12, 13, 3, 1);
});

// 6. prop_urn_sunken (16x16)
renderAndSave('prop_urn_sunken', 16, 16, ctx => {
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(3, 13, 10, 3);
  // Ceramic urn belly
  ctx.fillStyle = '#2f4f4f'; // dark marine teal
  ctx.fillRect(4, 5, 8, 8);
  ctx.fillRect(5, 4, 6, 10);
  // Neck and rim
  ctx.fillStyle = '#3a6060';
  ctx.fillRect(6, 2, 4, 2);
  ctx.fillRect(5, 1, 6, 1);
  // Urn mouth (hollow inside)
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(6, 1, 4, 1);
  // Sea barnacles / shells
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(4, 7, 2, 2);
  ctx.fillRect(9, 10, 2, 2);
  // Marine algae slime
  ctx.fillStyle = '#10b981';
  ctx.fillRect(7, 5, 2, 3);
  ctx.fillRect(5, 11, 3, 2);
});

// 7. prop_toxic_mushroom (16x16)
renderAndSave('prop_toxic_mushroom', 16, 16, ctx => {
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(2, 13, 12, 3);
  // Big mushroom stem
  ctx.fillStyle = '#334155';
  ctx.fillRect(6, 8, 3, 6);
  // Big mushroom cap
  ctx.fillStyle = '#065f46';
  ctx.fillRect(3, 4, 9, 4);
  ctx.fillRect(4, 2, 7, 2);
  // Bioluminescent toxic spots
  ctx.fillStyle = '#34d399';
  ctx.fillRect(5, 3, 2, 2);
  ctx.fillRect(9, 4, 2, 2);
  ctx.fillStyle = '#a7f3d0';
  ctx.fillRect(5, 3, 1, 1);
  // Small side mushroom
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(11, 11, 2, 3);
  ctx.fillStyle = '#059669';
  ctx.fillRect(10, 9, 4, 2);
  ctx.fillStyle = '#6ee7b7';
  ctx.fillRect(11, 9, 1, 1);
  // Spore cloud aura
  ctx.fillStyle = 'rgba(52, 211, 153, 0.25)';
  ctx.fillRect(2, 1, 11, 7);
});

// 8. prop_ribcage_bones (16x16)
renderAndSave('prop_ribcage_bones', 16, 16, ctx => {
  // Dark mud puddle base
  ctx.fillStyle = '#1c2826';
  ctx.fillRect(2, 8, 12, 6);
  // Spine column
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(3, 7, 10, 2);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(3, 7, 10, 1);
  // Curved rib arches
  const ribs = [4, 7, 10];
  for (const rx of ribs) {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(rx, 3, 1, 5);
    ctx.fillRect(rx - 1, 3, 1, 2);
    ctx.fillRect(rx, 9, 1, 4);
    ctx.fillRect(rx - 1, 11, 1, 2);
    // Pale highlights
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(rx - 1, 3, 1, 1);
  }
});

// ---------------- ACT 3 PROPS ----------------
// 9. prop_anvil_iron (16x16)
renderAndSave('prop_anvil_iron', 16, 16, ctx => {
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(1, 14, 14, 2);
  // Stone pedestal base
  ctx.fillStyle = '#27272a';
  ctx.fillRect(3, 11, 10, 4);
  ctx.fillStyle = '#3f3f46';
  ctx.fillRect(4, 11, 8, 1);
  // Anvil waist
  ctx.fillStyle = '#475569';
  ctx.fillRect(6, 8, 4, 3);
  // Anvil working top face and horn
  ctx.fillStyle = '#64748b';
  ctx.fillRect(3, 4, 10, 4);
  // Conical horn pointing left
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(1, 5, 2, 2);
  ctx.fillRect(3, 4, 10, 1); // polished steel surface
  // Molten metal drop on top
  ctx.fillStyle = '#f97316';
  ctx.fillRect(7, 3, 2, 2);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(7, 3, 1, 1);
});

// 10. prop_lava_geyser (16x16)
renderAndSave('prop_lava_geyser', 16, 16, ctx => {
  // Volcanic rock cone
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(2, 9, 12, 6);
  ctx.fillRect(4, 6, 8, 4);
  ctx.fillStyle = '#292524';
  ctx.fillRect(5, 6, 6, 2);
  // Geyser crater
  ctx.fillStyle = '#7c2d12';
  ctx.fillRect(6, 5, 4, 2);
  // Bubbling lava pool
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(6, 5, 4, 1);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(7, 5, 2, 1);
  // Lava spurt & steam smoke
  ctx.fillStyle = '#ffedd5';
  ctx.fillRect(7, 2, 2, 2);
  ctx.fillStyle = 'rgba(120, 113, 108, 0.5)';
  ctx.fillRect(6, 0, 4, 2);
  ctx.fillRect(5, 1, 6, 2);
});

// 11. prop_crystal_sulfur (16x16)
renderAndSave('prop_crystal_sulfur', 16, 16, ctx => {
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(2, 13, 12, 3);
  // Dark basalt rock cluster base
  ctx.fillStyle = '#292524';
  ctx.fillRect(3, 10, 10, 4);
  // Central large sulfur crystal spire
  ctx.fillStyle = '#a16207';
  ctx.fillRect(7, 3, 3, 9);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(7, 3, 2, 9);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(8, 2, 1, 2); // sharp point
  ctx.fillRect(7, 4, 1, 7); // facet shine
  // Left smaller crystal spire
  ctx.fillStyle = '#ca8a04';
  ctx.fillRect(4, 6, 2, 6);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(4, 5, 1, 2);
  // Right crystal spire
  ctx.fillStyle = '#ca8a04';
  ctx.fillRect(11, 7, 2, 5);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(11, 6, 1, 2);
});

// 12. prop_chain_spire (16x24)
renderAndSave('prop_chain_spire', 16, 24, ctx => {
  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(3, 21, 10, 3);
  // Heavy cast iron base
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(4, 18, 8, 4);
  ctx.fillStyle = '#334155';
  ctx.fillRect(5, 18, 6, 1);
  // Vertical iron pylon
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(6, 4, 4, 15);
  ctx.fillStyle = '#334155';
  ctx.fillRect(6, 4, 1, 15);
  // Spire top hook
  ctx.fillStyle = '#475569';
  ctx.fillRect(5, 2, 6, 2);
  ctx.fillRect(7, 1, 2, 1);
  // Hanging iron chain links (left)
  ctx.fillStyle = '#64748b';
  ctx.fillRect(4, 5, 1, 2);
  ctx.fillRect(3, 8, 1, 2);
  ctx.fillRect(4, 11, 1, 2);
  ctx.fillRect(3, 14, 1, 2);
  // Hanging chain links (right)
  ctx.fillRect(11, 5, 1, 2);
  ctx.fillRect(12, 8, 1, 2);
  ctx.fillRect(11, 11, 1, 2);
});

console.log('All 12 new props exported successfully.');
