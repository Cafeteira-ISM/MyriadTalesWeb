export interface MapWaypoint {
  id: string;
  name: string;
  act: number;
  levelReq: number;
  type: 'town' | 'field' | 'dungeon' | 'boss';
  x: number;
  y: number;
  connections: string[];
  status: 'locked' | 'unlocked' | 'cleared';
  description: string;
}

export class WorldMapEngine {
  public waypoints: Map<string, MapWaypoint> = new Map();
  public selectedWaypointId: string = 'act1_stage1';
  public currentWaypointId: string = 'act1_stage1'; // Starts at Oakhaven Town
  public currentAct: number = 1;
  public clearedWaypoints: Set<string> = new Set<string>();

  public animTime: number = 0;
  public fontScale: number = 2.5;

  // UI Ornate Textures, Background & Waypoint Sprites
  private ornateSheet: HTMLImageElement | null = null;
  private uiSlices: Record<string, any> = {};
  private mapBg: HTMLImageElement | null = null;

  private texTown: HTMLImageElement | null = null;
  private texMap: HTMLImageElement | null = null;
  private texBoss: HTMLImageElement | null = null;

  public async init() {
    await Promise.all([this.loadUI(), this.loadBackground(), this.loadWaypointTextures()]);
    this.loadActWaypoints(this.currentAct);
  }

  public markZoneCleared(zoneId: string) {
    this.clearedWaypoints.add(zoneId);
    const current = this.waypoints.get(zoneId);
    if (current) {
      current.status = 'cleared';
      // Unlock all connected waypoints
      for (const nextId of current.connections) {
        const nextWp = this.waypoints.get(nextId);
        if (nextWp && nextWp.status === 'locked') {
          nextWp.status = 'unlocked';
        }
      }
    }
  }

  public unlockAllWaypoints() {
    for (let act = 1; act <= 3; act++) {
      this.loadActWaypoints(act);
      for (const [id] of this.waypoints) {
        this.clearedWaypoints.add(id);
      }
    }
    this.loadActWaypoints(this.currentAct);
    for (const wp of this.waypoints.values()) {
      wp.status = 'cleared';
    }
  }

  public setAct(actNumber: number) {
    if (actNumber < 1 || actNumber > 3) return;
    this.currentAct = actNumber;
    this.loadActWaypoints(actNumber);
    // Auto-select first unlocked or cleared waypoint
    for (const wp of this.waypoints.values()) {
      if (wp.status === 'unlocked' || wp.status === 'cleared') {
        this.selectedWaypointId = wp.id;
      }
    }
  }

  private async loadWaypointTextures() {
    const loadOne = (src: string): Promise<HTMLImageElement> => {
      return new Promise<HTMLImageElement>((resolve) => {
        const img = new Image();
        img.src = src;
        if (img.complete) return resolve(img);
        img.onload = () => resolve(img);
        img.onerror = () => resolve(img);
      });
    };

    try {
      const [town, map, boss] = await Promise.all([
        loadOne('/textures/worldmap/waypoint_town.png'),
        loadOne('/textures/worldmap/waypoint_map.png'),
        loadOne('/textures/worldmap/waypoint_boss.png')
      ]);
      this.texTown = town;
      this.texMap = map;
      this.texBoss = boss;
    } catch (e) {
      console.warn('Failed to load waypoint sprite textures', e);
    }
  }

