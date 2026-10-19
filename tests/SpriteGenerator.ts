// tests/SpriteGenerator.ts
// Interactive Sprite Studio & Generator for Myriad Tales retro 16-bit chibi sprites

interface SpriteDefinition {
  id: string;
  name: string;
  category: 'hero' | 'monster' | 'undead' | 'beast';
  x: number;
  y: number;
  width: number;
  height: number;
  originX?: number;
  originY?: number;
}

interface GifDefinition {
  id: string;
  name: string;
  file: string;
  width: number;
  height: number;
  role: string;
}

// Coordinate definitions based on public/textures/generator/reference_sheet.png (628 x 500)
const SPRITE_DEFINITIONS: SpriteDefinition[] = [
  // Row 1: Female Knight, Gnome Mage
  { id: 'knight_f', name: 'Female Knight', category: 'hero', x: 26, y: 16, width: 34, height: 38 },
  { id: 'gnome_mage', name: 'Gnome Wizard', category: 'hero', x: 260, y: 22, width: 32, height: 32 },

  // Row 2: Scout, Heavy Knight, Tower Knight, Spearman, Mounted Knight
  { id: 'scout', name: 'Scout / Ranger', category: 'hero', x: 26, y: 104, width: 32, height: 36 },
  { id: 'heavy_knight', name: 'Heavy Knight', category: 'hero', x: 140, y: 104, width: 34, height: 36 },
  { id: 'tower_knight', name: 'Tower Knight', category: 'hero', x: 256, y: 102, width: 38, height: 38 },
  { id: 'spearman', name: 'Armored Spearman', category: 'hero', x: 374, y: 104, width: 36, height: 36 },
  { id: 'mounted_knight', name: 'Mounted Knight', category: 'hero', x: 490, y: 96, width: 48, height: 44 },

  // Row 3: Cleric, Rogue, Werewolf, Wolf Swordsman, Slime
  { id: 'cleric', name: 'Cleric / Nun', category: 'hero', x: 26, y: 196, width: 32, height: 36 },
  { id: 'rogue', name: 'Rogue / Archer', category: 'hero', x: 142, y: 196, width: 32, height: 36 },
  { id: 'werewolf', name: 'Werewolf Beast', category: 'beast', x: 254, y: 192, width: 36, height: 40 },
  { id: 'wolf_swordsman', name: 'Wolf Swordsman', category: 'beast', x: 372, y: 194, width: 36, height: 38 },
  { id: 'slime', name: 'Green Slime', category: 'monster', x: 494, y: 202, width: 32, height: 30 },

  // Row 4: Goblin, Orc Flail, Shaman, Boar Rider, Bat
  { id: 'goblin', name: 'Goblin Warrior', category: 'monster', x: 24, y: 288, width: 34, height: 36 },
  { id: 'orc_flail', name: 'Orc Flailmaster', category: 'monster', x: 138, y: 286, width: 38, height: 38 },
  { id: 'shaman', name: 'Shaman Chieftain', category: 'monster', x: 254, y: 286, width: 38, height: 38 },
  { id: 'boar_rider', name: 'Boar Rider', category: 'monster', x: 368, y: 280, width: 44, height: 44 },
  { id: 'bat', name: 'Giant Bat', category: 'monster', x: 492, y: 288, width: 34, height: 34 },

  // Row 5: Skeletons & Reaper
  { id: 'skeleton_sword', name: 'Skeleton Swordsman', category: 'undead', x: 24, y: 382, width: 34, height: 38 },
  { id: 'skeleton_great', name: 'Skeleton Greatsword', category: 'undead', x: 138, y: 380, width: 36, height: 40 },
  { id: 'skeleton_knight', name: 'Skeleton Knight', category: 'undead', x: 252, y: 380, width: 38, height: 40 },
  { id: 'skeleton_archer', name: 'Skeleton Archer', category: 'undead', x: 370, y: 382, width: 36, height: 38 },
  { id: 'reaper', name: 'Grim Reaper', category: 'undead', x: 490, y: 376, width: 38, height: 44 },
];

