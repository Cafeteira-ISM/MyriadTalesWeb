// =============================================================================
// PROCEDURAL MAP ENGINE: RotMG 2.5D Procedural Generation & Spatial Collision
// =============================================================================

export interface MapManifestEntry {
  id: string;
  width: number;
  height: number;
  path: string;
  act?: string;
  biome?: string;
  direction?: string;
}

export interface MapManifest {
  floors: MapManifestEntry[];
  props: MapManifestEntry[];
  walls: MapManifestEntry[];
}

export interface ZoneConfig {
  id: string;
  name: string;
  act: number;
  type: 'town' | 'field' | 'dungeon' | 'boss';
  biome: string;
  desc?: string;
}

export interface PrefabBlueprint {
  width: number;
  height: number;
  floors: (string | null)[][];
  walls: (string | number)[][];
}

export const MAP_GRID_SIZE = 64; // 64x64 tiles
export const TILE_SIZE = 16;      // Base 16x16 px (RotMG authentic)

// Collision layer codes:
// 0: Walkable / Pass-through
// 1: Solid obstacle (Walls, deep water, volcanic fissures) - Blocks hero, mobs, projectiles
// 2: Solid structural prop (Anvils, stone shrines, rock boulders, tree trunks) - Blocks hero, mobs, projectiles
// 3: Destructible prop (Barrels, crates, urns) - Blocks hero & mobs until destroyed, intercepts projectiles
// 4: Water barrier (Deep water) - Blocks hero and land mobs, but allows projectiles
export const COLLISION_WALKABLE = 0;
export const COLLISION_WALL = 1;
export const COLLISION_SOLID_PROP = 2;
export const COLLISION_DESTRUCTIBLE = 3;
export const COLLISION_WATER = 4;

export class ProceduralMapEngine {
  private static instance: ProceduralMapEngine | null = null;

  public static getInstance(): ProceduralMapEngine {
    if (!ProceduralMapEngine.instance) {
      ProceduralMapEngine.instance = new ProceduralMapEngine();
    }
    return ProceduralMapEngine.instance;
  }

  // Texture caches (HTMLImageElement)
  public floorTextures: Map<string, HTMLImageElement> = new Map();
  public propTextures: Map<string, HTMLImageElement> = new Map();
  public wallTextures: Map<string, HTMLImageElement> = new Map();
  public manifest: MapManifest | null = null;
  public isLoaded: boolean = false;

  // Active Zone Map State
  public currentZone: ZoneConfig | null = null;
  public currentSeed: number = 1337;
  public tiles: string[][] = [];        // [y][x] floor tile key
  public props: (string | null)[][] = []; // [y][x] prop or wall key
  public collisionGrid: Uint8Array = new Uint8Array(MAP_GRID_SIZE * MAP_GRID_SIZE);

  // Y-sorting pre-allocated render items buffer
  public propRenderList: { key: string; gx: number; gy: number; sortY: number; tex: HTMLImageElement }[] = [];

  // Prefab blueprints library
  public prefabBlueprints: Record<number, PrefabBlueprint> = {};

  // Static Town Layouts Cache (Act 1, 2, 3)
  public townLayouts: Map<number, { width: number; height: number; floors: string[][]; props: (string | null)[][] }> = new Map();

  private constructor() {
    this.initPrefabBlueprints();
  }

  // ---------------------------------------------------------------------------
  // 1. ASYNC INITIALIZATION & TEXTURE CACHING
  // ---------------------------------------------------------------------------
  public async loadTextures(): Promise<void> {
    if (this.isLoaded) return;

    try {
      const res = await fetch('/textures/maps/maps_manifest.json');
      this.manifest = await res.json();
      if (!this.manifest) return;

      const promises: Promise<void>[] = [];

      // Floors
      for (const f of this.manifest.floors) {
        promises.push(this.loadImage(`/textures/maps/floors/${f.id}.png`).then(img => {
          this.floorTextures.set(f.id, img);
        }).catch(() => {}));
      }

      // Props
      for (const p of this.manifest.props) {
        promises.push(this.loadImage(`/textures/maps/props/${p.id}.png`).then(img => {
          this.propTextures.set(p.id, img);
        }).catch(() => {}));
      }

      // Walls
      for (const w of this.manifest.walls) {
        const actDir = (w.act === 'fv') ? 'act1' : (w.act === 'sc') ? 'act2' : 'act3';
        promises.push(this.loadImage(`/textures/maps/walls/${actDir}/${w.id}.png`).then(img => {
          this.wallTextures.set(w.id, img);
        }).catch(() => {}));
      }

      // Load Fixed Towns (Acts 1-3): Check localStorage first (live editor changes), then fallback to /data/towns/
      for (let act = 1; act <= 3; act++) {
        let loadedFromLocal = false;
        try {
          const localSaved = localStorage.getItem(`myriad_town_act${act}`);
          if (localSaved) {
            const parsed = JSON.parse(localSaved);
            if (parsed && parsed.floors && parsed.props) {
              this.townLayouts.set(act, parsed);
              loadedFromLocal = true;
            }
          }
        } catch (e) {}

        if (!loadedFromLocal) {
          promises.push(
            fetch(`/data/towns/town_act${act}.json`)
              .then(r => r.json())
              .then(data => {
                if (!this.townLayouts.has(act)) {
                  this.townLayouts.set(act, data);
                }
              })
              .catch(err => {
                console.warn(`[ProceduralMapEngine] Could not load town_act${act}.json:`, err);
              })
          );
        }
      }

      await Promise.all(promises);
      this.isLoaded = true;
      console.log(`[ProceduralMapEngine] Loaded ${this.floorTextures.size} floors, ${this.propTextures.size} props, ${this.wallTextures.size} walls, ${this.townLayouts.size} fixed towns.`);
    } catch (err) {
      console.error('[ProceduralMapEngine] Failed to load maps manifest:', err);
    }
  }

