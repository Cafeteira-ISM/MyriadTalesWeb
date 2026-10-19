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
  public currentWaypointId: string = 'act1_stage4'; // Player is currently at stage 4 of Act 1
  public currentAct: number = 1;

  public animTime: number = 0;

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

      // Segment is available if:
      // 1. Both nodes are unlocked/cleared, OR
      // 2. The player is at 'from' and 'to' is unlocked/available to travel to, OR
      // 3. 'to' is already cleared
      const isAvailable =
        (from.status === 'cleared' && (to.status === 'cleared' || to.status === 'unlocked')) ||
        (from.id === this.currentWaypointId && to.status === 'unlocked');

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

      // Exact Pixel Dimensions: Map 8x8px, Town 16x16px, Boss 32x32px
      const size = wp.type === 'boss' ? 32 : (wp.type === 'town' ? 16 : 8);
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
      ctx.font = '7px PressStart2P, monospace';
      ctx.textAlign = 'center';

      // Alternate label placement slightly up/down for clean reading along the curve
      const labelY = (wp.levelReq % 2 === 0) ? -halfSize - 8 : halfSize + 14;

      // Dark shadow outline for clarity
      ctx.fillStyle = '#0f0a06';
      ctx.fillText(wp.name.toUpperCase(), 1, labelY + 1);
      ctx.fillStyle = isHover || isSelected ? '#b91c1c' : (wp.status === 'locked' ? '#78716c' : '#292524');
      ctx.fillText(wp.name.toUpperCase(), 0, labelY);

      ctx.restore();
    });
  }

  // Draw Header with Centered Act Title & Navigation Arrows (< and >)
  private drawHeader(ctx: CanvasRenderingContext2D, width: number, mouseX: number = 0, mouseY: number = 0) {
    const hx = 20;
    const hy = 12;
    const hw = width - 40;
    const hh = 48;
    const hr = 12;

    ctx.save();
    ctx.fillStyle = '#0c0a09';
    ctx.beginPath();
    if (typeof (ctx as any).roundRect === 'function') {
      (ctx as any).roundRect(hx, hy, hw, hh, hr);
    } else {
      ctx.moveTo(hx + hr, hy);
      ctx.arcTo(hx + hw, hy, hx + hw, hy + hh, hr);
      ctx.arcTo(hx + hw, hy + hh, hx, hy + hh, hr);
      ctx.arcTo(hx, hy + hh, hx, hy, hr);
      ctx.arcTo(hx, hy, hx + hw, hy, hr);
      ctx.closePath();
    }
    ctx.fill();

    // Ornate frame matching the game exactly
    this.draw9Slice(ctx, 'panelFrame9-Slice', 16, 10, width - 32, 52);

    // Decorative corner crests
    this.drawOrnateSprite(ctx, 'ornateDesign2', 26, 20, 36, 18);
    this.drawOrnateSprite(ctx, 'ornateDesign4', width - 62, 20, 36, 18);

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
    ctx.fillText(title, width / 2, 40);

    // Left Arrow Button (< Prev Act)
    if (this.currentAct > 1) {
      const isHoverLeft = mouseX >= 72 && mouseX <= 104 && mouseY >= 22 && mouseY <= 50;
      ctx.fillStyle = isHoverLeft ? '#fef08a' : '#94a3b8';
      ctx.font = '12px PressStart2P, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('<', 88, 41);
    }

    // Right Arrow Button (> Next Act)
    if (this.currentAct < 3) {
      const isHoverRight = mouseX >= width - 104 && mouseX <= width - 72 && mouseY >= 22 && mouseY <= 50;
      ctx.fillStyle = isHoverRight ? '#fef08a' : '#94a3b8';
      ctx.font = '12px PressStart2P, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('>', width - 88, 41);
    }

    ctx.restore();
  }

  public handleHeaderClick(x: number, y: number, width: number): boolean {
    if (y < 16 || y > 52) return false;

    // Click left arrow
    if (this.currentAct > 1 && x >= 72 && x <= 104) {
      this.setAct(this.currentAct - 1);
      return true;
    }
    // Click right arrow
    if (this.currentAct < 3 && x >= width - 104 && x <= width - 72) {
      this.setAct(this.currentAct + 1);
      return true;
    }
    return false;
  }

  public getWaypointAt(screenX: number, screenY: number): MapWaypoint | null {
    for (const wp of this.waypoints.values()) {
      // Comfortable click radius around exact pixel sizes
      const radius = wp.type === 'boss' ? 18 : (wp.type === 'town' ? 12 : 8);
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
      rawWaypoints = [
        {
          id: 'act1_stage1',
          name: 'Oakhaven Town',
          act: 1,
          levelReq: 1,
          type: 'town',
          x: 95,
          y: 435,
          connections: ['act1_stage2'],
          status: 'cleared',
          description: 'Safe haven village with merchants, stashes and blacksmiths.'
        },
        {
          id: 'act1_stage2',
          name: 'Whispering Woods',
          act: 1,
          levelReq: 2,
          type: 'field',
          x: 190,
          y: 355,
          connections: ['act1_stage1', 'act1_stage3'],
          status: 'cleared',
          description: 'Dense dark woodland crawling with wolves and orc scouts.'
        },
        {
          id: 'act1_stage3',
          name: 'Old Iron Mine',
          act: 1,
          levelReq: 3,
          type: 'dungeon',
          x: 300,
          y: 410,
          connections: ['act1_stage2', 'act1_stage4'],
          status: 'cleared',
          description: 'Collapsed shafts infested with cave bats and mineral golems.'
        },
        {
          id: 'act1_stage4',
          name: 'Forsaken Hamlet',
          act: 1,
          levelReq: 4,
          type: 'field',
          x: 415,
          y: 315,
          connections: ['act1_stage3', 'act1_stage5'],
          status: 'unlocked', // Player current location
          description: 'Burned out village overtaken by wandering corpses and specters.'
        },
        {
          id: 'act1_stage5',
          name: 'Ancient Stone Ring',
          act: 1,
          levelReq: 5,
          type: 'field',
          x: 520,
          y: 375,
          connections: ['act1_stage4', 'act1_stage6'],
          status: 'unlocked',
          description: 'Pulsating stone monoliths channeling primordial lightning near the bridge.'
        },
        {
          id: 'act1_stage6',
          name: 'Highland Cemetery',
          act: 1,
          levelReq: 6,
          type: 'dungeon',
          x: 645,
          y: 290,
          connections: ['act1_stage5', 'act1_stage7'],
          status: 'locked',
          description: 'Ancient mausoleums surrounded by choking purple mist and wraiths.'
        },
        {
          id: 'act1_stage7',
          name: 'Cathedral Steps',
          act: 1,
          levelReq: 8,
          type: 'dungeon',
          x: 755,
          y: 220,
          connections: ['act1_stage6', 'act1_stage8'],
          status: 'locked',
          description: 'High rock gorge gateway leading to the sovereign altar.'
        },
        {
          id: 'act1_stage8',
          name: 'The Putrid Sanctum',
          act: 1,
          levelReq: 10,
          type: 'boss',
          x: 865,
          y: 155,
          connections: ['act1_stage7'],
          status: 'locked',
          description: 'The inner fortress throne. Defeating the lord opens Act II.'
        }
      ];
    } else if (act === 2) {
      // ACT II: River Canyon & Swamp Descent (Starts mid-left, sweeps down through marshlands, then climbs to the eastern lake)
      rawWaypoints = [
        {
          id: 'act2_stage1',
          name: 'Port of Shadows',
          act: 2,
          levelReq: 12,
          type: 'town',
          x: 110,
          y: 280,
          connections: ['act2_stage2'],
          status: 'cleared',
          description: 'Smuggler outpost built on stilts above the marsh.'
        },
        {
          id: 'act2_stage2',
          name: 'Sunken Docks',
          act: 2,
          levelReq: 14,
          type: 'field',
          x: 235,
          y: 330,
          connections: ['act2_stage1', 'act2_stage3'],
          status: 'cleared',
          description: 'Rotting wooden quays crawling with drowned specters.'
        },
        {
          id: 'act2_stage3',
          name: 'Damp Grotto',
          act: 2,
          levelReq: 16,
          type: 'dungeon',
          x: 350,
          y: 435,
          connections: ['act2_stage2', 'act2_stage4'],
          status: 'unlocked',
          description: 'Flooded caverns filled with bioluminescent crawlers.'
        },
        {
          id: 'act2_stage4',
          name: 'Ruined Aqueduct',
          act: 2,
          levelReq: 18,
          type: 'field',
          x: 480,
          y: 460,
          connections: ['act2_stage3', 'act2_stage5'],
          status: 'unlocked',
          description: 'Ancient waterways crumbling into the swamp delta.'
        },
        {
          id: 'act2_stage5',
          name: 'Abyssal Channel',
          act: 2,
          levelReq: 20,
          type: 'field',
          x: 610,
          y: 395,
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
          x: 670,
          y: 260,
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
          x: 770,
          y: 340,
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
          x: 875,
          y: 410,
          connections: ['act2_stage7'],
          status: 'locked',
          description: 'The ancient aquatic behemoth sleeping in the flooded bay.'
        }
      ];
    } else if (act === 3) {
      // ACT III: High Mountain Ridge & Volcanic Peaks (Starts lower valley, climbs north into the jagged peaks, then across the heights)
      rawWaypoints = [
        {
          id: 'act3_stage1',
          name: 'Iron Bastion',
          act: 3,
          levelReq: 30,
          type: 'town',
          x: 105,
          y: 465,
          connections: ['act3_stage2'],
          status: 'cleared',
          description: 'Fortified volcano rim outpost manned by dwarven veterans.'
        },
        {
          id: 'act3_stage2',
          name: 'Scorched Slopes',
          act: 3,
          levelReq: 32,
          type: 'field',
          x: 175,
          y: 250,
          connections: ['act3_stage1', 'act3_stage3'],
          status: 'cleared',
          description: 'Steep incline of molten sulfur and obsidian basalt hounds.'
        },
        {
          id: 'act3_stage3',
          name: 'Brimstone Quarry',
          act: 3,
          levelReq: 35,
          type: 'dungeon',
          x: 295,
          y: 165,
          connections: ['act3_stage2', 'act3_stage4'],
          status: 'cleared',
          description: 'High altitude excavation overtaken by magma elementals.'
        },
        {
          id: 'act3_stage4',
          name: 'Ashfall Plateau',
          act: 3,
          levelReq: 38,
          type: 'field',
          x: 435,
          y: 190,
          connections: ['act3_stage3', 'act3_stage5'],
          status: 'unlocked',
          description: 'Plateau shrouded in dense raining soot between mountain ridges.'
        },
        {
          id: 'act3_stage5',
          name: 'The Molten Bridge',
          act: 3,
          levelReq: 40,
          type: 'field',
          x: 560,
          y: 145,
          connections: ['act3_stage4', 'act3_stage6'],
          status: 'locked',
          description: 'A perilous basalt arch spanned across the northern caldera.'
        },
        {
          id: 'act3_stage6',
          name: 'Dragon Spire',
          act: 3,
          levelReq: 44,
          type: 'dungeon',
          x: 685,
          y: 185,
          connections: ['act3_stage5', 'act3_stage7'],
          status: 'locked',
          description: 'Nesting peaks of infernal drakes and pyromancers.'
        },
        {
          id: 'act3_stage7',
          name: 'Hellfire Citadel',
          act: 3,
          levelReq: 48,
          type: 'dungeon',
          x: 775,
          y: 130,
          connections: ['act3_stage6', 'act3_stage8'],
          status: 'locked',
          description: 'The volcanic palace outer gates over the razor crags.'
        },
        {
          id: 'act3_stage8',
          name: 'The Core of Ruin',
          act: 3,
          levelReq: 50,
          type: 'boss',
          x: 875,
          y: 175,
          connections: ['act3_stage7'],
          status: 'locked',
          description: 'The infernal titan awaiting at the volcanic throne.'
        }
      ];
    }

    rawWaypoints.forEach(w => this.waypoints.set(w.id, w));
  }
}
