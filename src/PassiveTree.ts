export interface PassiveNode {
  id: number;
  constellation: string;
  isEntry?: boolean;
  name: string;
  type: 'start' | 'minor' | 'notable' | 'keystone';
  archetype?: 'strength' | 'dexterity' | 'intelligence' | 'hybrid';
  icon?: string;
  x: number;
  y: number;
  connections: number[];
  description: string;
  stats: Record<string, number>;
  allocated?: boolean;
}

export class PassiveTree {
  public nodes: Map<number, PassiveNode> = new Map();
  public allocatedNodes: Set<number> = new Set(); // Start empty - player chooses any constellation entry star
  public availablePoints: number = 0;
  public fontScale: number = 2.5;

  public panX: number = 0;
  public panY: number = 0;
  public zoom: number = 0.85;
  public minZoom: number = 0.35;
  public maxZoom: number = 2.2;

  // Pulse effect timer for animations
  public animTime: number = 0;

  // UI Texture Atlas Slices
  private ornateSheet: HTMLImageElement | null = null;
  private uiSlices: Record<string, any> = {};

  // Constellation Artwork & Node Sprites
  private textures: Map<string, HTMLImageElement> = new Map();

  public async init() {
    await Promise.all([this.loadUI(), this.loadPassiveTextures()]);
    this.createExpandedTree();
  }

  // Alias for backward compatibility if called as load()
  public async load() {
    await this.init();
  }

  private async loadPassiveTextures() {
    const list = [
      ['spr_origin', '/textures/passivetree/node_origin.png'],
      ['spr_minor', '/textures/passivetree/node_minor.png'],
      ['spr_notable', '/textures/passivetree/node_notable.png'],
      ['spr_keystone', '/textures/passivetree/node_keystone.png'],
      ['keystone_titan', '/textures/passivetree/keystone_titan.png'],
      ['keystone_flame', '/textures/passivetree/keystone_flame.png'],
      ['keystone_storm', '/textures/passivetree/keystone_storm.png'],
      ['keystone_acrobatics', '/textures/passivetree/keystone_acrobatics.png'],
      ['keystone_blood', '/textures/passivetree/keystone_blood.png'],
      ['keystone_void', '/textures/passivetree/keystone_void.png'],
      ['keystone_aegis', '/textures/passivetree/keystone_aegis.png'],
      ['keystone_frost', '/textures/passivetree/keystone_frost.png'],
      ['keystone_arcane', '/textures/passivetree/keystone_arcane.png'],
      ['keystone_archer', '/textures/passivetree/keystone_archer.png'],
      ['keystone_venom', '/textures/passivetree/keystone_venom.png'],
      ['keystone_war', '/textures/passivetree/keystone_war.png'],
      ['keystone_eclipse', '/textures/passivetree/keystone_eclipse.png'],
      ['keystone_chrono', '/textures/passivetree/keystone_chrono.png'],
      ['keystone_reaper', '/textures/passivetree/keystone_reaper.png'],
      ['keystone_hammer', '/textures/passivetree/keystone_hammer.png'],
      ['keystone_dragon', '/textures/passivetree/keystone_dragon.png'],
      ['keystone_leviathan', '/textures/passivetree/keystone_leviathan.png'],
      ['keystone_prism', '/textures/passivetree/keystone_prism.png'],
      ['keystone_phantom', '/textures/passivetree/keystone_phantom.png'],
      // Constellation Background Silhouettes
      ['constellation_colossus', '/textures/passivetree/constellations/constellation_colossus.png'],
      ['constellation_phoenix', '/textures/passivetree/constellations/constellation_phoenix.png'],
      ['constellation_storm', '/textures/passivetree/constellations/constellation_storm.png'],
      ['constellation_windrunner', '/textures/passivetree/constellations/constellation_windrunner.png'],
      ['constellation_serpent', '/textures/passivetree/constellations/constellation_serpent.png'],
      ['constellation_reaper', '/textures/passivetree/constellations/constellation_reaper.png']
    ];

    const promises = list.map(([key, path]) => {
      return new Promise<void>((resolve) => {
        const img = new Image();
        img.src = path;
        img.onload = () => {
          this.textures.set(key, img);
          resolve();
        };
        img.onerror = () => {
          console.warn(`Failed to load texture ${path}`);
          resolve();
        };
      });
    });
    await Promise.all(promises);
  }

  private async loadUI() {
    try {
      const res = await fetch('/textures/ui/ornate/slices.json');
      this.uiSlices = await res.json();
      this.ornateSheet = new Image();
      this.ornateSheet.src = '/textures/ui/ornate/DarkRedUISheet.png';
      await new Promise<void>((resolve) => {
        if (!this.ornateSheet) return resolve();
        if (this.ornateSheet.complete) return resolve();
        this.ornateSheet.onload = () => resolve();
        this.ornateSheet.onerror = () => resolve();
      });
    } catch (e) {
      console.warn('Failed to load ornate UI sheet for PassiveTree, falling back to programmatic drawing', e);
    }
  }