  private loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.src = src;
      img.onload = () => resolve(img);
      img.onerror = (e) => reject(e);
    });
  }

  // ---------------------------------------------------------------------------
  // 2. MATHEMATICAL NOISE & PSEUDO-RANDOM HELPERS
  // ---------------------------------------------------------------------------
  private pseudoRandom2D(x: number, y: number, seed: number): number {
    const n = Math.sin(x * 12.9898 + y * 78.233 + seed * 137.54) * 43758.5453123;
    return n - Math.floor(n);
  }

  private smoothNoise2D(x: number, y: number, seed: number): number {
    const iX = Math.floor(x);
    const iY = Math.floor(y);
    const fX = x - iX;
    const fY = y - iY;

    const uX = fX * fX * (3.0 - 2.0 * fX);
    const uY = fY * fY * (3.0 - 2.0 * fY);

    const s00 = this.pseudoRandom2D(iX, iY, seed);
    const s10 = this.pseudoRandom2D(iX + 1, iY, seed);
    const s01 = this.pseudoRandom2D(iX, iY + 1, seed);
    const s11 = this.pseudoRandom2D(iX + 1, iY + 1, seed);

    const top = s00 * (1.0 - uX) + s10 * uX;
    const bottom = s01 * (1.0 - uX) + s11 * uX;
    return top * (1.0 - uY) + bottom * uY;
  }

  private multiOctaveNoise(x: number, y: number, seed: number, octaves: number = 3): number {
    let total = 0;
    let frequency = 0.05;
    let amplitude = 1.0;
    let maxAmp = 0;

    for (let i = 0; i < octaves; i++) {
      total += this.smoothNoise2D(x * frequency, y * frequency, seed + i * 31.7) * amplitude;
      maxAmp += amplitude;
      amplitude *= 0.5;
      frequency *= 2.0;
    }
    return total / maxAmp;
  }

  // ---------------------------------------------------------------------------
  // 3. WALL DIRECTION ROTATION & BIOME ADAPTATION
  // ---------------------------------------------------------------------------
  public rotateWallDirection(wallKey: string, direction: number = 1): string {
    if (!wallKey || typeof wallKey !== 'string' || !wallKey.startsWith('wall_')) return wallKey;
    const parts = wallKey.split('_');
    const prefix = parts.slice(0, 3).join('_');
    let dir = parts.slice(3).join('_');

    const CARDINAL_CW: Record<string, string> = {
      'north': 'east', 'east': 'south', 'south': 'west', 'west': 'north'
    };
    const LEGACY_MAP: Record<string, string> = {
      'corner_nw': 'north', 'corner_ne': 'east', 'corner_se': 'south', 'corner_sw': 'west',
      'pillar': 'south', 't_south': 'south'
    };
    if (LEGACY_MAP[dir]) dir = LEGACY_MAP[dir];

    let curDir = dir;
    const steps = ((direction % 4) + 4) % 4;
    for (let s = 0; s < steps; s++) {
      if (CARDINAL_CW[curDir]) curDir = CARDINAL_CW[curDir];
    }
    return `${prefix}_${curDir}`;
  }

  public adaptWallToBiome(wallKey: string, targetAct: string, targetBiome: string): string {
    if (!wallKey || typeof wallKey !== 'string' || !wallKey.startsWith('wall_')) return wallKey;
    const parts = wallKey.split('_');
    const dir = parts.slice(3).join('_');

    const candidateKey = `wall_${targetAct}_${targetBiome}_${dir}`;
    if (this.wallTextures.has(candidateKey)) return candidateKey;

    if (targetAct === 'sc') {
      const sc = `wall_sc_catacombs_${dir}`;
      if (this.wallTextures.has(sc)) return sc;
    } else if (targetAct === 'mb') {
      const mb = `wall_mb_forge_${dir}`;
      if (this.wallTextures.has(mb)) return mb;
    } else if (targetAct === 'fv') {
      const fv = `wall_fv_town_${dir}`;
      if (this.wallTextures.has(fv)) return fv;
    }
    return wallKey;
  }

  public rotatePrefabBlueprint(bp: PrefabBlueprint, rotCount: number = 0): PrefabBlueprint {
    const count = ((rotCount % 4) + 4) % 4;
    if (!bp || count === 0) return bp;

    let currentFloors = bp.floors.map(row => [...row]);
    let currentWalls = bp.walls.map(row => [...row]);
    let w = bp.width;
    let h = bp.height;

    for (let step = 0; step < count; step++) {
      const nextH = w;
      const nextW = h;
      const nextFloors: (string | null)[][] = Array.from({ length: nextH }, () => Array(nextW).fill(null));
      const nextWalls: (string | number)[][] = Array.from({ length: nextH }, () => Array(nextW).fill(0));

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const nx = h - 1 - y;
          const ny = x;
          if (currentFloors[y]) nextFloors[ny][nx] = currentFloors[y][x];
          const rawWall = currentWalls[y] ? currentWalls[y][x] : 0;
          if (rawWall !== 0) {
            nextWalls[ny][nx] = typeof rawWall === 'string' ? this.rotateWallDirection(rawWall, 1) : rawWall;
          }
        }
      }
      currentFloors = nextFloors;
      currentWalls = nextWalls;
      w = nextW;
      h = nextH;
    }
    return { width: w, height: h, floors: currentFloors, walls: currentWalls };
  }

  // ---------------------------------------------------------------------------
  // 4. ZONE MAP PROCEDURAL GENERATION (24 ZONES)
  // ---------------------------------------------------------------------------
  public generateZone(zone: ZoneConfig, seed: number = 1337): void {
    this.currentZone = zone;
    this.currentSeed = seed;

    // IF ZONE IS A TOWN: Load fixed authoritative town layout (No random seed noise)
    if (zone.type === 'town') {
      // Check localStorage for live updates saved from sandbox editor
      try {
        const localSaved = localStorage.getItem(`myriad_town_act${zone.act}`);
        if (localSaved) {
          const parsed = JSON.parse(localSaved);
          if (parsed && parsed.floors && parsed.props) {
            this.townLayouts.set(zone.act, parsed);
          }
        }
      } catch (e) {}

      const townData = this.townLayouts.get(zone.act);
      if (townData && townData.floors && townData.props) {
        this.tiles = [];
        this.props = [];
        for (let y = 0; y < MAP_GRID_SIZE; y++) {
          this.tiles[y] = [...(townData.floors[y] || [])];
          this.props[y] = [...(townData.props[y] || [])];
        }
        this.rebuildCollisionGrid();
        return;
      }
    }

    let actCode = 'fv';
    if (zone.act === 2) actCode = 'sc';
    else if (zone.act === 3) actCode = 'mb';

    let biomeCode = 'forest';
    if (zone.act === 1) {
      if (zone.biome.includes('town')) biomeCode = 'town';
      else if (zone.biome.includes('stone') || zone.biome.includes('keep') || zone.biome.includes('cemetery')) biomeCode = 'stone';
      else biomeCode = 'forest';
    } else if (zone.act === 2) {
      if (zone.biome.includes('docks') || zone.biome.includes('harbor')) biomeCode = 'docks';
      else biomeCode = 'catacombs';
    } else if (zone.act === 3) {
      if (zone.biome.includes('lava') || zone.biome.includes('molten')) biomeCode = 'lava';
      else biomeCode = 'forge';
    }

    // Select primary, secondary and path tiles
    let primaryTile = 'grass_light';
    let secondaryTile = 'grass_dark';
    let pathTile = 'dirt_path';
    let roomInteriorTile = 'wood_planks';

    if (zone.act === 2) {
      if (zone.biome.includes('docks') || zone.biome.includes('harbor')) {
        primaryTile = 'water_deep'; secondaryTile = 'rotted_planks'; pathTile = 'wood_planks'; roomInteriorTile = 'rotted_planks';
      } else if (zone.biome.includes('swamp') || zone.biome.includes('mire')) {
        primaryTile = 'toxic_mud'; secondaryTile = 'water_deep'; pathTile = 'wet_pebbles'; roomInteriorTile = 'rotted_planks';
      } else if (zone.biome.includes('flooded') || zone.biome.includes('grotto') || zone.biome.includes('sluice')) {
        primaryTile = 'wet_pebbles'; secondaryTile = 'water_deep'; pathTile = 'stone_dungeon'; roomInteriorTile = 'sunken_tiles';
      } else {
        primaryTile = 'sunken_tiles'; secondaryTile = 'water_deep'; pathTile = 'stone_circular'; roomInteriorTile = 'wood_planks';
      }
    } else if (zone.act === 3) {
      if (zone.biome.includes('foundry') || zone.biome.includes('citadel') || zone.biome.includes('forge')) {
        primaryTile = 'metal_grate'; secondaryTile = 'obsidian_ground'; pathTile = 'molten_cracks'; roomInteriorTile = 'metal_grate';
      } else if (zone.biome.includes('sulfur')) {
        primaryTile = 'sulfur_crust'; secondaryTile = 'ash_ground'; pathTile = 'molten_cracks'; roomInteriorTile = 'obsidian_ground';
      } else if (zone.biome.includes('ash')) {
        primaryTile = 'ash_ground'; secondaryTile = 'obsidian_ground'; pathTile = 'molten_cracks'; roomInteriorTile = 'metal_grate';
      } else if (zone.biome.includes('lava') || zone.biome.includes('core')) {
        primaryTile = 'obsidian_ground'; secondaryTile = 'lava_honeycomb'; pathTile = 'molten_cracks'; roomInteriorTile = 'molten_cracks';
      } else {
        primaryTile = 'obsidian_ground'; secondaryTile = 'lava_honeycomb'; pathTile = 'ash_ground'; roomInteriorTile = 'metal_grate';
      }
    } else {
      // Act 1
      if (zone.biome === 'town_wood') {
        primaryTile = 'dirt_path'; secondaryTile = 'grass_light'; pathTile = 'wood_planks'; roomInteriorTile = 'wood_planks';
      } else if (zone.biome.includes('autumn') || zone.biome.includes('farmlands')) {
        primaryTile = 'autumn_leaves'; secondaryTile = 'grass_light'; pathTile = 'dirt_path'; roomInteriorTile = 'wood_planks';
      } else if (zone.biome.includes('village') || zone.biome.includes('hamlet')) {
        primaryTile = 'ruined_tiles'; secondaryTile = 'dirt_path'; pathTile = 'mossy_cobblestone'; roomInteriorTile = 'wood_planks';
      } else if (zone.biome.includes('cemetery')) {
        primaryTile = 'cemetery_soil'; secondaryTile = 'mossy_cobblestone'; pathTile = 'stone_dungeon'; roomInteriorTile = 'stone_circular';
      } else if (zone.biome.includes('stone') || zone.biome.includes('castle') || zone.biome.includes('keep')) {
        primaryTile = 'stone_dungeon'; secondaryTile = 'mossy_cobblestone'; pathTile = 'stone_circular'; roomInteriorTile = 'stone_circular';
      } else {
        primaryTile = 'grass_light'; secondaryTile = 'grass_dark'; pathTile = 'mossy_cobblestone'; roomInteriorTile = 'stone_dungeon';
      }
    }

    // 1. Initialize Grids
    this.tiles = [];
    this.props = [];
    this.collisionGrid.fill(COLLISION_WALKABLE);

    for (let y = 0; y < MAP_GRID_SIZE; y++) {
      this.tiles[y] = [];
      this.props[y] = [];
      for (let x = 0; x < MAP_GRID_SIZE; x++) {
        this.tiles[y][x] = primaryTile;
        this.props[y][x] = null;
      }
    }

    // 2. Multi-Octave Organic Biome Distribution
    for (let y = 0; y < MAP_GRID_SIZE; y++) {
      for (let x = 0; x < MAP_GRID_SIZE; x++) {
        const noiseVal = this.multiOctaveNoise(x, y, seed, 4);
        if (noiseVal > 0.58) {
          this.tiles[y][x] = secondaryTile;
        } else if (noiseVal < 0.35) {
          this.tiles[y][x] = pathTile;
        }
      }
    }

    // 3. Stamp Handcrafted Prefabs for Town and Boss Zones
    const stampPrefab = (prefabId: number, startX: number, startY: number, angle: number = 0) => {
      const rawBp = this.prefabBlueprints[prefabId];
      if (!rawBp) return;
      const bp = (angle > 0) ? this.rotatePrefabBlueprint(rawBp, angle) : rawBp;

      for (let py = 0; py < bp.height; py++) {
        for (let px = 0; px < bp.width; px++) {
          const rawFloor = bp.floors && bp.floors[py] ? bp.floors[py][px] : null;
          const wVal = bp.walls && bp.walls[py] ? bp.walls[py][px] : 0;
          const gx = startX + px;
          const gy = startY + py;

          if (gx >= 0 && gx < MAP_GRID_SIZE && gy >= 0 && gy < MAP_GRID_SIZE) {
            if (rawFloor && rawFloor !== 'empty') {
              if (rawFloor === 'wood_planks') this.tiles[gy][gx] = roomInteriorTile;
              else if (rawFloor === 'dirt_path') this.tiles[gy][gx] = pathTile;
              else if (rawFloor === 'stone_dungeon') this.tiles[gy][gx] = 'stone_dungeon';
              else if (rawFloor === 'stone_circular') this.tiles[gy][gx] = 'stone_circular';
            }
            if (wVal && wVal !== 0 && typeof wVal === 'string') {
              this.props[gy][gx] = this.adaptWallToBiome(wVal, actCode, biomeCode);
            }
          }
        }
      }
    };

    if (zone.type === 'town') {
      const house1Angle = Math.floor(this.pseudoRandom2D(seed, 101, 1) * 4);
      const house1X = 12 + Math.floor(this.pseudoRandom2D(seed, 11, 1) * 6);
      const house1Y = 14 + Math.floor(this.pseudoRandom2D(seed, 22, 2) * 6);
      stampPrefab(1, house1X, house1Y, house1Angle);

      const house2Angle = Math.floor(this.pseudoRandom2D(seed, 202, 2) * 4);
      const house2X = 36 + Math.floor(this.pseudoRandom2D(seed, 33, 3) * 6);
      const house2Y = 14 + Math.floor(this.pseudoRandom2D(seed, 44, 4) * 6);
      stampPrefab(1, house2X, house2Y, house2Angle);

      const house3Angle = Math.floor(this.pseudoRandom2D(seed, 303, 3) * 4);
      const house3X = 14 + Math.floor(this.pseudoRandom2D(seed, 55, 5) * 8);
      const house3Y = 38 + Math.floor(this.pseudoRandom2D(seed, 66, 6) * 6);
      stampPrefab(1, house3X, house3Y, house3Angle);

      stampPrefab(2, 26, 28, 0);

      if (zone.biome.includes('harbor') || zone.biome.includes('docks')) {
        stampPrefab(3, 20, 8, 0);
      }
    } else if (zone.type === 'boss') {
      const bossPrefabChoices = [2, 1, 4, 5, 2];
      const choiceIdx = Math.floor(this.pseudoRandom2D(seed, 777, 1) * bossPrefabChoices.length);
      const chosenPrefabId = bossPrefabChoices[choiceIdx];
      const bossAngle = Math.floor(this.pseudoRandom2D(seed, 888, 2) * 4);
      const rawBp = this.prefabBlueprints[chosenPrefabId];
      const bp = rawBp ? this.rotatePrefabBlueprint(rawBp, bossAngle) : null;

      const arenaW = bp ? bp.width : 26;
      const arenaH = bp ? bp.height : 26;
      const arenaX = Math.floor((MAP_GRID_SIZE - arenaW) / 2);
      const arenaY = Math.floor((MAP_GRID_SIZE - arenaH) / 2);

      stampPrefab(chosenPrefabId, arenaX, arenaY, bossAngle);
    }

    // 4. Natural Doodads Scattering (Calibrated 50% density)
    for (let y = 4; y < MAP_GRID_SIZE - 4; y++) {
      for (let x = 4; x < MAP_GRID_SIZE - 4; x++) {
        if (this.props[y][x]) continue;

        const propNoise = this.multiOctaveNoise(x + 100, y + 100, seed + 999, 2);
        const r = this.pseudoRandom2D(x, y, seed);

        if (zone.biome === 'forest_grass') {
          if (propNoise > 0.70 && r < 0.14) {
            this.props[y][x] = 'prop_tree_pine';
          } else if (r < 0.01) {
            this.props[y][x] = 'prop_rock_gray';
          } else if (r < 0.018) {
            this.props[y][x] = 'prop_tree_dead';
          } else if (r < 0.023) {
            this.props[y][x] = 'prop_shrine_stone';
          }
        } else if (zone.biome === 'town_wood') {
          if (r < 0.02) this.props[y][x] = 'prop_barrel';
          else if (r < 0.04) this.props[y][x] = 'prop_crate_wood';
          else if (r < 0.055) this.props[y][x] = 'prop_torch_post';
        } else if (zone.biome.includes('autumn') || zone.biome.includes('farmlands')) {
          if (r < 0.03) this.props[y][x] = 'prop_hay_bale';
          else if (r < 0.045) this.props[y][x] = 'prop_crate_wood';
          else if (r < 0.06) this.props[y][x] = 'prop_tree_pine';
        } else if (zone.biome === 'cemetery_graves' || zone.biome.includes('cemetery')) {
          if (r < 0.03) this.props[y][x] = 'prop_cross_grave';
          else if (r < 0.045) this.props[y][x] = 'prop_tree_dead';
          else if (r < 0.055) this.props[y][x] = 'prop_shrine_stone';
          else if (r < 0.065) this.props[y][x] = 'prop_rock_gray';
        } else if (zone.biome.includes('docks') || zone.biome.includes('harbor')) {
          if (r < 0.02) this.props[y][x] = 'prop_dock_bollard';
          else if (r < 0.04) this.props[y][x] = 'prop_barrel';
          else if (r < 0.06) this.props[y][x] = 'prop_crate_wood';
        } else if (zone.biome.includes('swamp') || zone.biome.includes('mire')) {
          if (r < 0.03) this.props[y][x] = 'prop_toxic_mushroom';
          else if (r < 0.045) this.props[y][x] = 'prop_ribcage_bones';
          else if (r < 0.06) this.props[y][x] = 'prop_tree_dead';
        } else if (zone.biome.includes('flooded') || zone.biome.includes('grotto') || zone.biome.includes('temple') || zone.biome.includes('sluice')) {
          if (r < 0.025) this.props[y][x] = 'prop_urn_sunken';
          else if (r < 0.04) this.props[y][x] = 'prop_ribcage_bones';
          else if (r < 0.055) this.props[y][x] = 'prop_rock_gray';
        } else if (zone.biome.includes('foundry') || zone.biome.includes('citadel') || zone.biome.includes('forge')) {
          if (r < 0.025) this.props[y][x] = 'prop_anvil_iron';
          else if (r < 0.045) this.props[y][x] = 'prop_chain_spire';
          else if (r < 0.06) this.props[y][x] = 'prop_rock_gray';
        } else if (zone.biome.includes('sulfur')) {
          if (r < 0.035) this.props[y][x] = 'prop_crystal_sulfur';
          else if (r < 0.05) this.props[y][x] = 'prop_lava_geyser';
          else if (r < 0.065) this.props[y][x] = 'prop_rock_gray';
        } else if (zone.biome.includes('lava') || zone.biome.includes('molten') || zone.biome.includes('ash')) {
          if (r < 0.03) this.props[y][x] = 'prop_lava_geyser';
          else if (r < 0.045) this.props[y][x] = 'prop_chain_spire';
          else if (r < 0.06) this.props[y][x] = 'prop_rock_gray';
        } else if (zone.biome.includes('stone') || zone.biome.includes('cave')) {
          if (r < 0.025) this.props[y][x] = 'prop_rock_gray';
          else if (r < 0.04) this.props[y][x] = 'prop_shrine_stone';
        }
      }
    }

    // 5. Build Authoritative Spatial Collision Grid
    this.rebuildCollisionGrid();
  }

  // ---------------------------------------------------------------------------
  // 5. SPATIAL COLLISION CALCULATION
  // ---------------------------------------------------------------------------
  public rebuildCollisionGrid(): void {
    for (let y = 0; y < MAP_GRID_SIZE; y++) {
      for (let x = 0; x < MAP_GRID_SIZE; x++) {
        const idx = y * MAP_GRID_SIZE + x;
        const propKey = this.props[y][x];
        const floorKey = this.tiles[y][x];

        // Deep water is impassable for movement
        if (floorKey === 'water_deep') {
          this.collisionGrid[idx] = COLLISION_WATER;
          continue;
        }

        if (!propKey) {
          this.collisionGrid[idx] = COLLISION_WALKABLE;
          continue;
        }

        // Walls
        if (propKey.startsWith('wall_')) {
          this.collisionGrid[idx] = COLLISION_WALL;
          continue;
        }

        // Solid structural props
        if (
          propKey === 'prop_rock_gray' ||
          propKey === 'prop_anvil_iron' ||
          propKey === 'prop_tree_pine' ||
          propKey === 'prop_tree_dead' ||
          propKey === 'prop_shrine_stone' ||
          propKey === 'prop_dock_bollard' ||
          propKey === 'prop_chain_spire'
        ) {
          this.collisionGrid[idx] = COLLISION_SOLID_PROP;
          continue;
        }

        // Destructibles
        if (
          propKey === 'prop_barrel' ||
          propKey === 'prop_crate_wood' ||
          propKey === 'prop_urn_sunken'
        ) {
          this.collisionGrid[idx] = COLLISION_DESTRUCTIBLE;
          continue;
        }

        // Decorative props (walkable)
        this.collisionGrid[idx] = COLLISION_WALKABLE;
      }
    }
  }

  // Query collision at specific world coordinate
  public getCollisionAt(worldX: number, worldY: number): number {
    const gx = Math.floor(worldX / TILE_SIZE);
    const gy = Math.floor(worldY / TILE_SIZE);
    if (gx < 0 || gx >= MAP_GRID_SIZE || gy < 0 || gy >= MAP_GRID_SIZE) {
      return COLLISION_WALL; // Map perimeter bounds are solid
    }
    return this.collisionGrid[gy * MAP_GRID_SIZE + gx];
  }

  public isWalkable(worldX: number, worldY: number, radius: number = 6): boolean {
    // Check 4 bounding points around entity circle
    const c1 = this.getCollisionAt(worldX - radius, worldY - radius);
    const c2 = this.getCollisionAt(worldX + radius, worldY - radius);
    const c3 = this.getCollisionAt(worldX - radius, worldY + radius);
    const c4 = this.getCollisionAt(worldX + radius, worldY + radius);

    const isSolid = (c: number) => c === COLLISION_WALL || c === COLLISION_SOLID_PROP || c === COLLISION_DESTRUCTIBLE || c === COLLISION_WATER;
    return !isSolid(c1) && !isSolid(c2) && !isSolid(c3) && !isSolid(c4);
  }

  public blocksProjectiles(worldX: number, worldY: number): boolean {
    const col = this.getCollisionAt(worldX, worldY);
    // Walls and solid props block projectiles; water and grass do not
    return col === COLLISION_WALL || col === COLLISION_SOLID_PROP || col === COLLISION_DESTRUCTIBLE;
  }

  // Find the nearest safe walkable world coordinates starting from a target position
  public findSafeSpawnTile(targetX: number = 512, targetY: number = 512, radius: number = 8): { x: number; y: number } {
    if (this.isWalkable(targetX, targetY, radius)) {
      return { x: targetX, y: targetY };
    }

    const startGx = Math.max(2, Math.min(MAP_GRID_SIZE - 3, Math.floor(targetX / TILE_SIZE)));
    const startGy = Math.max(2, Math.min(MAP_GRID_SIZE - 3, Math.floor(targetY / TILE_SIZE)));

    // Search outwards in spirals / rings up to 24 tiles away
    for (let r = 1; r < 24; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue; // Only perimeter of current ring
          const gx = startGx + dx;
          const gy = startGy + dy;
          if (gx >= 2 && gx < MAP_GRID_SIZE - 2 && gy >= 2 && gy < MAP_GRID_SIZE - 2) {
            const wx = gx * TILE_SIZE + TILE_SIZE / 2;
            const wy = gy * TILE_SIZE + TILE_SIZE / 2;
            if (this.isWalkable(wx, wy, radius)) {
              return { x: wx, y: wy };
            }
          }
        }
      }
    }

    return { x: targetX, y: targetY };
  }

  // ---------------------------------------------------------------------------
  // 6. CAMERA CULLED RENDERING LOOP (Zero GC Spikes)
  // ---------------------------------------------------------------------------
  public renderFloors(ctx: CanvasRenderingContext2D, cameraX: number, cameraY: number, halfW: number, halfH: number): void {
    const minGx = Math.max(0, Math.floor((cameraX - halfW) / TILE_SIZE));
    const maxGx = Math.min(MAP_GRID_SIZE - 1, Math.ceil((cameraX + halfW) / TILE_SIZE));
    const minGy = Math.max(0, Math.floor((cameraY - halfH) / TILE_SIZE));
    const maxGy = Math.min(MAP_GRID_SIZE - 1, Math.ceil((cameraY + halfH) / TILE_SIZE));

    for (let gy = minGy; gy <= maxGy; gy++) {
      for (let gx = minGx; gx <= maxGx; gx++) {
        const floorKey = this.tiles[gy][gx];
        const tex = this.floorTextures.get(floorKey);
        if (tex) {
          // Render with 1px overlap to prevent subpixel seams / tile bleeding gaps under camera zoom
          ctx.drawImage(tex, gx * TILE_SIZE, gy * TILE_SIZE, TILE_SIZE + 1, TILE_SIZE + 1);
        }
      }
    }
  }

  public populateVisibleProps(cameraX: number, cameraY: number, halfW: number, halfH: number): void {
    this.propRenderList.length = 0;

    const minGx = Math.max(0, Math.floor((cameraX - halfW) / TILE_SIZE));
    const maxGx = Math.min(MAP_GRID_SIZE - 1, Math.ceil((cameraX + halfW) / TILE_SIZE));
    // Include 2 extra rows above for 24px height walls/trees
    const minGy = Math.max(0, Math.floor((cameraY - halfH) / TILE_SIZE) - 2);
    const maxGy = Math.min(MAP_GRID_SIZE - 1, Math.ceil((cameraY + halfH) / TILE_SIZE));

    for (let gy = minGy; gy <= maxGy; gy++) {
      for (let gx = minGx; gx <= maxGx; gx++) {
        const propKey = this.props[gy][gx];
        if (!propKey) continue;

        let tex = this.wallTextures.get(propKey);
        if (!tex) tex = this.propTextures.get(propKey);
        if (!tex) continue;

        const sortY = (gy + 1) * TILE_SIZE;
        this.propRenderList.push({
          key: propKey,
          gx,
          gy,
          sortY,
          tex
        });
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 7. PREFAB BLUEPRINTS SPECIFICATION
  // ---------------------------------------------------------------------------
  private initPrefabBlueprints(): void {
    this.prefabBlueprints[1] = {
      width: 10,
      height: 9,
      floors: [
        ["grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light"],
        ["grass_light","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","grass_light"],
        ["grass_light","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","grass_light"],
        ["grass_light","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","grass_light"],
        ["grass_light","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","grass_light"],
        ["grass_light","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","grass_light"],
        ["grass_light","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","grass_light"],
        ["grass_light","grass_light","grass_light","grass_light","dirt_path","dirt_path","grass_light","grass_light","grass_light","grass_light"],
        ["grass_light","grass_light","grass_light","grass_light","dirt_path","dirt_path","grass_light","grass_light","grass_light","grass_light"]
      ],
      walls: [
        ["wall_fv_town_corner_sw","wall_fv_town_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_corner_se"],
        ["wall_fv_town_pillar",0,0,0,0,0,0,0,0,"wall_fv_town_pillar"],
        ["wall_fv_town_pillar",0,0,0,0,0,0,0,0,"wall_fv_town_pillar"],
        ["wall_fv_town_pillar",0,0,0,0,0,0,0,0,"wall_fv_town_pillar"],
        ["wall_fv_town_pillar",0,0,0,0,0,0,0,0,"wall_fv_town_pillar"],
        ["wall_fv_town_pillar",0,0,0,0,0,0,0,0,"wall_fv_town_pillar"],
        ["wall_fv_town_pillar",0,0,0,0,0,0,0,0,"wall_fv_town_pillar"],
        ["wall_fv_town_corner_sw","wall_fv_town_south","wall_fv_town_south","wall_fv_town_corner_se",0,0,"wall_fv_town_corner_sw","wall_fv_town_south","wall_fv_town_south","wall_fv_town_corner_se"],
        [0,0,0,0,0,0,0,0,0,0]
      ]
    };

    this.prefabBlueprints[2] = {
      width: 13,
      height: 13,
      floors: [
        ["grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light"],
        ["grass_light","grass_light","grass_light","grass_light","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","grass_light","grass_light","grass_light","grass_light"],
        ["grass_light","grass_light","grass_light","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","grass_light","grass_light","grass_light"],
        ["grass_light","grass_light","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","grass_light","grass_light"],
        ["grass_light","stone_dungeon","stone_dungeon","stone_dungeon","stone_circular","stone_circular","stone_circular","stone_circular","stone_circular","stone_dungeon","stone_dungeon","stone_dungeon","grass_light"],
        ["grass_light","stone_dungeon","stone_dungeon","stone_dungeon","stone_circular","stone_circular","stone_circular","stone_circular","stone_circular","stone_dungeon","stone_dungeon","stone_dungeon","grass_light"],
        ["grass_light","stone_dungeon","stone_dungeon","stone_dungeon","stone_circular","stone_circular","stone_circular","stone_circular","stone_circular","stone_dungeon","stone_dungeon","stone_dungeon","grass_light"],
        ["grass_light","stone_dungeon","stone_dungeon","stone_dungeon","stone_circular","stone_circular","stone_circular","stone_circular","stone_circular","stone_dungeon","stone_dungeon","stone_dungeon","grass_light"],
        ["grass_light","stone_dungeon","stone_dungeon","stone_dungeon","stone_circular","stone_circular","stone_circular","stone_circular","stone_circular","stone_dungeon","stone_dungeon","stone_dungeon","grass_light"],
        ["grass_light","grass_light","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","grass_light","grass_light"],
        ["grass_light","grass_light","grass_light","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","grass_light","grass_light","grass_light"],
        ["grass_light","grass_light","grass_light","grass_light","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","grass_light","grass_light","grass_light","grass_light"],
        ["grass_light","grass_light","grass_light","grass_light","grass_light","dirt_path","dirt_path","dirt_path","grass_light","grass_light","grass_light","grass_light","grass_light"]
      ],
      walls: [
        [0,0,0,"wall_fv_town_corner_sw","wall_fv_town_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_corner_se",0,0,0],
        [0,0,"wall_fv_town_corner_sw","wall_fv_town_t_south",0,0,0,0,0,"wall_fv_town_t_south","wall_fv_town_corner_se",0,0],
        [0,"wall_fv_town_corner_sw","wall_fv_town_t_south",0,0,0,0,0,0,0,"wall_fv_town_t_south","wall_fv_town_corner_se",0],
        ["wall_fv_town_corner_sw","wall_fv_town_t_south",0,0,0,0,0,0,0,0,0,"wall_fv_town_t_south","wall_fv_town_corner_se"],
        ["wall_fv_town_pillar",0,0,0,0,0,0,0,0,0,0,0,"wall_fv_town_pillar"],
        ["wall_fv_town_pillar",0,0,0,0,0,0,0,0,0,0,0,"wall_fv_town_pillar"],
        ["wall_fv_town_pillar",0,0,0,0,0,0,0,0,0,0,0,"wall_fv_town_pillar"],
        ["wall_fv_town_pillar",0,0,0,0,0,0,0,0,0,0,0,"wall_fv_town_pillar"],
        ["wall_fv_town_pillar",0,0,0,0,0,0,0,0,0,0,0,"wall_fv_town_pillar"],
        ["wall_fv_town_corner_sw","wall_fv_town_t_south",0,0,0,0,0,0,0,0,0,"wall_fv_town_t_south","wall_fv_town_corner_se"],
        [0,"wall_fv_town_corner_sw","wall_fv_town_t_south",0,0,0,0,0,0,0,"wall_fv_town_t_south","wall_fv_town_corner_se",0],
        [0,0,"wall_fv_town_corner_sw","wall_fv_town_t_south",0,0,0,0,0,"wall_fv_town_t_south","wall_fv_town_corner_se",0,0],
        [0,0,0,"wall_fv_town_corner_sw","wall_fv_town_corner_se",0,0,0,"wall_fv_town_corner_sw","wall_fv_town_corner_se",0,0,0]
      ]
    };

    this.prefabBlueprints[3] = {
      width: 24,
      height: 11,
      floors: [
        ["grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light"],
        ["grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light"],
        ["water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep"],
        ["water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep"],
        ["water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep"],
        ["water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep"],
        ["water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep"],
        ["water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep"],
        ["water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep","water_deep"],
        ["grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light"],
        ["grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","wood_planks","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light"]
      ],
      walls: [
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
        [0,0,0,0,0,0,0,0,0,"wall_fv_town_t_south",0,0,0,0,"wall_fv_town_t_south",0,0,0,0,0,0,0,0,0],
        [0,0,0,0,0,0,0,0,0,"wall_fv_town_pillar",0,0,0,0,"wall_fv_town_pillar",0,0,0,0,0,0,0,0,0],
        [0,0,0,0,0,0,0,0,0,"wall_fv_town_pillar",0,0,0,0,"wall_fv_town_pillar",0,0,0,0,0,0,0,0,0],
        [0,0,0,0,0,0,0,0,0,"wall_fv_town_pillar",0,0,0,0,"wall_fv_town_pillar",0,0,0,0,0,0,0,0,0],
        [0,0,0,0,0,0,0,0,0,"wall_fv_town_pillar",0,0,0,0,"wall_fv_town_pillar",0,0,0,0,0,0,0,0,0],
        [0,0,0,0,0,0,0,0,0,"wall_fv_town_pillar",0,0,0,0,"wall_fv_town_pillar",0,0,0,0,0,0,0,0,0],
        [0,0,0,0,0,0,0,0,0,"wall_fv_town_t_south",0,0,0,0,"wall_fv_town_t_south",0,0,0,0,0,0,0,0,0],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]
      ]
    };

    this.prefabBlueprints[4] = {
      width: 18,
      height: 18,
      floors: [
        ["grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light"],
        ["grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light"],
        ["grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light"],
        ["grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light"],
        ["grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light"],
        ["grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light"],
        ["stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon"],
        ["stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon"],
        ["stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon"],
        ["stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon"],
        ["stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon"],
        ["stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon"],
        ["grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light"],
        ["grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light"],
        ["grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light"],
        ["grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light"],
        ["grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light"],
        ["grass_light","grass_light","grass_light","grass_light","grass_light","grass_light","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light"]
      ],
      walls: [
        [0,0,0,0,0,"wall_fv_town_t_south",0,0,0,0,0,0,"wall_fv_town_t_south",0,0,0,0,0],
        [0,0,0,0,0,"wall_fv_town_pillar",0,0,0,0,0,0,"wall_fv_town_pillar",0,0,0,0,0],
        [0,0,0,0,0,"wall_fv_town_pillar",0,0,0,0,0,0,"wall_fv_town_pillar",0,0,0,0,0],
        [0,0,0,0,0,"wall_fv_town_pillar",0,0,0,0,0,0,"wall_fv_town_pillar",0,0,0,0,0],
        [0,0,0,0,0,"wall_fv_town_pillar",0,0,0,0,0,0,"wall_fv_town_pillar",0,0,0,0,0],
        ["wall_fv_town_t_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_t_south",0,0,0,0,0,0,"wall_fv_town_t_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_t_south"],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
        ["wall_fv_town_t_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_t_south",0,0,0,0,0,0,"wall_fv_town_t_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_t_south"],
        [0,0,0,0,0,"wall_fv_town_pillar",0,0,0,0,0,0,"wall_fv_town_pillar",0,0,0,0,0],
        [0,0,0,0,0,"wall_fv_town_pillar",0,0,0,0,0,0,"wall_fv_town_pillar",0,0,0,0,0],
        [0,0,0,0,0,"wall_fv_town_pillar",0,0,0,0,0,0,"wall_fv_town_pillar",0,0,0,0,0],
        [0,0,0,0,0,"wall_fv_town_pillar",0,0,0,0,0,0,"wall_fv_town_pillar",0,0,0,0,0],
        [0,0,0,0,0,"wall_fv_town_t_south",0,0,0,0,0,0,"wall_fv_town_t_south",0,0,0,0,0]
      ]
    };

    this.prefabBlueprints[5] = {
      width: 12,
      height: 12,
      floors: [
        ["stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon"],
        ["stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon"],
        ["stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon"],
        ["stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon"],
        ["stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon"],
        ["stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon"],
        ["stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light"],
        ["stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light"],
        ["stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light"],
        ["stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light"],
        ["stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light"],
        ["stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","stone_dungeon","grass_light","grass_light","grass_light","grass_light","grass_light","grass_light"]
      ],
      walls: [
        ["wall_fv_town_t_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_t_south"],
        ["wall_fv_town_pillar",0,0,0,0,0,0,0,0,0,0,"wall_fv_town_pillar"],
        ["wall_fv_town_pillar",0,0,0,0,0,0,0,0,0,0,"wall_fv_town_pillar"],
        ["wall_fv_town_pillar",0,0,0,0,0,0,0,0,0,0,"wall_fv_town_pillar"],
        ["wall_fv_town_pillar",0,0,0,0,0,0,0,0,0,0,"wall_fv_town_pillar"],
        ["wall_fv_town_pillar",0,0,0,0,"wall_fv_town_t_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_t_south"],
        ["wall_fv_town_pillar",0,0,0,0,"wall_fv_town_pillar",0,0,0,0,0,0],
        ["wall_fv_town_pillar",0,0,0,0,"wall_fv_town_pillar",0,0,0,0,0,0],
        ["wall_fv_town_pillar",0,0,0,0,"wall_fv_town_pillar",0,0,0,0,0,0],
        ["wall_fv_town_pillar",0,0,0,0,"wall_fv_town_pillar",0,0,0,0,0,0],
        ["wall_fv_town_pillar",0,0,0,0,"wall_fv_town_pillar",0,0,0,0,0,0],
        ["wall_fv_town_t_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_south","wall_fv_town_t_south",0,0,0,0,0,0]
      ]
    };
  }
}
