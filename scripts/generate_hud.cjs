const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');

// Canvas dimensions (16-bit pixel art scale)
const W = 384;
const H = 64;

const png = new PNG({ width: W, height: H });

// Helper to set pixel with bounds check
function setPixel(x, y, r, g, b, a = 255) {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const idx = (W * y + x) << 2;
  // Alpha blending if alpha < 255
  if (a < 255 && png.data[idx + 3] > 0) {
    const srcA = a / 255;
    const dstA = png.data[idx + 3] / 255;
    const outA = srcA + dstA * (1 - srcA);
    png.data[idx] = Math.round((r * srcA + png.data[idx] * dstA * (1 - srcA)) / outA);
    png.data[idx + 1] = Math.round((g * srcA + png.data[idx + 1] * dstA * (1 - srcA)) / outA);
    png.data[idx + 2] = Math.round((b * srcA + png.data[idx + 2] * dstA * (1 - srcA)) / outA);
    png.data[idx + 3] = Math.round(outA * 255);
  } else {
    png.data[idx] = r;
    png.data[idx + 1] = g;
    png.data[idx + 2] = b;
    png.data[idx + 3] = a;
  }
}

function fillRect(x, y, w, h, r, g, b, a = 255) {
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      setPixel(x + dx, y + dy, r, g, b, a);
    }
  }
}

// Color definitions (Hue-shifted palette)
const C = {
  trans: [0, 0, 0, 0],
  // Outline & deep shadow
  outlineDark: [22, 19, 25],
  stoneDarkest: [33, 30, 41],
  stoneDark: [49, 44, 59],
  stoneMid: [72, 68, 86],
  stoneLight: [102, 98, 122],
  stoneHighlight: [142, 138, 166],
  
  // Bronze / Gold trim
  goldDarkest: [54, 34, 16],
  goldDark: [94, 60, 24],
  goldMid: [168, 114, 42],
  goldLight: [224, 168, 64],
  goldHighlight: [255, 222, 128],

  // Iron / Metal bar
  ironDarkest: [20, 22, 28],
  ironDark: [35, 39, 49],
  ironMid: [55, 62, 77],
  ironLight: [82, 92, 112],
  ironHighlight: [118, 131, 156],
  slotInnerBg: [14, 15, 20],

  // Health Orb (Ruby red with warm highlights and cold purple shadows)
  hpDeepShadow: [40, 10, 20],
  hpDark: [85, 14, 25],
  hpMid: [160, 22, 35],
  hpBright: [225, 40, 48],
  hpGlow: [255, 95, 90],
  hpHighlight: [255, 195, 195],
  hpWhite: [255, 255, 255],

  // Mana Orb (Sapphire blue with warm cyan highlight and deep indigo shadow)
  mpDeepShadow: [12, 16, 45],
  mpDark: [18, 35, 88],
  mpMid: [28, 70, 160],
  mpBright: [45, 125, 225],
  mpGlow: [80, 185, 255],
  mpHighlight: [195, 235, 255],
  mpWhite: [255, 255, 255],

  // XP Bar (Amber / Gold emissive)
  xpDark: [70, 40, 10],
  xpMid: [180, 110, 20],
  xpLight: [245, 180, 45],
  xpWhite: [255, 235, 140],

  // Potion Flask Colors
  potionRedDark: [110, 18, 25],
  potionRedMid: [210, 35, 45],
  potionRedLight: [255, 120, 110],
  potionBlueDark: [20, 40, 110],
  potionBlueMid: [35, 95, 215],
  potionBlueLight: [120, 185, 255],
  glassHighlight: [210, 230, 245, 160],
  glassShadow: [25, 30, 40, 200]
};

// 1. Draw central bar backdrop and frames
// Central panel extends from x = 60 to x = 324 (width = 264)
const barX = 58;
const barW = 268;
const barY = 16;
const barH = 46;