  public draw9Slice(ctx: CanvasRenderingContext2D, sliceName: string, dx: number, dy: number, dw: number, dh: number) {
    if (!this.ornateSheet || !this.ornateSheet.complete) return;
    const s = this.uiSlices[sliceName];
    if (!s) return;

    const sx = s.canvasRect.x;
    const sy = s.canvasRect.y;
    const sw = s.canvasRect.w;
    const sh = s.canvasRect.h;

    const bL = s.border.left;
    const bT = s.border.top;
    const bR = s.border.right;
    const bB = s.border.bottom;

    const cW = sw - bL - bR;
    const cH = sh - bT - bB;
    const targetCW = Math.max(0, dw - bL - bR);
    const targetCH = Math.max(0, dh - bT - bB);

    // 4 corners
    ctx.drawImage(this.ornateSheet, sx, sy, bL, bT, dx, dy, bL, bT);
    ctx.drawImage(this.ornateSheet, sx + sw - bR, sy, bR, bT, dx + dw - bR, dy, bR, bT);
    ctx.drawImage(this.ornateSheet, sx, sy + sh - bB, bL, bB, dx, dy + dh - bB, bL, bB);
    ctx.drawImage(this.ornateSheet, sx + sw - bR, sy + sh - bB, bR, bB, dx + dw - bR, dy + dh - bB, bR, bB);

    // Edges
    if (targetCW > 0) {
      ctx.drawImage(this.ornateSheet, sx + bL, sy, cW, bT, dx + bL, dy, targetCW, bT);
      ctx.drawImage(this.ornateSheet, sx + bL, sy + sh - bB, cW, bB, dx + bL, dy + dh - bB, targetCW, bB);
    }
    if (targetCH > 0) {
      ctx.drawImage(this.ornateSheet, sx, sy + bT, bL, cH, dx, dy + bT, bL, targetCH);
      ctx.drawImage(this.ornateSheet, sx + sw - bR, sy + bT, bR, cH, dx + dw - bR, dy + bT, bR, targetCH);
    }

    // Center fill
    if (targetCW > 0 && targetCH > 0) {
      ctx.drawImage(this.ornateSheet, sx + bL, sy + bT, cW, cH, dx + bL, dy + bT, targetCW, targetCH);
    }
  }

  public drawOrnateSprite(ctx: CanvasRenderingContext2D, sliceName: string, dx: number, dy: number, dw?: number, dh?: number) {
    if (!this.ornateSheet || !this.ornateSheet.complete) return;
    const s = this.uiSlices[sliceName];
    if (!s) return;
    const targetW = dw || s.canvasRect.w;
    const targetH = dh || s.canvasRect.h;
    ctx.drawImage(this.ornateSheet, s.canvasRect.x, s.canvasRect.y, s.canvasRect.w, s.canvasRect.h, dx, dy, targetW, targetH);
  }

  public resetTree() {
    this.availablePoints += this.allocatedNodes.size;
    this.allocatedNodes.clear();
  }

  public recenter() {
    this.panX = 0;
    this.panY = 0;
    this.zoom = 0.85;
  }

  public canAllocate(nodeId: number): boolean {
    if (this.allocatedNodes.has(nodeId)) return false;
    if (this.availablePoints <= 0) return false;

    const node = this.nodes.get(nodeId);
    if (!node) return false;

    // Entry nodes of constellations can be allocated anytime as the first star!
    if (node.isEntry) return true;

    // Otherwise, it must connect to an already allocated star within the same constellation
    return node.connections.some(cId => this.allocatedNodes.has(cId));
  }

  public allocate(nodeId: number): boolean {
    if (!this.canAllocate(nodeId)) return false;
    this.allocatedNodes.add(nodeId);
    this.availablePoints--;
    return true;
  }

  public deallocate(nodeId: number): boolean {
    if (!this.allocatedNodes.has(nodeId)) return false;

    const node = this.nodes.get(nodeId);
    if (!node) return false;

    // Check if removing this node would break connectivity of any remaining allocated nodes in the constellation
    const remaining = new Set(this.allocatedNodes);
    remaining.delete(nodeId);

    // Get all allocated nodes in this constellation
    const constelAllocated = Array.from(remaining)
      .map(id => this.nodes.get(id))
      .filter((n): n is PassiveNode => !!n && n.constellation === node.constellation);

    // If there are still allocated nodes in this constellation, ensure they can still trace back to an entry star
    if (constelAllocated.length > 0) {
      const entryStars = constelAllocated.filter(n => n.isEntry);
      if (entryStars.length === 0) {
        // Can't deallocate if it was the only entry star keeping other stars active
        return false;
      }

      // BFS to verify all remaining allocated nodes in constellation are connected to an entry star
      const visited = new Set<number>();
      const queue = entryStars.map(e => e.id);
      queue.forEach(id => visited.add(id));

      while (queue.length > 0) {
        const currId = queue.shift()!;
        const currNode = this.nodes.get(currId);
        if (!currNode) continue;

        for (const connId of currNode.connections) {
          if (remaining.has(connId) && !visited.has(connId)) {
            const connNode = this.nodes.get(connId);
            if (connNode && connNode.constellation === node.constellation) {
              visited.add(connId);
              queue.push(connId);
            }
          }
        }
      }

      // If any allocated star in this constellation became isolated, disallow refund
      if (visited.size !== constelAllocated.length) {
        return false;
      }
    }

    this.allocatedNodes.delete(nodeId);
    this.availablePoints++;
    return true;
  }

  public getTotalPassiveStats(): Record<string, number> {
    const totals: Record<string, number> = {};
    for (const id of this.allocatedNodes) {
      const node = this.nodes.get(id);
      if (node && node.stats) {
        for (const [k, v] of Object.entries(node.stats)) {
          totals[k] = (totals[k] || 0) + (typeof v === 'number' ? v : 0);
        }
      }
    }
    return totals;
  }

  public update(dt: number) {
    this.animTime += dt;
  }

  public draw(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    hoverNodeId?: number,
    mouseX: number = 0,
    mouseY: number = 0,
    isMouseDown: boolean = false
  ) {
    // 1. Cosmic Deep ARPG Background
    this.drawBackground(ctx, width, height);

    ctx.save();
    ctx.translate(width / 2 + this.panX, height / 2 + this.panY);
    ctx.scale(this.zoom, this.zoom);

    // 2. Constellation Grid & Subtle Starfields
    this.drawConstellationGradients(ctx);

    // 2b. Constellation Artistic Pixel Silhouettes (Drawn behind connections & nodes)
    this.drawConstellationSilhouettes(ctx);

    // 3. Connection Lines
    this.drawConnections(ctx);

    // 4. Nodes (Minor, Notable, Keystone, Start)
    this.drawNodes(ctx, hoverNodeId);

    ctx.restore();

    // 5. Polished Passives Sub-Bar & Floating Tooltip Card
    this.drawPassiveTreeOverlay(ctx, width, height, hoverNodeId, mouseX, mouseY, isMouseDown);
  }