const GIF_DEFINITIONS: GifDefinition[] = [
  { id: 'warrior', name: 'Warrior Hero', file: '/textures/generator/warriorgif.gif', width: 300, height: 162, role: 'Melee Fighter' },
  { id: 'archer', name: 'Archer Ranger', file: '/textures/generator/archergif.gif', width: 300, height: 144, role: 'Ranged Hunter' },
  { id: 'knight', name: 'Royal Knight', file: '/textures/generator/knightgif.gif', width: 300, height: 147, role: 'Armored Tank' },
  { id: 'paladin', name: 'Holy Paladin', file: '/textures/generator/paladingif.gif', width: 300, height: 132, role: 'Crusader / Tank' },
  { id: 'swordgirls', name: 'Sword Maiden', file: '/textures/generator/swordgirlsgif.gif', width: 300, height: 120, role: 'Swift Duelist' },
  { id: 'goblin', name: 'Goblin Raider', file: '/textures/generator/goblingif.gif', width: 300, height: 132, role: 'Hostile Monster' },
];

class SpriteStudioEngine {
  private sheetImage: HTMLImageElement | null = null;
  private previewCanvas: HTMLCanvasElement;
  private previewCtx: CanvasRenderingContext2D;
  private previewGifImg: HTMLImageElement;
  private sourceCanvas: HTMLCanvasElement;
  private sourceCtx: CanvasRenderingContext2D;

  private currentMode: 'sheet' | 'gifs' = 'sheet';
  private currentSprite: SpriteDefinition = SPRITE_DEFINITIONS[0];
  private currentGif: GifDefinition = GIF_DEFINITIONS[0];

  private zoom: number = 12;
  private gifZoom: number = 3;
  private showGrid: boolean = true;
  private showShadow: boolean = true;

  // Color Filters (Sheet)
  private hueShift: number = 0;
  private saturation: number = 100;
  private brightness: number = 100;
  private contrast: number = 100;

  // Color Filters (GIF)
  private gifHue: number = 0;
  private gifSat: number = 100;
  private gifBri: number = 100;

  // Animation (Sheet)
  private animMode: 'breath' | 'bounce' | 'none' = 'breath';
  private animSpeed: number = 1.0;
  private animTime: number = 0;

  constructor() {
    this.previewCanvas = document.getElementById('preview-canvas') as HTMLCanvasElement;
    this.previewCtx = this.previewCanvas.getContext('2d')!;
    this.previewGifImg = document.getElementById('preview-gif-img') as HTMLImageElement;
    this.sourceCanvas = document.getElementById('source-canvas') as HTMLCanvasElement;
    this.sourceCtx = this.sourceCanvas.getContext('2d')!;

    this.initModeTabs();
    this.initSheetUI();
    this.initGifUI();
    this.loadImage();
  }

  private initModeTabs(): void {
    const tabSheet = document.getElementById('tab-mode-sheet');
    const tabGifs = document.getElementById('tab-mode-gifs');

    const controlsSheet = document.getElementById('controls-sheet-mode');
    const controlsGif = document.getElementById('controls-gif-mode');
    const sourceSheet = document.getElementById('source-sheet-section');
    const sourceGif = document.getElementById('source-gif-section');

    const headerTitle = document.getElementById('main-header-title');
    const headerSub = document.getElementById('main-header-sub');
    const rightTitle = document.getElementById('right-panel-title');
    const rightSub = document.getElementById('right-panel-sub');

    const setMode = (mode: 'sheet' | 'gifs') => {
      this.currentMode = mode;
      if (mode === 'sheet') {
        tabSheet?.classList.add('active');
        tabGifs?.classList.remove('active');
        if (controlsSheet) controlsSheet.style.display = 'block';
        if (controlsGif) controlsGif.style.display = 'none';
        if (sourceSheet) sourceSheet.style.display = 'flex';
        if (sourceGif) sourceGif.style.display = 'none';

        this.previewCanvas.style.display = 'block';
        this.previewGifImg.style.display = 'none';

        if (headerTitle) headerTitle.textContent = 'Pixel Sprite Studio';
        if (headerSub) headerSub.textContent = '| Reference Sheet Slicer & Customizer';
        if (rightTitle) rightTitle.textContent = 'Reference Sheet';
        if (rightSub) rightSub.textContent = '628x500 Raw';

        this.updateCoords();
      } else {
        tabGifs?.classList.add('active');
        tabSheet?.classList.remove('active');
        if (controlsSheet) controlsSheet.style.display = 'none';
        if (controlsGif) controlsGif.style.display = 'block';
        if (sourceSheet) sourceSheet.style.display = 'none';
        if (sourceGif) sourceGif.style.display = 'flex';

        this.previewCanvas.style.display = 'none';
        this.previewGifImg.style.display = 'block';

        if (headerTitle) headerTitle.textContent = 'Animated GIF Inspector';
        if (headerSub) headerSub.textContent = '| Multi-Frame Sprite Action Viewer';
        if (rightTitle) rightTitle.textContent = 'GIF Gallery';
        if (rightSub) rightSub.textContent = '6 Multi-frame GIFs';

        this.selectGif(this.currentGif);
      }
    };

    tabSheet?.addEventListener('click', () => setMode('sheet'));
    tabGifs?.addEventListener('click', () => setMode('gifs'));
  }