// Drop shadow under bar
for (let y = barY + 4; y < barY + barH + 2; y++) {
  for (let x = barX - 2; x < barX + barW + 2; x++) {
    setPixel(x, y, 10, 10, 14, 110);
  }
}

// Background plate of action bar
fillRect(barX, barY + 4, barW, barH - 4, ...C.ironDarkest);
fillRect(barX + 2, barY + 6, barW - 4, barH - 8, ...C.ironDark);

// Top and bottom heavy metallic rails
// Top rail
fillRect(barX + 4, barY + 4, barW - 8, 3, ...C.ironMid);
fillRect(barX + 4, barY + 4, barW - 8, 1, ...C.ironHighlight);
fillRect(barX + 4, barY + 6, barW - 8, 1, ...C.ironDark);

// Bottom rail
fillRect(barX + 4, barY + barH - 4, barW - 8, 3, ...C.ironMid);
fillRect(barX + 4, barY + barH - 4, barW - 8, 1, ...C.ironHighlight);
fillRect(barX + 4, barY + barH - 2, barW - 8, 1, ...C.ironDarkest);

// Ornamental rivets on rails
for (let rx = barX + 14; rx < barX + barW - 10; rx += 28) {
  setPixel(rx, barY + 4, ...C.goldHighlight);
  setPixel(rx + 1, barY + 4, ...C.goldMid);
  setPixel(rx, barY + 5, ...C.goldDark);
  setPixel(rx + 1, barY + 5, ...C.goldDarkest);

  setPixel(rx, barY + barH - 4, ...C.goldHighlight);
  setPixel(rx + 1, barY + barH - 4, ...C.goldMid);
  setPixel(rx, barY + barH - 3, ...C.goldDark);
  setPixel(rx + 1, barY + barH - 3, ...C.goldDarkest);
}

// Center crest ornament / gothic arch on top center of the bar
const centerX = Math.floor(W / 2);
for (let dy = -6; dy <= 4; dy++) {
  const span = Math.max(0, 14 - Math.abs(dy) * 2);
  for (let dx = -span; dx <= span; dx++) {
    const dDist = Math.abs(dx) + Math.abs(dy);
    if (dDist > 13) {
      setPixel(centerX + dx, barY + dy, ...C.outlineDark);
    } else if (dy <= -3 || dDist > 10) {
      setPixel(centerX + dx, barY + dy, ...C.goldLight);
    } else if (dDist > 7) {
      setPixel(centerX + dx, barY + dy, ...C.goldMid);
    } else {
      setPixel(centerX + dx, barY + dy, ...C.goldDark);
    }
  }
}
// Small ruby gem in center crest
fillRect(centerX - 2, barY - 2, 5, 5, ...C.hpMid);
fillRect(centerX - 1, barY - 1, 3, 3, ...C.hpBright);
setPixel(centerX - 1, barY - 1, ...C.hpHighlight);

// 2. Draw Skill Slots
// Layout:
// Left potions: Q (Healing) at x=68, E (Mana) at x=92 (size 20x20)
// Divider ornament at x=116
// Skill slots: 1, 2, 3, 4, LMB, RMB (size 22x22 each)
// Slots start at x = 126, spaced by 25 px
// XP bar at bottom of slots: y = 52, height 4, width = 160

function drawSlot(sx, sy, size, label, keyChar, isPotion = false) {
  // Beveled outer frame
  fillRect(sx - 2, sy - 2, size + 4, size + 4, ...C.outlineDark);
  
  // Outer bevel (Top-left light, Bottom-right dark)
  for (let i = 0; i < size + 2; i++) {
    setPixel(sx - 1 + i, sy - 1, ...C.goldLight);
    setPixel(sx - 1, sy - 1 + i, ...C.goldLight);
    setPixel(sx + size, sy - 1 + i, ...C.goldDarkest);
    setPixel(sx - 1 + i, sy + size, ...C.goldDarkest);
  }
  
  // Inner metallic frame
  fillRect(sx, sy, size, size, ...C.ironMid);
  for (let i = 0; i < size; i++) {
    setPixel(sx + i, sy, ...C.ironHighlight);
    setPixel(sx, sy + i, ...C.ironHighlight);
    setPixel(sx + size - 1, sy + i, ...C.ironDarkest);
    setPixel(sx + i, sy + size - 1, ...C.ironDarkest);
  }
  
  // Inner dark inset
  fillRect(sx + 1, sy + 1, size - 2, size - 2, ...C.slotInnerBg);

  // Corner rivets
  setPixel(sx - 1, sy - 1, ...C.goldHighlight);
  setPixel(sx + size, sy - 1, ...C.goldMid);
  setPixel(sx - 1, sy + size, ...C.goldDark);
  setPixel(sx + size, sy + size, ...C.goldDarkest);
}