  private drawBackground(ctx: CanvasRenderingContext2D, width: number, height: number) {
    // Deep Midnight Blue Night Sky
    ctx.fillStyle = '#162b50';
    ctx.fillRect(0, 0, width, height);

    // Pixel Dust & Fine Starlight in the background (Screen space)
    ctx.fillStyle = 'rgba(180, 205, 235, 0.45)';
    for (let i = 0; i < 90; i++) {
      const sx = ((i * 197.3) % width);
      const sy = ((i * 311.7) % height);
      ctx.fillRect(Math.floor(sx), Math.floor(sy), 1, 1);
    }
  }

  private drawConstellationGradients(ctx: CanvasRenderingContext2D) {
    // Pixel starfield background in world space (moves with pan/zoom)
    ctx.fillStyle = 'rgba(195, 215, 245, 0.5)';
    for (let i = 0; i < 150; i++) {
      const wx = ((i * 173.1) % 1600) - 800;
      const wy = ((i * 263.7) % 1200) - 600;
      const sz = (i % 7 === 0) ? 2 : 1;
      ctx.fillRect(Math.floor(wx), Math.floor(wy), sz, sz);
    }

    // Distant background decorative constellations (creating a rich, organic astral night sky)
    ctx.save();
    ctx.strokeStyle = 'rgba(135, 170, 215, 0.24)';
    ctx.lineWidth = 1.0;

    const distantConstellations: [number, number][][] = [
      // 1. Ursa Major / Great Dipper (Far Northwest)
      [[-720, -580], [-680, -590], [-640, -570], [-600, -550], [-570, -520], [-570, -480], [-630, -470], [-640, -510]],
      // 2. Cassiopeia W shape (Far Northeast)
      [[560, -620], [600, -580], [630, -610], [670, -570], [720, -590]],
      // 3. Orion Hunter Belt & Bow (Far Southwest)
      [[-680, 460], [-620, 450], [-640, 520], [-600, 590], [-680, 610], [-650, 520], [-680, 460]],
      // 4. Cygnus Northern Cross (Far Southeast)
      [[580, 460], [630, 510], [680, 560], [630, 510], [590, 540], [630, 510], [660, 480]],

      // 5. Pegasus Great Diamond (North Zenith)
      [[-40, -680], [60, -650], [40, -560], [-60, -590], [-40, -680]],
      // 6. Corona Borealis / Astral Crown (North-Center)
      [[-90, -460], [-60, -490], [-10, -500], [40, -490], [80, -460]],
      // 7. Southern Cross / Crux (South Nadir)
      [[0, 620], [0, 710], [0, 650], [-35, 665], [35, 665]],
      // 8. Ophiuchus Serpent Staff (Far East Zenith)
      [[740, -320], [700, -260], [720, -200], [680, -140], [710, -80]],
      // 9. Draco Dragon Curve (West-Northwest)
      [[-780, -240], [-730, -260], [-670, -230], [-650, -170], [-700, -130], [-750, -150]],
      // 10. Lyra Harp (East-Northeast)
      [[480, -380], [520, -420], [550, -390], [520, -350], [480, -380]],
      // 11. Canis Major / Greater Dog Triangle (Far West)
      [[-820, 20], [-760, -30], [-740, 60], [-820, 20]],
      // 12. Scorpius Stinger Arc (Far South-Southeast)
      [[420, 620], [460, 590], [500, 630], [520, 690], [490, 730], [450, 710], [460, 670]],
      // 13. Taurus Horns (Far South-Southwest)
      [[-460, 620], [-490, 670], [-540, 660], [-490, 670], [-520, 720]],
      // 14. Celestial Triangle (Central Void)
      [[-30, -60], [40, -40], [0, 40], [-30, -60]]
    ];

    distantConstellations.forEach((chain, cIdx) => {
      ctx.beginPath();
      for (let i = 0; i < chain.length; i++) {
        const [px, py] = chain[i];
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Subtle twinkling on star vertices
      chain.forEach(([px, py], pIdx) => {
        const twinkle = 0.35 + 0.35 * Math.sin(this.animTime * 2.5 + cIdx * 1.7 + pIdx * 0.9);
        ctx.fillStyle = `rgba(215, 235, 255, ${twinkle})`;
        ctx.fillRect(px - 1, py - 1, 3, 3);
      });
    });

    ctx.restore();
  }

  private drawConstellationSilhouettes(ctx: CanvasRenderingContext2D) {
    const list: { key: string; x: number; y: number; w: number; h: number }[] = [
      // 1. The Colossus (West): center ~ (-450, -3)
      { key: 'constellation_colossus', x: -450, y: -5, w: 230, h: 230 },
      // 2. The Solar Phoenix (Northwest): center ~ (-267, -377)
      { key: 'constellation_phoenix', x: -267, y: -375, w: 230, h: 230 },
      // 3. The Storm Falcon (Northeast): center ~ (267, -377)
      { key: 'constellation_storm', x: 267, y: -375, w: 230, h: 230 },
      // 4. The Phantom Archer / Windrunner (East): center ~ (450, -3)
      { key: 'constellation_windrunner', x: 450, y: -5, w: 230, h: 230 },
      // 5. The Night Serpent (Southeast): center ~ (267, 377)
      { key: 'constellation_serpent', x: 267, y: 375, w: 230, h: 230 },
      // 6. The Blood Reaper (Southwest): center ~ (-267, 377)
      { key: 'constellation_reaper', x: -267, y: 375, w: 230, h: 230 }
    ];

    ctx.save();
    // Soft ethereal transparency so silhouettes sit gracefully behind star connections
    ctx.globalAlpha = 0.50;

    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      const tex = this.textures.get(item.key);
      if (tex && tex.complete && tex.naturalWidth > 0) {
        ctx.drawImage(tex, Math.round(item.x - item.w / 2), Math.round(item.y - item.h / 2), item.w, item.h);
      }
    }

    ctx.restore();
  }