  private initSheetUI(): void {
    // Populate Presets
    const presetContainer = document.getElementById('preset-container');
    if (presetContainer) {
      SPRITE_DEFINITIONS.forEach(def => {
        const btn = document.createElement('button');
        btn.className = `btn-preset ${def.id === this.currentSprite.id ? 'active' : ''}`;
        btn.textContent = def.name;
        btn.addEventListener('click', () => {
          this.selectSprite(def);
          document.querySelectorAll('#preset-container .btn-preset').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
        });
        presetContainer.appendChild(btn);
      });
    }

    // Select Dropdown
    const selectBase = document.getElementById('select-base') as HTMLSelectElement;
    if (selectBase) {
      selectBase.addEventListener('change', () => {
        const found = SPRITE_DEFINITIONS.find(d => d.id === selectBase.value);
        if (found) this.selectSprite(found);
      });
    }

    // Sliders
    const bindRange = (id: string, labelId: string, unit: string, setter: (val: number) => void) => {
      const el = document.getElementById(id) as HTMLInputElement;
      const label = document.getElementById(labelId);
      if (el && label) {
        el.addEventListener('input', () => {
          const val = parseFloat(el.value);
          label.textContent = `${val}${unit}`;
          setter(val);
        });
      }
    };

    bindRange('range-hue', 'val-hue', ' deg', v => this.hueShift = v);
    bindRange('range-sat', 'val-sat', '%', v => this.saturation = v);
    bindRange('range-bri', 'val-bri', '%', v => this.brightness = v);
    bindRange('range-con', 'val-con', '%', v => this.contrast = v);
    bindRange('range-speed', 'val-speed', 'x', v => this.animSpeed = v);

    // Reset Colors
    const btnReset = document.getElementById('btn-reset-colors');
    if (btnReset) {
      btnReset.addEventListener('click', () => {
        this.hueShift = 0;
        this.saturation = 100;
        this.brightness = 100;
        this.contrast = 100;
        (document.getElementById('range-hue') as HTMLInputElement).value = '0';
        (document.getElementById('range-sat') as HTMLInputElement).value = '100';
        (document.getElementById('range-bri') as HTMLInputElement).value = '100';
        (document.getElementById('range-con') as HTMLInputElement).value = '100';
        document.getElementById('val-hue')!.textContent = '0 deg';
        document.getElementById('val-sat')!.textContent = '100%';
        document.getElementById('val-bri')!.textContent = '100%';
        document.getElementById('val-con')!.textContent = '100%';
      });
    }

    // Animation Mode
    const selectAnim = document.getElementById('select-anim') as HTMLSelectElement;
    if (selectAnim) {
      selectAnim.addEventListener('change', () => {
        this.animMode = selectAnim.value as any;
      });
    }

    // Toggles
    const btnGrid = document.getElementById('btn-grid-toggle');
    if (btnGrid) {
      btnGrid.addEventListener('click', () => {
        this.showGrid = !this.showGrid;
        btnGrid.style.borderColor = this.showGrid ? '#38bdf8' : '#3b4d66';
      });
    }

    const btnShadow = document.getElementById('btn-shadow-toggle');
    if (btnShadow) {
      btnShadow.addEventListener('click', () => {
        this.showShadow = !this.showShadow;
        btnShadow.style.borderColor = this.showShadow ? '#38bdf8' : '#3b4d66';
      });
    }

    // Zoom Buttons
    document.querySelectorAll('[data-zoom]').forEach(btn => {
      btn.addEventListener('click', () => {
        const z = parseInt(btn.getAttribute('data-zoom') || '12', 10);
        this.zoom = z;
        this.gifZoom = Math.min(z, 4); // Clamp GIF zoom
        document.querySelectorAll('[data-zoom]').forEach(b => b.classList.remove('primary'));
        btn.classList.add('primary');

        if (this.currentMode === 'gifs') {
          this.applyGifStyle();
        }
      });
    });

    // Download PNG (Original 32x32 / Sprite Bounds)
    const btnDownload = document.getElementById('btn-download');
    if (btnDownload) {
      btnDownload.addEventListener('click', () => {
        if (this.currentMode === 'sheet') {
          this.downloadSprite(1);
        } else {
          // Download current GIF directly
          const link = document.createElement('a');
          link.download = `${this.currentGif.id}.gif`;
          link.href = this.currentGif.file;
          link.click();
        }
      });
    }

    // Download HD (8x)
    const btnDownloadHD = document.getElementById('btn-download-hd');
    if (btnDownloadHD) {
      btnDownloadHD.addEventListener('click', () => {
        if (this.currentMode === 'sheet') {
          this.downloadSprite(8);
        }
      });
    }

    // Source Canvas Click to Inspect / Select Custom Region
    this.sourceCanvas.addEventListener('click', (e) => {
      if (!this.sheetImage) return;
      const rect = this.sourceCanvas.getBoundingClientRect();
      const scaleX = this.sheetImage.width / rect.width;
      const scaleY = this.sheetImage.height / rect.height;
      const clickX = Math.floor((e.clientX - rect.left) * scaleX);
      const clickY = Math.floor((e.clientY - rect.top) * scaleY);

      const customSprite: SpriteDefinition = {
        id: 'custom_selection',
        name: `Custom (${clickX}, ${clickY})`,
        category: 'hero',
        x: Math.max(0, clickX - 16),
        y: Math.max(0, clickY - 16),
        width: 32,
        height: 32
      };
      this.selectSprite(customSprite);
    });
  }