// Mini 3x5 font for hotkeys
const FONT_3x5 = {
  'Q': [
    1,1,1,
    1,0,1,
    1,0,1,
    1,1,1,
    0,0,1
  ],
  'E': [
    1,1,1,
    1,0,0,
    1,1,0,
    1,0,0,
    1,1,1
  ],
  '1': [
    0,1,0,
    1,1,0,
    0,1,0,
    0,1,0,
    1,1,1
  ],
  '2': [
    1,1,1,
    0,0,1,
    1,1,1,
    1,0,0,
    1,1,1
  ],
  '3': [
    1,1,1,
    0,0,1,
    1,1,1,
    0,0,1,
    1,1,1
  ],
  '4': [
    1,0,1,
    1,0,1,
    1,1,1,
    0,0,1,
    0,0,1
  ],
  'L': [
    1,0,0,
    1,0,0,
    1,0,0,
    1,0,0,
    1,1,1
  ],
  'R': [
    1,1,0,
    1,0,1,
    1,1,0,
    1,0,1,
    1,0,1
  ]
};

function drawHotkey(text, kx, ky) {
  const glyph = FONT_3x5[text];
  if (!glyph) return;
  // Background badge
  fillRect(kx - 1, ky - 1, 5, 7, ...C.outlineDark);
  fillRect(kx, ky, 3, 5, ...C.ironDarkest);
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 3; c++) {
      if (glyph[r * 3 + c]) {
        setPixel(kx + c, ky + r, ...C.goldHighlight);
      }
    }
  }
}

// Draw Potion Slots
const potY = 22;
// Q Potion (Health Flask)
drawSlot(70, potY, 18, 'Q', 'Q', true);
drawHotkey('Q', 71, potY + 12);
// Draw health potion flask inside
fillRect(77, potY + 4, 4, 3, ...C.goldMid); // cork/neck
fillRect(75, potY + 7, 8, 7, ...C.potionRedDark);
fillRect(76, potY + 8, 6, 5, ...C.potionRedMid);
fillRect(77, potY + 9, 3, 3, ...C.potionRedLight);
setPixel(76, potY + 8, ...C.hpWhite); // glass shine

// E Potion (Mana Flask)
drawSlot(93, potY, 18, 'E', 'E', true);
drawHotkey('E', 94, potY + 12);
// Draw mana potion flask inside
fillRect(100, potY + 4, 4, 3, ...C.goldMid); // cork/neck
fillRect(98, potY + 7, 8, 7, ...C.potionBlueDark);
fillRect(99, potY + 8, 6, 5, ...C.potionBlueMid);
fillRect(100, potY + 9, 3, 3, ...C.potionBlueLight);
setPixel(99, potY + 8, ...C.mpWhite); // glass shine

// Metallic filigree divider between potions and skills
const divX = 118;
for (let y = barY + 8; y < barY + barH - 8; y++) {
  setPixel(divX, y, ...C.goldMid);
  setPixel(divX + 1, y, ...C.goldDarkest);
}
setPixel(divX - 1, barY + 20, ...C.goldHighlight);
setPixel(divX, barY + 20, ...C.goldHighlight);
setPixel(divX + 1, barY + 20, ...C.goldMid);