  private async loadBackground() {
    try {
      this.mapBg = new Image();
      this.mapBg.src = '/textures/worldmap/act1_parchment_bg.png';
      await new Promise<void>((resolve) => {
        if (!this.mapBg) return resolve();
        if (this.mapBg.complete) return resolve();
        this.mapBg.onload = () => resolve();
        this.mapBg.onerror = () => resolve();
      });
    } catch (e) {
      console.warn('Failed to load world map background', e);
    }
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
      console.warn('Failed to load ornate UI sheet for WorldMap', e);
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

  public update(dt: number) {
    this.animTime += dt;
  }

  public draw(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    hoverWaypointId?: string | null,
    _mouseX: number = 0,
    _mouseY: number = 0,
    _isMouseDown: boolean = false
  ) {
    // 1. Transparent canvas clearing (keeps outer parchment edges transparent)
    ctx.clearRect(0, 0, width, height);

    // 2. Wide Horizontal Parchment Paper Map (Taskbar Hero style in 16:9)
    this.drawParchmentMap(ctx, width, height);

    // 3. Horizontal Dotted Road / Trail (Left to Right)
    this.drawTrailConnections(ctx);

    // 4. Taskbar Hero Style Circular Waypoint Nodes
    this.drawWaypoints(ctx, hoverWaypointId);

    // 5. Header Title & Act Navigation (< Act >)
    this.drawHeader(ctx, width, _mouseX, _mouseY);
  }

  private drawParchmentMap(ctx: CanvasRenderingContext2D, width: number, height: number) {
    if (this.mapBg && this.mapBg.complete && this.mapBg.naturalWidth > 0) {
      // Draw authentic 16:9 pixel art background image directly across the canvas
      ctx.drawImage(this.mapBg, 0, 0, width, height);
      return;
    }

    const padX = 36;
    const padY = 70;
    const mapW = width - padX * 2;
    const mapH = height - padY - 24;

    ctx.save();

    // Parchment outer burnt / weathered dark brown border
    ctx.fillStyle = '#452b14';
    ctx.fillRect(padX - 4, padY - 4, mapW + 8, mapH + 8);

    // Main parchment aged paper tone (warm sepia / beige #d8c69c)
    ctx.fillStyle = '#d3c299';
    ctx.fillRect(padX, padY, mapW, mapH);

    // Subtle paper noise / aged spots
    ctx.fillStyle = 'rgba(168, 142, 98, 0.18)';
    for (let i = 0; i < 40; i++) {
      const rx = padX + ((i * 137.3) % (mapW - 30));
      const ry = padY + ((i * 219.7) % (mapH - 30));
      const rw = 12 + (i % 6) * 8;
      const rh = 8 + (i % 4) * 6;
      ctx.fillRect(rx, ry, rw, rh);
    }

    // Hand-drawn Compass Rose (Bottom Left - Taskbar Hero iconic detail)
    this.drawCompassRose(ctx, padX + 80, padY + mapH - 80);

    // Hand-drawn Mountains & Trees Silhouettes in Sepia Ink (#8c7650)
    this.drawParchmentIllustrations(ctx, padX, padY, mapW, mapH);

    // Jagged burnt edge simulation
    ctx.fillStyle = '#261709';
    for (let x = padX; x < padX + mapW; x += 12) {
      const h1 = 3 + Math.sin(x * 0.4) * 2;
      ctx.fillRect(x, padY - 2, 8, h1);
      ctx.fillRect(x, padY + mapH - h1 + 2, 8, h1);
    }
    for (let y = padY; y < padY + mapH; y += 12) {
      const w1 = 3 + Math.cos(y * 0.4) * 2;
      ctx.fillRect(padX - 2, y, w1, 8);
      ctx.fillRect(padX + mapW - w1 + 2, y, w1, 8);
    }

    ctx.restore();
  }

  private drawCompassRose(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
    ctx.save();
    ctx.strokeStyle = 'rgba(140, 118, 80, 0.45)';
    ctx.lineWidth = 1.5;

    // Rings
    ctx.beginPath();
    ctx.arc(cx, cy, 38, 0, Math.PI * 2);
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.stroke();

    // 8-pointed star points
    const points = 8;
    for (let i = 0; i < points; i++) {
      const angle = (i * Math.PI * 2) / points;
      const len = i % 2 === 0 ? 46 : 30;
      const px = cx + Math.cos(angle) * len;
      const py = cy + Math.sin(angle) * len;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(px, py);
      ctx.stroke();
    }

    ctx.fillStyle = '#8c7650';
    ctx.font = '6px PressStart2P, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('N', cx, cy - 50);
    ctx.fillText('E', cx + 54, cy + 3);
    ctx.fillText('S', cx, cy + 56);
    ctx.fillText('W', cx - 54, cy + 3);

    ctx.restore();
  }

  private drawParchmentIllustrations(
    ctx: CanvasRenderingContext2D,
    padX: number,
    padY: number,
    mapW: number,
    mapH: number
  ) {
    ctx.save();
    ctx.strokeStyle = '#9e8964';
    ctx.fillStyle = '#b8a47d';
    ctx.lineWidth = 1.2;

    // 1. Mountain Ridges in Top Center & Northwest
    const mountainPeaks = [
      [padX + 220, padY + 70, 45],
      [padX + 290, padY + 55, 60],
      [padX + 370, padY + 65, 50],
      [padX + 560, padY + 60, 55],
      [padX + 640, padY + 50, 65],
      [padX + 720, padY + 70, 45]
    ];

    mountainPeaks.forEach(([mx, my, sz]) => {
      ctx.beginPath();
      ctx.moveTo(mx - sz, my + sz * 0.7);
      ctx.lineTo(mx, my - sz * 0.4);
      ctx.lineTo(mx + sz, my + sz * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Ridge line
      ctx.beginPath();
      ctx.moveTo(mx, my - sz * 0.4);
      ctx.lineTo(mx - sz * 0.1, my + sz * 0.7);
      ctx.stroke();
    });

    // 2. Windmill / Farmlands in Bottom Center
    const wx = padX + 480;
    const wy = padY + mapH - 70;
    ctx.strokeRect(wx - 10, wy - 18, 20, 26);
    ctx.beginPath();
    ctx.moveTo(wx, wy - 18);
    ctx.lineTo(wx, wy - 32);
    ctx.lineTo(wx - 14, wy - 18);
    ctx.lineTo(wx + 14, wy - 18);
    ctx.stroke();

    // 3. Castle Fortress at the End (Far Right - Apex Boss)
    const bx = padX + mapW - 90;
    const by = padY + 110;
    ctx.fillStyle = '#9e8964';
    ctx.fillRect(bx - 28, by - 24, 56, 38);
    // Castle Turrets
    ctx.fillRect(bx - 32, by - 36, 14, 44);
    ctx.fillRect(bx + 18, by - 36, 14, 44);
    ctx.fillRect(bx - 8, by - 44, 16, 24);
    ctx.strokeRect(bx - 28, by - 24, 56, 38);

    // 4. Little Village Houses near Start (Far Left - Town Hub)
    const tx = padX + 90;
    const ty = padY + mapH - 120;
    for (let i = 0; i < 4; i++) {
      const hx = tx + (i % 2) * 26;
      const hy = ty + Math.floor(i / 2) * 22;
      ctx.fillStyle = '#b8a47d';
      ctx.fillRect(hx - 8, hy - 4, 16, 14);
      ctx.strokeRect(hx - 8, hy - 4, 16, 14);
      // Roof
      ctx.fillStyle = '#8b4513';
      ctx.beginPath();
      ctx.moveTo(hx - 10, hy - 4);
      ctx.lineTo(hx, hy - 14);
      ctx.lineTo(hx + 10, hy - 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawTrailConnections(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.lineWidth = 3.0;

    const wpList = Array.from(this.waypoints.values());

    for (let i = 0; i < wpList.length - 1; i++) {
      const from = wpList[i];
      const to = wpList[i + 1];

      // Trail is unlocked (golden amber) ONLY when the originating node has been completed/cleared!
      // If a node is not yet cleared by the player, no outgoing trail to the next zone is golden.
      const isAvailable = from.status === 'cleared' && (to.status === 'cleared' || to.status === 'unlocked');

      if (isAvailable) {
        // Available travel route in warm golden amber #BA8E23
        ctx.strokeStyle = '#BA8E23';
        ctx.setLineDash([5, 5]);
      } else {
        // Inactive / locked dark sepia road #4a3b2a
        ctx.strokeStyle = '#4a3b2a';
        ctx.setLineDash([6, 6]);
      }

      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    }

    ctx.setLineDash([]);
    ctx.restore();
  }

  private drawWaypoints(ctx: CanvasRenderingContext2D, hoverWaypointId?: string | null) {
    this.waypoints.forEach(wp => {
      const isHover = wp.id === hoverWaypointId;
      const isSelected = wp.id === this.selectedWaypointId;
      const isCurrent = wp.id === this.currentWaypointId;

      ctx.save();
      ctx.translate(wp.x, wp.y);

      // Waypoint Pixel Dimensions halved: Map 12x12px, Town 20x20px, Boss 32x32px
      const size = wp.type === 'boss' ? 32 : (wp.type === 'town' ? 20 : 12);
      const halfSize = size / 2;

      // Select sprite texture
      let tex: HTMLImageElement | null = null;
      if (wp.type === 'town') {
        tex = this.texTown;
      } else if (wp.type === 'boss') {
        tex = this.texBoss;
      } else {
        tex = this.texMap;
      }

      // Draw the pixel art waypoint sprite directly without programmatic circle markings
      if (tex && tex.complete && tex.naturalWidth > 0) {
        ctx.drawImage(tex, -halfSize, -halfSize, size, size);
      }

      // 4. Drop text label below/above node with dark sepia ink
      const wpFontSize = Math.max(8, Math.round(8 * (this.fontScale / 1.3)));
      ctx.font = `${wpFontSize}px PressStart2P, monospace`;
      ctx.textAlign = 'center';

      // Alternate label placement slightly up/down for clean reading along the curve
      const labelY = (wp.levelReq % 2 === 0) ? -halfSize - Math.round(wpFontSize * 0.8) : halfSize + Math.round(wpFontSize * 1.4);

      // Determine label color according to status rules:
      // - Locked (not available): Red (#ef4444)
      // - Acquired / Cleared / Current Town (already acquired): Orange (#f97316)
      // - Unlocked (available to go): Green (#22c55e)
      let labelColor = '#ef4444'; // Default Locked: Red
      if (wp.status === 'cleared' || isCurrent) {
        labelColor = '#f97316'; // Acquired / Completed / Town: Orange
      } else if (wp.status === 'unlocked') {
        labelColor = '#22c55e'; // Unlocked / Available to enter: Green
      }

      // If hovering or selected, give a brighter highlight
      if (isHover || isSelected) {
        if (wp.status === 'locked') {
          labelColor = '#f87171'; // Light Red on hover
        } else if (wp.status === 'cleared' || isCurrent) {
          labelColor = '#fbbf24'; // Golden Orange on hover
        } else if (wp.status === 'unlocked') {
          labelColor = '#4ade80'; // Bright Green on hover
        }
      }

      // Dark shadow outline for clarity against the parchment
      ctx.fillStyle = '#0f0a06';
      ctx.fillText(wp.name.toUpperCase(), 1, labelY + 1);
      ctx.fillStyle = labelColor;
      ctx.fillText(wp.name.toUpperCase(), 0, labelY);

      ctx.restore();
    });
  }

  // Draw Floating Act Navigation Ribbon (< ACT I: THE FORSAKEN VALLEY >) Below Persistent Header
  private drawHeader(ctx: CanvasRenderingContext2D, width: number, mouseX: number = 0, mouseY: number = 0) {
    const ribbonW = 540;
    const ribbonH = 44;
    const ribbonX = Math.floor((width - ribbonW) / 2);
    const ribbonY = 74;

    ctx.save();

    // Dark backdrop with rounded corners
    ctx.fillStyle = 'rgba(12, 10, 9, 0.92)';
    ctx.beginPath();
    if (typeof (ctx as any).roundRect === 'function') {
      (ctx as any).roundRect(ribbonX, ribbonY, ribbonW, ribbonH, 8);
    } else {
      ctx.rect(ribbonX, ribbonY, ribbonW, ribbonH);
    }
    ctx.fill();

    // Ornate frame matching the game aesthetic
    this.draw9Slice(ctx, 'panelFrame9-Slice', ribbonX - 2, ribbonY - 2, ribbonW + 4, ribbonH + 4);

    // Decorative corner crests
    this.drawOrnateSprite(ctx, 'ornateDesign2', ribbonX + 10, ribbonY + 12, 28, 20);
    this.drawOrnateSprite(ctx, 'ornateDesign4', ribbonX + ribbonW - 38, ribbonY + 12, 28, 20);

    // Act Titles Map
    const actTitles: Record<number, string> = {
      1: 'ACT I: THE FORSAKEN VALLEY',
      2: 'ACT II: THE SUNKEN CATACOMBS',
      3: 'ACT III: THE CRIMSON PEAKS'
    };
    const title = actTitles[this.currentAct] || `ACT ${this.currentAct}`;

    // Title Banner - Centered
    ctx.fillStyle = '#f87171';
    ctx.font = '10px PressStart2P, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(title, width / 2, ribbonY + 27);

    // Left Arrow Button (< Prev Act)
    if (this.currentAct > 1) {
      const btnLeftX = ribbonX + 44;
      const isHoverLeft = mouseX >= btnLeftX - 16 && mouseX <= btnLeftX + 16 && mouseY >= ribbonY + 8 && mouseY <= ribbonY + 36;
      ctx.fillStyle = isHoverLeft ? '#fef08a' : '#94a3b8';
      ctx.font = '14px PressStart2P, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('<', btnLeftX, ribbonY + 28);
    }

    // Right Arrow Button (> Next Act) - Only if next act is unlocked by defeating previous boss
    const canAdvanceAct = (this.currentAct === 1 && this.clearedWaypoints.has('act1_stage8')) ||
                          (this.currentAct === 2 && this.clearedWaypoints.has('act2_stage8'));

    if (this.currentAct < 3) {
      const btnRightX = ribbonX + ribbonW - 44;
      const isHoverRight = mouseX >= btnRightX - 16 && mouseX <= btnRightX + 16 && mouseY >= ribbonY + 8 && mouseY <= ribbonY + 36;
      ctx.fillStyle = !canAdvanceAct ? '#475569' : (isHoverRight ? '#fef08a' : '#94a3b8');
      ctx.font = '14px PressStart2P, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('>', btnRightX, ribbonY + 28);
    }

    ctx.restore();
  }

  public handleHeaderClick(x: number, y: number, width: number): boolean {
    const ribbonW = 540;
    const ribbonH = 44;
    const ribbonX = Math.floor((width - ribbonW) / 2);
    const ribbonY = 74;

    if (y < ribbonY || y > ribbonY + ribbonH) return false;

    // Click left arrow (<)
    const btnLeftX = ribbonX + 44;
    if (this.currentAct > 1 && x >= btnLeftX - 20 && x <= btnLeftX + 20) {
      this.setAct(this.currentAct - 1);
      return true;
    }

    // Click right arrow (>) - Only allowed if previous boss was defeated
    const canAdvanceAct = (this.currentAct === 1 && this.clearedWaypoints.has('act1_stage8')) ||
                          (this.currentAct === 2 && this.clearedWaypoints.has('act2_stage8'));

    const btnRightX = ribbonX + ribbonW - 44;
    if (this.currentAct < 3 && canAdvanceAct && x >= btnRightX - 20 && x <= btnRightX + 20) {
      this.setAct(this.currentAct + 1);
      return true;
    }

    return false;
  }

  public getWaypointAt(screenX: number, screenY: number): MapWaypoint | null {
    for (const wp of this.waypoints.values()) {
      // Comfortable click radius around exact halved pixel sizes
      const radius = wp.type === 'boss' ? 22 : (wp.type === 'town' ? 16 : 12);
      const d = Math.hypot(wp.x - screenX, wp.y - screenY);
      if (d <= radius) return wp;
    }
    return null;
  }

  // --- ACT PROGRESSION TRAILS (8 STAGES PER ACT, LEFT TO RIGHT) ---
  public loadActWaypoints(act: number) {
    this.waypoints.clear();

    let rawWaypoints: MapWaypoint[] = [];

    if (act === 1) {
      // ACT I: THE FORSAKEN VALLEY (Aligned with Full HD parchment art)
      rawWaypoints = [
        {
          id: 'act1_stage1',
          name: 'Oakhaven Town',
          act: 1,
          levelReq: 1,
          type: 'town',
          x: 480,
          y: 770, // Over thatched-roof village houses
          connections: ['act1_stage2'],
          status: 'unlocked',
          description: 'Safe haven village with merchants, stashes and blacksmiths.'
        },
        {
          id: 'act1_stage2',
          name: 'Whispering Woods',
          act: 1,
          levelReq: 2,
          type: 'field',
          x: 430,
          y: 530, // Dense pine woods east of beach
          connections: ['act1_stage1', 'act1_stage3'],
          status: 'unlocked',
          description: 'Dense dark woodland crawling with wolves and orc scouts.'
        },
        {
          id: 'act1_stage3',
          name: 'Old Iron Mine',
          act: 1,
          levelReq: 3,
          type: 'dungeon',
          x: 620,
          y: 470, // Foothill clearings below northern ridge
          connections: ['act1_stage2', 'act1_stage4'],
          status: 'locked',
          description: 'Collapsed shafts infested with cave bats and mineral golems.'
        },
        {
          id: 'act1_stage4',
          name: 'Forsaken Hamlet',
          act: 1,
          levelReq: 4,
          type: 'field',
          x: 820,
          y: 540, // River curve crossing
          connections: ['act1_stage3', 'act1_stage5'],
          status: 'locked',
          description: 'Burned out village overtaken by wandering corpses and specters.'
        },
        {
          id: 'act1_stage5',
          name: 'Windmill Farmlands',
          act: 1,
          levelReq: 5,
          type: 'field',
          x: 1040,
          y: 560, // Near the wooden windmill & stone bridge
          connections: ['act1_stage4', 'act1_stage6'],
          status: 'locked',
          description: 'Fertile hills guarded by automated farm constructs and bandits.'
        },
        {
          id: 'act1_stage6',
          name: 'Highland Cemetery',
          act: 1,
          levelReq: 6,
          type: 'dungeon',
          x: 1220,
          y: 450, // Dark pine grove entrance to the castle cliff
          connections: ['act1_stage5', 'act1_stage7'],
          status: 'locked',
          description: 'Ancient mausoleums surrounded by choking purple mist and wraiths.'
        },
        {
          id: 'act1_stage7',
          name: 'Castle Steps',
          act: 1,
          levelReq: 8,
          type: 'dungeon',
          x: 1450,
          y: 430, // Base ramparts of the stone fortress
          connections: ['act1_stage6', 'act1_stage8'],
          status: 'locked',
          description: 'High rock gorge gateway leading to the fortress gates.'
        },
        {
          id: 'act1_stage8',
          name: 'The Forsaken Keep',
          act: 1,
          levelReq: 10,
          type: 'boss',
          x: 1650,
          y: 280, // Apex tower of the gothic mountain castle
          connections: ['act1_stage7'],
          status: 'locked',
          description: 'The sovereign throne room. Defeating the Overlord unlocks Act II.'
        }
      ];
    } else if (act === 2) {
      // ACT II: THE SUNKEN CATACOMBS (Waterways, marshlands and river basin)
      const isAct1BossCleared = this.clearedWaypoints.has('act1_stage8');
      rawWaypoints = [
        {
          id: 'act2_stage1',
          name: 'Port of Shadows',
          act: 2,
          levelReq: 12,
          type: 'town',
          x: 320,
          y: 840,
          connections: ['act2_stage2'],
          status: isAct1BossCleared ? 'unlocked' : 'locked',
          description: 'Smuggler outpost built on stilts above the marsh.'
        },
        {
          id: 'act2_stage2',
          name: 'Sunken Docks',
          act: 2,
          levelReq: 14,
          type: 'field',
          x: 520,
          y: 690,
          connections: ['act2_stage1', 'act2_stage3'],
          status: isAct1BossCleared ? 'unlocked' : 'locked',
          description: 'Rotting wooden quays crawling with drowned specters.'
        },
        {
          id: 'act2_stage3',
          name: 'Damp Grotto',
          act: 2,
          levelReq: 16,
          type: 'dungeon',
          x: 740,
          y: 780,
          connections: ['act2_stage2', 'act2_stage4'],
          status: 'locked',
          description: 'Flooded caverns filled with bioluminescent crawlers.'
        },
        {
          id: 'act2_stage4',
          name: 'Ruined Aqueduct',
          act: 2,
          levelReq: 18,
          type: 'field',
          x: 980,
          y: 680,
          connections: ['act2_stage3', 'act2_stage5'],
          status: 'locked',
          description: 'Ancient waterways crumbling into the swamp delta.'
        },
        {
          id: 'act2_stage5',
          name: 'Abyssal Channel',
          act: 2,
          levelReq: 20,
          type: 'field',
          x: 1180,
          y: 780,
          connections: ['act2_stage4', 'act2_stage6'],
          status: 'locked',
          description: 'Gushing subterranean canal leading deeper into the depths.'
        },
        {
          id: 'act2_stage6',
          name: 'The Coral Tombs',
          act: 2,
          levelReq: 22,
          type: 'dungeon',
          x: 1380,
          y: 660,
          connections: ['act2_stage5', 'act2_stage7'],
          status: 'locked',
          description: 'Submerged crypts of fallen seafaring warlords.'
        },
        {
          id: 'act2_stage7',
          name: 'Siren Descent',
          act: 2,
          levelReq: 25,
          type: 'dungeon',
          x: 1540,
          y: 520,
          connections: ['act2_stage6', 'act2_stage8'],
          status: 'locked',
          description: 'A spiral stairway plunging toward the leviathan vault.'
        },
        {
          id: 'act2_stage8',
          name: 'Lair of the Leviathan',
          act: 2,
          levelReq: 28,
          type: 'boss',
          x: 1680,
          y: 360,
          connections: ['act2_stage7'],
          status: 'locked',
          description: 'The ancient aquatic behemoth sleeping in the flooded bay.'
        }
      ];
    } else if (act === 3) {
      // ACT III: THE CRIMSON PEAKS (High mountain jagged ridge and volcanic caldera)
      const isAct2BossCleared = this.clearedWaypoints.has('act2_stage8');
      rawWaypoints = [
        {
          id: 'act3_stage1',
          name: 'Iron Bastion',
          act: 3,
          levelReq: 30,
          type: 'town',
          x: 280,
          y: 720,
          connections: ['act3_stage2'],
          status: isAct2BossCleared ? 'unlocked' : 'locked',
          description: 'Fortified volcano rim outpost manned by dwarven veterans.'
        },
        {
          id: 'act3_stage2',
          name: 'Scorched Slopes',
          act: 3,
          levelReq: 32,
          type: 'field',
          x: 460,
          y: 480,
          connections: ['act3_stage1', 'act3_stage3'],
          status: isAct2BossCleared ? 'unlocked' : 'locked',
          description: 'Steep incline of molten sulfur and obsidian basalt hounds.'
        },
        {
          id: 'act3_stage3',
          name: 'Brimstone Quarry',
          act: 3,
          levelReq: 35,
          type: 'dungeon',
          x: 680,
          y: 340,
          connections: ['act3_stage2', 'act3_stage4'],
          status: 'locked',
          description: 'High altitude excavation overtaken by magma elementals.'
        },
        {
          id: 'act3_stage4',
          name: 'Ashfall Plateau',
          act: 3,
          levelReq: 38,
          type: 'field',
          x: 920,
          y: 280,
          connections: ['act3_stage3', 'act3_stage5'],
          status: 'locked',
          description: 'Plateau shrouded in dense raining soot between mountain ridges.'
        },
        {
          id: 'act3_stage5',
          name: 'Basalt Gate',
          act: 3,
          levelReq: 40,
          type: 'field',
          x: 1140,
          y: 380,
          connections: ['act3_stage4', 'act3_stage6'],
          status: 'locked',
          description: 'Monumental portal carved into volcanic glass.'
        },
        {
          id: 'act3_stage6',
          name: 'Infernal Spire',
          act: 3,
          levelReq: 44,
          type: 'dungeon',
          x: 1350,
          y: 310,
          connections: ['act3_stage5', 'act3_stage7'],
          status: 'locked',
          description: 'Towering chimney of fire surrounded by rivers of magma.'
        },
        {
          id: 'act3_stage7',
          name: 'Caldera Rim',
          act: 3,
          levelReq: 48,
          type: 'dungeon',
          x: 1520,
          y: 420,
          connections: ['act3_stage6', 'act3_stage8'],
          status: 'locked',
          description: 'Crater precipice overlooking the heart of the volcano.'
        },
        {
          id: 'act3_stage8',
          name: 'Heart of the Flame',
          act: 3,
          levelReq: 50,
          type: 'boss',
          x: 1680,
          y: 260,
          connections: ['act3_stage7'],
          status: 'locked',
          description: 'The primordial fire dragon sleeping inside the volcanic core.'
        }
      ];
    }

    rawWaypoints.forEach(w => {
      if (this.clearedWaypoints.has(w.id)) {
        w.status = 'cleared';
      }
      this.waypoints.set(w.id, w);
    });

    // Propagate unlocks to downstream connections
    for (const clearedId of this.clearedWaypoints) {
      const from = this.waypoints.get(clearedId);
      if (from) {
        for (const nextId of from.connections) {
          const nextWp = this.waypoints.get(nextId);
          if (nextWp && nextWp.status === 'locked') {
            nextWp.status = 'unlocked';
          }
        }
      }
    }
  }
}