  private initGifUI(): void {
    const listContainer = document.getElementById('gif-list-container');
    const gridContainer = document.getElementById('gif-grid');

    if (listContainer) {
      listContainer.innerHTML = '';
      GIF_DEFINITIONS.forEach(gif => {
        const card = document.createElement('div');
        card.className = `gif-card ${gif.id === this.currentGif.id ? 'active' : ''}`;
        card.innerHTML = `
          <img src="${gif.file}" class="gif-thumb" alt="${gif.name}" />
          <div class="gif-info">
            <span class="gif-name">${gif.name}</span>
            <span class="gif-dim">${gif.role} • ${gif.width}x${gif.height}px</span>
          </div>
        `;
        card.addEventListener('click', () => {
          document.querySelectorAll('.gif-card').forEach(c => c.classList.remove('active'));
          card.classList.add('active');
          this.selectGif(gif);
        });
        listContainer.appendChild(card);
      });
    }

    if (gridContainer) {
      gridContainer.innerHTML = '';
      GIF_DEFINITIONS.forEach(gif => {
        const item = document.createElement('div');
        item.className = `slice-item ${gif.id === this.currentGif.id ? 'selected' : ''}`;
        item.title = `${gif.name} (${gif.width}x${gif.height})`;
        item.innerHTML = `
          <img src="${gif.file}" alt="${gif.name}" />
          <span class="slice-label">${gif.name.split(' ')[0]}</span>
        `;
        item.addEventListener('click', () => {
          document.querySelectorAll('#gif-grid .slice-item').forEach(el => el.classList.remove('selected'));
          item.classList.add('selected');
          this.selectGif(gif);
        });
        gridContainer.appendChild(item);
      });
    }

    // GIF Filter sliders
    const bindGifRange = (id: string, labelId: string, unit: string, setter: (val: number) => void) => {
      const el = document.getElementById(id) as HTMLInputElement;
      const label = document.getElementById(labelId);
      if (el && label) {
        el.addEventListener('input', () => {
          const val = parseFloat(el.value);
          label.textContent = `${val}${unit}`;
          setter(val);
          this.applyGifStyle();
        });
      }
    };

    bindGifRange('range-gif-hue', 'val-gif-hue', ' deg', v => this.gifHue = v);
    bindGifRange('range-gif-sat', 'val-gif-sat', '%', v => this.gifSat = v);
    bindGifRange('range-gif-bri', 'val-gif-bri', '%', v => this.gifBri = v);

    const btnResetGif = document.getElementById('btn-reset-gif-colors');
    if (btnResetGif) {
      btnResetGif.addEventListener('click', () => {
        this.gifHue = 0;
        this.gifSat = 100;
        this.gifBri = 100;
        (document.getElementById('range-gif-hue') as HTMLInputElement).value = '0';
        (document.getElementById('range-gif-sat') as HTMLInputElement).value = '100';
        (document.getElementById('range-gif-bri') as HTMLInputElement).value = '100';
        document.getElementById('val-gif-hue')!.textContent = '0 deg';
        document.getElementById('val-gif-sat')!.textContent = '100%';
        document.getElementById('val-gif-bri')!.textContent = '100%';
        this.applyGifStyle();
      });
    }
  }