// Draw Main Action Skill Slots
// 6 slots: 1, 2, 3, 4, LMB (Attack), RMB (Special/Defense)
const skillStartX = 126;
const slotSize = 22;
const slotSpacing = 25;
const skillY = 20;

const skillIcons = ['1', '2', '3', '4', 'L', 'R'];

for (let s = 0; s < 6; s++) {
  const sx = skillStartX + s * slotSpacing;
  drawSlot(sx, skillY, slotSize, skillIcons[s], skillIcons[s]);
  drawHotkey(skillIcons[s], sx + 2, skillY + slotSize - 7);
  
  // Draw an evocative pixel icon inside each skill slot
  if (s === 0) {
    // Skill 1: Flaming Sword / Slash
    for (let d = 0; d < 8; d++) {
      setPixel(sx + 6 + d, sx - sx + skillY + 14 - d, ...C.ironHighlight);
      setPixel(sx + 6 + d + 1, skillY + 14 - d, ...C.hpBright);
      setPixel(sx + 6 + d, skillY + 14 - d - 1, ...C.goldLight);
    }
  } else if (s === 1) {
    // Skill 2: Frost / Ice Nova
    const cx = sx + 11, cy = skillY + 11;
    fillRect(cx - 3, cy, 7, 1, ...C.mpBright);
    fillRect(cx, cy - 3, 1, 7, ...C.mpBright);
    setPixel(cx, cy, ...C.mpWhite);
    setPixel(cx - 2, cy - 2, ...C.mpGlow);
    setPixel(cx + 2, cy - 2, ...C.mpGlow);
    setPixel(cx - 2, cy + 2, ...C.mpGlow);
    setPixel(cx + 2, cy + 2, ...C.mpGlow);
  } else if (s === 2) {
    // Skill 3: Whirlwind / Arcane Storm
    for (let a = -4; a <= 4; a++) {
      setPixel(sx + 11 + a, skillY + 11 - Math.round(Math.sin(a * 0.8) * 3), ...C.goldLight);
      setPixel(sx + 11 + a, skillY + 11 + Math.round(Math.sin(a * 0.8) * 3), ...C.stoneHighlight);
    }
  } else if (s === 3) {
    // Skill 4: Meteor / Earth Rupture
    fillRect(sx + 7, skillY + 6, 8, 8, ...C.stoneDarkest);
    fillRect(sx + 8, skillY + 7, 6, 6, ...C.hpDark);
    fillRect(sx + 9, skillY + 8, 4, 4, ...C.goldMid);
    setPixel(sx + 10, skillY + 9, ...C.goldHighlight);
  } else if (s === 4) {
    // LMB: Steel Blade (Primary attack)
    for (let d = 0; d < 10; d++) {
      setPixel(sx + 5 + d, skillY + 15 - d, ...C.ironHighlight);
      setPixel(sx + 4 + d, skillY + 15 - d, ...C.ironMid);
    }
    setPixel(sx + 5, skillY + 15, ...C.goldLight);
  } else if (s === 5) {
    // RMB: Golden Shield / Aegis
    fillRect(sx + 7, skillY + 6, 8, 7, ...C.goldMid);
    fillRect(sx + 8, skillY + 13, 6, 3, ...C.goldDark);
    setPixel(sx + 10, skillY + 16, ...C.goldDarkest);
    fillRect(sx + 8, skillY + 7, 6, 4, ...C.goldLight);
    setPixel(sx + 10, skillY + 8, ...C.goldHighlight);
  }
}

// 3. Draw Experience / Progress Bar
// Located directly underneath the skill slots
const xpX = 72;
const xpY = 48;
const xpW = 202;
const xpH = 5;

// Outer recessed groove
fillRect(xpX - 1, xpY - 1, xpW + 2, xpH + 2, ...C.outlineDark);
fillRect(xpX, xpY, xpW, xpH, ...C.ironDarkest);