  private drawConnections(ctx: CanvasRenderingContext2D) {
    this.nodes.forEach(node => {
      node.connections.forEach(targetId => {
        const target = this.nodes.get(targetId);
        if (target && node.id < target.id) {
          const isAlloc = this.allocatedNodes.has(node.id) && this.allocatedNodes.has(target.id);
          const isAvailable = (this.allocatedNodes.has(node.id) && this.canAllocate(target.id)) ||
                             (this.allocatedNodes.has(target.id) && this.canAllocate(node.id));

          if (isAlloc) {
            // Bright white/golden star constellation beam (Pixel Art Crisp)
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(node.x, node.y);
            ctx.lineTo(target.x, target.y);
            ctx.stroke();
          } else if (isAvailable) {
            // Cyan pulsing dashed starlight path
            const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 4);
            ctx.strokeStyle = `rgba(125, 211, 252, ${0.45 + 0.45 * pulse})`;
            ctx.lineWidth = 1.5;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(node.x, node.y);
            ctx.lineTo(target.x, target.y);
            ctx.stroke();
            ctx.setLineDash([]);
          } else {
            // Authentic Pixel Starlight Line (light pastel blue on dark sky)
            ctx.strokeStyle = '#628bb8';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(node.x, node.y);
            ctx.lineTo(target.x, target.y);
            ctx.stroke();
          }
        }
      });
    });
  }

  private drawNodes(ctx: CanvasRenderingContext2D, hoverNodeId?: number) {
    this.nodes.forEach(node => {
      const isAlloc = this.allocatedNodes.has(node.id);
      const isHover = node.id === hoverNodeId;
      const canAlloc = this.canAllocate(node.id);

      ctx.save();
      ctx.translate(node.x, node.y);

      if (node.type === 'start') {
        this.renderStartNode(ctx, node, isHover);
      } else if (node.type === 'keystone') {
        this.renderKeystoneNode(ctx, node, isAlloc, canAlloc, isHover);
      } else if (node.type === 'notable') {
        this.renderNotableNode(ctx, node, isAlloc, canAlloc, isHover);
      } else {
        this.renderMinorNode(ctx, node, isAlloc, canAlloc, isHover);
      }

      ctx.restore();
    });
  }

  private renderStartNode(ctx: CanvasRenderingContext2D, _node: PassiveNode, isHover: boolean) {
    const tex = this.textures.get('spr_origin');
    const sz = 34;

    ctx.save();
    if (isHover) {
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 12;
    }

    if (tex && tex.complete) {
      ctx.drawImage(tex, -sz / 2, -sz / 2, sz, sz);
    }
    ctx.restore();
  }

  private renderKeystoneNode(ctx: CanvasRenderingContext2D, node: PassiveNode, isAlloc: boolean, canAlloc: boolean, isHover: boolean) {
    const texKey = node.icon || 'spr_keystone';
    const tex = this.textures.get(texKey) || this.textures.get('spr_keystone');
    const sz = 42; // 8-pointed golden starburst with unique inner emblem

    ctx.save();
    if (isAlloc) {
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = isHover ? 18 : 12;
    } else if (canAlloc) {
      const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 4);
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 10 * pulse;
    } else {
      ctx.globalAlpha = 0.65;
    }

    if (tex && tex.complete) {
      ctx.drawImage(tex, -sz / 2, -sz / 2, sz, sz);
    }
    ctx.restore();
  }

  private renderNotableNode(ctx: CanvasRenderingContext2D, _node: PassiveNode, isAlloc: boolean, canAlloc: boolean, isHover: boolean) {
    const tex = this.textures.get('spr_notable');
    const sz = 28; // Golden double-rim diamond with blade

    ctx.save();
    if (isAlloc) {
      ctx.shadowColor = '#eab308';
      ctx.shadowBlur = isHover ? 14 : 8;
    } else if (canAlloc) {
      const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 4);
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 8 * pulse;
    } else {
      ctx.globalAlpha = 0.65;
    }

    if (tex && tex.complete) {
      ctx.drawImage(tex, -sz / 2, -sz / 2, sz, sz);
    }
    ctx.restore();
  }

  private renderMinorNode(ctx: CanvasRenderingContext2D, _node: PassiveNode, isAlloc: boolean, canAlloc: boolean, isHover: boolean) {
    const tex = this.textures.get('spr_minor');
    const sz = 18; // Compact golden crimson diamond with hourglass

    ctx.save();
    if (isAlloc) {
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = isHover ? 10 : 5;
    } else if (canAlloc) {
      const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 4);
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 6 * pulse;
    } else {
      ctx.globalAlpha = 0.6;
    }

    if (tex && tex.complete) {
      ctx.drawImage(tex, -sz / 2, -sz / 2, sz, sz);
    }
    ctx.restore();
  }

  private drawPassiveTreeOverlay(
    ctx: CanvasRenderingContext2D,
    width: number,
    _height: number,
    hoverNodeId?: number,
    mouseX: number = 0,
    mouseY: number = 0,
    isMouseDown: boolean = false
  ) {
    // -------------------------------------------------------------
    // PASSIVES SUB-BAR (UNDERNEATH THE TOP HEADER AT y: 68)
    // -------------------------------------------------------------
    const subBarY = 68;

    // A. Left Banner: Available Passive Points & Quick Help
    const bannerW = 440;
    const bannerH = 56;
    this.draw9Slice(ctx, 'mainPanel9-Slice', 20, subBarY, bannerW, bannerH);

    const bannerScale = this.fontScale / 1.3;
    const ptsFontSize = Math.max(9, Math.round(11 * bannerScale));
    const helpFontSize = Math.max(7, Math.round(8.5 * bannerScale));

    ctx.fillStyle = '#fef08a';
    ctx.font = `${ptsFontSize}px PressStart2P, monospace`;
    ctx.fillText(`PASSIVE POINTS: ${this.availablePoints}`, 38, subBarY + 24);

    ctx.fillStyle = '#94a3b8';
    ctx.font = `${helpFontSize}px PressStart2P, monospace`;
    ctx.fillText('L-Click: Allocate | R-Click: Refund', 38, subBarY + 44);

    // B. Right Action: RESET POINTS Button
    const resetBtnW = 190;
    const resetBtnH = 40;
    const resetBtnX = width - resetBtnW - 20;
    const resetBtnY = subBarY + 8;
    const isResetHover = mouseX >= resetBtnX && mouseX <= resetBtnX + resetBtnW && mouseY >= resetBtnY && mouseY <= resetBtnY + resetBtnH;
    const isResetPress = isResetHover && isMouseDown;
    const resetSlice = isResetPress ? 'buttonPressed9-Slice' : (isResetHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice');
    this.draw9Slice(ctx, resetSlice, resetBtnX, resetBtnY, resetBtnW, resetBtnH);

    const resetFontSize = Math.max(8, Math.round(9.5 * bannerScale));
    ctx.fillStyle = isResetHover ? '#ffffff' : '#cbd5e1';
    ctx.font = `${resetFontSize}px PressStart2P, monospace`;
    ctx.textAlign = 'center';
    ctx.fillText('RESET POINTS', resetBtnX + resetBtnW / 2, resetBtnY + 25);
    ctx.textAlign = 'left';

    // -------------------------------------------------------------
    // NODE DETAILS FLOATING TOOLTIP CARD (FOLLOWS MOUSE CURSOR)
    // -------------------------------------------------------------
    if (hoverNodeId) {
      const node = this.nodes.get(hoverNodeId);
      if (node) {
        const scaleFactor = this.fontScale / 1.3;
        const titleSize = Math.max(10, Math.round(12 * scaleFactor));
        const subSize = Math.max(8, Math.round(9 * scaleFactor));
        const descSize = Math.max(8, Math.round(10 * scaleFactor));

        const cardW = Math.max(380, Math.round(380 * Math.min(1.4, scaleFactor)));
        const maxChars = Math.max(20, Math.floor(36 / Math.min(1.4, scaleFactor)));
        const lines = this.wrapText(node.description, maxChars);
        const lineH = Math.round(descSize * 1.7);
        const cardH = Math.max(130, Math.round(96 * scaleFactor) + lines.length * lineH + 24);

        // Position near mouse cursor (offset slightly down-right, or left/up if near screen borders)
        let cardX = mouseX + 18;
        let cardY = mouseY + 18;

        if (cardX + cardW > width - 16) {
          cardX = mouseX - cardW - 18;
        }
        if (cardY + cardH > _height - 16) {
          cardY = mouseY - cardH - 18;
        }
        cardX = Math.max(16, cardX);
        cardY = Math.max(16, cardY);

        // Solid dark background to prevent bleed-through
        ctx.fillStyle = '#0b0c10';
        ctx.fillRect(cardX + 4, cardY + 4, cardW - 8, cardH - 8);

        this.draw9Slice(ctx, 'mainPanel9-Slice', cardX, cardY, cardW, cardH);

        // Header color by type
        let typeColor = '#94a3b8';
        if (node.type === 'keystone') typeColor = '#f59e0b';
        else if (node.type === 'notable') typeColor = '#38bdf8';
        else if (node.type === 'start') typeColor = '#ec4899';

        ctx.fillStyle = typeColor;
        ctx.font = `${titleSize}px PressStart2P, monospace`;
        ctx.fillText(node.name.toUpperCase(), cardX + 18, cardY + Math.round(28 * scaleFactor));

        ctx.fillStyle = '#94a3b8';
        ctx.font = `${subSize}px PressStart2P, monospace`;
        const tag = node.isEntry ? `${node.constellation.toUpperCase()} • ENTRY STAR` : `${node.constellation.toUpperCase()} • ${node.type.toUpperCase()}`;
        ctx.fillText(tag, cardX + 18, cardY + Math.round(44 * scaleFactor));

        this.drawOrnateSprite(ctx, 'dividerMiddle', cardX + 16, cardY + Math.round(50 * scaleFactor), cardW - 32, 10);

        // Description / Stats
        ctx.fillStyle = '#e2e8f0';
        ctx.font = `${descSize}px PressStart2P, monospace`;
        const descStartY = cardY + Math.round(72 * scaleFactor);
        lines.forEach((l, idx) => {
          ctx.fillText(l, cardX + 18, descStartY + idx * lineH);
        });

        // Allocation status badge
        const isAlloc = this.allocatedNodes.has(node.id);
        const canAlloc = this.canAllocate(node.id);
        let statusText = 'LOCKED (NO PATH)';
        let statusColor = '#ef4444';

        if (isAlloc) {
          statusText = 'ALLOCATED (ACTIVE)';
          statusColor = '#4ade80';
        } else if (canAlloc) {
          statusText = 'AVAILABLE TO ALLOCATE';
          statusColor = '#38bdf8';
        }

        ctx.fillStyle = statusColor;
        ctx.font = `${subSize}px PressStart2P, monospace`;
        ctx.fillText(`STATUS: ${statusText}`, cardX + 18, cardY + cardH - 14);
      }
    }
  }

  private wrapText(text: string, maxChars: number): string[] {
    const words = text.split(' ');
    const lines: string[] = [];
    let currentLine = '';

    for (const w of words) {
      if ((currentLine + w).length <= maxChars) {
        currentLine += (currentLine.length ? ' ' : '') + w;
      } else {
        if (currentLine) lines.push(currentLine);
        currentLine = w;
      }
    }
    if (currentLine) lines.push(currentLine);
    return lines;
  }

  public getNodeAt(screenX: number, screenY: number, width: number, height: number): PassiveNode | null {
    const worldX = (screenX - width / 2 - this.panX) / this.zoom;
    const worldY = (screenY - height / 2 - this.panY) / this.zoom;

    for (const node of this.nodes.values()) {
      const radius = node.type === 'keystone' ? 26 : (node.type === 'notable' ? 18 : 14);
      const d = Math.hypot(node.x - worldX, node.y - worldY);
      if (d <= radius) return node;
    }
    return null;
  }

  // --- PROCEDURAL ARCHETYPE TREE CREATION ---
  private createExpandedTree() {
    this.nodes.clear();

    const rawNodes: PassiveNode[] = [
      // =========================================================================
      // 1. THE COLOSSUS (West / Strength, Fortitude & Massive Hammer Shockwaves)
      // Silhouette: Tower Shield & War Hammer
      // =========================================================================
      {
        id: 101,
        constellation: 'The Colossus',
        isEntry: true,
        name: 'Garrison Step',
        type: 'minor',
        archetype: 'strength',
        x: -360,
        y: 60,
        connections: [102],
        description: '+25 Maximum Life, +20 Total Armor. Entry star of The Colossus.',
        stats: { maxLife: 25, armor: 20 }
      },
      {
        id: 102,
        constellation: 'The Colossus',
        name: 'Juggernaut Plating',
        type: 'minor',
        archetype: 'strength',
        x: -420,
        y: 40,
        connections: [101, 103, 104],
        description: '+35 Total Armor, +4.0 Life Regeneration per second.',
        stats: { armor: 35, lifeRegen: 4.0 }
      },
      {
        id: 103,
        constellation: 'The Colossus',
        name: 'Colossus Stride',
        type: 'notable',
        archetype: 'strength',
        x: -480,
        y: 20,
        connections: [102, 105],
        description: '+15% Increased Physical Damage, +60 Maximum Life, -5% Movement Speed.',
        stats: { incPhys: 0.15, maxLife: 60, moveSpeed: -5 }
      },
      {
        id: 104,
        constellation: 'The Colossus',
        name: 'Titan Stride',
        type: 'minor',
        archetype: 'strength',
        x: -420,
        y: -40,
        connections: [102, 106],
        description: '+25 Armor, -4% Movement Speed.',
        stats: { armor: 25, moveSpeed: -4 }
      },
      {
        id: 105,
        constellation: 'The Colossus',
        name: 'Heart of the Titan',
        type: 'keystone',
        archetype: 'strength',
        icon: 'keystone_titan',
        x: -540,
        y: -20,
        connections: [103, 106],
        description: 'Increases Maximum Life by 250. Reduces Maximum Mana by 40%.',
        stats: { maxLife: 250, manaMult: 0.6 }
      },
      {
        id: 106,
        constellation: 'The Colossus',
        name: "Thor's Wrath",
        type: 'keystone',
        archetype: 'strength',
        icon: 'keystone_hammer',
        x: -480,
        y: -80,
        connections: [104, 105],
        description: 'Melee hits create massive seismic shockwaves. 30% More Stun Duration. -20% Attack Speed.',
        stats: { thorsWrath: 1.0, stunDuration: 0.3, atkSpeedMult: 0.8, moreAoe: 0.25 }
      },

      // =========================================================================
      // 2. THE SOLAR PHOENIX (Northwest / Fire, Ignite & Solar Corona)
      // Silhouette: Radiant Bird Wings with Ascending Solar Crest
      // =========================================================================
      {
        id: 201,
        constellation: 'The Solar Phoenix',
        isEntry: true,
        name: 'Ember Spark',
        type: 'minor',
        archetype: 'intelligence',
        x: -200,
        y: -280,
        connections: [202],
        description: '+15 Maximum Mana, +12% Increased Fire Damage. Entry star of The Solar Phoenix.',
        stats: { maxMana: 15, incFire: 0.12 }
      },
      {
        id: 202,
        constellation: 'The Solar Phoenix',
        name: 'Warmth Surge',
        type: 'minor',
        archetype: 'intelligence',
        x: -240,
        y: -330,
        connections: [201, 203, 204],
        description: '+20 Maximum Mana, +1.5 Mana Regeneration per second.',
        stats: { maxMana: 20, manaRegen: 1.5 }
      },
      {
        id: 203,
        constellation: 'The Solar Phoenix',
        name: 'Phoenix Wing Flame',
        type: 'notable',
        archetype: 'intelligence',
        x: -310,
        y: -360,
        connections: [202, 205],
        description: '+25% Increased Fire Damage, +15% Ignite Chance.',
        stats: { incFire: 0.25, igniteChance: 0.15 }
      },
      {
        id: 204,
        constellation: 'The Solar Phoenix',
        name: 'Combustion Core',
        type: 'minor',
        archetype: 'intelligence',
        x: -220,
        y: -400,
        connections: [202, 206],
        description: '+20% Fire Resistance, +20 Maximum Life.',
        stats: { fireResist: 20, maxLife: 20 }
      },
      {
        id: 205,
        constellation: 'The Solar Phoenix',
        name: 'Avatar of Flame',
        type: 'keystone',
        archetype: 'intelligence',
        icon: 'keystone_flame',
        x: -360,
        y: -430,
        connections: [203, 206],
        description: '50% of Physical and Cold converted to Fire. 35% More Fire Damage. Deal no Cosmic damage.',
        stats: { avatarOfFlame: 1.0, fireConvert: 0.5, moreFire: 0.35 }
      },
      {
        id: 206,
        constellation: 'The Solar Phoenix',
        name: 'Solar Corona',
        type: 'keystone',
        archetype: 'intelligence',
        icon: 'keystone_eclipse',
        x: -270,
        y: -460,
        connections: [204, 205],
        description: 'Ignited enemies radiate a blazing solar aura dealing 40% burning damage to nearby foes.',
        stats: { solarCoronaAura: 0.4 }
      },

      // =========================================================================
      // 3. THE STORM FALCON (Northeast / Lightning, Shock & Eldritch Battery)
      // Silhouette: Razor-sharp Thunderbird with Diving Wings
      // =========================================================================
      {
        id: 301,
        constellation: 'The Storm Falcon',
        isEntry: true,
        name: 'Static Current',
        type: 'minor',
        archetype: 'intelligence',
        x: 200,
        y: -280,
        connections: [302],
        description: '+12% Increased Lightning Damage, +12 Maximum Mana. Entry star of The Storm Falcon.',
        stats: { incLightning: 0.12, maxMana: 12 }
      },
      {
        id: 302,
        constellation: 'The Storm Falcon',
        name: 'Storm Talon',
        type: 'minor',
        archetype: 'intelligence',
        x: 240,
        y: -330,
        connections: [301, 303, 304],
        description: '+15% Shock Chance, +8% Cast Speed.',
        stats: { shockChance: 0.15, castSpeed: 0.08 }
      },
      {
        id: 303,
        constellation: 'The Storm Falcon',
        name: 'Thunder Crest',
        type: 'notable',
        archetype: 'intelligence',
        x: 310,
        y: -360,
        connections: [302, 305],
        description: '+20% Increased Spell Damage, +20% Critical Strike Multiplier for Spells.',
        stats: { incSpell: 0.20, spellCritMulti: 0.20 }
      },
      {
        id: 304,
        constellation: 'The Storm Falcon',
        name: 'Arcane Surge',
        type: 'minor',
        archetype: 'intelligence',
        x: 220,
        y: -400,
        connections: [302, 306],
        description: '+30 Maximum Mana, +3.5 Mana Regeneration per second.',
        stats: { maxMana: 30, manaRegen: 3.5 }
      },
      {
        id: 305,
        constellation: 'The Storm Falcon',
        name: 'Stormcaller Apex',
        type: 'keystone',
        archetype: 'intelligence',
        icon: 'keystone_storm',
        x: 360,
        y: -430,
        connections: [303, 306],
        description: '+40% Critical Strike Multiplier for Spells. Shock increases damage taken by up to 50%.',
        stats: { stormcallerApex: 1.0, spellCritMulti: 0.4, maxShockEffect: 0.5 }
      },
      {
        id: 306,
        constellation: 'The Storm Falcon',
        name: 'Eldritch Battery',
        type: 'keystone',
        archetype: 'intelligence',
        icon: 'keystone_arcane',
        x: 270,
        y: -460,
        connections: [304, 305],
        description: 'Energy Shield protects Mana instead of Life. Spend Energy Shield before Mana for skills.',
        stats: { eldritchBattery: 1.0 }
      },

      // =========================================================================
      // 4. THE PHANTOM ARCHER (East / Evasion, Velocity & Close-Range Piercing)
      // Silhouette: Great Bow with Taut String & Piercing Arrowhead
      // =========================================================================
      {
        id: 401,
        constellation: 'The Phantom Archer',
        isEntry: true,
        name: 'Celerity Stride',
        type: 'minor',
        archetype: 'dexterity',
        x: 360,
        y: 60,
        connections: [402],
        description: '+8% Increased Attack Speed, +6% Movement Speed. Entry star of The Phantom Archer.',
        stats: { atkSpeed: 0.08, moveSpeed: 6 }
      },
      {
        id: 402,
        constellation: 'The Phantom Archer',
        name: 'Windrunner Flow',
        type: 'minor',
        archetype: 'dexterity',
        x: 420,
        y: 40,
        connections: [401, 403, 404],
        description: '+10% Increased Attack Damage.',
        stats: { incPhys: 0.10 }
      },
      {
        id: 403,
        constellation: 'The Phantom Archer',
        name: 'Deadeye Precision',
        type: 'notable',
        archetype: 'dexterity',
        x: 480,
        y: 20,
        connections: [402, 405],
        description: '+15% Increased Projectile Damage, Projectiles Pierce 1 additional target.',
        stats: { incProj: 0.15, pierceCount: 1 }
      },
      {
        id: 404,
        constellation: 'The Phantom Archer',
        name: 'Ghost Step',
        type: 'minor',
        archetype: 'dexterity',
        x: 420,
        y: -40,
        connections: [402, 406],
        description: '+25% Increased Evasion Rating, +4% Movement Speed.',
        stats: { evasion: 0.25, moveSpeed: 4 }
      },
      {
        id: 405,
        constellation: 'The Phantom Archer',
        name: 'Point Blank',
        type: 'keystone',
        archetype: 'dexterity',
        icon: 'keystone_archer',
        x: 540,
        y: -20,
        connections: [403, 406],
        description: 'Projectiles deal up to 30% More Damage to targets at close range, diminishing at long range.',
        stats: { pointBlankMax: 0.30 }
      },
      {
        id: 406,
        constellation: 'The Phantom Archer',
        name: 'Acrobatics',
        type: 'keystone',
        archetype: 'dexterity',
        icon: 'keystone_acrobatics',
        x: 480,
        y: -80,
        connections: [404, 405],
        description: 'Grants +15% Chance to Dodge all hits. 40% Less Armor and 30% Less Energy Shield.',
        stats: { acrobatics: 1, dodgeChance: 15, lessArmor: 0.40, lessES: 0.30 }
      },

      // =========================================================================
      // 5. THE NIGHT SERPENT (Southeast / Venom, Chaos Singularity & Miasma)
      // Silhouette: Coiled Serpent with Venomous Fangs
      // =========================================================================
      {
        id: 501,
        constellation: 'The Night Serpent',
        isEntry: true,
        name: 'Venomous Fang',
        type: 'minor',
        archetype: 'dexterity',
        x: 200,
        y: 280,
        connections: [502],
        description: '+10% Poison Chance on Hit, +12% Increased Chaos Damage. Entry star of The Night Serpent.',
        stats: { poisonChance: 0.10, incChaos: 0.12 }
      },
      {
        id: 502,
        constellation: 'The Night Serpent',
        name: 'Noxious Catalyst',
        type: 'minor',
        archetype: 'dexterity',
        x: 240,
        y: 330,
        connections: [501, 503, 504],
        description: '+25% Increased Damage over Time, Poison deals damage 15% faster.',
        stats: { incDot: 0.25, dotFaster: 0.15 }
      },
      {
        id: 503,
        constellation: 'The Night Serpent',
        name: 'Acidic Secretion',
        type: 'notable',
        archetype: 'dexterity',
        x: 310,
        y: 360,
        connections: [502, 505],
        description: '+15% Chaos Resistance, Enemies Poisoned by you have -10% Chaos Resist.',
        stats: { chaosResist: 15, enemyChaosPen: 0.10 }
      },
      {
        id: 504,
        constellation: 'The Night Serpent',
        name: 'Void Whispers',
        type: 'minor',
        archetype: 'dexterity',
        x: 220,
        y: 400,
        connections: [502, 506],
        description: '+15% Increased Chaos Damage, +30 Maximum Energy Shield.',
        stats: { incChaos: 0.15, maxES: 30 }
      },
      {
        id: 505,
        constellation: 'The Night Serpent',
        name: 'Cosmic Catalyst',
        type: 'keystone',
        archetype: 'dexterity',
        icon: 'keystone_venom',
        x: 360,
        y: 430,
        connections: [503, 506],
        description: 'Cosmic skills afflict targets with Cosmic Decay (-10% Cosmic Resist). Slain decaying foes detonate in a Cosmic Miasma.',
        stats: { poisonProlif: 1.0 }
      },
      {
        id: 506,
        constellation: 'The Night Serpent',
        name: 'Chaos Inoculation',
        type: 'keystone',
        archetype: 'dexterity',
        icon: 'keystone_void',
        x: 270,
        y: 460,
        connections: [504, 505],
        description: 'Maximum Life becomes 1. Immune to all Chaos damage. +30% More Maximum Energy Shield.',
        stats: { maxLifeOverride: 1, chaosImmune: 1.0, moreES: 0.3 }
      },

      // =========================================================================
      // 6. THE BLOOD REAPER (Southwest / Vital Sacrifice, Life Leech & Soul Harvest)
      // Silhouette: Death Scythe & Sacrificial Blade
      // =========================================================================
      {
        id: 601,
        constellation: 'The Blood Reaper',
        isEntry: true,
        name: 'Sanguine Rite',
        type: 'minor',
        archetype: 'strength',
        x: -200,
        y: 280,
        connections: [602],
        description: '+25 Maximum Life, +10% Bleed Chance on Hit (Physical skills only). Entry star of The Blood Reaper.',
        stats: { maxLife: 25, bleedChance: 0.10 }
      },
      {
        id: 602,
        constellation: 'The Blood Reaper',
        name: 'Executioner Crest',
        type: 'minor',
        archetype: 'strength',
        x: -240,
        y: 330,
        connections: [601, 603, 604],
        description: '+20% Increased Physical Damage, Deal 25% More Damage against Low Life enemies.',
        stats: { incPhys: 0.20, lowLifeMore: 0.25 }
      },
      {
        id: 603,
        constellation: 'The Blood Reaper',
        name: 'Hemorrhage Surge',
        type: 'notable',
        archetype: 'strength',
        x: -310,
        y: 360,
        connections: [602, 605],
        description: '+18% Increased Bleeding Damage, +35 Maximum Life.',
        stats: { incBleed: 0.18, maxLife: 35 }
      },
      {
        id: 604,
        constellation: 'The Blood Reaper',
        name: 'Soul Leech',
        type: 'minor',
        archetype: 'strength',
        x: -220,
        y: 400,
        connections: [602, 606],
        description: '1.5% of Physical Damage Leeched as Life, +15% Maximum Recovery per Leech.',
        stats: { lifeLeech: 0.015, maxLeechRate: 0.15 }
      },
      {
        id: 605,
        constellation: 'The Blood Reaper',
        name: 'Blood Magic',
        type: 'keystone',
        archetype: 'strength',
        icon: 'keystone_blood',
        x: -360,
        y: 430,
        connections: [603, 606],
        description: 'Removes all Mana. Skills cost Life instead of Mana. 15% More Maximum Life.',
        stats: { bloodMagic: 1.0, moreLife: 0.15 }
      },
      {
        id: 606,
        constellation: 'The Blood Reaper',
        name: 'Soul Reaper',
        type: 'keystone',
        archetype: 'strength',
        icon: 'keystone_reaper',
        x: -270,
        y: 460,
        connections: [604, 605],
        description: 'Killing blows reap enemy souls (up to 10 stacks), granting +1% Physical Damage per soul. Loses 1 stack every 5 seconds.',
        stats: { soulReaper: 1.0, soulReapMax: 10, damagePerSoul: 0.01 }
      }
    ];

    rawNodes.forEach(n => this.nodes.set(n.id, n));
  }
}