  private selectGif(gif: GifDefinition): void {
    this.currentGif = gif;
    this.previewGifImg.src = gif.file;
    this.applyGifStyle();
    this.updateCoords();
  }

  private applyGifStyle(): void {
    if (!this.previewGifImg) return;
    this.previewGifImg.style.width = `${this.currentGif.width * this.gifZoom}px`;
    this.previewGifImg.style.height = `${this.currentGif.height * this.gifZoom}px`;
    this.previewGifImg.style.filter = `hue-rotate(${this.gifHue}deg) saturate(${this.gifSat}%) brightness(${this.gifBri}%)`;
  }

  private selectSprite(sprite: SpriteDefinition): void {
    this.currentSprite = sprite;
    const selectBase = document.getElementById('select-base') as HTMLSelectElement;
    if (selectBase) selectBase.value = sprite.id;

    this.updateCoords();
    this.drawSourceSheetOverlay();
  }

  private updateCoords(): void {
    const coords = document.getElementById('sprite-coords');
    if (!coords) return;

    if (this.currentMode === 'sheet') {
      const s = this.currentSprite;
      coords.textContent = `${s.name} | [${s.x}, ${s.y}] ${s.width}x${s.height}px`;
    } else {
      const g = this.currentGif;
      coords.textContent = `Animated: ${g.name} (${g.width}x${g.height}px) | Scale: ${this.gifZoom}x`;
    }
  }

  private loadImage(): void {
    this.sheetImage = new Image();
    this.sheetImage.src = '/textures/generator/reference_sheet.png';
    this.sheetImage.onload = () => {
      this.sourceCanvas.width = this.sheetImage!.width;
      this.sourceCanvas.height = this.sheetImage!.height;
      this.drawSourceSheetOverlay();
      this.populateSlicesGrid();
      this.startRenderLoop();
    };
  }

  private drawSourceSheetOverlay(): void {
    if (!this.sheetImage) return;
    this.sourceCtx.clearRect(0, 0, this.sourceCanvas.width, this.sourceCanvas.height);
    this.sourceCtx.drawImage(this.sheetImage, 0, 0);

    // Draw bounding boxes around all known sprites
    this.sourceCtx.lineWidth = 1;
    SPRITE_DEFINITIONS.forEach(def => {
      const isSelected = def.id === this.currentSprite.id;
      this.sourceCtx.strokeStyle = isSelected ? '#38bdf8' : 'rgba(255, 255, 255, 0.25)';
      this.sourceCtx.strokeRect(def.x - 0.5, def.y - 0.5, def.width + 1, def.height + 1);

      if (isSelected) {
        this.sourceCtx.fillStyle = 'rgba(56, 189, 248, 0.2)';
        this.sourceCtx.fillRect(def.x, def.y, def.width, def.height);
      }
    });
  }

  private populateSlicesGrid(): void {
    const grid = document.getElementById('slice-grid');
    if (!grid || !this.sheetImage) return;
    grid.innerHTML = '';

    SPRITE_DEFINITIONS.forEach(def => {
      const item = document.createElement('div');
      item.className = `slice-item ${def.id === this.currentSprite.id ? 'selected' : ''}`;
      item.title = def.name;

      const miniCanvas = document.createElement('canvas');
      miniCanvas.width = def.width;
      miniCanvas.height = def.height;
      const miniCtx = miniCanvas.getContext('2d')!;
      miniCtx.imageSmoothingEnabled = false;
      miniCtx.drawImage(
        this.sheetImage!,
        def.x, def.y, def.width, def.height,
        0, 0, def.width, def.height
      );

      const label = document.createElement('span');
      label.className = 'slice-label';
      label.textContent = `${def.width}x${def.height}`;

      item.appendChild(miniCanvas);
      item.appendChild(label);

      item.addEventListener('click', () => {
        document.querySelectorAll('#slice-grid .slice-item').forEach(el => el.classList.remove('selected'));
        item.classList.add('selected');
        this.selectSprite(def);
      });

      grid.appendChild(item);
    });
  }