// XP Fill (70% full)
const fillW = Math.round(xpW * 0.72);
for (let y = 0; y < xpH; y++) {
  for (let x = 0; x < fillW; x++) {
    if (y === 0) setPixel(xpX + x, xpY + y, ...C.xpWhite);
    else if (y === 1) setPixel(xpX + x, xpY + y, ...C.xpLight);
    else if (y === 2 || y === 3) setPixel(xpX + x, xpY + y, ...C.xpMid);
    else setPixel(xpX + x, xpY + y, ...C.xpDark);
  }
}

// XP bar tick marks
for (let t = 20; t < xpW; t += 20) {
  setPixel(xpX + t, xpY, ...C.outlineDark);
  setPixel(xpX + t, xpY + 1, ...C.outlineDark);
  setPixel(xpX + t, xpY + 2, ...C.outlineDark);
  setPixel(xpX + t, xpY + 3, ...C.outlineDark);
  setPixel(xpX + t, xpY + 4, ...C.outlineDark);
}

// 4. Draw Orbs and Gargoyle / Angel Sculptures
// Orb parameters: Center and Radius (Radius = 24, Diameter = 48)
const orbRadius = 24;
const leftOrbCX = 34;
const leftOrbCY = 32;

const rightOrbCX = W - 35;
const rightOrbCY = 32;

function drawOrbBase(cx, cy, type) {
  // Circular mask and lighting
  const r2 = orbRadius * orbRadius;
  const innerR2 = (orbRadius - 2) * (orbRadius - 2);
  const ringR2 = (orbRadius + 3) * (orbRadius + 3);

  // Outer stone/metal ornamental socket ring
  for (let dy = -orbRadius - 4; dy <= orbRadius + 4; dy++) {
    for (let dx = -orbRadius - 4; dx <= orbRadius + 4; dx++) {
      const d = dx * dx + dy * dy;
      const px = cx + dx;
      const py = cy + dy;
      
      // Socket ring
      if (d <= ringR2 && d >= r2 - 1) {
        // Shading based on angle
        if (dy > dx && dy > -dx) {
          // Bottom of ring (shadow)
          setPixel(px, py, ...C.stoneDarkest);
        } else if (dy < dx && dy < -dx) {
          // Top of ring (highlight)
          setPixel(px, py, ...C.goldLight);
        } else if (dx < 0) {
          setPixel(px, py, ...C.goldMid);
        } else {
          setPixel(px, py, ...C.goldDark);
        }
        if (d >= ringR2 - 4) {
          setPixel(px, py, ...C.outlineDark);
        }
      }

      // Inside orb
      if (d < r2) {
        // Distance from specular highlight point (cx - 7, cy - 7)
        const lightDX = dx + 7;
        const lightDY = dy + 7;
        const distLight = Math.sqrt(lightDX * lightDX + lightDY * lightDY);

        // Distance from center for radial falloff
        const distCenter = Math.sqrt(dx * dx + dy * dy);
        const normDist = distCenter / orbRadius;

        if (type === 'health') {
          if (distLight < 3.5) {
            setPixel(px, py, ...C.hpWhite);
          } else if (distLight < 7) {
            setPixel(px, py, ...C.hpHighlight);
          } else if (distLight < 12) {
            setPixel(px, py, ...C.hpGlow);
          } else if (normDist > 0.82) {
            // Dark rim shadow
            setPixel(px, py, ...C.hpDeepShadow);
          } else if (normDist > 0.6) {
            setPixel(px, py, ...C.hpDark);
          } else if (normDist > 0.35) {
            setPixel(px, py, ...C.hpMid);
          } else {
            setPixel(px, py, ...C.hpBright);
          }
          // Secondary specular bounce at bottom right
          const bounceDX = dx - 10;
          const bounceDY = dy - 10;
          if (bounceDX * bounceDX + bounceDY * bounceDY < 18 && normDist < 0.88) {
            setPixel(px, py, ...C.hpGlow);
          }
        } else {
          // Mana orb (Sapphire)
          if (distLight < 3.5) {
            setPixel(px, py, ...C.mpWhite);
          } else if (distLight < 7) {
            setPixel(px, py, ...C.mpHighlight);
          } else if (distLight < 12) {
            setPixel(px, py, ...C.mpGlow);
          } else if (normDist > 0.82) {
            setPixel(px, py, ...C.mpDeepShadow);
          } else if (normDist > 0.6) {
            setPixel(px, py, ...C.mpDark);
          } else if (normDist > 0.35) {
            setPixel(px, py, ...C.mpMid);
          } else {
            setPixel(px, py, ...C.mpBright);
          }
          // Secondary bounce
          const bounceDX = dx - 10;
          const bounceDY = dy - 10;
          if (bounceDX * bounceDX + bounceDY * bounceDY < 18 && normDist < 0.88) {
            setPixel(px, py, ...C.mpGlow);
          }
        }
      }
    }
  }
}