  private startRenderLoop(): void {
    let lastTime = performance.now();

    const loop = (time: number) => {
      const dt = (time - lastTime) / 1000;
      lastTime = time;

      this.animTime += dt * this.animSpeed;
      if (this.currentMode === 'sheet') {
        this.renderPreview();
      }
      requestAnimationFrame(loop);
    };

    requestAnimationFrame(loop);
  }

  private renderPreview(): void {
    if (!this.sheetImage) return;

    const ctx = this.previewCtx;
    const w = this.previewCanvas.width;
    const h = this.previewCanvas.height;

    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;

    // Calculate vertical bobbing/breathing offset
    let yOffset = 0;
    if (this.animMode === 'breath') {
      yOffset = Math.sin(this.animTime * 3) * 1.5;
    } else if (this.animMode === 'bounce') {
      yOffset = Math.abs(Math.sin(this.animTime * 4)) * 3;
    }

    const sprite = this.currentSprite;
    const destW = sprite.width * this.zoom;
    const destH = sprite.height * this.zoom;
    const centerX = Math.floor((w - destW) / 2);
    const centerY = Math.floor((h - destH) / 2) - Math.floor(yOffset * (this.zoom / 4));

    // Shadow Layer
    if (this.showShadow) {
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      const shadowW = (sprite.width * 0.7) * this.zoom;
      const shadowH = 10 * (this.zoom / 4);
      const shadowX = Math.floor((w - shadowW) / 2);
      const shadowY = Math.floor((h + destH) / 2) - 4 * (this.zoom / 4);
      ctx.ellipse(shadowX + shadowW / 2, shadowY, shadowW / 2, shadowH / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Draw Sprite through temporary offscreen canvas with CSS filters applied
    const offCanvas = document.createElement('canvas');
    offCanvas.width = sprite.width;
    offCanvas.height = sprite.height;
    const offCtx = offCanvas.getContext('2d')!;
    offCtx.imageSmoothingEnabled = false;

    // Apply color adjustments
    offCtx.filter = `hue-rotate(${this.hueShift}deg) saturate(${this.saturation}%) brightness(${this.brightness}%) contrast(${this.contrast}%)`;
    offCtx.drawImage(
      this.sheetImage,
      sprite.x, sprite.y, sprite.width, sprite.height,
      0, 0, sprite.width, sprite.height
    );

    // Blit onto main preview canvas
    ctx.drawImage(offCanvas, centerX, centerY, destW, destH);

    // Pixel Grid overlay
    if (this.showGrid) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      const step = this.zoom;
      
      // Vertical grid
      for (let x = centerX; x <= centerX + destW; x += step) {
        ctx.beginPath();
        ctx.moveTo(x + 0.5, centerY);
        ctx.lineTo(x + 0.5, centerY + destH);
        ctx.stroke();
      }
      // Horizontal grid
      for (let y = centerY; y <= centerY + destH; y += step) {
        ctx.beginPath();
        ctx.moveTo(centerX, y + 0.5);
        ctx.lineTo(centerX + destW, y + 0.5);
        ctx.stroke();
      }

      // Outer bounding box
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
      ctx.strokeRect(centerX - 0.5, centerY - 0.5, destW + 1, destH + 1);
      ctx.restore();
    }
  }

  private downloadSprite(scale: number): void {
    if (!this.sheetImage) return;

    const sprite = this.currentSprite;
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = sprite.width * scale;
    exportCanvas.height = sprite.height * scale;
    const exportCtx = exportCanvas.getContext('2d')!;
    exportCtx.imageSmoothingEnabled = false;

    // Apply filter
    exportCtx.filter = `hue-rotate(${this.hueShift}deg) saturate(${this.saturation}%) brightness(${this.brightness}%) contrast(${this.contrast}%)`;
    exportCtx.drawImage(
      this.sheetImage,
      sprite.x, sprite.y, sprite.width, sprite.height,
      0, 0, exportCanvas.width, exportCanvas.height
    );

    const link = document.createElement('a');
    link.download = `${sprite.id}_${scale}x.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
  }
}

// Instantiate engine when DOM is ready
window.addEventListener('DOMContentLoaded', () => {
  new SpriteStudioEngine();
});