// Draw Orbs
drawOrbBase(leftOrbCX, leftOrbCY, 'health');
drawOrbBase(rightOrbCX, rightOrbCY, 'mana');

// 5. Draw Gargoyle / Demon Sculpture holding Left Orb (Health)
// Positioned at x: 2 to 22, y: 12 to 58
function drawGargoyle(gx, gy) {
  // Gargoyle Silhouette & Volumes in Dark Stone
  // Horns / Crest
  setPixel(gx + 6, gy + 1, ...C.stoneHighlight);
  setPixel(gx + 5, gy + 2, ...C.stoneMid);
  setPixel(gx + 4, gy + 3, ...C.stoneDark);
  setPixel(gx + 12, gy + 2, ...C.stoneHighlight);
  setPixel(gx + 11, gy + 3, ...C.stoneMid);
  
  // Head / Brow
  fillRect(gx + 6, gy + 4, 6, 3, ...C.stoneMid);
  setPixel(gx + 7, gy + 4, ...C.stoneHighlight);
  // Glowing red sinister eye
  setPixel(gx + 8, gy + 5, ...C.hpBright);
  setPixel(gx + 9, gy + 5, ...C.hpHighlight);

  // Snout / Fangs
  fillRect(gx + 9, gy + 7, 4, 3, ...C.stoneLight);
  setPixel(gx + 11, gy + 10, ...C.hpWhite); // upper fang
  setPixel(gx + 10, gy + 8, ...C.stoneDarkest); // mouth cavity

  // Muscular neck & shoulder
  fillRect(gx + 4, gy + 8, 6, 7, ...C.stoneDark);
  fillRect(gx + 5, gy + 9, 4, 4, ...C.stoneMid);
  setPixel(gx + 6, gy + 9, ...C.stoneHighlight);

  // Gargoyle Wing curled behind
  for (let wy = 0; wy < 18; wy++) {
    const wWidth = Math.max(1, 8 - Math.abs(wy - 8));
    for (let wx = 0; wx < wWidth; wx++) {
      const px = gx + wx;
      const py = gy + 6 + wy;
      if (wx === 0) setPixel(px, py, ...C.outlineDark);
      else if (wx === 1) setPixel(px, py, ...C.stoneHighlight);
      else setPixel(px, py, ...C.stoneDark);
    }
  }

  // Claws gripping the orb socket ring
  fillRect(gx + 13, gy + 14, 5, 4, ...C.stoneMid);
  setPixel(gx + 16, gy + 14, ...C.stoneHighlight); // knuckle highlight
  setPixel(gx + 18, gy + 16, ...C.stoneHighlight); // claw tip
  setPixel(gx + 18, gy + 18, ...C.stoneLight); // second claw
  setPixel(gx + 17, gy + 20, ...C.stoneLight); // third claw
  setPixel(gx + 19, gy + 16, ...C.outlineDark);

  // Stone Pedestal / Perch
  fillRect(gx, gy + 28, 18, 12, ...C.stoneDarkest);
  fillRect(gx + 2, gy + 29, 14, 9, ...C.stoneDark);
  fillRect(gx + 4, gy + 30, 10, 4, ...C.stoneMid);
  fillRect(gx + 4, gy + 30, 8, 1, ...C.stoneHighlight);

  // Outlines
  for (let y = gy; y < gy + 40; y++) {
    if (png.data[(W * y + gx) << 2 + 3] > 0) {
      setPixel(gx - 1, y, ...C.outlineDark);
    }
  }
}

// 6. Draw Hooded Angel / Seraph Sculpture holding Right Orb (Mana)
// Positioned at x: W - 22 to W - 2, y: 12 to 58
function drawAngel(ax, ay) {
  // Seraph Wing sweeping back and up
  for (let wy = 0; wy < 22; wy++) {
    const wWidth = Math.max(1, 10 - Math.abs(wy - 10));
    for (let wx = 0; wx < wWidth; wx++) {
      const px = ax + 10 + wx;
      const py = ay + 2 + wy;
      if (wx === wWidth - 1) setPixel(px, py, ...C.outlineDark);
      else if (wx === 0) setPixel(px, py, ...C.stoneHighlight);
      else if (wx < 3) setPixel(px, py, ...C.stoneLight);
      else setPixel(px, py, ...C.stoneMid);
    }
  }
  // Feather notches
  setPixel(ax + 17, ay + 6, ...C.stoneDarkest);
  setPixel(ax + 18, ay + 11, ...C.stoneDarkest);
  setPixel(ax + 17, ay + 16, ...C.stoneDarkest);

  // Hooded Head
  fillRect(ax + 3, ay + 6, 8, 8, ...C.stoneMid);
  fillRect(ax + 4, ay + 5, 6, 2, ...C.stoneHighlight); // top of hood
  fillRect(ax + 3, ay + 7, 2, 7, ...C.stoneHighlight); // hood rim left
  fillRect(ax + 6, ay + 8, 4, 5, ...C.stoneDarkest); // shadowed face void
  // Subtle calm blue glow within the hood
  setPixel(ax + 7, ay + 10, ...C.mpGlow);
  setPixel(ax + 8, ay + 10, ...C.mpBright);

  // Robe / Torso
  fillRect(ax + 2, ay + 15, 9, 13, ...C.stoneDark);
  fillRect(ax + 3, ay + 16, 6, 10, ...C.stoneMid);
  // Robe folds
  for (let fy = 0; fy < 10; fy++) {
    setPixel(ax + 4, ay + 16 + fy, ...C.stoneHighlight);
    setPixel(ax + 6, ay + 16 + fy, ...C.stoneDarkest);
  }

  // Hands gently cupping the mana orb
  fillRect(ax - 2, ay + 17, 5, 4, ...C.stoneLight);
  setPixel(ax - 2, ay + 17, ...C.stoneHighlight);
  setPixel(ax - 3, ay + 18, ...C.stoneHighlight); // fingertip
  setPixel(ax - 3, ay + 20, ...C.stoneLight); // lower finger

  // Stone Pedestal / Perch
  fillRect(ax - 2, ay + 28, 18, 12, ...C.stoneDarkest);
  fillRect(ax, gy = ay + 29, 14, 9, ...C.stoneDark);
  fillRect(ax + 2, ay + 30, 10, 4, ...C.stoneMid);
  fillRect(ax + 2, ay + 30, 8, 1, ...C.stoneHighlight);

  // Outer outline
  for (let y = ay; y < ay + 40; y++) {
    setPixel(ax + 20, y, ...C.outlineDark);
  }
}

drawGargoyle(3, 14);
drawAngel(W - 24, 14);

// Write to destination folders
const targetPathPublic = path.resolve('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/public/textures/ui/action_bar/hud_action_bar.png');
const targetPathSrc = path.resolve('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/ui/hud_action_bar.png');

png.pack().pipe(fs.createWriteStream(targetPathPublic)).on('finish', () => {
  fs.copyFileSync(targetPathPublic, targetPathSrc);
  console.log('Successfully generated HUD Action Bar at:');
  console.log(targetPathPublic);
  console.log(targetPathSrc);
});
