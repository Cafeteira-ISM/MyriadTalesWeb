import { ObjectPool } from './ObjectPool';
import { ItemGenerator, type EquipmentItem } from './ItemGenerator';
import { PassiveTree, type PassiveNode } from './PassiveTree';
import { WorldMapEngine } from './WorldMapEngine';
import { audio } from './AudioManager';
import { 
  type ActiveSkillDefinition, 
  SKILL_DATABASE, 
  ALL_SKILLS_BY_ID 
} from './SkillDatabase';
import { CloudSaveManager, type PlayerSaveData } from './CloudSaveManager';
import { LobbyNetworkManager, type LobbyRoom, type LobbyChatMessage } from './LobbyNetworkManager';
import { MultiplayerP2PManager, type PeerMonsterState } from './MultiplayerP2PManager';
import { FULL_GAME_VERSION } from './version';
import { ProceduralMapEngine, MAP_GRID_SIZE, TILE_SIZE } from './ProceduralMapEngine';
import { MONSTER_BALANCE } from './MonsterBalance';
import { DESTINY_TREES, type DestinyPerk } from './DestinyTreeData';

export type SpellbookSkill = ActiveSkillDefinition;
export const SPELLBOOK_SKILLS: Record<string, ActiveSkillDefinition[]> = SKILL_DATABASE;
export const ALL_SKILLS_MAP: Record<string, ActiveSkillDefinition> = ALL_SKILLS_BY_ID;

export class Projectile {
  public active: boolean = false;
  public skillId: string = '';
  public skillDef: ActiveSkillDefinition | null = null;
  public x: number = 0;
  public y: number = 0;
  public vx: number = 0;
  public vy: number = 0;
  public rotation: number = 0;
  public distanceTraveled: number = 0;
  public maxRange: number = 400;
  public pierceRemaining: number = 0;
  public damage: number = 0;
  public isCrit: boolean = false;
  public animTimer: number = 0;
}

export class ActiveSkillEffect {
  public active: boolean = false;
  public skillId: string = '';
  public skillDef: ActiveSkillDefinition | null = null;
  public x: number = 0;
  public y: number = 0;
  public rotation: number = 0;
  public animTimer: number = 0;
  public duration: number = 0.5;
  public maxDuration: number = 0.5;
  public tickRate: number = 0.5;
  public tickTimer: number = 0;
  public radius: number = 50;
  public damage: number = 0;
  public isCrit: boolean = false;
  public followPlayer: boolean = false;
  public renderAbovePlayer: boolean = false;
  public facingLeft: boolean = false;
  public offsetY: number = 0;
  public isOneShotAnim: boolean = false;
  public isClone: boolean = false;
  public cloneAttackTimer: number = 0;
  public cloneFacingLeft: boolean = false;
  public cloneState: 'Idle' | 'Walk' | 'Attack01' = 'Idle';
  public cloneOrbitAngle: number = 0;
}

export interface Ascendancy {
  id: string;
  name: string;
  title: string;
  description: string;
  icon: string;
  bonusStats: Record<string, number>;
  primaryElement: string;
}

export interface CharacterClass {
  id: string;
  name: string;
  role: string;
  baseLife: number;
  baseMana: number;
  lifeRegen: number;
  manaRegen: number;
  baseArmor: number;
  damageAffinities: Record<string, number>;
  ascendancies: Ascendancy[];
}

export interface Bloodline {
  id: string;
  name: string;
  baseLife: number;
  baseMana: number;
  lifeRegen: number;
  manaRegen: number;
  baseArmor: number;
  damageAffinities: Record<string, number>;
}

export class DamageNumber {
  public active: boolean = false;
  public x: number = 0;
  public y: number = 0;
  public amount: number = 0;
  public text: string = '';
  public lifeTime: number = 0;
  public color: string = '#ffffff';
}

export type MonsterTier = 'common' | 'champion' | 'elite' | 'miniboss' | 'boss';

export type MonsterAffix = 
  | 'vampiric'       // Heals for 25% of damage dealt
  | 'volatile'       // Explodes on death after 1.2s telegraphed circle
  | 'barrier'        // Elemental shield absorbing 40% of damage
  | 'frostbind'      // Chill attacks slow player movement and attack speed by 35%
  | 'thorns'         // Reflects 12% physical damage back to attacker
  | 'blink';         // Repositions evasively on heavy damage / low HP

export interface DebuffDefinition {
  key: string;
  tex: string;
  name: string;
  effect: string;
  color: string;
}

export const DEBUFF_DEFINITIONS: readonly DebuffDefinition[] = [
  { key: 'chill', tex: 'tex_debuff_chill', name: 'FROSTBIND (CHILL)', effect: '-35.0% MOVEMENT SPEED', color: '#38bdf8' },
  { key: 'bleed', tex: 'tex_debuff_bleed', name: 'DEEP BLEED', effect: 'PHYSICAL DAMAGE OVER TIME', color: '#f87171' },
  { key: 'poison', tex: 'tex_debuff_poison', name: 'COSMIC DECAY', effect: 'COSMIC DoT / -10% COSMIC RESIST', color: '#c084fc' },
  { key: 'burn', tex: 'tex_debuff_burn', name: 'IGNITE (BURN)', effect: 'FIRE DAMAGE OVER TIME', color: '#fb923c' },
  { key: 'shock', tex: 'tex_debuff_shock', name: 'SHOCK', effect: '+20.0% DAMAGE TAKEN', color: '#facc15' },
  { key: 'stun', tex: 'tex_debuff_stun', name: 'STUNNED', effect: 'CANNOT MOVE OR ACT', color: '#e2e8f0' },
  { key: 'curse', tex: 'tex_debuff_curse', name: 'VOID CURSE', effect: '-25.0% ALL RESISTANCES', color: '#c084fc' }
];

export class Monster {
  public active: boolean = false;
  public id: string = '';
  public name: string = '';
  public x: number = 0;
  public y: number = 0;
  public hp: number = 100;
  public maxHp: number = 100;
  public speed: number = 100;
  public animPrefix: string = 'orc';
  public state: 'Idle' | 'Walk' | 'Attack01' | 'Attack02' | 'Attack03' | 'Hurt' | 'Death' = 'Idle';
  public animTimer: number = 0;
  public facingLeft: boolean = false;
  public attackCooldown: number = 0;
  public hitFlash: number = 0;
  public isMiniBoss: boolean = false;
  public isBoss: boolean = false;
  public isDummy: boolean = false;
  public scale: number = 1.0;
  public attackVariant: number = 1;
  public deathTimer: number = 0;
  public hurtTimer: number = 0;

  // Tier & Non-Linear Scaling Stats
  public tier: MonsterTier = 'common';
  public damage: number = 15;
  public armor: number = 0;
  public level: number = 1;
  public ccTenacity: number = 0.0; // 0.0 to 1.0 (resists stuns / slows)
  public knockbackResist: number = 0.0; // 0.0 to 1.0 (0 = full KB, 1 = immune)
  public stuckTimer: number = 0.0;
  public unstuckDirX: number = 0.0;
  public unstuckDirY: number = 0.0;
  public lastMoveDirX: number = 0.0;
  public lastMoveDirY: number = 0.0;
  public lastProbeBlocked: boolean = false;

  // Grid Pathfinding Waypoints (Zero-GC Pre-allocated buffer for Bosses & Mini-Bosses)
  public pathX: Float32Array = new Float32Array(32);
  public pathY: Float32Array = new Float32Array(32);
  public pathLength: number = 0;
  public pathIndex: number = 0;
  public pathRecalcTimer: number = 0;

  // Affixes & Modifiers
  public affixes: MonsterAffix[] = [];
  public barrierHp: number = 0;
  public maxBarrierHp: number = 0;
  public barrierRechargeTimer: number = 0;
  public blinkCooldown: number = 0;

  // Volatile Death Explosion
  public deathExplosionTimer: number = 0;
  public deathExplosionRadius: number = 95;
  public deathExplosionDamage: number = 0;
  public hasExploded: boolean = false;

  // Boss Phase Mechanics & Stagger
  public staggerMax: number = 100;
  public staggerCurrent: number = 0;
  public isStaggered: boolean = false;
  public staggerTimer: number = 0;
  public nextPhaseIndex: number = 0; // 0: 75%, 1: 50%, 2: 25%

  // Burn / Ignite Status & Solar Corona Keystone
  public burnTimer: number = 0.0;
  public burnDps: number = 0.0;
  public burnTickTimer: number = 0.0;
  public solarCoronaTickTimer: number = 0.0;

  // Shock Status & Stormcaller Apex Keystone
  public shockTimer: number = 0.0;
  public shockEffect: number = 0.20; // Default +20% damage taken, up to +50% with Stormcaller Apex

  // Poison Status & Toxic Catalyst Keystone
  public poisonTimer: number = 0.0;
  public poisonDps: number = 0.0;
  public poisonTickTimer: number = 0.0;

  // Bleed Status Effect (Physical skills only)
  public bleedTimer: number = 0.0;
  public bleedDps: number = 0.0;
  public bleedTickTimer: number = 0.0;
}

// -------------------------------------------------------------
// BLACKSMITH & RUNIC FORGE CONSTANTS
// -------------------------------------------------------------
export const REFINE_GOLD_BASE: Record<number, number> = {
  1: 150, 2: 300, 3: 600, 4: 1200, 5: 2500, 6: 5000, 7: 10000, 8: 20000, 9: 40000, 10: 75000, 11: 150000, 12: 300000
};

export const REFINE_SUCCESS_RATES: Record<number, number> = {
  1: 100, 2: 100, 3: 95, 4: 90, 5: 80, 6: 70, 7: 60, 8: 50, 9: 40, 10: 30, 11: 20, 12: 10
};

export const TAINT_GOLD_COST = 25000;
export const TAINT_VOID_CORE_COST = 1;
export const TAINT_PROBABILITIES = {
  mythicJackpot: 5,   // 5% Mythic Tainted
  greaterAffix: 25,   // 25% Boost highest tier affix
  brickUnchanged: 35, // 35% Bricked: locked forever
  destroyed: 35       // 35% Obliterated to ashes
};

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  private textures: Map<string, HTMLImageElement> = new Map();
  private textureValidFrames: Map<string, number> = new Map();
  public bloodlines: Bloodline[] = [];
  public selectedBloodlineIndex: number = 0;

  // Ornate Retro Dark Red UI Slices & Sheet
  public uiSlices: Record<string, {
    canvasRect: { x: number; y: number; w: number; h: number };
    border: { left: number; top: number; right: number; bottom: number };
  }> = {};
  public ornateSheet: HTMLImageElement | null = null;

  // Active Screen state
  public activeView: 'title' | 'character_select' | 'character_create' | 'lobby' | 'game' | 'tree' | 'inventory' | 'ascendancy' | 'map' | 'settings' | 'spellbook' = 'title';
  public settingsReturnView: 'title' | 'character_select' | 'lobby' | 'game' = 'title';
  public settingsTab: 'graphics' | 'audio' | 'devtools' | 'general' = 'graphics';
  public vitalsTab: 'overview' | 'offense' | 'defense' = 'overview';
  public satchelTab: 'bag' | 'materials' = 'bag';
  public spellbookTab: 'warrior' | 'mage' | 'hunter' | 'rogue' | null = null;
  public isGodMode: boolean = false;
  public showTileCoords: boolean = false;
  public showMonsterPaths: boolean = false;
  public showDpsMeter: boolean = false;
  public showSkillAoE: boolean = false;
  public dpsAccumulatedDamage: number = 0;
  public dpsWindowTimer: number = 0;
  public currentDps: number = 0;
  public isDiscardMode: boolean = false;
  public markedForDiscard: Set<number> = new Set<number>();
  public resetSkillsModalOpen: boolean = false;
  public resetDestinyModalOpen: boolean = false;

  // Title & Authentication Screen State
  public authMode: 'signin' | 'signup' = 'signin';
  public authEmailInput: string = '';
  public authPasswordInput: string = '';
  public authActiveField: 'email' | 'password' | null = 'email';
  public authStatusMessage: string = '';
  public authStatusColor: string = '#f87171';
  public authIsLoading: boolean = false;
  public authenticatedUser: any | null = null;

  // Multi-Character Management State
  public accountSaveData: import('./CloudSaveManager').AccountSaveData | null = null;
  public activeCharacterId: string | null = null;
  public selectedSlotIndex: number = 0;
  public characterDeleteConfirmId: string | null = null;
  public newCharNameInput: string = '';
  public newCharClassIndex: number = 0;
  public charSelectStatusMessage: string = '';
  public charSelectStatusColor: string = '#f87171';

  // Active Combat Skills (Slots 1, 2, 3, 4)
  public playerEquippedSkills: string[] = ['heavy_strike', 'cleave', 'leap_slam', 'ground_slam'];
  public skillCooldowns: [number, number, number, number] = [0.0, 0.0, 0.0, 0.0];
  public playerSkillLevels: Record<string, number> = {}; // Skill Rank 0..20 per skill id
  public skillPointsAvailable: number = 0; // Unallocated skill points awarded per level

  public getDefaultSkillsForClass(classId: string): string[] {
    switch (classId.toLowerCase()) {
      case 'mage':
        return ['firebolt', 'frost_nova', 'chain_lightning', 'arcane_shield'];
      case 'hunter':
        return ['quick_shot', 'split_arrow', 'tumble', 'explosive_trap'];
      case 'rogue':
        return ['twin_daggers', 'poison_blade', 'shadow_step', 'fan_of_knives'];
      case 'warrior':
      default:
        return ['heavy_strike', 'cleave', 'leap_slam', 'ground_slam'];
    }
  }

  // Gameplay World Camera Zoom (Only affects gameplay arena, UI stays 1:1)
  public cameraZoom: number = 3.9;
  public readonly minCameraZoom: number = 1.88; // Clamped to never show black borders outside 1024x1024 arena (1920 / 1024 = 1.875)
  public readonly maxCameraZoom: number = 5.0;

  // Mouse Click-to-Move Target (World coordinates)
  public targetMovePos: { x: number; y: number } | null = null;
  public moveIndicatorTimer: number = 0;
  private isGroundClickStarted: boolean = false;

  // Global Font Scale (Multiplier for all in-game fonts)
  public fontScale: number = 2.5;
  public readonly minFontScale: number = 0.7;
  public readonly maxFontScale: number = 3.0;

  // Custom Cursor Scale
  public cursorScale: number = 2.0;
  public readonly minCursorScale: number = 0.75;
  public readonly maxCursorScale: number = 2.0;

  public updateCursor() {
    const img = new Image();
    img.src = '/textures/ui/cursor_triangle.png';
    img.onload = () => {
      const nw = Math.max(12, Math.round(16 * this.cursorScale));
      const nh = Math.max(12, Math.round(16 * this.cursorScale));
      const c = document.createElement('canvas');
      c.width = nw;
      c.height = nh;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, 0, 0, nw, nh);
        const dataUrl = c.toDataURL('image/png');
        const cursorStyle = `url('${dataUrl}') 0 0, crosshair`;
        this.canvas.style.cursor = cursorStyle;
        const container = document.getElementById('game-container');
        if (container) container.style.cursor = cursorStyle;
      }
    };
  }

  public getFont(baseSize: number, family: string = 'PressStart2P, monospace'): string {
    const scaledSize = Math.max(5, Math.round(baseSize * this.fontScale));
    return `${scaledSize}px ${family}`;
  }

  // Camera Position (World coordinates, clamped to map boundaries)
  public cameraX: number = 512;
  public cameraY: number = 512;
  public readonly mapWidth: number = MAP_GRID_SIZE * TILE_SIZE;   // 64 * 16 = 1024 px
  public readonly mapHeight: number = MAP_GRID_SIZE * TILE_SIZE;  // 64 * 16 = 1024 px

  public updateCamera() {
    const halfViewW = (this.canvas.width / 2) / this.cameraZoom;
    const halfViewH = (this.canvas.height / 2) / this.cameraZoom;

    if (this.mapWidth <= halfViewW * 2) {
      this.cameraX = this.mapWidth / 2;
    } else {
      this.cameraX = Math.max(halfViewW, Math.min(this.mapWidth - halfViewW, this.player.x));
    }

    if (this.mapHeight <= halfViewH * 2) {
      this.cameraY = this.mapHeight / 2;
    } else {
      this.cameraY = Math.max(halfViewH, Math.min(this.mapHeight - halfViewH, this.player.y));
    }
  }

  public screenToWorldX(screenX: number): number {
    return this.cameraX + (screenX - this.canvas.width / 2) / this.cameraZoom;
  }

  public screenToWorldY(screenY: number): number {
    return this.cameraY + (screenY - this.canvas.height / 2) / this.cameraZoom;
  }

  // Current World Zone State
  public currentZone: {
    id: string;
    name: string;
    act: number;
    type: 'town' | 'field' | 'dungeon' | 'boss';
    levelReq: number;
    isTown: boolean;
  } = {
    id: 'act1_stage1',
    name: 'Oakhaven Town',
    act: 1,
    type: 'town',
    levelReq: 1,
    isTown: true
  };

  // Stage Progression and Mini-Boss / Clear State
  public lastVisitedTownId: string = 'act1_stage1';
  public zoneKillCount: number = 0;
  public zoneKillsRequired: number = 15;
  public miniBossSpawned: boolean = false;
  public isZoneCleared: boolean = false;
  public victoryBannerTimer: number = 0;

  public worldMap: WorldMapEngine = new WorldMapEngine();

  // Loading Screen State
  public isLoadingScreen: boolean = false;
  public loadingProgress: number = 0;
  public loadingTimer: number = 0;
  public loadingDuration: number = 2.5;
  public loadingFadeAlpha: number = 0;
  public loadingState: 'fade_in' | 'loading' | 'fade_out' = 'fade_in';
  public loadingTipIndex: number = 0;
  public loadingPendingZoneId: string | null = null;
  public loadingTargetView: 'title' | 'character_select' | 'character_create' | 'lobby' | 'game' | 'tree' | 'inventory' | 'ascendancy' | 'map' | 'settings' | 'spellbook' | null = null;
  public loadingCallback: (() => void) | null = null;
  public loadingIconFrame: number = 0;
  public loadingIconTimer: number = 0;
  public readonly loadingTips: { title: string; text: string }[] = [
    { title: 'COMBATE TATICO', text: 'Inimigos de elite e mini-chefes possuem auras de dano elemental elevadas. Mantenha distancia!' },
    { title: 'POCOES ALQUIMICAS', text: 'Use as pocoes de vida e mana na hotbar para sobreviver a ondas intensas de inimigos.' },
    { title: 'ARVORE DE PASSIVAS', text: 'Gaste pontos de talento nas constelacoes estelares para desbloquear Keystones lendarias.' },
    { title: 'CAMINHO DO DESTINO', text: 'Derrote os chefes de cada Ato para conquistar Fragmentos Divinos e despertar especializacoes de Path.' },
    { title: 'ZONAS SEGURAS', text: 'Cidades sao areas pacificas onde ferreiros e mercadores oferecem suprimentos vitais.' },
    { title: 'BLOQUEIO DE ITENS', text: 'Favorite itens preciosos em seu inventario para evitar vendas ou destruicao acidental.' }
  ];

  // Town NPCs Interface & Active NPC Entities
  public activeTownNPCs: {
    id: string;
    name: string;
    role: string;
    textureKey: string;
    x: number;
    y: number;
    act: number;
  }[] = [];

  // Zero-Allocation Y-Sort Render List
  private ySortList: { type: 'hero' | 'monster' | 'npc' | 'peer' | 'prop'; y: number; index: number; peerKey?: string; gx?: number; gy?: number; propTex?: HTMLImageElement }[] = [];

  // Classes & Ascendancies
  public characterClasses: CharacterClass[] = [
    {
      id: 'warrior',
      name: 'Warrior',
      role: 'Melee / Frontline Tank',
      baseLife: 350.0,
      baseMana: 80.0,
      lifeRegen: 4.5,
      manaRegen: 1.5,
      baseArmor: 70.0,
      damageAffinities: { 'physical': 1.35, 'fire': 1.0, 'cold': 1.0, 'lightning': 0.9, 'chaos': 0.8 },
      ascendancies: [
        {
          id: 'vanguard',
          name: 'Vanguard',
          title: 'Unstoppable Shield',
          description: 'Fortifies armor, mitigates all incoming physical blows, and counters attackers.',
          icon: '/textures/ascendancy/vanguard.png',
          primaryElement: 'Physical',
          bonusStats: { 'baseArmor': 50, 'max_life': 120, 'inc_physical_damage': 15 }
        },
        {
          id: 'berserker',
          name: 'Berserker',
          title: 'Fury Unbound',
          description: 'Unleashes devastating critical swings with explosive attack and movement speed.',
          icon: '/textures/ascendancy/berserker.png',
          primaryElement: 'Physical / Fire',
          bonusStats: { 'damage': 35, 'move_speed': 25, 'inc_physical_damage': 30 }
        },
        {
          id: 'juggernaut',
          name: 'Juggernaut',
          title: 'Colossus of Iron',
          description: 'Unshakable titan with maximum health regeneration and element endurance.',
          icon: '/textures/ascendancy/juggernaut.png',
          primaryElement: 'Earth / Physical',
          bonusStats: { 'max_life': 200, 'lifeRegen': 6.0, 'baseArmor': 60 }
        }
      ]
    },
    {
      id: 'mage',
      name: 'Mage',
      role: 'Arcane & Elemental Specialist',
      baseLife: 190.0,
      baseMana: 240.0,
      lifeRegen: 1.5,
      manaRegen: 7.0,
      baseArmor: 20.0,
      damageAffinities: { 'physical': 0.8, 'fire': 1.4, 'cold': 1.4, 'lightning': 1.4, 'chaos': 1.1 },
      ascendancies: [
        {
          id: 'pyromancer',
          name: 'Pyromancer',
          title: 'Lord of Conflagration',
          description: 'Immolates legions of foes with scorched earth and penetrating fire spikes.',
          icon: '/textures/ascendancy/pyromancer.png',
          primaryElement: 'Fire',
          bonusStats: { 'damage': 40, 'manaRegen': 4.0, 'inc_fire_damage': 35 }
        },
        {
          id: 'cryomancer',
          name: 'Cryomancer',
          title: 'Frost Monarch',
          description: 'Encases targets in permanent frost, shattering frozen enemies into ice fragments.',
          icon: '/textures/ascendancy/cryomancer.png',
          primaryElement: 'Cold',
          bonusStats: { 'baseArmor': 30, 'maxMana': 100, 'inc_cold_damage': 30 }
        },
        {
          id: 'stormcaller',
          name: 'Stormcaller',
          title: 'Thunder Sovereign',
          description: 'Calls down cascading lightning strikes with massive critical shock waves.',
          icon: '/textures/ascendancy/stormcaller.png',
          primaryElement: 'Lightning',
          bonusStats: { 'damage': 30, 'move_speed': 15, 'inc_lightning_damage': 35 }
        }
      ]
    },
    {
      id: 'hunter',
      name: 'Hunter',
      role: 'Ranged Marksmanship & Traps',
      baseLife: 240.0,
      baseMana: 160.0,
      lifeRegen: 2.8,
      manaRegen: 3.5,
      baseArmor: 40.0,
      damageAffinities: { 'physical': 1.25, 'fire': 1.0, 'cold': 1.2, 'lightning': 1.0, 'chaos': 1.1 },
      ascendancies: [
        {
          id: 'deadeye',
          name: 'Deadeye',
          title: 'Eagle of the Reaches',
          description: 'Pinpoint accuracy with ricocheting arrows and incredible attack velocity.',
          icon: '/textures/ascendancy/deadeye.png',
          primaryElement: 'Physical / Wind',
          bonusStats: { 'damage': 30, 'move_speed': 35, 'inc_physical_damage': 20 }
        },
        {
          id: 'beastmaster',
          name: 'Beastmaster',
          title: 'Alpha of the Wild',
          description: 'Commands companion beasts that charge into combat and protect their master.',
          icon: '/textures/ascendancy/beastmaster.png',
          primaryElement: 'Feral',
          bonusStats: { 'max_life': 100, 'lifeRegen': 4.0, 'damage': 20 }
        },
        {
          id: 'trapper',
          name: 'Trapper',
          title: 'Sapper Saboteur',
          description: 'Litters the floor with explosive cluster traps that decimate approaching groups.',
          icon: '/textures/ascendancy/trapper.png',
          primaryElement: 'Elemental / Chaos',
          bonusStats: { 'damage': 35, 'maxMana': 60, 'inc_elemental_damage': 25 }
        }
      ]
    },
    {
      id: 'rogue',
      name: 'Rogue',
      role: 'Shadow Assassin & Poison',
      baseLife: 220.0,
      baseMana: 140.0,
      lifeRegen: 2.5,
      manaRegen: 3.0,
      baseArmor: 35.0,
      damageAffinities: { 'physical': 1.2, 'fire': 0.9, 'cold': 1.1, 'lightning': 1.0, 'chaos': 1.45 },
      ascendancies: [
        {
          id: 'assassin',
          name: 'Assassin',
          title: 'Shadow Executioner',
          description: 'Lethal ambushes with guaranteed critical strikes against vulnerable targets.',
          icon: '/textures/ascendancy/assassin.png',
          primaryElement: 'Chaos / Physical',
          bonusStats: { 'damage': 45, 'move_speed': 25, 'inc_physical_damage': 25 }
        },
        {
          id: 'trickster',
          name: 'Trickster',
          title: 'Ghostwalker',
          description: 'Weaves ethereal evasions, regenerating mana and shield with every phantom step.',
          icon: '/textures/ascendancy/trickster.png',
          primaryElement: 'Chaos / Cold',
          bonusStats: { 'baseArmor': 25, 'move_speed': 30, 'manaRegen': 5.0 }
        },
        {
          id: 'bloodweaver',
          name: 'Bloodweaver',
          title: 'Crimson Siphon',
          description: 'Consumes the lifeblood of targets, healing through vampiric life leach on hit.',
          icon: '/textures/ascendancy/bloodweaver.png',
          primaryElement: 'Blood / Physical',
          bonusStats: { 'max_life': 150, 'lifeRegen': 7.0, 'damage': 25 }
        }
      ]
    }
  ];

  public selectedClassIndex: number = 0; // Default: Warrior (Defined at character creation)
  public selectedAscendancyIds: string[] = []; // Starts with 0 active paths (Select up to 2 via Path screen)
  public fragmentsUnlocked: number = 0; // 0 to 3 fragments (unlocked via Act / WorldTier progression)
  public allocatedDestinyPerks: Set<string> = new Set(); // Allocated perks in Destiny skill trees
  public destinyPointsAvailable: number = 0; // Unlocked via Fragments: +5 per Act boss cleared (Max 15)

  // Subsystems
  public passiveTree: PassiveTree = new PassiveTree();
  public static readonly INVENTORY_SLOT_COUNT = 28;
  public static readonly INVENTORY_COLS = 7;
  public static readonly INVENTORY_ROWS = 4;
  public inventory: (EquipmentItem | null)[] = [];
  public equipment: {
    helm: EquipmentItem | null;
    amulet: EquipmentItem | null;
    weapon: EquipmentItem | null;
    chest: EquipmentItem | null;
    shield: EquipmentItem | null;
    gloves: EquipmentItem | null;
    ring1: EquipmentItem | null;
    ring2: EquipmentItem | null;
    belt: EquipmentItem | null;
    legs: EquipmentItem | null;
    boots: EquipmentItem | null;
  } = {
    helm: null,
    amulet: null,
    weapon: null,
    chest: null,
    shield: null,
    gloves: null,
    ring1: null,
    ring2: null,
    belt: null,
    legs: null,
    boots: null
  };

  // Drag & Drop State
  public draggedItem: { item: EquipmentItem; source: 'inventory' | 'equipment'; index?: number; slot?: string } | null = null;

  // Context Menu State (Equip, Unequip, Use, Drop, Skill Hotbar assignment)
  public contextMenu: {
    visible: boolean;
    x: number;
    y: number;
    title?: string;
    item?: EquipmentItem;
    source?: 'inventory' | 'equipment' | 'spellbook';
    index?: number;
    slot?: string;
    options: { label: string; action: () => void }[];
  } | null = null;

  // Active NPC Interaction State (Modal center screen when talking to Town NPCs)
  public activeNPCId: 'guardian' | 'shopkeeper' | 'blacksmith' | 'captain' | null = null;
  public activeNPCBubble: {
    npcId: 'guardian' | 'shopkeeper' | 'blacksmith' | 'captain';
    text: string;
    actionLabel: string;
    x: number;
    y: number;
  } | null = null;
  public shopkeeperItems: { item: EquipmentItem; cost: number }[] = [];
  public nearbyInteractNPC: { id: string; name: string } | null = null;

  // Hovered item / node tooltip state
  public hoveredItem: EquipmentItem | null = null;
  public hoveredNode: PassiveNode | null = null;

  // Hero Player State
  public player = {
    x: 480,
    y: 270,
    hp: 350,
    maxHp: 350,
    energyShield: 0.0,
    maxEnergyShield: 0.0,
    esRechargeTimer: 0.0,
    esRechargeDelay: 4.0, // 4 seconds without damage to start recharge
    esRechargeRate: 0.20,  // 20% of max ES per second
    hasEldritchBattery: false,
    hasBloodMagic: false,
    mana: 140,
    maxMana: 140,
    speed: 180,
    facingLeft: false,
    state: 'Idle' as 'Idle' | 'Walk' | 'Attack01' | 'Attack02' | 'Attack03' | 'Hurt' | 'Death',
    animTimer: 0,
    attackCooldown: 0,
    attackCombo: 0,
    hurtTimer: 0,
    deathTimer: 0,
    gold: 0,
    level: 1, // Start at level 1
    currentXp: 0,
    nextLevelXp: 100,
    worldTier: 1,
    // Dynamic Combat & Defense stats (recalculated in real-time)
    minDamage: 25,
    maxDamage: 40,
    incPhysDmg: 0,
    incFireDmg: 0,
    incColdDmg: 0,
    incLightningDmg: 0,
    incChaosDmg: 0,
    attackSpeed: 1.25,
    critChance: 5.0,
    critMultiplier: 150.0,
    totalArmor: 40,
    physMitigation: 15.0,
    blockChance: 0,
    dodgeChance: 0,
    lifeRegen: 2.0,
    manaRegen: 4.0,
    resists: {
      fire: 0,
      cold: 0,
      lightning: 0,
      chaos: 0
    },
    materials: {
      ironScraps: 0,
      arcaneDust: 0,
      forgedIngot: 0,
      voidCore: 0
    }
  };

  public damageNumberPool: ObjectPool<DamageNumber>;
  public monsterPool: ObjectPool<Monster>;
  public playerChillTimer: number = 0;
  public playerBleedTimer: number = 0;
  public playerPoisonTimer: number = 0;
  public playerBurnTimer: number = 0;
  public playerShockTimer: number = 0;
  public playerStunTimer: number = 0;
  public playerCurseTimer: number = 0;
  public soulReaperStacks: number = 0;
  public soulReaperTimer: number = 0.0;
  public soulOrbitAngle: number = 0.0;

  // Helper method to get active debuff count for HUD layout
  public getActiveDebuffCount(): number {
    let count = 0;
    if (this.playerChillTimer > 0) count++;
    if (this.playerBleedTimer > 0) count++;
    if (this.playerPoisonTimer > 0) count++;
    if (this.playerBurnTimer > 0) count++;
    if (this.playerShockTimer > 0) count++;
    if (this.playerStunTimer > 0) count++;
    if (this.playerCurseTimer > 0) count++;
    return count;
  }

  // Helper method to get active debuff timer by key
  public getDebuffTimer(key: string): number {
    switch (key) {
      case 'chill': return this.playerChillTimer;
      case 'bleed': return this.playerBleedTimer;
      case 'poison': return this.playerPoisonTimer;
      case 'burn': return this.playerBurnTimer;
      case 'shock': return this.playerShockTimer;
      case 'stun': return this.playerStunTimer;
      case 'curse': return this.playerCurseTimer;
      default: return 0;
    }
  }

  // Blacksmith Forge & Taint System State
  public forgeTab: 'refine' | 'salvage' | 'taint' = 'refine';
  public forgeRefineItem: EquipmentItem | null = null;
  public forgeSalvageItem: EquipmentItem | null = null;
  public cachedSalvageYield: any = null;
  public cachedSalvageItemId: string | null = null;
  public forgeTaintTargetItem: EquipmentItem | null = null;
  public forgeTaintSacrificeItem: EquipmentItem | null = null;
  public forgeStatusMessage: string = '';
  public forgeStatusColor: string = '#f87171';
  public forgeStatusTimer: number = 0;

  // Lobby State (Multiplayer & Global Chat)
  public lobbyChatMessages: { sender: string; text: string; time: string; color?: string }[] = [
    { sender: 'SYSTEM', text: 'Welcome to Myriad Tales Online Realm!', time: '12:00', color: '#fef08a' }
  ];
  public lobbyChatInput: string = '';
  public lobbyRooms: LobbyRoom[] = [];
  public lobbySelectedRoomId: string | null = null;
  public lobbyStatusMessage: string = '';
  public lobbyStatusColor: string = '#94a3b8';

  // Create Room Modal State
  public lobbyCreateModalOpen: boolean = false;
  public lobbyCreateRoomName: string = '';
  public lobbyCreatePassword: string = '';
  public lobbyCreateAct: number = 1; // 1, 2, or 3
  public lobbyCreateMaxPlayers: number = 4; // default 4 players
  public lobbyCreateFocusedField: 'name' | 'password' = 'name';

  // Join Room Password Prompt Modal State
  public lobbyJoinPasswordModalOpen: boolean = false;
  public lobbyJoinPasswordInput: string = '';
  public lobbyTargetJoinRoom: LobbyRoom | null = null;

  public playerMaterials: Record<string, number> = {
    scrap: 0,
    arcane_dust: 0,
    forged_steel: 0,
    primordial_essence: 0,
    void_core: 0
  };
  public projectilePool: ObjectPool<Projectile>;
  public skillEffectPool: ObjectPool<ActiveSkillEffect>;
  public healthPotionCooldown: number = 0.0;
  public manaPotionCooldown: number = 0.0;
  public readonly potionMaxCooldown: number = 2.0; // 2.0s cooldown per potion
  public autoSaveTimer: number = 0.0;
  public readonly autoSaveInterval: number = 180.0; // Auto-save to cloud every 3 minutes
  public networkSyncTimer: number = 0.0;
  private tintCanvas: HTMLCanvasElement;
  private tintCtx: CanvasRenderingContext2D;

  private lastTime: number = 0;
  private keys: Set<string> = new Set();
  private mouseX: number = 480;
  private mouseY: number = 270;
  private isMouseDown: boolean = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;

    // Reusable offscreen canvas for silhouette tinting without GC allocations
    this.tintCanvas = document.createElement('canvas');
    this.tintCanvas.width = 128;
    this.tintCanvas.height = 128;
    this.tintCtx = this.tintCanvas.getContext('2d', { willReadFrequently: false })!;
    this.tintCtx.imageSmoothingEnabled = false;

    this.damageNumberPool = new ObjectPool<DamageNumber>(128, () => new DamageNumber(), (d) => { d.active = true; d.lifeTime = 0; d.text = ''; });
    this.monsterPool = new ObjectPool<Monster>(48, () => new Monster(), (m) => {
      m.active = true;
      m.hitFlash = 0;
      m.attackCooldown = 0;
      m.deathTimer = 0;
      m.tier = 'common';
      m.affixes = [];
      m.armor = 0;
      m.barrierHp = 0;
      m.maxBarrierHp = 0;
      m.barrierRechargeTimer = 0;
      m.isBoss = false;
      m.isMiniBoss = false;
      m.isDummy = false;
      m.nextPhaseIndex = 0;
      m.staggerCurrent = 0;
      m.staggerMax = 100;
      m.isStaggered = false;
      m.staggerTimer = 0;
      m.deathExplosionTimer = 0;
      m.hasExploded = false;
      m.blinkCooldown = 0;
      m.hurtTimer = 0;
      m.state = 'Idle';
      m.burnTimer = 0.0;
      m.burnDps = 0.0;
      m.burnTickTimer = 0.0;
      m.solarCoronaTickTimer = 0.0;
      m.shockTimer = 0.0;
      m.shockEffect = 0.20;
      m.poisonTimer = 0.0;
      m.poisonDps = 0.0;
      m.poisonTickTimer = 0.0;
      m.bleedTimer = 0.0;
      m.bleedDps = 0.0;
      m.bleedTickTimer = 0.0;
      m.stuckTimer = 0.0;
      m.unstuckDirX = 0.0;
      m.unstuckDirY = 0.0;
      m.lastMoveDirX = 0.0;
      m.lastMoveDirY = 0.0;
      m.lastProbeBlocked = false;
      m.pathLength = 0;
      m.pathIndex = 0;
      m.pathRecalcTimer = 0.0;
    });
    this.projectilePool = new ObjectPool<Projectile>(128, () => new Projectile(), (p) => {
      p.active = true;
      p.distanceTraveled = 0;
      p.animTimer = 0;
    });
    this.skillEffectPool = new ObjectPool<ActiveSkillEffect>(64, () => new ActiveSkillEffect(), (e) => {
      e.active = true;
      e.animTimer = 0;
      e.tickTimer = 0;
      e.followPlayer = false;
      e.renderAbovePlayer = false;
      e.facingLeft = false;
      e.offsetY = 0;
      e.isOneShotAnim = false;
      e.isClone = false;
      e.rotation = 0;
    });

    // Inventory 28 slots (7x4 grid)
    for (let i = 0; i < GameEngine.INVENTORY_SLOT_COUNT; i++) this.inventory.push(null);

    // Setup network packet listener for Multiplayer sync
    const p2p = MultiplayerP2PManager.getInstance();
    p2p.onPacketReceived = (packet, _fromPeerId) => {
      if (packet.type === 'monster_sync') {
        // If not host, or if host just arrived in a zone with zero local monsters:
        const shouldApplySync = !p2p.isHost || this.monsterPool.count === 0;
        if (shouldApplySync && packet.zoneId === this.currentZone.id) {
          this.applyRemoteMonstersSync(packet.monsters);
        }
      } else if (packet.type === 'monster_damage' && p2p.isHost) {
        // Host applies damage requested by peer ONLY if peer is in the same zone
        if (packet.zoneId === this.currentZone.id) {
          const targetMonster = this.monsterPool.getActive(packet.monsterIdx);
          if (targetMonster && targetMonster.state !== 'Death') {
            this.applyMonsterDamage(targetMonster, packet.damage, false, null as any, true);
          }
        }
      } else if (packet.type === 'kill_reward') {
        // Shared kill rewards for players co-oping in the same zone
        if (packet.zoneId === this.currentZone.id) {
          this.player.gold += packet.gold;
          this.addExperience(packet.xp);
          audio.play('coin', 0.7, 0.08);

          if (packet.isMiniBoss || packet.isBoss) {
            audio.play('area_clear', 1.0);
            this.isZoneCleared = true;
            this.worldMap.markZoneCleared(this.currentZone.id);
            this.handleZoneCleared(this.currentZone.id);
            this.victoryBannerTimer = 5.0;
          }
        }
      }
    };

    this.setupInputs();
    this.updateCursor();
  }

  public async init() {
    this.updateCursor();
    await ItemGenerator.load();
    await this.passiveTree.load();
    await this.worldMap.init();
    await this.loadData();
    await this.loadPackTextures();
    await this.loadOrnateUI();
    await audio.preloadAudio();
    await ProceduralMapEngine.getInstance().loadTextures();

    // Check active Supabase authentication session
    const sessionUser = await CloudSaveManager.getCurrentSessionUser();
    if (sessionUser) {
      this.authenticatedUser = sessionUser;
      this.accountSaveData = await CloudSaveManager.loadAccount(sessionUser.id);
      this.startLoadingTransition({
        duration: 1.4,
        targetView: 'character_select'
      });
    } else {
      // Not logged in: show Title Screen and Login modal
      this.activeView = 'title';
      this.travelToZone('act1_stage1', true);
    }

    // Auto-save on page close, tab hide, or unload (if actively playing a character or logged in)
    const handleUnloadSave = () => {
      if (this.authenticatedUser && this.activeCharacterId) {
        this.saveActiveCharacterData().catch(() => {});
      } else if (this.authenticatedUser && this.accountSaveData) {
        CloudSaveManager.saveAccount(this.accountSaveData).catch(() => {});
      }
    };
    window.addEventListener('beforeunload', handleUnloadSave);
    window.addEventListener('pagehide', handleUnloadSave);

    this.recalculateStats();
    this.lastTime = performance.now();
    requestAnimationFrame(this.loop.bind(this));
  }

  public exportSaveData(): PlayerSaveData {
    const allocatedNodes: string[] = [];
    for (const nodeId of this.passiveTree.allocatedNodes) {
      allocatedNodes.push(String(nodeId));
    }

    const unlockedWaypoints: string[] = [];
    for (const [wpId, wp] of this.worldMap.waypoints.entries()) {
      if (wp.status === 'unlocked' || wp.status === 'cleared') {
        unlockedWaypoints.push(wpId);
      }
    }

    return {
      userId: CloudSaveManager.getOrCreateUserId(),
      level: this.player.level,
      currentXp: this.player.currentXp,
      nextLevelXp: this.player.nextLevelXp,
      gold: this.player.gold,
      selectedClassIndex: this.selectedClassIndex,
      selectedBloodlineIndex: this.selectedBloodlineIndex,
      selectedAscendancyIds: [...this.selectedAscendancyIds],
      allocatedDestinyPerks: Array.from(this.allocatedDestinyPerks),
      destinyPointsAvailable: this.destinyPointsAvailable,
      fragmentsUnlocked: this.fragmentsUnlocked,
      worldTier: this.player.worldTier,
      materials: { ...this.player.materials },
      playerMaterials: { ...this.playerMaterials },
      playerEquippedSkills: [...this.playerEquippedSkills],
      playerSkillLevels: { ...this.playerSkillLevels },
      skillPointsAvailable: this.skillPointsAvailable,
      allocatedPassiveNodes: allocatedNodes,
      passivePointsAvailable: this.passiveTree.availablePoints,
      equipment: JSON.parse(JSON.stringify(this.equipment)),
      inventory: JSON.parse(JSON.stringify(this.inventory)),
      unlockedWaypoints,
      clearedWaypoints: Array.from(this.worldMap.clearedWaypoints),
      currentZoneId: this.currentZone?.id || 'act1_stage1',
      savedAt: Date.now()
    };
  }

  public importSaveData(save: PlayerSaveData): void {
    if (!save) return;

    if (typeof save.level === 'number') this.player.level = save.level;
    if (typeof save.currentXp === 'number') this.player.currentXp = save.currentXp;
    if (typeof save.nextLevelXp === 'number') this.player.nextLevelXp = save.nextLevelXp;
    if (typeof save.gold === 'number') this.player.gold = save.gold;
    if (typeof save.selectedClassIndex === 'number') this.selectedClassIndex = save.selectedClassIndex;
    if (typeof save.selectedBloodlineIndex === 'number') this.selectedBloodlineIndex = save.selectedBloodlineIndex;
    if (Array.isArray(save.selectedAscendancyIds)) this.selectedAscendancyIds = [...save.selectedAscendancyIds];
    this.allocatedDestinyPerks.clear();
    if (Array.isArray(save.allocatedDestinyPerks)) {
      for (const p of save.allocatedDestinyPerks) {
        this.allocatedDestinyPerks.add(p);
      }
    }
    if (typeof save.destinyPointsAvailable === 'number') {
      this.destinyPointsAvailable = save.destinyPointsAvailable;
    } else {
      // Fallback based on fragmentsUnlocked: 5 points per unlocked fragment
      const frags = typeof save.fragmentsUnlocked === 'number' ? save.fragmentsUnlocked : 0;
      this.destinyPointsAvailable = Math.max(0, frags * 5 - this.allocatedDestinyPerks.size);
    }
    if (typeof save.fragmentsUnlocked === 'number') this.fragmentsUnlocked = save.fragmentsUnlocked;
    if (typeof save.worldTier === 'number') this.player.worldTier = save.worldTier;
    if (save.materials) this.player.materials = { ...this.player.materials, ...save.materials };
    if (save.playerMaterials) this.playerMaterials = { ...this.playerMaterials, ...save.playerMaterials };
    if (Array.isArray(save.playerEquippedSkills) && save.playerEquippedSkills.length === 4) {
      this.playerEquippedSkills = [...save.playerEquippedSkills];
    }
    if (save.playerSkillLevels && typeof save.playerSkillLevels === 'object') {
      this.playerSkillLevels = { ...save.playerSkillLevels };
    } else {
      this.playerSkillLevels = {};
    }
    if (typeof save.skillPointsAvailable === 'number') {
      this.skillPointsAvailable = save.skillPointsAvailable;
    } else {
      // Default fallback for legacy saves: 1 skill point per level above 1
      this.skillPointsAvailable = Math.max(0, this.player.level - 1);
    }

    if (Array.isArray(save.allocatedPassiveNodes)) {
      this.passiveTree.allocatedNodes.clear();
      for (const n of save.allocatedPassiveNodes) {
        const numId = Number(n);
        if (!isNaN(numId)) {
          this.passiveTree.allocatedNodes.add(numId);
          const node = this.passiveTree.nodes.get(numId);
          if (node) node.allocated = true;
        }
      }
    }
    if (typeof save.passivePointsAvailable === 'number') {
      this.passiveTree.availablePoints = save.passivePointsAvailable;
    }

    if (save.equipment) {
      this.equipment = { ...this.equipment, ...save.equipment };
    }
    if (Array.isArray(save.inventory)) {
      for (let i = 0; i < GameEngine.INVENTORY_SLOT_COUNT; i++) {
        this.inventory[i] = save.inventory[i] || null;
      }
    }

    // Restore cleared & unlocked waypoints
    if (Array.isArray(save.clearedWaypoints)) {
      this.worldMap.clearedWaypoints = new Set(save.clearedWaypoints);
    }
    if (Array.isArray(save.unlockedWaypoints)) {
      for (const wpId of save.unlockedWaypoints) {
        const wp = this.worldMap.waypoints.get(wpId);
        if (wp && wp.status === 'locked') {
          wp.status = 'unlocked';
        }
      }
    }
    this.worldMap.loadActWaypoints(this.worldMap.currentAct);

    const startZone = save.currentZoneId || 'act1_stage1';
    this.travelToZone(startZone, true);
  }

  public saveGame(): void {
    if (this.authenticatedUser && this.accountSaveData && this.activeCharacterId) {
      this.saveActiveCharacterData().catch(() => {});
    } else {
      const data = this.exportSaveData();
      CloudSaveManager.saveToCloud(data).catch(() => {});
    }
  }

  public resetCharacter() {
    this.player.level = 1;
    this.player.currentXp = 0;
    this.player.nextLevelXp = 100;
    this.player.worldTier = 1;
    this.player.gold = 0;
    this.playerSkillLevels = {};
    this.skillPointsAvailable = 0;
    this.passiveTree.resetTree();
    this.passiveTree.availablePoints = 0; // Starts with 0 points at level 1
    this.selectedAscendancyIds = []; // Reset ascendancies to none
    this.recalculateStats();
    this.player.hp = this.player.maxHp;
    this.player.mana = this.player.maxMana;
  }

  public addExperience(amount: number) {
    this.player.currentXp += amount;
    while (this.player.currentXp >= this.player.nextLevelXp) {
      this.player.currentXp -= this.player.nextLevelXp;
      this.triggerLevelUp();
    }
  }

  private triggerLevelUp() {
    this.player.level++;
    // Exponential / progressive next level requirement
    this.player.nextLevelXp = Math.round(100 * Math.pow(1.22, this.player.level - 1));

    // Award +1 passive point and +1 skill point per level
    this.passiveTree.availablePoints++;
    this.skillPointsAvailable++;

    // Fully replenish HP and Mana on Level Up
    this.player.hp = this.player.maxHp;
    this.player.mana = this.player.maxMana;

    // Pop visual message in gold saying "LEVEL UP!"
    const dn = this.damageNumberPool.get();
    dn.x = this.player.x;
    dn.y = this.player.y - 50;
    dn.amount = 0;
    dn.text = 'LEVEL UP!';
    dn.color = '#fde047';

    // Play level up fanfare
    audio.play('level_up', 1.0);
  }

  public useHealthPotion(): void {
    if (this.healthPotionCooldown > 0.0) return;
    if (this.player.deathTimer > 0) return;
    if (this.player.hp >= this.player.maxHp) return;

    this.player.hp = Math.min(this.player.maxHp, this.player.hp + 80);
    this.healthPotionCooldown = this.potionMaxCooldown;
    audio.play('potion_drink', 0.85);

    const dn = this.damageNumberPool.get();
    dn.x = this.player.x;
    dn.y = this.player.y - 30;
    dn.amount = 80;
    dn.color = '#4ade80';
  }

  public useManaPotion(): void {
    if (this.manaPotionCooldown > 0.0) return;
    if (this.player.deathTimer > 0) return;
    if (this.player.mana >= this.player.maxMana) return;

    this.player.mana = Math.min(this.player.maxMana, this.player.mana + 50);
    this.manaPotionCooldown = this.potionMaxCooldown;
    audio.play('potion_drink', 0.85);

    const dn = this.damageNumberPool.get();
    dn.x = this.player.x;
    dn.y = this.player.y - 30;
    dn.amount = 50;
    dn.color = '#38bdf8';
  }

  public travelToZone(waypointId: string, skipLoading: boolean = false) {
    // If traveling to a waypoint from a different act, ensure that act's waypoints are loaded
    let wp = this.worldMap.waypoints.get(waypointId);
    if (!wp) {
      if (waypointId.startsWith('act1_')) this.worldMap.setAct(1);
      else if (waypointId.startsWith('act2_')) this.worldMap.setAct(2);
      else if (waypointId.startsWith('act3_')) this.worldMap.setAct(3);
      wp = this.worldMap.waypoints.get(waypointId);
    }
    if (!wp) return;

    // Fast travel to a town automatically unlocks that town
    if (wp.status === 'locked' && wp.type === 'town') {
      wp.status = 'unlocked';
    }

    if (!skipLoading) {
      this.startLoadingTransition({
        duration: 2.2,
        pendingZoneId: waypointId,
        targetView: 'game'
      });
      return;
    }

    this.applyZoneTransfer(waypointId);
  }

  public startLoadingTransition(options: {
    duration?: number;
    pendingZoneId?: string | null;
    targetView?: 'title' | 'character_select' | 'character_create' | 'lobby' | 'game' | 'tree' | 'inventory' | 'ascendancy' | 'map' | 'settings' | 'spellbook' | null;
    onMiddle?: () => void;
  }): void {
    this.isLoadingScreen = true;
    this.loadingProgress = 0;
    this.loadingTimer = 0;
    this.loadingDuration = options.duration || 1.8;
    this.loadingFadeAlpha = 0;
    this.loadingState = 'fade_in';
    this.loadingPendingZoneId = options.pendingZoneId || null;
    this.loadingTargetView = options.targetView || null;
    this.loadingCallback = options.onMiddle || null;
    this.loadingTipIndex = Math.floor(Math.random() * this.loadingTips.length);
  }

  public applyZoneTransfer(waypointId: string) {
    let wp = this.worldMap.waypoints.get(waypointId);
    if (!wp) {
      if (waypointId.startsWith('act1_')) this.worldMap.setAct(1);
      else if (waypointId.startsWith('act2_')) this.worldMap.setAct(2);
      else if (waypointId.startsWith('act3_')) this.worldMap.setAct(3);
      wp = this.worldMap.waypoints.get(waypointId);
    }
    if (!wp) return;

    if (wp.status === 'locked' && wp.type === 'town') {
      wp.status = 'unlocked';
    }

    this.currentZone = {
      id: wp.id,
      name: wp.name,
      act: wp.act,
      type: wp.type,
      levelReq: wp.levelReq,
      isTown: wp.type === 'town'
    };

    if (this.currentZone.isTown) {
      this.lastVisitedTownId = this.currentZone.id;
    }

    this.worldMap.currentWaypointId = wp.id;
    this.worldMap.selectedWaypointId = wp.id;

    // Generate procedural 64x64 RotMG world map for this zone
    const mapEngine = ProceduralMapEngine.getInstance();
    // Towns have fixed authoratative layouts; Combat zones generate fresh new seed on each visit (RotMG / PoE style)
    const zoneSeed = wp.type === 'town' ? 1337 : (Math.floor(Math.random() * 90000) + 1000);
    const zoneBiome = wp.id === 'act1_stage1' ? 'town_wood' :
                      wp.id === 'act1_stage2' ? 'forest_grass' :
                      wp.id === 'act1_stage3' ? 'cave_stone' :
                      wp.id === 'act1_stage4' ? 'burned_village' :
                      wp.id === 'act1_stage5' ? 'autumn_fields' :
                      wp.id === 'act1_stage6' ? 'cemetery_graves' :
                      wp.id === 'act1_stage7' ? 'castle_stone' :
                      wp.id === 'act1_stage8' ? 'throne_keep' :
                      wp.id === 'act2_stage1' ? 'stilt_harbor' :
                      wp.id === 'act2_stage2' ? 'wooden_docks' :
                      wp.id === 'act2_stage3' ? 'flooded_cave' :
                      wp.id === 'act2_stage4' ? 'aqueduct_brick' :
                      wp.id === 'act2_stage5' ? 'toxic_swamp' :
                      wp.id === 'act2_stage6' ? 'sunken_temple' :
                      wp.id === 'act2_stage7' ? 'deep_sluice' :
                      wp.id === 'act2_stage8' ? 'sunken_boss' :
                      wp.id === 'act3_stage1' ? 'forge_citadel' :
                      wp.id === 'act3_stage2' ? 'ash_wastes' :
                      wp.id === 'act3_stage3' ? 'obsidian_rock' :
                      wp.id === 'act3_stage4' ? 'metal_foundry' :
                      wp.id === 'act3_stage5' ? 'sulfur_vents' :
                      wp.id === 'act3_stage6' ? 'lava_hive' :
                      wp.id === 'act3_stage7' ? 'infernal_ramparts' :
                      wp.id === 'act3_stage8' ? 'molten_core' : 'forest_grass';

    mapEngine.generateZone({
      id: wp.id,
      name: wp.name,
      act: wp.act,
      type: wp.type,
      biome: zoneBiome,
      desc: wp.description
    }, zoneSeed);

    // Reset player position to safe walkable world coordinates (center 512, 512 or closest safe floor)
    const safeSpawn = mapEngine.findSafeSpawnTile(512, 512, 8);
    this.player.x = safeSpawn.x;
    this.player.y = safeSpawn.y;

    // Reset zone progression state
    this.zoneKillCount = 0;
    this.zoneKillsRequired = this.currentZone.type === 'boss' ? 0 : 15;
    this.miniBossSpawned = false;
    this.isZoneCleared = this.worldMap.clearedWaypoints.has(wp.id);
    this.victoryBannerTimer = 0;

    // Clear any pending mouse movement destinations
    this.targetMovePos = null;
    this.moveIndicatorTimer = 0;
    this.isGroundClickStarted = false;

    // Clear active monsters
    for (let i = this.monsterPool.count - 1; i >= 0; i--) {
      this.monsterPool.release(i);
    }

    // Clear and configure town NPCs
    this.activeTownNPCs = [];

    // Only spawn monsters if NOT in a safe town; otherwise spawn designated town NPCs
    // In multiplayer rooms, whichever player enters the zone first initializes the instance
    const p2p = MultiplayerP2PManager.getInstance();
    if (!this.currentZone.isTown) {
      if (!p2p.roomId) {
        this.spawnMonsters();
      } else if (p2p.isHost) {
        // If Host enters zone, check if a client peer is already present and active in this zone
        let peerAlreadyInZone = false;
        for (const peer of p2p.remotePlayers.values()) {
          if (peer.zoneId === this.currentZone.id) {
            peerAlreadyInZone = true;
            break;
          }
        }
        if (!peerAlreadyInZone) {
          // Host is first to enter: spawn authoritative monsters
          this.spawnMonsters();
        }
        // If peer was already in zone, Host will adopt the instance via peer sync without wiping monsters
      } else {
        // Client enters: check if host (or another peer) is currently in this same zone
        const hostPeer = p2p.remotePlayers.get(p2p.hostPeerId);
        const hostIsInSameZone = hostPeer && hostPeer.zoneId === this.currentZone.id;
        if (!hostIsInSameZone) {
          // Host is elsewhere: client initializes this instance
          this.spawnMonsters();
        }
      }
    } else {
      this.setupTownNPCs();
    }

    // Auto-save game state on zone transfer
    this.saveGame();
  }

  private setupTownNPCs() {
    this.activeTownNPCs = [];
    const act = this.currentZone.act || 1;
    const mapEngine = ProceduralMapEngine.getInstance();

    const guardianPos = mapEngine.findSafeSpawnTile(this.player.x - 48, this.player.y - 32, 10);
    const shopkeeperPos = mapEngine.findSafeSpawnTile(this.player.x + 48, this.player.y - 32, 10);

    // Guardian appears in all 3 Acts (Safe Hub Mentor & Lore)
    this.activeTownNPCs.push({
      id: 'guardian',
      name: 'Guardian',
      role: 'Progression & Lore',
      textureKey: 'npc_guardian',
      x: guardianPos.x,
      y: guardianPos.y,
      act: act
    });

    // Shopkeeper appears in all 3 Acts (General Goods & Potions)
    this.activeTownNPCs.push({
      id: 'shopkeeper',
      name: 'Shopkeeper',
      role: 'Merchant',
      textureKey: 'npc_shopkeeper',
      x: shopkeeperPos.x,
      y: shopkeeperPos.y,
      act: act
    });

    // Blacksmith ONLY appears in Act 2 town
    if (act === 2) {
      const blacksmithPos = mapEngine.findSafeSpawnTile(this.player.x - 64, this.player.y + 48, 10);
      this.activeTownNPCs.push({
        id: 'blacksmith',
        name: 'Blacksmith',
        role: 'Forge & Masterwork',
        textureKey: 'npc_blacksmith',
        x: blacksmithPos.x,
        y: blacksmithPos.y,
        act: 2
      });
    }

    // Captain ONLY appears in Act 3 town
    if (act === 3) {
      const captainPos = mapEngine.findSafeSpawnTile(this.player.x + 64, this.player.y + 48, 10);
      this.activeTownNPCs.push({
        id: 'captain',
        name: 'Captain',
        role: 'Mercenaries & Pets',
        textureKey: 'npc_captain',
        x: captainPos.x,
        y: captainPos.y,
        act: 3
      });
    }

    // Spawn 2 Training Dummies (Dummie and Remiott) in all 3 towns for testing
    const dummiePos = mapEngine.findSafeSpawnTile(this.player.x + 80, this.player.y, 10);
    const dummie = this.monsterPool.get();
    dummie.id = 'dummie_target';
    dummie.name = 'Dummie';
    dummie.x = dummiePos.x;
    dummie.y = dummiePos.y;
    dummie.hp = 9999999;
    dummie.maxHp = 9999999;
    dummie.speed = 0;
    dummie.animPrefix = 'dummie';
    dummie.tier = 'common';
    dummie.isDummy = true;
    dummie.state = 'Idle';
    dummie.facingLeft = true;

    const remiottPos = mapEngine.findSafeSpawnTile(this.player.x + 112, this.player.y, 10);
    const remiott = this.monsterPool.get();
    remiott.id = 'remiott_target';
    remiott.name = 'Remiott';
    remiott.x = remiottPos.x;
    remiott.y = remiottPos.y;
    remiott.hp = 9999999;
    remiott.maxHp = 9999999;
    remiott.speed = 0;
    remiott.animPrefix = 'dummie';
    remiott.tier = 'common';
    remiott.isDummy = true;
    remiott.state = 'Idle';
    remiott.facingLeft = true;

    // Initialize Shopkeeper wares for the current act if empty
    this.refreshShopkeeperWares(act);
  }

  public refreshShopkeeperWares(act: number) {
    this.shopkeeperItems = [];

    // 6 Equipment wares scaled by act (no potions sold)
    for (let i = 0; i < 6; i++) {
      const dropRarity = i >= 4 ? 'Rare' : (i >= 2 ? 'Magic' : 'Normal');
      const item = ItemGenerator.generateDrop(act * 8, dropRarity);
      const cost = dropRarity === 'Rare' ? 350 : (dropRarity === 'Magic' ? 120 : 60);
      this.shopkeeperItems.push({ item, cost });
    }
  }

  public recalculateStats() {
    const currentClass = this.characterClasses[this.selectedClassIndex] || this.characterClasses[0];

    const passiveTotals = this.passiveTree.getTotalPassiveStats();

    // Base attributes from Class
    let baseMaxHp = currentClass.baseLife;
    let baseMaxMana = currentClass.baseMana;
    let flatEnergyShield = 0.0;
    let incEnergyShieldPct = 0.0;
    let moreEnergyShieldPct = 0.0;
    let baseSpeed = 180.0;
    let bonusDamagePct = 0.0;
    let baseMinDmg = 20.0;
    let baseMaxDmg = 35.0;
    let incFirePct = 0.0;
    let incColdPct = 0.0;
    let incLightningPct = 0.0;
    let incChaosPct = 0.0;
    let atkSpeed = 1.25;
    let critChance = 5.0;
    let critMulti = 150.0;
    let totalArmor = currentClass.baseArmor || 40.0;
    let blockChance = 0.0;
    let dodgeChance = 0.0;
    let lifeRegen = currentClass.lifeRegen || 2.0;
    let manaRegen = currentClass.manaRegen || 4.0;
    let resistFire = 0.0;
    let resistCold = 0.0;
    let resistLightning = 0.0;
    let resistChaos = 0.0;

    // Apply bonuses from up to 2 active Ascendancies
    for (const ascId of this.selectedAscendancyIds) {
      let asc: Ascendancy | undefined;
      for (const cls of this.characterClasses) {
        asc = cls.ascendancies.find(a => a.id === ascId);
        if (asc) break;
      }
      if (asc && asc.bonusStats) {
        for (const [k, v] of Object.entries(asc.bonusStats)) {
          if (k === 'max_life' || k === 'flat_life') baseMaxHp += v;
          if (k === 'maxMana') baseMaxMana += v;
          if (k === 'move_speed') baseSpeed += v;
          if (k === 'damage' || k === 'inc_physical_damage') bonusDamagePct += v;
          if (k === 'baseArmor') totalArmor += v;
          if (k === 'lifeRegen') lifeRegen += v;
          if (k === 'manaRegen') manaRegen += v;
          if (k === 'inc_fire_damage') incFirePct += v;
          if (k === 'inc_cold_damage') incColdPct += v;
          if (k === 'inc_lightning_damage') incLightningPct += v;
          if (k === 'inc_chaos_damage') incChaosPct += v;
          if (k === 'inc_elemental_damage') {
            incFirePct += v;
            incColdPct += v;
            incLightningPct += v;
          }
        }
      }

      // Apply bonuses from allocated Destiny Perks belonging to this active Path
      const pathPerks = DESTINY_TREES[ascId] || [];
      for (const perk of pathPerks) {
        if (this.allocatedDestinyPerks.has(perk.id) && perk.stats) {
          for (const [pk, pv] of Object.entries(perk.stats)) {
            if (pk === 'max_life' || pk === 'flat_life') baseMaxHp += pv;
            if (pk === 'maxMana') baseMaxMana += pv;
            if (pk === 'move_speed') baseSpeed += pv;
            if (pk === 'damage' || pk === 'flat_phys') { baseMinDmg += pv; baseMaxDmg += pv; }
            if (pk === 'inc_physical_damage' || pk === 'inc_phys') bonusDamagePct += pv;
            if (pk === 'baseArmor' || pk === 'armor') totalArmor += pv;
            if (pk === 'lifeRegen') lifeRegen += pv;
            if (pk === 'manaRegen') manaRegen += pv;
            if (pk === 'block' || pk === 'block_chance') blockChance += pv;
            if (pk === 'action_speed' || pk === 'attack_speed') atkSpeed += (pv > 1.0 ? pv / 100.0 : pv);
            if (pk === 'crit_chance') critChance += (pv > 1.0 ? pv : pv * 100.0);
            if (pk === 'crit_multi' || pk === 'crit_multiplier') critMulti += pv;
            if (pk === 'inc_fire_damage') incFirePct += pv;
            if (pk === 'inc_cold_damage') incColdPct += pv;
            if (pk === 'inc_lightning_damage') incLightningPct += pv;
            if (pk === 'inc_chaos_damage') incChaosPct += pv;
            if (pk === 'inc_elemental_damage') {
              incFirePct += pv;
              incColdPct += pv;
              incLightningPct += pv;
            }
            if (pk === 'fire_res' || pk === 'fire_resist') resistFire += pv;
            if (pk === 'cold_res' || pk === 'cold_resist') resistCold += pv;
            if (pk === 'lightning_res' || pk === 'lightning_resist') resistLightning += pv;
            if (pk === 'chaos_res' || pk === 'chaos_resist') resistChaos += pv;
            if (pk === 'flat_energy_shield' || pk === 'energy_shield') flatEnergyShield += pv;
          }
        }
      }
    }

    // Collect gear stats across all equipped slots
    const gearList = Object.values(this.equipment);
    for (const item of gearList) {
      if (!item) continue;
      const allAffixes = [...item.prefixes, ...item.suffixes];
      for (const affix of allAffixes) {
        const s = affix.stat.toLowerCase();
        const v = affix.value;
        if (s === 'max_life' || s === 'flat_life') baseMaxHp += v;
        if (s === 'flat_phys' || s === 'damage') {
          baseMinDmg += v;
          baseMaxDmg += v;
        }
        if (s === 'inc_phys' || s === 'physical_damage_pct') bonusDamagePct += v;
        if (s === 'move_speed') baseSpeed += (baseSpeed * (v / 100.0));
        if (s === 'armor' || s === 'flat_armor') totalArmor += v;
        if (s === 'block' || s === 'block_chance') blockChance += v;
        if (s === 'action_speed' || s === 'attack_speed') atkSpeed += (v > 1.0 ? v / 100.0 : v);
        if (s === 'crit_chance') critChance += (v > 1.0 ? v : v * 100.0);
        if (s === 'crit_multi' || s === 'crit_multiplier') critMulti += v;
        if (s === 'fire_damage' || s === 'inc_fire_damage') incFirePct += v;
        if (s === 'cold_damage' || s === 'inc_cold_damage') incColdPct += v;
        if (s === 'lightning_damage' || s === 'inc_lightning_damage') incLightningPct += v;
        if (s === 'chaos_damage' || s === 'inc_chaos_damage') incChaosPct += v;
        if (s === 'elemental_damage' || s === 'inc_elemental_damage') {
          incFirePct += v;
          incColdPct += v;
          incLightningPct += v;
        }
        if (s === 'fire_res' || s === 'fire_resist') resistFire += v;
        if (s === 'cold_res' || s === 'cold_resist') resistCold += v;
        if (s === 'lightning_res' || s === 'lightning_resist') resistLightning += v;
        if (s === 'chaos_res' || s === 'chaos_resist') resistChaos += v;
        if (s === 'flat_energy_shield' || s === 'energy_shield') flatEnergyShield += v;
        if (s === 'inc_energy_shield' || s === 'energy_shield_pct') incEnergyShieldPct += v;
        if (s === 'all_attributes') {
          baseMaxHp += v * 2;
          baseMaxMana += v * 2;
          totalArmor += v;
        }
      }

      // Apply Base Item Implicit modifier
      if (item.implicit && item.implicit.value) {
        const itype = item.implicit.type.toLowerCase();
        const ival = item.implicit.value;
        if (itype === 'damage' || itype === 'flat_phys') {
          baseMinDmg += ival;
          baseMaxDmg += ival;
        } else if (itype === 'armor' || itype === 'flat_armor') {
          totalArmor += ival;
        } else if (itype === 'max_life' || itype === 'flat_life') {
          baseMaxHp += ival;
        } else if (itype === 'block' || itype === 'block_chance') {
          blockChance += ival;
        } else if (itype === 'energy_shield' || itype === 'flat_energy_shield') {
          flatEnergyShield += ival;
        } else if (itype === 'all_attributes') {
          baseMaxHp += ival * 2;
          baseMaxMana += ival * 2;
          totalArmor += ival;
        }
      }

      // Apply Refinement scaling (+1.5% base stat scaling per level)
      if (item.refineLevel && item.refineLevel > 0) {
        const refineBonus = item.refineLevel * 1.5;
        if (item.slot === 'weapon') {
          bonusDamagePct += refineBonus;
        } else if (item.slot === 'helm' || item.slot === 'chest' || item.slot === 'boots' || item.slot === 'legs' || item.slot === 'gloves' || item.slot === 'shield') {
          totalArmor += totalArmor * (item.refineLevel * 0.015);
        } else if (item.slot === 'amulet' || item.slot === 'ring' || item.slot === 'belt') {
          baseMaxHp += baseMaxHp * (item.refineLevel * 0.015);
        }
      }

      // Apply Tainted power bonuses
      if (item.isTainted && item.taintedPower) {
        if (item.taintedPower.includes('+35% All Stats')) {
          bonusDamagePct += 35.0;
          totalArmor += totalArmor * 0.35;
          baseMaxHp *= 1.35;
        } else if (item.taintedPower.includes('+15% Cosmic Damage') || item.taintedPower.includes('+15% Chaos Damage')) {
          incChaosPct += 15.0;
        }
      }
    }

    // Apply passives from Constellations
    if (passiveTotals['maxLife']) baseMaxHp += passiveTotals['maxLife'];
    if (passiveTotals['flat_life']) baseMaxHp += passiveTotals['flat_life'];
    if (passiveTotals['max_life_pct']) baseMaxHp *= (1.0 + passiveTotals['max_life_pct'] / 100.0);
    if (passiveTotals['moreLife']) baseMaxHp *= (1.0 + passiveTotals['moreLife']);

    if (passiveTotals['maxMana']) baseMaxMana += passiveTotals['maxMana'];
    if (passiveTotals['manaMult']) baseMaxMana *= passiveTotals['manaMult'];

    // Energy Shield Passives
    if (passiveTotals['energyShield']) flatEnergyShield += passiveTotals['energyShield'];
    if (passiveTotals['flat_energy_shield']) flatEnergyShield += passiveTotals['flat_energy_shield'];
    if (passiveTotals['incEnergyShield']) incEnergyShieldPct += (passiveTotals['incEnergyShield'] * 100.0);
    if (passiveTotals['inc_energy_shield']) incEnergyShieldPct += passiveTotals['inc_energy_shield'];
    if (passiveTotals['moreEnergyShield']) moreEnergyShieldPct += (passiveTotals['moreEnergyShield'] * 100.0);
    if (passiveTotals['moreES']) moreEnergyShieldPct += (passiveTotals['moreES'] * 100.0);

    if (passiveTotals['armor']) totalArmor += passiveTotals['armor'];
    if (passiveTotals['lifeRegen']) lifeRegen += passiveTotals['lifeRegen'];
    if (passiveTotals['manaRegen']) manaRegen += passiveTotals['manaRegen'];
    if (passiveTotals['blockChance']) blockChance += passiveTotals['blockChance'];
    if (passiveTotals['moveSpeed']) baseSpeed += (baseSpeed * (passiveTotals['moveSpeed'] / 100.0));
    if (passiveTotals['atkSpeed']) atkSpeed += (atkSpeed * passiveTotals['atkSpeed']);
    if (passiveTotals['atkSpeedMult']) atkSpeed *= passiveTotals['atkSpeedMult'];
    if (passiveTotals['critChance']) critChance += passiveTotals['critChance'];
    if (passiveTotals['spellCritMulti']) critMulti += (passiveTotals['spellCritMulti'] * 100.0);

    // Physical damage
    if (passiveTotals['incPhys']) bonusDamagePct += (passiveTotals['incPhys'] * 100.0);
    if (passiveTotals['inc_physical_damage']) bonusDamagePct += passiveTotals['inc_physical_damage'];

    // Elemental damage
    if (passiveTotals['incFire']) incFirePct += (passiveTotals['incFire'] * 100.0);
    if (passiveTotals['inc_fire_damage']) incFirePct += passiveTotals['inc_fire_damage'];
    if (passiveTotals['moreFire']) incFirePct += (passiveTotals['moreFire'] * 100.0);

    if (passiveTotals['incLightning']) incLightningPct += (passiveTotals['incLightning'] * 100.0);
    if (passiveTotals['inc_lightning_damage']) incLightningPct += passiveTotals['inc_lightning_damage'];

    if (passiveTotals['incCold']) incColdPct += (passiveTotals['incCold'] * 100.0);
    if (passiveTotals['inc_cold_damage']) incColdPct += passiveTotals['inc_cold_damage'];

    if (passiveTotals['inc_elemental_damage']) {
      incFirePct += passiveTotals['inc_elemental_damage'];
      incColdPct += passiveTotals['inc_elemental_damage'];
      incLightningPct += passiveTotals['inc_elemental_damage'];
    }

    // Spell damage bonus applies to all magical elements
    if (passiveTotals['incSpell']) {
      const spellBonus = passiveTotals['incSpell'] * 100.0;
      incFirePct += spellBonus;
      incColdPct += spellBonus;
      incLightningPct += spellBonus;
      incChaosPct += spellBonus;
    }

    // Chaos & resistances
    if (passiveTotals['incChaos']) incChaosPct += (passiveTotals['incChaos'] * 100.0);
    if (passiveTotals['inc_chaos_damage']) incChaosPct += passiveTotals['inc_chaos_damage'];

    if (passiveTotals['fireResist']) resistFire += passiveTotals['fireResist'];
    if (passiveTotals['chaosResist']) resistChaos += passiveTotals['chaosResist'];

    // Keystones special modifiers
    if (passiveTotals['acrobatics']) {
      dodgeChance += (passiveTotals['dodgeChance'] || 15.0);
      if (passiveTotals['lessArmor']) {
        totalArmor *= (1.0 - passiveTotals['lessArmor']);
      }
      if (passiveTotals['lessES']) {
        flatEnergyShield *= (1.0 - passiveTotals['lessES']);
      }
    } else if (passiveTotals['dodgeChance']) {
      dodgeChance += passiveTotals['dodgeChance'];
    }

    if (passiveTotals['avatarOfFlame']) {
      // 50% of Physical and Cold converted to Fire:
      // Half of physical damage bonuses convert to Fire
      const physBonusToConvert = bonusDamagePct * 0.5;
      bonusDamagePct -= physBonusToConvert;
      incFirePct += physBonusToConvert;

      const coldBonusToConvert = incColdPct * 0.5;
      incColdPct -= coldBonusToConvert;
      incFirePct += coldBonusToConvert;

      // 35% More Fire Damage multiplier
      incFirePct = ((100.0 + incFirePct) * 1.35) - 100.0;

      // Deal no Cosmic (Chaos) damage
      incChaosPct = -100.0;
    }
    if (passiveTotals['bloodMagic']) {
      baseMaxMana = 0;
    }
    if (!passiveTotals['soulReaper']) {
      this.soulReaperStacks = 0;
      this.soulReaperTimer = 0.0;
    }
    if (passiveTotals['maxLifeOverride']) {
      baseMaxHp = passiveTotals['maxLifeOverride'];
    }
    if (passiveTotals['chaosImmune']) {
      resistChaos = 100;
    }


    // Final computed stats
    this.player.maxHp = Math.round(baseMaxHp);
    this.player.hp = Math.min(this.player.hp, this.player.maxHp);
    this.player.maxMana = Math.round(baseMaxMana);
    this.player.mana = Math.min(this.player.mana, this.player.maxMana);

    // Energy Shield computation (float precision with non-linear scaling)
    const finalES = flatEnergyShield * (1.0 + incEnergyShieldPct / 100.0) * (1.0 + moreEnergyShieldPct / 100.0);
    this.player.maxEnergyShield = parseFloat(finalES.toFixed(1));
    this.player.energyShield = Math.min(this.player.energyShield, this.player.maxEnergyShield);
    this.player.hasEldritchBattery = !!passiveTotals['eldritchBattery'];
    this.player.hasBloodMagic = !!passiveTotals['bloodMagic'];

    this.player.speed = baseSpeed;

    const physMult = 1.0 + bonusDamagePct / 100.0;
    this.player.minDamage = Math.round(baseMinDmg * physMult);
    this.player.maxDamage = Math.round(baseMaxDmg * physMult);
    this.player.incPhysDmg = Math.round(bonusDamagePct);
    this.player.incFireDmg = Math.round(incFirePct);
    this.player.incColdDmg = Math.round(incColdPct);
    this.player.incLightningDmg = Math.round(incLightningPct);
    this.player.incChaosDmg = Math.round(incChaosPct);
    this.player.attackSpeed = parseFloat(atkSpeed.toFixed(2));
    this.player.critChance = parseFloat(critChance.toFixed(1));
    this.player.critMultiplier = Math.round(critMulti);
    this.player.totalArmor = Math.round(totalArmor);
    this.player.physMitigation = parseFloat(Math.min(75, totalArmor / (totalArmor + 200) * 100).toFixed(1));
    this.player.blockChance = Math.min(75, Math.round(blockChance));
    this.player.dodgeChance = Math.min(75, Math.round(dodgeChance));
    this.player.lifeRegen = parseFloat(lifeRegen.toFixed(1));
    this.player.manaRegen = parseFloat(manaRegen.toFixed(1));
    this.player.resists = {
      fire: Math.min(75, Math.round(resistFire)),
      cold: Math.min(75, Math.round(resistCold)),
      lightning: Math.min(75, Math.round(resistLightning)),
      chaos: passiveTotals['chaosImmune'] ? 100 : Math.min(75, Math.round(resistChaos))
    };
  }

  private async loadData() {
    try {
      const bRes = await fetch('/data/bloodlines.json');
      this.bloodlines = await bRes.json();
    } catch (e) {
      console.error('Error loading game data', e);
    }
  }

  private async loadPackTextures() {
    const list = [
      // Hero classes (Knight, Wizard, Archer, Swordsman)
      ['warrior_idle', '/textures/hero/warrior_Idle.png'],
      ['warrior_walk', '/textures/hero/warrior_Walk.png'],
      ['warrior_attack', '/textures/hero/warrior_Attack01.png'],
      ['warrior_attack01', '/textures/hero/warrior_Attack01.png'],
      ['warrior_attack02', '/textures/hero/warrior_Attack02.png'],
      ['warrior_attack03', '/textures/hero/warrior_Attack03.png'],
      ['warrior_hurt', '/textures/hero/warrior_Hurt.png'],
      ['warrior_death', '/textures/hero/warrior_Death.png'],
      ['mage_idle', '/textures/hero/mage_Idle.png'],
      ['mage_walk', '/textures/hero/mage_Walk.png'],
      ['mage_attack', '/textures/hero/mage_Attack01.png'],
      ['mage_attack01', '/textures/hero/mage_Attack01.png'],
      ['mage_attack02', '/textures/hero/mage_Attack02.png'],
      ['mage_hurt', '/textures/hero/mage_Hurt.png'],
      ['mage_death', '/textures/hero/mage_DEATH.png'],
      ['hunter_idle', '/textures/hero/hunter_Idle.png'],
      ['hunter_walk', '/textures/hero/hunter_Walk.png'],
      ['hunter_attack', '/textures/hero/hunter_Attack01.png'],
      ['hunter_attack01', '/textures/hero/hunter_Attack01.png'],
      ['hunter_attack02', '/textures/hero/hunter_Attack02.png'],
      ['hunter_hurt', '/textures/hero/hunter_Hurt.png'],
      ['hunter_death', '/textures/hero/hunter_Death.png'],
      ['rogue_idle', '/textures/hero/rogue_Idle.png'],
      ['rogue_walk', '/textures/hero/rogue_Walk.png'],
      ['rogue_attack', '/textures/hero/rogue_Attack01.png'],
      ['rogue_attack01', '/textures/hero/rogue_Attack01.png'],
      ['rogue_attack02', '/textures/hero/rogue_Attack02.png'],
      ['rogue_hurt', '/textures/hero/rogue_Hurt.png'],
      ['rogue_death', '/textures/hero/rogue_Death.png'],

      // Fallback soldier
      ['hero_idle', '/textures/hero/warrior_Idle.png'],
      ['hero_walk', '/textures/hero/warrior_Walk.png'],
      ['hero_attack', '/textures/hero/warrior_Attack01.png'],
      ['hero_attack01', '/textures/hero/warrior_Attack01.png'],
      ['hero_hurt', '/textures/hero/warrior_Hurt.png'],
      ['hero_death', '/textures/hero/warrior_Death.png'],

      // Monsters
      ['orc_idle', '/textures/monsters/Orc_Idle.png'],
      ['orc_walk', '/textures/monsters/Orc_Walk.png'],
      ['orc_attack', '/textures/monsters/Orc_Attack01.png'],
      ['orc_attack01', '/textures/monsters/Orc_Attack01.png'],
      ['orc_hurt', '/textures/monsters/Orc_Hurt.png'],
      ['orc_death', '/textures/monsters/Orc_Death.png'],

      ['demon_idle', '/textures/monsters/Demon_A_Idle.png'],
      ['demon_walk', '/textures/monsters/Demon_A_Walk.png'],
      ['demon_attack', '/textures/monsters/Demon_A_Attack01.png'],
      ['demon_attack01', '/textures/monsters/Demon_A_Attack01.png'],
      ['demon_hurt', '/textures/monsters/Demon_A_Hurt.png'],
      ['demon_death', '/textures/monsters/Demon_A_Death.png'],

      ['skeleton_idle', '/textures/monsters/skeleton_Idle.png'],
      ['skeleton_walk', '/textures/monsters/skeleton_Walk.png'],
      ['skeleton_attack', '/textures/monsters/skeleton_Attack01.png'],
      ['skeleton_attack01', '/textures/monsters/skeleton_Attack01.png'],
      ['skeleton_hurt', '/textures/monsters/skeleton_Hurt.png'],
      ['skeleton_death', '/textures/monsters/skeleton_Death.png'],

      ['slime_idle', '/textures/monsters/slime_Idle.png'],
      ['slime_walk', '/textures/monsters/slime_Walk.png'],
      ['slime_attack', '/textures/monsters/slime_Attack01.png'],
      ['slime_attack01', '/textures/monsters/slime_Attack01.png'],
      ['slime_hurt', '/textures/monsters/slime_Hurt.png'],
      ['slime_death', '/textures/monsters/slime_Death.png'],

      ['werewolf_idle', '/textures/monsters/werewolf_Idle.png'],
      ['werewolf_walk', '/textures/monsters/werewolf_Walk.png'],
      ['werewolf_attack', '/textures/monsters/werewolf_Attack01.png'],
      ['werewolf_attack01', '/textures/monsters/werewolf_Attack01.png'],
      ['werewolf_hurt', '/textures/monsters/werewolf_Hurt.png'],
      ['werewolf_death', '/textures/monsters/werewolf_Death.png'],

      ['armored_orc_idle', '/textures/monsters/armored_orc_Idle.png'],
      ['armored_orc_walk', '/textures/monsters/armored_orc_Walk.png'],
      ['armored_orc_attack', '/textures/monsters/armored_orc_Attack01.png'],
      ['armored_orc_attack01', '/textures/monsters/armored_orc_Attack01.png'],
      ['armored_orc_hurt', '/textures/monsters/armored_orc_Hurt.png'],
      ['armored_orc_death', '/textures/monsters/armored_orc_Death.png'],

      ['blood_monster_idle', '/textures/monsters/blood_monster_Idle.png'],
      ['blood_monster_walk', '/textures/monsters/blood_monster_Walk.png'],
      ['blood_monster_attack', '/textures/monsters/blood_monster_Attack01.png'],
      ['blood_monster_attack01', '/textures/monsters/blood_monster_Attack01.png'],
      ['blood_monster_attack02', '/textures/monsters/blood_monster_Attack02.png'],
      ['blood_monster_hurt', '/textures/monsters/blood_monster_Hurt.png'],
      ['blood_monster_death', '/textures/monsters/blood_monster_Death.png'],

      ['env_floor', '/textures/environment/floor.png'],
      ['env_wall', '/textures/environment/wall.png'],
      // Action icons
      ['action_slot', '/textures/icons/actions/action_slot.png'],
      ['icon_bag', '/textures/icons/actions/bag.png'],
      ['icon_tree', '/textures/icons/actions/passive_tree.png'],
      ['icon_ascendancy', '/textures/icons/actions/ascendancy.png'],
      ['icon_skills', '/textures/icons/actions/skills.png'],
      ['icon_settings', '/textures/icons/actions/settings.png'],
      ['icon_discord', '/textures/icons/discord.png'],
      ['btn_accept', '/textures/icons/actions/btn_accept.png'],
      ['btn_reject', '/textures/icons/actions/btn_reject.png'],
      // Consumables & Currency
      ['icon_potion_hp', '/textures/icons/consumables/potion_health.png'],
      ['icon_potion_mana', '/textures/icons/consumables/potion_mana.png'],
      ['icon_gold', '/textures/icons/currency/gold_coin.png'],
      ['anim_gold_coin', '/textures/environment/gold_coin.png'],
      // Dialog UI
      ['dialog_box_small', '/textures/ui/dialog_box_small.png'],
      ['dialog_box_medium', '/textures/ui/dialog_box_medium.png'],
      ['dialog_retrat', '/textures/ui/dialog_retrat.png'],
      ['ui_star_favorite', '/textures/ui/star_favorite.png'],
      // Loading Screen UI
      ['loading_bg_act1', '/textures/ui/loading/loading_bg_act1.png'],
      ['loading_bar_frame', '/textures/ui/loading/loading_bar_frame.png'],
      ['loading_icon', '/textures/ui/loading_icon.png'],
      // Bottom Hotbar Frames
      ['hotbar_potions', '/textures/ui/hotbar_potions.png'],
      ['hotbar_skills', '/textures/ui/hotbar_skills.png'],
      ['hotbar_passives', '/textures/ui/hotbar_passives.png'],
      // NPCs
      ['npc_blacksmith', '/textures/npcs/blacksmith_Idle.png'],
      ['npc_shopkeeper', '/textures/npcs/shopkeeper_Idle.png'],
      ['npc_guardian', '/textures/npcs/guardian_Idle.png'],
      ['npc_captain', '/textures/npcs/captain_Idle.png'],
      ['npc_dummie', '/textures/npcs/dummie_Idle.png'],
      ['dummie_idle', '/textures/npcs/dummie_Idle.png'],
      // NPC Portraits
      ['portrait_blacksmith', '/textures/npcs/portraits/blacksmith.png'],
      ['portrait_shopkeeper', '/textures/npcs/portraits/shopkeeper.png'],
      ['portrait_guardian', '/textures/npcs/portraits/guardian.png'],
      ['portrait_captain', '/textures/npcs/portraits/captain.png'],
      // 32 Active Skill Spritesheets
      ['skill_heavy_strike', '/assets/skills/warrior/heavy_strike.png'],
      ['skill_cleave', '/assets/skills/warrior/cleave.png'],
      ['skill_leap_slam', '/assets/skills/warrior/leap_slam.png'],
      ['skill_ground_slam', '/assets/skills/warrior/ground_slam.png'],
      ['skill_war_cry', '/assets/skills/warrior/war_cry.png'],
      ['skill_whirlwind', '/assets/skills/warrior/whirlwind.png'],
      ['skill_iron_fortress', '/assets/skills/warrior/iron_fortress.png'],
      ['skill_earthquake', '/assets/skills/warrior/earthquake.png'],
      ['skill_firebolt', '/assets/skills/mage/firebolt.png'],
      ['skill_frost_nova', '/assets/skills/mage/frost_nova.png'],
      ['skill_blink', '/assets/skills/mage/blink.png'],
      ['skill_chain_lightning', '/assets/skills/mage/chain_lightning.png'],
      ['skill_arcane_shield', '/assets/skills/mage/arcane_shield.png'],
      ['skill_blizzard', '/assets/skills/mage/blizzard.png'],
      ['skill_flame_pillar', '/assets/skills/mage/flame_pillar.png'],
      ['skill_meteor', '/assets/skills/mage/meteor.png'],
      ['skill_quick_shot', '/assets/skills/hunter/quick_shot.png'],
      ['skill_split_arrow', '/assets/skills/hunter/split_arrow.png'],
      ['skill_tumble', '/assets/skills/hunter/tumble.png'],
      ['skill_explosive_trap', '/assets/skills/hunter/explosive_trap.png'],
      ['skill_rain_of_arrows', '/assets/skills/hunter/rain_of_arrows.png'],
      ['skill_eagle_eye', '/assets/skills/hunter/eagle_eye.png'],
      ['skill_snipe', '/assets/skills/hunter/snipe.png'],
      ['skill_ballista', '/assets/skills/hunter/ballista.png'],
      ['skill_twin_daggers', '/assets/skills/rogue/twin_daggers.png'],
      ['skill_poison_blade', '/assets/skills/rogue/poison_blade.png'],
      ['skill_shadow_step', '/assets/skills/rogue/shadow_step.png'],
      ['skill_fan_of_knives', '/assets/skills/rogue/fan_of_knives.png'],
      ['skill_smoke_screen', '/assets/skills/rogue/smoke_screen.png'],
      ['skill_adrenaline', '/assets/skills/rogue/adrenaline.png'],
      ['skill_blade_flurry', '/assets/skills/rogue/blade_flurry.png'],
      // Passive & Keystone FX Sprites
      ['skill_thors_wrath_shockwave', '/assets/passives/thors_wrath_shockwave.png'],
      ['skill_solar_corona', '/assets/passives/solar_corona.png'],
      ['skill_stormcaller_shock', '/assets/passives/stormcaller_shock.png'],
      ['skill_toxic_miasma', '/textures/skills/toxic_miasma.png'],
      ['keystone_reaper', '/textures/passivetree/keystone_reaper.png'],
      // Forge Materials
      ['mat_scrap', '/textures/items/materials/iron_scraps.png'],
      ['mat_arcane_dust', '/textures/items/materials/arcane_dust.png'],
      ['mat_forged_steel', '/textures/items/materials/forged_ingot.png'],
      ['mat_void_core', '/textures/items/materials/void_core.png'],
      ['star_favorite', '/textures/ui/star_favorite.png'],
      // Monster Rarity Skulls
      ['tex_skull_champion', '/textures/icons/rarity/skull_champion.png'],
      ['tex_skull_elite', '/textures/icons/rarity/skull_elite.png'],
      ['tex_skull_miniboss', '/textures/icons/rarity/skull_miniboss.png'],
      ['tex_skull_boss', '/textures/icons/rarity/skull_boss.png'],
      // Debuff Icons
      ['tex_debuff_chill', '/textures/icons/debuffs/debuff_chill.png'],
      ['tex_debuff_bleed', '/textures/icons/debuffs/debuff_bleed.png'],
      ['tex_debuff_poison', '/textures/icons/debuffs/debuff_poison.png'],
      ['tex_debuff_burn', '/textures/icons/debuffs/debuff_burn.png'],
      ['tex_debuff_shock', '/textures/icons/debuffs/debuff_shock.png'],
      ['tex_debuff_stun', '/textures/icons/debuffs/debuff_stun.png'],
      ['tex_debuff_curse', '/textures/icons/debuffs/debuff_curse.png']
    ];

    const promises = list.map(([key, src]) => {
      return new Promise<void>((resolve) => {
        const img = new Image();
        img.src = src;
        img.onload = () => {
          this.textures.set(key, img);

          // For hero and monster spritesheets, detect true populated frames by scanning alpha
          if ((key.startsWith('warrior_') || key.startsWith('mage_') || key.startsWith('hunter_') || key.startsWith('rogue_') || key.includes('_attack') || key.includes('_Attack')) && img.naturalHeight > 0 && img.naturalWidth > img.naturalHeight) {
            try {
              const frameSize = img.naturalHeight;
              const rawFrames = Math.floor(img.naturalWidth / frameSize);
              if (rawFrames > 1) {
                const offscreen = document.createElement('canvas');
                offscreen.width = img.naturalWidth;
                offscreen.height = img.naturalHeight;
                const offCtx = offscreen.getContext('2d', { willReadFrequently: true });
                if (offCtx) {
                  offCtx.drawImage(img, 0, 0);
                  let validCount = 0;
                  for (let f = 0; f < rawFrames; f++) {
                    const imgData = offCtx.getImageData(f * frameSize, 0, frameSize, frameSize);
                    const data = imgData.data;
                    let hasPixels = false;
                    // Check every 16th pixel for speed
                    for (let p = 3; p < data.length; p += 16) {
                      if (data[p] > 10) {
                        hasPixels = true;
                        break;
                      }
                    }
                    if (hasPixels) validCount = f + 1;
                  }
                  if (validCount > 0 && validCount < rawFrames) {
                    this.textureValidFrames.set(key, validCount);
                  }
                }
              }
            } catch (_) {
              // Fallback silently if canvas context is restricted
            }
          }

          resolve();
        };
        img.onerror = () => resolve();
      });
    });
    await Promise.all(promises);
  }

  private async loadOrnateUI() {
    try {
      const res = await fetch('/textures/ui/ornate/slices.json');
      this.uiSlices = await res.json();
      this.ornateSheet = new Image();
      this.ornateSheet.src = `/textures/ui/ornate/DarkRedUISheet.png?v=${Date.now()}`;
      await new Promise<void>((resolve) => {
        if (!this.ornateSheet) return resolve();
        if (this.ornateSheet.complete) return resolve();
        this.ornateSheet.onload = () => resolve();
        this.ornateSheet.onerror = () => resolve();
      });
    } catch (e) {
      console.error('Failed to load Ornate UI', e);
    }
  }

  public draw9Slice(sliceName: string, dx: number, dy: number, dw: number, dh: number) {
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
    this.ctx.drawImage(this.ornateSheet, sx, sy, bL, bT, dx, dy, bL, bT);
    this.ctx.drawImage(this.ornateSheet, sx + sw - bR, sy, bR, bT, dx + dw - bR, dy, bR, bT);
    this.ctx.drawImage(this.ornateSheet, sx, sy + sh - bB, bL, bB, dx, dy + dh - bB, bL, bB);
    this.ctx.drawImage(this.ornateSheet, sx + sw - bR, sy + sh - bB, bR, bB, dx + dw - bR, dy + dh - bB, bR, bB);

    // Edges
    if (targetCW > 0) {
      this.ctx.drawImage(this.ornateSheet, sx + bL, sy, cW, bT, dx + bL, dy, targetCW, bT);
      this.ctx.drawImage(this.ornateSheet, sx + bL, sy + sh - bB, cW, bB, dx + bL, dy + dh - bB, targetCW, bB);
    }
    if (targetCH > 0) {
      this.ctx.drawImage(this.ornateSheet, sx, sy + bT, bL, cH, dx, dy + bT, bL, targetCH);
      this.ctx.drawImage(this.ornateSheet, sx + sw - bR, sy + bT, bR, cH, dx + dw - bR, dy + bT, bR, targetCH);
    }

    // Center fill
    if (targetCW > 0 && targetCH > 0) {
      this.ctx.drawImage(this.ornateSheet, sx + bL, sy + bT, cW, cH, dx + bL, dy + bT, targetCW, targetCH);
    }
  }

  public draw3SliceHorizontal(sliceName: string, dx: number, dy: number, dw: number, dh: number) {
    if (!this.ornateSheet || !this.ornateSheet.complete) return;
    const s = this.uiSlices[sliceName];
    if (!s) return;

    const sx = s.canvasRect.x;
    const sy = s.canvasRect.y;
    const sw = s.canvasRect.w;
    const sh = s.canvasRect.h;

    const bL = s.border.left;
    const bR = s.border.right;

    const cW = sw - bL - bR;
    const targetCW = Math.max(0, dw - bL - bR);

    // Left cap
    this.ctx.drawImage(this.ornateSheet, sx, sy, bL, sh, dx, dy, bL, dh);
    // Center tiled/stretched
    if (targetCW > 0) {
      this.ctx.drawImage(this.ornateSheet, sx + bL, sy, cW, sh, dx + bL, dy, targetCW, dh);
    }
    // Right cap
    this.ctx.drawImage(this.ornateSheet, sx + sw - bR, sy, bR, sh, dx + dw - bR, dy, bR, dh);
  }

  public drawOrnateSprite(sliceName: string, dx: number, dy: number, dw?: number, dh?: number) {
    if (!this.ornateSheet || !this.ornateSheet.complete) return;
    const s = this.uiSlices[sliceName];
    if (!s) return;
    const targetW = dw || s.canvasRect.w;
    const targetH = dh || s.canvasRect.h;
    this.ctx.drawImage(this.ornateSheet, s.canvasRect.x, s.canvasRect.y, s.canvasRect.w, s.canvasRect.h, dx, dy, targetW, targetH);
  }

  public getTexture(pathOrKey: string): HTMLImageElement | undefined {
    let tex = this.textures.get(pathOrKey);
    if (!tex && pathOrKey.startsWith('/')) {
      tex = new Image();
      tex.src = pathOrKey;
      this.textures.set(pathOrKey, tex);
    }
    return tex;
  }

  private setupInputs() {
    window.addEventListener('keydown', (e) => {
      if (this.isLoadingScreen) {
        e.preventDefault();
        return;
      }
      // Handle text input during Title / Auth screen
      if (this.activeView === 'title') {
        if (e.key === 'Tab') {
          e.preventDefault();
          this.authActiveField = this.authActiveField === 'email' ? 'password' : 'email';
          return;
        }
        if (e.key === 'Enter') {
          e.preventDefault();
          this.handleAuthSubmit();
          return;
        }
        if (e.key === 'Backspace') {
          e.preventDefault();
          if (this.authActiveField === 'email') {
            this.authEmailInput = this.authEmailInput.slice(0, -1);
          } else if (this.authActiveField === 'password') {
            this.authPasswordInput = this.authPasswordInput.slice(0, -1);
          }
          return;
        }
        if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
          e.preventDefault();
          if (this.authActiveField === 'email' && this.authEmailInput.length < 50) {
            this.authEmailInput += e.key;
          } else if (this.authActiveField === 'password' && this.authPasswordInput.length < 50) {
            this.authPasswordInput += e.key;
          }
          return;
        }
        return;
      }

      // Handle text input during Character Creation
      if (this.activeView === 'character_create') {
        if (e.key === 'Enter') {
          e.preventDefault();
          this.handleCharacterCreateSubmit();
          return;
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          this.activeView = 'character_select';
          return;
        }
        if (e.key === 'Backspace') {
          e.preventDefault();
          this.newCharNameInput = this.newCharNameInput.slice(0, -1);
          return;
        }
        if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
          e.preventDefault();
          if (this.newCharNameInput.length < 16 && /^[a-zA-Z0-9 _-]$/.test(e.key)) {
            this.newCharNameInput += e.key;
          }
          return;
        }
        return;
      }

      // Handle text input during Lobby Chat or Modals
      if (this.activeView === 'lobby') {
        // 1. Create Room Modal Input
        if (this.lobbyCreateModalOpen) {
          if (e.key === 'Escape') {
            e.preventDefault();
            this.lobbyCreateModalOpen = false;
            return;
          }
          if (e.key === 'Tab') {
            e.preventDefault();
            this.lobbyCreateFocusedField = this.lobbyCreateFocusedField === 'name' ? 'password' : 'name';
            return;
          }
          if (e.key === 'Enter') {
            e.preventDefault();
            this.confirmCreateRoom();
            return;
          }
          if (e.key === 'Backspace') {
            e.preventDefault();
            if (this.lobbyCreateFocusedField === 'name') {
              if (this.lobbyCreateRoomName.length > 0) this.lobbyCreateRoomName = this.lobbyCreateRoomName.slice(0, -1);
            } else {
              if (this.lobbyCreatePassword.length > 0) this.lobbyCreatePassword = this.lobbyCreatePassword.slice(0, -1);
            }
            return;
          }
          if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
            e.preventDefault();
            if (this.lobbyCreateFocusedField === 'name') {
              if (this.lobbyCreateRoomName.length < 24) this.lobbyCreateRoomName += e.key;
            } else {
              if (this.lobbyCreatePassword.length < 16) this.lobbyCreatePassword += e.key;
            }
            return;
          }
          return;
        }

        // 2. Join Room Password Prompt Modal Input
        if (this.lobbyJoinPasswordModalOpen) {
          if (e.key === 'Escape') {
            e.preventDefault();
            this.lobbyJoinPasswordModalOpen = false;
            this.lobbyTargetJoinRoom = null;
            return;
          }
          if (e.key === 'Enter') {
            e.preventDefault();
            this.confirmJoinRoomWithPassword();
            return;
          }
          if (e.key === 'Backspace') {
            e.preventDefault();
            if (this.lobbyJoinPasswordInput.length > 0) {
              this.lobbyJoinPasswordInput = this.lobbyJoinPasswordInput.slice(0, -1);
            }
            return;
          }
          if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
            e.preventDefault();
            if (this.lobbyJoinPasswordInput.length < 16) {
              this.lobbyJoinPasswordInput += e.key;
            }
            return;
          }
          return;
        }

        if (e.key === 'Escape') {
          e.preventDefault();
          LobbyNetworkManager.getInstance().leaveLobby();
          this.activeView = 'character_select';
          return;
        }
        if (e.key === 'Enter') {
          e.preventDefault();
          this.sendLobbyChatMessage();
          return;
        }
        if (e.key === 'Backspace') {
          e.preventDefault();
          this.lobbyChatInput = this.lobbyChatInput.slice(0, -1);
          return;
        }
        if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
          e.preventDefault();
          if (this.lobbyChatInput.length < 80) {
            this.lobbyChatInput += e.key;
          }
          return;
        }
        return;
      }

      // Handle Escape in Character Select to logout/return to title
      if (this.activeView === 'character_select') {
        if (e.key === 'Escape') {
          e.preventDefault();
          if (this.characterDeleteConfirmId) {
            this.characterDeleteConfirmId = null;
          } else {
            if (this.activeCharacterId) {
              this.saveActiveCharacterData().catch(() => {});
            } else if (this.accountSaveData) {
              CloudSaveManager.saveAccount(this.accountSaveData).catch(() => {});
            }
            CloudSaveManager.signOut().catch(() => {});
            this.authenticatedUser = null;
            this.activeCharacterId = null;
            this.startLoadingTransition({
              duration: 1.5,
              targetView: 'title'
            });
          }
          return;
        }
        return;
      }

      // Only process in-game hotkeys and UI modals when activeView is 'game' or an in-game modal
      const inGameViews = ['game', 'inventory', 'tree', 'ascendancy', 'map', 'spellbook', 'settings'];
      if (!inGameViews.includes(this.activeView)) {
        return;
      }

      this.keys.add(e.code);
      if (this.activeView === 'game') {
        if (e.code === 'Digit1') this.castSkill(0);
        if (e.code === 'Digit2') this.castSkill(1);
        if (e.code === 'Digit3') this.castSkill(2);
        if (e.code === 'Digit4') this.castSkill(3);
        if (e.code === 'KeyQ') this.useHealthPotion();
        if (e.code === 'KeyE') this.useManaPotion();
      }

      if (e.code === 'KeyB') {
        this.activeView = this.activeView === 'spellbook' ? 'game' : 'spellbook';
        this.keys.clear();
        this.targetMovePos = null;
        audio.play('ui_click', 0.6);
      }
      if (e.code === 'KeyP') {
        this.activeView = this.activeView === 'tree' ? 'game' : 'tree';
        this.keys.clear();
        this.targetMovePos = null;
        audio.play('ui_click', 0.6);
      }
      if (e.code === 'KeyI') {
        if (this.activeNPCId) this.closeActiveNPCModal();
        this.isDiscardMode = false;
        this.markedForDiscard.clear();
        this.activeView = this.activeView === 'inventory' ? 'game' : 'inventory';
        this.keys.clear();
        this.targetMovePos = null;
        audio.play('ui_click', 0.6);
      }
      if (e.code === 'KeyK') {
        if (this.activeNPCId) this.closeActiveNPCModal();
        this.activeView = this.activeView === 'ascendancy' ? 'game' : 'ascendancy';
        this.keys.clear();
        this.targetMovePos = null;
        audio.play('ui_click', 0.6);
      }
      if (e.code === 'KeyM') {
        if (this.activeNPCId) this.closeActiveNPCModal();
        this.activeView = this.activeView === 'map' ? 'game' : 'map';
        this.keys.clear();
        this.targetMovePos = null;
        audio.play('ui_click', 0.6);
      }
      if (e.code === 'KeyF') {
        if (this.currentZone.isTown && this.activeView === 'game' && this.nearbyInteractNPC) {
          audio.play('ui_click', 0.6);
          const greetings: Record<string, { text: string; action: string }> = {
            guardian: { text: 'Traveler, vigilance is vital. The outlands stir.', action: 'TASKS' },
            shopkeeper: { text: 'Looking for rare weapons and enchanted wares today?', action: 'SHOP' },
            blacksmith: { text: 'Need your blade honed or armor forged?', action: 'FORGE' },
            captain: { text: 'Ready to rally companions for the peaks?', action: 'PETS' }
          };
          const g = greetings[this.nearbyInteractNPC.id] || { text: 'Greetings, hero of the realm.', action: 'TALK' };
          this.activeNPCBubble = {
            npcId: this.nearbyInteractNPC.id as 'guardian' | 'shopkeeper' | 'blacksmith' | 'captain',
            text: g.text,
            actionLabel: g.action,
            x: this.player.x,
            y: this.player.y
          };
        }
      }
      if (e.code === 'Escape') {
        if (this.activeNPCId) {
          this.closeActiveNPCModal();
          return;
        }
        if (this.activeNPCBubble) {
          this.activeNPCBubble = null;
          return;
        }
        if (this.activeView === 'settings') {
          this.activeView = this.settingsReturnView;
          return;
        }
        if (this.resetSkillsModalOpen) {
          this.resetSkillsModalOpen = false;
          return;
        }
        if (this.resetDestinyModalOpen) {
          this.resetDestinyModalOpen = false;
          return;
        }
        // If an in-game modal is open, return to gameplay
        if (['inventory', 'tree', 'ascendancy', 'map', 'spellbook'].includes(this.activeView)) {
          this.isDiscardMode = false;
          this.markedForDiscard.clear();
          this.activeView = 'game';
          this.keys.clear();
          this.targetMovePos = null;
          return;
        }
      }
    });

    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.targetMovePos = null;
    });

    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const prevX = this.mouseX;
      const prevY = this.mouseY;
      this.mouseX = (e.clientX - rect.left) * (this.canvas.width / rect.width);
      this.mouseY = (e.clientY - rect.top) * (this.canvas.height / rect.height);

      if (this.activeView === 'tree' && this.isMouseDown) {
        this.passiveTree.panX += this.mouseX - prevX;
        this.passiveTree.panY += this.mouseY - prevY;
      }
    });

    // Right click prevention and context menu trigger
    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      const rect = this.canvas.getBoundingClientRect();
      const clickX = (e.clientX - rect.left) * (this.canvas.width / rect.width);
      const clickY = (e.clientY - rect.top) * (this.canvas.height / rect.height);
      this.mouseX = clickX;
      this.mouseY = clickY;

      if (this.activeView === 'tree') {
        const node = this.passiveTree.getNodeAt(clickX, clickY, this.canvas.width, this.canvas.height);
        if (node && this.passiveTree.deallocate(node.id)) {
          this.recalculateStats();
        }
      } else if (this.activeView === 'inventory') {
        this.openContextMenuAt(clickX, clickY);
      } else if (this.activeView === 'spellbook') {
        this.openSkillContextMenuAt(clickX, clickY);
      }
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (this.isLoadingScreen) return;
      this.isMouseDown = true;

      // Close context menu if clicking outside or handle option click
      if (this.contextMenu && this.contextMenu.visible) {
        if (this.handleContextMenuClick(this.mouseX, this.mouseY)) {
          return;
        }
        // If clicking anywhere else with left button, close context menu
        if (e.button === 0) {
          this.contextMenu = null;
        }
      }

      // Check Top Header Navigation Tabs and Settings Button (Only active when in-game)
      const headerClickViews = ['game', 'inventory', 'tree', 'ascendancy', 'map', 'settings', 'spellbook'];
      if (headerClickViews.includes(this.activeView) && this.mouseY >= 14 && this.mouseY <= 56) {
        // Settings Button (at far right of top bar: canvas.width - 38 - 28, only clickable outside settings/tree/ascendancy/spellbook)
        const hideCfgViews = ['settings', 'tree', 'ascendancy', 'spellbook'];
        if (!hideCfgViews.includes(this.activeView)) {
          const cfgSize = 38;
          const cfgX = this.canvas.width - cfgSize - 28;
          const cfgY = 16;
          if (this.mouseX >= cfgX && this.mouseX <= cfgX + cfgSize && this.mouseY >= cfgY && this.mouseY <= cfgY + cfgSize) {
            audio.play('ui_click', 0.6);
            this.keys.clear();
            this.targetMovePos = null;
            this.settingsReturnView = 'game';
            this.activeView = 'settings';
            return;
          }
        }

        const midX = Math.floor(this.canvas.width / 2);
        const tabW = 150;
        const tabGap = 16;
        if (this.activeView === 'settings') {
          // No top navigation tabs in settings
        } else if (this.activeView === 'inventory' || this.activeView === 'tree' || this.activeView === 'ascendancy' || this.activeView === 'spellbook') {
          if (this.mouseX >= midX - 75 && this.mouseX <= midX + 75) {
            audio.play('ui_click', 0.6);
            this.keys.clear();
            this.targetMovePos = null;
            if (this.activeNPCId) this.closeActiveNPCModal();
            this.activeView = 'game';
            return;
          }
        } else {
          const t1X = midX - tabW - tabGap / 2;
          const t2X = midX + tabGap / 2;
          if (this.mouseX >= t1X && this.mouseX <= t1X + tabW) {
            audio.play('ui_click', 0.6);
            this.keys.clear();
            this.targetMovePos = null;
            this.activeView = 'game';
            return;
          } else if (this.mouseX >= t2X && this.mouseX <= t2X + tabW) {
            audio.play('ui_click', 0.6);
            this.keys.clear();
            this.targetMovePos = null;
            this.activeView = this.activeView === 'map' ? 'game' : 'map';
            return;
          }
        }
      }

      // Check clicks when inside World Map view
      if (this.activeView === 'map') {
        // 1. Act switcher buttons (< and >) in top header
        if (this.worldMap.handleHeaderClick(this.mouseX, this.mouseY, this.canvas.width)) {
          audio.play('ui_click', 0.6);
          return;
        }

        // 2. Click on Waypoint to travel
        const wp = this.worldMap.getWaypointAt(this.mouseX, this.mouseY);
        if (wp) {
          if (wp.status === 'locked') {
            console.log(`Waypoint ${wp.name} is locked.`);
            return;
          }
          audio.play('ui_click', 0.6);
          this.travelToZone(wp.id);
          this.activeView = 'game'; // Return to combat/town view in the chosen zone
          return;
        }
      }

      // Check clicks when inside Settings screen view
      if (this.activeView === 'settings') {
        if (this.handleSettingsClick(this.mouseX, this.mouseY)) {
          return;
        }
      }

      if (this.activeView === 'title') {
        if (e.button === 0) {
          this.handleTitleScreenClick(this.mouseX, this.mouseY);
        }
        return;
      }

      if (this.activeView === 'character_select') {
        if (e.button === 0) {
          this.handleCharacterSelectClick(this.mouseX, this.mouseY);
        }
        return;
      }

      if (this.activeView === 'character_create') {
        if (e.button === 0) {
          this.handleCharacterCreateClick(this.mouseX, this.mouseY);
        }
        return;
      }

      if (this.activeView === 'lobby') {
        if (e.button === 0) {
          this.handleLobbyClick(this.mouseX, this.mouseY);
        }
        return;
      }

      if (this.activeView === 'tree') {
        if (e.button === 0) {
          // Check RESET POINTS button click
          const resetBtnW = 190;
          const resetBtnH = 40;
          const resetBtnX = this.canvas.width - resetBtnW - 20;
          const resetBtnY = 68 + 8;
          if (this.mouseX >= resetBtnX && this.mouseX <= resetBtnX + resetBtnW && this.mouseY >= resetBtnY && this.mouseY <= resetBtnY + resetBtnH) {
            audio.play('ui_click', 0.6);
            this.passiveTree.resetTree();
            this.recalculateStats();
            return;
          }

          const node = this.passiveTree.getNodeAt(this.mouseX, this.mouseY, this.canvas.width, this.canvas.height);
          if (node && this.passiveTree.allocate(node.id)) {
            audio.play('tree_node', 0.85);
            this.recalculateStats();
          }
        } else if (e.button === 2) {
          const node = this.passiveTree.getNodeAt(this.mouseX, this.mouseY, this.canvas.width, this.canvas.height);
          if (node && this.passiveTree.deallocate(node.id)) {
            this.recalculateStats();
          }
        }
        return;
      }

      if (this.activeView === 'ascendancy') {
        this.handleAscendancyMouseDown(e.button);
        return;
      }

      if (this.activeView === 'spellbook') {
        if (e.button === 0) {
          this.handleSpellbookMouseDown();
        }
        return;
      }

      if (this.activeView === 'inventory') {
        if (e.button === 0) {
          this.handleInventoryMouseDown();
        }
        return;
      }

      if (this.activeView === 'map' || this.activeView === 'settings') {
        return;
      }

      // Check click on bottom action bar elements (ONLY in combat/town gameplay view)
      // 1. Bottom Hotbars (Bottom-Left aligned)
      const hotbarY = this.canvas.height - 70;
      const hotbarSpacing = 16;
      const potBarX = 24;
      const potW = 102;
      const skiBarX = potBarX + potW + hotbarSpacing;

      // 1. Potions (2 slots: Q, E)
      const potSlots = [
        { x: potBarX + 10, y: hotbarY + 10, w: 34, h: 34 },
        { x: potBarX + 58, y: hotbarY + 10, w: 34, h: 34 }
      ];
      for (let i = 0; i < 2; i++) {
        const slot = potSlots[i];
        if (this.mouseX >= slot.x && this.mouseX <= slot.x + slot.w && this.mouseY >= slot.y && this.mouseY <= slot.y + slot.h) {
          if (i === 0) this.useHealthPotion();
          if (i === 1) this.useManaPotion();
          return;
        }
      }

      // 2. Class Skill Slots (4 slots: 1, 2, 3, 4)
      const skiSlots = [
        { x: skiBarX + 10, y: hotbarY + 10, w: 34, h: 34 },
        { x: skiBarX + 58, y: hotbarY + 10, w: 34, h: 34 },
        { x: skiBarX + 106, y: hotbarY + 10, w: 34, h: 34 },
        { x: skiBarX + 154, y: hotbarY + 10, w: 34, h: 34 }
      ];
      for (let i = 0; i < 4; i++) {
        const slot = skiSlots[i];
        if (this.mouseX >= slot.x && this.mouseX <= slot.x + slot.w && this.mouseY >= slot.y && this.mouseY <= slot.y + slot.h) {
          audio.play('ui_click', 0.6);
          this.castSkill(i);
          return;
        }
      }

      // 3. Utility Hotbar (Bottom-Right: TREE [P], ASC [K], SKILL [B], BAG [I])
      const utilSlotW = 42;
      const utilSlotH = 44;
      const utilY = this.canvas.height - utilSlotH - 12;
      const utilSpacing = 8;
      const utilCount = 4;
      const utilStartX = this.canvas.width - (utilCount * utilSlotW + (utilCount - 1) * utilSpacing) - 24;
      for (let i = 0; i < utilCount; i++) {
        const ux = utilStartX + i * (utilSlotW + utilSpacing);
        if (this.mouseX >= ux && this.mouseX <= ux + utilSlotW && this.mouseY >= utilY && this.mouseY <= utilY + utilSlotH) {
          audio.play('ui_click', 0.6);
          this.keys.clear();
          this.targetMovePos = null;
          if (this.activeNPCId) this.closeActiveNPCModal();
          if (i === 0) this.activeView = 'tree';
          if (i === 1) this.activeView = 'ascendancy';
          if (i === 2) this.activeView = 'spellbook';
          if (i === 3) this.activeView = 'inventory';
          return;
        }
      }

      if (this.activeView === 'game') {
        if (e.button === 0) {
          // Check click on active NPC speech balloon and action button (Fixed screen space at bottom-center)
          if (this.currentZone.isTown && this.activeNPCBubble) {
            const b = this.activeNPCBubble;
            const bw = 460;
            const bh = 196;
            const rw = 100;
            const rh = 100;
            const totalW = rw + bw - 12;
            const startX = Math.floor((this.canvas.width - totalW) / 2);
            const rx = startX;
            const bx = startX + rw - 12;
            const by = this.canvas.height - bh - 24;
            const ry = by + Math.floor((bh - rh) / 2);

            // Action button coordinates
            const actBtnW = 210;
            const actBtnH = 38;
            const actBtnX = bx + bw - actBtnW - 20;
            const actBtnY = by + bh - actBtnH - 18;

            const isClickOnActionBtn = this.mouseX >= actBtnX && this.mouseX <= actBtnX + actBtnW && this.mouseY >= actBtnY && this.mouseY <= actBtnY + actBtnH;
            const inBox = this.mouseX >= bx && this.mouseX <= bx + bw && this.mouseY >= by && this.mouseY <= by + bh;
            const inRetrat = this.mouseX >= rx && this.mouseX <= rx + rw && this.mouseY >= ry && this.mouseY <= ry + rh;

            if (isClickOnActionBtn) {
              audio.play('ui_click', 0.6);
              this.activeNPCId = b.npcId;
              this.activeNPCBubble = null;
              this.activeView = 'inventory';
              return;
            } else if (inBox || inRetrat) {
              // Click inside dialog balloon or portrait consumes click without opening modal or dismissing
              return;
            }
          }

          // Verify that click was strictly on the arena floor (not over HUD, top bar, class buttons or bottom bars)
          const isOverTopBar = this.mouseY <= 68;
          const isOverBottomBar = this.mouseY >= this.canvas.height - 90;
          const isOverVitalsMini = this.mouseX <= 360 && this.mouseY <= 190;

          if (isOverTopBar || isOverBottomBar || isOverVitalsMini) {
            return;
          }

          const worldClickX = this.screenToWorldX(this.mouseX);
          const worldClickY = this.screenToWorldY(this.mouseY);

          // Check if clicked close to a monster (target attack)
          let clickedMonster = false;
          for (let i = 0; i < this.monsterPool.count; i++) {
            const m = this.monsterPool.getActive(i);
            if (m.state === 'Death') continue;
            const d = Math.hypot(m.x - worldClickX, m.y - worldClickY);
            if (d <= 55 * (m.scale || 1.0)) {
              clickedMonster = true;
              break;
            }
          }



          // If clicked elsewhere on the ground, dismiss any active speech balloon
          if (this.activeNPCBubble) {
            this.activeNPCBubble = null;
          }

          if (clickedMonster) {
            this.triggerAttack();
          } else {
            // Set destination strictly on the arena floor
            this.isGroundClickStarted = true;
            this.targetMovePos = {
              x: Math.max(70, Math.min(1330, worldClickX)),
              y: Math.max(70, Math.min(1330, worldClickY))
            };
            this.moveIndicatorTimer = 0.4;
            this.triggerAttack();
          }
        }
      }
    });

    window.addEventListener('mouseup', () => {
      this.isMouseDown = false;
      this.isGroundClickStarted = false;
      if (this.draggedItem) {
        this.handleInventoryMouseUp();
      }
    });

    this.canvas.addEventListener('wheel', (e) => {
      if (this.activeView === 'tree') {
        e.preventDefault();
        const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
        const newZoom = Math.max(this.passiveTree.minZoom, Math.min(this.passiveTree.maxZoom, this.passiveTree.zoom * zoomFactor));

        // Zoom towards mouse pointer
        const worldX = (this.mouseX - this.canvas.width / 2 - this.passiveTree.panX) / this.passiveTree.zoom;
        const worldY = (this.mouseY - this.canvas.height / 2 - this.passiveTree.panY) / this.passiveTree.zoom;

        this.passiveTree.zoom = newZoom;
        this.passiveTree.panX = this.mouseX - this.canvas.width / 2 - worldX * newZoom;
        this.passiveTree.panY = this.mouseY - this.canvas.height / 2 - worldY * newZoom;
      } else if (this.activeView === 'game') {
        e.preventDefault();
        const zoomStep = e.deltaY < 0 ? 0.1 : -0.1;
        this.cameraZoom = Math.max(this.minCameraZoom, Math.min(this.maxCameraZoom, parseFloat((this.cameraZoom + zoomStep).toFixed(2))));
      }
    }, { passive: false });
  }

  private handleContextMenuClick(x: number, y: number): boolean {
    if (!this.contextMenu) return false;
    const isSpellbook = this.contextMenu.source === 'spellbook';
    const optW = isSpellbook ? 190 : 140;
    const optH = isSpellbook ? 26 : 24;
    const startOffsetY = isSpellbook ? 34 : 26;
    for (let i = 0; i < this.contextMenu.options.length; i++) {
      const oy = this.contextMenu.y + startOffsetY + i * optH;
      if (x >= this.contextMenu.x && x <= this.contextMenu.x + optW && y >= oy && y <= oy + optH) {
        audio.play('ui_click', 0.6);
        this.contextMenu.options[i].action();
        this.contextMenu = null;
        this.recalculateStats();
        return true;
      }
    }
    return false;
  }

  private openContextMenuAt(x: number, y: number) {
    // 1. Check Equipped Slots (Equipment panel: left-aligned with inventory slots at eqLeftX = 1448)
    const eqLeftX = 1448; // rightPanelX (1420) + 28
    const eqSlots: { slot: keyof GameEngine['equipment']; x: number; y: number }[] = [
      { slot: 'helm', x: eqLeftX + 60, y: 155 },
      { slot: 'amulet', x: eqLeftX + 120, y: 155 },
      { slot: 'weapon', x: eqLeftX, y: 213 },
      { slot: 'chest', x: eqLeftX + 60, y: 213 },
      { slot: 'shield', x: eqLeftX + 120, y: 213 },
      { slot: 'gloves', x: eqLeftX, y: 271 },
      { slot: 'belt', x: eqLeftX + 60, y: 271 },
      { slot: 'ring1', x: eqLeftX + 120, y: 271 },
      { slot: 'legs', x: eqLeftX + 60, y: 329 },
      { slot: 'ring2', x: eqLeftX + 120, y: 329 },
      { slot: 'boots', x: eqLeftX + 60, y: 387 }
    ];

    for (const eq of eqSlots) {
      if (x >= eq.x && x <= eq.x + 48 && y >= eq.y && y <= eq.y + 48) {
        const item = this.equipment[eq.slot];
        if (item) {
          this.contextMenu = {
            visible: true,
            x: Math.min(x, this.canvas.width - 150),
            y: Math.min(y, this.canvas.height - 130),
            item,
            source: 'equipment',
            slot: eq.slot,
            options: [
              {
                label: 'Unequip',
                action: () => {
                  const emptyIdx = this.inventory.slice(0, GameEngine.INVENTORY_SLOT_COUNT).findIndex(s => s === null);
                  if (emptyIdx !== -1) {
                    this.inventory[emptyIdx] = this.equipment[eq.slot];
                    this.equipment[eq.slot] = null;
                    this.recalculateStats();
                  }
                }
              },
              {
                label: item.isLocked ? 'Unlock' : 'Favorite',
                action: () => {
                  item.isLocked = !item.isLocked;
                  audio.play('ui_click', 0.6);
                  this.saveGame();
                }
              }
            ]
          };
          return;
        }
      }
    }

    // 2. Check Inventory Grid (7x4 = 28 slots at Satchel panel)
    if (this.satchelTab !== 'bag') return;

    const gridStartX = 1448;
    const gridStartY = 660;
    const slotSize = 48;
    const gap = 12;

    for (let i = 0; i < GameEngine.INVENTORY_SLOT_COUNT; i++) {
      const col = i % GameEngine.INVENTORY_COLS;
      const row = Math.floor(i / GameEngine.INVENTORY_COLS);
      const sx = gridStartX + col * (slotSize + gap);
      const sy = gridStartY + row * (slotSize + gap);

      if (x >= sx && x <= sx + slotSize && y >= sy && y <= sy + slotSize) {
        const item = this.inventory[i];
        if (item) {
          const isPotion = item.slot === 'potion';
          const options: { label: string; action: () => void }[] = [];

          if (isPotion) {
            options.push({
              label: 'Use',
              action: () => {
                if (item.baseId === 'potion_life') {
                  this.player.hp = Math.min(this.player.maxHp, this.player.hp + 120);
                } else if (item.baseId === 'potion_mana') {
                  this.player.mana = Math.min(this.player.maxMana, this.player.mana + 75);
                } else {
                  this.player.hp = Math.min(this.player.maxHp, this.player.hp + 50);
                }
                this.inventory[i] = null;
              }
            });
          } else {
            options.push({
              label: 'Equip',
              action: () => {
                if (item.slot === 'ring') {
                  const targetSlot = !this.equipment.ring1 ? 'ring1' : (!this.equipment.ring2 ? 'ring2' : 'ring1');
                  const current = this.equipment[targetSlot];
                  this.equipment[targetSlot] = item;
                  this.inventory[i] = current;
                  this.recalculateStats();
                } else {
                  const eqKey = item.slot as keyof GameEngine['equipment'];
                  if (eqKey in this.equipment) {
                    const current = this.equipment[eqKey];
                    this.equipment[eqKey] = item;
                    this.inventory[i] = current;
                    this.recalculateStats();
                  }
                }
              }
            });

            options.push({
              label: item.isLocked ? 'Unlock' : 'Favorite',
              action: () => {
                item.isLocked = !item.isLocked;
                audio.play('ui_click', 0.6);
                this.saveGame();
              }
            });
          }

          if (!item.isLocked) {
            options.push({
              label: 'Drop',
              action: () => {
                this.inventory[i] = null;
              }
            });
          }

          this.contextMenu = {
            visible: true,
            x: Math.min(x, this.canvas.width - 150),
            y: Math.min(y, this.canvas.height - 130),
            item,
            source: 'inventory',
            index: i,
            options
          };
          return;
        }
      }
    }
  }

  private handleInventoryMouseDown() {
    // Check [X] close button (top right of right-top Equipment panel: 1420 + 475 - 40 = 1855)
    if (this.mouseX >= 1855 && this.mouseX <= 1883 && this.mouseY >= 82 && this.mouseY <= 110) {
      audio.play('ui_click', 0.6);
      if (this.activeNPCId) {
        this.closeActiveNPCModal();
      }
      this.activeView = 'game';
      return;
    }

    // Check Active NPC Center Modal Interaction clicks
    if (this.activeNPCId) {
      const modalX = 470;
      const modalY = 70;
      const modalW = 930;
      const modalH = 880;

      // Close button for NPC Center modal [X] (top right: modalX + modalW - 36, modalY + 12)
      const closeNpcX = modalX + modalW - 36;
      const closeNpcY = modalY + 12;
      if (this.mouseX >= closeNpcX && this.mouseX <= closeNpcX + 24 && this.mouseY >= closeNpcY && this.mouseY <= closeNpcY + 24) {
        audio.play('ui_click', 0.6);
        this.clearForgeItems();
        this.activeNPCId = null;
        return;
      }

      // Shopkeeper Buy / Refresh interactions
      if (this.activeNPCId === 'blacksmith') {
        if (this.handleBlacksmithMouseDown(modalX, modalY, modalW, modalH)) return;
      } else if (this.activeNPCId === 'shopkeeper') {
        // Refresh Wares Button (Gold cost: 25)
        const refBtnX = modalX + modalW - 170;
        const refBtnY = modalY + 140;
        const refBtnW = 140;
        const refBtnH = 32;
        if (this.mouseX >= refBtnX && this.mouseX <= refBtnX + refBtnW && this.mouseY >= refBtnY && this.mouseY <= refBtnY + refBtnH) {
          if (this.player.gold >= 25) {
            this.player.gold -= 25;
            audio.play('coin', 0.8);
            this.refreshShopkeeperWares(this.currentZone.act || 1);
          } else {
            audio.play('ui_reject', 0.8);
          }
          return;
        }

        // Shop items Buy buttons
        const startCardX = modalX + 32;
        const startCardY = modalY + 195;
        const cardW = 415;
        const cardH = 92;
        const cardGapX = 20;
        const cardGapY = 16;

        for (let i = 0; i < this.shopkeeperItems.length; i++) {
          const entry = this.shopkeeperItems[i];
          const col = i % 2;
          const row = Math.floor(i / 2);
          const cx = startCardX + col * (cardW + cardGapX);
          const cy = startCardY + row * (cardH + cardGapY);

          // Buy button on card
          const buyBtnW = 90;
          const buyBtnH = 30;
          const buyBtnX = cx + cardW - buyBtnW - 12;
          const buyBtnY = cy + cardH - buyBtnH - 12;

          if (this.mouseX >= buyBtnX && this.mouseX <= buyBtnX + buyBtnW && this.mouseY >= buyBtnY && this.mouseY <= buyBtnY + buyBtnH) {
            const emptyIdx = this.inventory.slice(0, GameEngine.INVENTORY_SLOT_COUNT).findIndex(s => s === null);
            if (emptyIdx === -1) {
              audio.play('ui_reject', 0.8);
              return;
            }
            if (this.player.gold >= entry.cost) {
              this.player.gold -= entry.cost;
              this.inventory[emptyIdx] = { ...entry.item, uid: Math.random().toString(36).substring(2, 9) };
              audio.play('coin', 0.9);
              audio.play('item_rare', 0.6);
            } else {
              audio.play('ui_reject', 0.8);
            }
            return;
          }
        }
      }
    }

    // Check Equipped slots drag start (left-aligned with inventory slots at eqLeftX = 1448)
    const eqLeftX = 1448; // rightPanelX (1420) + 28
    const eqSlots: { slot: keyof GameEngine['equipment']; x: number; y: number }[] = [
      { slot: 'helm', x: eqLeftX + 60, y: 155 },
      { slot: 'amulet', x: eqLeftX + 120, y: 155 },
      { slot: 'weapon', x: eqLeftX, y: 213 },
      { slot: 'chest', x: eqLeftX + 60, y: 213 },
      { slot: 'shield', x: eqLeftX + 120, y: 213 },
      { slot: 'gloves', x: eqLeftX, y: 271 },
      { slot: 'belt', x: eqLeftX + 60, y: 271 },
      { slot: 'ring1', x: eqLeftX + 120, y: 271 },
      { slot: 'legs', x: eqLeftX + 60, y: 329 },
      { slot: 'ring2', x: eqLeftX + 120, y: 329 },
      { slot: 'boots', x: eqLeftX + 60, y: 387 }
    ];

    for (const eq of eqSlots) {
      if (this.mouseX >= eq.x && this.mouseX <= eq.x + 48 && this.mouseY >= eq.y && this.mouseY <= eq.y + 48) {
        const item = this.equipment[eq.slot];
        if (item) {
          this.draggedItem = { item, source: 'equipment', slot: eq.slot };
        }
        return;
      }
    }

    // Coordinates of Bottom Row Controls (rightPanelX = 1420, rightPanelW = 475, invPanelY = 480, invPanelH = 485)
    const rightPanelX = 1420;
    const rightPanelW = 475;
    const invPanelY = 480;
    const invPanelH = 485;

    // Sub-Tab BAG (Top-Left): 1420 + 28 = 1448
    const subTabY = invPanelY + 68;
    const subTabW = 100;
    const subTabH = 30;
    const bagTabX = rightPanelX + 28;
    if (this.mouseX >= bagTabX && this.mouseX <= bagTabX + subTabW && this.mouseY >= subTabY && this.mouseY <= subTabY + subTabH) {
      audio.play('ui_click', 0.6);
      this.satchelTab = 'bag';
      return;
    }

    // Bottom Controls Coordinates (rightPanelX = 1420, rightPanelW = 475, invPanelY = 480, invPanelH = 485)
    // Layout swapped: [TRASH] ... [SORT BAG] [MATERIALS] [GOLD]
    const bottomRowY = invPanelY + invPanelH - 53; // 912

    // Gold Display (Far Right)
    const goldPanelW = 120;
    const goldPanelX = rightPanelX + rightPanelW - goldPanelW - 28; // 1420 + 475 - 120 - 28 = 1747

    // Materials Button (Center Right)
    const matW = 108;
    const matH = 34;
    const matX = goldPanelX - matW - 12; // 1747 - 108 - 12 = 1627
    const matY = bottomRowY;

    // Sort Bag Button (Left of Materials Button)
    const sortW = 108;
    const sortH = 34;
    const sortX = matX - sortW - 12; // 1627 - 108 - 12 = 1507
    const sortY = bottomRowY;

    // Click on MATERIALS button
    if (this.mouseX >= matX && this.mouseX <= matX + matW && this.mouseY >= matY && this.mouseY <= matY + matH) {
      audio.play('ui_click', 0.6);
      this.satchelTab = 'materials';
      return;
    }

    // Trash / Confirm Button (Bottom-Left aligned)
    const trashX = rightPanelX + 28;
    const trashY = invPanelY + invPanelH - 58;
    const trashSize = 44;

    if (this.satchelTab === 'bag') {
      const gridStartX = 1448;
      const gridStartY = 660;
      const slotSize = 48;
      const gap = 12;

      // Trash / Confirm Button click
      if (this.mouseX >= trashX && this.mouseX <= trashX + trashSize && this.mouseY >= trashY && this.mouseY <= trashY + trashSize) {
        if (!this.isDiscardMode) {
          // Enter Discard Mode
          this.isDiscardMode = true;
          this.markedForDiscard.clear();
          audio.play('ui_click', 0.6);
        } else {
          // In Discard Mode: Clicking Confirm ("check") discards all marked items
          if (this.markedForDiscard.size > 0) {
            let discardedCount = 0;
            this.markedForDiscard.forEach((idx) => {
              const item = this.inventory[idx];
              if (item && !item.isLocked) {
                this.inventory[idx] = null;
                discardedCount++;
              }
            });
            this.markedForDiscard.clear();
            this.isDiscardMode = false;
            audio.play('blunt_hit', 0.7);
          } else {
            // Nothing marked: simply exit Discard Mode
            this.isDiscardMode = false;
            audio.play('ui_click', 0.5);
          }
        }
        return;
      }

      // Check Inventory Grid slots
      for (let i = 0; i < GameEngine.INVENTORY_SLOT_COUNT; i++) {
        const col = i % GameEngine.INVENTORY_COLS;
        const row = Math.floor(i / GameEngine.INVENTORY_COLS);
        const sx = gridStartX + col * (slotSize + gap);
        const sy = gridStartY + row * (slotSize + gap);

        if (this.mouseX >= sx && this.mouseX <= sx + slotSize && this.mouseY >= sy && this.mouseY <= sy + slotSize) {
          const item = this.inventory[i];
          if (this.isDiscardMode) {
            // In Discard Mode: click marks / unmarks the item (locked/favorite items cannot be marked)
            if (item) {
              if (item.isLocked) {
                audio.play('ui_reject', 0.8);
                return;
              }
              if (this.markedForDiscard.has(i)) {
                this.markedForDiscard.delete(i);
                audio.play('ui_click', 0.4);
              } else {
                this.markedForDiscard.add(i);
                audio.play('ui_click', 0.7);
              }
            }
            return;
          }

          // Normal Mode: Start drag & drop
          if (item) {
            this.draggedItem = { item, source: 'inventory', index: i };
          }
          return;
        }
      }

      // Sort Bag Button click (Bottom-Right: 1759, y: 912)
      if (this.mouseX >= sortX && this.mouseX <= sortX + sortW && this.mouseY >= sortY && this.mouseY <= sortY + sortH) {
        audio.play('ui_click', 0.6);
        // If in discard mode, exit discard mode before sorting
        this.isDiscardMode = false;
        this.markedForDiscard.clear();
        const existing = this.inventory.slice(0, GameEngine.INVENTORY_SLOT_COUNT).filter((item): item is EquipmentItem => item !== null);
        existing.sort((a, b) => {
          const order: Record<string, number> = { 'Unique': 0, 'Rare': 1, 'Magic': 2, 'Normal': 3 };
          return (order[a.rarity] ?? 99) - (order[b.rarity] ?? 99);
        });
        for (let i = 0; i < GameEngine.INVENTORY_SLOT_COUNT; i++) {
          this.inventory[i] = existing[i] || null;
        }
      }
    }
  }

  private handleInventoryMouseUp() {
    if (!this.draggedItem) return;
    const dragged = this.draggedItem;
    this.draggedItem = null;

    // Check Trash Slot drop (x: rightPanelX + 28 = 1448, y: invPanelY + invPanelH - 58 = 907, size: 44 - Satchel panel)
    const trashX = 1420 + 28;
    const trashY = 480 + 485 - 58;
    const trashSize = 44;
    if (this.satchelTab === 'bag' && this.mouseX >= trashX && this.mouseX <= trashX + trashSize && this.mouseY >= trashY && this.mouseY <= trashY + trashSize) {
      if (dragged.item.isLocked) {
        audio.play('ui_reject', 0.8);
        return;
      }
      if (dragged.source === 'inventory' && dragged.index !== undefined) {
        this.inventory[dragged.index] = null;
      } else if (dragged.source === 'equipment' && dragged.slot) {
        this.equipment[dragged.slot as keyof GameEngine['equipment']] = null;
        this.recalculateStats();
      }
      audio.play('ui_click', 0.5);
      return;
    }

    // Check Selling item to Shopkeeper (Drag item to center shop panel)
    if (this.activeNPCId === 'shopkeeper') {
      const modalX = 470;
      const modalY = 70;
      const modalW = 930;
      const modalH = 880;
      if (this.mouseX >= modalX && this.mouseX <= modalX + modalW && this.mouseY >= modalY && this.mouseY <= modalY + modalH) {
        if (dragged.item.isLocked) {
          audio.play('ui_reject', 0.8);
          return;
        }
        const itemVal = dragged.item.rarity === 'Unique' ? 150 : (dragged.item.rarity === 'Rare' ? 65 : (dragged.item.rarity === 'Magic' ? 25 : 10));
        this.player.gold += itemVal;
        if (dragged.source === 'inventory' && dragged.index !== undefined) {
          this.inventory[dragged.index] = null;
        } else if (dragged.source === 'equipment' && dragged.slot) {
          this.equipment[dragged.slot as keyof GameEngine['equipment']] = null;
          this.recalculateStats();
        }
        audio.play('coin', 1.0);
        return;
      }
    }

    // Check Dropping item to Blacksmith Forge
    if (this.activeNPCId === 'blacksmith') {
      const modalX = 470;
      const modalY = 70;
      const modalW = 930;
      const modalH = 880;
      if (this.mouseX >= modalX && this.mouseX <= modalX + modalW && this.mouseY >= modalY && this.mouseY <= modalY + modalH) {
        this.handleForgeDrop(dragged);
        return;
      }
    }

    // Check target Equipped Slots drop (left-aligned with inventory slots at eqLeftX = 1448)
    const eqLeftX = 1448; // rightPanelX (1420) + 28
    const eqSlots: { slot: keyof GameEngine['equipment']; x: number; y: number }[] = [
      { slot: 'helm', x: eqLeftX + 60, y: 155 },
      { slot: 'amulet', x: eqLeftX + 120, y: 155 },
      { slot: 'weapon', x: eqLeftX, y: 213 },
      { slot: 'chest', x: eqLeftX + 60, y: 213 },
      { slot: 'shield', x: eqLeftX + 120, y: 213 },
      { slot: 'gloves', x: eqLeftX, y: 271 },
      { slot: 'belt', x: eqLeftX + 60, y: 271 },
      { slot: 'ring1', x: eqLeftX + 120, y: 271 },
      { slot: 'legs', x: eqLeftX + 60, y: 329 },
      { slot: 'ring2', x: eqLeftX + 120, y: 329 },
      { slot: 'boots', x: eqLeftX + 60, y: 387 }
    ];

    for (const eq of eqSlots) {
      if (this.mouseX >= eq.x && this.mouseX <= eq.x + 48 && this.mouseY >= eq.y && this.mouseY <= eq.y + 48) {
        const isRingMatch = dragged.item.slot === 'ring' && (eq.slot === 'ring1' || eq.slot === 'ring2');
        if (dragged.item.slot === eq.slot || isRingMatch) {
          // Valid slot! Swap
          if (dragged.source === 'inventory' && dragged.index !== undefined) {
            const currentEquipped = this.equipment[eq.slot];
            this.equipment[eq.slot] = dragged.item;
            this.inventory[dragged.index] = currentEquipped;
            this.recalculateStats();
          }
        }
        return;
      }
    }

    // Check target Inventory Grid drop (Satchel panel at 1448, 660)
    if (this.satchelTab === 'bag') {
      const gridStartX = 1448;
      const gridStartY = 660;
      const slotSize = 48;
      const gap = 12;
      for (let i = 0; i < GameEngine.INVENTORY_SLOT_COUNT; i++) {
        const col = i % GameEngine.INVENTORY_COLS;
        const row = Math.floor(i / GameEngine.INVENTORY_COLS);
        const sx = gridStartX + col * (slotSize + gap);
        const sy = gridStartY + row * (slotSize + gap);

        if (this.mouseX >= sx && this.mouseX <= sx + slotSize && this.mouseY >= sy && this.mouseY <= sy + slotSize) {
          if (dragged.source === 'inventory' && dragged.index !== undefined) {
            const target = this.inventory[i];
            this.inventory[i] = dragged.item;
            this.inventory[dragged.index] = target;
          } else if (dragged.source === 'equipment' && dragged.slot) {
            const target = this.inventory[i];
            const eqKey = dragged.slot as keyof GameEngine['equipment'];
            if (!target || target.slot === dragged.slot) {
              this.inventory[i] = dragged.item;
              this.equipment[eqKey] = target;
              this.recalculateStats();
            }
          }
          return;
        }
      }
    }
  }

  private configureMonster(
    m: Monster,
    baseType: { id: string; name: string; prefix: string; hp: number; dmg: number; speed: number; armor: number },
    tier: MonsterTier,
    zoneLevel: number,
    act: number,
    sharedAffix?: MonsterAffix
  ) {
    const lvl = Math.max(1, zoneLevel);
    m.id = baseType.id;
    m.name = baseType.name;
    m.animPrefix = baseType.prefix;
    m.level = lvl;
    m.tier = tier;
    m.facingLeft = Math.random() > 0.5;
    m.hitFlash = 0;
    m.attackCooldown = Math.random() * 0.8;
    m.deathTimer = 0;
    m.hurtTimer = 0;
    m.state = 'Idle';
    m.staggerCurrent = 0;
    m.isStaggered = false;
    m.staggerTimer = 0;
    m.nextPhaseIndex = 0;
    m.blinkCooldown = 0;
    m.hasExploded = false;
    m.deathExplosionTimer = 0;

    // Scaling curves by area level from central MONSTER_BALANCE config:
    const sc = MONSTER_BALANCE.scaling;
    const hpCurve = Math.pow(1.0 + sc.hpRate * lvl, sc.hpExp);
    const dmgCurve = Math.pow(1.0 + sc.dmgRate * lvl, sc.dmgExp);
    const armorCurve = 1.0 + sc.armorRate * lvl;

    let tierHpMult = 1.0;
    let tierDmgMult = 1.0;
    let tierScale = 1.0;
    let ccTenacity = 0.0;
    let kbResist = 0.0;

    const availableAffixes: MonsterAffix[] = ['vampiric', 'volatile', 'barrier', 'frostbind', 'thorns', 'blink'];
    m.affixes = [];

    if (tier === 'champion') {
      const cfg = MONSTER_BALANCE.tiers.champion;
      tierHpMult = cfg.hpMult;
      tierDmgMult = cfg.dmgMult;
      tierScale = cfg.scale;
      ccTenacity = cfg.ccTenacity;
      kbResist = cfg.knockbackResist;
      m.isMiniBoss = false;
      m.isBoss = false;
      m.name = `Champion ${baseType.name}`;
      const affix = sharedAffix || availableAffixes[Math.floor(Math.random() * availableAffixes.length)];
      m.affixes = [affix];
    } else if (tier === 'elite') {
      const cfg = MONSTER_BALANCE.tiers.elite;
      tierHpMult = cfg.hpMult;
      tierDmgMult = cfg.dmgMult;
      tierScale = cfg.scale;
      ccTenacity = cfg.ccTenacity;
      kbResist = cfg.knockbackResist;
      m.isMiniBoss = false;
      m.isBoss = false;
      m.name = `Elder ${baseType.name}`;
      const shuffled = [...availableAffixes].sort(() => Math.random() - 0.5);
      m.affixes = shuffled.slice(0, 2);
    } else if (tier === 'miniboss') {
      const cfg = MONSTER_BALANCE.tiers.miniboss;
      tierHpMult = cfg.hpMult;
      tierDmgMult = cfg.dmgMult;
      tierScale = cfg.scale;
      ccTenacity = cfg.ccTenacity;
      kbResist = cfg.knockbackResist;
      m.isMiniBoss = true;
      m.isBoss = false;
      const shuffled = [...availableAffixes].sort(() => Math.random() - 0.5);
      m.affixes = shuffled.slice(0, 2);
    } else if (tier === 'boss') {
      const bossCfg = MONSTER_BALANCE.tiers.bossByAct[act] || MONSTER_BALANCE.tiers.bossByAct[1];
      tierHpMult = bossCfg.hpMult;
      tierDmgMult = bossCfg.dmgMult;
      tierScale = bossCfg.scale;
      ccTenacity = 1.0;
      kbResist = 1.0;
      m.isMiniBoss = true;
      m.isBoss = true;
      m.affixes = ['vampiric', 'barrier', 'volatile'];
    } else {
      // Common mobs
      const cfg = MONSTER_BALANCE.tiers.common;
      tierHpMult = cfg.hpMult;
      tierDmgMult = cfg.dmgMult;
      tierScale = cfg.scale;
      ccTenacity = cfg.ccTenacity;
      kbResist = cfg.knockbackResist;
      m.isMiniBoss = false;
      m.isBoss = false;
    }

    m.scale = tierScale;
    m.ccTenacity = ccTenacity;
    m.knockbackResist = kbResist;

    m.hp = Math.round(baseType.hp * hpCurve * tierHpMult);
    m.maxHp = m.hp;
    m.damage = Math.round(baseType.dmg * dmgCurve * tierDmgMult);
    m.armor = Math.round(baseType.armor * armorCurve);
    m.speed = baseType.speed;

    // Elemental Barrier shield
    if (m.affixes.includes('barrier')) {
      m.maxBarrierHp = Math.round(m.maxHp * 0.40);
      m.barrierHp = m.maxBarrierHp;
      m.barrierRechargeTimer = 0;
    } else {
      m.maxBarrierHp = 0;
      m.barrierHp = 0;
    }
  }

  private spawnMonsters() {
    const baseMonsterTypes = [
      { id: 'skeleton', name: 'Skeleton Warrior', prefix: 'skeleton', hp: 160, dmg: 14, speed: 100, armor: 12 },
      { id: 'slime', name: 'Toxic Slime', prefix: 'slime', hp: 120, dmg: 11, speed: 75, armor: 6 },
      { id: 'werewolf', name: 'Feral Werewolf', prefix: 'werewolf', hp: 240, dmg: 22, speed: 135, armor: 16 },
      { id: 'armored_orc', name: 'Armored Orc', prefix: 'armored_orc', hp: 320, dmg: 19, speed: 85, armor: 36 },
      { id: 'demon', name: 'Blood Demon', prefix: 'demon', hp: 200, dmg: 25, speed: 110, armor: 14 },
      { id: 'orc', name: 'Orc Berserker', prefix: 'orc', hp: 220, dmg: 18, speed: 90, armor: 20 },
    ];

    const act = this.currentZone.act || 1;
    const zoneLevel = Math.max(1, this.currentZone.levelReq || 1);

    const mapEngine = ProceduralMapEngine.getInstance();

    // If this is a dedicated Boss Zone, spawn the act boss immediately
    if (this.currentZone.type === 'boss') {
      this.spawnMiniBoss(true);
      // Spawn minions around the arena: Act 1: 8, Act 2: 12, Act 3: 16
      const minionCount = act === 1 ? 8 : (act === 2 ? 12 : 16);
      for (let i = 0; i < minionCount; i++) {
        const m = this.monsterPool.get();
        const base = baseMonsterTypes[i % baseMonsterTypes.length];
        const isChamp = i % 4 === 0;
        this.configureMonster(m, base, isChamp ? 'champion' : 'common', zoneLevel, act);
        const safeTile = mapEngine.findSafeSpawnTile(120 + Math.random() * 780, 120 + Math.random() * 780, 8);
        m.x = safeTile.x;
        m.y = safeTile.y;
      }
      return;
    }

    // Normal field / dungeon zone density by Act:
    // Act 1 (Nv 1-10): 16 mobs (12 common, 1 champ pack of 3, 1 elite)
    // Act 2 (Nv 12-28): 26 mobs (18 common, 2 champ packs of 3, 2 elites)
    // Act 3 (Nv 30-45+): 38 mobs (26 common, 3 champ packs of 3, 3 elites)
    const eliteCount = act === 1 ? 1 : (act === 2 ? 2 : 3);
    const championPacks = act === 1 ? 1 : (act === 2 ? 2 : 3);
    const commonCount = act === 1 ? 12 : (act === 2 ? 18 : 26);

    const availableAffixes: MonsterAffix[] = ['vampiric', 'volatile', 'barrier', 'frostbind', 'thorns', 'blink'];

    // 1. Spawn Common mobs
    for (let i = 0; i < commonCount; i++) {
      const m = this.monsterPool.get();
      const base = baseMonsterTypes[i % baseMonsterTypes.length];
      this.configureMonster(m, base, 'common', zoneLevel, act);
      const safeTile = mapEngine.findSafeSpawnTile(100 + Math.random() * 824, 100 + Math.random() * 824, 8);
      m.x = safeTile.x;
      m.y = safeTile.y;
    }

    // 2. Spawn Champion Packs (packs of 3 sharing 1 affix)
    for (let p = 0; p < championPacks; p++) {
      const sharedAffix = availableAffixes[Math.floor(Math.random() * availableAffixes.length)];
      const base = baseMonsterTypes[(p * 2 + 1) % baseMonsterTypes.length];
      const packCenterX = 200 + Math.random() * 624;
      const packCenterY = 200 + Math.random() * 624;
      for (let k = 0; k < 3; k++) {
        const m = this.monsterPool.get();
        this.configureMonster(m, base, 'champion', zoneLevel, act, sharedAffix);
        const safeTile = mapEngine.findSafeSpawnTile(packCenterX + (Math.random() * 80 - 40), packCenterY + (Math.random() * 80 - 40), 8);
        m.x = safeTile.x;
        m.y = safeTile.y;
      }
    }

    // 3. Spawn Elites (commanders with aura and 2 affixes)
    for (let e = 0; e < eliteCount; e++) {
      const m = this.monsterPool.get();
      const base = baseMonsterTypes[(e * 3 + 2) % baseMonsterTypes.length];
      this.configureMonster(m, base, 'elite', zoneLevel, act);
      const safeTile = mapEngine.findSafeSpawnTile(150 + Math.random() * 724, 150 + Math.random() * 724, 10);
      m.x = safeTile.x;
      m.y = safeTile.y;
    }
  }

  private spawnMiniBoss(isMajorBoss: boolean = false) {
    this.miniBossSpawned = true;
    const m = this.monsterPool.get();
    const act = this.currentZone.act || 1;
    const zoneLevel = Math.max(1, this.currentZone.levelReq || 1);
    const mapEngine = ProceduralMapEngine.getInstance();

    if (isMajorBoss) {
      m.id = 'act_boss';
      let bossName = 'Malakor, Blood Overlord';
      if (act === 2) {
        bossName = 'Gorgoroth, Leviathan of Blood';
      } else if (act === 3) {
        bossName = 'Ignis Bloodreaper, Apex of Doom';
      }

      const bossBase = {
        id: 'blood_monster',
        name: bossName,
        prefix: 'blood_monster',
        hp: act === 1 ? 1800 : (act === 2 ? 3600 : 6500),
        dmg: act === 1 ? 32 : (act === 2 ? 55 : 95),
        speed: act === 1 ? 100 : (act === 2 ? 110 : 125),
        armor: act === 1 ? 35 : (act === 2 ? 70 : 120)
      };

      this.configureMonster(m, bossBase, 'boss', zoneLevel, act);
      m.scale = 2.2;
      m.isBoss = true;
      m.isMiniBoss = true;
    } else {
      const bossArchetypes = [
        { name: 'Gorefang the Behemoth', prefix: 'werewolf', hp: 450, dmg: 28, speed: 120, armor: 25 },
        { name: 'Ironcrusher Warlord', prefix: 'armored_orc', hp: 550, dmg: 24, speed: 85, armor: 50 },
        { name: 'Malakor Voidstalker', prefix: 'demon', hp: 480, dmg: 32, speed: 110, armor: 22 }
      ];
      const selected = bossArchetypes[Math.floor(Math.random() * bossArchetypes.length)];
      m.id = 'mini_boss';
      const miniBase = {
        id: selected.prefix,
        name: selected.name,
        prefix: selected.prefix,
        hp: selected.hp,
        dmg: selected.dmg,
        speed: selected.speed,
        armor: selected.armor
      };
      this.configureMonster(m, miniBase, 'miniboss', zoneLevel, act);
    }

    // Spawn near the player in safe walkable coordinates
    const targetBossX = this.player.x + (Math.random() > 0.5 ? 200 : -200);
    const targetBossY = this.player.y + (Math.random() > 0.5 ? 200 : -200);
    const bossSafePos = mapEngine.findSafeSpawnTile(targetBossX, targetBossY, 14);
    m.x = bossSafePos.x;
    m.y = bossSafePos.y;
  }

  // -------------------------------------------------------------
  // APPLY REMOTE MONSTER SYNC (Clients receive authoritative monster state from Host)
  // -------------------------------------------------------------
  public applyRemoteMonstersSync(remoteMonsters: PeerMonsterState[]): void {
    if (!remoteMonsters) return;

    // Expand or shrink monster pool to match host monster count
    while (this.monsterPool.count < remoteMonsters.length) {
      this.monsterPool.get();
    }
    while (this.monsterPool.count > remoteMonsters.length) {
      this.monsterPool.release(this.monsterPool.count - 1);
    }

    for (let i = 0; i < remoteMonsters.length; i++) {
      const rm = remoteMonsters[i];
      const lm = this.monsterPool.getActive(i);
      if (!lm) continue;

      lm.id = rm.id;
      lm.name = rm.name;
      lm.animPrefix = rm.prefix;
      lm.tier = (rm.tier as any) || 'common';
      lm.x = rm.x;
      lm.y = rm.y;
      lm.hp = rm.hp;
      lm.maxHp = rm.maxHp;
      if (typeof rm.barrierHp === 'number') lm.barrierHp = rm.barrierHp;
      if (typeof rm.maxBarrierHp === 'number') lm.maxBarrierHp = rm.maxBarrierHp;
      if (typeof rm.scale === 'number') lm.scale = rm.scale;
      lm.state = rm.state;
      lm.facingLeft = rm.facingLeft;
      if (rm.affixes) lm.affixes = rm.affixes as any;
      if (typeof rm.isMiniBoss === 'boolean') lm.isMiniBoss = rm.isMiniBoss;
      if (typeof rm.isBoss === 'boolean') lm.isBoss = rm.isBoss;
    }
  }

    private triggerAttack() {
    if (this.player.attackCooldown > 0) return;

    const currentClassId = (this.characterClasses[this.selectedClassIndex]?.id || 'warrior').toLowerCase();
    
    // Cycle attack animations (Warrior: 1-3, Mage: 1-2, Hunter: 1-2, Rogue: 1-2)
    const maxAttacks = currentClassId === 'warrior' ? 3 : 2;
    this.player.attackCombo = (this.player.attackCombo % maxAttacks) + 1;
    this.player.state = `Attack0${this.player.attackCombo}` as 'Attack01' | 'Attack02' | 'Attack03';

    // Calculate attack cooldown based on player attackSpeed stat and chill penalty
    const chillPenalty = this.playerChillTimer > 0 ? 0.65 : 1.0;
    const effectiveAps = (this.player.attackSpeed || 1.25) * chillPenalty;
    const attackInterval = Math.max(0.25, 0.5 / effectiveAps);
    this.player.attackCooldown = attackInterval;
    this.player.animTimer = 0;

    // Play attack sound based on class and Avatar of Flame
    const passiveTotals = this.passiveTree.getTotalPassiveStats();
    if (passiveTotals['avatarOfFlame'] || currentClassId === 'mage') {
      audio.play('fireball', 0.85, 0.1);
    } else if (currentClassId === 'hunter') {
      audio.play('arrow_shot', 0.85, 0.1);
    } else {
      audio.play('slash', 0.85, 0.1);
    }

    const zoneLvl = Math.max(1, this.currentZone.levelReq || 1);

    for (let i = 0; i < this.monsterPool.count; i++) {
      const m = this.monsterPool.getActive(i);
      if (m.state === 'Death' || m.hp <= 0) continue;
      const dist = Math.hypot(m.x - this.player.x, m.y - this.player.y);

      if (dist < 90) {
        // Player damage calculation with float precision
        const pMin = Math.max(10, this.player.minDamage || 25);
        const pMax = Math.max(pMin, this.player.maxDamage || 45);
        const rolledDmg = pMin + Math.random() * (pMax - pMin);
        const affinity = this.bloodlines[this.selectedBloodlineIndex]?.damageAffinities['physical'] || 1.1;
        const isCrit = Math.random() < ((this.player.critChance || 5.0) / 100.0);
        const critMultiplier = isCrit ? ((this.player.critMultiplier || 150.0) / 100.0) : 1.0;
        let rawPlayerDmg = rolledDmg * affinity * critMultiplier;

        // Soul Reaper Keystone: +1% damage per soul stack on Physical attacks
        const passiveTotals = this.passiveTree.getTotalPassiveStats();
        if (passiveTotals['soulReaper'] && this.soulReaperStacks > 0) {
          const perSoul = passiveTotals['damagePerSoul'] || 0.01;
          rawPlayerDmg *= (1.0 + (this.soulReaperStacks * perSoul));
        }

        // Monster armor mitigation formula: Armor / (Armor + 150 + 10 * zoneLvl)
        const monsterMitigation = Math.min(0.70, m.armor / (m.armor + 150.0 + 10.0 * zoneLvl));
        let finalDmg = Math.max(1, Math.round(rawPlayerDmg * (1.0 - monsterMitigation)));

        // Elemental Barrier absorption (Absorbs damage until broken)
        if (m.barrierHp > 0) {
          const absorbed = Math.min(m.barrierHp, finalDmg);
          m.barrierHp -= absorbed;
          finalDmg -= absorbed;
          m.barrierRechargeTimer = 5.0; // Reset recharge timer on hit

          if (absorbed > 0 && finalDmg <= 0) {
            const dnBarrier = this.damageNumberPool.get();
            dnBarrier.x = m.x;
            dnBarrier.y = m.y - 35;
            dnBarrier.amount = absorbed;
            dnBarrier.color = '#38bdf8'; // Cyan barrier shield
          }
        }

        // Apply health damage if not fully absorbed
        if (finalDmg > 0) {
          m.hp -= finalDmg;
          m.hitFlash = 0.15;

          const dn = this.damageNumberPool.get();
          dn.x = m.x;
          dn.y = m.y - 25;
          dn.amount = finalDmg;
          dn.color = isCrit ? '#ffd60a' : '#ffffff';
        }

        // Play impact audio
        if (isCrit) {
          audio.play('crit_hit', 1.0, 0.05);
        } else {
          audio.play('hit', 0.75, 0.1);
        }

        // Thorns affix: Reflects 12% physical damage back to player (mitigated by player armor)
        if (m.affixes.includes('thorns') && rawPlayerDmg > 0 && !this.isGodMode) {
          const rawReflect = Math.max(1, Math.round(rawPlayerDmg * 0.12));
          const pMit = (this.player.physMitigation || 0) / 100.0;
          const takenReflect = Math.max(1, Math.round(rawReflect * (1.0 - pMit)));
          this.player.hp = Math.max(0, this.player.hp - takenReflect);
          const dnReflect = this.damageNumberPool.get();
          dnReflect.x = this.player.x;
          dnReflect.y = this.player.y - 35;
          dnReflect.amount = takenReflect;
          dnReflect.color = '#fb923c'; // Orange thorns
        }

        // Tactical Blink affix: Teleports away on low HP / heavy damage to a safe walkable tile
        if (m.affixes.includes('blink') && m.blinkCooldown <= 0 && m.hp < m.maxHp * 0.50 && m.hp > 0) {
          m.blinkCooldown = 7.5;
          const angle = Math.atan2(m.y - this.player.y, m.x - this.player.x) + (Math.random() - 0.5);
          const distBlink = 190 + Math.random() * 80;
          const targetBlinkX = Math.max(120, Math.min(1280, m.x + Math.cos(angle) * distBlink));
          const targetBlinkY = Math.max(120, Math.min(1280, m.y + Math.sin(angle) * distBlink));
          const safeBlinkPos = ProceduralMapEngine.getInstance().findSafeSpawnTile(targetBlinkX, targetBlinkY, 10);
          m.x = safeBlinkPos.x;
          m.y = safeBlinkPos.y;
          m.stuckTimer = 0.0;
        }

        // Boss Stagger / Posture Accumulation
        if (m.isBoss) {
          m.staggerCurrent += 7.5;
          if (m.staggerCurrent >= m.staggerMax) {
            m.isStaggered = true;
            m.staggerTimer = 3.5;
            m.staggerCurrent = 0;
            audio.play('area_clear', 0.85);
          }
        }

        if (m.isDummy) {
          m.hp = m.maxHp;
        } else if (m.hp <= 0) {
          m.hp = 0;
          m.state = 'Death';
          m.animTimer = 0;

          // Volatile death explosion affix
          if (m.affixes.includes('volatile')) {
            m.deathExplosionTimer = 1.2;
            m.deathTimer = 1.35;
            m.hasExploded = false;
            m.deathExplosionDamage = Math.round(m.damage * 1.8);
          } else {
            m.deathTimer = 0.55;
          }

          audio.play('monster_death', 0.8, 0.05);
          audio.play('coin', 0.7, 0.08);

          // Scaled XP and Gold based on zoneLevel and tier
          const baseExp = 25.0 * Math.pow(1.0 + 0.12 * (zoneLvl - 1.0), 1.25);
          const baseGold = 18.0 * (1.0 + 0.10 * (zoneLvl - 1.0));

          let tierExpMult = 1.0;
          let tierGoldMult = 1.0;
          if (m.tier === 'boss') {
            tierExpMult = 25.0;
            tierGoldMult = 30.0;
          } else if (m.tier === 'miniboss') {
            tierExpMult = 10.0;
            tierGoldMult = 12.0;
          } else if (m.tier === 'elite') {
            tierExpMult = 4.5;
            tierGoldMult = 5.0;
          } else if (m.tier === 'champion') {
            tierExpMult = 2.0;
            tierGoldMult = 2.2;
          }

          this.player.gold += Math.round(baseGold * tierGoldMult);
          this.addExperience(Math.round(baseExp * tierExpMult));

          // Drop gear in inventory (strictly slots 0..INVENTORY_SLOT_COUNT-1)
          const emptySlot = this.inventory.slice(0, GameEngine.INVENTORY_SLOT_COUNT).findIndex(slot => slot === null);
          if (emptySlot !== -1) {
            let shouldDrop = false;
            let dropRarity: 'Normal' | 'Magic' | 'Rare' | 'Unique' | undefined = undefined;

            if (m.tier === 'boss') {
              shouldDrop = true;
              dropRarity = 'Unique';
            } else if (m.tier === 'miniboss') {
              shouldDrop = true;
              dropRarity = Math.random() < 0.35 ? 'Unique' : 'Rare';
            } else if (m.tier === 'elite') {
              shouldDrop = true;
              dropRarity = 'Rare';
            } else if (m.tier === 'champion') {
              shouldDrop = Math.random() < 0.65;
              dropRarity = Math.random() < 0.40 ? 'Rare' : 'Magic';
            } else {
              shouldDrop = Math.random() < 0.28;
              dropRarity = Math.random() < 0.20 ? 'Magic' : 'Normal';
            }

            if (shouldDrop) {
              this.inventory[emptySlot] = ItemGenerator.generateDrop(zoneLvl, dropRarity);
              if (dropRarity === 'Unique') {
                audio.play('item_unique', 1.0);
              } else if (dropRarity === 'Rare') {
                audio.play('item_rare', 0.9);
              }
            }
          }

          if (m.isMiniBoss) {
            // Defeating the Mini-Boss or Boss clears the zone!
            audio.play('area_clear', 1.0);
            this.isZoneCleared = true;
            this.worldMap.markZoneCleared(this.currentZone.id);
            this.handleZoneCleared(this.currentZone.id);
            this.victoryBannerTimer = 5.0; // Show VICTORY banner for 5 seconds
          } else {
            // Normal monster kill count increment (hidden from UI)
            this.zoneKillCount++;
            if (!this.miniBossSpawned && this.zoneKillCount >= this.zoneKillsRequired) {
              this.spawnMiniBoss(false);
            }
          }
        } else {
          // Play Hurt animation briefly if not attacking or already dying
          if (!m.state.startsWith('Attack') && !m.isBoss) {
            m.state = 'Hurt';
            const stunMult = 1.0 + (this.passiveTree.getTotalPassiveStats()['stunDuration'] || 0.0);
            m.hurtTimer = 0.22 * (1.0 - m.ccTenacity) * stunMult;
            m.animTimer = 0;
          }
        }

        // Thor's Wrath Keystone: Melee hits unleash a massive seismic shockwave
        if (passiveTotals['thorsWrath'] && (currentClassId === 'warrior' || currentClassId === 'rogue')) {
          const shockwaveFx = this.skillEffectPool.get();
          shockwaveFx.skillId = 'thors_wrath_shockwave';
          shockwaveFx.x = m.x;
          shockwaveFx.y = m.y;
          shockwaveFx.duration = 0.50; // 6 frames at 12 fps = 0.5s
          shockwaveFx.maxDuration = 0.50;
          shockwaveFx.radius = 110.0 * (1.0 + (passiveTotals['moreAoe'] || 0.0));
          shockwaveFx.isOneShotAnim = true;
          shockwaveFx.renderAbovePlayer = false; // Renders directly on arena ground

          audio.play('earthquake', 0.85, 0.05);

          // Deal AoE damage to other surrounding monsters
          const shockwaveDmg = Math.max(1, Math.round(rawPlayerDmg * 0.55));
          for (let sIdx = 0; sIdx < this.monsterPool.count; sIdx++) {
            if (sIdx === i) continue; // Original target was already hit
            const nearbyMob = this.monsterPool.getActive(sIdx);
            if (nearbyMob.state === 'Death' || nearbyMob.hp <= 0) continue;
            const shockDist = Math.hypot(nearbyMob.x - m.x, nearbyMob.y - m.y);
            if (shockDist <= shockwaveFx.radius) {
              this.applyMonsterDamage(nearbyMob, shockwaveDmg, isCrit, null as any);
            }
          }
        }
      }
    }
  }
  public castSkill(slotIndex: number): boolean {
    if (slotIndex < 0 || slotIndex >= 4) return false;
    if (this.player.deathTimer > 0) return false;
    if (this.skillCooldowns[slotIndex] > 0.0) return false;

    const skillId = this.playerEquippedSkills[slotIndex];
    if (!skillId) return false;
    const skill = ALL_SKILLS_MAP[skillId];
    if (!skill) return false;

    // Check resource cost: Blood Magic spends Life; Eldritch Battery spends ES before Mana; otherwise standard Mana
    if (this.player.hasBloodMagic) {
      // Cannot spend more life than current HP (keep at least 1 HP or prevent cast if not enough life)
      if (this.player.hp <= skill.manaCost) {
        return false;
      }
      this.player.hp = Math.max(1, this.player.hp - skill.manaCost);
    } else {
      const availablePool = this.player.hasEldritchBattery 
        ? (this.player.mana + this.player.energyShield) 
        : this.player.mana;

      if (availablePool < skill.manaCost) {
        return false;
      }

      // Deduct cost with float precision
      if (this.player.hasEldritchBattery && this.player.energyShield > 0) {
        const esSpent = Math.min(this.player.energyShield, skill.manaCost);
        this.player.energyShield -= esSpent;
        const remainingCost = skill.manaCost - esSpent;
        if (remainingCost > 0) {
          this.player.mana = Math.max(0.0, this.player.mana - remainingCost);
        }
      } else {
        this.player.mana = Math.max(0.0, this.player.mana - skill.manaCost);
      }
    }
    // Set cooldown
    this.skillCooldowns[slotIndex] = skill.cooldown;

    // Cycle attack animations (Warrior: 1-3, Mage: 1-2, Hunter: 1-2, Rogue: 1-2)
    const currentClassId = (this.characterClasses[this.selectedClassIndex]?.id || 'warrior').toLowerCase();
    const maxAttacks = currentClassId === 'warrior' ? 3 : 2;
    this.player.attackCombo = (this.player.attackCombo % maxAttacks) + 1;
    this.player.state = `Attack0${this.player.attackCombo}` as 'Attack01' | 'Attack02' | 'Attack03';
    this.player.animTimer = 0.0;
    this.player.attackCooldown = skill.targetShape === 'continuous_self' 
      ? (skill.duration || 2.0) 
      : Math.max(0.15, skill.castPoint || 0.2);

    // Audio SFX Dispatch
    if (skill.damageType === 'FIRE') {
      audio.play('fireball', 0.9, 0.05);
    } else if (skill.damageType === 'COLD' || skill.damageType === 'LIGHTNING') {
      audio.play('magic_cast', 0.85, 0.05);
    } else if (currentClassId === 'hunter') {
      audio.play('arrow_shot', 0.85, 0.05);
    } else {
      audio.play('slash', 0.85, 0.05);
    }

    // Damage Calculation with Float Precision
    const pMin = Math.max(10.0, this.player.minDamage || 25.0);
    const pMax = Math.max(pMin, this.player.maxDamage || 45.0);
    const rolledDmg = pMin + Math.random() * (pMax - pMin);
    const affinityKey = skill.damageType.toLowerCase();
    const affinity = this.bloodlines[this.selectedBloodlineIndex]?.damageAffinities[affinityKey] || 1.1;
    const isCrit = Math.random() < ((this.player.critChance || 5.0) / 100.0);
    const critMultiplier = isCrit ? ((this.player.critMultiplier || 150.0) / 100.0) : 1.0;
    const skillMultiplier = (skill.multiplier || 100.0) / 100.0;
    const skillRank = Math.max(1, this.playerSkillLevels[skill.id] || 1);
    const rankBonus = 1.0 + (skillRank - 1) * 0.05; // +5.0% damage multiplier per rank
    let rawPlayerDmg = rolledDmg * affinity * critMultiplier * skillMultiplier * rankBonus;

    // Soul Reaper Keystone: +1% damage per soul stack, strictly applies to Physical skills
    const passiveTotals = this.passiveTree.getTotalPassiveStats();
    if (passiveTotals['soulReaper'] && skill.damageType === 'PHYSICAL' && this.soulReaperStacks > 0) {
      const perSoul = passiveTotals['damagePerSoul'] || 0.01;
      rawPlayerDmg *= (1.0 + (this.soulReaperStacks * perSoul));
    }

    // Avatar of Flame: Deal no Cosmic (Chaos) damage
    if (passiveTotals['avatarOfFlame']) {
      if (skill.damageType === 'CHAOS') {
        rawPlayerDmg = 0; // Deal no Cosmic damage
      } else if (skill.damageType === 'PHYSICAL' || skill.damageType === 'COLD') {
        // Converted to Fire: receives the fire scaling multiplier (+35% more fire damage)
        rawPlayerDmg *= 1.35;
      }
    }

    // World Target Coordinates
    const targetX = this.screenToWorldX(this.mouseX);
    const targetY = this.screenToWorldY(this.mouseY);
    const angleToTarget = Math.atan2(targetY - this.player.y, targetX - this.player.x);

    // Global Area of Effect (AoE) Radius Multiplier from Passives and Gear
    const areaRadiusMult = 1.0 + (passiveTotals['areaRadius'] || 0.0) + (passiveTotals['incAoe'] || 0.0) + (passiveTotals['moreAoe'] || 0.0);

    // Mechanics Dispatch by TargetingShape
    switch (skill.targetShape) {
      case 'line_linear': {
        // Linear Ballistic Projectiles (Firebolt, Quick Shot, Snipe, Tumble)
        if (skill.id === 'tumble') {
          // Dash forward 160px
          const dashDist = 160.0;
          this.player.x = Math.max(70, Math.min(1330, this.player.x + Math.cos(angleToTarget) * dashDist));
          this.player.y = Math.max(70, Math.min(1330, this.player.y + Math.sin(angleToTarget) * dashDist));
          const fx = this.skillEffectPool.get();
          fx.skillId = skill.id;
          fx.skillDef = skill;
          fx.x = this.player.x;
          fx.y = this.player.y;
          fx.rotation = angleToTarget;
          fx.duration = 0.5;
          fx.maxDuration = 0.5;
          fx.radius = 40;
          fx.renderAbovePlayer = false;
        } else {
          const spd = skill.projectileSpeed || 520.0;
          const p = this.projectilePool.get();
          p.skillId = skill.id;
          p.skillDef = skill;
          p.x = this.player.x;
          p.y = this.player.y;
          p.vx = Math.cos(angleToTarget) * spd;
          p.vy = Math.sin(angleToTarget) * spd;
          p.rotation = angleToTarget;
          const extraPierce = Math.round(passiveTotals['pierceCount'] || 0);
          p.pierceRemaining = (skill.pierceCount ?? (skill.id === 'snipe' ? 99 : 0)) + extraPierce;
          const incProj = 1.0 + (passiveTotals['incProj'] || 0.0);
          p.damage = rawPlayerDmg * incProj;
          p.isCrit = isCrit;
        }
        break;
      }

      case 'cone_directional': {
        if (skill.id === 'split_arrow') {
          // Hunter Split Arrow: 3 ballistic arrows traveling forward in fan formation (-15, 0, +15 deg)
          const spd = skill.projectileSpeed || 500.0;
          const fanAngles = [-0.2618, 0, 0.2618]; // -15, 0, +15 deg
          for (const fa of fanAngles) {
            const finalAngle = angleToTarget + fa;
            const p = this.projectilePool.get();
            p.skillId = 'split_arrow';
            p.skillDef = skill;
            p.x = this.player.x;
            p.y = this.player.y;
            p.vx = Math.cos(finalAngle) * spd;
            p.vy = Math.sin(finalAngle) * spd;
            p.rotation = finalAngle;
            p.maxRange = skill.range || 320.0;
            p.pierceRemaining = 1;
            p.damage = rawPlayerDmg;
            p.isCrit = isCrit;
          }
        } else {
          // Directional Sweeping Cone Hitbox (Cleave, Ground Slam, Blade Flurry)
          // Positioned strictly in front of the player
          const coneRange = (skill.range || 120.0) * areaRadiusMult;
          const coneHalfAngle = (skill.coneAngle || Math.PI * 0.5) / 2.0;
          const forwardOffset = 42.0;

          // Spawn VFX in front of player
          const fx = this.skillEffectPool.get();
          fx.skillId = skill.id;
          fx.skillDef = skill;
          fx.x = this.player.x + (this.player.facingLeft ? -forwardOffset : forwardOffset);
          fx.y = this.player.y;
          fx.facingLeft = this.player.facingLeft;
          fx.duration = 0.45;
          fx.maxDuration = 0.45;
          fx.radius = coneRange;
          fx.renderAbovePlayer = false;

          for (let i = 0; i < this.monsterPool.count; i++) {
            const m = this.monsterPool.getActive(i);
            if (m.state === 'Death' || m.hp <= 0) continue;
            const dist = Math.hypot(m.x - this.player.x, m.y - this.player.y);
            if (dist <= coneRange + forwardOffset) {
              const targetAngle = Math.atan2(m.y - this.player.y, m.x - this.player.x);
              let angleDiff = Math.abs(angleToTarget - targetAngle);
              while (angleDiff > Math.PI) angleDiff = Math.abs(angleDiff - 2 * Math.PI);
              if (angleDiff <= coneHalfAngle) {
                this.applyMonsterDamage(m, rawPlayerDmg, isCrit, skill);
              }
            }
          }
        }
        break;
      }

      case 'circle_ground': {
        // Ground targeted impact (Leap Slam, Flame Pillar, Meteor, Blink, Blizzard, Chain Lightning)
        if (skill.id === 'blink') {
          // Instant Teleport
          const maxBlinkDist = skill.range || 240.0;
          const distToCursor = Math.hypot(targetX - this.player.x, targetY - this.player.y);
          const travel = Math.min(distToCursor, maxBlinkDist);
          this.player.x = Math.max(70, Math.min(1330, this.player.x + Math.cos(angleToTarget) * travel));
          this.player.y = Math.max(70, Math.min(1330, this.player.y + Math.sin(angleToTarget) * travel));

          const fx = this.skillEffectPool.get();
          fx.skillId = skill.id;
          fx.skillDef = skill;
          fx.x = this.player.x;
          fx.y = this.player.y;
          fx.duration = 0.45;
          fx.maxDuration = 0.45;
          fx.radius = 50 * areaRadiusMult;
          fx.renderAbovePlayer = false;
        } else if (skill.id === 'leap_slam') {
          // Leap Slam jumps to location
          const maxLeapDist = skill.range || 260.0;
          const distToCursor = Math.hypot(targetX - this.player.x, targetY - this.player.y);
          const travel = Math.min(distToCursor, maxLeapDist);
          this.player.x = Math.max(70, Math.min(1330, this.player.x + Math.cos(angleToTarget) * travel));
          this.player.y = Math.max(70, Math.min(1330, this.player.y + Math.sin(angleToTarget) * travel));

          const fx = this.skillEffectPool.get();
          fx.skillId = skill.id;
          fx.skillDef = skill;
          fx.x = this.player.x;
          fx.y = this.player.y;
          fx.duration = 0.55;
          fx.maxDuration = 0.55;
          fx.radius = (skill.radius || 90.0) * areaRadiusMult;
          fx.renderAbovePlayer = false;

          this.dealAreaDamage(this.player.x, this.player.y, fx.radius, rawPlayerDmg, isCrit, skill);
        } else if (skill.id === 'chain_lightning') {
          // Chain Lightning Ground Circle: strikes up to 4 random monsters inside cursor circle
          const radius = (skill.radius || 140.0) * areaRadiusMult;
          const fx = this.skillEffectPool.get();
          fx.skillId = skill.id;
          fx.skillDef = skill;
          fx.x = targetX;
          fx.y = targetY;
          fx.duration = 0.55;
          fx.maxDuration = 0.55;
          fx.radius = radius;
          fx.damage = rawPlayerDmg;
          fx.isCrit = isCrit;
          fx.renderAbovePlayer = false;

          // Find monsters inside the circle and hit up to 4
          const candidates: Monster[] = [];
          for (let i = 0; i < this.monsterPool.count; i++) {
            const m = this.monsterPool.getActive(i);
            if (m.state === 'Death' || m.hp <= 0) continue;
            const dist = Math.hypot(m.x - targetX, m.y - targetY);
            if (dist <= radius) {
              candidates.push(m);
            }
          }

          // Shuffle and pick up to 4
          for (let i = candidates.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const temp = candidates[i];
            candidates[i] = candidates[j];
            candidates[j] = temp;
          }

          const hitCount = Math.min(4, candidates.length);
          for (let h = 0; h < hitCount; h++) {
            const targetMob = candidates[h];
            this.applyMonsterDamage(targetMob, rawPlayerDmg, isCrit, skill);
            // Spawn vertical lightning bolt effect on each struck monster
            const subFx = this.skillEffectPool.get();
            subFx.skillId = 'chain_lightning';
            subFx.skillDef = skill;
            subFx.x = targetMob.x;
            subFx.y = targetMob.y - 10;
            subFx.duration = 0.45;
            subFx.maxDuration = 0.45;
            subFx.radius = 40;
            subFx.renderAbovePlayer = false;
          }
        } else if (skill.id === 'blizzard') {
          // Blizzard: Persistent ticking ice storm at cursor AoE
          const fx = this.skillEffectPool.get();
          fx.skillId = skill.id;
          fx.skillDef = skill;
          fx.x = targetX;
          fx.y = targetY;
          fx.duration = skill.duration || 4.0;
          fx.maxDuration = fx.duration;
          fx.tickRate = skill.tickRate || 0.5;
          fx.tickTimer = 0.0;
          fx.radius = (skill.radius || 160.0) * areaRadiusMult;
          fx.damage = rawPlayerDmg * 0.35;
          fx.isCrit = isCrit;
          fx.renderAbovePlayer = false;
        } else {
          // Cursor AoE Ground impacts (Meteor, Flame Pillar)
          const fx = this.skillEffectPool.get();
          fx.skillId = skill.id;
          fx.skillDef = skill;
          fx.x = targetX;
          fx.y = targetY;
          fx.duration = skill.duration || 0.75;
          fx.maxDuration = fx.duration;
          fx.radius = (skill.radius || 110.0) * areaRadiusMult;
          fx.damage = rawPlayerDmg;
          fx.isCrit = isCrit;
          fx.renderAbovePlayer = false;

          this.dealAreaDamage(targetX, targetY, fx.radius, rawPlayerDmg, isCrit, skill);
        }
        break;
      }

      case 'continuous_dot': {
        // Persistent ticking ground area hazard (Rain of Arrows)
        const fx = this.skillEffectPool.get();
        fx.skillId = skill.id;
        fx.skillDef = skill;
        fx.x = targetX;
        fx.y = targetY;
        fx.duration = skill.duration || 4.0;
        fx.maxDuration = fx.duration;
        fx.tickRate = skill.tickRate || 0.5;
        fx.tickTimer = 0.0;
        fx.radius = (skill.radius || 130.0) * areaRadiusMult;
        fx.damage = rawPlayerDmg * 0.35; // Per-tick damage
        fx.isCrit = isCrit;
        fx.renderAbovePlayer = false;
        break;
      }

      case 'continuous_self': {
        // Persistent moving aura centered on player (Whirlwind)
        const fx = this.skillEffectPool.get();
        fx.skillId = skill.id;
        fx.skillDef = skill;
        fx.x = this.player.x;
        fx.y = this.player.y;
        fx.duration = skill.duration || 3.0;
        fx.maxDuration = fx.duration;
        fx.tickRate = skill.tickRate || 0.4;
        fx.tickTimer = 0.0;
        fx.radius = (skill.radius || 100.0) * areaRadiusMult;
        fx.damage = rawPlayerDmg * 0.4;
        fx.isCrit = isCrit;
        fx.followPlayer = true;
        fx.renderAbovePlayer = true;
        fx.offsetY = -12.0; // Shift upward towards player torso
        break;
      }

      case 'pbaoe_self': {
        // Point-blank area of effect radiating from hero (War Cry, Earthquake, Frost Nova, Fan of Knives, Smoke Screen)
        const fx = this.skillEffectPool.get();
        fx.skillId = skill.id;
        fx.skillDef = skill;
        fx.x = this.player.x;
        fx.y = this.player.y;
        fx.duration = 0.55;
        fx.maxDuration = 0.55;
        fx.radius = (skill.radius || 120.0) * areaRadiusMult;
        fx.damage = rawPlayerDmg;
        fx.isCrit = isCrit;
        fx.followPlayer = true;
        fx.renderAbovePlayer = true; // CRITICAL: strictly rendered ABOVE the player
        if (skill.id === 'earthquake' || skill.id === 'war_cry') {
          fx.offsetY = -12.0;
        }

        this.dealAreaDamage(this.player.x, this.player.y, fx.radius, rawPlayerDmg, isCrit, skill);
        break;
      }

      case 'self_buff': {
        // Self enhancement aura (Iron Fortress, Arcane Shield, Eagle Eye, Adrenaline)
        // Animates ONCE on the player while buff remains active
        const fx = this.skillEffectPool.get();
        fx.skillId = skill.id;
        fx.skillDef = skill;
        fx.x = this.player.x;
        fx.y = this.player.y;
        const totalFrames = skill.frameCount || 6;
        const fps = skill.fps || 12;
        const animDuration = totalFrames / fps; // Plays exactly 1 time
        fx.duration = animDuration;
        fx.maxDuration = animDuration;
        fx.isOneShotAnim = true;
        fx.radius = 45;
        fx.followPlayer = true;
        fx.renderAbovePlayer = true; // CRITICAL: strictly rendered ABOVE the player
        if (skill.id === 'iron_fortress') {
          fx.offsetY = -12.0;
        }

        if (skill.id === 'adrenaline') {
          this.player.mana = Math.min(this.player.maxMana, this.player.mana + 30.0);
        }
        break;
      }

      case 'target_unit': {
        // Single target attacks (Heavy Strike, Twin Daggers, Poison Blade, Shadow Step)
        // Always animated in FRONT of the player towards facing direction
        let bestTarget: Monster | null = null;
        let bestDist = skill.range || 90.0;
        for (let i = 0; i < this.monsterPool.count; i++) {
          const m = this.monsterPool.getActive(i);
          if (m.state === 'Death' || m.hp <= 0) continue;
          const d = Math.hypot(m.x - this.player.x, m.y - this.player.y);
          if (d <= bestDist) {
            bestDist = d;
            bestTarget = m;
          }
        }

        if (skill.id === 'shadow_step' && bestTarget) {
          const behindAngle = Math.atan2(bestTarget.y - this.player.y, bestTarget.x - this.player.x);
          this.player.x = bestTarget.x + Math.cos(behindAngle) * 35.0;
          this.player.y = bestTarget.y + Math.sin(behindAngle) * 35.0;
        }

        const forwardOffset = 38.0;
        const hitX = this.player.x + (this.player.facingLeft ? -forwardOffset : forwardOffset);
        const hitY = this.player.y;

        const fx = this.skillEffectPool.get();
        fx.skillId = skill.id;
        fx.skillDef = skill;
        fx.x = hitX;
        fx.y = hitY;
        fx.facingLeft = this.player.facingLeft;
        fx.duration = 0.45;
        fx.maxDuration = 0.45;
        fx.radius = skill.radius || 45.0;
        fx.renderAbovePlayer = false;

        if (bestTarget) {
          this.applyMonsterDamage(bestTarget, rawPlayerDmg, isCrit, skill);
        } else {
          // Check if any monster was in front of strike
          for (let i = 0; i < this.monsterPool.count; i++) {
            const m = this.monsterPool.getActive(i);
            if (m.state === 'Death' || m.hp <= 0) continue;
            if (Math.hypot(m.x - hitX, m.y - hitY) <= 45.0) {
              this.applyMonsterDamage(m, rawPlayerDmg, isCrit, skill);
              break;
            }
          }
        }
        break;
      }

      case 'summon_totem': {
        // Stationary ground totem/trap (Ballista, Explosive Trap)
        const fx = this.skillEffectPool.get();
        fx.skillId = skill.id;
        fx.skillDef = skill;
        fx.x = targetX;
        fx.y = targetY;
        fx.duration = skill.duration || 10.0;
        fx.maxDuration = fx.duration;
        fx.tickRate = skill.tickRate || 1.0;
        fx.tickTimer = 0.0;
        fx.radius = skill.radius || 60.0;
        fx.damage = rawPlayerDmg;
        fx.isCrit = isCrit;
        fx.renderAbovePlayer = false;
        break;
      }
    }

    return true;
  }

  private dealAreaDamage(x: number, y: number, radius: number, rawDamage: number, isCrit: boolean, skill: ActiveSkillDefinition) {
    for (let i = 0; i < this.monsterPool.count; i++) {
      const m = this.monsterPool.getActive(i);
      if (m.state === 'Death' || m.hp <= 0) continue;
      const dist = Math.hypot(m.x - x, m.y - y);
      if (dist <= radius) {
        this.applyMonsterDamage(m, rawDamage, isCrit, skill);
      }
    }
  }

  private applyMonsterDamage(m: Monster, rawDamage: number, isCrit: boolean, skill?: ActiveSkillDefinition, fromRemote: boolean = false) {
    // Shock Damage Amplification: Shocked monsters take +20% (up to +50% with Stormcaller Apex) increased damage
    const shockMultiplier = m.shockTimer > 0 ? (1.0 + m.shockEffect) : 1.0;
    // Cosmic Decay Vulnerability & Acidic Secretion Pen: Targets afflicted by Cosmic Decay take increased Cosmic/Total damage
    const isCosmicSkill = skill && (skill.damageType === 'CHAOS' || skill.id === 'poison_blade' || skill.id === 'toxic_miasma');
    const passiveTotals = this.passiveTree.getTotalPassiveStats();
    const chaosPen = passiveTotals['enemyChaosPen'] || 0.0;
    const cosmicMultiplier = (m.poisonTimer > 0 && isCosmicSkill) ? (1.10 + chaosPen) : 1.0;
    const finalDmg = rawDamage > 0 ? Math.max(1, Math.round(rawDamage * (1.0 + (Math.random() * 0.2 - 0.1)) * shockMultiplier * cosmicMultiplier)) : 0;
    const p2p = MultiplayerP2PManager.getInstance();

    // If client in multiplayer room hits a monster, send monster_damage packet to Host
    if (p2p.roomId && !p2p.isHost && !fromRemote && finalDmg > 0) {
      // Find index of monster
      for (let i = 0; i < this.monsterPool.count; i++) {
        if (this.monsterPool.getActive(i) === m) {
          p2p.broadcastPacket({
            type: 'monster_damage',
            monsterIdx: i,
            damage: finalDmg,
            attackerPeerId: p2p.localPeerId,
            zoneId: this.currentZone.id
          });
          break;
        }
      }
    }

    if (finalDmg > 0) {
      m.hp -= finalDmg;
      m.hitFlash = 0.18;
      this.dpsAccumulatedDamage += finalDmg;

      const dn = this.damageNumberPool.get();
      dn.x = m.x;
      dn.y = m.y - 25;
      dn.amount = finalDmg;

      // Avatar of Flame: If active and skill is Physical or Cold, color turns into fire orange (#f97316)
      const passiveTotals = this.passiveTree.getTotalPassiveStats();
      let dmgColor = isCrit ? '#ffd60a' : (skill ? skill.typeColor : '#ffffff');
      const isFireHit = (skill && skill.damageType === 'FIRE') || 
                        (passiveTotals['avatarOfFlame'] && (!skill || skill.damageType === 'PHYSICAL' || skill.damageType === 'COLD' || skill.damageType === 'FIRE'));

      if (!isCrit && isFireHit) {
        dmgColor = '#f97316'; // Avatar of Flame blazing fire text
      } else if (!isCrit && m.shockTimer > 0) {
        dmgColor = '#facc15'; // Electric yellow if struck while shocked
      }
      dn.color = dmgColor;

      // Ignite Application: Fire damage (or converted fire) has high chance to ignite
      if (isFireHit) {
        const igniteChance = (passiveTotals['igniteChance'] || 0.0) + (isCrit ? 100.0 : 40.0);
      if (Math.random() * 100.0 < igniteChance) {
        m.burnTimer = 3.5;
        // Burning deals 30% of hit damage per second over 3.5s
        const calculatedBurnDps = Math.max(6.0, finalDmg * 0.30);
        // Retain highest burn DPS if already burning
        if (calculatedBurnDps > m.burnDps || m.burnTimer <= 0) {
          m.burnDps = calculatedBurnDps;
        }
      }
    }

      // Shock Application: Lightning hits (Chain Lightning or Lightning damage skills) or critical spells apply Shock
      const isLightningHit = skill && skill.damageType === 'LIGHTNING';
      if (isLightningHit || (isCrit && skill && skill.damageType !== 'PHYSICAL')) {
        const shockChance = (passiveTotals['shockChance'] || 0.0) + (isLightningHit ? 60.0 : 0.0) + (isCrit ? 100.0 : 0.0);
        if (Math.random() * 100.0 < shockChance) {
          m.shockTimer = 3.5;
          // Stormcaller Apex Keystone: Shock increases damage taken by up to 50% (default 20%)
          const maxShock = passiveTotals['stormcallerApex'] ? 0.50 : 0.20;
          // Scale shock effect proportionally to hit severity (up to maxShock)
          const hitRatio = Math.min(1.0, finalDmg / Math.max(10, m.maxHp * 0.15));
          const appliedShock = Math.max(0.20, maxShock * hitRatio);
          if (appliedShock > m.shockEffect || m.shockTimer <= 0) {
            m.shockEffect = appliedShock;
          }
          audio.play('lightning', 0.8, 0.08);
        }
      }

      // Cosmic Decay Application: Strictly restricted to Cosmic/Chaos skills (Cosmic Blade, Miasma) or dedicated cosmic decay passives
      const isCosmicSkill = skill && (skill.damageType === 'CHAOS' || skill.id === 'poison_blade' || skill.id === 'toxic_miasma');
      if (isCosmicSkill) {
        const decayChance = (passiveTotals['poisonChance'] || 0.0) + 100.0;
        if (Math.random() * 100.0 < decayChance) {
          m.poisonTimer = 4.0;
          // Cosmic Decay deals 35% of hit damage per second over 4.0s
          const calculatedDecayDps = Math.max(8.0, finalDmg * 0.35);
          if (calculatedDecayDps > m.poisonDps || m.poisonTimer <= 0) {
            m.poisonDps = calculatedDecayDps;
          }
        }
      }

      // Bleed Application: Strictly applied only by skills/attacks with PHYSICAL damage tag
      const isPhysicalHit = !skill || skill.damageType === 'PHYSICAL';
      const bleedChance = passiveTotals['bleedChance'] || 0.0;
      if (isPhysicalHit && bleedChance > 0.0) {
        if (Math.random() < bleedChance) {
          m.bleedTimer = 4.0;
          // Bleed deals 25% of physical hit damage per second over 4.0s (amplified by incBleed passives)
          const incBleed = 1.0 + (passiveTotals['incBleed'] || 0.0);
          const calculatedBleedDps = Math.max(6.0, finalDmg * 0.25 * incBleed);
          if (calculatedBleedDps > m.bleedDps || m.bleedTimer <= 0) {
            m.bleedDps = calculatedBleedDps;
          }
        }
      }

      if (isCrit) {
        audio.play('crit_hit', 1.0, 0.05);
      } else {
        audio.play('hit', 0.75, 0.1);
      }
    }

    if (m.isDummy) {
      m.hp = m.maxHp;
      return;
    }

    if (m.hp <= 0) {
      m.hp = 0;
      m.state = 'Death';
      m.deathTimer = 0.55;
      m.animTimer = 0;

      audio.play('monster_death', 0.8, 0.05);
      audio.play('coin', 0.7, 0.08);

      // Toxic Catalyst Keystone: Envenomed enemies detonate in a toxic miasma cloud upon death, spreading poison to nearby foes
      const passiveTotals = this.passiveTree.getTotalPassiveStats();
      if ((m.poisonTimer > 0 || m.poisonDps > 0) && passiveTotals['poisonProlif']) {
        audio.play('fireball', 0.7, 0.15); // soft burst sfx
        const miasmaRadius = 80.0 * (1.0 + (passiveTotals['areaRadius'] || 0.0));
        const miasmaDuration = 3.0;
        const miasmaDamage = Math.max(6.0, m.poisonDps * 0.5);

        // Spawn Toxic Miasma visual ground cloud
        const miasmaFx = this.skillEffectPool.get();
        miasmaFx.skillId = 'toxic_miasma';
        miasmaFx.x = m.x;
        miasmaFx.y = m.y;
        miasmaFx.duration = miasmaDuration;
        miasmaFx.maxDuration = miasmaDuration;
        miasmaFx.radius = miasmaRadius;
        miasmaFx.damage = miasmaDamage;
        miasmaFx.tickRate = 0.5;
        miasmaFx.tickTimer = 0.0;
        miasmaFx.isOneShotAnim = false;
        miasmaFx.renderAbovePlayer = false;
        miasmaFx.followPlayer = false;
        miasmaFx.skillDef = {
          id: 'toxic_miasma',
          name: 'COSMIC MIASMA',
          shortName: 'MIAS',
          className: 'rogue',
          damageType: 'CHAOS',
          typeColor: '#c084fc',
          targetShape: 'continuous_dot',
          manaCost: 0,
          cooldown: 0,
          castPoint: 0,
          multiplier: 1.0,
          range: 0,
          radius: miasmaRadius,
          duration: miasmaDuration,
          statusEffect: 'COSMIC DECAY (-10% RES) (3.0S)',
          renderAbovePlayer: false,
          spriteSheetPath: '/textures/skills/toxic_miasma.png',
          frameCount: 6,
          fps: 10,
          descLines: ['Erupts in a cosmic miasma cloud upon death.'],
          flavorLines: ['"The cosmic rift consumes all flesh."']
        };

        // Proliferate poison to all nearby living enemies immediately
        for (let j = 0; j < this.monsterPool.count; j++) {
          const targetM = this.monsterPool.getActive(j);
          if (targetM === m || targetM.state === 'Death' || targetM.hp <= 0) continue;
          const distToTarget = Math.hypot(targetM.x - m.x, targetM.y - m.y);
          if (distToTarget <= miasmaRadius) {
            targetM.poisonTimer = 4.0;
            if (miasmaDamage > targetM.poisonDps || targetM.poisonTimer <= 0) {
              targetM.poisonDps = miasmaDamage;
            }
            targetM.hitFlash = 0.15;
          }
        }
      }

      this.player.gold += m.isMiniBoss ? 250 : 45;
      const xpGained = m.isBoss ? 450 : (m.isMiniBoss ? 180 : 35);
      this.addExperience(xpGained);

      // Soul Reaper Keystone: Reap souls upon monster death (up to 10 stacks)
      if (passiveTotals['soulReaper'] && !m.isDummy) {
        const maxSouls = Math.round(passiveTotals['soulReapMax'] || 10);
        if (this.soulReaperStacks < maxSouls) {
          this.soulReaperStacks = Math.min(maxSouls, this.soulReaperStacks + 1);
          audio.play('tree_node', 0.5, 0.2); // ethereal chime
        }
        this.soulReaperTimer = 0.0; // Refresh stack duration
      }

      // Multiplayer Broadcast: share kill rewards (XP, Gold, Zone Clear) with party members in the same zone
      const p2p = MultiplayerP2PManager.getInstance();
      if (p2p.roomId && !fromRemote) {
        p2p.broadcastPacket({
          type: 'kill_reward',
          xp: xpGained,
          gold: m.isMiniBoss ? 250 : 45,
          zoneId: this.currentZone.id,
          isMiniBoss: !!m.isMiniBoss,
          isBoss: !!m.isBoss
        });
      }

      const emptySlot = this.inventory.slice(0, GameEngine.INVENTORY_SLOT_COUNT).findIndex(slot => slot === null);
      if (emptySlot !== -1 && (m.isMiniBoss || Math.random() < 0.4)) {
        const dropRarity = m.isBoss ? 'Unique' : (m.isMiniBoss ? 'Rare' : undefined);
        const zoneLvl = Math.max(1, this.currentZone.levelReq || 1);
        this.inventory[emptySlot] = ItemGenerator.generateDrop(zoneLvl, dropRarity);

        if (dropRarity === 'Unique') audio.play('item_unique', 1.0);
        else if (dropRarity === 'Rare') audio.play('item_rare', 0.9);
      }

      if (m.isMiniBoss) {
        audio.play('area_clear', 1.0);
        this.isZoneCleared = true;
        this.worldMap.markZoneCleared(this.currentZone.id);
        this.handleZoneCleared(this.currentZone.id);
        this.victoryBannerTimer = 5.0;
      } else {
        this.zoneKillCount++;
        if (!this.miniBossSpawned && this.zoneKillCount >= this.zoneKillsRequired) {
          this.spawnMiniBoss(false);
        }
      }
    } else {
      if (!m.state.startsWith('Attack')) {
        m.state = 'Hurt';
        const stunMult = 1.0 + (this.passiveTree.getTotalPassiveStats()['stunDuration'] || 0.0);
        m.hurtTimer = 0.22 * (1.0 - m.ccTenacity) * stunMult;
        m.animTimer = 0;
      }
    }
  }

  private handleZoneCleared(zoneId: string) {
    // Fragment Progression:
    // 1st Fragment: Cleared Act 1 Stage 8 (transition to Act 2) -> +5 Destiny Points & unlocks 1st Path
    // 2nd Fragment: Cleared Act 2 Stage 8 (transition to Act 3) -> +5 Destiny Points & unlocks 2nd Path
    // 3rd Fragment: Cleared Act 3 Stage 8 (transition from WT1 to WT2, unlocks skill from another class) -> +5 Destiny Points
    if (zoneId === 'act1_stage8') {
      if (this.fragmentsUnlocked < 1) {
        this.fragmentsUnlocked = 1;
        this.destinyPointsAvailable += 5;
        audio.play('item_unique', 1.0);
      }
    } else if (zoneId === 'act2_stage8') {
      if (this.fragmentsUnlocked < 2) {
        this.fragmentsUnlocked = 2;
        this.destinyPointsAvailable += 5;
        audio.play('item_unique', 1.0);
      }
    } else if (zoneId === 'act3_stage8') {
      if (this.fragmentsUnlocked < 3) {
        this.fragmentsUnlocked = 3;
        this.destinyPointsAvailable += 5;
        this.player.worldTier = Math.max(2, this.player.worldTier + 1);
        audio.play('item_unique', 1.0);
      }
    }
  }

  private loop(currentTime: number) {
    const dt = Math.min(0.1, (currentTime - this.lastTime) / 1000.0);
    this.lastTime = currentTime;

    if (this.isLoadingScreen) {
      this.updateLoadingScreen(dt);
    } else {
      const inGameViews = ['game', 'tree', 'inventory', 'ascendancy', 'map', 'settings', 'spellbook'];
      if (inGameViews.includes(this.activeView)) {
        // Continuous real-time world tick (monsters, multiplayer sync, cooldowns, regen)
        this.update(dt);
      }

      if (this.activeView === 'tree') {
        this.passiveTree.update(dt);
      } else if (this.activeView === 'map') {
        this.worldMap.update(dt);
      }
    }
    this.draw();

    requestAnimationFrame(this.loop.bind(this));
  }

  private update(dt: number) {
    // Decrement debuff timers
    if (this.playerChillTimer > 0) this.playerChillTimer -= dt;
    if (this.playerBleedTimer > 0) this.playerBleedTimer -= dt;
    if (this.passiveTree.getTotalPassiveStats()['chaosImmune']) {
      this.playerPoisonTimer = 0;
    } else if (this.playerPoisonTimer > 0) {
      this.playerPoisonTimer -= dt;
    }
    if (this.playerBurnTimer > 0) this.playerBurnTimer -= dt;
    if (this.playerShockTimer > 0) this.playerShockTimer -= dt;
    if (this.playerStunTimer > 0) this.playerStunTimer -= dt;
    if (this.playerCurseTimer > 0) this.playerCurseTimer -= dt;

    // Soul Reaper: Orbit angle progression and decay of 1 stack every 5 seconds
    if (this.soulReaperStacks > 0) {
      this.soulOrbitAngle = (this.soulOrbitAngle + dt * 2.8) % (Math.PI * 2);
      this.soulReaperTimer += dt;
      if (this.soulReaperTimer >= 5.0) {
        this.soulReaperTimer = 0.0;
        this.soulReaperStacks--;
      }
    } else {
      this.soulReaperTimer = 0.0;
    }

    // Fade forge status timer
    if (this.forgeStatusTimer > 0) {
      this.forgeStatusTimer -= dt;
      if (this.forgeStatusTimer <= 0) this.forgeStatusMessage = '';
    }

    // Periodic auto-save to cloud
    this.autoSaveTimer += dt;
    if (this.autoSaveTimer >= this.autoSaveInterval) {
      this.autoSaveTimer = 0.0;
      this.saveGame();
    }

    // DevTools: Total Player DPS calculation over 5s interval (float precision)
    this.dpsWindowTimer += dt;
    if (this.dpsWindowTimer >= 5.0) {
      this.currentDps = this.dpsAccumulatedDamage / this.dpsWindowTimer;
      this.dpsAccumulatedDamage = 0.0;
      this.dpsWindowTimer = 0.0;
    }

    // Decrement active skill cooldowns (float precision)
    for (let i = 0; i < 4; i++) {
      if (this.skillCooldowns[i] > 0.0) {
        this.skillCooldowns[i] = Math.max(0.0, this.skillCooldowns[i] - dt);
      }
    }

    // Decrement potion cooldowns (float precision)
    if (this.healthPotionCooldown > 0.0) {
      this.healthPotionCooldown = Math.max(0.0, this.healthPotionCooldown - dt);
    }
    if (this.manaPotionCooldown > 0.0) {
      this.manaPotionCooldown = Math.max(0.0, this.manaPotionCooldown - dt);
    }

    if (this.player.deathTimer > 0) {
      this.player.deathTimer -= dt;
      this.player.animTimer += dt * 6;
      if (this.player.deathTimer <= 0) {
        // Respawn player in last visited safe town with full health and mana
        this.player.hp = this.player.maxHp;
        this.player.mana = this.player.maxMana;
        this.player.state = 'Idle';
        this.player.animTimer = 0;
        this.player.deathTimer = 0;
        this.playerChillTimer = 0;
        this.playerBleedTimer = 0;
        this.playerPoisonTimer = 0;
        this.playerBurnTimer = 0;
        this.playerShockTimer = 0;
        this.playerCurseTimer = 0;
        this.playerStunTimer = 0;
        this.soulReaperStacks = 0;
        this.targetMovePos = null;

        const respawnTownId = this.lastVisitedTownId || 'act1_stage1';
        this.startLoadingTransition({
          duration: 1.8,
          pendingZoneId: respawnTownId,
          targetView: 'game',
          onMiddle: () => {
            this.travelToZone(respawnTownId, true);
            this.player.hp = this.player.maxHp;
            this.player.energyShield = this.player.maxEnergyShield;
            this.player.mana = this.player.maxMana;
            this.player.state = 'Idle';
            this.saveGame();
          }
        });
      }
      return;
    }

    if (this.player.hurtTimer > 0) {
      this.player.hurtTimer -= dt;
      if (this.player.hurtTimer <= 0 && this.player.state === 'Hurt') {
        this.player.state = 'Idle';
      }
    }

    if (this.player.attackCooldown > 0) {
      this.player.attackCooldown -= dt;
      if (this.player.attackCooldown <= 0 && this.player.state.startsWith('Attack')) {
        this.player.state = 'Idle';
      }
    }

    let isMoving = false;
    let targetX = this.screenToWorldX(this.mouseX);

    // 1. Manual Player Movement (WASD/Arrows OR Mouse Click-to-Move / Hold-to-Walk)
    // Strictly disable player movement inputs if modal windows are open (inventory, tree, spellbook, ascendancy, map, settings, or NPC dialogue)
    const isModalOpen = this.activeView !== 'game' || !!this.activeNPCId;
    let vx = 0;
    let vy = 0;
    if (!isModalOpen) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) vy -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) vy += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) vx -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) vx += 1;
    } else {
      this.targetMovePos = null;
    }

    const mapEngine = ProceduralMapEngine.getInstance();
    const heroRadius = 7.0; // Hero collision radius in world pixels

    if (vx !== 0 || vy !== 0) {
      // Keyboard input overrides mouse click target
      this.targetMovePos = null;
      const len = Math.hypot(vx, vy);
      const stepDist = this.player.speed * dt;
      const moveX = (vx / len) * stepDist;
      const moveY = (vy / len) * stepDist;

      // Axis-separated continuous collision with wall sliding
      let moved = false;
      const nextX = this.player.x + moveX;
      if (mapEngine.isWalkable(nextX, this.player.y, heroRadius)) {
        this.player.x = nextX;
        moved = true;
      }
      const nextY = this.player.y + moveY;
      if (mapEngine.isWalkable(this.player.x, nextY, heroRadius)) {
        this.player.y = nextY;
        moved = true;
      }

      // Hard clamp within map world perimeter
      this.player.x = Math.max(heroRadius + 1.0, Math.min(this.mapWidth - heroRadius - 1.0, this.player.x));
      this.player.y = Math.max(heroRadius + 1.0, Math.min(this.mapHeight - heroRadius - 1.0, this.player.y));
      if (moved) isMoving = true;
    } else {
      // If left mouse button is held down while playing and started on ground
      if (this.isMouseDown && this.isGroundClickStarted && this.activeView === 'game') {
        const mxWorld = this.screenToWorldX(this.mouseX);
        const myWorld = this.screenToWorldY(this.mouseY);
        // Avoid drag-moving if cursor goes over UI elements
        const isOverTopBar = this.mouseY <= 68;
        const isOverBottomBar = this.mouseY >= this.canvas.height - 90;
        const isOverRightUI = this.mouseX >= this.canvas.width - 180 && this.mouseY <= 620;
        const isOverVitalsMini = this.mouseX <= 360 && this.mouseY <= 190;

        if (!isOverTopBar && !isOverBottomBar && !isOverRightUI && !isOverVitalsMini) {
          this.targetMovePos = {
            x: Math.max(heroRadius + 1.0, Math.min(this.mapWidth - heroRadius - 1.0, mxWorld)),
            y: Math.max(heroRadius + 1.0, Math.min(this.mapHeight - heroRadius - 1.0, myWorld))
          };
        }
      }

      // Move towards targetMovePos if set
      if (this.targetMovePos) {
        const tdx = this.targetMovePos.x - this.player.x;
        const tdy = this.targetMovePos.y - this.player.y;
        const distToTarget = Math.hypot(tdx, tdy);

        if (distToTarget > 6) {
          const moveDist = Math.min(distToTarget, this.player.speed * dt);
          const stepX = (tdx / distToTarget) * moveDist;
          const stepY = (tdy / distToTarget) * moveDist;

          let moved = false;
          const nextX = this.player.x + stepX;
          if (mapEngine.isWalkable(nextX, this.player.y, heroRadius)) {
            this.player.x = nextX;
            moved = true;
          }
          const nextY = this.player.y + stepY;
          if (mapEngine.isWalkable(this.player.x, nextY, heroRadius)) {
            this.player.y = nextY;
            moved = true;
          }

          this.player.x = Math.max(heroRadius + 1.0, Math.min(this.mapWidth - heroRadius - 1.0, this.player.x));
          this.player.y = Math.max(heroRadius + 1.0, Math.min(this.mapHeight - heroRadius - 1.0, this.player.y));
          if (moved) isMoving = true;
          else this.targetMovePos = null; // Stopped by obstacle
        } else {
          this.targetMovePos = null;
        }
      }
    }

    if (this.moveIndicatorTimer > 0) {
      this.moveIndicatorTimer -= dt;
    }



    if (!this.player.state.startsWith('Attack') && this.player.state !== 'Hurt' && this.player.state !== 'Death') {
      this.player.state = isMoving ? 'Walk' : 'Idle';
    }
    this.player.facingLeft = targetX < this.player.x;
    this.player.animTimer += dt * 8;

    // Active Health and Mana Regeneration
    if (this.player.hp < this.player.maxHp) {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + this.player.lifeRegen * dt);
    }
    if (this.player.mana < this.player.maxMana) {
      this.player.mana = Math.min(this.player.maxMana, this.player.mana + this.player.manaRegen * dt);
    }

    // Energy Shield Recharge (Starts after 4s without taking damage, recharges 20% of max ES per second)
    if (this.player.esRechargeTimer > 0) {
      this.player.esRechargeTimer = Math.max(0.0, this.player.esRechargeTimer - dt);
    } else if (this.player.energyShield < this.player.maxEnergyShield) {
      const rechargeAmount = this.player.maxEnergyShield * this.player.esRechargeRate * dt;
      this.player.energyShield = Math.min(this.player.maxEnergyShield, this.player.energyShield + rechargeAmount);
    }

    // Town Proximity: Check if player is adjacent to any NPC (within the 8 surrounding tiles, ~24px)
    this.nearbyInteractNPC = null;
    if (this.currentZone.isTown && this.activeView === 'game') {
      let closestDist = 24.0; // 1-tile adjacent radius (TILE_SIZE = 16px, 1.5 tiles = 24px)
      for (let i = 0; i < this.activeTownNPCs.length; i++) {
        const npc = this.activeTownNPCs[i];
        const dist = Math.hypot(npc.x - this.player.x, npc.y - this.player.y);
        if (dist <= closestDist) {
          closestDist = dist;
          this.nearbyInteractNPC = { id: npc.id, name: npc.name };
        }
      }

      // If player moves away from active NPC, dismiss speech balloon
      if (this.activeNPCBubble) {
        let isStillNear = false;
        for (let i = 0; i < this.activeTownNPCs.length; i++) {
          const npc = this.activeTownNPCs[i];
          if (npc.id === this.activeNPCBubble.npcId) {
            const dist = Math.hypot(npc.x - this.player.x, npc.y - this.player.y);
            if (dist <= 36.0) isStillNear = true;
            break;
          }
        }
        if (!isStillNear) {
          this.activeNPCBubble = null;
        }
      }
    }

    // Authoritative monster AI simulation:
    // Host simulates the monsters, OR if Host is in another zone, client simulates its own zone instance
    const p2p = MultiplayerP2PManager.getInstance();
    const hostPeer = p2p.remotePlayers.get(p2p.hostPeerId);
    const hostIsInSameZone = hostPeer && hostPeer.zoneId === this.currentZone.id;
    const canSimulateMonsters = !p2p.roomId || p2p.isHost || !hostIsInSameZone;

    if (canSimulateMonsters) {
      for (let i = this.monsterPool.count - 1; i >= 0; i--) {
        const m = this.monsterPool.getActive(i);
        if (m.hitFlash > 0) m.hitFlash -= dt;

        // Target Dummie stays stationary, peaceful and animates idle, but processes DoTs and status effects for DPS testing
        if (m.isDummy) {
          m.animTimer += dt * 4;
          m.hp = m.maxHp;
          m.state = 'Idle';

          // Process Cosmic Decay DoT on Dummy
          if (m.poisonTimer > 0) {
            m.poisonTimer = Math.max(0.0, m.poisonTimer - dt);
            m.poisonTickTimer += dt;
            if (m.poisonTickTimer >= 0.5) {
              m.poisonTickTimer = 0.0;
              const tickDmg = Math.max(1, Math.round(m.poisonDps * 0.5));
              m.hitFlash = 0.12;
              const dnCosmic = this.damageNumberPool.get();
              dnCosmic.x = m.x + (Math.random() * 16 - 8);
              dnCosmic.y = m.y - 28;
              dnCosmic.amount = tickDmg;
              dnCosmic.color = '#c084fc'; // Cosmic Decay Purple
            }
          }

          // Process Burn DoT on Dummy
          if (m.burnTimer > 0) {
            m.burnTimer = Math.max(0.0, m.burnTimer - dt);
            m.burnTickTimer += dt;
            if (m.burnTickTimer >= 0.5) {
              m.burnTickTimer = 0.0;
              const tickDmg = Math.max(1, Math.round(m.burnDps * 0.5));
              m.hitFlash = 0.12;
              const dnBurn = this.damageNumberPool.get();
              dnBurn.x = m.x + (Math.random() * 16 - 8);
              dnBurn.y = m.y - 28;
              dnBurn.amount = tickDmg;
              dnBurn.color = '#f97316'; // Burn Orange
            }
          }

          // Process Bleed DoT on Dummy
          if (m.bleedTimer > 0) {
            m.bleedTimer = Math.max(0.0, m.bleedTimer - dt);
            m.bleedTickTimer += dt;
            if (m.bleedTickTimer >= 0.5) {
              m.bleedTickTimer = 0.0;
              const tickDmg = Math.max(1, Math.round(m.bleedDps * 0.5));
              m.hitFlash = 0.12;
              const dnBleed = this.damageNumberPool.get();
              dnBleed.x = m.x + (Math.random() * 16 - 8);
              dnBleed.y = m.y - 28;
              dnBleed.amount = tickDmg;
              dnBleed.color = '#ef4444'; // Bleed Crimson Red
            }
          }

          if (m.shockTimer > 0) {
            m.shockTimer = Math.max(0.0, m.shockTimer - dt);
          }

          continue;
        }

        // If monster is dying, process death animation timer
        if (m.state === 'Death') {
          m.deathTimer -= dt;
        m.animTimer += dt * 6;

        // Volatile explosion countdown and detonation
        if (m.affixes.includes('volatile') && !m.hasExploded) {
          m.deathExplosionTimer -= dt;
          if (m.deathExplosionTimer <= 0) {
            m.hasExploded = true;
            audio.play('fireball', 1.0, 0.05);
            const distToP = Math.hypot(this.player.x - m.x, this.player.y - m.y);
            if (distToP <= m.deathExplosionRadius && !this.isGodMode) {
              const pMit = (this.player.physMitigation || 0) / 100.0;
              const explDmg = Math.max(1, Math.round(m.deathExplosionDamage * (1.0 - pMit)));
              
              // Reset Energy Shield recharge delay upon taking damage (only if ES protects Life)
              if (!this.player.hasEldritchBattery) {
                this.player.esRechargeTimer = this.player.esRechargeDelay;
              }

              // Energy Shield absorbs damage before Life (Unless Eldritch Battery is active, in which case ES protects Mana)
              if (!this.player.hasEldritchBattery && this.player.energyShield > 0) {
                const esDmg = Math.min(this.player.energyShield, explDmg);
                this.player.energyShield -= esDmg;
                const remainingDmg = explDmg - esDmg;
                if (remainingDmg > 0) {
                  this.player.hp = Math.max(0, this.player.hp - remainingDmg);
                }
              } else {
                this.player.hp = Math.max(0, this.player.hp - explDmg);
              }

              const dnExp = this.damageNumberPool.get();
              dnExp.x = this.player.x;
              dnExp.y = this.player.y - 30;
              dnExp.amount = explDmg;
              dnExp.color = '#f97316'; // Volatile explosion orange
              audio.play('player_hurt', 0.9, 0.05);
            }
          }
        }

        if (m.deathTimer <= 0) {
          if (m.isMiniBoss) {
            this.monsterPool.release(i);
          } else {
            // Respawn normal mob elsewhere with clean reset in safe walkable coordinates
            const safeSpawn = mapEngine.findSafeSpawnTile(100 + Math.random() * 1200, 80 + Math.random() * 1200, 8);
            m.x = safeSpawn.x;
            m.y = safeSpawn.y;
            m.hp = m.maxHp;
            m.barrierHp = m.maxBarrierHp;
            m.state = 'Idle';
            m.deathTimer = 0;
            m.hurtTimer = 0;
            m.animTimer = 0;
            m.hasExploded = false;
            m.deathExplosionTimer = 0;
            m.blinkCooldown = 0;
            m.hitFlash = 0;
            m.burnTimer = 0.0;
            m.burnDps = 0.0;
            m.burnTickTimer = 0.0;
            m.shockTimer = 0.0;
            m.shockEffect = 0.20;
            m.poisonTimer = 0.0;
            m.poisonDps = 0.0;
            m.poisonTickTimer = 0.0;
            m.bleedTimer = 0.0;
            m.bleedDps = 0.0;
            m.bleedTickTimer = 0.0;
            m.stuckTimer = 0.0;
            m.unstuckDirX = 0.0;
            m.unstuckDirY = 0.0;
          }
        }
        continue;
      }

      // Boss Stagger state
      if (m.isBoss && m.isStaggered) {
        m.staggerTimer -= dt;
        m.state = 'Hurt';
        m.animTimer += dt * 4;
        if (m.staggerTimer <= 0) {
          m.isStaggered = false;
          m.state = 'Idle';
        }
        continue; // Cannot move or strike while staggered
      }

      // Elemental Barrier passive recharge
      if (m.affixes.includes('barrier') && m.barrierHp < m.maxBarrierHp) {
        m.barrierRechargeTimer -= dt;
        if (m.barrierRechargeTimer <= 0) {
          m.barrierHp = Math.min(m.maxBarrierHp, m.barrierHp + Math.round(m.maxBarrierHp * 0.25 * dt));
        }
      }

      // Tactical Blink cooldown
      if (m.blinkCooldown > 0) {
        m.blinkCooldown -= dt;
      }

      // Boss Phase threshold triggers (75%, 50%, 25%)
      if (m.isBoss && m.nextPhaseIndex < 3) {
        const thresholdHp = m.maxHp * (0.75 - m.nextPhaseIndex * 0.25);
        if (m.hp <= thresholdHp) {
          m.nextPhaseIndex++;
          audio.play('monster_death', 1.0); // Roar
          // Spawn blood minions around boss
          const baseMinion = { id: 'demon', name: 'Blood Spawn', prefix: 'demon', hp: 160, dmg: 16, speed: 110, armor: 10 };
          for (let k = 0; k < 3; k++) {
            const minion = this.monsterPool.get();
            this.configureMonster(minion, baseMinion, 'common', this.currentZone.levelReq || 1, this.currentZone.act || 1);
            minion.x = m.x + (Math.random() * 160 - 80);
            minion.y = m.y + (Math.random() * 160 - 80);
          }
        }
      }

      // Monster Burn / Ignite DoT Ticking
      if (m.burnTimer > 0) {
        m.burnTimer = Math.max(0.0, m.burnTimer - dt);
        m.burnTickTimer += dt;
        if (m.burnTickTimer >= 0.5) {
          m.burnTickTimer = 0.0;
          const tickDmg = Math.max(1, Math.round(m.burnDps * 0.5));
          m.hp = Math.max(0, m.hp - tickDmg);
          m.hitFlash = 0.12;

          const dnBurn = this.damageNumberPool.get();
          dnBurn.x = m.x + (Math.random() * 16 - 8);
          dnBurn.y = m.y - 28;
          dnBurn.amount = tickDmg;
          dnBurn.color = '#f97316'; // Burn orange

          if (m.hp <= 0) {
            this.applyMonsterDamage(m, 0, false);
            continue;
          }
        }

        // Solar Corona Keystone: Ignited enemies radiate a blazing solar aura dealing 40% burning damage to nearby foes (90px)
        const passiveTotals = this.passiveTree.getTotalPassiveStats();
        if (passiveTotals['solarCoronaAura']) {
          m.solarCoronaTickTimer += dt;
          if (m.solarCoronaTickTimer >= 0.5) {
            m.solarCoronaTickTimer = 0.0;
            const coronaDmg = Math.max(1, Math.round(m.burnDps * 0.5 * (passiveTotals['solarCoronaAura'] || 0.4)));
            const areaRadiusMult = 1.0 + (passiveTotals['areaRadius'] || 0.0);
            const auraRadius = 90.0 * areaRadiusMult;

            for (let targetIdx = 0; targetIdx < this.monsterPool.count; targetIdx++) {
              const otherM = this.monsterPool.getActive(targetIdx);
              if (otherM === m || otherM.state === 'Death' || otherM.hp <= 0) continue;
              const distToOther = Math.hypot(otherM.x - m.x, otherM.y - m.y);
              if (distToOther <= auraRadius) {
                otherM.hp = Math.max(0, otherM.hp - coronaDmg);
                otherM.hitFlash = 0.12;

                const dnCorona = this.damageNumberPool.get();
                dnCorona.x = otherM.x + (Math.random() * 14 - 7);
                dnCorona.y = otherM.y - 26;
                dnCorona.amount = coronaDmg;
                dnCorona.color = '#fbbf24'; // Golden solar aura fire

                if (otherM.hp <= 0) {
                  this.applyMonsterDamage(otherM, 0, false);
                }
              }
            }
          }
        }
      }

      // Monster Shock Status Timer
      if (m.shockTimer > 0) {
        m.shockTimer = Math.max(0.0, m.shockTimer - dt);
      }

      // Monster Poison DoT Ticking (Vile Cosmic Green)
      if (m.poisonTimer > 0) {
        m.poisonTimer = Math.max(0.0, m.poisonTimer - dt);
        m.poisonTickTimer += dt;
        if (m.poisonTickTimer >= 0.5) {
          m.poisonTickTimer = 0.0;
          const tickDmg = Math.max(1, Math.round(m.poisonDps * 0.5));
          m.hp = Math.max(0, m.hp - tickDmg);
          m.hitFlash = 0.12;

          const dnCosmic = this.damageNumberPool.get();
          dnCosmic.x = m.x + (Math.random() * 16 - 8);
          dnCosmic.y = m.y - 28;
          dnCosmic.amount = tickDmg;
          dnCosmic.color = '#c084fc'; // Cosmic Decay purple

          if (m.hp <= 0) {
            this.applyMonsterDamage(m, 0, false);
            continue;
          }
        }
      }

      // Monster Bleed DoT Ticking (Physical Crimson Red)
      if (m.bleedTimer > 0) {
        m.bleedTimer = Math.max(0.0, m.bleedTimer - dt);
        m.bleedTickTimer += dt;
        if (m.bleedTickTimer >= 0.5) {
          m.bleedTickTimer = 0.0;
          const tickDmg = Math.max(1, Math.round(m.bleedDps * 0.5));
          m.hp = Math.max(0, m.hp - tickDmg);
          m.hitFlash = 0.12;

          const dnBleed = this.damageNumberPool.get();
          dnBleed.x = m.x + (Math.random() * 16 - 8);
          dnBleed.y = m.y - 28;
          dnBleed.amount = tickDmg;
          dnBleed.color = '#ef4444'; // Bleed Crimson Red

          if (m.hp <= 0) {
            this.applyMonsterDamage(m, 0, false);
            continue;
          }
        }
      }

      // If monster is hurt, process hurt animation timer
      if (m.state === 'Hurt') {
        m.hurtTimer -= dt;
        m.animTimer += dt * 8;
        if (m.hurtTimer <= 0) {
          m.state = 'Idle';
        }
        continue;
      }

      const dx = this.player.x - m.x;
      const dy = this.player.y - m.y;
      const dist = Math.hypot(dx, dy);
      m.facingLeft = dx < 0;

      if (dist > 45 && dist < 420) {
        const stepDist = m.speed * dt;
        const normDx = dx / dist;
        const normDy = dy / dist;
        const mRadius = m.isMiniBoss ? 12.0 : 8.0;

        // All monsters ignore small props (trees, rocks, destructibles) but respect walls and deep water
        const directDist = Math.max(stepDist * 2.0, mRadius + 14.0);
        const isDirectBlocked = !mapEngine.isWalkable(m.x + normDx * directDist, m.y + normDy * directDist, mRadius, true);
        m.lastProbeBlocked = isDirectBlocked;

        let moveDirX = normDx;
        let moveDirY = normDy;

        // Grid BFS Pathfinding routing for all monsters (ignores small props, navigates around solid walls/water)
        m.pathRecalcTimer -= dt;

        // Recalculate path periodically or if path is exhausted or blocked by a wall
        if (m.pathRecalcTimer <= 0 || m.pathIndex >= m.pathLength || m.stuckTimer > 0.15) {
          m.pathRecalcTimer = 0.25; // 4Hz refresh rate (lightweight Zero-GC)
          m.pathLength = mapEngine.findPath(m.x, m.y, this.player.x, this.player.y, m.pathX, m.pathY, 32, true);
          m.pathIndex = 0;
        }

        // Advance along waypoints
        if (m.pathIndex < m.pathLength) {
          let wpX = m.pathX[m.pathIndex];
          let wpY = m.pathY[m.pathIndex];
          let wpDist = Math.hypot(wpX - m.x, wpY - m.y);

          // If arrived within 10px of waypoint and not the final player destination, advance to next
          if (wpDist < 10.0 && m.pathIndex < m.pathLength - 1) {
            m.pathIndex++;
            wpX = m.pathX[m.pathIndex];
            wpY = m.pathY[m.pathIndex];
            wpDist = Math.hypot(wpX - m.x, wpY - m.y);
          }

          if (wpDist > 0.001) {
            moveDirX = (wpX - m.x) / wpDist;
            moveDirY = (wpY - m.y) / wpDist;
          }
        }

        m.lastMoveDirX = moveDirX;
        m.lastMoveDirY = moveDirY;

        let moved = false;
        const targetStepX = moveDirX * stepDist;
        const targetStepY = moveDirY * stepDist;

        // 1. Try full composite diagonal step (ignoring small props)
        if (mapEngine.isWalkable(m.x + targetStepX, m.y + targetStepY, mRadius, true)) {
          m.x += targetStepX;
          m.y += targetStepY;
          moved = true;
        } else {
          // 2. Axis-separated movement sliding if composite hit corner
          if (mapEngine.isWalkable(m.x + targetStepX, m.y, mRadius, true)) {
            m.x += targetStepX;
            moved = true;
          }
          if (mapEngine.isWalkable(m.x, m.y + targetStepY, mRadius, true)) {
            m.y += targetStepY;
            moved = true;
          }
        }

        // Unstuck Accumulator & Self-Dislodging
        if (!moved) {
          m.stuckTimer += dt;
          if (m.stuckTimer >= 0.25 && (m.unstuckDirX === 0 && m.unstuckDirY === 0)) {
            // Pick an unstuck lateral vector
            const side = Math.random() < 0.5 ? 1 : -1;
            m.unstuckDirX = -normDy * side;
            m.unstuckDirY = normDx * side;
          }

          // If completely trapped or spawned inside a solid wall for >= 1.0 second
          if (m.stuckTimer >= 1.0) {
            const safeSpot = mapEngine.findSafeSpawnTile(m.x, m.y, mRadius, true);
            m.x = safeSpot.x;
            m.y = safeSpot.y;
            m.stuckTimer = 0.0;
            m.unstuckDirX = 0.0;
            m.unstuckDirY = 0.0;
          }
        } else {
          // Progress was made, dissipate stuck accumulator smoothly
          m.stuckTimer = Math.max(0.0, m.stuckTimer - dt * 2.5);
          if (m.stuckTimer <= 0.02) {
            m.unstuckDirX = 0.0;
            m.unstuckDirY = 0.0;
          }
        }

        m.x = Math.max(mRadius + 1.0, Math.min(this.mapWidth - mRadius - 1.0, m.x));
        m.y = Math.max(mRadius + 1.0, Math.min(this.mapHeight - mRadius - 1.0, m.y));
        m.state = 'Walk';
      } else if (dist <= 45) {
        if (!m.state.startsWith('Attack')) {
          m.state = `Attack0${m.attackVariant || 1}` as 'Attack01' | 'Attack02' | 'Attack03';
          m.animTimer = 0;
        }
        m.attackCooldown -= dt;
        if (m.attackCooldown <= 0) {
          m.attackCooldown = 1.0;
          m.attackVariant = m.attackVariant === 1 ? 2 : 1;
          m.state = `Attack0${m.attackVariant}` as 'Attack01' | 'Attack02' | 'Attack03';
          m.animTimer = 0;

          const rawDmg = m.damage * (0.85 + Math.random() * 0.30);
          
          // Check player dodge chance (Acrobatics Keystone & passive dodge)
          if (Math.random() * 100.0 < (this.player.dodgeChance || 0)) {
            audio.play('arrow_shot', 0.6, 0.15); // Agile whoosh evasion sound
            const dnDodge = this.damageNumberPool.get();
            dnDodge.x = this.player.x;
            dnDodge.y = this.player.y - 30;
            dnDodge.amount = 0;
            dnDodge.text = 'DODGE';
            dnDodge.color = '#38bdf8'; // Cyan "DODGE"
          } else if (Math.random() * 100.0 < (this.player.blockChance || 0)) {
            // Check player block chance
            audio.play('blunt_hit', 0.8, 0.1);
            const dnBlock = this.damageNumberPool.get();
            dnBlock.x = this.player.x;
            dnBlock.y = this.player.y - 30;
            dnBlock.amount = 0;
            dnBlock.text = 'BLOCK';
            dnBlock.color = '#60a5fa'; // Blue "BLOCK"
          } else {
            const pMit = (this.player.physMitigation || 0) / 100.0;
            const finalDmg = this.isGodMode ? 0 : Math.max(1, Math.round(rawDmg * (1.0 - pMit)));
            if (!this.isGodMode) {
              // Reset Energy Shield recharge delay upon taking damage (only if ES protects Life)
              if (!this.player.hasEldritchBattery) {
                this.player.esRechargeTimer = this.player.esRechargeDelay;
              }

              // Energy Shield absorbs damage before Life (Unless Eldritch Battery is active, in which case ES protects Mana)
              if (!this.player.hasEldritchBattery && this.player.energyShield > 0) {
                const esDmg = Math.min(this.player.energyShield, finalDmg);
                this.player.energyShield -= esDmg;
                const remainingDmg = finalDmg - esDmg;
                if (remainingDmg > 0) {
                  this.player.hp = Math.max(0, this.player.hp - remainingDmg);
                }
              } else {
                this.player.hp = Math.max(0, this.player.hp - finalDmg);
              }
            }

            // Vampiric affix: heals monster for 25% of final damage
            if (m.affixes.includes('vampiric')) {
              const heal = Math.max(1, Math.round(finalDmg * 0.25));
              m.hp = Math.min(m.maxHp, m.hp + heal);
              const dnHeal = this.damageNumberPool.get();
              dnHeal.x = m.x;
              dnHeal.y = m.y - 25;
              dnHeal.amount = heal;
              dnHeal.color = '#22c55e'; // Green heal
            }

            // Frostbind affix: slows player by 35% for 2.5s
            if (m.affixes.includes('frostbind')) {
              this.playerChillTimer = 2.5;
            }

            if (this.player.hp <= 0) {
              this.player.hp = 0;
              this.player.state = 'Death';
              this.player.deathTimer = 1.2;
              this.player.animTimer = 0;
              audio.play('player_hurt', 0.9, 0.05);
            } else {
              if (!this.player.state.startsWith('Attack')) {
                this.player.state = 'Hurt';
                this.player.hurtTimer = 0.25;
                this.player.animTimer = 0;
              }
              audio.play('player_hurt', 0.7, 0.08);
            }

            const dn = this.damageNumberPool.get();
            dn.x = this.player.x + (Math.random() * 20 - 10);
            dn.y = this.player.y - 25;
            dn.amount = finalDmg;
            dn.color = '#ff3333';
          }
        }
      } else {
        m.state = 'Idle';
      }
      m.animTimer += dt * 8;
    }
  } else {
    // Non-host peers advance animation timer for visual smoothing
    for (let i = 0; i < this.monsterPool.count; i++) {
      const m = this.monsterPool.getActive(i);
      if (m.hitFlash > 0) m.hitFlash -= dt;
      m.animTimer += dt * 8;
    }
  }

    for (let i = this.damageNumberPool.count - 1; i >= 0; i--) {
      const dn = this.damageNumberPool.getActive(i);
      dn.lifeTime += dt;
      dn.y -= dt * 25;
      if (dn.lifeTime >= 0.8) this.damageNumberPool.release(i);
    }

    // -------------------------------------------------------------
    // 3. PROJECTILE TICK ENGINE (Deterministic ballistic motion & collision)
    // -------------------------------------------------------------
    for (let i = this.projectilePool.count - 1; i >= 0; i--) {
      const p = this.projectilePool.getActive(i);
      const stepX = p.vx * dt;
      const stepY = p.vy * dt;
      p.x += stepX;
      p.y += stepY;
      p.distanceTraveled += Math.hypot(stepX, stepY);
      p.animTimer += dt * (p.skillDef?.fps || 12);

      // Check collision with living monsters
      let hasHit = false;
      for (let mIdx = 0; mIdx < this.monsterPool.count; mIdx++) {
        const m = this.monsterPool.getActive(mIdx);
        if (m.state === 'Death' || m.hp <= 0) continue;
        const dist = Math.hypot(m.x - p.x, m.y - p.y);
        if (dist <= 30.0 * (m.scale || 1.0)) {
          let hitDmg = p.damage;

          // Point Blank Keystone: Projectiles deal up to +30% More Damage at close range, diminishing with distance traveled
          if (this.passiveTree.getTotalPassiveStats()['pointBlankMax']) {
            const d = p.distanceTraveled;
            let pbMult = 1.0;
            if (d <= 120.0) {
              pbMult = 1.30;
            } else if (d <= 280.0) {
              // Linear drop from +30% at 120px to 0% at 280px
              const t = (d - 120.0) / 160.0;
              pbMult = 1.30 - (0.30 * t);
            } else {
              // Linear penalty from 0% at 280px to -30% at max range (400px+)
              const t = Math.min(1.0, (d - 280.0) / 140.0);
              pbMult = 1.0 - (0.30 * t);
            }
            hitDmg = Math.max(1.0, hitDmg * pbMult);
          }

          this.applyMonsterDamage(m, hitDmg, p.isCrit, p.skillDef!);
          hasHit = true;
          if (p.pierceRemaining > 0) {
            p.pierceRemaining--;
          } else {
            break;
          }
        }
      }

      const hitSolidObstacle = mapEngine.blocksProjectiles(p.x, p.y);

      if ((hasHit && p.pierceRemaining <= 0) || hitSolidObstacle || p.distanceTraveled >= p.maxRange || p.x < 0 || p.x > this.mapWidth || p.y < 0 || p.y > this.mapHeight) {
        this.projectilePool.release(i);
      }
    }

    // -------------------------------------------------------------
    // 4. ACTIVE SKILL EFFECT TICK ENGINE (Auras, ground DoTs, totems, clone)
    // -------------------------------------------------------------
    for (let i = this.skillEffectPool.count - 1; i >= 0; i--) {
      const fx = this.skillEffectPool.getActive(i);
      fx.duration -= dt;
      fx.animTimer += dt * (fx.skillDef?.fps || 12);

      if (fx.followPlayer) {
        fx.x = this.player.x;
        fx.y = this.player.y;
      }

      // Continuous ticking damage (DoT ground, Whirlwind, Totem)
      if (fx.tickRate > 0) {
        fx.tickTimer += dt;
        if (fx.tickTimer >= fx.tickRate) {
          fx.tickTimer = 0.0;
          this.dealAreaDamage(fx.x, fx.y, fx.radius, fx.damage, fx.isCrit, fx.skillDef!);
        }
      }

      if (fx.duration <= 0) {
        this.skillEffectPool.release(i);
      }
    }

    // Victory Banner Timer
    if (this.victoryBannerTimer > 0) {
      this.victoryBannerTimer = Math.max(0, this.victoryBannerTimer - dt);
    }

    // Multiplayer Real-Time Sync (20 ticks per second: Unreliable DataChannel stream)
    this.networkSyncTimer += dt;
    if (this.networkSyncTimer >= 0.05) {
      this.networkSyncTimer = 0.0;
      const p2p = MultiplayerP2PManager.getInstance();
      if (p2p.roomId) {
        const activeChar = this.accountSaveData?.characters.find(c => c.id === this.activeCharacterId);
        p2p.broadcastPacket({
          type: 'player_sync',
          player: {
            id: p2p.localPeerId,
            name: activeChar?.name || 'Hero',
            classIndex: this.selectedClassIndex,
            level: this.player.level,
            x: Math.round(this.player.x),
            y: Math.round(this.player.y),
            hp: Math.round(this.player.hp),
            maxHp: Math.round(this.player.maxHp),
            facingLeft: this.player.facingLeft,
            state: this.player.state,
            animTimer: this.player.animTimer,
            zoneId: this.currentZone.id
          }
        });

        // Synchronize active monsters:
        // Host broadcasts, OR client broadcasts if host is in another zone (so when host arrives, host adopts current state)
        const hostPeer = p2p.remotePlayers.get(p2p.hostPeerId);
        const isInstanceMaster = p2p.isHost || (hostPeer && hostPeer.zoneId !== this.currentZone.id);

        if (isInstanceMaster && this.monsterPool.count > 0 && !this.currentZone.isTown) {
          const syncList: PeerMonsterState[] = [];
          for (let mIdx = 0; mIdx < this.monsterPool.count; mIdx++) {
            const m = this.monsterPool.getActive(mIdx);
            syncList.push({
              idx: mIdx,
              id: m.id,
              name: m.name,
              prefix: m.animPrefix,
              tier: m.tier,
              x: Math.round(m.x),
              y: Math.round(m.y),
              hp: Math.round(m.hp),
              maxHp: Math.round(m.maxHp),
              barrierHp: m.barrierHp,
              maxBarrierHp: m.maxBarrierHp,
              scale: m.scale,
              state: m.state,
              facingLeft: m.facingLeft,
              affixes: m.affixes,
              isMiniBoss: m.isMiniBoss,
              isBoss: m.isBoss
            });
          }
          p2p.broadcastPacket({
            type: 'monster_sync',
            monsters: syncList,
            act: this.currentZone.act || 1,
            zoneId: this.currentZone.id
          });
        }
      }
    }

    // Update clamped camera position
    this.updateCamera();
  }

  private updateLoadingScreen(dt: number) {
    // 1. Loading icon animation (144x16 => 9 frames of 16x16)
    this.loadingIconTimer += dt;
    if (this.loadingIconTimer >= 0.08) {
      this.loadingIconTimer = 0;
      this.loadingIconFrame = (this.loadingIconFrame + 1) % 9;
    }

    // 2. Loading state machine
    if (this.loadingState === 'fade_in') {
      this.loadingFadeAlpha += dt * 3.5;
      if (this.loadingFadeAlpha >= 1.0) {
        this.loadingFadeAlpha = 1.0;
        this.loadingState = 'loading';

        // Apply callback and view transitions behind the completely black screen
        if (this.loadingCallback) {
          try {
            this.loadingCallback();
          } catch (err) {
            console.error('Error during loading callback:', err);
          }
          this.loadingCallback = null;
        }

        if (this.loadingPendingZoneId) {
          this.applyZoneTransfer(this.loadingPendingZoneId);
          this.loadingPendingZoneId = null;
          this.activeView = 'game';
        } else if (this.loadingTargetView) {
          this.activeView = this.loadingTargetView;
          this.loadingTargetView = null;
        }
      }
    } else if (this.loadingState === 'loading') {
      this.loadingTimer += dt;
      this.loadingProgress = Math.min(this.loadingTimer / this.loadingDuration, 1.0);

      if (this.loadingTimer >= this.loadingDuration) {
        // Cut the loading screen directly, and transition into the fading black curtain plane
        this.loadingState = 'fade_out';
        this.loadingFadeAlpha = 1.0; // Start dark curtain plane fully opaque
      }
    } else if (this.loadingState === 'fade_out') {
      // Fade out ONLY the dark plane over the newly loaded area (~1.0s)
      this.loadingFadeAlpha -= dt * 1.0;
      if (this.loadingFadeAlpha <= 0) {
        this.loadingFadeAlpha = 0;
        this.isLoadingScreen = false;
      }
    }
  }

  private drawLoadingScreen() {
    this.ctx.save();

    // If we reached the fade_out stage, the loading screen is closed and we ONLY draw the fading black plane
    if (this.loadingState === 'fade_out') {
      this.ctx.globalAlpha = Math.max(0, Math.min(1, this.loadingFadeAlpha));
      this.ctx.fillStyle = '#050204';
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      this.ctx.restore();
      return;
    }

    // Otherwise (fade_in and loading), render the full solid loading screen
    this.ctx.globalAlpha = Math.max(0, Math.min(1, this.loadingFadeAlpha));

    // 1. Static dark background (Image asset if loaded, or fallback solid color #190100)
    const bgTex = this.textures.get('loading_bg_act1');
    if (bgTex) {
      this.ctx.drawImage(bgTex, 0, 0, this.canvas.width, this.canvas.height);
    } else {
      this.ctx.fillStyle = '#190100';
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    // 2. Central Title (flat pixel art font)
    this.ctx.textAlign = 'center';
    this.ctx.font = this.getFont(24);
    this.ctx.fillStyle = '#e2e8f0';
    this.ctx.fillText('MYRIAD TALES', this.canvas.width / 2, 220);

    // 3. Tips & Lore (Dead Center of the screen)
    const tip = this.loadingTips[this.loadingTipIndex];
    if (tip) {
      const tipCenterY = 510;

      // Tip Header
      this.ctx.font = this.getFont(10);
      this.ctx.fillStyle = '#fbbf24';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(`DICA: ${tip.title}`, this.canvas.width / 2, tipCenterY);

      // Tip Description
      this.ctx.font = this.getFont(8);
      this.ctx.fillStyle = '#cbd5e1';
      this.ctx.fillText(tip.text, this.canvas.width / 2, tipCenterY + 36);
    }

    // 4. Progress Bar (Bottom Center - Vertically aligned with loading icon)
    const barWidth = 640;
    const barHeight = 24;
    const barX = (this.canvas.width - barWidth) / 2;
    const barY = 994; // Center Y is 994 + 12 = 1006

    // Background slot
    this.ctx.fillStyle = '#0a0000';
    this.ctx.fillRect(barX, barY, barWidth, barHeight);

    // Progress Fill (Solid #750601 flat tone)
    const fillWidth = Math.max(0, Math.min(barWidth, barWidth * this.loadingProgress));
    if (fillWidth > 0) {
      this.ctx.fillStyle = '#750601';
      this.ctx.fillRect(barX + 2, barY + 2, fillWidth - 4, barHeight - 4);
    }

    // Progress Bar Frame Art (Image asset or fallback rectangle #470400)
    const barFrameTex = this.textures.get('loading_bar_frame');
    if (barFrameTex) {
      this.ctx.drawImage(barFrameTex, barX, barY, barWidth, barHeight);
    } else {
      this.ctx.strokeStyle = '#470400';
      this.ctx.lineWidth = 2;
      this.ctx.strokeRect(barX, barY, barWidth, barHeight);
    }

    // Percentage Text
    this.ctx.font = this.getFont(8);
    this.ctx.fillStyle = '#e2e8f0';
    this.ctx.textAlign = 'center';
    const percentStr = `${Math.floor(this.loadingProgress * 100)}%`;
    this.ctx.fillText(percentStr, this.canvas.width / 2, barY + barHeight / 2 + 4);

    // 5. Animated Loading Icon (Bottom Right corner)
    const iconTex = this.textures.get('loading_icon');
    if (iconTex) {
      const scale = 3.0; // Scale 16x16 to 48x48
      const drawW = 16 * scale;
      const drawH = 16 * scale;
      const iconX = this.canvas.width - drawW - 60;
      const iconY = this.canvas.height - drawH - 50; // Y = 982 to 1030

      this.ctx.imageSmoothingEnabled = false;
      this.ctx.drawImage(
        iconTex,
        this.loadingIconFrame * 16,
        0,
        16,
        16,
        iconX,
        iconY,
        drawW,
        drawH
      );
    }

    this.ctx.restore();
  }

  // -------------------------------------------------------------
  // SPRITE TINTING UTILITY (Zero-GC Offscreen Masking)
  // -------------------------------------------------------------
  // Can be used anywhere for red hurt flashes, frozen icy tints, poisonous green auras, etc.
  public drawTintedSprite(
    destCtx: CanvasRenderingContext2D,
    image: HTMLImageElement | HTMLCanvasElement,
    sx: number, sy: number, sw: number, sh: number,
    dx: number, dy: number, dw: number, dh: number,
    color: string,
    alpha: number
  ) {
    if (alpha <= 0.0) return;
    if (this.tintCanvas.width < sw || this.tintCanvas.height < sh) {
      this.tintCanvas.width = Math.max(this.tintCanvas.width, sw);
      this.tintCanvas.height = Math.max(this.tintCanvas.height, sh);
      this.tintCtx.imageSmoothingEnabled = false;
    }
    this.tintCtx.clearRect(0, 0, sw, sh);
    // 1. Draw source frame
    this.tintCtx.drawImage(image, sx, sy, sw, sh, 0, 0, sw, sh);
    // 2. Composite tint color strictly over non-transparent silhouette pixels
    this.tintCtx.globalCompositeOperation = 'source-in';
    this.tintCtx.fillStyle = color;
    this.tintCtx.fillRect(0, 0, sw, sh);
    this.tintCtx.globalCompositeOperation = 'source-over';
    // 3. Render tinted silhouette to target canvas with desired opacity
    destCtx.save();
    destCtx.globalAlpha = alpha;
    destCtx.drawImage(this.tintCanvas, 0, 0, sw, sh, dx, dy, dw, dh);
    destCtx.restore();
  }

  private draw() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    if (this.activeView === 'title') {
      this.drawTitleScreen();
      if (this.isLoadingScreen) this.drawLoadingScreen();
      return;
    }

    if (this.activeView === 'character_select') {
      this.drawCharacterSelectScreen();
      if (this.isLoadingScreen) this.drawLoadingScreen();
      return;
    }

    if (this.activeView === 'character_create') {
      this.drawCharacterCreateScreen();
      if (this.isLoadingScreen) this.drawLoadingScreen();
      return;
    }

    if (this.activeView === 'lobby') {
      this.drawLobbyScreen();
      if (this.isLoadingScreen) this.drawLoadingScreen();
      return;
    }

    if (this.activeView === 'tree') {
      this.passiveTree.fontScale = this.fontScale;
      const node = this.passiveTree.getNodeAt(this.mouseX, this.mouseY, this.canvas.width, this.canvas.height);
      this.passiveTree.draw(this.ctx, this.canvas.width, this.canvas.height, node?.id, this.mouseX, this.mouseY, this.isMouseDown);
      // Persistent Header Navigation Bar on top
      this.drawHUD();
      if (this.isLoadingScreen) this.drawLoadingScreen();
      return;
    }

    if (this.activeView === 'ascendancy') {
      this.drawAscendancyScreen();
      this.drawHUD();
      if (this.resetDestinyModalOpen) {
        this.drawResetDestinyConfirmationModal();
      }
      if (this.isLoadingScreen) this.drawLoadingScreen();
      return;
    }

    if (this.activeView === 'map') {
      this.worldMap.fontScale = this.fontScale;
      const wp = this.worldMap.getWaypointAt(this.mouseX, this.mouseY);
      this.worldMap.draw(this.ctx, this.canvas.width, this.canvas.height, wp?.id, this.mouseX, this.mouseY, this.isMouseDown);
      this.drawHUD();
      if (this.isLoadingScreen) this.drawLoadingScreen();
      return;
    }

    if (this.activeView === 'settings') {
      this.drawSettingsScreen();
      if (this.authenticatedUser) {
        this.drawHUD();
      }
      if (this.isLoadingScreen) this.drawLoadingScreen();
      return;
    }

    if (this.activeView === 'spellbook') {
      this.drawSpellbookScreen();
      this.drawHUD();
      this.drawSpellbookOverlay();
      if (this.isLoadingScreen) this.drawLoadingScreen();
      return;
    }

    // -------------------------------------------------------------
    // GAMEPLAY WORLD RENDERING (Camera Anchored and Clamped to Map)
    // -------------------------------------------------------------
    this.updateCamera();

    this.ctx.save();
    // Center camera viewport on clamped world position
    const screenCenterX = this.canvas.width / 2;
    const screenCenterY = this.canvas.height / 2;
    this.ctx.translate(screenCenterX, screenCenterY);
    this.ctx.scale(this.cameraZoom, this.cameraZoom);
    this.ctx.translate(-Math.round(this.cameraX), -Math.round(this.cameraY));
    this.ctx.imageSmoothingEnabled = false;

    // 1. Draw Procedural Dungeon Floor Tiles with Strict Camera Culling
    const mapEngine = ProceduralMapEngine.getInstance();
    const halfViewW = (screenCenterX / this.cameraZoom) + 32;
    const halfViewH = (screenCenterY / this.cameraZoom) + 32;

    mapEngine.renderFloors(this.ctx, this.cameraX, this.cameraY, halfViewW, halfViewH);

    // 1b. Draw Click-to-Move Ground Yellow Dot Marker
    if (this.targetMovePos && this.moveIndicatorTimer > 0) {
      const alpha = Math.max(0, this.moveIndicatorTimer / 0.4);
      this.ctx.save();
      this.ctx.fillStyle = `rgba(250, 204, 21, ${alpha})`;
      this.ctx.beginPath();
      this.ctx.arc(this.targetMovePos.x, this.targetMovePos.y, 4, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.restore();
    }

    // 2. Populate Visible Props & Walls for Depth Sorting (Zero GC Allocations)
    mapEngine.populateVisibleProps(this.cameraX, this.cameraY, halfViewW, halfViewH);

    // 3. Y-Sorting: Build render list for depth sorting (Props, Hero, Monsters, Town NPCs) without dynamic allocations
    this.ySortList.length = 0;

    // Add Visible Procedural Props and Walls
    for (let pIdx = 0; pIdx < mapEngine.propRenderList.length; pIdx++) {
      const prop = mapEngine.propRenderList[pIdx];
      this.ySortList.push({
        type: 'prop',
        y: prop.sortY,
        index: pIdx,
        gx: prop.gx,
        gy: prop.gy,
        propTex: prop.tex
      });
    }

    // Add active monsters
    for (let i = 0; i < this.monsterPool.count; i++) {
      const m = this.monsterPool.getActive(i);
      this.ySortList.push({ type: 'monster', y: m.y, index: i });
    }

    // Add Town NPCs if in a safe town
    if (this.currentZone.isTown) {
      for (let i = 0; i < this.activeTownNPCs.length; i++) {
        const npc = this.activeTownNPCs[i];
        this.ySortList.push({ type: 'npc', y: npc.y, index: i });
      }
    }

    // Add Hero
    this.ySortList.push({ type: 'hero', y: this.player.y, index: 0 });

    // Add Remote Multiplayer Peers (Only render peers present in the same zone/instance)
    for (const [peerId, peer] of MultiplayerP2PManager.getInstance().remotePlayers) {
      if (!peer.zoneId || peer.zoneId === this.currentZone.id) {
        this.ySortList.push({ type: 'peer', y: peer.y, index: 0, peerKey: peerId });
      }
    }

    // Sort by Y ascending (entities higher up are drawn first, lower down are drawn in front)
    this.ySortList.sort((a, b) => a.y - b.y);

    // 4. Render Entities in depth order
    for (let idx = 0; idx < this.ySortList.length; idx++) {
      const item = this.ySortList[idx];

      if (item.type === 'hero') {
        // Draw Hero
        const currentClassId = (this.characterClasses[this.selectedClassIndex]?.id || 'warrior').toLowerCase();
        const classHeroKey = `${currentClassId}_${this.player.state.toLowerCase()}`;
        const heroTex = this.textures.get(classHeroKey) 
          || this.textures.get(`${currentClassId}_idle`)
          || this.textures.get(`hero_${this.player.state.toLowerCase()}`)
          || this.textures.get('hero_idle');

        if (heroTex) {

          const heroFrameSize = heroTex.height;
          const totalFrames = this.textureValidFrames.get(classHeroKey) 
            || Math.max(1, Math.floor(heroTex.width / heroFrameSize));
          const currentFrame = this.player.state === 'Death'
            ? Math.min(totalFrames - 1, Math.floor(this.player.animTimer))
            : Math.floor(this.player.animTimer) % totalFrames;

          this.ctx.save();
          this.ctx.translate(this.player.x, this.player.y);
          if (this.player.facingLeft) this.ctx.scale(-1, 1);
          this.ctx.drawImage(heroTex, currentFrame * heroFrameSize, 0, heroFrameSize, heroFrameSize, -40, -48, 80, 80);
          this.ctx.restore();

          // Soul Reaper: Subtle tiny dust particles contouring closely around the player
          if (this.soulReaperStacks > 0 && this.player.state !== 'Death') {
            const stacks = this.soulReaperStacks;
            const heroCenterY = this.player.y - 14.0;
            const now = performance.now() * 0.001;

            this.ctx.save();
            for (let sIdx = 0; sIdx < stacks; sIdx++) {
              // Close contour radius around player sprite (20px horizontal, 26px vertical)
              const baseAngle = this.soulOrbitAngle + (sIdx * (Math.PI * 2 / stacks));
              const radiusX = 18.0 + Math.sin(now * 2.0 + sIdx) * 2.0;
              const radiusY = 22.0 + Math.cos(now * 2.0 + sIdx) * 2.5;
              const particleX = Math.round(this.player.x + Math.cos(baseAngle) * radiusX);
              const particleY = Math.round(heroCenterY + Math.sin(baseAngle) * radiusY);

              // 1. Tiny blood-red / crimson soul aura (3px)
              this.ctx.fillStyle = 'rgba(239, 68, 68, 0.65)'; // Vivid crimson red
              this.ctx.fillRect(particleX - 1.5, particleY - 1.5, 3.0, 3.0);

              // 2. Crisp tiny 1x1 glowing white soul speck in center
              this.ctx.fillStyle = '#ffffff';
              this.ctx.fillRect(particleX, particleY, 1.2, 1.2);
            }
            this.ctx.restore();
          }

          // Draw subtle "[F] INTERACT" text above player head when near an NPC in town
          if (this.currentZone.isTown && this.nearbyInteractNPC && !this.activeNPCBubble) {
            this.ctx.save();
            this.ctx.font = this.getFont(6);
            this.ctx.textAlign = 'center';

            const promptText = '[F] INTERACT';
            const textY = Math.round(this.player.y - 48);

            // Subtle drop shadow
            this.ctx.fillStyle = '#000000';
            this.ctx.fillText(promptText, this.player.x + 1, textY + 1);

            // Warm gold text
            this.ctx.fillStyle = '#fef08a';
            this.ctx.fillText(promptText, this.player.x, textY);
            this.ctx.restore();
          }
        }
      } else if (item.type === 'npc') {
        // Draw Town NPC (supports both animated spritesheet or static 32x32)
        const npc = this.activeTownNPCs[item.index];
        if (npc) {
          const npcTex = this.textures.get(npc.textureKey);
          if (npcTex) {
            this.ctx.save();
            this.ctx.translate(npc.x, npc.y);
            const isSpritesheet = npcTex.width > npcTex.height;
            if (isSpritesheet) {
              const frameH = npcTex.height;
              const frameW = frameH;
              const totalFrames = Math.max(1, Math.floor(npcTex.width / frameW));
              const currentFrame = Math.floor(this.player.animTimer) % totalFrames;
              if (frameH <= 32) {
                // 32x32 frame spritesheet (192x32): 1:1 scale grounded at feet (-16, -26, 32, 32) matching hero height
                this.ctx.drawImage(npcTex, currentFrame * frameW, 0, frameW, frameH, -16, -26, 32, 32);
              } else {
                // 100x100 frame spritesheet (600x100): 0.8x scale (-40, -48, 80, 80)
                this.ctx.drawImage(npcTex, currentFrame * frameW, 0, frameW, frameH, -40, -48, 80, 80);
              }
            } else {
              // Draw static 32x32 pixel art sprite directly at 1:1 scale
              this.ctx.drawImage(npcTex, 0, 0, npcTex.width, npcTex.height, -16, -26, 32, 32);
            }
            this.ctx.restore();

            // Nameplate (Clean name with font matching Dummie, positioned just above head)
            const isSmallSprite = !isSpritesheet || npcTex.height <= 32;
            const nameY = npc.y - (isSmallSprite ? 28.0 : 38.0);
            this.ctx.save();
            this.ctx.font = this.getFont(4.0);
            this.ctx.textAlign = 'center';
            // Subtle drop shadow
            this.ctx.fillStyle = '#000000';
            this.ctx.fillText(npc.name.toUpperCase(), npc.x + 0.8, nameY + 0.8);
            this.ctx.fillStyle = '#fbbf24'; // Warm gold for NPC names
            this.ctx.fillText(npc.name.toUpperCase(), npc.x, nameY);
            this.ctx.restore();
          }
        }
      } else if (item.type === 'peer') {
        // Draw Remote Multiplayer Peer Hero
        const peer = item.peerKey ? MultiplayerP2PManager.getInstance().remotePlayers.get(item.peerKey) : null;
        if (peer) {
          const peerClassId = (this.characterClasses[peer.classIndex]?.id || 'warrior').toLowerCase();
          const peerStateKey = `${peerClassId}_${(peer.state || 'idle').toLowerCase()}`;
          const peerTex = this.textures.get(peerStateKey)
            || this.textures.get(`${peerClassId}_idle`)
            || this.textures.get('hero_idle');

          if (peerTex) {
            const frameSize = peerTex.height;
            const totalFrames = this.textureValidFrames.get(peerStateKey) || Math.max(1, Math.floor(peerTex.width / frameSize));
            const currentFrame = Math.floor(peer.animTimer || 0) % totalFrames;

            this.ctx.save();
            this.ctx.translate(peer.x, peer.y);
            if (peer.facingLeft) this.ctx.scale(-1, 1);
            this.ctx.drawImage(peerTex, currentFrame * frameSize, 0, frameSize, frameSize, -40, -48, 80, 80);
            this.ctx.restore();

            // Nameplate & Health Bar for Ally
            this.ctx.save();
            this.ctx.font = this.getFont(6);
            this.ctx.textAlign = 'center';
            this.ctx.fillStyle = '#000000';
            this.ctx.fillText(peer.name.toUpperCase(), peer.x + 1, peer.y - 48);
            this.ctx.fillStyle = '#67e8f9'; // Cyan for co-op allies
            this.ctx.fillText(peer.name.toUpperCase(), peer.x, peer.y - 49);

            // Health Bar
            const barW = 40;
            const barH = 4;
            const barY = peer.y - 44;
            this.ctx.fillStyle = '#0f172a';
            this.ctx.fillRect(peer.x - barW / 2, barY, barW, barH);
            this.ctx.fillStyle = '#4ade80';
            const allyHpW = Math.max(0, (barW * peer.hp) / (peer.maxHp || 1));
            this.ctx.fillRect(peer.x - barW / 2, barY, allyHpW, barH);
            this.ctx.restore();
          }
        }
      } else if (item.type === 'prop') {
        // Draw Procedural Prop or 2.5D Wall with 1px overlap to prevent seams between wall segments
        if (item.propTex && typeof item.gx === 'number' && typeof item.gy === 'number') {
          const worldX = item.gx * TILE_SIZE;
          const worldY = (item.gy + 1) * TILE_SIZE - item.propTex.height;
          this.ctx.drawImage(item.propTex, worldX, worldY, item.propTex.width + 1, item.propTex.height + 1);
        }
      } else {
        // Draw Monster
        const m = this.monsterPool.getActive(typeof item.index === 'number' ? item.index : 0);
        const scale = m.scale || 1.0;

        // Volatile explosion telegraph warning circle under dying monster
        if (m.state === 'Death' && m.affixes.includes('volatile') && !m.hasExploded) {
          const progress = 1.0 - Math.max(0, m.deathExplosionTimer / 1.2);
          this.ctx.save();
          this.ctx.beginPath();
          this.ctx.arc(m.x, m.y, m.deathExplosionRadius * progress, 0, Math.PI * 2);
          this.ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
          this.ctx.fill();
          this.ctx.beginPath();
          this.ctx.arc(m.x, m.y, m.deathExplosionRadius, 0, Math.PI * 2);
          this.ctx.strokeStyle = '#ef4444';
          this.ctx.lineWidth = 1.5;
          this.ctx.setLineDash([4, 4]);
          this.ctx.stroke();
          this.ctx.restore();
        }

        // Solar Corona Keystone: Blazing coronal aura radiating around ignited enemies
        if (m.burnTimer > 0 && m.state !== 'Death') {
          const passiveTotals = this.passiveTree.getTotalPassiveStats();
          if (passiveTotals['solarCoronaAura']) {
            const coronaTex = this.textures.get('skill_solar_corona');
            if (coronaTex && coronaTex.complete && coronaTex.naturalWidth > 0) {
              const frameSize = 64;
              const totalFrames = 6;
              const currentFrame = Math.floor(m.animTimer * 1.5) % totalFrames;
              // Fixed standard world radius (independent of monster scale)
              // Ready for future area of effect / radius modifiers
              const areaRadiusMult = 1.0 + (passiveTotals['areaRadius'] || 0.0);
              const coronaScale = 2.8 * areaRadiusMult;
              const drawW = frameSize * coronaScale;
              const drawH = frameSize * coronaScale;

              this.ctx.save();
              this.ctx.imageSmoothingEnabled = false;
              this.ctx.translate(m.x, m.y - 12);
              this.ctx.drawImage(
                coronaTex,
                currentFrame * frameSize, 0, frameSize, frameSize,
                -drawW / 2, -drawH / 2,
                drawW, drawH
              );
              this.ctx.restore();
            }
          }
        }


        const key = `${m.animPrefix}_${m.state.toLowerCase()}`;
        const tex = this.textures.get(key) || this.textures.get(`${m.animPrefix}_idle`);

        if (tex) {
          const frameSize = tex.height;
          const totalFrames = this.textureValidFrames.get(key)
            || Math.max(1, Math.floor(tex.width / frameSize));
          // If Death animation, freeze on the last frame once reached
          const currentFrame = m.state === 'Death' 
            ? Math.min(totalFrames - 1, Math.floor(m.animTimer)) 
            : Math.floor(m.animTimer) % totalFrames;
          const spriteSize = 72 * scale;
          const halfW = spriteSize / 2;
          const halfH = spriteSize * (42 / 72);

          this.ctx.save();
          // Dummie light hopping displacement when receiving damage
          const dummyHopY = (m.isDummy && m.hitFlash > 0) ? -Math.sin((m.hitFlash / 0.18) * Math.PI) * 4.0 : 0.0;
          this.ctx.translate(m.x, m.y + dummyHopY);
          if (m.facingLeft) this.ctx.scale(-1, 1);
          if (m.hitFlash > 0) this.ctx.globalAlpha = 0.65;

          this.ctx.drawImage(tex, currentFrame * frameSize, 0, frameSize, frameSize, -halfW, -halfH, spriteSize, spriteSize);

          // Dummie transparent red flash effect over sprite silhouette when hit
          if (m.isDummy && m.hitFlash > 0) {
            const tintAlpha = Math.min(0.60, (m.hitFlash / 0.18) * 0.60);
            this.drawTintedSprite(
              this.ctx,
              tex,
              currentFrame * frameSize, 0, frameSize, frameSize,
              -halfW, -halfH, spriteSize, spriteSize,
              '#ef4444',
              tintAlpha
            );
          }

          this.ctx.restore();

          // HP bar & Nameplate (only if monster is alive)
          if (m.state !== 'Death') {
            let barW = 48;
            let barH = 5;
            let barColor = '#ef4444';

            if (m.tier === 'boss') {
              barW = 100;
              barH = 9;
              barColor = '#dc2626';
            } else if (m.tier === 'miniboss') {
              barW = 80;
              barH = 7;
              barColor = '#a855f7';
            } else if (m.tier === 'elite') {
              barW = 64;
              barH = 6;
              barColor = '#eab308';
            } else if (m.tier === 'champion') {
              barW = 54;
              barH = 5;
              barColor = '#3b82f6';
            }

            const barY = m.isDummy 
              ? (m.y - 20.0) 
              : (m.y - halfH - (m.isMiniBoss ? 18 : (m.tier === 'elite' ? 14 : 9)));

            // Background bar
            this.ctx.fillStyle = '#1c1c1e';
            this.ctx.fillRect(m.x - barW / 2, barY, barW, barH);

            // HP fill
            this.ctx.fillStyle = barColor;
            const hpWidth = Math.max(0, (barW * m.hp) / m.maxHp);
            this.ctx.fillRect(m.x - barW / 2, barY, hpWidth, barH);

            // Elemental Barrier overlay
            if (m.barrierHp > 0) {
              const barrierW = (barW * m.barrierHp) / (m.maxBarrierHp || 1);
              this.ctx.fillStyle = '#38bdf8';
              this.ctx.fillRect(m.x - barW / 2, barY, barrierW, Math.max(2, Math.floor(barH / 2)));
            }

            // Stagger bar for boss
            if (m.isBoss) {
              const stagH = 3;
              const stagY = barY + barH + 2;
              this.ctx.fillStyle = '#0f172a';
              this.ctx.fillRect(m.x - barW / 2, stagY, barW, stagH);
              this.ctx.fillStyle = m.isStaggered ? '#f97316' : '#94a3b8';
              const stagFill = m.isStaggered ? (barW * (m.staggerTimer / 3.5)) : ((barW * m.staggerCurrent) / m.staggerMax);
              this.ctx.fillRect(m.x - barW / 2, stagY, stagFill, stagH);
            }

            // Rarity Skull Icon right below HP bar on the left edge
            if (m.tier !== 'common') {
              let skullKey = '';
              if (m.tier === 'champion') skullKey = 'tex_skull_champion';
              else if (m.tier === 'elite') skullKey = 'tex_skull_elite';
              else if (m.tier === 'miniboss') skullKey = 'tex_skull_miniboss';
              else if (m.tier === 'boss') skullKey = 'tex_skull_boss';

              if (skullKey) {
                const skullTex = this.textures.get(skullKey);
                if (skullTex && skullTex.complete && skullTex.naturalWidth > 0) {
                  const skullSize = (m.tier === 'boss' || m.tier === 'miniboss') ? 7.0 : 6.0;
                  const skullX = m.x - barW / 2.0;
                  const skullY = m.isBoss ? (barY + barH + 3.0) : (barY + barH + 1.5);
                  this.ctx.drawImage(skullTex, skullX, skullY, skullSize, skullSize);
                }
              }
            }

            // Title & Badges above bar
            if (m.isDummy) {
              this.ctx.save();
              this.ctx.font = this.getFont(4.0);
              this.ctx.textAlign = 'center';
              this.ctx.fillStyle = '#000000';
              this.ctx.fillText(m.name.toUpperCase(), m.x + 0.8, barY - 2.5);
              this.ctx.fillStyle = '#38bdf8';
              this.ctx.fillText(m.name.toUpperCase(), m.x, barY - 3.2);
              this.ctx.restore();
            } else if (m.tier !== 'common') {
              this.ctx.save();
              this.ctx.font = this.getFont(3.5);
              this.ctx.textAlign = 'center';

              let titleColor = '#e2e8f0';
              if (m.tier === 'boss') {
                titleColor = '#fca5a5';
              } else if (m.tier === 'miniboss') {
                titleColor = '#e9d5ff';
              } else if (m.tier === 'elite') {
                titleColor = '#fef08a';
              } else if (m.tier === 'champion') {
                titleColor = '#93c5fd';
              }

              // Text outline & fill (compact and crisp above HP bar)
              this.ctx.fillStyle = '#000000';
              this.ctx.fillText(m.name.toUpperCase(), m.x + 0.8, barY - 2.5);
              this.ctx.fillStyle = titleColor;
              this.ctx.fillText(m.name.toUpperCase(), m.x, barY - 3.2);

              // Affixes list badges
              if (m.affixes.length > 0) {
                const affixStr = m.affixes.map(a => a.toUpperCase()).join(' - ');
                this.ctx.font = this.getFont(3.2);
                this.ctx.fillStyle = '#000000';
                this.ctx.fillText(affixStr, m.x + 0.8, barY - 7.5);
                this.ctx.fillStyle = '#fde047';
                this.ctx.fillText(affixStr, m.x, barY - 8.2);
              }
              this.ctx.restore();
            }

            // Active Debuff Icons Row right above/below HP bar
            let iconOffset = (m.tier !== 'common') ? 9.0 : 0.0;
            if (m.burnTimer > 0) {
              const burnTex = this.textures.get('tex_debuff_burn');
              if (burnTex && burnTex.complete && burnTex.naturalWidth > 0) {
                this.ctx.drawImage(burnTex, m.x - barW / 2 + iconOffset, barY + barH + 1.5, 6.0, 6.0);
                iconOffset += 7.5;
              }
            }
            if (m.shockTimer > 0) {
              const shockTex = this.textures.get('tex_debuff_shock');
              if (shockTex && shockTex.complete && shockTex.naturalWidth > 0) {
                this.ctx.drawImage(shockTex, m.x - barW / 2 + iconOffset, barY + barH + 1.5, 6.0, 6.0);
                iconOffset += 7.5;
              }
            }
            if (m.poisonTimer > 0) {
              const poisonTex = this.textures.get('tex_debuff_poison');
              if (poisonTex && poisonTex.complete && poisonTex.naturalWidth > 0) {
                this.ctx.drawImage(poisonTex, m.x - barW / 2 + iconOffset, barY + barH + 1.5, 6.0, 6.0);
                iconOffset += 7.5;
              }
            }
            if (m.bleedTimer > 0) {
              const bleedTex = this.textures.get('tex_debuff_bleed');
              if (bleedTex && bleedTex.complete && bleedTex.naturalWidth > 0) {
                this.ctx.drawImage(bleedTex, m.x - barW / 2 + iconOffset, barY + barH + 1.5, 6.0, 6.0);
                iconOffset += 7.5;
              }
            }
          }
        }
      }
    }

    // 4a. DevTools Realtime Path & Avoidance Vectors (All Monsters)
    if (this.showMonsterPaths) {
      this.ctx.save();
      for (let i = 0; i < this.monsterPool.count; i++) {
        const m = this.monsterPool.getActive(i);
        if (!m || m.state === 'Death') continue;

        // 1. Multi-segment Calculated Path contouring obstacles (or dashed sightline if no path)
        if (m.pathLength > 0 && m.pathIndex < m.pathLength) {
          // Draw the true planned path route contouring around obstacles
          this.ctx.beginPath();
          this.ctx.setLineDash([]);
          this.ctx.lineWidth = 1.6;
          this.ctx.strokeStyle = m.lastProbeBlocked ? 'rgba(245, 158, 11, 0.85)' : 'rgba(56, 189, 248, 0.85)';
          this.ctx.moveTo(m.x, m.y);

          for (let p = m.pathIndex; p < m.pathLength; p++) {
            this.ctx.lineTo(m.pathX[p], m.pathY[p]);
          }
          this.ctx.stroke();

          // Draw small waypoint nodes along the planned route
          this.ctx.fillStyle = m.lastProbeBlocked ? '#fbbf24' : '#38bdf8';
          for (let p = m.pathIndex; p < m.pathLength; p++) {
            this.ctx.beginPath();
            this.ctx.arc(m.pathX[p], m.pathY[p], 2.0, 0, Math.PI * 2);
            this.ctx.fill();
          }

          // Optional dashed straight sightline to show deviation between line-of-sight and detour
          if (m.lastProbeBlocked) {
            this.ctx.beginPath();
            this.ctx.setLineDash([3, 4]);
            this.ctx.lineWidth = 0.9;
            this.ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
            this.ctx.moveTo(m.x, m.y);
            this.ctx.lineTo(this.player.x, this.player.y);
            this.ctx.stroke();
          }
        } else {
          // Fallback direct line if no path nodes
          this.ctx.beginPath();
          this.ctx.setLineDash([4, 4]);
          this.ctx.lineWidth = 1.2;
          this.ctx.strokeStyle = m.lastProbeBlocked ? 'rgba(239, 68, 68, 0.75)' : 'rgba(56, 189, 248, 0.65)';
          this.ctx.moveTo(m.x, m.y);
          this.ctx.lineTo(this.player.x, this.player.y);
          this.ctx.stroke();
        }

        // 2. Realtime steering/movement vector arrow (bright green)
        if (m.lastMoveDirX !== 0 || m.lastMoveDirY !== 0) {
          const steerLen = 28;
          const arrowX = m.x + m.lastMoveDirX * steerLen;
          const arrowY = m.y + m.lastMoveDirY * steerLen;

          this.ctx.beginPath();
          this.ctx.setLineDash([]);
          this.ctx.lineWidth = 2.0;
          this.ctx.strokeStyle = '#22c55e';
          this.ctx.moveTo(m.x, m.y);
          this.ctx.lineTo(arrowX, arrowY);
          this.ctx.stroke();

          // Arrowhead tip
          this.ctx.fillStyle = '#22c55e';
          this.ctx.beginPath();
          this.ctx.arc(arrowX, arrowY, 2.5, 0, Math.PI * 2);
          this.ctx.fill();
        }

        // 3. Collision circle around monster
        const mRad = m.isMiniBoss ? 12.0 : 8.0;
        this.ctx.beginPath();
        this.ctx.setLineDash([]);
        this.ctx.lineWidth = 1.0;
        this.ctx.strokeStyle = m.lastProbeBlocked ? '#f59e0b' : '#38bdf8';
        this.ctx.arc(m.x, m.y, mRad, 0, Math.PI * 2);
        this.ctx.stroke();
      }
      this.ctx.restore();
    }

    // 4b. Draw Skill Effects (Ground AoEs & Below Player Decals)
    for (let i = 0; i < this.skillEffectPool.count; i++) {
      const fx = this.skillEffectPool.getActive(i);
      if (fx.renderAbovePlayer || fx.isClone) continue; // Drawn later
      const texKey = `skill_${fx.skillId}`;
      const tex = this.textures.get(texKey);
      if (tex) {
        const frameSize = tex.height; // Exactly 64px
        const totalFrames = Math.max(1, Math.floor(tex.width / frameSize));
        const currentFrame = fx.isOneShotAnim 
          ? Math.min(totalFrames - 1, Math.floor(fx.animTimer))
          : Math.floor(fx.animTimer) % totalFrames;
        // Scale sprite dynamically if skill has an area radius modifier
        const baseRadius = fx.skillDef?.radius || (fx.skillId === 'thors_wrath_shockwave' ? 110.0 : 64.0);
        const radiusScale = (fx.radius > 0 && baseRadius > 0) ? (fx.radius / baseRadius) : 1.0;
        const drawSize = frameSize * radiusScale;
        this.ctx.save();
        this.ctx.translate(fx.x, fx.y + (fx.offsetY || 0));
        if (fx.facingLeft) {
          this.ctx.scale(-1, 1); // Flip horizontally ONLY for left/right
        }
        this.ctx.drawImage(tex, currentFrame * frameSize, 0, frameSize, frameSize, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
        this.ctx.restore();
      }
    }

    // 4d. Draw Self Buffs & Self AoEs strictly ABOVE the Player
    for (let i = 0; i < this.skillEffectPool.count; i++) {
      const fx = this.skillEffectPool.getActive(i);
      if (!fx.renderAbovePlayer) continue; // Strictly overlay above player
      const texKey = `skill_${fx.skillId}`;
      const tex = this.textures.get(texKey);
      if (tex) {
        const frameSize = tex.height; // Exactly 64px
        const totalFrames = Math.max(1, Math.floor(tex.width / frameSize));
        const currentFrame = fx.isOneShotAnim 
          ? Math.min(totalFrames - 1, Math.floor(fx.animTimer))
          : Math.floor(fx.animTimer) % totalFrames;
        const baseRadius = fx.skillDef?.radius || 64.0;
        const radiusScale = (fx.radius > 0 && baseRadius > 0) ? (fx.radius / baseRadius) : 1.0;
        const drawSize = frameSize * radiusScale;
        this.ctx.save();
        this.ctx.translate(fx.x, fx.y + (fx.offsetY || 0));
        if (fx.facingLeft) {
          this.ctx.scale(-1, 1); // Flip horizontally ONLY
        }
        this.ctx.drawImage(tex, currentFrame * frameSize, 0, frameSize, frameSize, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
        this.ctx.restore();
      }
    }

    // 4d-2. DevTools Skill AoE Visualizer: Renders true 16x16px tile footprint and dimension
    if (this.showSkillAoE) {
      this.ctx.save();
      const TILE = 16;
      for (let i = 0; i < this.skillEffectPool.count; i++) {
        const fx = this.skillEffectPool.getActive(i);
        if (!fx || fx.radius <= 0) continue;

        const rad = fx.radius;
        const radSq = rad * rad;
        const minTileX = Math.floor((fx.x - rad) / TILE);
        const maxTileX = Math.floor((fx.x + rad) / TILE);
        const minTileY = Math.floor((fx.y - rad) / TILE);
        const maxTileY = Math.floor((fx.y + rad) / TILE);

        let coveredTilesCount = 0;

        // Draw individual 16x16 tile blocks covered by the skill footprint
        for (let ty = minTileY; ty <= maxTileY; ty++) {
          for (let tx = minTileX; tx <= maxTileX; tx++) {
            const tileCenterX = tx * TILE + TILE / 2;
            const tileCenterY = ty * TILE + TILE / 2;
            const distSq = (tileCenterX - fx.x) * (tileCenterX - fx.x) + (tileCenterY - fx.y) * (tileCenterY - fx.y);

            // Include tile if center is within radius or close enough to intersect
            if (distSq <= radSq) {
              coveredTilesCount++;
              const drawPx = tx * TILE;
              const drawPy = ty * TILE;

              // Tile block fill
              this.ctx.fillStyle = 'rgba(192, 132, 252, 0.18)';
              this.ctx.fillRect(drawPx, drawPy, TILE, TILE);

              // 16px tile pixel borders
              this.ctx.lineWidth = 1.0;
              this.ctx.strokeStyle = 'rgba(192, 132, 252, 0.40)';
              this.ctx.strokeRect(drawPx + 0.5, drawPy + 0.5, TILE - 1, TILE - 1);
            }
          }
        }

        // Center origin 16px tile highlight
        const centerTileX = Math.floor(fx.x / TILE) * TILE;
        const centerTileY = Math.floor(fx.y / TILE) * TILE;
        this.ctx.strokeStyle = '#fef08a';
        this.ctx.lineWidth = 1.2;
        this.ctx.strokeRect(centerTileX + 0.5, centerTileY + 0.5, TILE - 1, TILE - 1);

        // Center crosshair
        this.ctx.beginPath();
        this.ctx.moveTo(fx.x - 3, fx.y);
        this.ctx.lineTo(fx.x + 3, fx.y);
        this.ctx.moveTo(fx.x, fx.y - 3);
        this.ctx.lineTo(fx.x, fx.y + 3);
        this.ctx.strokeStyle = '#fef08a';
        this.ctx.stroke();

        // Dimension text positioned cleanly above the footprint
        this.ctx.font = this.getFont(2.6);
        this.ctx.fillStyle = '#fef08a';
        this.ctx.textAlign = 'center';
        const labelY = minTileY * TILE - 4;
        this.ctx.fillText(`AOE: ${Math.round(rad)}px (${coveredTilesCount} TILES)`, fx.x, labelY);
      }
      this.ctx.restore();
    }

    // 4e. Draw Ballistic & Linear Projectiles (Firebolt, Quick Shot, Split Arrow, Snipe)
    for (let i = 0; i < this.projectilePool.count; i++) {
      const p = this.projectilePool.getActive(i);
      // Split arrow reuses quick_shot arrow sprite
      const lookupSkillId = p.skillId === 'split_arrow' ? 'quick_shot' : p.skillId;
      const texKey = `skill_${lookupSkillId}`;
      const tex = this.textures.get(texKey);
      if (tex) {
        const frameSize = tex.height; // Exactly 64px
        const totalFrames = Math.max(1, Math.floor(tex.width / frameSize));
        const currentFrame = Math.floor(p.animTimer) % totalFrames;
        const pSize = frameSize;
        this.ctx.save();
        this.ctx.translate(p.x, p.y);
        this.ctx.rotate(p.rotation);
        this.ctx.drawImage(tex, currentFrame * frameSize, 0, frameSize, frameSize, -pSize / 2, -pSize / 2, pSize, pSize);
        this.ctx.restore();
      }
    }

    // 5. Damage Numbers & Visual Callouts (Scaled down to 1/4 size)
    for (let i = 0; i < this.damageNumberPool.count; i++) {
      const dn = this.damageNumberPool.getActive(i);
      this.ctx.save();
      this.ctx.textAlign = 'center';
      if (dn.text) {
        const fontSize = dn.text === 'LEVEL UP!' ? 3.2 : 2.8;
        this.ctx.font = this.getFont(fontSize);
        this.ctx.fillStyle = '#000000';
        this.ctx.fillText(dn.text, dn.x + 0.6, dn.y + 0.6);
        this.ctx.fillStyle = dn.color;
        this.ctx.fillText(dn.text, dn.x, dn.y);
      } else {
        this.ctx.font = this.getFont(2.5);
        this.ctx.fillStyle = '#000000';
        this.ctx.fillText(`${dn.amount}`, dn.x + 0.6, dn.y + 0.6);
        this.ctx.fillStyle = dn.color;
        this.ctx.fillText(`${dn.amount}`, dn.x, dn.y);
      }
      this.ctx.restore();
    }

    // Restore context so UI, HUD, and Modals are rendered 1:1 on screen without any distortion
    this.ctx.restore();

    // 6. Draw Inventory Overlay if opened (Renders backdrop and panels)
    if (this.activeView === 'inventory') {
      this.drawInventoryModal();
    }

    // 7. Draw HUD & Persistent Navigation Header (Always on the highest layer)
    this.drawHUD();

    // 8. Draw Loading Screen Transition (Absolute topmost layer covering everything during transitions)
    if (this.isLoadingScreen) {
      this.drawLoadingScreen();
    }
  }

  private drawHUD() {
    // 1. Top Ornate Header Navigation Bar (ALWAYS PERSISTENT ACROSS ALL VIEWS)
    // Dark backdrop with matched rounded corners (roundRect) so it never pokes out of the ornate frame
    const hx = 20;
    const hy = 12;
    const hw = this.canvas.width - 40;
    const hh = 48;
    const hr = 12;

    this.ctx.fillStyle = '#0c0a09';
    this.ctx.beginPath();
    if (typeof this.ctx.roundRect === 'function') {
      this.ctx.roundRect(hx, hy, hw, hh, hr);
    } else {
      this.ctx.moveTo(hx + hr, hy);
      this.ctx.arcTo(hx + hw, hy, hx + hw, hy + hh, hr);
      this.ctx.arcTo(hx + hw, hy + hh, hx, hy + hh, hr);
      this.ctx.arcTo(hx, hy + hh, hx, hy, hr);
      this.ctx.arcTo(hx, hy, hx + hw, hy, hr);
      this.ctx.closePath();
    }
    this.ctx.fill();

    this.draw9Slice('panelFrame9-Slice', 16, 10, this.canvas.width - 32, 52);

    // Decorative corner crests
    this.drawOrnateSprite('ornateDesign2', 26, 20, 36, 18);
    this.drawOrnateSprite('ornateDesign4', this.canvas.width - 62, 20, 36, 18);

    // Map Name & Zone Details (Clean horizontal layout, vertically centered with 4px lift)
    // Lifted by 4px (y: 32) for optical balance with tab buttons
    const barCenterY = 32;
    let curInfoX = 70;

    // 1. Area Name (Red highlight)
    this.ctx.font = this.getFont(10);
    const mapNameText = this.currentZone.name.toUpperCase();
    this.ctx.fillStyle = '#f87171';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(mapNameText, curInfoX, barCenterY);
    curInfoX += this.ctx.measureText(mapNameText).width + 24;

    // 2. World Tier
    this.ctx.font = this.getFont(8);
    this.ctx.fillStyle = '#94a3b8';
    const wtText = `WT: ${this.player.worldTier}`;
    this.ctx.fillText(wtText, curInfoX, barCenterY);
    curInfoX += this.ctx.measureText(wtText).width + 24;

    // 3. Item Level / Area Level (or SAFE ZONE if town)
    const ilvlText = this.currentZone.isTown ? 'SAFE ZONE' : `iLvl: ${this.currentZone.levelReq || 1}`;
    this.ctx.fillStyle = this.currentZone.isTown ? '#4ade80' : '#e2e8f0';
    this.ctx.fillText(ilvlText, curInfoX, barCenterY);
    this.ctx.textBaseline = 'alphabetic'; // Reset to default

    // Top Navigation Tabs (COMBAT, MAP) - Centered dynamically based on canvas.width
    const midX = Math.floor(this.canvas.width / 2);
    const tabW = 150;
    const tabH = 38;
    const tabGap = 16;
    const tabs: { id: 'game' | 'map'; label: string; x: number; w: number }[] =
      this.activeView === 'settings'
        ? []
        : (this.activeView === 'inventory' || this.activeView === 'tree' || this.activeView === 'ascendancy')
          ? [{ id: 'game', label: this.currentZone.isTown ? 'TOWN' : 'COMBAT', x: midX - 75, w: 150 }]
          : [
              { id: 'game', label: this.currentZone.isTown ? 'TOWN' : 'COMBAT', x: midX - tabW - tabGap / 2, w: tabW },
              { id: 'map', label: 'MAP', x: midX + tabGap / 2, w: tabW }
            ];

    tabs.forEach(tab => {
      const isHover = this.mouseX >= tab.x && this.mouseX <= tab.x + tab.w && this.mouseY >= 16 && this.mouseY <= 16 + tabH;
      const isPress = isHover && this.isMouseDown;
      const isSelected = this.activeView === tab.id;

      const btnSlice = isPress ? 'buttonPressed9-Slice' : (isHover || isSelected ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice');
      this.draw9Slice(btnSlice, tab.x, 16, tab.w, tabH);

      this.ctx.fillStyle = isSelected ? '#fef08a' : (isHover ? '#ffffff' : '#cbd5e1');
      this.ctx.font = this.getFont(10);
      this.ctx.textAlign = 'center';
      this.ctx.fillText(tab.label, tab.x + tab.w / 2, 40);
      this.ctx.textAlign = 'left';
    });

    // Settings Button (at the end of top bar, styled like skill slots, hidden inside settings, tree, ascendancy and spellbook)
    const hideCfgViews = ['settings', 'tree', 'ascendancy', 'spellbook'];
    if (!hideCfgViews.includes(this.activeView)) {
      const cfgSize = 38;
      const cfgX = this.canvas.width - cfgSize - 28;
      const cfgY = 16;
      const isCfgHover = this.mouseX >= cfgX && this.mouseX <= cfgX + cfgSize && this.mouseY >= cfgY && this.mouseY <= cfgY + cfgSize;
      const isCfgPress = isCfgHover && this.isMouseDown;

      this.draw9Slice(isCfgPress ? 'buttonPressed9-Slice' : (isCfgHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice'), cfgX, cfgY, cfgSize, cfgSize);

      // Inner socket aesthetic (matching skill slots)
      this.ctx.fillStyle = 'rgba(15, 23, 42, 0.6)';
      this.ctx.fillRect(cfgX + 4, cfgY + 4, cfgSize - 8, cfgSize - 8);

      // Settings Icon (Sprite sheet: 32x64 with 32x32 frames - top: normal, bottom: hover)
      const cfgTex = this.textures.get('icon_settings');
      if (cfgTex) {
        const srcY = isCfgHover ? 32 : 0;
        this.ctx.drawImage(cfgTex, 0, srcY, 32, 32, cfgX + 7, cfgY + 7, cfgSize - 14, cfgSize - 14);
      } else {
        this.ctx.fillStyle = isCfgHover ? '#ffffff' : '#fef08a';
        this.ctx.font = this.getFont(7);
        this.ctx.textAlign = 'center';
        this.ctx.fillText('CFG', cfgX + cfgSize / 2, cfgY + cfgSize / 2 + 3);
        this.ctx.textAlign = 'left';
      }
    }

    // 2. Character Vitals Mini-Bar (Top-Left underneath header during combat)
    if (this.activeView === 'game') {
      const vPanelX = 16;
      const vPanelY = 68;
      const vPanelW = 420;
      const vPanelH = 116;
      this.draw9Slice('mainPanel9-Slice', vPanelX, vPanelY, vPanelW, vPanelH);

      // HP Bar (Generous width and height to comfortably enclose scaled font)
      const barX = vPanelX + 16;
      const barW = vPanelW - 32;
      const barH = 22;
      const barSpacing = 30;

      // 1. HP Track (Preenchimentos desenhados PRIMEIRO com raios arredondados para acompanhar a curvatura da moldura)
      const hpY = vPanelY + 14;
      const innerRadius = Math.round(barH / 2); // Raio perfeitamente arredondado
      const hpPct = Math.max(0, Math.min(1, this.player.hp / this.player.maxHp));
      if (hpPct > 0) {
        const fillW = Math.max(8, (barW - 4) * hpPct);
        this.ctx.fillStyle = '#dc2626';
        this.ctx.beginPath();
        if (typeof this.ctx.roundRect === 'function') {
          this.ctx.roundRect(barX + 2, hpY + 1, fillW, barH - 2, innerRadius);
        } else {
          this.ctx.rect(barX + 2, hpY + 1, fillW, barH - 2);
        }
        this.ctx.fill();
      }

      // Energy Shield Overlay over HP (when NOT Eldritch Battery)
      if (this.player.maxEnergyShield > 0 && !this.player.hasEldritchBattery) {
        const esPct = Math.max(0, Math.min(1, this.player.energyShield / this.player.maxEnergyShield));
        if (esPct > 0) {
          const esW = Math.max(8, (barW - 4) * esPct);
          this.ctx.save();
          this.ctx.fillStyle = 'rgba(56, 189, 248, 0.65)';
          this.ctx.beginPath();
          if (typeof this.ctx.roundRect === 'function') {
            this.ctx.roundRect(barX + 2, hpY + 1, esW, barH - 2, innerRadius);
          } else {
            this.ctx.rect(barX + 2, hpY + 1, esW, barH - 2);
          }
          this.ctx.fill();

          // Lighter highlight top strip
          this.ctx.fillStyle = 'rgba(186, 230, 253, 0.9)';
          this.ctx.fillRect(barX + 6, hpY + 3, Math.max(0, esW - 12), 2);
          this.ctx.restore();
        }
      }

      // Moldura desenhada POR CIMA do preenchimento colorido
      this.draw3SliceHorizontal('roundedBarFrame', barX, hpY, barW, barH);

      this.ctx.fillStyle = '#ffffff';
      this.ctx.font = this.getFont(8);
      this.ctx.textAlign = 'center';
      if (this.player.maxEnergyShield > 0 && !this.player.hasEldritchBattery) {
        this.ctx.fillText(`${Math.round(this.player.hp)} / ${this.player.maxHp} HP  |  ${Math.round(this.player.energyShield)} / ${Math.round(this.player.maxEnergyShield)} ES`, barX + barW / 2, hpY + 16);
      } else {
        this.ctx.fillText(`${Math.round(this.player.hp)} / ${this.player.maxHp} HP`, barX + barW / 2, hpY + 16);
      }

      // 2. Mana Bar (Preenchimentos PRIMEIRO com raios arredondados)
      const manaY = hpY + barSpacing;
      const manaPct = Math.max(0, Math.min(1, this.player.mana / this.player.maxMana));
      if (manaPct > 0) {
        const fillW = Math.max(8, (barW - 4) * manaPct);
        this.ctx.fillStyle = '#2563eb';
        this.ctx.beginPath();
        if (typeof this.ctx.roundRect === 'function') {
          this.ctx.roundRect(barX + 2, manaY + 1, fillW, barH - 2, innerRadius);
        } else {
          this.ctx.rect(barX + 2, manaY + 1, fillW, barH - 2);
        }
        this.ctx.fill();
      }

      // Energy Shield Overlay over Mana (when Eldritch Battery is active)
      if (this.player.maxEnergyShield > 0 && this.player.hasEldritchBattery) {
        const esPct = Math.max(0, Math.min(1, this.player.energyShield / this.player.maxEnergyShield));
        if (esPct > 0) {
          const esW = Math.max(8, (barW - 4) * esPct);
          this.ctx.save();
          this.ctx.fillStyle = 'rgba(56, 189, 248, 0.65)';
          this.ctx.beginPath();
          if (typeof this.ctx.roundRect === 'function') {
            this.ctx.roundRect(barX + 2, manaY + 1, esW, barH - 2, innerRadius);
          } else {
            this.ctx.rect(barX + 2, manaY + 1, esW, barH - 2);
          }
          this.ctx.fill();

          // Lighter highlight top strip
          this.ctx.fillStyle = 'rgba(186, 230, 253, 0.9)';
          this.ctx.fillRect(barX + 6, manaY + 3, Math.max(0, esW - 12), 2);
          this.ctx.restore();
        }
      }

      // Moldura de Mana POR CIMA
      this.draw3SliceHorizontal('roundedBarFrame', barX, manaY, barW, barH);

      this.ctx.fillStyle = '#ffffff';
      this.ctx.font = this.getFont(8);
      if (this.player.hasBloodMagic) {
        this.ctx.fillStyle = '#ef4444';
        this.ctx.fillText('0 MP', barX + barW / 2, manaY + 16);
      } else if (this.player.maxEnergyShield > 0 && this.player.hasEldritchBattery) {
        this.ctx.fillText(`${Math.round(this.player.mana)} / ${this.player.maxMana} MP  |  ${Math.round(this.player.energyShield)} / ${Math.round(this.player.maxEnergyShield)} ES`, barX + barW / 2, manaY + 16);
      } else {
        this.ctx.fillText(`${Math.round(this.player.mana)} / ${this.player.maxMana} MP`, barX + barW / 2, manaY + 16);
      }

      // 3. XP Bar (Preenchimento PRIMEIRO com raios arredondados)
      const xpY = manaY + barSpacing;
      const xpPct = Math.max(0, Math.min(1, this.player.currentXp / this.player.nextLevelXp));
      if (xpPct > 0) {
        const fillW = Math.max(8, (barW - 4) * xpPct);
        this.ctx.fillStyle = '#d97706';
        this.ctx.beginPath();
        if (typeof this.ctx.roundRect === 'function') {
          this.ctx.roundRect(barX + 2, xpY + 1, fillW, barH - 2, innerRadius);
        } else {
          this.ctx.rect(barX + 2, xpY + 1, fillW, barH - 2);
        }
        this.ctx.fill();
      }

      // Moldura de XP POR CIMA
      this.draw3SliceHorizontal('roundedBarFrame', barX, xpY, barW, barH);

      this.ctx.fillStyle = '#fef08a';
      this.ctx.font = this.getFont(8);
      this.ctx.fillText(`LVL ${this.player.level}   XP ${Math.round(this.player.currentXp)} / ${Math.round(this.player.nextLevelXp)} (${Math.floor(xpPct * 100)}%)`, barX + barW / 2, xpY + 16);
      this.ctx.textAlign = 'left';

      // Negative Status Debuffs (Player Debuff Bar - Horizontal Row of Sockets)
      let debuffIndex = 0;
      const debBaseX = vPanelX + vPanelW + 12.0;
      const debY = vPanelY + 8.0;
      const debSize = 28.0;
      const debSpacing = 6.0;

      for (let i = 0; i < DEBUFF_DEFINITIONS.length; i++) {
        const def = DEBUFF_DEFINITIONS[i];
        const timer = this.getDebuffTimer(def.key);
        if (timer > 0) {
          const curX = debBaseX + debuffIndex * (debSize + debSpacing);
          
          // Debuff Icon (Raw sprite, no frame)
          const debTex = this.textures.get(def.tex);
          if (debTex && debTex.complete && debTex.naturalWidth > 0) {
            this.ctx.drawImage(debTex, curX, debY, debSize, debSize);
          } else {
            this.ctx.fillStyle = '#64748b';
            this.ctx.beginPath();
            this.ctx.arc(curX + debSize / 2.0, debY + debSize / 2.0, 8.0, 0, Math.PI * 2);
            this.ctx.fill();
          }

          // Countdown Timer Overlay
          this.ctx.fillStyle = '#ffffff';
          this.ctx.font = 'bold 9px monospace';
          this.ctx.textAlign = 'right';
          this.ctx.shadowColor = '#000000';
          this.ctx.shadowBlur = 3.0;
          this.ctx.fillText(`${timer.toFixed(1)}s`, curX + debSize - 2.0, debY + debSize - 3.0);
          this.ctx.shadowBlur = 0;
          this.ctx.textAlign = 'left';

          // Tooltip on Hover
          if (this.mouseX >= curX && this.mouseX <= curX + debSize &&
              this.mouseY >= debY && this.mouseY <= debY + debSize) {
            const tipW = 190.0;
            const tipH = 46.0;
            const tipX = Math.min(curX, this.canvas.width - tipW - 10.0);
            const tipY = debY + debSize + 6.0;
            this.draw9Slice('mainPanel9-Slice', tipX, tipY, tipW, tipH);

            this.ctx.fillStyle = def.color;
            this.ctx.font = 'bold 11px monospace';
            this.ctx.fillText(def.name, tipX + 6.0, tipY + 14.0);

            this.ctx.fillStyle = '#94a3b8';
            this.ctx.font = '10px monospace';
            this.ctx.fillText(def.effect, tipX + 6.0, tipY + 28.0);

            this.ctx.fillStyle = '#f87171';
            this.ctx.fillText(`Duration: ${timer.toFixed(1)}s remaining`, tipX + 6.0, tipY + 40.0);
          }

          debuffIndex++;
        }
      }

      // Positive Buffs: Soul Reaper Stacks Display
      if (this.soulReaperStacks > 0) {
        const curX = debBaseX + debuffIndex * (debSize + debSpacing);
        const buffTex = this.textures.get('keystone_reaper');
        if (buffTex && buffTex.complete && buffTex.naturalWidth > 0) {
          this.ctx.drawImage(buffTex, curX, debY, debSize, debSize);
        } else {
          this.ctx.fillStyle = '#a855f7';
          this.ctx.beginPath();
          this.ctx.arc(curX + debSize / 2.0, debY + debSize / 2.0, 10.0, 0, Math.PI * 2);
          this.ctx.fill();
        }

        // Stacks Badge Overlay (bottom-right)
        this.ctx.fillStyle = '#fef08a';
        this.ctx.font = 'bold 10px monospace';
        this.ctx.textAlign = 'right';
        this.ctx.shadowColor = '#000000';
        this.ctx.shadowBlur = 3.0;
        this.ctx.fillText(`${this.soulReaperStacks}`, curX + debSize - 1.0, debY + debSize - 2.0);
        this.ctx.shadowBlur = 0;
        this.ctx.textAlign = 'left';

        // Tooltip on Hover
        if (this.mouseX >= curX && this.mouseX <= curX + debSize &&
            this.mouseY >= debY && this.mouseY <= debY + debSize) {
          const tipW = 200.0;
          const tipH = 46.0;
          const tipX = Math.min(curX, this.canvas.width - tipW - 10.0);
          const tipY = debY + debSize + 6.0;
          this.draw9Slice('mainPanel9-Slice', tipX, tipY, tipW, tipH);

          this.ctx.fillStyle = '#c084fc';
          this.ctx.font = 'bold 11px monospace';
          this.ctx.fillText(`SOUL REAPER (${this.soulReaperStacks}/10)`, tipX + 6.0, tipY + 14.0);

          this.ctx.fillStyle = '#4ade80';
          this.ctx.font = '10px monospace';
          this.ctx.fillText(`+${this.soulReaperStacks}% PHYSICAL DAMAGE`, tipX + 6.0, tipY + 28.0);

          const timeRemaining = Math.max(0.1, 5.0 - this.soulReaperTimer);
          this.ctx.fillStyle = '#94a3b8';
          this.ctx.fillText(`Decays in ${timeRemaining.toFixed(1)}s (1 stack / 5s)`, tipX + 6.0, tipY + 40.0);
        }

        debuffIndex++;
      }

      // Dedicated Top Boss Health & Stagger Bar during Boss Arena Battles
      if (this.currentZone.type === 'boss' && this.victoryBannerTimer <= 0) {
        let activeBoss: Monster | null = null;
        for (let i = 0; i < this.monsterPool.count; i++) {
          const bm = this.monsterPool.getActive(i);
          if (bm.isBoss && bm.state !== 'Death') {
            activeBoss = bm;
            break;
          }
        }

        if (activeBoss) {
          const bbW = 480;
          const bbH = 20;
          const bbX = midX - bbW / 2;
          const bbY = 74;

          this.ctx.save();
          // Frame backdrop
          this.ctx.fillStyle = '#0c0a09';
          this.ctx.fillRect(bbX - 3, bbY - 3, bbW + 6, bbH + 6);
          this.ctx.fillStyle = '#1c1917';
          this.ctx.fillRect(bbX, bbY, bbW, bbH);

          // HP Fill
          const hpRatio = Math.max(0, activeBoss.hp / activeBoss.maxHp);
          this.ctx.fillStyle = '#b91c1c';
          this.ctx.fillRect(bbX, bbY, bbW * hpRatio, bbH);

          // Elemental Barrier
          if (activeBoss.barrierHp > 0) {
            const barRatio = Math.min(1.0, activeBoss.barrierHp / (activeBoss.maxBarrierHp || 1));
            this.ctx.fillStyle = '#0284c7';
            this.ctx.fillRect(bbX, bbY, bbW * barRatio * 0.4, Math.floor(bbH / 2));
          }

          // Stagger Bar underneath
          const sW = bbW;
          const sH = 3;
          const sY = bbY + bbH + 2;
          this.ctx.fillStyle = '#0f172a';
          this.ctx.fillRect(bbX, sY, sW, sH);
          this.ctx.fillStyle = activeBoss.isStaggered ? '#ea580c' : '#64748b';
          const stagFill = activeBoss.isStaggered 
            ? (sW * (activeBoss.staggerTimer / 3.5)) 
            : (sW * (activeBoss.staggerCurrent / activeBoss.staggerMax));
          this.ctx.fillRect(bbX, sY, stagFill, sH);

          // Border outline
          this.ctx.strokeStyle = '#ca8a04';
          this.ctx.lineWidth = 1.5;
          this.ctx.strokeRect(bbX - 1, bbY - 1, bbW + 2, bbH + 2);

          // Boss Title & Affixes
          this.ctx.font = this.getFont(7);
          this.ctx.textAlign = 'center';
          this.ctx.fillStyle = '#000000';
          this.ctx.fillText(`${activeBoss.name.toUpperCase()}   •   ${Math.round(hpRatio * 100)}%`, midX + 1, bbY + 14);
          this.ctx.fillStyle = '#fef08a';
          this.ctx.fillText(`${activeBoss.name.toUpperCase()}   •   ${Math.round(hpRatio * 100)}%`, midX, bbY + 13);
          this.ctx.restore();
        }
      }

      // 5. Bottom Functional Hotbar (Only in Combat View)
      this.drawBottomHotbar();

      // 6. Victory Cleared Banner (Toast Banner at center of screen for 5s)
      if (this.victoryBannerTimer > 0) {
        const bw = 500;
        const bh = 54;
        const bx = Math.floor((this.canvas.width - bw) / 2);
        const by = 80;

        this.ctx.save();
        this.ctx.fillStyle = 'rgba(12, 10, 9, 0.94)';
        this.ctx.beginPath();
        if (typeof (this.ctx as any).roundRect === 'function') {
          (this.ctx as any).roundRect(bx, by, bw, bh, 8);
        } else {
          this.ctx.rect(bx, by, bw, bh);
        }
        this.ctx.fill();

        this.draw9Slice('panelFrame9-Slice', bx - 2, by - 2, bw + 4, bh + 4);

        this.ctx.font = this.getFont(12);
        this.ctx.textAlign = 'center';
        this.ctx.fillStyle = '#fef08a';
        this.ctx.fillText('AREA CLEARED!', this.canvas.width / 2, by + 24);

        this.ctx.font = this.getFont(8);
        this.ctx.fillStyle = '#cbd5e1';
        this.ctx.fillText('NEXT WAYPOINT UNLOCKED ON WORLD MAP', this.canvas.width / 2, by + 42);
        this.ctx.restore();
      }

      // 7. DevTools: Player Tile Coordinates Overlay
      let overlayOffsetY = 68;
      if (this.showTileCoords) {
        const tX = Math.floor(this.player.x / TILE_SIZE);
        const tY = Math.floor(this.player.y / TILE_SIZE);
        const walkable = ProceduralMapEngine.getInstance().isWalkable(this.player.x, this.player.y, 8);
        
        const boxW = 270;
        const boxH = 46;
        const boxX = this.canvas.width - boxW - 20;
        const boxY = overlayOffsetY;

        this.draw9Slice('mainPanel9-Slice', boxX, boxY, boxW, boxH);
        
        this.ctx.font = this.getFont(8);
        this.ctx.fillStyle = '#38bdf8';
        this.ctx.fillText(`TILE: [ X: ${tX}, Y: ${tY} ]`, boxX + 16, boxY + 20);

        this.ctx.fillStyle = walkable ? '#4ade80' : '#f87171';
        this.ctx.font = this.getFont(7.5);
        this.ctx.fillText(`WALKABLE: ${walkable ? 'YES' : 'NO'} • PIXELS: (${Math.round(this.player.x)}, ${Math.round(this.player.y)})`, boxX + 16, boxY + 36);

        overlayOffsetY += boxH + 8;
      }

      // 8. DevTools: Player DPS Meter Overlay (Measured every 5 seconds)
      if (this.showDpsMeter) {
        const boxW = 270;
        const boxH = 46;
        const boxX = this.canvas.width - boxW - 20;
        const boxY = overlayOffsetY;

        this.draw9Slice('mainPanel9-Slice', boxX, boxY, boxW, boxH);

        this.ctx.font = this.getFont(8);
        this.ctx.fillStyle = '#f59e0b';
        this.ctx.fillText(`DPS: ${this.currentDps.toFixed(1)} (5S AVG)`, boxX + 16, boxY + 20);

        const countdown = Math.max(0.0, 5.0 - this.dpsWindowTimer).toFixed(1);
        this.ctx.fillStyle = '#94a3b8';
        this.ctx.font = this.getFont(7.5);
        this.ctx.fillText(`REFRESH IN: ${countdown}s • BURST: ${Math.round(this.dpsAccumulatedDamage)}`, boxX + 16, boxY + 36);
      }
    }
  }

  private drawBottomHotbar() {
    // -------------------------------------------------------------
    // 1. COMBAT / SURVIVAL HUB (BOTTOM-LEFT)
    // -------------------------------------------------------------
    const hotbarY = this.canvas.height - 70;
    const hotbarSpacing = 16;
    const potBarX = 24;
    const potW = 102;
    const barH = 64;
    const skiBarX = potBarX + potW + hotbarSpacing;
    const skiW = 198;
    const pasBarX = skiBarX + skiW + hotbarSpacing;
    const pasW = 102;

    // A. Potions Hotbar (102x64, 2 slots: Q = LIFE, E = MANA)
    const potTex = this.textures.get('hotbar_potions');
    if (potTex && potTex.complete && potTex.naturalWidth > 0) {
      this.ctx.drawImage(potTex, potBarX, hotbarY, potW, barH);
    } else {
      this.draw9Slice('mainPanel9-Slice', potBarX, hotbarY, potW, barH);
    }

    const potionSlots = [
      { key: 'Q', icon: 'icon_potion_hp', label: 'HP', color: '#f87171' },
      { key: 'E', icon: 'icon_potion_mana', label: 'MP', color: '#60a5fa' }
    ];
    const potSlotOffsets = [10, 58];

    for (let i = 0; i < 2; i++) {
      const p = potionSlots[i];
      const px = potBarX + potSlotOffsets[i];
      const py = hotbarY + 10;
      const slotSize = 34;
      const isHover = this.mouseX >= px && this.mouseX <= px + slotSize && this.mouseY >= py && this.mouseY <= py + slotSize;
      const cd = i === 0 ? this.healthPotionCooldown : this.manaPotionCooldown;
      const onCd = cd > 0.0;

      // Hover highlight over socket
      if (isHover && !onCd) {
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        this.ctx.fillRect(px, py, slotSize, slotSize);
      }

      const tex = this.textures.get(p.icon);
      if (tex && tex.complete && tex.naturalWidth > 0) {
        this.ctx.drawImage(tex, px + 5, py + 3, slotSize - 10, slotSize - 8);
      }

      // Keybind badge top-left
      this.ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      this.ctx.fillRect(px + 1, py + 1, 10, 9);
      this.ctx.fillStyle = p.color;
      this.ctx.font = this.getFont(6.5);
      this.ctx.fillText(p.key, px + 3, py + 8);

      // Cooldown overlay & remaining timer text
      if (onCd) {
        const cdRatio = Math.min(1.0, cd / this.potionMaxCooldown);
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
        const overlayH = Math.floor(slotSize * cdRatio);
        this.ctx.fillRect(px, py + (slotSize - overlayH), slotSize, overlayH);

        this.ctx.fillStyle = '#fef08a';
        this.ctx.font = this.getFont(6.5);
        this.ctx.textAlign = 'center';
        this.ctx.fillText(cd.toFixed(1) + 's', px + slotSize / 2, py + 22);
        this.ctx.textAlign = 'left';
      }
    }

    // B. Class Skills Hotbar (198x64, 4 slots: 1, 2, 3, 4)
    const skiTex = this.textures.get('hotbar_skills');
    if (skiTex && skiTex.complete && skiTex.naturalWidth > 0) {
      this.ctx.drawImage(skiTex, skiBarX, hotbarY, skiW, barH);
    } else {
      this.draw9Slice('mainPanel9-Slice', skiBarX, hotbarY, skiW, barH);
    }

    const skiSlotOffsets = [10, 58, 106, 154];
    for (let i = 0; i < 4; i++) {
      const sx = skiBarX + skiSlotOffsets[i];
      const sy = hotbarY + 10;
      const slotSize = 34;
      const isHover = this.mouseX >= sx && this.mouseX <= sx + slotSize && this.mouseY >= sy && this.mouseY <= sy + slotSize;

      if (isHover) {
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        this.ctx.fillRect(sx, sy, slotSize, slotSize);
      }

      // Keybind badge
      this.ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      this.ctx.fillRect(sx + 1, sy + 1, 10, 9);
      this.ctx.fillStyle = '#fef08a';
      this.ctx.font = this.getFont(7);
      this.ctx.fillText(`${i + 1}`, sx + 3, sy + 8);

      // Skill definition from playerEquippedSkills
      const skillId = this.playerEquippedSkills[i];
      const activeSkill = skillId ? ALL_SKILLS_MAP[skillId] : null;
      this.ctx.fillStyle = isHover ? '#fef08a' : (activeSkill ? activeSkill.typeColor : '#94a3b8');
      this.ctx.font = this.getFont(5.5);
      const skillLabel = activeSkill ? activeSkill.shortName : 'SKILL';
      this.ctx.fillText(skillLabel, sx + 4, sy + 23);

      // Cooldown overlay & timer
      const cd = this.skillCooldowns[i];
      if (cd > 0.0 && activeSkill && activeSkill.cooldown > 0.0) {
        const cdRatio = Math.min(1.0, cd / activeSkill.cooldown);
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.68)';
        const overlayH = Math.floor(slotSize * cdRatio);
        this.ctx.fillRect(sx, sy + (slotSize - overlayH), slotSize, overlayH);

        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = this.getFont(6);
        this.ctx.textAlign = 'center';
        this.ctx.fillText(cd.toFixed(1) + 's', sx + slotSize / 2, sy + 25);
        this.ctx.textAlign = 'left';
      }
    }

    // C. Passive Skill Slots Hotbar (102x64, 2 slots: P1, P2)
    const pasTex = this.textures.get('hotbar_passives');
    if (pasTex && pasTex.complete && pasTex.naturalWidth > 0) {
      this.ctx.drawImage(pasTex, pasBarX, hotbarY, pasW, barH);
    } else {
      this.draw9Slice('mainPanel9-Slice', pasBarX, hotbarY, pasW, barH);
    }

    const pasSlotOffsets = [10, 58];
    for (let p = 0; p < 2; p++) {
      const psx = pasBarX + pasSlotOffsets[p];
      const psy = hotbarY + 10;
      const slotSize = 34;
      const isHover = this.mouseX >= psx && this.mouseX <= psx + slotSize && this.mouseY >= psy && this.mouseY <= psy + slotSize;

      if (isHover) {
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        this.ctx.fillRect(psx, psy, slotSize, slotSize);
      }

      // Keybind badge
      this.ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      this.ctx.fillRect(psx + 1, psy + 1, 14, 9);
      this.ctx.fillStyle = '#fef08a';
      this.ctx.font = this.getFont(7);
      this.ctx.fillText(`P${p + 1}`, psx + 2, psy + 8);

      // Label indicator
      this.ctx.fillStyle = '#475569';
      this.ctx.font = this.getFont(6);
      this.ctx.fillText('PASSV', psx + 4, psy + 23);
    }

    // -------------------------------------------------------------
    // 2. UTILITY HUB (BOTTOM-RIGHT)
    // -------------------------------------------------------------
    const utilSlotW = 42;
    const utilSlotH = 44;
    const utilY = this.canvas.height - utilSlotH - 12;
    const utilSpacing = 8;
    const utilCount = 4;
    const utilStartX = this.canvas.width - (utilCount * utilSlotW + (utilCount - 1) * utilSpacing) - 24;

    const utilitySlots = [
      { key: 'P', icon: 'icon_tree', label: 'TREE', active: this.activeView === 'tree' },
      { key: 'K', icon: 'icon_ascendancy', label: 'PATH', active: this.activeView === 'ascendancy' },
      { key: 'B', icon: 'icon_skills', label: 'SKILL', active: this.activeView === 'spellbook' },
      { key: 'I', icon: 'icon_bag', label: 'BAG', active: this.activeView === 'inventory' }
    ];

    const slotFrameTex = this.textures.get('action_slot');

    for (let i = 0; i < utilitySlots.length; i++) {
      const slot = utilitySlots[i];
      const ux = utilStartX + i * (utilSlotW + utilSpacing);
      const isHover = this.mouseX >= ux && this.mouseX <= ux + utilSlotW && this.mouseY >= utilY && this.mouseY <= utilY + utilSlotH;

      // Draw custom action_slot sprite frame (42x44px)
      if (slotFrameTex && slotFrameTex.complete && slotFrameTex.naturalWidth > 0) {
        this.ctx.drawImage(slotFrameTex, ux, utilY, utilSlotW, utilSlotH);
      } else {
        const frame = slot.active ? 'buttonPressed9-Slice' : 'buttonNormal9-Slice';
        this.draw9Slice(frame, ux, utilY, utilSlotW, utilSlotH);
      }

      // Active / Hover socket glow highlight
      if (slot.active) {
        this.ctx.fillStyle = 'rgba(74, 222, 128, 0.18)';
        this.ctx.fillRect(ux + 4, utilY + 4, 34, 34);
      } else if (isHover) {
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        this.ctx.fillRect(ux + 4, utilY + 4, 34, 34);
      }

      const tex = this.textures.get(slot.icon);
      if (tex && tex.complete && tex.naturalWidth > 0) {
        // If texture is a 32x64 sprite sheet, slice top 32x32 for normal, bottom 32x32 for hover/active
        if (tex.height >= 60) {
          const srcY = (isHover || slot.active) ? 32 : 0;
          this.ctx.drawImage(tex, 0, srcY, 32, 32, ux + 7, utilY + 7, 28, 28);
        } else {
          this.ctx.drawImage(tex, ux + 7, utilY + 7, 28, 28);
        }
      }

      // Keybind badge top-left
      this.ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      this.ctx.fillRect(ux + 4, utilY + 4, 11, 9);
      this.ctx.fillStyle = slot.active ? '#4ade80' : (isHover ? '#fef08a' : '#f8fafc');
      this.ctx.font = this.getFont(6.5);
      this.ctx.fillText(slot.key, ux + 6, utilY + 11);
    }

    // 3. NPC Speech Balloon & Portrait fixed at screen bottom-center (Only visible in town when active)
    if (this.currentZone.isTown && this.activeNPCBubble && this.activeView === 'game') {
      this.drawTownNPCBubble();
    }
  }

  private drawTownNPCBubble() {
    if (!this.activeNPCBubble) return;
    const b = this.activeNPCBubble;

    // Generous and legible dimensions for 1080p HUD
    const bw = 460;
    const bh = 196;
    const rw = 100;
    const rh = 100;
    const totalW = rw + bw - 12;

    // Fixed position centered horizontally at bottom of screen
    const startX = Math.floor((this.canvas.width - totalW) / 2);
    const rx = startX;
    const bx = startX + rw - 12;
    const by = this.canvas.height - bh - 24;
    const ry = by + Math.floor((bh - rh) / 2);

    // 1. Draw Portrait Frame & NPC Sprite on the left
    const retratTex = this.textures.get('dialog_retrat');
    if (retratTex) {
      this.ctx.drawImage(retratTex, rx, ry, rw, rh);
    } else {
      this.draw9Slice('panelFrame9-Slice', rx, ry, rw, rh);
    }

    const portraitTex = this.textures.get(`portrait_${b.npcId}`);
    if (portraitTex) {
      this.ctx.drawImage(portraitTex, rx + 16, ry + 16, rw - 32, rh - 32);
    } else {
      const npcTexKey = `npc_${b.npcId}`;
      const npcTex = this.textures.get(npcTexKey);
      if (npcTex) {
        const frameH = npcTex.height;
        const frameW = frameH;
        const totalFrames = Math.max(1, Math.floor(npcTex.width / frameW));
        const currentFrame = Math.floor(this.player.animTimer) % totalFrames;

        if (frameH <= 32) {
          // 32x32 spritesheet (guardian)
          const charW = 16;
          const charH = 20;
          const srcX = currentFrame * frameW + 8;
          const srcY = 6;
          this.ctx.drawImage(npcTex, srcX, srcY, charW, charH, rx + 24, ry + 20, 52, 60);
        } else {
          // 100x100 spritesheet (shopkeeper, blacksmith, captain)
          const charW = 22;
          const charH = 24;
          const srcX = currentFrame * frameW + 39;
          const srcY = 37;
          this.ctx.drawImage(npcTex, srcX, srcY, charW, charH, rx + 22, ry + 18, 56, 64);
        }
      }
    }

    // 2. Draw Speech Balloon Box
    const boxTex = this.textures.get('dialog_box_medium');
    if (boxTex) {
      this.ctx.drawImage(boxTex, bx, by, bw, bh);
    } else {
      this.draw9Slice('mainPanel9-Slice', bx, by, bw, bh);
    }

    // 3. Speech text lines (multiline breakdown inside balloon interior)
    this.ctx.save();
    this.ctx.font = this.getFont(10);
    this.ctx.fillStyle = '#ffffff';
    this.ctx.textAlign = 'left';

    const textX = bx + 42;
    const maxTextW = bw - 84;
    const words = b.text.split(' ');
    let curLine = '';
    let textLineY = by + 68;

    for (let n = 0; n < words.length; n++) {
      const testLine = curLine + words[n] + ' ';
      const metrics = this.ctx.measureText(testLine);
      if (metrics.width > maxTextW && n > 0) {
        this.ctx.fillText(curLine, textX, textLineY);
        curLine = words[n] + ' ';
        textLineY += 24;
      } else {
        curLine = testLine;
      }
    }
    this.ctx.fillText(curLine, textX, textLineY);

    // 4. Interactive Action Prompt Button: aligned to bottom-right corner of balloon sprite
    const actBtnW = 210;
    const actBtnH = 38;
    const actBtnX = bx + bw - actBtnW - 20;
    const actBtnY = by + bh - actBtnH - 18;

    const isActHover = this.mouseX >= actBtnX && this.mouseX <= actBtnX + actBtnW && this.mouseY >= actBtnY && this.mouseY <= actBtnY + actBtnH;

    this.draw9Slice(isActHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', actBtnX, actBtnY, actBtnW, actBtnH);
    this.ctx.fillStyle = isActHover ? '#fef08a' : '#4ade80';
    this.ctx.font = this.getFont(9);
    this.ctx.textAlign = 'center';
    this.ctx.fillText(b.actionLabel, actBtnX + actBtnW / 2, actBtnY + 24);
    this.ctx.restore();
  }

  private drawInventoryModal() {
    // 0. Dark Backdrop
    this.ctx.fillStyle = 'rgba(5, 5, 8, 0.88)';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // 1. LEFT PANEL: CHARACTER VITALS & STATS (430px to accommodate 250% font scale and leave room for NPC modal)
    this.draw9Slice('mainPanel9-Slice', 20, 70, 430, 880);

    // Ornate top decoration
    this.drawOrnateSprite('ornateDesign3', 195, 78, 80, 18);

    this.ctx.fillStyle = '#fca5a5';
    this.ctx.font = this.getFont(9);
    this.ctx.fillText('CHARACTER VITALS', 110, 110);

    this.drawOrnateSprite('dividerMiddle', 40, 118, 390, 14);

    // Hearts row
    this.ctx.fillStyle = '#e2e8f0';
    this.ctx.font = this.getFont(8);
    this.ctx.fillText('HEALTH:', 40, 148);
    for (let i = 0; i < 5; i++) {
      if (i < 4) {
        this.drawOrnateSprite('heartFull', 115 + i * 26, 137);
      } else {
        this.drawOrnateSprite('heartHalf', 115 + i * 26, 137);
      }
    }

    // HP Bar (3-slice horizontal frame with pixel-perfect internal fill)
    const invBarX = 40;
    const invBarW = 390;
    const invBarH = 12;

    this.draw3SliceHorizontal('roundedBarFrame', invBarX, 168, invBarW, invBarH);
    const hpPct = Math.max(0, Math.min(1, this.player.hp / this.player.maxHp));
    if (hpPct > 0) {
      this.ctx.fillStyle = '#dc2626';
      this.ctx.fillRect(invBarX + 3, 170, (invBarW - 6) * hpPct, invBarH - 4);
    }
    // Energy Shield overlay in Character Vitals over HP (when NOT Eldritch Battery)
    if (this.player.maxEnergyShield > 0 && !this.player.hasEldritchBattery) {
      const esPct = Math.max(0, Math.min(1, this.player.energyShield / this.player.maxEnergyShield));
      if (esPct > 0) {
        const esW = Math.max(4, (invBarW - 6) * esPct);
        this.ctx.save();
        this.ctx.fillStyle = 'rgba(56, 189, 248, 0.65)';
        this.ctx.fillRect(invBarX + 3, 170, esW, invBarH - 4);
        this.ctx.fillStyle = 'rgba(186, 230, 253, 0.9)';
        this.ctx.fillRect(invBarX + 3, 170, esW, 2);
        this.ctx.restore();
      }
    }
    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = this.getFont(7);
    if (this.player.maxEnergyShield > 0 && !this.player.hasEldritchBattery) {
      this.ctx.fillText(`${Math.round(this.player.hp)} / ${this.player.maxHp} HP  |  ${Math.round(this.player.energyShield)} / ${Math.round(this.player.maxEnergyShield)} ES`, 125, 177);
    } else {
      this.ctx.fillText(`${Math.round(this.player.hp)} / ${this.player.maxHp} HP`, 160, 177);
    }

    // Mana Bar (3-slice horizontal frame with pixel-perfect internal fill)
    this.ctx.fillStyle = '#e2e8f0';
    this.ctx.font = this.getFont(8);
    this.ctx.fillText('MANA:', 40, 200);

    this.draw3SliceHorizontal('roundedBarFrame', invBarX, 206, invBarW, invBarH);
    const manaPct = Math.max(0, Math.min(1, this.player.mana / this.player.maxMana));
    if (manaPct > 0) {
      this.ctx.fillStyle = '#2563eb';
      this.ctx.fillRect(invBarX + 3, 208, (invBarW - 6) * manaPct, invBarH - 4);
    }

    // Energy Shield overlay in Character Vitals over Mana (when Eldritch Battery is active)
    if (this.player.maxEnergyShield > 0 && this.player.hasEldritchBattery) {
      const esPct = Math.max(0, Math.min(1, this.player.energyShield / this.player.maxEnergyShield));
      if (esPct > 0) {
        const esW = Math.max(4, (invBarW - 6) * esPct);
        this.ctx.save();
        this.ctx.fillStyle = 'rgba(56, 189, 248, 0.65)';
        this.ctx.fillRect(invBarX + 3, 208, esW, invBarH - 4);
        this.ctx.fillStyle = 'rgba(186, 230, 253, 0.9)';
        this.ctx.fillRect(invBarX + 3, 208, esW, 2);
        this.ctx.restore();
      }
    }

    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = this.getFont(7);
    if (this.player.hasBloodMagic) {
      this.ctx.fillStyle = '#ef4444';
      this.ctx.fillText('0 MP', 165, 215);
    } else if (this.player.maxEnergyShield > 0 && this.player.hasEldritchBattery) {
      this.ctx.fillText(`${Math.round(this.player.mana)} / ${this.player.maxMana} MP  |  ${Math.round(this.player.energyShield)} / ${Math.round(this.player.maxEnergyShield)} ES`, 125, 215);
    } else {
      this.ctx.fillText(`${Math.round(this.player.mana)} / ${this.player.maxMana} MP`, 165, 215);
    }

    // All Stats Categories Rendered Vertically
    const currentClass = this.characterClasses[this.selectedClassIndex] || this.characterClasses[0];

    const overviewItems: { label: string; val: string; color?: string }[] = [
      { label: 'CLASS', val: currentClass.name }
    ];
    if (this.selectedAscendancyIds.length > 0) {
      overviewItems.push({ label: 'PATH', val: this.selectedAscendancyIds.join(' / ').toUpperCase() });
    }
    overviewItems.push(
      { label: 'LEVEL', val: `${this.player.level}` },
      { label: 'WORLD TIER', val: `Tier ${this.player.worldTier}` },
      { label: 'MOVE SPEED', val: `${Math.round(this.player.speed)}` },
      { label: 'PASSIVES', val: `${this.passiveTree.allocatedNodes.size}` },
      { label: 'LIFE REGEN', val: `+${this.player.lifeRegen.toFixed(1)}/s` },
      { label: 'MANA REGEN', val: `+${this.player.manaRegen.toFixed(1)}/s` }
    );

    const statSections: { title: string; items: { label: string; val: string; color?: string }[] }[] = [
      {
        title: 'OVERVIEW',
        items: overviewItems
      },
      {
        title: 'OFFENSE',
        items: [
          { label: 'BASE DMG', val: `${this.player.minDamage}-${this.player.maxDamage}` },
          { label: 'ACTION SPEED', val: `${this.player.attackSpeed.toFixed(2)}/s` },
          { label: 'CRIT CHANCE', val: `${this.player.critChance.toFixed(1)}%` },
          { label: 'CRIT MULTI', val: `${this.player.critMultiplier}%` },
          { label: 'PHYSICAL', val: `+${this.player.incPhysDmg}%`, color: '#e2e8f0' },
          { label: 'FIRE', val: `+${this.player.incFireDmg}%`, color: '#f87171' },
          { label: 'COLD', val: `+${this.player.incColdDmg}%`, color: '#38bdf8' },
          { label: 'LIGHTNING', val: `+${this.player.incLightningDmg}%`, color: '#facc15' },
          { label: 'COSMIC', val: `+${this.player.incChaosDmg}%`, color: '#c084fc' }
        ]
      },
      {
        title: 'DEFENSE',
        items: [
          { label: 'TOTAL ARMOR', val: `${this.player.totalArmor}` },
          { label: 'ENERGY SHIELD', val: `${Math.round(this.player.energyShield)} / ${Math.round(this.player.maxEnergyShield)}`, color: '#38bdf8' },
          { label: 'PHY MITIG', val: `${this.player.physMitigation.toFixed(1)}%` },
          { label: 'BLOCK CHANCE', val: `${this.player.blockChance}%` },
          { label: 'DODGE CHANCE', val: `${this.player.dodgeChance || 0}%`, color: '#38bdf8' },
          { label: 'FIRE RESIST', val: `${this.player.resists.fire}%`, color: '#f87171' },
          { label: 'COLD RESIST', val: `${this.player.resists.cold}%`, color: '#38bdf8' },
          { label: 'LIGHT RESIST', val: `${this.player.resists.lightning}%`, color: '#facc15' },
          { label: 'COSMIC RESIST', val: `${this.player.resists.chaos}%`, color: '#c084fc' }
        ]
      }
    ];

    let curY = 246;
    for (const sec of statSections) {
      // Section header banner
      this.drawOrnateSprite('dividerMiddle', 40, curY - 14, 390, 8);
      this.ctx.fillStyle = '#fca5a5';
      this.ctx.font = this.getFont(8);
      this.ctx.fillText(sec.title, 40, curY);
      curY += 18;

      for (const st of sec.items) {
        this.ctx.fillStyle = '#94a3b8';
        this.ctx.font = this.getFont(7);
        this.ctx.textAlign = 'left';
        this.ctx.fillText(st.label, 40, curY);

        this.ctx.fillStyle = st.color || (st.val.includes('+') ? '#4ade80' : '#e2e8f0');
        this.ctx.textAlign = 'right';
        this.ctx.fillText(st.val, 430, curY);
        this.ctx.textAlign = 'left';
        curY += 21;
      }
      curY += 6;
    }

    // 2. RIGHT-TOP PANEL: EQUIPMENT (Paperdoll)
    const rightPanelX = 1420;
    const rightPanelW = 475;
    const eqPanelY = 70;
    const eqPanelH = 390;
    this.draw9Slice('mainPanel9-Slice', rightPanelX, eqPanelY, rightPanelW, eqPanelH);

    // Equipment Header
    this.ctx.fillStyle = '#fca5a5';
    this.ctx.font = this.getFont(10);
    this.ctx.fillText('EQUIPMENT', rightPanelX + 175, eqPanelY + 36);

    // Close [X] Button (Top Right of Equipment Panel)
    const closeBtnX = rightPanelX + rightPanelW - 40;
    const closeBtnY = eqPanelY + 12;
    const isCloseHover = this.mouseX >= closeBtnX && this.mouseX <= closeBtnX + 28 && this.mouseY >= closeBtnY && this.mouseY <= closeBtnY + 28;
    this.draw9Slice(isCloseHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', closeBtnX, closeBtnY, 28, 28);
    this.ctx.fillStyle = isCloseHover ? '#f87171' : '#ffffff';
    this.ctx.font = this.getFont(9);
    this.ctx.fillText('X', closeBtnX + 9, closeBtnY + 18);

    this.drawOrnateSprite('dividerMiddle', rightPanelX + 20, eqPanelY + 48, rightPanelW - 40, 14);

    // 3. Equipped slots (Paperdoll: 11 slots aligned to left wall at eqLeftX = rightPanelX + 28 = 1448)
    const eqLeftX = rightPanelX + 28; // Aligned with Inventory slots (1448)
    const eqSlots: { slot: keyof GameEngine['equipment']; label: string; x: number; y: number }[] = [
      { slot: 'helm', label: 'HELM', x: eqLeftX + 60, y: 155 },
      { slot: 'amulet', label: 'AMULET', x: eqLeftX + 120, y: 155 },
      { slot: 'weapon', label: 'WEAPON', x: eqLeftX, y: 213 },
      { slot: 'chest', label: 'CHEST', x: eqLeftX + 60, y: 213 },
      { slot: 'shield', label: 'SHIELD', x: eqLeftX + 120, y: 213 },
      { slot: 'gloves', label: 'GLOVES', x: eqLeftX, y: 271 },
      { slot: 'belt', label: 'BELT', x: eqLeftX + 60, y: 271 },
      { slot: 'ring1', label: 'RING 1', x: eqLeftX + 120, y: 271 },
      { slot: 'legs', label: 'LEGS', x: eqLeftX + 60, y: 329 },
      { slot: 'ring2', label: 'RING 2', x: eqLeftX + 120, y: 329 },
      { slot: 'boots', label: 'BOOTS', x: eqLeftX + 60, y: 387 }
    ];

    let hovered: EquipmentItem | null = null;

    eqSlots.forEach(s => {
      const isHover = this.mouseX >= s.x && this.mouseX <= s.x + 48 && this.mouseY >= s.y && this.mouseY <= s.y + 48;
      const frame = isHover ? 'buttonHovered9-Slice' : 'panelFrame9-Slice';
      this.draw9Slice(frame, s.x, s.y, 48, 48);

      this.ctx.fillStyle = '#64748b';
      this.ctx.font = this.getFont(6);
      this.ctx.fillText(s.label, s.x + 4, s.y - 4);

      const item = this.equipment[s.slot];
      if (item) {
        if (item.icon) {
          const iconTex = this.getTexture(item.icon);
          if (iconTex && iconTex.complete && iconTex.naturalWidth > 0) {
            if (item.spriteRect) {
              this.ctx.drawImage(iconTex, item.spriteRect.x, item.spriteRect.y, item.spriteRect.w, item.spriteRect.h, s.x + 12, s.y + 10, 24, 24);
            } else {
              this.ctx.drawImage(iconTex, s.x + 12, s.y + 10, 24, 24);
            }
          }
        }
        // Rarity triangle in top-right corner
        this.ctx.fillStyle = this.getRarityColor(item.rarity);
        this.ctx.beginPath();
        this.ctx.moveTo(s.x + 48 - 3, s.y + 3);
        this.ctx.lineTo(s.x + 48 - 3, s.y + 11);
        this.ctx.lineTo(s.x + 48 - 11, s.y + 3);
        this.ctx.closePath();
        this.ctx.fill();

        // Favorite / Lock badge in bottom-left corner (doubled size, custom star_favorite sprite)
        if (item.isLocked) {
          const starTex = this.getTexture('ui_star_favorite');
          if (starTex && starTex.complete && starTex.naturalWidth > 0) {
            // star_favorite.png is 16x32 (two 16x16 frames: frame 0 normal, frame 1 hovered/lit)
            const frameY = isHover ? 16 : 0;
            this.ctx.drawImage(starTex, 0, frameY, 16, 16, s.x + 3, s.y + 48 - 18, 16, 16);
          } else {
            this.ctx.fillStyle = '#ffd60a';
            this.ctx.font = this.getFont(14);
            this.ctx.fillText('*', s.x + 6, s.y + 44);
          }
        }

        if (isHover) hovered = item;
      }
    });

    // 4. RIGHT-BOTTOM PANEL: INVENTORY / SATCHEL (Separate panel below Equipment)
    const invPanelY = 480;
    const invPanelH = 485;
    this.draw9Slice('mainPanel9-Slice', rightPanelX, invPanelY, rightPanelW, invPanelH);

    // Satchel Header
    this.ctx.fillStyle = '#fca5a5';
    this.ctx.font = this.getFont(10);
    this.ctx.fillText('INVENTORY', rightPanelX + 175, invPanelY + 36);

    this.drawOrnateSprite('dividerMiddle', rightPanelX + 20, invPanelY + 48, rightPanelW - 40, 14);

    // Satchel Sub-Tab: BAG (Top Left of Inventory panel)
    const subTabY = invPanelY + 68;
    const subTabW = 100;
    const subTabH = 30;
    const bagTabX = rightPanelX + 28;

    const isBagActive = this.satchelTab === 'bag';
    const isBagHover = this.mouseX >= bagTabX && this.mouseX <= bagTabX + subTabW && this.mouseY >= subTabY && this.mouseY <= subTabY + subTabH;
    const bagFrame = (isBagActive || isBagHover) ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice';
    this.draw9Slice(bagFrame, bagTabX, subTabY, subTabW, subTabH);

    this.ctx.fillStyle = isBagActive ? '#fef08a' : (isBagHover ? '#ffffff' : '#94a3b8');
    this.ctx.font = this.getFont(8);
    this.ctx.textAlign = 'center';
    this.ctx.fillText('BAG', bagTabX + subTabW / 2, subTabY + 19);
    this.ctx.textAlign = 'start';

    // Grid Coordinates (Repositioned down and left for harmonic spacing)
    const slotSize = 48;
    const gap = 12;
    const gridStartX = rightPanelX + 28; // Shifted left to align with tabs (1448)
    const gridStartY = invPanelY + 180;  // Shifted down close to bottom buttons (660)

    if (this.satchelTab === 'bag') {
      // --- TAB 1: BAG (28 Slots Grid, Trash and Sort) ---
      for (let i = 0; i < GameEngine.INVENTORY_SLOT_COUNT; i++) {
        const col = i % GameEngine.INVENTORY_COLS;
        const row = Math.floor(i / GameEngine.INVENTORY_COLS);
        const sx = gridStartX + col * (slotSize + gap);
        const sy = gridStartY + row * (slotSize + gap);

        const isMarked = this.isDiscardMode && this.markedForDiscard.has(i);
        const isHover = this.mouseX >= sx && this.mouseX <= sx + slotSize && this.mouseY >= sy && this.mouseY <= sy + slotSize;
        // When marked for discard or hovered by mouse, display the active buttonHovered9-Slice frame
        const bg = (isMarked || isHover) ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice';
        this.draw9Slice(bg, sx, sy, slotSize, slotSize);

        const item = this.inventory[i];
        if (item) {
          if (item.icon) {
            const iconTex = this.getTexture(item.icon);
            if (iconTex && iconTex.complete && iconTex.naturalWidth > 0) {
              if (item.spriteRect) {
                this.ctx.drawImage(iconTex, item.spriteRect.x, item.spriteRect.y, item.spriteRect.w, item.spriteRect.h, sx + 12, sy + 12, 24, 24);
              } else {
                this.ctx.drawImage(iconTex, sx + 12, sy + 12, 24, 24);
              }
            }
          }

          // Rarity triangle in top-right corner
          this.ctx.fillStyle = this.getRarityColor(item.rarity);
          this.ctx.beginPath();
          this.ctx.moveTo(sx + slotSize - 3, sy + 3);
          this.ctx.lineTo(sx + slotSize - 3, sy + 11);
          this.ctx.lineTo(sx + slotSize - 11, sy + 3);
          this.ctx.closePath();
          this.ctx.fill();

          // Favorite / Lock badge in bottom-left corner
          if (item.isLocked) {
            const starTex = this.getTexture('ui_star_favorite');
            if (starTex && starTex.complete && starTex.naturalWidth > 0) {
              const frameY = isHover ? 16 : 0;
              this.ctx.drawImage(starTex, 0, frameY, 16, 16, sx + 3, sy + slotSize - 18, 16, 16);
            } else {
              this.ctx.fillStyle = '#ffd60a';
              this.ctx.font = this.getFont(14);
              this.ctx.fillText('*', sx + 6, sy + slotSize - 4);
            }
          }

          if (isHover) hovered = item;
        }
      }

      // Trash / Confirm Discard Button (Encostado bem embaixo e à esquerda do painel)
      const trashX = rightPanelX + 28;
      const trashY = invPanelY + invPanelH - 58; // Encostado na base inferior
      const trashSize = 44;
      const isHoverTrash = this.mouseX >= trashX && this.mouseX <= trashX + trashSize && this.mouseY >= trashY && this.mouseY <= trashY + trashSize;
      const trashBtnFrame = (this.isDiscardMode || isHoverTrash) ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice';
      this.draw9Slice(trashBtnFrame, trashX, trashY, trashSize, trashSize);

      if (this.isDiscardMode) {
        // Green Checkmark icon (Confirm Discard)
        this.ctx.save();
        this.ctx.strokeStyle = isHoverTrash ? '#4ade80' : '#22c55e';
        this.ctx.lineWidth = 3.5;
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
        this.ctx.beginPath();
        // Checkmark geometry inside 44x44 slot
        this.ctx.moveTo(trashX + 11, trashY + 23);
        this.ctx.lineTo(trashX + 19, trashY + 31);
        this.ctx.lineTo(trashX + 33, trashY + 13);
        this.ctx.stroke();

        // Counter of marked items if > 0
        if (this.markedForDiscard.size > 0) {
          this.ctx.fillStyle = '#fef08a';
          this.ctx.font = this.getFont(6);
          this.ctx.textAlign = 'right';
          this.ctx.fillText(`${this.markedForDiscard.size}`, trashX + trashSize - 4, trashY + trashSize - 4);
          this.ctx.textAlign = 'start';
        }
        this.ctx.restore();
      } else {
        // Red X icon (Enter Discard Mode)
        this.ctx.save();
        this.ctx.strokeStyle = isHoverTrash ? '#ef4444' : '#991b1b';
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        this.ctx.moveTo(trashX + 12, trashY + 12);
        this.ctx.lineTo(trashX + trashSize - 12, trashY + trashSize - 12);
        this.ctx.moveTo(trashX + trashSize - 12, trashY + 12);
        this.ctx.lineTo(trashX + 12, trashY + trashSize - 12);
        this.ctx.stroke();
        this.ctx.restore();
      }

      // Bottom Controls Layout: [TRASH] ... [SORT BAG] [MATERIALS] [GOLD]
      const bottomRowY = invPanelY + invPanelH - 53;

      // 1. Gold Display (Far Right)
      const goldPanelW = 120;
      const goldPanelH = 34;
      const goldPanelX = rightPanelX + rightPanelW - goldPanelW - 28; // 1747
      const goldPanelY = bottomRowY;
      this.draw9Slice('panelFrame9-Slice', goldPanelX, goldPanelY, goldPanelW, goldPanelH);

      const goldCoinTex = this.textures.get('icon_gold');
      if (goldCoinTex && goldCoinTex.complete && goldCoinTex.naturalWidth > 0) {
        this.ctx.drawImage(goldCoinTex, goldPanelX + 8, goldPanelY + 9, 16, 16);
      }
      this.ctx.fillStyle = '#ffd60a';
      this.ctx.font = this.getFont(7);
      this.ctx.textAlign = 'right';
      this.ctx.fillText(`${this.player.gold.toLocaleString()}`, goldPanelX + goldPanelW - 10, goldPanelY + 21);
      this.ctx.textAlign = 'start';

      // 2. Materials Button (Center Right, to the left of Gold)
      const matW = 108;
      const matH = 34;
      const matX = goldPanelX - matW - 12; // 1627
      const matY = bottomRowY;
      const isHoverMat = this.mouseX >= matX && this.mouseX <= matX + matW && this.mouseY >= matY && this.mouseY <= matY + matH;
      this.draw9Slice(isHoverMat ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', matX, matY, matW, matH);

      this.ctx.fillStyle = isHoverMat ? '#ffffff' : '#94a3b8';
      this.ctx.font = this.getFont(7);
      this.ctx.textAlign = 'center';
      this.ctx.fillText('MATERIALS', matX + matW / 2, matY + 21);
      this.ctx.textAlign = 'start';

      // 3. Sort Bag Button (To the left of Materials Button)
      const sortW = 108;
      const sortH = 34;
      const sortX = matX - sortW - 12; // 1507
      const sortY = bottomRowY;
      const isHoverSort = this.mouseX >= sortX && this.mouseX <= sortX + sortW && this.mouseY >= sortY && this.mouseY <= sortY + sortH;
      this.draw9Slice(isHoverSort ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', sortX, sortY, sortW, sortH);

      this.ctx.fillStyle = isHoverSort ? '#fef08a' : '#e2e8f0';
      this.ctx.font = this.getFont(7);
      this.ctx.textAlign = 'center';
      this.ctx.fillText('SORT BAG', sortX + sortW / 2, sortY + 21);
      this.ctx.textAlign = 'start';
    } else {
      // --- TAB 2: MATERIALS (Crafting Alloys & Arcane Essences) ---
      const matList: { key: string; name: string; count: number; desc: string; icon: string; color: string }[] = [
        { key: 'scrap', name: 'Iron Scraps', count: this.player.materials.ironScraps, desc: 'Base metal salvaged from normal & magic gear.', icon: 'mat_scrap', color: '#cbd5e1' },
        { key: 'dust', name: 'Arcane Dust', count: this.player.materials.arcaneDust, desc: 'Enchanted residue extracted from magic & rare gear.', icon: 'mat_arcane_dust', color: '#60a5fa' },
        { key: 'ingot', name: 'Forged Ingot', count: this.player.materials.forgedIngot, desc: 'High-grade tempered alloy for advanced masterwork.', icon: 'mat_forged_steel', color: '#facc15' },
        { key: 'void', name: 'Void Core', count: this.player.materials.voidCore, desc: 'Condensed eldritch singularity for corrupting items.', icon: 'mat_void_core', color: '#c084fc' }
      ];

      const rowH = 48;
      const rowGap = 16;
      let hoveredMaterial: { name: string; desc: string; color: string } | null = null;

      for (let m = 0; m < matList.length; m++) {
        const mat = matList[m];
        const ry = gridStartY + 10 + m * (rowH + rowGap);

        // Icon Box with lace/ornate frame (panelFrame9-Slice)
        this.draw9Slice('panelFrame9-Slice', gridStartX, ry, 48, 48);

        const iconTex = this.textures.get(mat.icon);
        if (iconTex && iconTex.complete && iconTex.naturalWidth > 0) {
          this.ctx.drawImage(iconTex, gridStartX + 8, ry + 8, 32, 32);
        }

        // Amount Badge right next to the material slot (shifted right by 16px)
        this.ctx.fillStyle = '#fef08a';
        this.ctx.font = this.getFont(7);
        this.ctx.fillText(`x${mat.count}`, gridStartX + 64, ry + 29);

        // Hover detection on the material slot / item entry
        const isHoverSlot = this.mouseX >= gridStartX && this.mouseX <= gridStartX + 120 && this.mouseY >= ry && this.mouseY <= ry + 48;
        if (isHoverSlot) {
          hoveredMaterial = { name: mat.name, desc: mat.desc, color: mat.color };
        }
      }

      if (hoveredMaterial && !this.draggedItem && !this.contextMenu) {
        // Material Tooltip (Clean: Name + CRAFTING MATERIAL, without white description text)
        const tipW = 180;
        const tipH = 52;
        const tipX = Math.min(this.mouseX + 16, this.canvas.width - tipW - 12);
        const tipY = Math.min(this.mouseY, this.canvas.height - tipH - 12);

        this.ctx.fillStyle = '#0b0c10';
        this.ctx.fillRect(tipX + 4, tipY + 4, tipW - 8, tipH - 8);
        this.draw9Slice('mainPanel9-Slice', tipX, tipY, tipW, tipH);
        this.ctx.fillStyle = hoveredMaterial.color;
        this.ctx.font = this.getFont(9);
        this.ctx.fillText(hoveredMaterial.name.toUpperCase(), tipX + 14, tipY + 24);

        this.ctx.fillStyle = '#94a3b8';
        this.ctx.font = this.getFont(7);
        this.ctx.fillText('CRAFTING MATERIAL', tipX + 14, tipY + 40);
      }

      // Materials Tab: Layout no rodapé: [SORT BAG / voltar] [MATERIALS] [GOLD]
      const bottomRowY = invPanelY + invPanelH - 53;

      // 1. Gold Display (Far Right)
      const goldPanelW = 120;
      const goldPanelH = 34;
      const goldPanelX = rightPanelX + rightPanelW - goldPanelW - 28;
      const goldPanelY = bottomRowY;
      this.draw9Slice('panelFrame9-Slice', goldPanelX, goldPanelY, goldPanelW, goldPanelH);

      const goldCoinTex = this.textures.get('icon_gold');
      if (goldCoinTex && goldCoinTex.complete && goldCoinTex.naturalWidth > 0) {
        this.ctx.drawImage(goldCoinTex, goldPanelX + 8, goldPanelY + 9, 16, 16);
      }
      this.ctx.fillStyle = '#ffd60a';
      this.ctx.font = this.getFont(7);
      this.ctx.textAlign = 'right';
      this.ctx.fillText(`${this.player.gold.toLocaleString()}`, goldPanelX + goldPanelW - 10, goldPanelY + 21);
      this.ctx.textAlign = 'start';

      // 2. Materials Button (Active Tab)
      const matW = 108;
      const matH = 34;
      const matX = goldPanelX - matW - 12;
      const matY = bottomRowY;

      this.draw9Slice('buttonHovered9-Slice', matX, matY, matW, matH);
      this.ctx.fillStyle = '#fef08a';
      this.ctx.font = this.getFont(7);
      this.ctx.textAlign = 'center';
      this.ctx.fillText('MATERIALS', matX + matW / 2, matY + 21);
      this.ctx.textAlign = 'start';
    }

    // 6b. CENTER NPC INTERACTION MODAL (When talking to a Town NPC)
    if (this.activeNPCId) {
      const npcHovered = this.drawNPCCenterModal();
      if (npcHovered) hovered = npcHovered;
    }

    // 7. Tooltip & Comparison
    if (hovered && !this.draggedItem && !this.contextMenu) {
      const isShiftHeld = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
      let equippedCompare: EquipmentItem | null = null;

      // Only compare if hovered item is not already equipped and user holds Shift
      const isAlreadyEquipped = Object.values(this.equipment).some(eq => eq === hovered);
      if (isShiftHeld && !isAlreadyEquipped && hovered.slot) {
        const rawSlot = String(hovered.slot).toLowerCase();
        if (rawSlot === 'ring') {
          // Compare with ring1 or ring2 if equipped
          equippedCompare = this.equipment.ring1 || this.equipment.ring2 || null;
        } else {
          const slotKey = rawSlot as keyof GameEngine['equipment'];
          if (this.equipment[slotKey]) {
            equippedCompare = this.equipment[slotKey] as EquipmentItem;
          }
        }
      }

      if (equippedCompare) {
        // Calculate dynamic width based on font scale
        const scaleFactor = Math.max(1.0, this.fontScale / 1.3);
        const cardW = Math.max(300, Math.round(300 * Math.min(1.4, scaleFactor)));
        const gap = 16;
        const totalW = cardW * 2 + gap;

        // Position dual tooltips side by side near cursor or clamped to screen
        let leftX = this.mouseX + 18;
        if (leftX + totalW > this.canvas.width - 16) {
          leftX = this.mouseX - totalW - 18;
        }
        if (leftX < 16) leftX = 16;

        const rightX = leftX + cardW + gap;
        let topY = this.mouseY + 18;
        // Check estimated tooltip height so dual cards stay aligned and flip together if near bottom
        const hasImplicit = !!(hovered.implicit && hovered.implicit.value);
        const lineCount = (hasImplicit ? 1 : 0) + (hovered.prefixes?.length || 0) + (hovered.suffixes?.length || 0) + (hovered.isTainted && hovered.taintedPower ? 1 : 0);
        const estH = Math.max(90, Math.round(52 * scaleFactor) + lineCount * Math.round(Math.max(7, Math.round(9 * scaleFactor)) * 1.8) + 20);
        if (topY + estH > this.canvas.height - 16) {
          if (this.mouseY - estH - 18 >= 16) {
            topY = this.mouseY - estH - 18;
          }
        }

        // Draw Hovered Bag Item on the Left
        this.drawItemTooltip(hovered, leftX, topY, false);
        // Draw Currently Equipped Item on the Right with [ CURRENTLY EQUIPPED ] badge
        this.drawItemTooltip(equippedCompare, rightX, topY, true);
      } else {
        this.drawItemTooltip(hovered, this.mouseX + 18, this.mouseY + 18, false);
      }
    }

    // 7. Context Menu
    this.drawContextMenu();

    // 8. Dragged Item floating under cursor
    if (this.draggedItem) {
      const item = this.draggedItem.item;
      const iconTex = this.getTexture(item.icon);
      if (iconTex && iconTex.complete && iconTex.naturalWidth > 0) {
        this.ctx.save();
        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
        this.ctx.shadowBlur = 10;
        if (item.spriteRect) {
          this.ctx.drawImage(iconTex, item.spriteRect.x, item.spriteRect.y, item.spriteRect.w, item.spriteRect.h, this.mouseX - 14, this.mouseY - 14, 28, 28);
        } else {
          this.ctx.drawImage(iconTex, this.mouseX - 14, this.mouseY - 14, 28, 28);
        }
        this.ctx.restore();
      }
    }
  }

  private drawContextMenu() {
    if (!this.contextMenu || !this.contextMenu.visible) return;
    const cm = this.contextMenu;
    const isSpellbook = cm.source === 'spellbook';
    const cmW = isSpellbook ? 190 : 140;
    const optH = isSpellbook ? 26 : 24;
    const startOffsetY = isSpellbook ? 34 : 26;
    const cmH = startOffsetY + cm.options.length * optH + 8;

    this.ctx.fillStyle = '#0b0c10';
    this.ctx.fillRect(cm.x + 4, cm.y + 4, cmW - 8, cmH - 8);
    this.draw9Slice('mainPanel9-Slice', cm.x, cm.y, cmW, cmH);

    // Title Header
    this.ctx.fillStyle = isSpellbook ? '#fef08a' : '#fca5a5';
    this.ctx.font = this.getFont(isSpellbook ? 8 : 7);
    const menuTitle = (cm.title || cm.item?.name || 'MENU');
    this.ctx.fillText(menuTitle, cm.x + 14, cm.y + (isSpellbook ? 20 : 18));

    if (isSpellbook) {
      this.drawOrnateSprite('dividerMiddle', cm.x + 10, cm.y + 24, cmW - 20, 4);
    }

    for (let i = 0; i < cm.options.length; i++) {
      const opt = cm.options[i];
      const oy = cm.y + startOffsetY + i * optH;
      const isOptHover = this.mouseX >= cm.x && this.mouseX <= cm.x + cmW && this.mouseY >= oy && this.mouseY <= oy + optH;

      if (isOptHover) {
        this.ctx.fillStyle = 'rgba(225, 29, 72, 0.25)';
        this.ctx.fillRect(cm.x + 8, oy, cmW - 16, optH - 2);
      }

      this.ctx.fillStyle = isOptHover ? '#fef08a' : '#e2e8f0';
      this.ctx.font = this.getFont(isSpellbook ? 7.5 : 8);
      this.ctx.fillText(`> ${opt.label}`, cm.x + 14, oy + Math.round(optH * 0.65));
    }
  }

  private drawNPCCenterModal(): EquipmentItem | null {
    if (!this.activeNPCId) return null;

    const modalX = 470;
    const modalY = 70;
    const modalW = 930;
    const modalH = 880;

    // 1. Center Modal Background & 9-slice Frame
    this.draw9Slice('mainPanel9-Slice', modalX, modalY, modalW, modalH);

    // Ornate top design
    this.drawOrnateSprite('ornateDesign8', modalX + Math.floor((modalW - 140) / 2), modalY + 8, 140, 18);

    // Close [X] Button (Top Right of Center NPC Modal)
    const closeBtnX = modalX + modalW - 36;
    const closeBtnY = modalY + 12;
    const isCloseHover = this.mouseX >= closeBtnX && this.mouseX <= closeBtnX + 24 && this.mouseY >= closeBtnY && this.mouseY <= closeBtnY + 24;
    this.draw9Slice(isCloseHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', closeBtnX, closeBtnY, 24, 24);
    this.ctx.fillStyle = isCloseHover ? '#f87171' : '#ffffff';
    this.ctx.font = this.getFont(8);
    this.ctx.textAlign = 'center';
    this.ctx.fillText('X', closeBtnX + 12, closeBtnY + 16);
    this.ctx.textAlign = 'left';

    // 2. NPC Header & Retrat Avatar Frame
    const avatarX = modalX + 32;
    const avatarY = modalY + 36;
    const avatarSize = 64;

    // Retrat Frame
    const retratTex = this.textures.get('dialog_retrat');
    if (retratTex) {
      this.ctx.drawImage(retratTex, avatarX, avatarY, avatarSize, avatarSize);
    } else {
      this.draw9Slice('panelFrame9-Slice', avatarX, avatarY, avatarSize, avatarSize);
    }

    // NPC Portrait inside frame
    const portraitTex = this.textures.get(`portrait_${this.activeNPCId}`);
    if (portraitTex) {
      this.ctx.drawImage(portraitTex, avatarX + 8, avatarY + 8, avatarSize - 16, avatarSize - 16);
    } else {
      const npcTexKey = `npc_${this.activeNPCId}`;
      const npcTex = this.textures.get(npcTexKey);
      if (npcTex) {
        const frameH = npcTex.height;
        const frameW = frameH;
        const totalFrames = Math.max(1, Math.floor(npcTex.width / frameW));
        const currentFrame = Math.floor(this.player.animTimer) % totalFrames;
        this.ctx.drawImage(npcTex, currentFrame * frameW, 0, frameW, frameH, avatarX + 8, avatarY + 8, avatarSize - 16, avatarSize - 16);
      }
    }

    // NPC Name & Title
    const nameX = avatarX + avatarSize + 20;
    const npcNames: Record<string, { name: string; title: string }> = {
      guardian: { name: 'VALERIUS, THE ANCIENT GUARDIAN', title: 'Defender of the Realm & Lore Master' },
      shopkeeper: { name: 'BARNABY, WANDERING MERCHANT', title: 'Purveyor of Rare Weapons & Equipment' },
      blacksmith: { name: 'DURGAN, RUNIC BLACKSMITH', title: 'Master of Taint Forge & Steel Refinement' },
      captain: { name: 'CAPTAIN VANCE', title: 'Leader of Mercenaries & Animal Companions' }
    };
    const info = npcNames[this.activeNPCId] || { name: 'TOWN CITIZEN', title: 'Inhabitant' };

    this.ctx.fillStyle = '#fef08a';
    this.ctx.font = this.getFont(10);
    this.ctx.fillText(info.name, nameX, avatarY + 22);

    this.ctx.fillStyle = '#94a3b8';
    this.ctx.font = this.getFont(7);
    this.ctx.fillText(info.title, nameX, avatarY + 40);

    // Divider below NPC profile
    this.drawOrnateSprite('dividerMiddle', modalX + 32, avatarY + avatarSize + 12, modalW - 64, 12);

    // 3. NPC-Specific Center Content
    let hoveredShopItem: EquipmentItem | null = null;

    if (this.activeNPCId === 'blacksmith') {
      hoveredShopItem = this.drawBlacksmithCenterModal(modalX, modalY, modalW, modalH);
    } else if (this.activeNPCId === 'shopkeeper') {
      // --- SHOPKEEPER MERCHANT STORE ---
      this.ctx.fillStyle = '#fca5a5';
      this.ctx.font = this.getFont(9);
      this.ctx.fillText('MERCHANT WARES (CLICK BUY OR DRAG FROM SATCHEL TO SELL)', modalX + 36, modalY + 155);

      // Refresh Button
      const refBtnX = modalX + modalW - 170;
      const refBtnY = modalY + 138;
      const refBtnW = 140;
      const refBtnH = 28;
      const isRefHover = this.mouseX >= refBtnX && this.mouseX <= refBtnX + refBtnW && this.mouseY >= refBtnY && this.mouseY <= refBtnY + refBtnH;
      this.draw9Slice(isRefHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', refBtnX, refBtnY, refBtnW, refBtnH);
      this.ctx.fillStyle = isRefHover ? '#fef08a' : '#cbd5e1';
      this.ctx.font = this.getFont(7);
      this.ctx.textAlign = 'center';
      this.ctx.fillText('RESTOCK (25G)', refBtnX + refBtnW / 2, refBtnY + 17);
      this.ctx.textAlign = 'left';

      // Grid of Wares (2 columns x 3 rows)
      const startCardX = modalX + 32;
      const startCardY = modalY + 185;
      const cardW = 415;
      const cardH = 92;
      const cardGapX = 20;
      const cardGapY = 16;

      for (let i = 0; i < this.shopkeeperItems.length; i++) {
        const entry = this.shopkeeperItems[i];
        const col = i % 2;
        const row = Math.floor(i / 2);
        const cx = startCardX + col * (cardW + cardGapX);
        const cy = startCardY + row * (cardH + cardGapY);

        const isCardHover = this.mouseX >= cx && this.mouseX <= cx + cardW && this.mouseY >= cy && this.mouseY <= cy + cardH;
        this.draw9Slice(isCardHover ? 'buttonHovered9-Slice' : 'mainPanel9-Slice', cx, cy, cardW, cardH);

        // Item Icon Socket
        const iconSize = 48;
        const iconSocketX = cx + 16;
        const iconSocketY = cy + 18;
        this.draw9Slice('panelFrame9-Slice', iconSocketX, iconSocketY, iconSize, iconSize);

        if (entry.item.icon) {
          const iconTex = this.getTexture(entry.item.icon);
          if (iconTex && iconTex.complete && iconTex.naturalWidth > 0) {
            if (entry.item.spriteRect) {
              this.ctx.drawImage(iconTex, entry.item.spriteRect.x, entry.item.spriteRect.y, entry.item.spriteRect.w, entry.item.spriteRect.h, iconSocketX + 12, iconSocketY + 12, 24, 24);
            } else {
              this.ctx.drawImage(iconTex, iconSocketX + 12, iconSocketY + 12, 24, 24);
            }
          }
        }

        // Rarity triangle in top-right of socket
        this.ctx.fillStyle = this.getRarityColor(entry.item.rarity);
        this.ctx.beginPath();
        this.ctx.moveTo(iconSocketX + iconSize - 2, iconSocketY + 2);
        this.ctx.lineTo(iconSocketX + iconSize - 2, iconSocketY + 10);
        this.ctx.lineTo(iconSocketX + iconSize - 10, iconSocketY + 2);
        this.ctx.closePath();
        this.ctx.fill();

        // Item Name & Details
        this.ctx.fillStyle = this.getRarityColor(entry.item.rarity);
        this.ctx.font = this.getFont(8);
        const displayName = entry.item.name.length > 20 ? entry.item.name.substring(0, 19) + '...' : entry.item.name;
        this.ctx.fillText(displayName, cx + 76, cy + 30);

        this.ctx.fillStyle = '#94a3b8';
        this.ctx.font = this.getFont(6);
        this.ctx.fillText(`${entry.item.slot.toUpperCase()} • ILVL ${entry.item.itemLevel}`, cx + 76, cy + 46);

        // Price badge
        this.ctx.fillStyle = '#ffd60a';
        this.ctx.font = this.getFont(7);
        this.ctx.fillText(`COST: ${entry.cost} GOLD`, cx + 76, cy + 66);

        // Buy Button
        const buyBtnW = 84;
        const buyBtnH = 28;
        const buyBtnX = cx + cardW - buyBtnW - 14;
        const buyBtnY = cy + cardH - buyBtnH - 14;
        const isBuyHover = this.mouseX >= buyBtnX && this.mouseX <= buyBtnX + buyBtnW && this.mouseY >= buyBtnY && this.mouseY <= buyBtnY + buyBtnH;
        const canAfford = this.player.gold >= entry.cost;

        this.draw9Slice(isBuyHover ? 'buttonHovered9-Slice' : (canAfford ? 'buttonNormal9-Slice' : 'buttonPressed9-Slice'), buyBtnX, buyBtnY, buyBtnW, buyBtnH);
        this.ctx.fillStyle = canAfford ? (isBuyHover ? '#fef08a' : '#22c55e') : '#ef4444';
        this.ctx.font = this.getFont(7);
        this.ctx.textAlign = 'center';
        this.ctx.fillText(canAfford ? 'BUY' : 'NO GOLD', buyBtnX + buyBtnW / 2, buyBtnY + 18);
        this.ctx.textAlign = 'left';

        // Hovered check for tooltip
        if (isCardHover && !isBuyHover) {
          hoveredShopItem = entry.item;
        }
      }

      // Sell instructions footer
      this.drawOrnateSprite('dividerMiddle', modalX + 40, modalY + 800, modalW - 80, 10);
      this.ctx.fillStyle = '#94a3b8';
      this.ctx.font = this.getFont(7);
      this.ctx.textAlign = 'center';
      this.ctx.fillText('TIP: DRAG ANY UNWANTED ITEM FROM YOUR SATCHEL INTO THIS WINDOW TO SELL IT FOR GOLD', modalX + modalW / 2, modalY + 835);
      this.ctx.textAlign = 'left';

    } else {
      // --- GUARDIAN / BLACKSMITH / CAPTAIN DIALOGUE BOX ---
      const dialogBoxW = modalW - 80;
      const dialogBoxH = 580;
      const dialogBoxX = modalX + 40;
      const dialogBoxY = modalY + 150;

      this.draw9Slice('mainPanel9-Slice', dialogBoxX, dialogBoxY, dialogBoxW, dialogBoxH);

      // Dialogue Text
      this.ctx.fillStyle = '#fef08a';
      this.ctx.font = this.getFont(9);
      this.ctx.fillText('CONVERSATION & GUIDANCE', dialogBoxX + 32, dialogBoxY + 40);

      this.drawOrnateSprite('dividerMiddle', dialogBoxX + 28, dialogBoxY + 54, dialogBoxW - 56, 10);

      const dialogues: Record<string, string[]> = {
        guardian: [
          '"Greetings, traveler. You stand within Oakhaven, the last bastion of solace in this forsaken valley."',
          '',
          '"Vile horrors and blood fiends have overrun the outlands. The Forsaken Keep to the northeast brews with dark malice."',
          '',
          '"Hone your combat prowess in the wilds, allocate your celestial passives wisely, and reclaim the lost waypoints."',
          '',
          '"May the celestial stars illuminate your path against the creeping doom."'
        ],
        blacksmith: [
          '"Ah! Welcome to the forge. The flames of the ancients burn hot here in the Port of Shadows."',
          '',
          '"I specialize in masterwork refinement and Taint Grafting."',
          '',
          '"Bring me rare armaments and sacrificial unique relics. With enough gold and blood, we will forge equipment fit for demigods."'
        ],
        captain: [
          '"Hail, warrior! Beyond the Iron Bastion lies the searing heat of The Crimson Peaks."',
          '',
          '"My mercenary guild stands ready to deploy beasts and combat companions to aid your march."',
          '',
          '"Ensure your defenses are primed before scaling the volcanic caldera."'
        ]
      };

      const lines = dialogues[this.activeNPCId] || ['"Stay vigilant out there, hero."'];
      let lineY = dialogBoxY + 95;
      for (const line of lines) {
        this.ctx.fillStyle = line.startsWith('"') ? '#f1f5f9' : '#94a3b8';
        this.ctx.font = this.getFont(7);
        this.ctx.fillText(line, dialogBoxX + 32, lineY);
        lineY += 28;
      }

      // Objective box
      const questBoxY = dialogBoxY + dialogBoxH - 130;
      this.draw9Slice('panelFrame9-Slice', dialogBoxX + 28, questBoxY, dialogBoxW - 56, 95);
      this.ctx.fillStyle = '#facc15';
      this.ctx.font = this.getFont(8);
      this.ctx.fillText('CURRENT EXPEDITION OBJECTIVE:', dialogBoxX + 44, questBoxY + 30);

      this.ctx.fillStyle = '#4ade80';
      this.ctx.font = this.getFont(7);
      this.ctx.fillText(`• Clear all combat sectors in Act ${this.currentZone.act || 1} and slay the Apex Blood Overlord.`, dialogBoxX + 44, questBoxY + 58);
    }

    return hoveredShopItem;
  }

  // -------------------------------------------------------------
  // BLACKSMITH & RUNIC FORGE SUBSYSTEM
  // -------------------------------------------------------------
  public setForgeStatus(msg: string, color: string = '#fef08a') {
    this.forgeStatusMessage = msg;
    this.forgeStatusColor = color;
    this.forgeStatusTimer = 4.0;
  }

  public returnItemToSatchel(item: EquipmentItem): boolean {
    const emptySlot = this.inventory.slice(0, GameEngine.INVENTORY_SLOT_COUNT).findIndex(s => s === null);
    if (emptySlot !== -1) {
      this.inventory[emptySlot] = item;
      return true;
    }
    return false;
  }

  public clearForgeItems() {
    if (this.forgeRefineItem) {
      this.returnItemToSatchel(this.forgeRefineItem);
      this.forgeRefineItem = null;
    }
    if (this.forgeSalvageItem) {
      this.returnItemToSatchel(this.forgeSalvageItem);
      this.forgeSalvageItem = null;
      this.cachedSalvageYield = null;
      this.cachedSalvageItemId = null;
    }
    if (this.forgeTaintTargetItem) {
      this.returnItemToSatchel(this.forgeTaintTargetItem);
      this.forgeTaintTargetItem = null;
    }
    if (this.forgeTaintSacrificeItem) {
      this.returnItemToSatchel(this.forgeTaintSacrificeItem);
      this.forgeTaintSacrificeItem = null;
    }
  }

  public closeActiveNPCModal() {
    this.clearForgeItems();
    this.activeNPCId = null;
    this.activeNPCBubble = null;
  }

  public handleForgeDrop(dragged: { item: EquipmentItem; source: 'inventory' | 'equipment'; index?: number; slot?: string }) {
    if (dragged.item.slot === 'potion') {
      this.setForgeStatus('POTIONS CANNOT BE FORGED OR SALVAGED!', '#ef4444');
      audio.play('ui_reject', 0.8);
      return;
    }

    if (this.forgeTab === 'refine') {
      if (dragged.item.isRefineLocked) {
        this.setForgeStatus('CANNOT REFINE: THIS ITEM IS CORRUPTED / REFINE-LOCKED!', '#ef4444');
        audio.play('ui_reject', 0.8);
        return;
      }
      if (this.forgeRefineItem) {
        if (dragged.source === 'inventory' && dragged.index !== undefined) {
          this.inventory[dragged.index] = this.forgeRefineItem;
        } else {
          this.returnItemToSatchel(this.forgeRefineItem);
        }
      } else {
        if (dragged.source === 'inventory' && dragged.index !== undefined) {
          this.inventory[dragged.index] = null;
        } else if (dragged.source === 'equipment' && dragged.slot) {
          this.equipment[dragged.slot as keyof GameEngine['equipment']] = null;
          this.recalculateStats();
        }
      }
      this.forgeRefineItem = dragged.item;
      audio.play('blunt_hit', 0.8);
      this.setForgeStatus(`PLACED ${dragged.item.name.toUpperCase()} ON THE ANVIL.`, '#fde047');
    } else if (this.forgeTab === 'salvage') {
      if (dragged.item.isLocked) {
        this.setForgeStatus('ITEM IS FAVORITED (LOCKED)! CANNOT BE DISMANTLED.', '#ef4444');
        audio.play('ui_reject', 0.8);
        return;
      }
      if (this.forgeSalvageItem) {
        if (dragged.source === 'inventory' && dragged.index !== undefined) {
          this.inventory[dragged.index] = this.forgeSalvageItem;
        } else {
          this.returnItemToSatchel(this.forgeSalvageItem);
        }
      } else {
        if (dragged.source === 'inventory' && dragged.index !== undefined) {
          this.inventory[dragged.index] = null;
        } else if (dragged.source === 'equipment' && dragged.slot) {
          this.equipment[dragged.slot as keyof GameEngine['equipment']] = null;
          this.recalculateStats();
        }
      }
      this.forgeSalvageItem = dragged.item;
      audio.play('blunt_hit', 0.8);
      this.setForgeStatus(`READY TO DISMANTLE ${dragged.item.name.toUpperCase()}.`, '#93c5fd');
    } else if (this.forgeTab === 'taint') {
      const isSacrificeZone = (this.mouseX >= 520 && this.mouseX <= 660 && this.mouseY >= 530 && this.mouseY <= 660) ||
        (dragged.item.rarity === 'Unique' && this.forgeTaintTargetItem && !this.forgeTaintSacrificeItem);

      if (isSacrificeZone) {
        if (dragged.item.rarity !== 'Unique') {
          this.setForgeStatus('SACRIFICIAL ITEM MUST BE A UNIQUE RELIC!', '#ef4444');
          audio.play('ui_reject', 0.8);
          return;
        }
        if (this.forgeTaintSacrificeItem) {
          if (dragged.source === 'inventory' && dragged.index !== undefined) {
            this.inventory[dragged.index] = this.forgeTaintSacrificeItem;
          } else {
            this.returnItemToSatchel(this.forgeTaintSacrificeItem);
          }
        } else {
          if (dragged.source === 'inventory' && dragged.index !== undefined) {
            this.inventory[dragged.index] = null;
          } else if (dragged.source === 'equipment' && dragged.slot) {
            this.equipment[dragged.slot as keyof GameEngine['equipment']] = null;
            this.recalculateStats();
          }
        }
        this.forgeTaintSacrificeItem = dragged.item;
        audio.play('blunt_hit', 0.8);
        this.setForgeStatus(`SACRIFICE OFFERED: ${dragged.item.name.toUpperCase()}.`, '#fca5a5');
      } else {
        if (dragged.item.rarity !== 'Rare' && dragged.item.rarity !== 'Unique') {
          this.setForgeStatus('TARGET RELIC MUST BE RARE OR UNIQUE!', '#ef4444');
          audio.play('ui_reject', 0.8);
          return;
        }
        if ((dragged.item.refineLevel || 0) < 9) {
          this.setForgeStatus('TARGET RELIC MUST BE AT LEAST REFINE +9 (+9 OR +10)!', '#ef4444');
          audio.play('ui_reject', 0.8);
          return;
        }
        if (dragged.item.isTainted || dragged.item.isRefineLocked) {
          this.setForgeStatus('CANNOT CORRUPT: ITEM IS ALREADY TAINTED / LOCKED!', '#ef4444');
          audio.play('ui_reject', 0.8);
          return;
        }
        if (this.forgeTaintTargetItem) {
          if (dragged.source === 'inventory' && dragged.index !== undefined) {
            this.inventory[dragged.index] = this.forgeTaintTargetItem;
          } else {
            this.returnItemToSatchel(this.forgeTaintTargetItem);
          }
        } else {
          if (dragged.source === 'inventory' && dragged.index !== undefined) {
            this.inventory[dragged.index] = null;
          } else if (dragged.source === 'equipment' && dragged.slot) {
            this.equipment[dragged.slot as keyof GameEngine['equipment']] = null;
            this.recalculateStats();
          }
        }
        this.forgeTaintTargetItem = dragged.item;
        audio.play('blunt_hit', 0.8);
        this.setForgeStatus(`TARGET PLACED: ${dragged.item.name.toUpperCase()}.`, '#c084fc');
      }
    }
  }

  public executeForgeRefine() {
    if (!this.forgeRefineItem) return;
    const item = this.forgeRefineItem;
    if (item.isRefineLocked) {
      this.setForgeStatus('CANNOT REFINE: THIS ITEM IS CORRUPTED / REFINE-LOCKED!', '#ef4444');
      audio.play('ui_reject', 0.8);
      return;
    }

    const currentLvl = item.refineLevel || 0;
    const req = ItemGenerator.getRefineRequirements(currentLvl, item.itemLevel);
    if (req.isMaxLevel) {
      this.setForgeStatus('ITEM HAS REACHED MAXIMUM MASTERWORK (+10)!', '#facc15');
      audio.play('ui_click', 0.5);
      return;
    }

    const mats = this.player.materials;
    if (
      mats.ironScraps < req.ironScraps ||
      mats.arcaneDust < req.arcaneDust ||
      mats.forgedIngot < req.forgedIngot ||
      mats.voidCore < req.voidCore
    ) {
      this.setForgeStatus('INSUFFICIENT FORGING MATERIALS!', '#ef4444');
      audio.play('ui_reject', 0.8);
      return;
    }

    if (this.player.gold < req.goldCost) {
      this.setForgeStatus(`INSUFFICIENT GOLD! NEED ${req.goldCost} GOLD.`, '#ef4444');
      audio.play('ui_reject', 0.8);
      return;
    }

    // Deduct materials & fee
    mats.ironScraps -= req.ironScraps;
    mats.arcaneDust -= req.arcaneDust;
    mats.forgedIngot -= req.forgedIngot;
    mats.voidCore -= req.voidCore;
    this.player.gold -= req.goldCost;

    const roll = Math.random() * 100.0;
    if (roll <= req.successRate) {
      item.refineLevel = req.targetLevel;
      if (req.targetLevel === 10) {
        audio.play('level_up', 1.0);
        this.setForgeStatus('MASTERWORK TRANSCENDENCE! ITEM ASCENDED TO +10!', '#fde047');
      } else {
        audio.play('item_rare', 0.9);
        this.setForgeStatus(`REFINEMENT SUCCESS! ITEM UPGRADED TO +${item.refineLevel}!`, '#22c55e');
      }
    } else {
      if (req.targetLevel >= 5) {
        // High risk: 100% regression
        item.refineLevel = Math.max(0, currentLvl - 1);
        audio.play('player_hurt', 0.9);
        this.setForgeStatus(`REFINEMENT FAILED! HIGH-RISK PENALTY: DEGRADED TO +${item.refineLevel}!`, '#ef4444');
      } else {
        // Safe: retains level
        audio.play('blunt_hit', 0.9);
        this.setForgeStatus(`REFINEMENT FAILED! MATERIALS CONSUMED (RETAINED +${currentLvl}).`, '#f97316');
      }
    }

    this.recalculateStats();
  }

  public executeForgeSalvage() {
    if (!this.forgeSalvageItem) return;
    const item = this.forgeSalvageItem;
    if (item.isLocked) {
      this.setForgeStatus('PROTECTED: CANNOT SALVAGE FAVORITED / LOCKED ITEM!', '#ef4444');
      audio.play('ui_reject', 0.8);
      return;
    }

    const sYield = ItemGenerator.calculateSalvageYield(item);
    if (this.player.gold < sYield.goldFee) {
      this.setForgeStatus(`INSUFFICIENT GOLD FOR DISMANTLE FEE (${sYield.goldFee}G)!`, '#ef4444');
      audio.play('ui_reject', 0.8);
      return;
    }

    this.player.gold -= sYield.goldFee;
    this.player.materials.ironScraps += sYield.ironScraps;
    this.player.materials.arcaneDust += sYield.arcaneDust;
    this.player.materials.forgedIngot += sYield.forgedIngot;
    this.player.materials.voidCore += sYield.voidCore;

    const parts: string[] = [];
    if (sYield.ironScraps) parts.push(`+${sYield.ironScraps} Scraps`);
    if (sYield.arcaneDust) parts.push(`+${sYield.arcaneDust} Dust`);
    if (sYield.forgedIngot) parts.push(`+${sYield.forgedIngot} Ingot`);
    if (sYield.voidCore) parts.push(`+${sYield.voidCore} Void Core`);

    this.setForgeStatus(`DISMANTLE SUCCESS: RECOVERED ${parts.join(', ')}!`, '#22c55e');
    audio.play('coin', 0.8);
    audio.play('blunt_hit', 0.8);

    this.forgeSalvageItem = null;
  }

  public executeBatchSalvage(targetRarity: 'Normal' | 'Magic') {
    let totalScraps = 0;
    let totalDust = 0;
    let totalFee = 0;
    let count = 0;

    for (let i = 0; i < GameEngine.INVENTORY_SLOT_COUNT; i++) {
      const item = this.inventory[i];
      if (item && item.rarity === targetRarity && !item.isLocked && item.slot !== 'potion') {
        const sYield = ItemGenerator.calculateSalvageYield(item);
        totalFee += sYield.goldFee;
        count++;
      }
    }

    if (count === 0) {
      this.setForgeStatus(`NO UNLOCKED ${targetRarity.toUpperCase()} GEAR FOUND IN SATCHEL.`, '#94a3b8');
      audio.play('ui_click', 0.5);
      return;
    }

    if (this.player.gold < totalFee) {
      this.setForgeStatus(`INSUFFICIENT GOLD FOR BATCH SALVAGE (${totalFee}G NEEDED)!`, '#ef4444');
      audio.play('ui_reject', 0.8);
      return;
    }

    this.player.gold -= totalFee;

    for (let i = 0; i < GameEngine.INVENTORY_SLOT_COUNT; i++) {
      const item = this.inventory[i];
      if (item && item.rarity === targetRarity && !item.isLocked && item.slot !== 'potion') {
        const sYield = ItemGenerator.calculateSalvageYield(item);
        totalScraps += sYield.ironScraps;
        totalDust += sYield.arcaneDust;
        this.inventory[i] = null;
      }
    }

    this.player.materials.ironScraps += totalScraps;
    this.player.materials.arcaneDust += totalDust;

    this.setForgeStatus(`SALVAGED ${count} ${targetRarity.toUpperCase()} ITEMS (+${totalScraps} Scraps, +${totalDust} Dust)!`, '#22c55e');
    audio.play('coin', 0.9);
    audio.play('blunt_hit', 0.9);
  }

  public executeForgeTaint() {
    if (!this.forgeTaintTargetItem || !this.forgeTaintSacrificeItem) {
      this.setForgeStatus('PLACE BOTH A TARGET AND A SACRIFICIAL UNIQUE RELIC!', '#ef4444');
      audio.play('ui_reject', 0.8);
      return;
    }

    const target = this.forgeTaintTargetItem;
    const sacrifice = this.forgeTaintSacrificeItem;

    if (target.rarity !== 'Rare' && target.rarity !== 'Unique') {
      this.setForgeStatus('TARGET RELIC MUST BE RARE OR UNIQUE!', '#ef4444');
      audio.play('ui_reject', 0.8);
      return;
    }

    if ((target.refineLevel || 0) < 9) {
      this.setForgeStatus('TARGET RELIC MUST BE AT LEAST REFINE +9 (+9 OR +10)!', '#ef4444');
      audio.play('ui_reject', 0.8);
      return;
    }

    if (sacrifice.rarity !== 'Unique') {
      this.setForgeStatus('SACRIFICIAL ITEM MUST BE A UNIQUE RELIC!', '#ef4444');
      audio.play('ui_reject', 0.8);
      return;
    }

    if (target.isTainted || target.isRefineLocked || target.isBrick) {
      this.setForgeStatus('CANNOT CORRUPT: ITEM IS ALREADY TAINTED / LOCKED!', '#ef4444');
      audio.play('ui_reject', 0.8);
      return;
    }

    const fee = Math.floor(25000 + target.itemLevel * 1500);
    if (this.player.gold < fee) {
      this.setForgeStatus(`INSUFFICIENT GOLD FOR ELDRITCH RITUAL (${fee} GOLD)!`, '#ef4444');
      audio.play('ui_reject', 0.8);
      return;
    }

    this.player.gold -= fee;
    this.forgeTaintSacrificeItem = null;

    const res = ItemGenerator.executeTaintForge(target, sacrifice);
    if (res.outcome === 'awakening') {
      audio.play('item_unique', 1.0);
      this.setForgeStatus(res.message, '#4ade80');
    } else if (res.outcome === 'mutation') {
      audio.play('item_rare', 0.9);
      this.setForgeStatus(res.message, '#facc15');
    } else if (res.outcome === 'brick') {
      audio.play('player_hurt', 0.9);
      this.setForgeStatus(res.message, '#f97316');
    } else {
      audio.play('player_hurt', 1.0);
      if (res.itemDestroyed) {
        this.forgeTaintTargetItem = null;
        if (res.compensation) {
          this.player.materials.arcaneDust += res.compensation.arcaneDust;
          this.player.materials.forgedIngot += res.compensation.forgedIngot;
        }
      }
      this.setForgeStatus(res.message, '#ef4444');
    }

    this.recalculateStats();
  }

  private handleBlacksmithMouseDown(modalX: number, modalY: number, modalW: number, _modalH: number): boolean {
    const tabStartX = modalX + 32;
    const tabY = modalY + 130;
    const tabH = 34;
    const tabW = 280;
    const tabGap = 13;

    // 1. Navigation Tab Clicks
    for (let t = 0; t < 3; t++) {
      const tx = tabStartX + t * (tabW + tabGap);
      if (this.mouseX >= tx && this.mouseX <= tx + tabW && this.mouseY >= tabY && this.mouseY <= tabY + tabH) {
        const tabs: ('refine' | 'salvage' | 'taint')[] = ['refine', 'salvage', 'taint'];
        if (this.forgeTab !== tabs[t]) {
          this.clearForgeItems();
          this.forgeTab = tabs[t];
          audio.play('ui_click', 0.6);
        }
        return true;
      }
    }

    const innerX = tabStartX;
    const innerY = modalY + 170;
    const innerW = modalW - 64;

    // 2. TAB SPECIFIC CLICKS
    if (this.forgeTab === 'refine') {
      const slotX = innerX + 80;
      const slotY = innerY + 100;
      const slotSize = 120;
      if (this.mouseX >= slotX && this.mouseX <= slotX + slotSize && this.mouseY >= slotY && this.mouseY <= slotY + slotSize) {
        if (this.forgeRefineItem) {
          this.returnItemToSatchel(this.forgeRefineItem);
          this.forgeRefineItem = null;
          audio.play('ui_click', 0.6);
          this.setForgeStatus('REMOVED ITEM FROM THE ANVIL.', '#94a3b8');
          return true;
        }
      }

      const rightX = innerX + 260;
      const rightW = innerW - 290;
      const btnW = 280;
      const btnH = 46;
      const btnX = rightX + rightW - btnW;
      const btnY = innerY + 440;
      if (this.mouseX >= btnX && this.mouseX <= btnX + btnW && this.mouseY >= btnY && this.mouseY <= btnY + btnH) {
        this.executeForgeRefine();
        return true;
      }
    } else if (this.forgeTab === 'salvage') {
      const slotX = innerX + 80;
      const slotY = innerY + 100;
      const slotSize = 120;
      if (this.mouseX >= slotX && this.mouseX <= slotX + slotSize && this.mouseY >= slotY && this.mouseY <= slotY + slotSize) {
        if (this.forgeSalvageItem) {
          this.returnItemToSatchel(this.forgeSalvageItem);
          this.forgeSalvageItem = null;
          audio.play('ui_click', 0.6);
          this.setForgeStatus('REMOVED ITEM FROM SALVAGE SLOT.', '#94a3b8');
          return true;
        }
      }

      const rightX = innerX + 260;
      const rightW = innerW - 290;
      const btnW = 280;
      const btnH = 46;
      const btnX = rightX + rightW - btnW;
      const btnY = innerY + 440;
      if (this.mouseX >= btnX && this.mouseX <= btnX + btnW && this.mouseY >= btnY && this.mouseY <= btnY + btnH) {
        this.executeForgeSalvage();
        return true;
      }
    } else if (this.forgeTab === 'taint') {
      const slot1X = innerX + 32;
      const slot1Y = innerY + 115;
      const sSize = 110;
      if (this.mouseX >= slot1X && this.mouseX <= slot1X + sSize && this.mouseY >= slot1Y && this.mouseY <= slot1Y + sSize) {
        if (this.forgeTaintTargetItem) {
          this.returnItemToSatchel(this.forgeTaintTargetItem);
          this.forgeTaintTargetItem = null;
          audio.play('ui_click', 0.6);
          this.setForgeStatus('REMOVED TARGET RELIC.', '#94a3b8');
          return true;
        }
      }

      const slot2X = innerX + 32;
      const slot2Y = innerY + 300;
      if (this.mouseX >= slot2X && this.mouseX <= slot2X + sSize && this.mouseY >= slot2Y && this.mouseY <= slot2Y + sSize) {
        if (this.forgeTaintSacrificeItem) {
          this.returnItemToSatchel(this.forgeTaintSacrificeItem);
          this.forgeTaintSacrificeItem = null;
          audio.play('ui_click', 0.6);
          this.setForgeStatus('REMOVED SACRIFICIAL RELIC.', '#94a3b8');
          return true;
        }
      }

      const rightX = innerX + 175;
      const rightW = innerW - 195;
      const btnW = 260;
      const btnH = 46;
      const btnX = rightX + rightW - btnW;
      const btnY = innerY + 580;
      if (this.mouseX >= btnX && this.mouseX <= btnX + btnW && this.mouseY >= btnY && this.mouseY <= btnY + btnH) {
        this.executeForgeTaint();
        return true;
      }
    }

    return false;
  }

  private drawBlacksmithCenterModal(modalX: number, modalY: number, modalW: number, modalH: number): EquipmentItem | null {
    let hoveredForgeItem: EquipmentItem | null = null;

    // 1. TABS: REFINE / SALVAGE / TAINT (Lifted up directly under header divider)
    const tabStartX = modalX + 32;
    const tabY = modalY + 130;
    const tabH = 34;
    const tabW = 280;
    const tabGap = 13;
    const tabs: { id: 'refine' | 'salvage' | 'taint'; label: string }[] = [
      { id: 'refine', label: 'REFINE' },
      { id: 'salvage', label: 'SALVAGE' },
      { id: 'taint', label: 'TAINT' }
    ];

    for (let t = 0; t < 3; t++) {
      const tx = tabStartX + t * (tabW + tabGap);
      const tab = tabs[t];
      const isActive = this.forgeTab === tab.id;
      const isHover = this.mouseX >= tx && this.mouseX <= tx + tabW && this.mouseY >= tabY && this.mouseY <= tabY + tabH;

      this.draw9Slice(isActive ? 'buttonHovered9-Slice' : (isHover ? 'buttonNormal9-Slice' : 'buttonPressed9-Slice'), tx, tabY, tabW, tabH);
      this.ctx.fillStyle = isActive ? '#fef08a' : (isHover ? '#ffffff' : '#94a3b8');
      this.ctx.font = this.getFont(8);
      this.ctx.textAlign = 'center';
      this.ctx.fillText(tab.label, tx + tabW / 2, tabY + 22);
      this.ctx.textAlign = 'left';
    }

    // 2. MAIN WORK PANEL
    const innerX = tabStartX;
    const innerY = modalY + 170;
    const innerW = modalW - 64;
    const innerH = modalH - 200;
    this.draw9Slice('mainPanel9-Slice', innerX, innerY, innerW, innerH);

    // ==========================================
    // TAB 1: REFINE
    // ==========================================
    if (this.forgeTab === 'refine') {
      this.ctx.fillStyle = '#fef08a';
      this.ctx.font = this.getFont(9);
      this.ctx.fillText('RUNIC ANVIL & STEEL REFINEMENT (+1 TO +10)', innerX + 24, innerY + 32);

      this.ctx.fillStyle = '#94a3b8';
      this.ctx.font = this.getFont(7);
      this.ctx.fillText('Empower equipment with +1.5% base stat scaling per level.', innerX + 24, innerY + 50);
      this.ctx.fillText('Safe up to +4; High Risk (100% regression) from +5.', innerX + 24, innerY + 66);

      this.drawOrnateSprite('dividerMiddle', innerX + 20, innerY + 76, innerW - 40, 10);

      // Left: Anvil Slot (120x120) - SOBER when empty (no hover glow)
      const slotX = innerX + 80;
      const slotY = innerY + 105;
      const slotSize = 120;
      const isSlotHover = this.mouseX >= slotX && this.mouseX <= slotX + slotSize && this.mouseY >= slotY && this.mouseY <= slotY + slotSize;
      const slotFrame = 'panelFrame9-Slice';
      this.draw9Slice(slotFrame, slotX, slotY, slotSize, slotSize);

      if (!this.forgeRefineItem) {
        this.ctx.fillStyle = '#64748b';
        this.ctx.font = this.getFont(8);
        this.ctx.textAlign = 'center';
        this.ctx.fillText('DROP GEAR', slotX + slotSize / 2, slotY + 54);
        this.ctx.fillText('TO REFINE', slotX + slotSize / 2, slotY + 74);
        this.ctx.textAlign = 'left';
      } else {
        const item = this.forgeRefineItem;
        const iconTex = this.getTexture(item.icon);
        if (iconTex && iconTex.complete && iconTex.naturalWidth > 0) {
          if (item.spriteRect) {
            this.ctx.drawImage(iconTex, item.spriteRect.x, item.spriteRect.y, item.spriteRect.w, item.spriteRect.h, slotX + 28, slotY + 28, 64, 64);
          } else {
            this.ctx.drawImage(iconTex, slotX + 28, slotY + 28, 64, 64);
          }
        }

        // Rarity triangle in top-right
        this.ctx.fillStyle = this.getRarityColor(item.rarity);
        this.ctx.beginPath();
        this.ctx.moveTo(slotX + slotSize - 4, slotY + 4);
        this.ctx.lineTo(slotX + slotSize - 4, slotY + 18);
        this.ctx.lineTo(slotX + slotSize - 18, slotY + 4);
        this.ctx.closePath();
        this.ctx.fill();

        // Refine Level Badge (+N) at top-left
        if (item.refineLevel && item.refineLevel > 0) {
          this.ctx.fillStyle = '#fde047';
          this.ctx.font = this.getFont(10);
          this.ctx.fillText(`+${item.refineLevel}`, slotX + 8, slotY + 22);
        }

        // Subtitle below slot
        this.ctx.fillStyle = this.getRarityColor(item.rarity);
        this.ctx.font = this.getFont(8);
        this.ctx.textAlign = 'center';
        const dName = item.name.length > 20 ? item.name.substring(0, 19) + '...' : item.name;
        this.ctx.fillText(dName, slotX + slotSize / 2, slotY + slotSize + 22);

        this.ctx.fillStyle = '#64748b';
        this.ctx.font = this.getFont(6);
        this.ctx.fillText('[CLICK TO REMOVE]', slotX + slotSize / 2, slotY + slotSize + 38);
        this.ctx.textAlign = 'left';

        if (isSlotHover) {
          hoveredForgeItem = item;
        }
      }

      // Right: Refinement Requirements & Stats Preview
      const rightX = innerX + 260;
      const rightY = innerY + 90;
      const rightW = innerW - 290;
      const rightH = 320;
      this.draw9Slice('panelFrame9-Slice', rightX, rightY, rightW, rightH);

      let req: any = null;
      if (!this.forgeRefineItem) {
        this.ctx.fillStyle = '#94a3b8';
        this.ctx.font = this.getFont(8);
        this.ctx.textAlign = 'center';
        this.ctx.fillText('SELECT AN EQUIPMENT PIECE FROM YOUR SATCHEL', rightX + rightW / 2, rightY + 130);
        this.ctx.fillText('DRAG IT HERE TO PREVIEW REFINEMENT COSTS AND UPGRADES.', rightX + rightW / 2, rightY + 155);
        this.ctx.textAlign = 'left';
      } else {
        const item = this.forgeRefineItem;
        const currentLvl = item.refineLevel || 0;
        req = ItemGenerator.getRefineRequirements(currentLvl, item.itemLevel);

        let py = rightY + 30;
        this.ctx.fillStyle = '#fef08a';
        this.ctx.font = this.getFont(9);
        this.ctx.fillText(`CURRENT: +${currentLvl}  ->  TARGET: +${req.targetLevel} ${req.isMaxLevel ? '(MAX MASTERWORK)' : ''}`, rightX + 24, py);

        py += 24;
        this.ctx.fillStyle = '#60a5fa';
        this.ctx.font = this.getFont(7);
        const cumPct = ((currentLvl + (req.isMaxLevel ? 0 : 1)) * 1.5).toFixed(1);
        this.ctx.fillText(`Stat Scaling: +${cumPct}% Cumulative Base Attributes`, rightX + 24, py);
        py += 16;
        this.ctx.fillText(`(+1.5% next level)`, rightX + 24, py);

        py += 24;
        const rateColor = req.successRate >= 90 ? '#4ade80' : (req.successRate >= 50 ? '#facc15' : (req.successRate >= 20 ? '#fb923c' : '#ef4444'));
        this.ctx.fillStyle = rateColor;
        this.ctx.font = this.getFont(8);
        this.ctx.fillText(`Success Rate: ${req.successRate.toFixed(1)}%`, rightX + 24, py);

        py += 24;
        this.ctx.fillStyle = req.targetLevel >= 5 ? '#ef4444' : '#94a3b8';
        this.ctx.font = this.getFont(7);
        if (req.penaltyDesc.includes('(-1 Level on fail)')) {
          const parts = req.penaltyDesc.split('(-1 Level on fail)');
          this.ctx.fillText(`Penalty on Failure: ${parts[0].trim()}`, rightX + 24, py);
          py += 16;
          this.ctx.fillText(`(-1 Level on fail)`, rightX + 24, py);
        } else {
          this.ctx.fillText(`Penalty on Failure: ${req.penaltyDesc}`, rightX + 24, py);
        }

        py += 20;
        this.drawOrnateSprite('dividerMiddle', rightX + 20, py, rightW - 40, 8);
        py += 30; // Mais respiro antes da seção inferior para não encostar na linha divisória

        this.ctx.fillStyle = '#fef08a';
        this.ctx.font = this.getFont(8);
        this.ctx.fillText('REQUIRED INSUMOS & SERVICE FEE:', rightX + 24, py);

        py += 22;
        const mats = this.player.materials;
        const matReqs: string[] = [];
        let hasMats = true;
        if (req.ironScraps > 0) {
          const ok = mats.ironScraps >= req.ironScraps;
          if (!ok) hasMats = false;
          matReqs.push(`Iron Scraps: ${mats.ironScraps}/${req.ironScraps}`);
        }
        if (req.arcaneDust > 0) {
          const ok = mats.arcaneDust >= req.arcaneDust;
          if (!ok) hasMats = false;
          matReqs.push(`Arcane Dust: ${mats.arcaneDust}/${req.arcaneDust}`);
        }
        if (req.forgedIngot > 0) {
          const ok = mats.forgedIngot >= req.forgedIngot;
          if (!ok) hasMats = false;
          matReqs.push(`Forged Ingot: ${mats.forgedIngot}/${req.forgedIngot}`);
        }
        if (req.voidCore > 0) {
          const ok = mats.voidCore >= req.voidCore;
          if (!ok) hasMats = false;
          matReqs.push(`Void Core: ${mats.voidCore}/${req.voidCore}`);
        }

        this.ctx.fillStyle = hasMats ? '#4ade80' : '#ef4444';
        this.ctx.font = this.getFont(7);
        this.ctx.fillText(matReqs.join('   |   ') || 'None', rightX + 24, py);

        py += 24;
        const canAffordGold = this.player.gold >= req.goldCost;
        this.ctx.fillStyle = canAffordGold ? '#ffd60a' : '#ef4444';
        this.ctx.font = this.getFont(8);
        this.ctx.fillText(`Gold Fee: ${req.goldCost} Gold`, rightX + 24, py);

        if (item.isRefineLocked) {
          py += 26;
          this.ctx.fillStyle = '#ef4444';
          this.ctx.font = this.getFont(8);
          this.ctx.fillText('WARNING: ITEM IS CORRUPTED / LOCKED AGAINST REFINEMENT!', rightX + 24, py);
        }
      }

      // Action Button: REFINE EQUIPMENT (Bottom Right aligned)
      const btnW = 280;
      const btnH = 46;
      const btnX = rightX + rightW - btnW;
      const btnY = innerY + 440;

      let canRefine = false;
      if (this.forgeRefineItem && req) {
        const mats = this.player.materials;
        const hasMats = mats.ironScraps >= req.ironScraps && mats.arcaneDust >= req.arcaneDust && mats.forgedIngot >= req.forgedIngot && mats.voidCore >= req.voidCore;
        const canAfford = this.player.gold >= req.goldCost;
        canRefine = !req.isMaxLevel && !this.forgeRefineItem.isRefineLocked && hasMats && canAfford;
      }

      const isBtnHover = this.mouseX >= btnX && this.mouseX <= btnX + btnW && this.mouseY >= btnY && this.mouseY <= btnY + btnH;
      this.draw9Slice(isBtnHover ? 'buttonHovered9-Slice' : (canRefine ? 'buttonNormal9-Slice' : 'buttonPressed9-Slice'), btnX, btnY, btnW, btnH);
      this.ctx.fillStyle = canRefine ? (isBtnHover ? '#fef08a' : '#22c55e') : '#ef4444';
      this.ctx.font = this.getFont(9);
      this.ctx.textAlign = 'center';
      this.ctx.fillText('REFINE EQUIPMENT', btnX + btnW / 2, btnY + 29);
      this.ctx.textAlign = 'left';

      // Status Feedback Message
      if (this.forgeStatusTimer > 0) {
        this.ctx.fillStyle = this.forgeStatusColor;
        this.ctx.font = this.getFont(8);
        this.ctx.textAlign = 'center';
        this.ctx.fillText(this.forgeStatusMessage, innerX + innerW / 2, innerY + 520);
        this.ctx.textAlign = 'left';
      }
    }

    // ==========================================
    // TAB 2: SALVAGE
    // ==========================================
    else if (this.forgeTab === 'salvage') {
      this.ctx.fillStyle = '#fef08a';
      this.ctx.font = this.getFont(9);
      this.ctx.fillText('SALVAGE & RESOURCE RECYCLING', innerX + 24, innerY + 32);

      this.ctx.fillStyle = '#94a3b8';
      this.ctx.font = this.getFont(7);
      this.ctx.fillText('Dismantle armaments into precious forging alloys.', innerX + 24, innerY + 50);
      this.ctx.fillText('Favorited items ([STAR]) are strictly protected against salvage.', innerX + 24, innerY + 66);

      this.drawOrnateSprite('dividerMiddle', innerX + 20, innerY + 76, innerW - 40, 10);

      // Left: Dismantle Slot (120x120) - Always sober bordered slot (panelFrame9-Slice), no red hover glow
      const slotX = innerX + 80;
      const slotY = innerY + 105;
      const slotSize = 120;
      const isSlotHover = this.mouseX >= slotX && this.mouseX <= slotX + slotSize && this.mouseY >= slotY && this.mouseY <= slotY + slotSize;
      this.draw9Slice('panelFrame9-Slice', slotX, slotY, slotSize, slotSize);

      if (!this.forgeSalvageItem) {
        this.ctx.fillStyle = '#64748b';
        this.ctx.font = this.getFont(8);
        this.ctx.textAlign = 'center';
        this.ctx.fillText('DROP GEAR', slotX + slotSize / 2, slotY + 54);
        this.ctx.fillText('TO SALVAGE', slotX + slotSize / 2, slotY + 74);
        this.ctx.textAlign = 'left';
      } else {
        const item = this.forgeSalvageItem;
        const iconTex = this.getTexture(item.icon);
        if (iconTex && iconTex.complete && iconTex.naturalWidth > 0) {
          if (item.spriteRect) {
            this.ctx.drawImage(iconTex, item.spriteRect.x, item.spriteRect.y, item.spriteRect.w, item.spriteRect.h, slotX + 28, slotY + 28, 64, 64);
          } else {
            this.ctx.drawImage(iconTex, slotX + 28, slotY + 28, 64, 64);
          }
        }

        // Rarity triangle
        this.ctx.fillStyle = this.getRarityColor(item.rarity);
        this.ctx.beginPath();
        this.ctx.moveTo(slotX + slotSize - 4, slotY + 4);
        this.ctx.lineTo(slotX + slotSize - 4, slotY + 18);
        this.ctx.lineTo(slotX + slotSize - 18, slotY + 4);
        this.ctx.closePath();
        this.ctx.fill();

        // Lock star if locked
        if (item.isLocked) {
          const starTex = this.textures.get('star_favorite');
          if (starTex) {
            this.ctx.drawImage(starTex, 0, 0, 16, 16, slotX + 6, slotY + 6, 20, 20);
          }
        }

        this.ctx.fillStyle = this.getRarityColor(item.rarity);
        this.ctx.font = this.getFont(8);
        this.ctx.textAlign = 'center';
        const dName = item.name.length > 20 ? item.name.substring(0, 19) + '...' : item.name;
        this.ctx.fillText(dName, slotX + slotSize / 2, slotY + slotSize + 22);

        this.ctx.fillStyle = '#64748b';
        this.ctx.font = this.getFont(6);
        this.ctx.fillText('[CLICK TO REMOVE]', slotX + slotSize / 2, slotY + slotSize + 38);
        this.ctx.textAlign = 'left';

        if (isSlotHover) {
          hoveredForgeItem = item;
        }
      }

      // Right: Salvage Yield Details
      const rightX = innerX + 260;
      const rightY = innerY + 90;
      const rightW = innerW - 290;
      const rightH = 320;
      this.draw9Slice('panelFrame9-Slice', rightX, rightY, rightW, rightH);

      let sYield: any = null;
      if (!this.forgeSalvageItem) {
        this.cachedSalvageYield = null;
        this.cachedSalvageItemId = null;
        this.ctx.fillStyle = '#94a3b8';
        this.ctx.font = this.getFont(8);
        this.ctx.textAlign = 'center';
        this.ctx.fillText('PLACE ANY ARMAMENT TO PREVIEW MATERIAL YIELD.', rightX + rightW / 2, rightY + 130);
        this.ctx.fillText('DISMANTLE ITEM WILL DESTROY IT AND EXTRACT ALLOYS.', rightX + rightW / 2, rightY + 155);
        this.ctx.textAlign = 'left';
      } else {
        const item = this.forgeSalvageItem;
        if (!this.cachedSalvageYield || this.cachedSalvageItemId !== item.uid) {
          this.cachedSalvageYield = ItemGenerator.calculateSalvageYield(item);
          this.cachedSalvageItemId = item.uid;
        }
        sYield = this.cachedSalvageYield;

        let py = rightY + 30;
        this.ctx.fillStyle = '#fef08a';
        this.ctx.font = this.getFont(9);
        this.ctx.fillText(`DISMANTLE ANALYSIS: ${item.rarity.toUpperCase()} (iLvl ${item.itemLevel})`, rightX + 24, py);

        py += 26;
        this.ctx.fillStyle = '#4ade80';
        this.ctx.font = this.getFont(8);
        this.ctx.fillText('ESTIMATED MATERIAL RECOVERY:', rightX + 24, py);

        py += 24;
        const yieldParts: string[] = [];
        if (sYield.ironScraps > 0) yieldParts.push(`Iron Scraps: ~${sYield.ironScraps}`);
        if (sYield.arcaneDust > 0) yieldParts.push(`Arcane Dust: ~${sYield.arcaneDust}`);
        if (sYield.forgedIngot > 0) yieldParts.push(`Forged Ingot: ~${sYield.forgedIngot}`);
        if (sYield.voidCore > 0) yieldParts.push(`Void Core: ~${sYield.voidCore}`);

        this.ctx.fillStyle = '#e2e8f0';
        this.ctx.font = this.getFont(7);
        this.ctx.fillText(yieldParts.join('   |   ') || 'None', rightX + 24, py);

        py += 24;
        this.drawOrnateSprite('dividerMiddle', rightX + 20, py, rightW - 40, 8);
        py += 32; // Mais respiro antes do texto para não encostar na linha divisória

        const canAffordFee = this.player.gold >= sYield.goldFee;
        this.ctx.fillStyle = canAffordFee ? '#ffd60a' : '#ef4444';
        this.ctx.font = this.getFont(8);
        this.ctx.fillText(`Blacksmith Service Fee: ${sYield.goldFee} Gold`, rightX + 24, py);

        py += 28;
        if (item.isLocked) {
          this.ctx.fillStyle = '#ef4444';
          this.ctx.font = this.getFont(8);
          this.ctx.fillText('LOCKED: ITEM IS FAVORITED! UNLOCK BEFORE DISMANTLING.', rightX + 24, py);
        } else {
          this.ctx.fillStyle = '#ffffff';
          this.ctx.font = this.getFont(7);
          this.ctx.fillText('READY: Item will be destroyed and alloys deposited', rightX + 24, py);
          py += 18;
          this.ctx.fillText('into materials vault.', rightX + 24, py);
        }
      }

      // Dismantle Action Button (Bottom Right aligned)
      const btnW = 280;
      const btnH = 46;
      const btnX = rightX + rightW - btnW;
      const btnY = innerY + 440;

      let canDismantle = false;
      if (this.forgeSalvageItem && sYield) {
        canDismantle = !this.forgeSalvageItem.isLocked && this.player.gold >= sYield.goldFee;
      }

      const isBtnHover = this.mouseX >= btnX && this.mouseX <= btnX + btnW && this.mouseY >= btnY && this.mouseY <= btnY + btnH;
      this.draw9Slice(isBtnHover ? 'buttonHovered9-Slice' : (canDismantle ? 'buttonNormal9-Slice' : 'buttonPressed9-Slice'), btnX, btnY, btnW, btnH);
      this.ctx.fillStyle = canDismantle ? (isBtnHover ? '#fef08a' : '#22c55e') : '#ef4444';
      this.ctx.font = this.getFont(9);
      this.ctx.textAlign = 'center';
      this.ctx.fillText('DISMANTLE ITEM', btnX + btnW / 2, btnY + 28);
      this.ctx.textAlign = 'left';

      // Status Feedback Message
      if (this.forgeStatusTimer > 0) {
        this.ctx.fillStyle = this.forgeStatusColor;
        this.ctx.font = this.getFont(8);
        this.ctx.textAlign = 'center';
        this.ctx.fillText(this.forgeStatusMessage, innerX + innerW / 2, innerY + 520);
        this.ctx.textAlign = 'left';
      }
    }

    // ==========================================
    // TAB 3: TAINT
    // ==========================================
    else if (this.forgeTab === 'taint') {
      this.ctx.fillStyle = '#c084fc';
      this.ctx.font = this.getFont(9);
      this.ctx.fillText('ELDRITCH TAINT FORGE (CORRUPTION ALTAR)', innerX + 24, innerY + 32);

      this.ctx.fillStyle = '#94a3b8';
      this.ctx.font = this.getFont(7);
      this.ctx.fillText('Sacrifice unique relics to corrupt rare equipment.', innerX + 24, innerY + 50);
      this.ctx.fillText('High risk endgame gamble with irreversible stakes.', innerX + 24, innerY + 66);

      this.drawOrnateSprite('dividerMiddle', innerX + 20, innerY + 76, innerW - 40, 10);

      // Two Altar Slots (Target on Top, Sacrifice on Bottom) - SOBER when empty (no hover glow)
      const sSize = 110;

      // Slot 1: Target Relic (Top)
      const slot1X = innerX + 32;
      const slot1Y = innerY + 115;
      const isS1Hover = this.mouseX >= slot1X && this.mouseX <= slot1X + sSize && this.mouseY >= slot1Y && this.mouseY <= slot1Y + sSize;
      const s1Frame = 'panelFrame9-Slice';
      this.draw9Slice(s1Frame, slot1X, slot1Y, sSize, sSize);

      this.ctx.fillStyle = '#fef08a';
      this.ctx.font = this.getFont(8);
      this.ctx.textAlign = 'center';
      this.ctx.fillText('TARGET', slot1X + sSize / 2, slot1Y - 10);
      this.ctx.textAlign = 'left';

      if (!this.forgeTaintTargetItem) {
        this.ctx.fillStyle = '#64748b';
        this.ctx.font = this.getFont(7);
        this.ctx.textAlign = 'center';
        this.ctx.fillText('DROP TARGET', slot1X + sSize / 2, slot1Y + 44);
        this.ctx.fillText('RARE/UNIQUE', slot1X + sSize / 2, slot1Y + 60);
        this.ctx.fillStyle = '#fde047';
        this.ctx.fillText('(REFINE +9)', slot1X + sSize / 2, slot1Y + 76);
        this.ctx.textAlign = 'left';
      } else {
        const item = this.forgeTaintTargetItem;
        const iconTex = this.getTexture(item.icon);
        if (iconTex && iconTex.complete && iconTex.naturalWidth > 0) {
          if (item.spriteRect) {
            this.ctx.drawImage(iconTex, item.spriteRect.x, item.spriteRect.y, item.spriteRect.w, item.spriteRect.h, slot1X + 23, slot1Y + 23, 64, 64);
          } else {
            this.ctx.drawImage(iconTex, slot1X + 23, slot1Y + 23, 64, 64);
          }
        }
        this.ctx.fillStyle = this.getRarityColor(item.rarity);
        this.ctx.beginPath();
        this.ctx.moveTo(slot1X + sSize - 4, slot1Y + 4);
        this.ctx.lineTo(slot1X + sSize - 4, slot1Y + 16);
        this.ctx.lineTo(slot1X + sSize - 16, slot1Y + 4);
        this.ctx.closePath();
        this.ctx.fill();

        this.ctx.fillStyle = this.getRarityColor(item.rarity);
        this.ctx.font = this.getFont(7);
        this.ctx.textAlign = 'center';
        const dName = item.name.length > 15 ? item.name.substring(0, 14) + '...' : item.name;
        this.ctx.fillText(dName, slot1X + sSize / 2, slot1Y + sSize + 18);
        this.ctx.fillStyle = '#64748b';
        this.ctx.font = this.getFont(6);
        this.ctx.fillText('[CLICK TO REMOVE]', slot1X + sSize / 2, slot1Y + sSize + 32);
        this.ctx.textAlign = 'left';

        if (isS1Hover) hoveredForgeItem = item;
      }

      // Fusion Glyph between vertical slots
      this.ctx.fillStyle = '#c084fc';
      this.ctx.font = this.getFont(13);
      this.ctx.textAlign = 'center';
      this.ctx.fillText('✦', slot1X + sSize / 2, slot1Y + sSize + 48);
      this.ctx.textAlign = 'left';

      // Slot 2: Sacrifice Relic (Unique) - Moved directly below Target slot
      const slot2X = innerX + 32;
      const slot2Y = innerY + 300;
      const isS2Hover = this.mouseX >= slot2X && this.mouseX <= slot2X + sSize && this.mouseY >= slot2Y && this.mouseY <= slot2Y + sSize;
      const s2Frame = 'panelFrame9-Slice';
      this.draw9Slice(s2Frame, slot2X, slot2Y, sSize, sSize);

      if (!this.forgeTaintSacrificeItem) {
        this.ctx.fillStyle = '#64748b';
        this.ctx.font = this.getFont(7);
        this.ctx.textAlign = 'center';
        this.ctx.fillText('DROP UNIQUE', slot2X + sSize / 2, slot2Y + 50);
        this.ctx.fillText('SACRIFICE', slot2X + sSize / 2, slot2Y + 68);
        // Put SACRIFICE below the slot when empty
        this.ctx.fillStyle = '#fca5a5';
        this.ctx.font = this.getFont(8);
        this.ctx.fillText('SACRIFICE', slot2X + sSize / 2, slot2Y + sSize + 22);
        this.ctx.textAlign = 'left';
      } else {
        const item = this.forgeTaintSacrificeItem;
        const iconTex = this.getTexture(item.icon);
        if (iconTex && iconTex.complete && iconTex.naturalWidth > 0) {
          if (item.spriteRect) {
            this.ctx.drawImage(iconTex, item.spriteRect.x, item.spriteRect.y, item.spriteRect.w, item.spriteRect.h, slot2X + 23, slot2Y + 23, 64, 64);
          } else {
            this.ctx.drawImage(iconTex, slot2X + 23, slot2Y + 23, 64, 64);
          }
        }
        this.ctx.fillStyle = this.getRarityColor(item.rarity);
        this.ctx.beginPath();
        this.ctx.moveTo(slot2X + sSize - 4, slot2Y + 4);
        this.ctx.lineTo(slot2X + sSize - 4, slot2Y + 16);
        this.ctx.lineTo(slot2X + sSize - 16, slot2Y + 4);
        this.ctx.closePath();
        this.ctx.fill();

        this.ctx.fillStyle = '#fca5a5';
        this.ctx.font = this.getFont(8);
        this.ctx.textAlign = 'center';
        this.ctx.fillText('SACRIFICE', slot2X + sSize / 2, slot2Y + sSize + 18);

        this.ctx.fillStyle = this.getRarityColor(item.rarity);
        this.ctx.font = this.getFont(7);
        const dName = item.name.length > 15 ? item.name.substring(0, 14) + '...' : item.name;
        this.ctx.fillText(dName, slot2X + sSize / 2, slot2Y + sSize + 32);

        this.ctx.fillStyle = '#64748b';
        this.ctx.font = this.getFont(6);
        this.ctx.fillText('[CLICK TO REMOVE]', slot2X + sSize / 2, slot2Y + sSize + 46);
        this.ctx.textAlign = 'left';

        if (isS2Hover) hoveredForgeItem = item;
      }

      // Right: Probabilities Card (Expanded with full width from innerX + 175)
      const rightX = innerX + 175;
      const rightY = innerY + 105;
      const rightW = innerW - 195;
      const rightH = 430;
      this.draw9Slice('panelFrame9-Slice', rightX, rightY, rightW, rightH);

      let py = rightY + 30;
      this.ctx.fillStyle = '#c084fc';
      this.ctx.font = this.getFont(8);
      this.ctx.fillText('RITUAL OUTCOME PROBABILITIES (HIGH RISK):', rightX + 20, py);

      py += 18;
      this.drawOrnateSprite('dividerMiddle', rightX + 16, py, rightW - 32, 8);
      py += 30;

      this.ctx.fillStyle = '#4ade80';
      this.ctx.font = this.getFont(7);
      this.ctx.fillText('10.0% - ELDRITCH AWAKENING (MAX +10, +35% ALL STATS, BURST)', rightX + 20, py);

      py += 32;
      this.ctx.fillStyle = '#facc15';
      this.ctx.font = this.getFont(7);
      this.ctx.fillText('25.0% - TWISTED MUTATION (MAX +10, +15% COSMIC DMG, LOCKED)', rightX + 20, py);

      py += 32;
      this.ctx.fillStyle = '#fb923c';
      this.ctx.font = this.getFont(7);
      this.ctx.fillText('30.0% - CORRUPTED STASIS (RESETS REFINEMENT TO +0)', rightX + 20, py);

      py += 32;
      this.ctx.fillStyle = '#ef4444';
      this.ctx.font = this.getFont(7);
      this.ctx.fillText('35.0% - COSMIC SURGE (RESETS REFINEMENT TO +0 & REROLLS 1 AFFIX)', rightX + 20, py);

      py += 24;
      this.drawOrnateSprite('dividerMiddle', rightX + 16, py, rightW - 32, 8);
      py += 30;

      const fee = this.forgeTaintTargetItem ? Math.floor(25000 + this.forgeTaintTargetItem.itemLevel * 1500) : 25000;
      const canAffordRitual = this.player.gold >= fee;
      this.ctx.fillStyle = canAffordRitual ? '#ffd60a' : '#ef4444';
      this.ctx.font = this.getFont(7);
      this.ctx.fillText(`Ritual Service Fee: ${fee} Gold`, rightX + 20, py);

      py += 28;
      this.ctx.fillStyle = '#94a3b8';
      this.ctx.font = this.getFont(7);
      this.ctx.fillText('Sacrificial unique relic will be consumed permanently', rightX + 20, py);
      this.ctx.fillText('upon ritual execution.', rightX + 20, py + 18);

      // Action Button: RITUAL (Moved all the way down to bottom right of inner modal)
      const btnW = 260;
      const btnH = 46;
      const btnX = rightX + rightW - btnW;
      const btnY = innerY + 580;

      const canTaint = !!(
        this.forgeTaintTargetItem &&
        this.forgeTaintSacrificeItem &&
        (this.forgeTaintTargetItem.rarity === 'Rare' || this.forgeTaintTargetItem.rarity === 'Unique') &&
        (this.forgeTaintTargetItem.refineLevel || 0) >= 9 &&
        this.forgeTaintSacrificeItem.rarity === 'Unique' &&
        !this.forgeTaintTargetItem.isTainted &&
        !this.forgeTaintTargetItem.isRefineLocked &&
        !this.forgeTaintTargetItem.isBrick &&
        canAffordRitual
      );

      const isBtnHover = this.mouseX >= btnX && this.mouseX <= btnX + btnW && this.mouseY >= btnY && this.mouseY <= btnY + btnH;
      this.draw9Slice(isBtnHover ? 'buttonHovered9-Slice' : (canTaint ? 'buttonNormal9-Slice' : 'buttonPressed9-Slice'), btnX, btnY, btnW, btnH);
      this.ctx.fillStyle = canTaint ? (isBtnHover ? '#fef08a' : '#c084fc') : '#ef4444';
      this.ctx.font = this.getFont(9);
      this.ctx.textAlign = 'center';
      this.ctx.fillText('RITUAL', btnX + btnW / 2, btnY + 29);
      this.ctx.textAlign = 'left';

      // Status Feedback Message
      if (this.forgeStatusTimer > 0) {
        this.ctx.fillStyle = this.forgeStatusColor;
        this.ctx.font = this.getFont(8);
        this.ctx.textAlign = 'left';
        this.ctx.fillText(this.forgeStatusMessage, innerX + 32, btnY + 28);
      }
    }

    return hoveredForgeItem;
  }

  private drawItemTooltip(item: EquipmentItem, rawX: number, rawY: number, isComparison: boolean = false) {
    const scaleFactor = Math.max(1.0, this.fontScale / 1.3);
    const titleSize = Math.max(9, Math.round(11 * scaleFactor));
    const subSize = Math.max(7, Math.round(8.5 * scaleFactor));
    const statSize = Math.max(7, Math.round(9 * scaleFactor));
    const lineH = Math.round(statSize * 1.8);

    const tooltipW = Math.max(300, Math.round(300 * Math.min(1.4, scaleFactor)));
    const hasImplicit = !!(item.implicit && item.implicit.value);
    const lineCount = (hasImplicit ? 1 : 0) + (item.prefixes?.length || 0) + (item.suffixes?.length || 0) + (item.isTainted && item.taintedPower ? 1 : 0);
    const headerH = Math.round((isComparison ? 66 : 52) * scaleFactor);
    const tooltipH = Math.max(90, headerH + lineCount * lineH + 20);

    // Screen bounds clamping: ensure tooltip doesn't overlap mouse when clamped up from bottom edge
    let x = rawX;
    let y = rawY;

    // If positioning below cursor would overflow the bottom, place above or clamp safely
    if (y + tooltipH > this.canvas.height - 16) {
      if (rawY - tooltipH - 12 >= 16) {
        y = rawY - tooltipH - 12;
      } else {
        y = Math.max(16, this.canvas.height - tooltipH - 16);
      }
    }
    if (x + tooltipW > this.canvas.width - 16) {
      x = Math.max(16, this.canvas.width - tooltipW - 16);
    }
    x = Math.max(16, x);
    y = Math.max(16, y);

    // Solid dark backdrop to eliminate bleed-through from underlying equipment/inventory slots
    this.ctx.fillStyle = '#0b0c10';
    this.ctx.fillRect(x + 4, y + 4, tooltipW - 8, tooltipH - 8);

    // Frame using 9-slice panel
    this.draw9Slice('mainPanel9-Slice', x, y, tooltipW, tooltipH);

    let curTextY = y + Math.round(24 * scaleFactor);

    // Comparison Tag
    if (isComparison) {
      this.ctx.fillStyle = '#f59e0b';
      this.ctx.font = `${subSize}px PressStart2P, monospace`;
      this.ctx.fillText('[ CURRENTLY EQUIPPED ]', x + 18, curTextY);
      curTextY += Math.round(18 * scaleFactor);
    }

    // 1. Header: Name (rarity color) and optional refine level +N
    this.ctx.fillStyle = this.getRarityColor(item.rarity);
    this.ctx.font = `${titleSize}px PressStart2P, monospace`;
    const cleanName = item.name.replace(/\s*#\d+/g, '').replace(/\s*\([^)]*\)/g, '').trim();
    const refineBadge = item.refineLevel ? ` +${item.refineLevel}` : '';
    this.ctx.fillText(`${cleanName.toUpperCase()}${refineBadge}`, x + 18, curTextY);
    curTextY += Math.round(16 * scaleFactor);

    // 2. Sub-header: iLvl & Slot
    this.ctx.fillStyle = '#94a3b8';
    this.ctx.font = `${subSize}px PressStart2P, monospace`;
    this.ctx.fillText(`ILVL ${item.itemLevel} • ${item.rarity.toUpperCase()} ${item.slot.toUpperCase()}`, x + 18, curTextY);
    curTextY += Math.round(8 * scaleFactor);

    // Divider
    this.drawOrnateSprite('dividerMiddle', x + 16, curTextY, tooltipW - 32, 10);
    curTextY += Math.round(18 * scaleFactor);

    // 3. Stats list
    let statY = curTextY;

    // 3a. Implicit base stat (soft celestial cyan)
    if (hasImplicit && item.implicit) {
      this.ctx.fillStyle = '#38bdf8';
      this.ctx.font = `${statSize}px PressStart2P, monospace`;
      this.ctx.fillText(this.formatImplicitDisplay(item.implicit.type, item.implicit.value), x + 18, statY);
      statY += lineH;
    }

    // 3b. Prefixes
    item.prefixes.forEach(p => {
      this.ctx.fillStyle = '#60a5fa';
      this.ctx.font = `${statSize}px PressStart2P, monospace`;
      this.ctx.fillText(this.formatAffixDisplay(p.stat, p.value), x + 18, statY);
      statY += lineH;
    });

    // 3c. Suffixes
    item.suffixes.forEach(s => {
      this.ctx.fillStyle = '#4ade80';
      this.ctx.font = `${statSize}px PressStart2P, monospace`;
      this.ctx.fillText(this.formatAffixDisplay(s.stat, s.value), x + 18, statY);
      statY += lineH;
    });

    // 3d. Tainted Power
    if (item.isTainted && item.taintedPower) {
      this.ctx.fillStyle = '#f43f5e';
      this.ctx.font = `${statSize}px PressStart2P, monospace`;
      this.ctx.fillText(item.taintedPower.substring(0, 34), x + 18, statY);
    }
  }

  private formatImplicitDisplay(type: string, val: number): string {
    const roundVal = Math.round(val);
    const t = type.toLowerCase();
    switch (t) {
      case 'damage':
      case 'flat_phys':
        return `+${roundVal} Physical Damage (Implicit)`;
      case 'armor':
      case 'flat_armor':
        return `+${roundVal} Armor (Implicit)`;
      case 'max_life':
      case 'flat_life':
        return `+${roundVal} Maximum Life (Implicit)`;
      case 'block':
      case 'block_chance':
        return `+${roundVal}% Chance to Block (Implicit)`;
      case 'evasion':
        return `+${roundVal} Evasion Rating (Implicit)`;
      case 'all_attributes':
        return `+${roundVal} to All Attributes (Implicit)`;
      case 'energy_shield':
      case 'flat_energy_shield':
        return `+${roundVal} Energy Shield (Implicit)`;
      default:
        return `+${roundVal} ${type} (Implicit)`;
    }
  }

  private formatAffixDisplay(stat: string, val: number): string {
    const s = stat.toLowerCase();
    const roundVal = Math.round(val);
    const formattedVal = val > 0 && val < 1.0 ? Math.round(val * 100) : roundVal;
    switch (s) {
      case 'flat_phys':
      case 'damage':
        return `+${roundVal} Physical Damage`;
      case 'inc_phys':
      case 'physical_damage_pct':
        return `+${formattedVal}% Physical Damage`;
      case 'flat_life':
      case 'max_life':
        return `+${roundVal} Maximum Life`;
      case 'flat_armor':
      case 'armor':
        return `+${roundVal} Armor`;
      case 'flat_energy_shield':
      case 'energy_shield':
        return `+${roundVal} Energy Shield`;
      case 'inc_energy_shield':
      case 'energy_shield_pct':
        return `+${formattedVal}% Energy Shield`;
      case 'move_speed':
        return `+${formattedVal}% Movement Speed`;
      case 'action_speed':
      case 'attack_speed':
        return `+${formattedVal}% Action Speed`;
      case 'crit_chance':
        return `+${formattedVal}% Critical Strike Chance`;
      case 'crit_multi':
      case 'crit_multiplier':
        return `+${roundVal}% Critical Strike Multiplier`;
      case 'block_chance':
      case 'block':
        return `+${roundVal}% Chance to Block`;
      case 'all_attributes':
        return `+${roundVal} to All Attributes`;
      case 'fire_res':
      case 'fire_resist':
        return `+${roundVal}% Fire Resist`;
      case 'cold_res':
      case 'cold_resist':
        return `+${roundVal}% Cold Resist`;
      case 'lightning_res':
      case 'lightning_resist':
        return `+${roundVal}% Lightning Resist`;
      case 'chaos_res':
      case 'chaos_resist':
        return `+${roundVal}% Cosmic Resist`;
      case 'inc_fire_damage':
      case 'fire_damage':
        return `+${formattedVal}% Fire Damage`;
      case 'inc_cold_damage':
      case 'cold_damage':
        return `+${formattedVal}% Cold Damage`;
      case 'inc_lightning_damage':
      case 'lightning_damage':
        return `+${formattedVal}% Lightning Damage`;
      case 'inc_chaos_damage':
      case 'chaos_damage':
        return `+${formattedVal}% Cosmic Damage`;
      default:
        return `+${roundVal} ${stat}`;
    }
  }



  private drawAscendancyScreen() {
    // 0. Dark Backdrop
    this.ctx.fillStyle = '#07080c';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    const curHeroClass = (this.characterClasses[this.selectedClassIndex]?.id || 'warrior').toLowerCase();
    const heroClassObj = this.characterClasses.find(c => c.id.toLowerCase() === curHeroClass) || this.characterClasses[0];

    // 1. TOP HEADER BANNER (Full width under top navigation bar)
    const headerX = 20;
    const headerY = 68;
    const headerW = this.canvas.width - 40;
    const headerH = 68;
    this.draw9Slice('mainPanel9-Slice', headerX, headerY, headerW, headerH);

    // Left Side of Header Banner: DESTINY POINTS (Matching normal text color #94a3b8)
    this.ctx.textAlign = 'left';
    this.ctx.fillStyle = '#94a3b8';
    this.ctx.font = this.getFont(7.5);
    this.ctx.fillText(`DESTINY POINTS: ${this.destinyPointsAvailable}`, headerX + 24, headerY + 41);

    // Center of Header Banner: Title & FRAGMENTS directly underneath
    this.ctx.textAlign = 'center';
    this.ctx.fillStyle = '#f87171';
    this.ctx.font = this.getFont(12);
    this.ctx.fillText('PATH OF DESTINY', headerX + headerW / 2, headerY + 30);

    this.ctx.fillStyle = '#94a3b8';
    this.ctx.font = this.getFont(7.5);
    this.ctx.fillText(`FRAGMENTS: ${this.fragmentsUnlocked}/3`, headerX + headerW / 2, headerY + 50);
    this.ctx.textAlign = 'left';

    // Reset Button on Right Side of Header
    const resetBtnW = 110;
    const resetBtnH = 36;
    const resetBtnX = headerX + headerW - resetBtnW - 20;
    const resetBtnY = headerY + 16;
    const isResetHover = this.mouseX >= resetBtnX && this.mouseX <= resetBtnX + resetBtnW && this.mouseY >= resetBtnY && this.mouseY <= resetBtnY + resetBtnH;
    const hasAllocatedPerks = this.allocatedDestinyPerks.size > 0;

    this.draw9Slice(isResetHover && hasAllocatedPerks ? 'buttonHovered9-Slice' : (hasAllocatedPerks ? 'buttonNormal9-Slice' : 'buttonPressed9-Slice'), resetBtnX, resetBtnY, resetBtnW, resetBtnH);
    this.ctx.fillStyle = hasAllocatedPerks ? (isResetHover ? '#fef08a' : '#fbbf24') : '#64748b';
    this.ctx.font = this.getFont(7.5);
    this.ctx.textAlign = 'center';
    this.ctx.fillText('RESET', resetBtnX + resetBtnW / 2, resetBtnY + 22);
    this.ctx.textAlign = 'left';

    // 2. 3 COLUMNS OF ASCENDANCIES (Exclusive to current hero class)
    const colCount = 3;
    const startX = 20;
    const startY = 146;
    const totalAvailW = this.canvas.width - 40;
    const colGap = 16;
    const colW = Math.floor((totalAvailW - (colCount - 1) * colGap) / colCount);
    const panelH = this.canvas.height - startY - 20;
    const maxAllowedPaths = Math.min(2, this.fragmentsUnlocked);

    const ascendancies = heroClassObj.ascendancies || [];
    let hoveredPerkTooltip: {
      perk: DestinyPerk;
      isAllocated: boolean;
      canAllocate: boolean;
      canRefund: boolean;
      missingReqs: string[];
      pathSelected: boolean;
    } | null = null;

    for (let i = 0; i < ascendancies.length && i < colCount; i++) {
      const asc = ascendancies[i];
      const colX = startX + i * (colW + colGap);
      const isSelected = this.selectedAscendancyIds.includes(asc.id);

      // Main Outer Panel
      this.draw9Slice('mainPanel9-Slice', colX, startY, colW, panelH);

      // Header Bar for the Path (Card Header)
      const topBarH = 74;
      const topBarY = startY + 14;
      const topBarX = colX + 14;
      const topBarW = colW - 28;
      this.draw9Slice('panelFrame9-Slice', topBarX, topBarY, topBarW, topBarH);

      // Icon Frame & Texture
      const iconBoxSize = 48;
      const iconBoxX = topBarX + 12;
      const iconBoxY = topBarY + Math.floor((topBarH - iconBoxSize) / 2);
      this.draw9Slice('buttonNormal9-Slice', iconBoxX, iconBoxY, iconBoxSize, iconBoxSize);

      const iconTex = this.getTexture(asc.icon);
      if (iconTex && iconTex.complete && iconTex.naturalWidth > 0) {
        this.ctx.drawImage(iconTex, iconBoxX + 6, iconBoxY + 6, 36, 36);
      }

      // Name
      this.ctx.fillStyle = isSelected ? '#fef08a' : '#ffffff';
      this.ctx.font = this.getFont(11);
      this.ctx.fillText(asc.name.toUpperCase(), iconBoxX + iconBoxSize + 14, topBarY + 32);

      // Element Tag
      this.ctx.fillStyle = '#94a3b8';
      this.ctx.font = this.getFont(7.5);
      this.ctx.fillText(`ELEMENT: ${asc.primaryElement.toUpperCase()}`, iconBoxX + iconBoxSize + 14, topBarY + 52);

      // Action Button (SELECT PATH / ACTIVE / LOCKED)
      const btnW = topBarW;
      const btnH = 34;
      const btnX = topBarX;
      const btnY = topBarY + topBarH + 10;
      const isBtnHover = this.mouseX >= btnX && this.mouseX <= btnX + btnW && this.mouseY >= btnY && this.mouseY <= btnY + btnH;

      const isLockedByFragment = maxAllowedPaths === 0 && !isSelected;
      const btnFrame = isSelected ? 'buttonPressed9-Slice' : (isLockedByFragment ? 'buttonPressed9-Slice' : (isBtnHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice'));
      this.draw9Slice(btnFrame, btnX, btnY, btnW, btnH);

      this.ctx.textAlign = 'center';
      this.ctx.font = this.getFont(8.5);
      this.ctx.fillStyle = isSelected ? '#4ade80' : (isLockedByFragment ? '#64748b' : (isBtnHover ? '#fef08a' : '#ffffff'));
      const btnText = isSelected ? '[ACTIVE PATH]' : (isLockedByFragment ? 'LOCKED (REQUIRES FRAGMENT)' : 'SELECT PATH');
      this.ctx.fillText(btnText, btnX + btnW / 2, btnY + 22);
      this.ctx.textAlign = 'left';

      // Divider below selection button
      const dividerY = btnY + btnH + 12;
      this.drawOrnateSprite('dividerMiddle', topBarX, dividerY, topBarW, 8);

      // --- DIABLO 2 SKILL TREE LAYOUT ---
      const perks = DESTINY_TREES[asc.id] || [];
      const treeTopY = dividerY + 24;
      const treeAvailH = panelH - (treeTopY - startY) - 24;

      const treeCols = 3;
      const treeRows = 4;
      const nodeSize = 64;

      // Inner padding so left and right nodes don't touch the panel borders
      const treePaddingX = 54;
      const innerTreeW = colW - treePaddingX * 2;
      const innerStartX = colX + treePaddingX;

      const colStep = (innerTreeW - nodeSize) / (treeCols - 1);
      const rowStep = (treeAvailH - nodeSize) / (treeRows - 1);

      // Calculate pixel coordinates for all perks
      const nodePosMap = new Map<string, { x: number; y: number }>();
      for (const p of perks) {
        const nx = Math.round(innerStartX + p.col * colStep);
        const ny = Math.round(treeTopY + p.row * rowStep);
        nodePosMap.set(p.id, { x: nx, y: ny });
      }

      // 1. Draw Connecting Arrows / Lines
      this.ctx.save();
      for (const p of perks) {
        if (!p.requires || p.requires.length === 0) continue;
        const targetPos = nodePosMap.get(p.id);
        if (!targetPos) continue;
        const toX = targetPos.x + nodeSize / 2;
        const toY = targetPos.y; // Top center of child node

        for (const parentId of p.requires) {
          const parentPos = nodePosMap.get(parentId);
          if (!parentPos) continue;

          const fromX = parentPos.x + nodeSize / 2;
          const fromY = parentPos.y + nodeSize; // Bottom center of parent node

          const isParentAllocated = this.allocatedDestinyPerks.has(parentId);
          const isTargetAllocated = this.allocatedDestinyPerks.has(p.id);

          this.ctx.lineWidth = 3.0;
          this.ctx.strokeStyle = isSelected && (isParentAllocated && isTargetAllocated)
            ? '#BA8E23'
            : (isSelected && isParentAllocated ? '#856417' : '#2b2c33');
          this.ctx.fillStyle = this.ctx.strokeStyle;

          this.ctx.beginPath();
          this.ctx.moveTo(fromX, fromY);

          if (Math.abs(fromX - toX) < 4) {
            // Straight vertical line
            this.ctx.lineTo(toX, toY);
            this.ctx.stroke();

            // Arrow head pointing down
            this.ctx.beginPath();
            this.ctx.moveTo(toX, toY);
            this.ctx.lineTo(toX - 5, toY - 8);
            this.ctx.lineTo(toX + 5, toY - 8);
            this.ctx.closePath();
            this.ctx.fill();
          } else {
            // Angled elbow connector (D2 style)
            const midY = fromY + (toY - fromY) / 2;
            this.ctx.lineTo(fromX, midY);
            this.ctx.lineTo(toX, midY);
            this.ctx.lineTo(toX, toY);
            this.ctx.stroke();

            // Arrow head pointing down
            this.ctx.beginPath();
            this.ctx.moveTo(toX, toY);
            this.ctx.lineTo(toX - 5, toY - 8);
            this.ctx.lineTo(toX + 5, toY - 8);
            this.ctx.closePath();
            this.ctx.fill();
          }
        }
      }
      this.ctx.restore();

      // 2. Draw Perk Nodes (D2 Square Slots)
      for (const p of perks) {
        const pos = nodePosMap.get(p.id);
        if (!pos) continue;

        const nx = pos.x;
        const ny = pos.y;
        const isAllocated = this.allocatedDestinyPerks.has(p.id);

        // Check prerequisites
        let reqsMet = true;
        const missingReqs: string[] = [];
        if (p.requires && p.requires.length > 0) {
          for (const reqId of p.requires) {
            if (!this.allocatedDestinyPerks.has(reqId)) {
              reqsMet = false;
              const reqPerk = perks.find(x => x.id === reqId);
              missingReqs.push(reqPerk ? reqPerk.name : reqId);
            }
          }
        }

        const canAllocate = isSelected && !isAllocated && this.destinyPointsAvailable > 0 && reqsMet;

        // Check refundability: can refund if no OTHER allocated perk requires this one
        let canRefund = isAllocated;
        if (isAllocated) {
          for (const other of perks) {
            if (this.allocatedDestinyPerks.has(other.id) && other.requires && other.requires.includes(p.id)) {
              canRefund = false;
              break;
            }
          }
        }

        const isHoverNode = this.mouseX >= nx && this.mouseX <= nx + nodeSize && this.mouseY >= ny && this.mouseY <= ny + nodeSize;

        // Golden glow under allocated perks (like Diablo 2 orange/golden aura)
        if (isSelected && isAllocated) {
          this.ctx.save();
          this.ctx.shadowColor = '#f59e0b';
          this.ctx.shadowBlur = 12;
          this.ctx.fillStyle = '#f59e0b';
          this.ctx.fillRect(nx + 4, ny + 4, nodeSize - 8, nodeSize - 8);
          this.ctx.restore();
        }

        // Slot Background (Lace/Ornate frame matching Spellbook skills: mainPanel9-Slice)
        this.ctx.fillStyle = isAllocated ? '#15120c' : (canAllocate ? '#0f172a' : '#050608');
        this.ctx.fillRect(nx + 4, ny + 4, nodeSize - 8, nodeSize - 8);

        // Frame: mainPanel9-Slice with ornate borders matching Spellbook skill buttons
        this.draw9Slice('mainPanel9-Slice', nx, ny, nodeSize, nodeSize);

        // Subtle hover highlight
        if (isHoverNode) {
          this.ctx.fillStyle = 'rgba(254, 240, 138, 0.15)';
          this.ctx.fillRect(nx + 4, ny + 4, nodeSize - 8, nodeSize - 8);
        }

        // Icon inside socket
        if (iconTex && iconTex.complete && iconTex.naturalWidth > 0) {
          this.ctx.save();
          if (!isSelected || (!isAllocated && !canAllocate)) {
            this.ctx.globalAlpha = 0.35;
          } else if (canAllocate && !isAllocated) {
            this.ctx.globalAlpha = 0.75;
          }
          this.ctx.drawImage(iconTex, nx + 12, ny + 12, 40, 40);
          this.ctx.restore();
        }

        // D2 Allocation Indicator Badge (Bottom-Right corner: 1/1 if allocated, 0/1 if not)
        this.ctx.save();
        const badgeW = 22;
        const badgeH = 15;
        const badgeX = nx + nodeSize - badgeW - 2;
        const badgeY = ny + nodeSize - badgeH - 2;

        this.ctx.fillStyle = '#050608';
        this.ctx.fillRect(badgeX, badgeY, badgeW, badgeH);
        this.ctx.strokeStyle = isAllocated ? '#f59e0b' : '#334155';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(badgeX, badgeY, badgeW, badgeH);

        this.ctx.textAlign = 'center';
        this.ctx.font = this.getFont(6.5);
        this.ctx.fillStyle = isAllocated ? '#fef08a' : (canAllocate ? '#38bdf8' : '#64748b');
        this.ctx.fillText(isAllocated ? '1/1' : '0/1', badgeX + badgeW / 2, badgeY + 11);
        this.ctx.restore();

        // [+] Allocation Indicator if ready to learn
        if (canAllocate) {
          this.ctx.save();
          const plusW = 16;
          const plusH = 16;
          const plusX = nx + 3;
          const plusY = ny + 3;
          this.ctx.fillStyle = '#22c55e';
          this.ctx.fillRect(plusX, plusY, plusW, plusH);
          this.ctx.fillStyle = '#050608';
          this.ctx.font = this.getFont(8);
          this.ctx.textAlign = 'center';
          this.ctx.fillText('+', plusX + plusW / 2, plusY + 12);
          this.ctx.restore();
        }

        // Tooltip capture
        if (isHoverNode) {
          hoveredPerkTooltip = {
            perk: p,
            isAllocated,
            canAllocate,
            canRefund,
            missingReqs,
            pathSelected: isSelected
          };
        }
      }
    }

    // 3. Floating Tooltip for Hovered Perk Slot (Polished Spellbook Card Aesthetic)
    if (hoveredPerkTooltip && !this.resetDestinyModalOpen) {
      const { perk, isAllocated, canAllocate, canRefund, missingReqs, pathSelected } = hoveredPerkTooltip;

      const scaleFactor = Math.max(1.0, this.fontScale / 1.3);
      const titleSize = Math.max(9, Math.round(11 * scaleFactor));
      const subSize = Math.max(7, Math.round(8.5 * scaleFactor));
      const statSize = Math.max(7, Math.round(9 * scaleFactor));
      const lineH = Math.round(statSize * 1.8);

      const tipW = Math.max(460, Math.round(460 * Math.min(1.3, scaleFactor)));
      const maxTextWidth = tipW - 32;

      // Wrap perk description if longer than maxTextWidth
      this.ctx.font = `${statSize}px PressStart2P, monospace`;
      const descWords = perk.desc.split(' ');
      const descLines: string[] = [];
      let curDescLine = '';
      for (const w of descWords) {
        const testLine = curDescLine ? `${curDescLine} ${w}` : w;
        if (this.ctx.measureText(testLine).width > maxTextWidth) {
          if (curDescLine) descLines.push(curDescLine);
          curDescLine = w;
        } else {
          curDescLine = testLine;
        }
      }
      if (curDescLine) descLines.push(curDescLine);

      // Wrap action hint if needed
      let actionHint = '';
      if (!pathSelected) {
        actionHint = 'REQUIRES THIS PATH TO BE SELECTED AS ACTIVE';
      } else if (missingReqs.length > 0) {
        actionHint = `REQUIRES: ${missingReqs.join(', ').toUpperCase()}`;
      } else if (isAllocated) {
        actionHint = canRefund ? 'RIGHT-CLICK TO REFUND POINT' : 'CANNOT REFUND (HIGHER TALENTS DEPEND ON THIS)';
      } else {
        actionHint = this.destinyPointsAvailable > 0 ? 'LEFT-CLICK TO ALLOCATE 1 DESTINY POINT' : 'NO DESTINY POINTS AVAILABLE';
      }

      this.ctx.font = `${subSize}px PressStart2P, monospace`;
      const hintWords = actionHint.split(' ');
      const hintLines: string[] = [];
      let curHintLine = '';
      for (const hw of hintWords) {
        const testHLine = curHintLine ? `${curHintLine} ${hw}` : hw;
        if (this.ctx.measureText(testHLine).width > maxTextWidth) {
          if (curHintLine) hintLines.push(curHintLine);
          curHintLine = hw;
        } else {
          curHintLine = testHLine;
        }
      }
      if (curHintLine) hintLines.push(curHintLine);

      const totalLines = 1 + descLines.length + hintLines.length; // status (1) + descLines + hintLines
      const tipH = Math.max(140, Math.round(64 * scaleFactor) + totalLines * lineH + 28);

      let tipX = this.mouseX + 18;
      let tipY = this.mouseY + 18;

      if (tipX + tipW > this.canvas.width - 16) {
        tipX = Math.max(16, this.canvas.width - tipW - 16);
      }
      if (tipY + tipH > this.canvas.height - 16) {
        tipY = Math.max(16, this.canvas.height - tipH - 16);
      }
      tipX = Math.max(16, tipX);
      tipY = Math.max(16, tipY);

      // Dark solid backdrop & frame
      this.ctx.fillStyle = '#0b0c10';
      this.ctx.fillRect(tipX + 4, tipY + 4, tipW - 8, tipH - 8);
      this.draw9Slice('mainPanel9-Slice', tipX, tipY, tipW, tipH);

      let curY = tipY + Math.round(24 * scaleFactor);

      // Header: Perk Name & Tier
      this.ctx.fillStyle = isAllocated ? '#fef08a' : (canAllocate ? '#38bdf8' : '#ffffff');
      this.ctx.font = `${titleSize}px PressStart2P, monospace`;
      this.ctx.fillText(perk.name.toUpperCase(), tipX + 16, curY);

      curY += Math.round(18 * scaleFactor);

      // Subtitle: Path Ascendancy & Tier
      this.ctx.fillStyle = '#94a3b8';
      this.ctx.font = `${subSize}px PressStart2P, monospace`;
      this.ctx.fillText(`DESTINY TALENT • TIER ${perk.row + 1}`, tipX + 16, curY);

      curY += Math.round(14 * scaleFactor);
      this.drawOrnateSprite('dividerMiddle', tipX + 16, curY - 6, tipW - 32, 6);
      curY += Math.round(6 * scaleFactor);

      // Status Line
      this.ctx.font = `${statSize}px PressStart2P, monospace`;
      if (isAllocated) {
        this.ctx.fillStyle = '#4ade80';
        this.ctx.fillText('STATUS: ALLOCATED (1/1)', tipX + 16, curY + 12);
      } else if (canAllocate) {
        this.ctx.fillStyle = '#38bdf8';
        this.ctx.fillText('STATUS: READY TO LEARN (0/1)', tipX + 16, curY + 12);
      } else {
        this.ctx.fillStyle = '#f87171';
        this.ctx.fillText('STATUS: LOCKED (0/1)', tipX + 16, curY + 12);
      }
      curY += lineH;

      // Perk Bonus / Description (wrapped)
      this.ctx.fillStyle = '#fef08a';
      for (const dl of descLines) {
        this.ctx.fillText(dl, tipX + 16, curY + 8);
        curY += lineH;
      }

      // Requirement / User Action Hint (wrapped)
      this.ctx.font = `${subSize}px PressStart2P, monospace`;
      const hintColor = !pathSelected
        ? '#ef4444'
        : (missingReqs.length > 0 ? '#f87171' : (isAllocated ? (canRefund ? '#fbbf24' : '#64748b') : (this.destinyPointsAvailable > 0 ? '#38bdf8' : '#ef4444')));
      this.ctx.fillStyle = hintColor;
      for (const hl of hintLines) {
        this.ctx.fillText(hl, tipX + 16, curY + 8);
        curY += lineH;
      }
    }

    // 3. Reset Destiny Confirmation Modal
    if (this.resetDestinyModalOpen) {
      this.drawResetDestinyConfirmationModal();
    }
  }

  private drawResetDestinyConfirmationModal() {
    // Dim background overlay
    this.ctx.fillStyle = 'rgba(5, 6, 8, 0.75)';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    const modalW = 420;
    const modalH = 260;
    const modalX = Math.round((this.canvas.width - modalW) / 2);
    const modalY = Math.round((this.canvas.height - modalH) / 2);

    // Dark solid backdrop & ornate frame
    this.ctx.fillStyle = '#0b0c10';
    this.ctx.fillRect(modalX + 4, modalY + 4, modalW - 8, modalH - 8);
    this.draw9Slice('mainPanel9-Slice', modalX, modalY, modalW, modalH);

    // Header Title
    this.ctx.textAlign = 'center';
    this.ctx.font = this.getFont(10.0);
    this.ctx.fillStyle = '#f87171';
    this.ctx.fillText('RESET DESTINY TALENTS', modalX + modalW / 2, modalY + 36);

    this.drawOrnateSprite('dividerMiddle', modalX + 24, modalY + 48, modalW - 48, 8);

    // Calculation details (Same formula as Spellbook: level * 1000 gold)
    const resetCost = this.player.level * 1000;
    const canAfford = this.player.gold >= resetCost;

    this.ctx.font = this.getFont(8.0);
    this.ctx.fillStyle = '#cbd5e1';
    this.ctx.fillText(`LEVEL: ${this.player.level}`, modalX + modalW / 2, modalY + 84);

    this.ctx.font = this.getFont(7.5);
    this.ctx.fillStyle = '#94a3b8';
    this.ctx.fillText('FEE: 1,000 GOLD PER LEVEL', modalX + modalW / 2, modalY + 110);

    // Cost
    this.ctx.font = this.getFont(8.5);
    this.ctx.fillStyle = canAfford ? '#ffd60a' : '#ef4444';
    this.ctx.fillText(`COST: ${resetCost.toLocaleString()} GOLD`, modalX + modalW / 2, modalY + 142);

    // Buttons: [CONFIRM] and [CANCEL]
    const btnW = 140;
    const btnH = 36;
    const btnGap = 24;
    const btnY = modalY + modalH - btnH - 24;
    const confirmBtnX = modalX + Math.floor((modalW - (btnW * 2 + btnGap)) / 2);
    const cancelBtnX = confirmBtnX + btnW + btnGap;

    const isConfirmHover = this.mouseX >= confirmBtnX && this.mouseX <= confirmBtnX + btnW && this.mouseY >= btnY && this.mouseY <= btnY + btnH;
    const isCancelHover = this.mouseX >= cancelBtnX && this.mouseX <= cancelBtnX + btnW && this.mouseY >= btnY && this.mouseY <= btnY + btnH;

    // Confirm Button
    const confirmSlice = canAfford
      ? (isConfirmHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice')
      : 'buttonNormal9-Slice';
    this.draw9Slice(confirmSlice, confirmBtnX, btnY, btnW, btnH);
    this.ctx.font = this.getFont(8.0);
    this.ctx.fillStyle = canAfford ? (isConfirmHover ? '#4ade80' : '#ffffff') : '#64748b';
    this.ctx.fillText('CONFIRM', confirmBtnX + btnW / 2, btnY + 23);

    // Cancel Button
    const cancelSlice = isCancelHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice';
    this.draw9Slice(cancelSlice, cancelBtnX, btnY, btnW, btnH);
    this.ctx.fillStyle = isCancelHover ? '#f87171' : '#cbd5e1';
    this.ctx.fillText('CANCEL', cancelBtnX + btnW / 2, btnY + 23);

    this.ctx.textAlign = 'left';
  }

  private handleAscendancyMouseDown(button: number = 0) {
    // 0. If Reset Destiny Modal is open, handle modal confirmation exclusively
    if (this.resetDestinyModalOpen) {
      const modalW = 420;
      const modalH = 260;
      const modalX = Math.round((this.canvas.width - modalW) / 2);
      const modalY = Math.round((this.canvas.height - modalH) / 2);

      const btnW = 140;
      const btnH = 36;
      const btnGap = 24;
      const btnY = modalY + modalH - btnH - 24;
      const confirmBtnX = modalX + Math.floor((modalW - (btnW * 2 + btnGap)) / 2);
      const cancelBtnX = confirmBtnX + btnW + btnGap;

      // Click Confirm
      if (this.mouseX >= confirmBtnX && this.mouseX <= confirmBtnX + btnW && this.mouseY >= btnY && this.mouseY <= btnY + btnH) {
        const resetCost = this.player.level * 1000;
        if (this.player.gold < resetCost) {
          audio.play('ui_reject', 0.8);
          return;
        }

        if (this.allocatedDestinyPerks.size > 0) {
          this.player.gold -= resetCost;
          this.destinyPointsAvailable += this.allocatedDestinyPerks.size;
          this.allocatedDestinyPerks.clear();
          this.recalculateStats();
          this.saveGame();
          audio.play('item_unique', 0.9);
        }
        this.resetDestinyModalOpen = false;
        return;
      }

      // Click Cancel
      if (this.mouseX >= cancelBtnX && this.mouseX <= cancelBtnX + btnW && this.mouseY >= btnY && this.mouseY <= btnY + btnH) {
        audio.play('ui_click', 0.6);
        this.resetDestinyModalOpen = false;
        return;
      }

      // Click outside closes modal
      if (this.mouseX < modalX || this.mouseX > modalX + modalW || this.mouseY < modalY || this.mouseY > modalY + modalH) {
        this.resetDestinyModalOpen = false;
        return;
      }
      return;
    }

    const curHeroClass = (this.characterClasses[this.selectedClassIndex]?.id || 'warrior').toLowerCase();
    const heroClassObj = this.characterClasses.find(c => c.id.toLowerCase() === curHeroClass) || this.characterClasses[0];
    const ascendancies = heroClassObj.ascendancies || [];

    const headerX = 20;
    const headerY = 68;
    const headerW = this.canvas.width - 40;
    const resetBtnW = 110;
    const resetBtnH = 36;
    const resetBtnX = headerX + headerW - resetBtnW - 20;
    const resetBtnY = headerY + 16;

    // Click Reset Button -> Open Confirmation Modal
    if (button === 0 && this.mouseX >= resetBtnX && this.mouseX <= resetBtnX + resetBtnW && this.mouseY >= resetBtnY && this.mouseY <= resetBtnY + resetBtnH) {
      if (this.allocatedDestinyPerks.size > 0) {
        audio.play('ui_click', 0.7);
        this.resetDestinyModalOpen = true;
      } else {
        audio.play('ui_reject', 0.8);
      }
      return;
    }

    const colCount = 3;
    const startX = 20;
    const startY = 146;
    const totalAvailW = this.canvas.width - 40;
    const colGap = 16;
    const colW = Math.floor((totalAvailW - (colCount - 1) * colGap) / colCount);
    const panelH = this.canvas.height - startY - 20;

    for (let i = 0; i < ascendancies.length && i < colCount; i++) {
      const asc = ascendancies[i];
      const colX = startX + i * (colW + colGap);
      const topBarH = 74;
      const topBarY = startY + 14;
      const topBarX = colX + 14;
      const topBarW = colW - 28;

      const btnW = topBarW;
      const btnH = 34;
      const btnX = topBarX;
      const btnY = topBarY + topBarH + 10;

      // Click on Select Button or Header Bar toggles the path
      const isTopBarClicked = this.mouseX >= topBarX && this.mouseX <= topBarX + topBarW && this.mouseY >= topBarY && this.mouseY <= topBarY + topBarH;
      const isBtnClicked = this.mouseX >= btnX && this.mouseX <= btnX + btnW && this.mouseY >= btnY && this.mouseY <= btnY + btnH;

      if (button === 0 && (isTopBarClicked || isBtnClicked)) {
        const idx = this.selectedAscendancyIds.indexOf(asc.id);
        if (idx !== -1) {
          // Deselect clicked path
          audio.play('ui_click', 0.6);
          this.selectedAscendancyIds.splice(idx, 1);
          this.recalculateStats();
          this.saveGame();
          return;
        }

        // Enforce Fragment unlock limits
        const maxAllowedPaths = Math.min(2, this.fragmentsUnlocked);
        if (maxAllowedPaths === 0) {
          audio.play('ui_reject', 0.8);
          return;
        }

        audio.play('ui_click', 0.6);
        if (this.selectedAscendancyIds.length < maxAllowedPaths) {
          this.selectedAscendancyIds.push(asc.id);
        } else {
          // Replace the oldest path
          this.selectedAscendancyIds.shift();
          this.selectedAscendancyIds.push(asc.id);
        }
        this.recalculateStats();
        this.saveGame();
        return;
      }

      // Check perk nodes clicks inside this Path
      const isSelected = this.selectedAscendancyIds.includes(asc.id);
      const dividerY = btnY + btnH + 12;
      const perks = DESTINY_TREES[asc.id] || [];
      const treeTopY = dividerY + 24;
      const treeAvailH = panelH - (treeTopY - startY) - 24;

      const treeCols = 3;
      const treeRows = 4;
      const nodeSize = 64;

      const treePaddingX = 54;
      const innerTreeW = colW - treePaddingX * 2;
      const innerStartX = colX + treePaddingX;

      const colStep = (innerTreeW - nodeSize) / (treeCols - 1);
      const rowStep = (treeAvailH - nodeSize) / (treeRows - 1);

      for (const p of perks) {
        const nx = Math.round(innerStartX + p.col * colStep);
        const ny = Math.round(treeTopY + p.row * rowStep);
        const isHoverNode = this.mouseX >= nx && this.mouseX <= nx + nodeSize && this.mouseY >= ny && this.mouseY <= ny + nodeSize;

        if (isHoverNode) {
          if (button === 0) {
            // Left-Click: Allocate Perk
            if (!isSelected) {
              audio.play('ui_reject', 0.8);
              return;
            }
            if (this.allocatedDestinyPerks.has(p.id)) {
              return;
            }
            if (this.destinyPointsAvailable <= 0) {
              audio.play('ui_reject', 0.8);
              return;
            }

            // Verify prerequisites
            if (p.requires && p.requires.length > 0) {
              for (const reqId of p.requires) {
                if (!this.allocatedDestinyPerks.has(reqId)) {
                  audio.play('ui_reject', 0.8);
                  return;
                }
              }
            }

            // Allocate!
            this.allocatedDestinyPerks.add(p.id);
            this.destinyPointsAvailable = Math.max(0, this.destinyPointsAvailable - 1);
            audio.play('tree_node', 0.9);
            this.recalculateStats();
            this.saveGame();
            return;
          } else if (button === 2) {
            // Right-Click: Refund Perk
            if (!this.allocatedDestinyPerks.has(p.id)) {
              return;
            }

            // Check if any allocated perk depends on this one
            let canRefund = true;
            for (const other of perks) {
              if (this.allocatedDestinyPerks.has(other.id) && other.requires && other.requires.includes(p.id)) {
                canRefund = false;
                break;
              }
            }

            if (!canRefund) {
              audio.play('ui_reject', 0.8);
              return;
            }

            // Refund!
            this.allocatedDestinyPerks.delete(p.id);
            this.destinyPointsAvailable += 1;
            audio.play('ui_click', 0.7);
            this.recalculateStats();
            this.saveGame();
            return;
          }
        }
      }
    }
  }

  private getRarityColor(rarity: string): string {
    switch (rarity) {
      case 'Magic': return '#60a5fa';
      case 'Rare': return '#facc15';
      case 'Unique': return '#fb923c';
      default: return '#e2e8f0';
    }
  }

  // -------------------------------------------------------------
  // SETTINGS & TEST LAB DEDICATED SCREEN (TABBED UNIFIED WINDOW)
  // -------------------------------------------------------------
  public handleSettingsClick(x: number, y: number): boolean {
    const startY = 70;
    const modalX = 24;
    const modalW = this.canvas.width - 48;
    const modalH = this.canvas.height - startY - 24;

    const padX = 48;
    const contentW = modalW - padX * 2;

    // --- TAB BUTTON CLICKS (GRAPHICS / AUDIO / DEVTOOLS / GENERAL) ---
    const isAdmin = this.accountSaveData?.role === 'admin';
    const isInGame = (this.settingsReturnView === 'game') || (!this.settingsReturnView && this.activeCharacterId !== null);
    const tabs: { id: 'graphics' | 'audio' | 'devtools' | 'general'; label: string }[] = [
      { id: 'graphics', label: 'GRAPHICS' },
      { id: 'audio', label: 'AUDIO' }
    ];
    if (isAdmin) {
      tabs.push({ id: 'devtools', label: 'DEVTOOLS' });
    }
    if (isInGame) {
      tabs.push({ id: 'general', label: 'GENERAL' });
    }
    const tabW = 160;
    const tabH = 36;
    const tabGap = 16;
    const totalTabsW = tabs.length * tabW + (tabs.length - 1) * tabGap;
    const tabsStartX = modalX + Math.floor((modalW - totalTabsW) / 2);
    const tabsY = startY + 20;

    for (let i = 0; i < tabs.length; i++) {
      const tx = tabsStartX + i * (tabW + tabGap);
      if (x >= tx && x <= tx + tabW && y >= tabsY && y <= tabsY + tabH) {
        audio.play('ui_click', 0.6);
        this.settingsTab = tabs[i].id;
        return true;
      }
    }

    // Top-Right Close Button [BACK / MENU]
    const closeBtnW = 100;
    const closeBtnH = 34;
    const closeBtnX = modalX + modalW - closeBtnW - 20;
    const closeBtnY = startY + 20;
    if (x >= closeBtnX && x <= closeBtnX + closeBtnW && y >= closeBtnY && y <= closeBtnY + closeBtnH) {
      audio.play('ui_click', 0.6);
      this.activeView = this.settingsReturnView || (this.authenticatedUser ? 'game' : 'title');
      return true;
    }

    let curY = startY + 84;

    // --- GRAPHICS TAB CONTENT ---
    if (this.settingsTab === 'graphics') {
      const btnW = 50;
      const btnH = 32;

      // 1. Camera Zoom (- / + / RESET)
      const zoomRowY = curY + 22;
      if (x >= modalX + padX && x <= modalX + padX + btnW && y >= zoomRowY && y <= zoomRowY + btnH) {
        audio.play('ui_click', 0.6);
        this.cameraZoom = Math.max(this.minCameraZoom, parseFloat((this.cameraZoom - 0.25).toFixed(2)));
        return true;
      }
      const plusZoomX = modalX + padX + btnW + 10;
      if (x >= plusZoomX && x <= plusZoomX + btnW && y >= zoomRowY && y <= zoomRowY + btnH) {
        audio.play('ui_click', 0.6);
        this.cameraZoom = Math.min(this.maxCameraZoom, parseFloat((this.cameraZoom + 0.25).toFixed(2)));
        return true;
      }
      const resetZoomX = plusZoomX + btnW + 10;
      const resetBtnW = 80;
      if (x >= resetZoomX && x <= resetZoomX + resetBtnW && y >= zoomRowY && y <= zoomRowY + btnH) {
        audio.play('ui_click', 0.6);
        this.cameraZoom = 3.9;
        return true;
      }

      curY += 76;

      // 2. Font Scale (- / + / RESET)
      const fontRowY = curY + 22;
      if (x >= modalX + padX && x <= modalX + padX + btnW && y >= fontRowY && y <= fontRowY + btnH) {
        audio.play('ui_click', 0.6);
        this.fontScale = Math.max(this.minFontScale, parseFloat((this.fontScale - 0.1).toFixed(2)));
        return true;
      }
      const plusFontX = modalX + padX + btnW + 10;
      if (x >= plusFontX && x <= plusFontX + btnW && y >= fontRowY && y <= fontRowY + btnH) {
        audio.play('ui_click', 0.6);
        this.fontScale = Math.min(this.maxFontScale, parseFloat((this.fontScale + 0.1).toFixed(2)));
        return true;
      }
      const resetFontX = plusFontX + btnW + 10;
      const resetFontBtnW = 80;
      if (x >= resetFontX && x <= resetFontX + resetFontBtnW && y >= fontRowY && y <= fontRowY + btnH) {
        audio.play('ui_click', 0.6);
        this.fontScale = 2.5;
        return true;
      }

      curY += 76;

      // 3. Cursor Scale (- / + / RESET)
      const cursorRowY = curY + 22;
      if (x >= modalX + padX && x <= modalX + padX + btnW && y >= cursorRowY && y <= cursorRowY + btnH) {
        audio.play('ui_click', 0.6);
        this.cursorScale = Math.max(this.minCursorScale, parseFloat((this.cursorScale - 0.25).toFixed(2)));
        this.updateCursor();
        return true;
      }
      const plusCursorX = modalX + padX + btnW + 10;
      if (x >= plusCursorX && x <= plusCursorX + btnW && y >= cursorRowY && y <= cursorRowY + btnH) {
        audio.play('ui_click', 0.6);
        this.cursorScale = Math.min(this.maxCursorScale, parseFloat((this.cursorScale + 0.25).toFixed(2)));
        this.updateCursor();
        return true;
      }
      const resetCursorX = plusCursorX + btnW + 10;
      const resetCursorBtnW = 80;
      if (x >= resetCursorX && x <= resetCursorX + resetCursorBtnW && y >= cursorRowY && y <= cursorRowY + btnH) {
        audio.play('ui_click', 0.6);
        this.cursorScale = 2.0;
        this.updateCursor();
        return true;
      }
    }

    // --- AUDIO TAB CONTENT ---
    if (this.settingsTab === 'audio') {
      const audioBtnW = 120;
      const audioBtnH = 34;

      // 1. Master Audio Toggle
      const masterBtnY = curY + 22;
      if (x >= modalX + padX && x <= modalX + padX + audioBtnW && y >= masterBtnY && y <= masterBtnY + audioBtnH) {
        audio.play('ui_click', 0.6);
        audio.toggleMute();
        return true;
      }

      // 2. Sound Effects Toggle (Spells and Attacks)
      const effectsSectionY = curY + 76;
      const effectsBtnY = effectsSectionY + 22;
      if (x >= modalX + padX && x <= modalX + padX + audioBtnW && y >= effectsBtnY && y <= effectsBtnY + audioBtnH) {
        audio.play('ui_click', 0.6);
        audio.toggleEffectsMute();
        return true;
      }
    }

    // --- DEVTOOLS TAB CONTENT ---
    if (this.settingsTab === 'devtools') {
      const colGap = 24;
      const colW = Math.floor((contentW - colGap * 2) / 3);
      const col1X = modalX + padX;
      const col2X = col1X + colW + colGap;
      const col3X = col2X + colW + colGap;
      const topY = curY + 10;
      const btnH = 38;
      const btnGap = 10;

      // 1. Column 1 Clicks: Currency & Progression
      const col1Actions = ['gold_1k', 'gold_50k', 'materials_50', 'level_plus1', 'level_max', 'passives_10'];
      for (let i = 0; i < col1Actions.length; i++) {
        const by = topY + 22 + i * (btnH + btnGap);
        if (x >= col1X && x <= col1X + colW && y >= by && y <= by + btnH) {
          const act = col1Actions[i];
          audio.play('ui_click', 0.6);

          if (act === 'gold_1k') {
            this.player.gold += 1000;
            audio.play('coin', 0.8);
          } else if (act === 'gold_50k') {
            this.player.gold += 50000;
            audio.play('coin', 1.0);
          } else if (act === 'materials_50') {
            this.player.materials.ironScraps += 50;
            this.player.materials.arcaneDust += 50;
            this.player.materials.forgedIngot += 50;
            this.player.materials.voidCore += 50;
            audio.play('coin', 0.8);
          } else if (act === 'level_plus1') {
            if (this.player.level < 50) {
              this.player.level++;
              this.passiveTree.availablePoints++;
              this.skillPointsAvailable++;
              audio.play('level_up', 0.9);
              this.recalculateStats();
            }
          } else if (act === 'level_max') {
            const added = Math.max(0, 50 - this.player.level);
            this.player.level = 50;
            this.passiveTree.availablePoints += added;
            this.skillPointsAvailable += added;
            audio.play('level_up', 1.0);
            this.recalculateStats();
          } else if (act === 'passives_10') {
            this.passiveTree.availablePoints += 10;
            audio.play('level_up', 0.8);
          }
          return true;
        }
      }

      // 2. Column 2 Clicks: Cheats & Spawner
      const col2Actions = ['toggle_god', 'kill_monsters', 'unlock_acts', 'complete_all_game', 'spawn_gear', 'fill_satchel', 'spawn_gear_plus9'];
      for (let i = 0; i < col2Actions.length; i++) {
        const by = topY + 22 + i * (btnH + btnGap);
        if (x >= col2X && x <= col2X + colW && y >= by && y <= by + btnH) {
          const act = col2Actions[i];
          audio.play('ui_click', 0.6);

          if (act === 'toggle_god') {
            this.isGodMode = !this.isGodMode;
            if (this.isGodMode) {
              this.player.hp = this.player.maxHp;
              this.player.mana = this.player.maxMana;
              audio.play('potion_drink', 0.8);
            }
          } else if (act === 'kill_monsters') {
            for (let mIdx = 0; mIdx < this.monsterPool.count; mIdx++) {
              const m = this.monsterPool.getActive(mIdx);
              if (m && m.state !== 'Death') {
                m.hp = 0;
                m.state = 'Death';
                m.deathTimer = 0.5;
              }
            }
            audio.play('monster_death', 0.9);
          } else if (act === 'unlock_acts') {
            this.worldMap.unlockAllWaypoints();
            audio.play('item_unique', 0.9);
          } else if (act === 'complete_all_game') {
            // Level 50 & points grant
            const added = Math.max(0, 50 - this.player.level);
            this.player.level = 50;
            this.player.currentXp = 0;
            this.player.nextLevelXp = Math.round(100 * Math.pow(1.22, 49));
            this.passiveTree.availablePoints += added;
            this.skillPointsAvailable += added;

            // Complete and unlock all waypoints and acts
            this.worldMap.unlockAllWaypoints();
            for (const wp of this.worldMap.waypoints.values()) {
              wp.status = 'cleared';
            }

            // Unlock all 3 divine fragments (enables cross-class skills & ascendancies)
            this.fragmentsUnlocked = 3;
            this.destinyPointsAvailable = Math.max(0, 15 - this.allocatedDestinyPerks.size);

            // Stats recalculation and full vitals restore
            this.recalculateStats();
            this.player.hp = this.player.maxHp;
            this.player.mana = this.player.maxMana;
            this.player.energyShield = this.player.maxEnergyShield;

            this.saveActiveCharacterData();
            audio.play('level_up', 1.0);
            audio.play('area_clear', 1.0);
          } else if (act === 'spawn_gear') {
            const rarities: import('./ItemGenerator').ItemRarity[] = ['Normal', 'Magic', 'Rare', 'Unique'];
            const targetLvl = Math.max(1, this.player.level);
            for (const r of rarities) {
              const freeSlot = this.inventory.findIndex(item => item === null);
              if (freeSlot !== -1) {
                this.inventory[freeSlot] = ItemGenerator.generateDrop(targetLvl, r);
              }
            }
            audio.play('item_rare', 0.9);
          } else if (act === 'fill_satchel') {
            const rarities: import('./ItemGenerator').ItemRarity[] = ['Magic', 'Rare', 'Unique'];
            const targetLvl = Math.max(1, this.player.level);
            for (let slot = 0; slot < 20; slot++) {
              if (this.inventory[slot] === null) {
                const r = rarities[Math.floor(Math.random() * rarities.length)];
                this.inventory[slot] = ItemGenerator.generateDrop(targetLvl, r);
              }
            }
            audio.play('item_unique', 0.9);
          } else if (act === 'spawn_gear_plus9') {
            const targetLvl = Math.max(1, this.player.level);
            const freeSlot = this.inventory.findIndex(item => item === null);
            if (freeSlot !== -1) {
              const item = ItemGenerator.generateDrop(targetLvl, 'Rare');
              item.refineLevel = 9;
              this.inventory[freeSlot] = item;
              audio.play('item_rare', 1.0);
              audio.play('level_up', 0.8);
            } else {
              audio.play('ui_reject', 0.8);
            }
          }
          return true;
        }
      }

      // 3. Column 3 Clicks: Switch Hero Class & Debug Tools
      for (let c = 0; c < this.characterClasses.length; c++) {
        const by = topY + 22 + c * (btnH + btnGap);
        if (x >= col3X && x <= col3X + colW && y >= by && y <= by + btnH) {
          audio.play('ui_click', 0.6);
          this.selectedClassIndex = c;
          const newClassId = this.characterClasses[c].id;
          this.selectedAscendancyIds = [];
          this.playerEquippedSkills = this.getDefaultSkillsForClass(newClassId);
          this.skillCooldowns = [0.0, 0.0, 0.0, 0.0];
          this.recalculateStats();
          this.saveGame();
          return true;
        }
      }

      // Column 3 Tool 1: Reset to Level 1
      const resetLvlY = topY + 22 + 4 * (btnH + btnGap);
      if (x >= col3X && x <= col3X + colW && y >= resetLvlY && y <= resetLvlY + btnH) {
        audio.play('ui_click', 0.6);
        this.player.level = 1;
        this.player.currentXp = 0;
        this.player.nextLevelXp = 100;
        // Reset allocated passives and available points to fresh level 1 baseline
        this.passiveTree.allocatedNodes.clear();
        this.passiveTree.availablePoints = 0;
        this.playerSkillLevels = {};
        this.skillPointsAvailable = 0;
        this.recalculateStats();
        this.player.hp = this.player.maxHp;
        this.player.mana = this.player.maxMana;
        this.player.energyShield = this.player.maxEnergyShield;
        this.saveActiveCharacterData();
        audio.play('potion_drink', 0.9);
        return true;
      }

      // Column 3 Tool 2: Toggle Tile Coordinates Overlay
      const coordsY = topY + 22 + 5 * (btnH + btnGap);
      if (x >= col3X && x <= col3X + colW && y >= coordsY && y <= coordsY + btnH) {
        audio.play('ui_click', 0.6);
        this.showTileCoords = !this.showTileCoords;
        return true;
      }

      // Column 3 Tool 3: Toggle Monster Paths Overlay (Mini-Boss & Boss)
      const pathsY = topY + 22 + 6 * (btnH + btnGap);
      if (x >= col3X && x <= col3X + colW && y >= pathsY && y <= pathsY + btnH) {
        audio.play('ui_click', 0.6);
        this.showMonsterPaths = !this.showMonsterPaths;
        return true;
      }

      // Column 3 Tool 4: Toggle DPS Meter Overlay (5s Total DPS measurement)
      const dpsBtnY = topY + 22 + 7 * (btnH + btnGap);
      if (x >= col3X && x <= col3X + colW && y >= dpsBtnY && y <= dpsBtnY + btnH) {
        audio.play('ui_click', 0.6);
        this.showDpsMeter = !this.showDpsMeter;
        if (this.showDpsMeter) {
          this.dpsAccumulatedDamage = 0.0;
          this.dpsWindowTimer = 0.0;
          this.currentDps = 0.0;
        }
        return true;
      }

      // Column 3 Tool 5: Toggle Skill AoE Overlay
      const aoeBtnY = topY + 22 + 8 * (btnH + btnGap);
      if (x >= col3X && x <= col3X + colW && y >= aoeBtnY && y <= aoeBtnY + btnH) {
        audio.play('ui_click', 0.6);
        this.showSkillAoE = !this.showSkillAoE;
        return true;
      }
    }

    // --- GENERAL TAB CONTENT (IN-GAME ONLY) ---
    if (this.settingsTab === 'general') {
      const btnW = 380;
      const btnH = 50;
      const btnX = modalX + Math.floor((modalW - btnW) / 2);
      const btnY = startY + modalH - btnH - 24;

      if (x >= btnX && x <= btnX + btnW && y >= btnY && y <= btnY + btnH) {
        audio.play('ui_click', 0.6);
        this.saveActiveCharacterData();
        this.activeCharacterId = null;

        // Cleanup Multiplayer and Lobby sessions
        LobbyNetworkManager.getInstance().leaveLobby();
        MultiplayerP2PManager.getInstance().cleanup();

        this.startLoadingTransition({
          duration: 1.5,
          targetView: 'character_select'
        });
        return true;
      }
    }

    return true;
  }

  private drawSettingsScreen() {
    // 0. Dark void backdrop
    this.ctx.fillStyle = '#0b0c10';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    const startY = 70;
    const modalX = 24;
    const modalW = this.canvas.width - 48;
    const modalH = this.canvas.height - startY - 24;

    // Single unified window frame
    this.draw9Slice('mainPanel9-Slice', modalX, startY, modalW, modalH);

    // ==========================================
    // TOP NAVIGATION TABS: GRAPHICS / AUDIO / DEVTOOLS / GENERAL
    // ==========================================
    const isAdmin = this.accountSaveData?.role === 'admin';
    const isInGame = (this.settingsReturnView === 'game') || (!this.settingsReturnView && this.activeCharacterId !== null);
    const tabs: { id: 'graphics' | 'audio' | 'devtools' | 'general'; label: string }[] = [
      { id: 'graphics', label: 'GRAPHICS' },
      { id: 'audio', label: 'AUDIO' }
    ];
    if (isAdmin) {
      tabs.push({ id: 'devtools', label: 'DEVTOOLS' });
    }
    if (isInGame) {
      tabs.push({ id: 'general', label: 'GENERAL' });
    }
    const tabW = 160;
    const tabH = 36;
    const tabGap = 16;
    const totalTabsW = tabs.length * tabW + (tabs.length - 1) * tabGap;
    const tabsStartX = modalX + Math.floor((modalW - totalTabsW) / 2);
    const tabsY = startY + 20;

    for (let i = 0; i < tabs.length; i++) {
      const tab = tabs[i];
      const tx = tabsStartX + i * (tabW + tabGap);
      const isSelected = this.settingsTab === tab.id;
      const isHover = this.mouseX >= tx && this.mouseX <= tx + tabW && this.mouseY >= tabsY && this.mouseY <= tabsY + tabH;

      const slice = isSelected ? 'buttonPressed9-Slice' : (isHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice');
      this.draw9Slice(slice, tx, tabsY, tabW, tabH);

      this.ctx.textAlign = 'center';
      this.ctx.font = this.getFont(10);
      this.ctx.fillStyle = isSelected ? '#fef08a' : (isHover ? '#ffffff' : '#cbd5e1');
      this.ctx.fillText(tab.label, tx + tabW / 2, tabsY + 23);
    }

    // Top-Right Close Button [X / BACK]
    const closeBtnW = 100;
    const closeBtnH = 34;
    const closeBtnX = modalX + modalW - closeBtnW - 20;
    const closeBtnY = startY + 20;
    const isCloseHover = this.mouseX >= closeBtnX && this.mouseX <= closeBtnX + closeBtnW && this.mouseY >= closeBtnY && this.mouseY <= closeBtnY + closeBtnH;
    this.draw9Slice(isCloseHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', closeBtnX, closeBtnY, closeBtnW, closeBtnH);
    this.ctx.textAlign = 'center';
    this.ctx.font = this.getFont(9);
    this.ctx.fillStyle = isCloseHover ? '#f87171' : '#cbd5e1';
    this.ctx.fillText(this.authenticatedUser ? 'BACK' : 'MENU', closeBtnX + closeBtnW / 2, closeBtnY + 22);
    this.ctx.textAlign = 'left';

    // Top divider below tabs
    this.drawOrnateSprite('dividerMiddle', modalX + 32, startY + 68, modalW - 64, 10);

    const padX = 48;
    const contentW = modalW - padX * 2;
    const leftColW = Math.min(600, Math.floor(contentW * 0.52));

    let curY = startY + 84;

    // ==========================================
    // 1. TAB: GRAPHICS
    // ==========================================
    if (this.settingsTab === 'graphics') {
      const btnW = 50;
      const btnH = 32;
      const resetBtnW = 80;

      // --- A. CAMERA ZOOM ---
      this.ctx.textAlign = 'left';
      this.ctx.fillStyle = '#fef08a';
      this.ctx.font = this.getFont(9);
      this.ctx.fillText('CAMERA ZOOM', modalX + padX, curY + 10);

      const zoomRowY = curY + 20;
      const minusZoomHover = this.mouseX >= modalX + padX && this.mouseX <= modalX + padX + btnW && this.mouseY >= zoomRowY && this.mouseY <= zoomRowY + btnH;
      this.draw9Slice(minusZoomHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', modalX + padX, zoomRowY, btnW, btnH);
      this.ctx.fillStyle = minusZoomHover ? '#ffffff' : '#cbd5e1';
      this.ctx.font = this.getFont(10);
      this.ctx.textAlign = 'center';
      this.ctx.fillText('-', modalX + padX + btnW / 2, zoomRowY + 21);

      const plusZoomX = modalX + padX + btnW + 10;
      const plusZoomHover = this.mouseX >= plusZoomX && this.mouseX <= plusZoomX + btnW && this.mouseY >= zoomRowY && this.mouseY <= zoomRowY + btnH;
      this.draw9Slice(plusZoomHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', plusZoomX, zoomRowY, btnW, btnH);
      this.ctx.fillStyle = plusZoomHover ? '#ffffff' : '#cbd5e1';
      this.ctx.fillText('+', plusZoomX + btnW / 2, zoomRowY + 21);

      const resetZoomX = plusZoomX + btnW + 10;
      const resetZoomHover = this.mouseX >= resetZoomX && this.mouseX <= resetZoomX + resetBtnW && this.mouseY >= zoomRowY && this.mouseY <= zoomRowY + btnH;
      this.draw9Slice(resetZoomHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', resetZoomX, zoomRowY, resetBtnW, btnH);
      this.ctx.fillStyle = resetZoomHover ? '#ffffff' : '#94a3b8';
      this.ctx.font = this.getFont(8);
      this.ctx.fillText('RESET', resetZoomX + resetBtnW / 2, zoomRowY + 20);

      this.ctx.fillStyle = '#fef08a';
      this.ctx.font = this.getFont(10);
      this.ctx.textAlign = 'right';
      this.ctx.fillText(`${(this.cameraZoom * 100).toFixed(0)}%`, modalX + padX + leftColW, zoomRowY + 22);

      curY += 66;
      this.drawOrnateSprite('dividerMiddle', modalX + padX, curY, leftColW, 8);
      curY += 14;

      // --- B. FONT SCALE ---
      this.ctx.textAlign = 'left';
      this.ctx.fillStyle = '#fef08a';
      this.ctx.font = this.getFont(9);
      this.ctx.fillText('FONT SCALE', modalX + padX, curY + 10);

      const fontRowY = curY + 20;
      const minusFontHover = this.mouseX >= modalX + padX && this.mouseX <= modalX + padX + btnW && this.mouseY >= fontRowY && this.mouseY <= fontRowY + btnH;
      this.draw9Slice(minusFontHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', modalX + padX, fontRowY, btnW, btnH);
      this.ctx.fillStyle = minusFontHover ? '#ffffff' : '#cbd5e1';
      this.ctx.font = this.getFont(10);
      this.ctx.textAlign = 'center';
      this.ctx.fillText('-', modalX + padX + btnW / 2, fontRowY + 21);

      const plusFontX = modalX + padX + btnW + 10;
      const plusFontHover = this.mouseX >= plusFontX && this.mouseX <= plusFontX + btnW && this.mouseY >= fontRowY && this.mouseY <= fontRowY + btnH;
      this.draw9Slice(plusFontHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', plusFontX, fontRowY, btnW, btnH);
      this.ctx.fillStyle = plusFontHover ? '#ffffff' : '#cbd5e1';
      this.ctx.fillText('+', plusFontX + btnW / 2, fontRowY + 21);

      const resetFontX = plusFontX + btnW + 10;
      const resetFontHover = this.mouseX >= resetFontX && this.mouseX <= resetFontX + resetBtnW && this.mouseY >= fontRowY && this.mouseY <= fontRowY + btnH;
      this.draw9Slice(resetFontHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', resetFontX, fontRowY, resetBtnW, btnH);
      this.ctx.fillStyle = resetFontHover ? '#ffffff' : '#94a3b8';
      this.ctx.font = this.getFont(8);
      this.ctx.fillText('RESET', resetFontX + resetBtnW / 2, fontRowY + 20);

      this.ctx.fillStyle = '#fef08a';
      this.ctx.font = this.getFont(10);
      this.ctx.textAlign = 'right';
      this.ctx.fillText(`${(this.fontScale * 100).toFixed(0)}%`, modalX + padX + leftColW, fontRowY + 22);

      curY += 66;
      this.drawOrnateSprite('dividerMiddle', modalX + padX, curY, leftColW, 8);
      curY += 14;

      // --- C. CURSOR SCALE ---
      this.ctx.textAlign = 'left';
      this.ctx.fillStyle = '#fef08a';
      this.ctx.font = this.getFont(9);
      this.ctx.fillText('CURSOR SCALE', modalX + padX, curY + 10);

      const cursorRowY = curY + 20;
      const minusCursorHover = this.mouseX >= modalX + padX && this.mouseX <= modalX + padX + btnW && this.mouseY >= cursorRowY && this.mouseY <= cursorRowY + btnH;
      this.draw9Slice(minusCursorHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', modalX + padX, cursorRowY, btnW, btnH);
      this.ctx.fillStyle = minusCursorHover ? '#ffffff' : '#cbd5e1';
      this.ctx.font = this.getFont(10);
      this.ctx.textAlign = 'center';
      this.ctx.fillText('-', modalX + padX + btnW / 2, cursorRowY + 21);

      const plusCursorX = modalX + padX + btnW + 10;
      const plusCursorHover = this.mouseX >= plusCursorX && this.mouseX <= plusCursorX + btnW && this.mouseY >= cursorRowY && this.mouseY <= cursorRowY + btnH;
      this.draw9Slice(plusCursorHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', plusCursorX, cursorRowY, btnW, btnH);
      this.ctx.fillStyle = plusCursorHover ? '#ffffff' : '#cbd5e1';
      this.ctx.fillText('+', plusCursorX + btnW / 2, cursorRowY + 21);

      const resetCursorX = plusCursorX + btnW + 10;
      const resetCursorHover = this.mouseX >= resetCursorX && this.mouseX <= resetCursorX + resetBtnW && this.mouseY >= cursorRowY && this.mouseY <= cursorRowY + btnH;
      this.draw9Slice(resetCursorHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', resetCursorX, cursorRowY, resetBtnW, btnH);
      this.ctx.fillStyle = resetCursorHover ? '#ffffff' : '#94a3b8';
      this.ctx.font = this.getFont(8);
      this.ctx.fillText('RESET', resetCursorX + resetBtnW / 2, cursorRowY + 20);

      this.ctx.fillStyle = '#fef08a';
      this.ctx.font = this.getFont(10);
      this.ctx.textAlign = 'right';
      this.ctx.fillText(`${(this.cursorScale * 100).toFixed(0)}%`, modalX + padX + leftColW, cursorRowY + 22);
    }

    // ==========================================
    // 2. TAB: AUDIO
    // ==========================================
    if (this.settingsTab === 'audio') {
      const audioBtnW = 120;
      const audioBtnH = 34;

      // --- A. MASTER AUDIO ---
      this.ctx.textAlign = 'left';
      this.ctx.fillStyle = '#fef08a';
      this.ctx.font = this.getFont(9);
      this.ctx.fillText('MASTER AUDIO', modalX + padX, curY + 10);

      const masterBtnY = curY + 22;
      const isMasterHover = this.mouseX >= modalX + padX && this.mouseX <= modalX + padX + audioBtnW && this.mouseY >= masterBtnY && this.mouseY <= masterBtnY + audioBtnH;
      this.draw9Slice(isMasterHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', modalX + padX, masterBtnY, audioBtnW, audioBtnH);

      this.ctx.fillStyle = audio.isMuted ? '#f87171' : '#4ade80';
      this.ctx.font = this.getFont(9);
      this.ctx.textAlign = 'center';
      this.ctx.fillText(audio.isMuted ? 'OFF' : 'ON', modalX + padX + audioBtnW / 2, masterBtnY + 22);

      curY += 76;
      this.drawOrnateSprite('dividerMiddle', modalX + padX, curY - 10, leftColW, 8);

      // --- B. SOUND EFFECTS ---
      this.ctx.textAlign = 'left';
      this.ctx.fillStyle = '#fef08a';
      this.ctx.font = this.getFont(9);
      this.ctx.fillText('SOUND EFFECTS', modalX + padX, curY + 10);

      const effectsBtnY = curY + 22;
      const isEffectsHover = this.mouseX >= modalX + padX && this.mouseX <= modalX + padX + audioBtnW && this.mouseY >= effectsBtnY && this.mouseY <= effectsBtnY + audioBtnH;
      this.draw9Slice(isEffectsHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', modalX + padX, effectsBtnY, audioBtnW, audioBtnH);

      this.ctx.fillStyle = audio.isEffectsMuted ? '#f87171' : '#4ade80';
      this.ctx.font = this.getFont(9);
      this.ctx.textAlign = 'center';
      this.ctx.fillText(audio.isEffectsMuted ? 'OFF' : 'ON', modalX + padX + audioBtnW / 2, effectsBtnY + 22);
    }

    // ==========================================
    // 3. TAB: DEVTOOLS
    // ==========================================
    if (this.settingsTab === 'devtools') {
      const colGap = 24;
      const colW = Math.floor((contentW - colGap * 2) / 3);
      const col1X = modalX + padX;
      const col2X = col1X + colW + colGap;
      const col3X = col2X + colW + colGap;
      const topY = curY + 10;
      const btnH = 38;
      const btnGap = 10;

      // ========================================================
      // COLUMN 1: CURRENCY & PROGRESSION
      // ========================================================
      this.ctx.textAlign = 'left';
      this.ctx.fillStyle = '#fef08a';
      this.ctx.font = this.getFont(9);
      this.ctx.fillText('CURRENCY & PROGRESSION', col1X, topY);
      this.drawOrnateSprite('dividerMiddle', col1X, topY + 6, colW, 6);

      const col1Buttons = [
        { label: '+1,000 GOLD', action: 'gold_1k', color: '#facc15' },
        { label: '+50,000 GOLD', action: 'gold_50k', color: '#facc15' },
        { label: '+50 ALL MATERIALS', action: 'materials_50', color: '#60a5fa' },
        { label: '+1 HERO LEVEL', action: 'level_plus1', color: '#4ade80' },
        { label: 'MAX LEVEL (50)', action: 'level_max', color: '#a855f7' },
        { label: '+10 PASSIVE POINTS', action: 'passives_10', color: '#38bdf8' }
      ];

      for (let i = 0; i < col1Buttons.length; i++) {
        const b = col1Buttons[i];
        const by = topY + 22 + i * (btnH + btnGap);
        const isHover = this.mouseX >= col1X && this.mouseX <= col1X + colW && this.mouseY >= by && this.mouseY <= by + btnH;
        this.draw9Slice(isHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', col1X, by, colW, btnH);

        this.ctx.textAlign = 'center';
        this.ctx.fillStyle = isHover ? '#ffffff' : b.color;
        this.ctx.font = this.getFont(8);
        this.ctx.fillText(b.label, col1X + colW / 2, by + 23);
      }

      // ========================================================
      // COLUMN 2: COMBAT MODES & SPAWNER
      // ========================================================
      this.ctx.textAlign = 'left';
      this.ctx.fillStyle = '#fef08a';
      this.ctx.font = this.getFont(9);
      this.ctx.fillText('CHEATS & SPAWNER', col2X, topY);
      this.drawOrnateSprite('dividerMiddle', col2X, topY + 6, colW, 6);

      const godLabel = `GOD MODE: ${this.isGodMode ? 'ACTIVE [ON]' : 'DISABLED [OFF]'}`;
      const col2Buttons = [
        { label: godLabel, action: 'toggle_god', color: this.isGodMode ? '#22c55e' : '#f87171' },
        { label: 'KILL ALL MONSTERS', action: 'kill_monsters', color: '#ef4444' },
        { label: 'UNLOCK ALL ACTS & MAPS', action: 'unlock_acts', color: '#38bdf8' },
        { label: 'MAX LEVEL & COMPLETE ACTS', action: 'complete_all_game', color: '#ec4899' },
        { label: 'SPAWN GEAR PACK (4 ITEMS)', action: 'spawn_gear', color: '#f59e0b' },
        { label: 'FILL SATCHEL WITH GEAR', action: 'fill_satchel', color: '#c084fc' },
        { label: 'SPAWN +9 REFINED GEAR', action: 'spawn_gear_plus9', color: '#fbbf24' }
      ];

      for (let i = 0; i < col2Buttons.length; i++) {
        const b = col2Buttons[i];
        const by = topY + 22 + i * (btnH + btnGap);
        const isHover = this.mouseX >= col2X && this.mouseX <= col2X + colW && this.mouseY >= by && this.mouseY <= by + btnH;
        this.draw9Slice(isHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', col2X, by, colW, btnH);

        this.ctx.textAlign = 'center';
        this.ctx.fillStyle = isHover ? '#ffffff' : b.color;
        this.ctx.font = this.getFont(8);
        this.ctx.fillText(b.label, col2X + colW / 2, by + 23);
      }

      // ========================================================
      // COLUMN 3: SWITCH HERO CLASS
      // ========================================================
      this.ctx.textAlign = 'left';
      this.ctx.fillStyle = '#fef08a';
      this.ctx.font = this.getFont(9);
      this.ctx.fillText('SWITCH HERO CLASS', col3X, topY);
      this.drawOrnateSprite('dividerMiddle', col3X, topY + 6, colW, 6);

      for (let c = 0; c < this.characterClasses.length; c++) {
        const cls = this.characterClasses[c];
        const by = topY + 22 + c * (btnH + btnGap);
        const isHover = this.mouseX >= col3X && this.mouseX <= col3X + colW && this.mouseY >= by && this.mouseY <= by + btnH;
        const isSelected = this.selectedClassIndex === c;

        const slice = isSelected ? 'buttonPressed9-Slice' : (isHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice');
        this.draw9Slice(slice, col3X, by, colW, btnH);

        this.ctx.textAlign = 'left';
        this.ctx.fillStyle = isSelected ? '#fef08a' : (isHover ? '#ffffff' : '#cbd5e1');
        this.ctx.font = this.getFont(9);
        this.ctx.fillText(cls.name.toUpperCase(), col3X + 16, by + 24);

        if (isSelected) {
          this.ctx.fillStyle = '#4ade80';
          this.ctx.font = this.getFont(7);
          this.ctx.textAlign = 'right';
          this.ctx.fillText('ACTIVE', col3X + colW - 14, by + 24);
        }
      }

      // Tool 1: Reset to Level 1 Button
      const resetLvlY = topY + 22 + 4 * (btnH + btnGap);
      const isResetLvlHover = this.mouseX >= col3X && this.mouseX <= col3X + colW && this.mouseY >= resetLvlY && this.mouseY <= resetLvlY + btnH;
      this.draw9Slice(isResetLvlHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', col3X, resetLvlY, colW, btnH);
      this.ctx.textAlign = 'center';
      this.ctx.fillStyle = isResetLvlHover ? '#ffffff' : '#f87171';
      this.ctx.font = this.getFont(8);
      this.ctx.fillText('RESET TO LEVEL 1', col3X + colW / 2, resetLvlY + 23);

      // Tool 2: Toggle Tile Coordinates Overlay Button
      const coordsY = topY + 22 + 5 * (btnH + btnGap);
      const isCoordsHover = this.mouseX >= col3X && this.mouseX <= col3X + colW && this.mouseY >= coordsY && this.mouseY <= coordsY + btnH;
      const coordsSlice = this.showTileCoords ? 'buttonPressed9-Slice' : (isCoordsHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice');
      this.draw9Slice(coordsSlice, col3X, coordsY, colW, btnH);
      this.ctx.textAlign = 'center';
      this.ctx.fillStyle = this.showTileCoords ? '#38bdf8' : (isCoordsHover ? '#ffffff' : '#94a3b8');
      this.ctx.font = this.getFont(8);
      this.ctx.fillText(`TILE COORDS: ${this.showTileCoords ? 'ON' : 'OFF'}`, col3X + colW / 2, coordsY + 23);

      // Tool 3: Toggle Monster Paths Overlay Button (Mini-Boss & Boss)
      const pathsY = topY + 22 + 6 * (btnH + btnGap);
      const isPathsHover = this.mouseX >= col3X && this.mouseX <= col3X + colW && this.mouseY >= pathsY && this.mouseY <= pathsY + btnH;
      const pathsSlice = this.showMonsterPaths ? 'buttonPressed9-Slice' : (isPathsHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice');
      this.draw9Slice(pathsSlice, col3X, pathsY, colW, btnH);
      this.ctx.textAlign = 'center';
      this.ctx.fillStyle = this.showMonsterPaths ? '#4ade80' : (isPathsHover ? '#ffffff' : '#94a3b8');
      this.ctx.font = this.getFont(8);
      this.ctx.fillText(`MONSTER PATHS: ${this.showMonsterPaths ? 'ON' : 'OFF'}`, col3X + colW / 2, pathsY + 23);

      // Tool 4: Toggle DPS Meter Overlay Button (5s Total DPS measurement)
      const dpsBtnY = topY + 22 + 7 * (btnH + btnGap);
      const isDpsHover = this.mouseX >= col3X && this.mouseX <= col3X + colW && this.mouseY >= dpsBtnY && this.mouseY <= dpsBtnY + btnH;
      const dpsSlice = this.showDpsMeter ? 'buttonPressed9-Slice' : (isDpsHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice');
      this.draw9Slice(dpsSlice, col3X, dpsBtnY, colW, btnH);
      this.ctx.textAlign = 'center';
      this.ctx.fillStyle = this.showDpsMeter ? '#f59e0b' : (isDpsHover ? '#ffffff' : '#94a3b8');
      this.ctx.font = this.getFont(8);
      this.ctx.fillText(`DPS METER: ${this.showDpsMeter ? 'ON' : 'OFF'}`, col3X + colW / 2, dpsBtnY + 23);

      // Tool 5: Toggle Skill AoE Overlay Button (Hitbox & Tiles)
      const aoeBtnY = topY + 22 + 8 * (btnH + btnGap);
      const isAoeHover = this.mouseX >= col3X && this.mouseX <= col3X + colW && this.mouseY >= aoeBtnY && this.mouseY <= aoeBtnY + btnH;
      const aoeSlice = this.showSkillAoE ? 'buttonPressed9-Slice' : (isAoeHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice');
      this.draw9Slice(aoeSlice, col3X, aoeBtnY, colW, btnH);
      this.ctx.textAlign = 'center';
      this.ctx.fillStyle = this.showSkillAoE ? '#c084fc' : (isAoeHover ? '#ffffff' : '#94a3b8');
      this.ctx.font = this.getFont(8);
      this.ctx.fillText(`SKILL AOE: ${this.showSkillAoE ? 'ON' : 'OFF'}`, col3X + colW / 2, aoeBtnY + 23);
    }

    // ==========================================
    // 4. GENERAL TAB (IN-GAME ONLY)
    // ==========================================
    if (this.settingsTab === 'general') {
      // Return to Character Selection Button (Centered at bottom)
      const btnW = 380;
      const btnH = 50;
      const btnX = modalX + Math.floor((modalW - btnW) / 2);
      const btnY = startY + modalH - btnH - 24;
      const isHover = this.mouseX >= btnX && this.mouseX <= btnX + btnW && this.mouseY >= btnY && this.mouseY <= btnY + btnH;

      const slice = isHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice';
      this.draw9Slice(slice, btnX, btnY, btnW, btnH);

      this.ctx.textAlign = 'center';
      this.ctx.font = this.getFont(9);
      this.ctx.fillStyle = isHover ? '#fef08a' : '#ffffff';
      this.ctx.fillText('RETURN TO CHARACTER SELECTION', btnX + btnW / 2, btnY + 31);
    }

    this.ctx.textAlign = 'left';
  }

  // -------------------------------------------------------------
  // SPELLBOOK & ACTIVE SKILLS DEDICATED SCREEN (HERO SIEGE VERTICAL TREE)
  // -------------------------------------------------------------
  private static readonly CLASS_SKILL_TIERS: Record<string, { tier: number; levelReq: number; name: string; skills: string[] }[]> = {
    warrior: [
      { tier: 1, levelReq: 1, name: 'TIER 1 • BASIC TECHNIQUES', skills: ['heavy_strike', 'cleave'] },
      { tier: 2, levelReq: 6, name: 'TIER 2 • MOBILITY & IMPACT', skills: ['leap_slam', 'ground_slam'] },
      { tier: 3, levelReq: 12, name: 'TIER 3 • SUSTAINED BATTLECRY', skills: ['war_cry', 'iron_fortress'] },
      { tier: 4, levelReq: 24, name: 'TIER 4 • ULTIMATE DEVASTATION', skills: ['whirlwind', 'earthquake'] }
    ],
    mage: [
      { tier: 1, levelReq: 1, name: 'TIER 1 • ELEMENTAL ESSENCE', skills: ['firebolt', 'frost_nova'] },
      { tier: 2, levelReq: 6, name: 'TIER 2 • ARCANE DISPLACEMENT', skills: ['blink', 'chain_lightning'] },
      { tier: 3, levelReq: 12, name: 'TIER 3 • BARRIER & BLIZZARD', skills: ['arcane_shield', 'blizzard'] },
      { tier: 4, levelReq: 24, name: 'TIER 4 • ULTIMATE CATACLYSM', skills: ['flame_pillar', 'meteor'] }
    ],
    hunter: [
      { tier: 1, levelReq: 1, name: 'TIER 1 • MARKSMANSHIP BASICS', skills: ['quick_shot', 'split_arrow'] },
      { tier: 2, levelReq: 6, name: 'TIER 2 • EVASION & TRAPS', skills: ['tumble', 'explosive_trap'] },
      { tier: 3, levelReq: 12, name: 'TIER 3 • HAIL & EAGLE SIGHT', skills: ['rain_of_arrows', 'eagle_eye'] },
      { tier: 4, levelReq: 24, name: 'TIER 4 • ULTIMATE SIEGE ENGINE', skills: ['snipe', 'ballista'] }
    ],
    rogue: [
      { tier: 1, levelReq: 1, name: 'TIER 1 • TWIN BLADES & COSMOS', skills: ['twin_daggers', 'poison_blade'] },
      { tier: 2, levelReq: 6, name: 'TIER 2 • SHADOW & FAN KNIVES', skills: ['shadow_step', 'fan_of_knives'] },
      { tier: 3, levelReq: 12, name: 'TIER 3 • SMOKE & ADRENALINE', skills: ['smoke_screen', 'adrenaline'] },
      { tier: 4, levelReq: 24, name: 'TIER 4 • ULTIMATE BLADE FLURRY', skills: ['blade_flurry', 'shadow_clone'] }
    ]
  };

  public getActiveCrossClassSkill(): string | null {
    const curHeroClass = (this.characterClasses[this.selectedClassIndex]?.id || 'warrior').toLowerCase();
    for (const [classKey, tiers] of Object.entries(GameEngine.CLASS_SKILL_TIERS)) {
      if (classKey.toLowerCase() === curHeroClass) continue;
      for (const t of tiers) {
        for (const sId of t.skills) {
          if ((this.playerSkillLevels[sId] || 0) > 0) {
            return sId;
          }
        }
      }
    }
    return null;
  }

  private getSkillNodePositions(treePanelX: number, treePanelY: number, treePanelW: number, treePanelH: number, classKey: string) {
    const tierDefs = GameEngine.CLASS_SKILL_TIERS[classKey] || GameEngine.CLASS_SKILL_TIERS['warrior'];
    const nodes: { skillId: string; tier: number; levelReq: number; x: number; y: number; w: number; h: number }[] = [];
    
    // Square skill buttons (80x80) with 2 columns, centered inside the LEFT 1/3 COLUMN (0% to 33.3%)
    const nodeSize = 80;
    const colSpacing = 64;
    const topMargin = 146;
    const bottomMargin = 28;
    const availableH = Math.max(200, treePanelH - topMargin - bottomMargin - nodeSize);
    const tierCount = tierDefs.length; // 4 tiers
    const stepY = tierCount > 1 ? availableH / (tierCount - 1) : 0;

    // Center of Column 1 (Left 1/3 of the panel)
    const col1CenterX = treePanelX + (treePanelW * (1.0 / 6.0)); // 16.67% of panel width

    for (let t = 0; t < tierDefs.length; t++) {
      const def = tierDefs[t];
      const ty = treePanelY + topMargin + Math.round(t * stepY);
      const count = def.skills.length;
      if (count === 2) {
        const leftX = col1CenterX - nodeSize - (colSpacing / 2);
        const rightX = col1CenterX + (colSpacing / 2);
        nodes.push({ skillId: def.skills[0], tier: def.tier, levelReq: def.levelReq, x: Math.round(leftX), y: Math.round(ty), w: nodeSize, h: nodeSize });
        nodes.push({ skillId: def.skills[1], tier: def.tier, levelReq: def.levelReq, x: Math.round(rightX), y: Math.round(ty), w: nodeSize, h: nodeSize });
      } else {
        const centerX = col1CenterX - (nodeSize / 2);
        nodes.push({ skillId: def.skills[0], tier: def.tier, levelReq: def.levelReq, x: Math.round(centerX), y: Math.round(ty), w: nodeSize, h: nodeSize });
      }
    }
    return nodes;
  }

  private drawSpellbookScreen() {
    // 0. Dark void backdrop
    this.ctx.fillStyle = '#07080c';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    const curHeroClass = (this.characterClasses[this.selectedClassIndex]?.id || 'warrior').toLowerCase();
    const activeTab = this.spellbookTab ?? (curHeroClass as 'warrior' | 'mage' | 'hunter' | 'rogue');

    // 1. TOP HEADER BANNER (Full width under top navigation bar)
    const headerX = 20;
    const headerY = 68;
    const headerW = this.canvas.width - 40;
    const headerH = 68;

    this.draw9Slice('mainPanel9-Slice', headerX, headerY, headerW, headerH);

    this.ctx.textAlign = 'center';
    this.ctx.fillStyle = '#f87171';
    this.ctx.font = this.getFont(12.0);
    this.ctx.fillText('SPELLBOOK', headerX + headerW / 2, headerY + 41);
    this.ctx.textAlign = 'left';

    // Class Filter Tabs inside header banner (unlockable cross-class at Fragment 3)
    const curHeroClassTab = curHeroClass as 'warrior' | 'mage' | 'hunter' | 'rogue';
    const allPossibleTabs: ('warrior' | 'mage' | 'hunter' | 'rogue')[] = ['warrior', 'mage', 'hunter', 'rogue'];
    const classTabs = this.fragmentsUnlocked >= 3 ? allPossibleTabs : [curHeroClassTab];

    const tabBtnW = 110;
    const tabBtnH = 36;
    const tabGap = 10;
    const tabsStartX = this.canvas.width - 60 - 40 - (classTabs.length * tabBtnW + (classTabs.length - 1) * tabGap);
    const tabsY = 84;

    for (let c = 0; c < classTabs.length; c++) {
      const tabKey = classTabs[c];
      const tx = tabsStartX + c * (tabBtnW + tabGap);
      const isHover = this.mouseX >= tx && this.mouseX <= tx + tabBtnW && this.mouseY >= tabsY && this.mouseY <= tabsY + tabBtnH;
      const isSelected = activeTab === tabKey;

      const slice = isSelected ? 'buttonPressed9-Slice' : (isHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice');
      this.draw9Slice(slice, tx, tabsY, tabBtnW, tabBtnH);

      this.ctx.fillStyle = isSelected ? '#fef08a' : (isHover ? '#ffffff' : '#cbd5e1');
      this.ctx.font = this.getFont(8);
      this.ctx.textAlign = 'center';
      this.ctx.fillText(tabKey.toUpperCase(), tx + tabBtnW / 2, tabsY + 23);
      this.ctx.textAlign = 'left';
    }

    // Close Button [X] in header
    const closeX = this.canvas.width - 60;
    const closeY = 85;
    const closeW = 34;
    const closeH = 34;
    const isCloseHover = this.mouseX >= closeX && this.mouseX <= closeX + closeW && this.mouseY >= closeY && this.mouseY <= closeY + closeH;
    this.draw9Slice(isCloseHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', closeX, closeY, closeW, closeH);
    this.ctx.fillStyle = isCloseHover ? '#f87171' : '#ffffff';
    this.ctx.font = this.getFont(10);
    this.ctx.textAlign = 'center';
    this.ctx.fillText('X', closeX + closeW / 2, closeY + 23);
    this.ctx.textAlign = 'left';

    // 2. MAIN CENTERED TREE PANEL (Full screen below top header bars)
    const treeX = 20;
    const treeY = 146;
    const treeW = this.canvas.width - 40;
    const treeH = this.canvas.height - treeY - 20;

    // Solid dark backdrop & 9-slice frame
    this.ctx.fillStyle = '#0b0c10';
    this.ctx.fillRect(treeX + 4, treeY + 4, treeW - 8, treeH - 8);
    this.draw9Slice('mainPanel9-Slice', treeX, treeY, treeW, treeH);

    // Reset Skills Button at the far right of this same bar
    const resetBtnW = 140;
    const resetBtnH = 34;
    const resetBtnX = treeX + treeW - resetBtnW - 32;
    const resetBtnY = treeY + 34;
    const isResetHover = !this.resetSkillsModalOpen && this.mouseX >= resetBtnX && this.mouseX <= resetBtnX + resetBtnW && this.mouseY >= resetBtnY && this.mouseY <= resetBtnY + resetBtnH;
    const resetSlice = isResetHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice';
    this.draw9Slice(resetSlice, resetBtnX, resetBtnY, resetBtnW, resetBtnH);

    this.ctx.textAlign = 'center';
    this.ctx.font = this.getFont(8);
    this.ctx.fillStyle = isResetHover ? '#f87171' : '#cbd5e1';
    this.ctx.fillText('RESET SKILLS', resetBtnX + resetBtnW / 2, resetBtnY + 22);
    this.ctx.textAlign = 'left';

    // Skill Points Available Badge Banner (Positioned directly next to RESET SKILLS)
    const ptsBadgeW = 260;
    const ptsBadgeH = 34;
    const ptsGap = 16;
    const ptsBadgeX = resetBtnX - ptsBadgeW - ptsGap;
    const ptsBadgeY = resetBtnY;
    this.draw9Slice('panelFrame9-Slice', ptsBadgeX, ptsBadgeY, ptsBadgeW, ptsBadgeH);

    this.ctx.textAlign = 'center';
    this.ctx.font = this.getFont(8.5);
    this.ctx.fillStyle = this.skillPointsAvailable > 0 ? '#4ade80' : '#94a3b8';
    this.ctx.fillText(`SKILL POINTS: ${this.skillPointsAvailable}`, ptsBadgeX + ptsBadgeW / 2, ptsBadgeY + 22);
    this.ctx.textAlign = 'left';

    // Divider under badge
    this.drawOrnateSprite('dividerMiddle', treeX + 32, treeY + 76, treeW - 64, 8);

    // 2c. THREE-COLUMN HEADERS & VERTICAL DIVIDERS
    const colW = treeW / 3;
    const headerTitleY = treeY + 104;

    // Names for Tree 1 according to current hero class
    const classTreeNames: Record<string, string> = {
      warrior: 'WARFARE',
      mage: 'ELEMENTAL',
      hunter: 'MARKSMANSHIP',
      rogue: 'ASSASSINATION'
    };
    const tree1Title = classTreeNames[activeTab] || 'WARFARE';

    // Vertical column separator line helper (soft dark red/slate line)
    this.ctx.strokeStyle = '#2d1b24';
    this.ctx.lineWidth = 1.5;

    // Divider between Col 1 and Col 2
    this.ctx.beginPath();
    this.ctx.moveTo(treeX + colW, treeY + 86);
    this.ctx.lineTo(treeX + colW, treeY + treeH - 24);
    this.ctx.stroke();

    // Divider between Col 2 and Col 3
    this.ctx.beginPath();
    this.ctx.moveTo(treeX + colW * 2, treeY + 86);
    this.ctx.lineTo(treeX + colW * 2, treeY + treeH - 24);
    this.ctx.stroke();

    // Column 1 Header: Active Tree
    this.ctx.textAlign = 'center';
    this.ctx.font = this.getFont(9.0);
    this.ctx.fillStyle = '#ffd60a';
    this.ctx.fillText(tree1Title, treeX + colW * 0.5, headerTitleY);

    // Column 2 Header: Future Tree 2 (Locked / Coming Soon)
    this.ctx.font = this.getFont(8.0);
    this.ctx.fillStyle = '#64748b';
    this.ctx.fillText('SPECIALIZATION II', treeX + colW * 1.5, headerTitleY);
    this.ctx.font = this.getFont(6.5);
    this.ctx.fillStyle = '#475569';
    this.ctx.fillText('[COMING SOON]', treeX + colW * 1.5, headerTitleY + 20);

    // Column 3 Header: Future Tree 3 (Locked / Coming Soon)
    this.ctx.font = this.getFont(8.0);
    this.ctx.fillStyle = '#64748b';
    this.ctx.fillText('SPECIALIZATION III', treeX + colW * 2.5, headerTitleY);
    this.ctx.font = this.getFont(6.5);
    this.ctx.fillStyle = '#475569';
    this.ctx.fillText('[COMING SOON]', treeX + colW * 2.5, headerTitleY + 20);
    this.ctx.textAlign = 'left';

    // 3. TREE CONNECTORS & NODES
    const skillNodes = this.getSkillNodePositions(treeX, treeY, treeW, treeH, activeTab);

    // Draw solid connecting lines and arrows (Diablo 2 style) between skill tiers
    // Using gold #BA8E23 for active/unlocked connections and dark #2b2c33 for locked/pending
    this.ctx.save();

    // 3a. Vertical lines with directional arrow (North-South): connect same-column nodes from tier t to tier t+1
    for (let t = 1; t <= 3; t++) {
      const tierNodes = skillNodes.filter(n => n.tier === t);
      const nextTierNodes = skillNodes.filter(n => n.tier === t + 1);

      for (let c = 0; c < tierNodes.length && c < nextTierNodes.length; c++) {
        const topNode = tierNodes[c];
        const bottomNode = nextTierNodes[c];

        const topRank = this.playerSkillLevels[topNode.skillId] || 0;
        const bottomRank = this.playerSkillLevels[bottomNode.skillId] || 0;

        const isConnectionActive = topRank > 0;
        const strokeCol = isConnectionActive
          ? (bottomRank > 0 ? '#BA8E23' : '#856417')
          : '#2b2c33';

        const startX = Math.round(topNode.x + topNode.w / 2);
        const startY = topNode.y + topNode.h;
        const endX = Math.round(bottomNode.x + bottomNode.w / 2);
        const endY = bottomNode.y;

        this.ctx.lineWidth = 3.0;
        this.ctx.strokeStyle = strokeCol;
        this.ctx.fillStyle = strokeCol;

        // Vertical line
        this.ctx.beginPath();
        this.ctx.moveTo(startX, startY);
        this.ctx.lineTo(endX, endY);
        this.ctx.stroke();

        // Arrow head pointing down into target skill node
        this.ctx.beginPath();
        this.ctx.moveTo(endX, endY);
        this.ctx.lineTo(endX - 5, endY - 8);
        this.ctx.lineTo(endX + 5, endY - 8);
        this.ctx.closePath();
        this.ctx.fill();
      }
    }

    // 3b. Horizontal lines (East-West): connect left node and right node within the same tier (Tiers 1 to 3 only, NOT between Ultimates)
    for (let t = 1; t <= 3; t++) {
      const tierNodes = skillNodes.filter(n => n.tier === t);
      if (tierNodes.length >= 2) {
        const leftNode = tierNodes[0].x <= tierNodes[1].x ? tierNodes[0] : tierNodes[1];
        const rightNode = tierNodes[0].x <= tierNodes[1].x ? tierNodes[1] : tierNodes[0];

        const leftRank = this.playerSkillLevels[leftNode.skillId] || 0;
        const rightRank = this.playerSkillLevels[rightNode.skillId] || 0;

        const isHorizontalActive = leftRank > 0 || rightRank > 0;
        const strokeCol = isHorizontalActive ? '#BA8E23' : '#2b2c33';

        const startX = leftNode.x + leftNode.w;
        const startY = Math.round(leftNode.y + leftNode.h / 2);
        const endX = rightNode.x;
        const endY = Math.round(rightNode.y + rightNode.h / 2);

        this.ctx.lineWidth = 2.5;
        this.ctx.strokeStyle = strokeCol;

        this.ctx.beginPath();
        this.ctx.moveTo(startX, startY);
        this.ctx.lineTo(endX, endY);
        this.ctx.stroke();
      }
    }
    this.ctx.restore();

    // Cross-Class exclusivity check
    const activeCrossClassSkill = this.getActiveCrossClassSkill();
    const isOtherClassTab = activeTab !== curHeroClass;

    // 4. DRAW NODES
    for (let i = 0; i < skillNodes.length; i++) {
      const n = skillNodes[i];
      const skill = ALL_SKILLS_MAP[n.skillId];
      if (!skill) continue;

      const currentRank = this.playerSkillLevels[skill.id] || 0;
      const isLevelMet = this.player.level >= n.levelReq;
      const isHover = this.mouseX >= n.x && this.mouseX <= n.x + n.w && this.mouseY >= n.y && this.mouseY <= n.y + n.h;

      // Tier 4 Mutual Exclusivity: Check if the OTHER ultimate skill in Tier 4 has ranks
      let isMutuallyLocked = false;
      if (n.tier === 4 && currentRank === 0) {
        const otherT4Node = skillNodes.find(other => other.tier === 4 && other.skillId !== n.skillId);
        if (otherT4Node && (this.playerSkillLevels[otherT4Node.skillId] || 0) > 0) {
          isMutuallyLocked = true;
        }
      }

      // Ultimates (Tier 4) are exclusive to the hero's primary class (no cross-class ultimates allowed)
      if (isOtherClassTab && n.tier === 4) {
        isMutuallyLocked = true;
      }

      // Cross-Class Mutual Exclusivity: If player has invested in a cross-class skill, ALL other cross-class skills are locked
      if (isOtherClassTab && activeCrossClassSkill && activeCrossClassSkill !== skill.id) {
        isMutuallyLocked = true;
      }

      // Check if equipped in any hotbar slot 1..4
      const equippedSlot = this.playerEquippedSkills.findIndex(s => s === skill.id); // 0..3 or -1

      // Clean solid dark background fill
      this.ctx.fillStyle = isMutuallyLocked ? '#050608' : '#0b0c10';
      this.ctx.fillRect(n.x + 4, n.y + 4, n.w - 8, n.h - 8);

      // Button Frame: Use ornate lace frame (mainPanel9-Slice) like the tooltip
      this.draw9Slice('mainPanel9-Slice', n.x, n.y, n.w, n.h);

      // If this is the placeholder/empty shadow_clone slot, render empty ornate frame without text or badges
      if (skill.id === 'shadow_clone') {
        this.ctx.textAlign = 'left';
        continue;
      }

      // Hotbar Gold Badge (if equipped) in top-right corner
      if (equippedSlot !== -1) {
        const badgeW = 20;
        const badgeH = 14;
        const bx = n.x + n.w - badgeW - 6;
        const by = n.y + 6;
        this.ctx.fillStyle = '#f59e0b';
        this.ctx.fillRect(bx, by, badgeW, badgeH);
        this.ctx.strokeStyle = '#fef08a';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(bx, by, badgeW, badgeH);

        this.ctx.fillStyle = '#0f172a';
        this.ctx.font = this.getFont(6);
        this.ctx.textAlign = 'center';
        this.ctx.fillText(`${equippedSlot + 1}`, bx + badgeW / 2, by + 10);
        this.ctx.textAlign = 'left';
      }

      // Can level up badge check: has skill points, meets level req, not locked, rank < 20
      const canLevelUp = this.skillPointsAvailable > 0 && isLevelMet && !isMutuallyLocked && currentRank < 20;

      // Bottom-Right Corner Badge:
      // If currentRank == 0 and can level up -> show [+] in green
      // If currentRank > 0 and currentRank < 20 -> show [n] in green
      // If currentRank >= 20 -> show [20] in yellow
      if (canLevelUp && currentRank === 0) {
        this.ctx.textAlign = 'right';
        this.ctx.font = this.getFont(8.0);
        this.ctx.fillStyle = '#4ade80';
        this.ctx.fillText('+', n.x + n.w - 8, n.y + n.h - 8);
        this.ctx.textAlign = 'left';
      } else if (currentRank > 0) {
        this.ctx.textAlign = 'right';
        this.ctx.font = this.getFont(6.5);
        this.ctx.fillStyle = currentRank >= 20 ? '#ffd60a' : '#4ade80';
        this.ctx.fillText(`[${currentRank}]`, n.x + n.w - 6, n.y + n.h - 7);
        this.ctx.textAlign = 'left';
      }

      // Skill Name inside the square button (wrapped or split for square layout)
      this.ctx.textAlign = 'center';
      this.ctx.font = this.getFont(7.5);
      if (isMutuallyLocked) {
        this.ctx.fillStyle = '#475569';
      } else if (isHover) {
        this.ctx.fillStyle = '#fef08a';
      } else if (currentRank > 0) {
        this.ctx.fillStyle = '#ffffff';
      } else if (isLevelMet) {
        this.ctx.fillStyle = '#cbd5e1';
      } else {
        this.ctx.fillStyle = '#64748b';
      }

      // If skill name has multiple words, split over 2 lines to fit square
      const words = skill.name.toUpperCase().split(' ');
      if (words.length > 1) {
        this.ctx.fillText(words.slice(0, Math.ceil(words.length / 2)).join(' '), n.x + n.w / 2, n.y + Math.round(n.h / 2) - 2);
        this.ctx.fillText(words.slice(Math.ceil(words.length / 2)).join(' '), n.x + n.w / 2, n.y + Math.round(n.h / 2) + 12);
      } else {
        this.ctx.fillText(skill.name.toUpperCase(), n.x + n.w / 2, n.y + Math.round(n.h / 2) + 5);
      }

      if (isMutuallyLocked) {
        this.ctx.fillStyle = '#ef4444';
        this.ctx.font = this.getFont(6);
        this.ctx.fillText('[LOCKED]', n.x + n.w / 2, n.y + n.h - 10);
      }

      this.ctx.textAlign = 'left';
    }
  }

  public drawSpellbookOverlay() {
    if (this.activeView !== 'spellbook') return;

    // 1. Tooltip for hovered skill
    const curHeroClass = (this.characterClasses[this.selectedClassIndex]?.id || 'warrior').toLowerCase();
    const activeTab = this.spellbookTab ?? (curHeroClass as 'warrior' | 'mage' | 'hunter' | 'rogue');
    const treeX = 20;
    const treeY = 146;
    const treeW = this.canvas.width - 40;
    const treeH = this.canvas.height - treeY - 20;
    const skillNodes = this.getSkillNodePositions(treeX, treeY, treeW, treeH, activeTab);

    let hoveredSkill: ActiveSkillDefinition | null = null;
    let hoveredSkillRank: number = 0;
    let hoveredNodeReq: number = 1;
    let hoveredNodeMutuallyLocked: boolean = false;
    let hoveredLockReason: string = '';

    const activeCrossClassSkill = this.getActiveCrossClassSkill();
    const isOtherClassTab = activeTab !== curHeroClass;

    for (let i = 0; i < skillNodes.length; i++) {
      const n = skillNodes[i];
      if (this.mouseX >= n.x && this.mouseX <= n.x + n.w && this.mouseY >= n.y && this.mouseY <= n.y + n.h) {
        if (n.skillId === 'shadow_clone') break;
        const skill = ALL_SKILLS_MAP[n.skillId];
        if (skill) {
          hoveredSkill = skill;
          hoveredSkillRank = this.playerSkillLevels[skill.id] || 0;
          hoveredNodeReq = n.levelReq;
          if (n.tier === 4 && hoveredSkillRank === 0) {
            const otherT4Node = skillNodes.find(other => other.tier === 4 && other.skillId !== n.skillId);
            if (otherT4Node && (this.playerSkillLevels[otherT4Node.skillId] || 0) > 0) {
              hoveredNodeMutuallyLocked = true;
            }
          }
          if (isOtherClassTab && n.tier === 4) {
            hoveredNodeMutuallyLocked = true;
            hoveredLockReason = 'LOCKED: CROSS-CLASS ULTIMATES NOT PERMITTED';
          } else if (isOtherClassTab && activeCrossClassSkill && activeCrossClassSkill !== skill.id) {
            hoveredNodeMutuallyLocked = true;
            hoveredLockReason = 'LOCKED: CROSS-CLASS SKILL ALREADY CHOSEN';
          } else if (hoveredNodeMutuallyLocked) {
            hoveredLockReason = 'LOCKED: SPECIALIZATION CHOSEN (RESET TO CHANGE)';
          }
          break;
        }
      }
    }

    if (hoveredSkill && !this.resetSkillsModalOpen && (!this.contextMenu || !this.contextMenu.visible)) {
      this.drawSkillTooltip(hoveredSkill, hoveredSkillRank, hoveredNodeReq, this.mouseX + 18, this.mouseY + 18, hoveredNodeMutuallyLocked, hoveredLockReason);
    }

    // 2. Context Menu (for hotbar assignment)
    if (!this.resetSkillsModalOpen) {
      this.drawContextMenu();
    }

    // 3. Reset Skills Confirmation Modal
    if (this.resetSkillsModalOpen) {
      this.drawResetSkillsConfirmationModal();
    }
  }

  private drawResetSkillsConfirmationModal() {
    // Dim background overlay
    this.ctx.fillStyle = 'rgba(5, 6, 8, 0.75)';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    const modalW = 420;
    const modalH = 260;
    const modalX = Math.round((this.canvas.width - modalW) / 2);
    const modalY = Math.round((this.canvas.height - modalH) / 2);

    // Dark solid backdrop & ornate frame
    this.ctx.fillStyle = '#0b0c10';
    this.ctx.fillRect(modalX + 4, modalY + 4, modalW - 8, modalH - 8);
    this.draw9Slice('mainPanel9-Slice', modalX, modalY, modalW, modalH);

    // Header Title
    this.ctx.textAlign = 'center';
    this.ctx.font = this.getFont(10.0);
    this.ctx.fillStyle = '#f87171';
    this.ctx.fillText('RESET ACTIVE SKILLS', modalX + modalW / 2, modalY + 36);

    this.drawOrnateSprite('dividerMiddle', modalX + 24, modalY + 48, modalW - 48, 8);

    // Calculation details
    const resetCost = this.player.level * 1000;
    const canAfford = this.player.gold >= resetCost;

    this.ctx.font = this.getFont(8.0);
    this.ctx.fillStyle = '#cbd5e1';
    this.ctx.fillText(`LEVEL: ${this.player.level}`, modalX + modalW / 2, modalY + 84);

    this.ctx.font = this.getFont(7.5);
    this.ctx.fillStyle = '#94a3b8';
    this.ctx.fillText('FEE: 1,000 GOLD', modalX + modalW / 2, modalY + 110);

    // Cost
    this.ctx.font = this.getFont(8.5);
    this.ctx.fillStyle = canAfford ? '#ffd60a' : '#ef4444';
    this.ctx.fillText(`COST: ${resetCost.toLocaleString()} GOLD`, modalX + modalW / 2, modalY + 142);

    // Buttons: [CONFIRM] and [CANCEL]
    const btnW = 140;
    const btnH = 36;
    const btnGap = 24;
    const btnY = modalY + modalH - btnH - 24;
    const confirmBtnX = modalX + Math.floor((modalW - (btnW * 2 + btnGap)) / 2);
    const cancelBtnX = confirmBtnX + btnW + btnGap;

    const isConfirmHover = this.mouseX >= confirmBtnX && this.mouseX <= confirmBtnX + btnW && this.mouseY >= btnY && this.mouseY <= btnY + btnH;
    const isCancelHover = this.mouseX >= cancelBtnX && this.mouseX <= cancelBtnX + btnW && this.mouseY >= btnY && this.mouseY <= btnY + btnH;

    // Confirm Button
    const confirmSlice = canAfford
      ? (isConfirmHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice')
      : 'buttonNormal9-Slice';
    this.draw9Slice(confirmSlice, confirmBtnX, btnY, btnW, btnH);
    this.ctx.font = this.getFont(8.0);
    this.ctx.fillStyle = canAfford ? (isConfirmHover ? '#4ade80' : '#ffffff') : '#64748b';
    this.ctx.fillText('CONFIRM', confirmBtnX + btnW / 2, btnY + 23);

    // Cancel Button
    const cancelSlice = isCancelHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice';
    this.draw9Slice(cancelSlice, cancelBtnX, btnY, btnW, btnH);
    this.ctx.fillStyle = isCancelHover ? '#f87171' : '#cbd5e1';
    this.ctx.fillText('CANCEL', cancelBtnX + btnW / 2, btnY + 23);

    this.ctx.textAlign = 'left';
  }

  private drawSkillTooltip(skill: ActiveSkillDefinition, rank: number, levelReq: number, rawX: number, rawY: number, isMutuallyLocked: boolean = false, lockReason: string = '') {
    const scaleFactor = Math.max(1.0, this.fontScale / 1.3);
    const titleSize = Math.max(9, Math.round(11 * scaleFactor));
    const subSize = Math.max(7, Math.round(8.5 * scaleFactor));
    const statSize = Math.max(7, Math.round(9 * scaleFactor));
    const lineH = Math.round(statSize * 1.8);

    const tooltipW = Math.max(340, Math.round(340 * Math.min(1.3, scaleFactor)));
    const hasAoELine = skill.radius > 0 ? 1 : 0;
    const descLineCount = skill.descLines.length + 3 + (isMutuallyLocked ? 1 : 0) + hasAoELine; // base stats + status + next rank + lock + aoe
    const headerH = Math.round(58 * scaleFactor);
    const tooltipH = Math.max(120, headerH + descLineCount * lineH + 34);

    let x = rawX;
    let y = rawY;
    if (x + tooltipW > this.canvas.width - 16) {
      x = Math.max(16, this.canvas.width - tooltipW - 16);
    }
    if (y + tooltipH > this.canvas.height - 16) {
      y = Math.max(16, this.canvas.height - tooltipH - 16);
    }
    x = Math.max(16, x);
    y = Math.max(16, y);

    // Dark solid backdrop & frame
    this.ctx.fillStyle = '#0b0c10';
    this.ctx.fillRect(x + 4, y + 4, tooltipW - 8, tooltipH - 8);
    this.draw9Slice('mainPanel9-Slice', x, y, tooltipW, tooltipH);

    let curY = y + Math.round(24 * scaleFactor);

    // Header: Skill Name
    this.ctx.fillStyle = isMutuallyLocked ? '#94a3b8' : skill.typeColor;
    this.ctx.font = `${titleSize}px PressStart2P, monospace`;
    this.ctx.fillText(skill.name, x + 16, curY);

    curY += Math.round(18 * scaleFactor);

    // Subtitle: Damage Type & Target Shape
    this.ctx.fillStyle = '#94a3b8';
    this.ctx.font = `${subSize}px PressStart2P, monospace`;
    this.ctx.fillText(`${skill.damageType} • ${skill.targetShape.toUpperCase()}`, x + 16, curY);

    curY += Math.round(14 * scaleFactor);
    this.drawOrnateSprite('dividerMiddle', x + 16, curY - 6, tooltipW - 32, 6);

    // Level requirement & Rank status
    const isLevelMet = this.player.level >= levelReq;
    this.ctx.font = `${statSize}px PressStart2P, monospace`;
    if (isMutuallyLocked) {
      this.ctx.fillStyle = '#f87171';
      this.ctx.fillText(lockReason || 'LOCKED: SPECIALIZATION CHOSEN (RESET TO CHANGE)', x + 16, curY + 12);
    } else if (!isLevelMet) {
      this.ctx.fillStyle = '#f87171';
      this.ctx.fillText(`LOCKED (REQUIRES LEVEL ${levelReq})`, x + 16, curY + 12);
    } else {
      this.ctx.fillStyle = rank > 0 ? '#4ade80' : '#cbd5e1';
      this.ctx.fillText(`CURRENT RANK: ${rank}/20`, x + 16, curY + 12);
    }
    curY += lineH;

    // Cost & Cooldown
    this.ctx.fillStyle = '#38bdf8';
    this.ctx.fillText(`COST: ${skill.manaCost} MP   COOLDOWN: ${skill.cooldown.toFixed(1)}s`, x + 16, curY + 8);
    curY += lineH;

    // Status effect
    this.ctx.fillStyle = '#f472b6';
    this.ctx.fillText(`STATUS: ${skill.statusEffect}`, x + 16, curY + 6);
    curY += lineH;

    // Area Radius & Coverage (if skill has an area of effect)
    if (skill.radius > 0) {
      const radiusTiles = (skill.radius / 16).toFixed(1);
      this.ctx.fillStyle = '#c084fc';
      this.ctx.fillText(`AREA RADIUS: ${Math.round(skill.radius)}px (${radiusTiles} TILES)`, x + 16, curY + 6);
      curY += lineH;
    }

    // Current damage multiplier with rank scaling
    const rankBonusPct = rank > 0 ? (rank - 1) * 5.0 : 0.0;
    const currentMultiplier = (skill.multiplier * (1.0 + rankBonusPct / 100.0)).toFixed(1);
    this.ctx.fillStyle = '#fef08a';
    this.ctx.fillText(`DAMAGE: ${currentMultiplier}% (+${rankBonusPct.toFixed(0)}% RANK BONUS)`, x + 16, curY + 6);
    curY += lineH;

    // Next Rank Preview
    if (rank < 20) {
      const nextRankBonus = rank * 5.0;
      const nextMultiplier = (skill.multiplier * (1.0 + nextRankBonus / 100.0)).toFixed(1);
      this.ctx.fillStyle = '#a7f3d0';
      this.ctx.fillText(`NEXT RANK (${rank + 1}/20): ${nextMultiplier}% DAMAGE`, x + 16, curY + 6);
      curY += lineH;
    }

    // Skill Description Lines
    this.ctx.fillStyle = '#94a3b8';
    for (let l = 0; l < skill.descLines.length; l++) {
      this.ctx.fillText(skill.descLines[l], x + 16, curY + 6 + l * Math.round(statSize * 1.6));
    }
  }

  private handleSpellbookMouseDown() {
    // 1. Close Button [X]
    // 0. If Reset Skills Modal is open, handle modal actions exclusively
    if (this.resetSkillsModalOpen) {
      const modalW = 420;
      const modalH = 260;
      const modalX = Math.round((this.canvas.width - modalW) / 2);
      const modalY = Math.round((this.canvas.height - modalH) / 2);

      const btnW = 140;
      const btnH = 36;
      const btnGap = 24;
      const btnY = modalY + modalH - btnH - 24;
      const confirmBtnX = modalX + Math.floor((modalW - (btnW * 2 + btnGap)) / 2);
      const cancelBtnX = confirmBtnX + btnW + btnGap;

      // Click Confirm
      if (this.mouseX >= confirmBtnX && this.mouseX <= confirmBtnX + btnW && this.mouseY >= btnY && this.mouseY <= btnY + btnH) {
        const resetCost = this.player.level * 1000;
        if (this.player.gold < resetCost) {
          audio.play('ui_reject', 0.8);
          return;
        }

        let refundedPoints = 0;
        const skillKeys = Object.keys(this.playerSkillLevels);
        for (let k = 0; k < skillKeys.length; k++) {
          const key = skillKeys[k];
          const lvl = this.playerSkillLevels[key] || 0;
          if (lvl > 0) {
            refundedPoints += lvl;
            this.playerSkillLevels[key] = 0;
          }
        }

        if (refundedPoints > 0) {
          this.player.gold -= resetCost;
          this.skillPointsAvailable += refundedPoints;
          // Unequip all skills from hotbar on reset
          for (let s = 0; s < 4; s++) {
            this.playerEquippedSkills[s] = '';
            this.skillCooldowns[s] = 0.0;
          }
          audio.play('stat_point', 0.9);
          audio.play('coin', 0.8);
          this.resetSkillsModalOpen = false;
          this.saveGame();
        } else {
          // No points to refund
          audio.play('ui_reject', 0.6);
          this.resetSkillsModalOpen = false;
        }
        return;
      }

      // Click Cancel (or outside modal)
      if (this.mouseX >= cancelBtnX && this.mouseX <= cancelBtnX + btnW && this.mouseY >= btnY && this.mouseY <= btnY + btnH) {
        audio.play('ui_click', 0.6);
        this.resetSkillsModalOpen = false;
        return;
      }

      const isInsideModal = this.mouseX >= modalX && this.mouseX <= modalX + modalW && this.mouseY >= modalY && this.mouseY <= modalY + modalH;
      if (!isInsideModal) {
        this.resetSkillsModalOpen = false;
        audio.play('ui_click', 0.6);
        return;
      }

      return;
    }

    // 1. Close Button [X]
    const closeX = this.canvas.width - 60;
    const closeY = 85;
    const closeW = 34;
    const closeH = 34;
    if (this.mouseX >= closeX && this.mouseX <= closeX + closeW && this.mouseY >= closeY && this.mouseY <= closeY + closeH) {
      audio.play('ui_click', 0.6);
      this.activeView = 'game';
      return;
    }

    // 2. Class Filter Tabs (Cross-class tabs unlocked via Fragment 3)
    const curHeroClass = (this.characterClasses[this.selectedClassIndex]?.id || 'warrior').toLowerCase();
    const curHeroClassTab = curHeroClass as 'warrior' | 'mage' | 'hunter' | 'rogue';
    const allPossibleTabs: ('warrior' | 'mage' | 'hunter' | 'rogue')[] = ['warrior', 'mage', 'hunter', 'rogue'];
    const classTabs = this.fragmentsUnlocked >= 3 ? allPossibleTabs : [curHeroClassTab];

    const tabBtnW = 110;
    const tabBtnH = 36;
    const tabGap = 10;
    const tabsStartX = this.canvas.width - 60 - 40 - (classTabs.length * tabBtnW + (classTabs.length - 1) * tabGap);
    const tabsY = 84;

    for (let c = 0; c < classTabs.length; c++) {
      const tx = tabsStartX + c * (tabBtnW + tabGap);
      if (this.mouseX >= tx && this.mouseX <= tx + tabBtnW && this.mouseY >= tabsY && this.mouseY <= tabsY + tabBtnH) {
        audio.play('ui_click', 0.6);
        this.spellbookTab = classTabs[c];
        return;
      }
    }

    // 2b. Reset Skills Button (Opens confirmation modal)
    const treeX = 20;
    const treeY = 146;
    const treeW = this.canvas.width - 40;
    const ptsBadgeY = treeY + 34;
    const resetBtnW = 140;
    const resetBtnH = 34;
    const resetBtnX = treeX + treeW - resetBtnW - 32;
    const resetBtnY = ptsBadgeY;

    if (this.mouseX >= resetBtnX && this.mouseX <= resetBtnX + resetBtnW && this.mouseY >= resetBtnY && this.mouseY <= resetBtnY + resetBtnH) {
      audio.play('ui_click', 0.6);
      this.resetSkillsModalOpen = true;
      return;
    }

    // 3. Left-Click on Skill Node (+1 Point Allocation)
    const activeTab = this.spellbookTab ?? (curHeroClass as 'warrior' | 'mage' | 'hunter' | 'rogue');
    const treeH = this.canvas.height - treeY - 20;
    const skillNodes = this.getSkillNodePositions(treeX, treeY, treeW, treeH, activeTab);

    for (let i = 0; i < skillNodes.length; i++) {
      const n = skillNodes[i];
      if (this.mouseX >= n.x && this.mouseX <= n.x + n.w && this.mouseY >= n.y && this.mouseY <= n.y + n.h) {
        // Empty slot placeholder
        if (n.skillId === 'shadow_clone') return;

        // Check level requirement
        if (this.player.level < n.levelReq) {
          audio.play('ui_reject', 0.8);
          return;
        }

        // Check if points available
        if (this.skillPointsAvailable <= 0) {
          audio.play('ui_reject', 0.8);
          return;
        }

        // Check Tier 4 Ultimate Mutual Exclusivity
        if (n.tier === 4) {
          const otherT4Node = skillNodes.find(other => other.tier === 4 && other.skillId !== n.skillId);
          if (otherT4Node && (this.playerSkillLevels[otherT4Node.skillId] || 0) > 0) {
            audio.play('ui_reject', 0.8);
            return;
          }
        }

        // Cross-Class Rules:
        const isOtherClassTab = activeTab !== curHeroClass;

        // Rule 1: Ultimates (Tier 4) are strictly exclusive to the hero's primary class
        if (isOtherClassTab && n.tier === 4) {
          audio.play('ui_reject', 0.8);
          return;
        }

        // Rule 2: Only 1 skill from other classes can be unlocked
        const activeCrossClassSkill = this.getActiveCrossClassSkill();
        if (isOtherClassTab && activeCrossClassSkill && activeCrossClassSkill !== n.skillId) {
          audio.play('ui_reject', 0.8);
          return;
        }

        const currentRank = this.playerSkillLevels[n.skillId] || 0;
        if (currentRank >= 20) {
          audio.play('ui_reject', 0.8);
          return;
        }

        // Allocate point
        this.playerSkillLevels[n.skillId] = currentRank + 1;
        this.skillPointsAvailable--;
        audio.play('tree_node', 0.9);
        this.saveGame();
        return;
      }
    }
  }

  public openSkillContextMenuAt(clickX: number, clickY: number) {
    if (this.resetSkillsModalOpen) return;
    const curHeroClass = (this.characterClasses[this.selectedClassIndex]?.id || 'warrior').toLowerCase();
    const activeTab = this.spellbookTab ?? (curHeroClass as 'warrior' | 'mage' | 'hunter' | 'rogue');
    const treeX = 20;
    const treeY = 146;
    const treeW = this.canvas.width - 40;
    const treeH = this.canvas.height - treeY - 20;
    const skillNodes = this.getSkillNodePositions(treeX, treeY, treeW, treeH, activeTab);

    for (let i = 0; i < skillNodes.length; i++) {
      const n = skillNodes[i];
      if (clickX >= n.x && clickX <= n.x + n.w && clickY >= n.y && clickY <= n.y + n.h) {
        if (n.skillId === 'shadow_clone') return;
        const skill = ALL_SKILLS_MAP[n.skillId];
        if (!skill) return;

        // Check level requirement
        if (this.player.level < n.levelReq) {
          audio.play('ui_reject', 0.8);
          return;
        }

        // Only allow assigning to hotbar if skill has been unlocked/learned (rank > 0)
        const currentRank = this.playerSkillLevels[skill.id] || 0;
        if (currentRank <= 0) {
          audio.play('ui_reject', 0.8);
          return;
        }

        const isEquippedInSlot = this.playerEquippedSkills.findIndex(s => s === skill.id);

        const options: { label: string; action: () => void }[] = [];
        for (let slot = 0; slot < 4; slot++) {
          const slotNum = slot + 1;
          const isSlotActive = isEquippedInSlot === slot;
          options.push({
            label: isSlotActive ? `Slot ${slotNum} [Active]` : `Assign Slot ${slotNum}`,
            action: () => {
              this.playerEquippedSkills[slot] = skill.id;
              this.skillCooldowns[slot] = 0.0;
              audio.play('ui_click', 0.7);
              this.saveGame();
            }
          });
        }

        if (isEquippedInSlot !== -1) {
          options.push({
            label: 'Unequip Skill',
            action: () => {
              this.playerEquippedSkills[isEquippedInSlot] = '';
              this.skillCooldowns[isEquippedInSlot] = 0.0;
              audio.play('ui_click', 0.7);
              this.saveGame();
            }
          });
        }

        this.contextMenu = {
          visible: true,
          x: Math.min(clickX + 10, this.canvas.width - 200),
          y: Math.min(clickY, this.canvas.height - (46 + options.length * 28)),
          title: skill.name.toUpperCase(),
          source: 'spellbook',
          options
        };
        audio.play('ui_click', 0.6);
        return;
      }
    }
  }

  // -------------------------------------------------------------
  // TITLE SCREEN & AUTHENTICATION (Supabase Auth Modal)
  // -------------------------------------------------------------
  public drawTitleScreen() {
    // 1. Deep Atmospheric Dark Background with Subtle Grid & Stars
    this.ctx.fillStyle = '#050305';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Subtle runic parchment / background texture if available
    const bgTex = this.textures.get('loading_bg_act1');
    if (bgTex) {
      this.ctx.save();
      this.ctx.globalAlpha = 0.22;
      this.ctx.drawImage(bgTex, 0, 0, this.canvas.width, this.canvas.height);
      this.ctx.restore();
    }

    // 2. Main Game Title Banner (Top Center)
    const midX = Math.floor(this.canvas.width / 2);
    this.ctx.textAlign = 'center';

    this.ctx.font = this.getFont(24);
    this.ctx.fillStyle = '#1c0404';
    this.ctx.fillText('MYRIAD TALES', midX + 3, 192);
    this.ctx.fillStyle = '#fef08a';
    this.ctx.fillText('MYRIAD TALES', midX, 190);

    this.ctx.font = this.getFont(9);
    this.ctx.fillStyle = '#94a3b8';
    this.ctx.fillText('~ ECHOES OF THE SHATTERED REALMS ~', midX, 225);

    // 3. Central Authentication Modal Frame (600px wide, 500px high - Centered vertically)
    const modalW = 600;
    const modalH = 500;
    const modalX = midX - Math.floor(modalW / 2);
    const modalY = 270;

    // Dark backdrop fill with rounded border
    this.ctx.fillStyle = '#0c0a09';
    this.ctx.fillRect(modalX + 6, modalY + 6, modalW - 12, modalH - 12);
    this.draw9Slice('mainPanel9-Slice', modalX, modalY, modalW, modalH);

    // Corner Ornaments (Both corners using the elegant ornateDesign4, with left corner flipped horizontally)
    this.ctx.save();
    this.ctx.translate(modalX + 16 + 40, modalY + 16);
    this.ctx.scale(-1, 1);
    this.drawOrnateSprite('ornateDesign4', 0, 0, 40, 20);
    this.ctx.restore();

    this.drawOrnateSprite('ornateDesign4', modalX + modalW - 56, modalY + 16, 40, 20);

    // 4. Mode Switch Tabs (SIGN IN / CREATE ACCOUNT)
    const tabW = Math.floor((modalW - 64) / 2);
    const tabH = 38;
    const tabY = modalY + 48;
    const tab1X = modalX + 28;
    const tab2X = tab1X + tabW + 8;

    const isHoverTab1 = this.mouseX >= tab1X && this.mouseX <= tab1X + tabW && this.mouseY >= tabY && this.mouseY <= tabY + tabH;
    const isHoverTab2 = this.mouseX >= tab2X && this.mouseX <= tab2X + tabW && this.mouseY >= tabY && this.mouseY <= tabY + tabH;

    // Sign In Tab
    const tab1Active = this.authMode === 'signin';
    this.draw9Slice(tab1Active ? 'buttonPressed9-Slice' : (isHoverTab1 ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice'), tab1X, tabY, tabW, tabH);
    this.ctx.font = this.getFont(8);
    this.ctx.fillStyle = tab1Active ? '#fef08a' : (isHoverTab1 ? '#ffffff' : '#94a3b8');
    this.ctx.fillText('SIGN IN', tab1X + tabW / 2, tabY + 24);

    // Create Account Tab
    const tab2Active = this.authMode === 'signup';
    this.draw9Slice(tab2Active ? 'buttonPressed9-Slice' : (isHoverTab2 ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice'), tab2X, tabY, tabW, tabH);
    this.ctx.fillStyle = tab2Active ? '#fef08a' : (isHoverTab2 ? '#ffffff' : '#94a3b8');
    this.ctx.fillText('CREATE ACCOUNT', tab2X + tabW / 2, tabY + 24);

    // 5. Input Fields
    const fieldW = modalW - 56;
    const fieldH = 42;
    const inputX = modalX + 28;

    // Email Label & Input Box
    const emailLabelY = tabY + 62;
    this.ctx.textAlign = 'left';
    this.ctx.font = this.getFont(7);
    this.ctx.fillStyle = '#cbd5e1';
    this.ctx.fillText('EMAIL ADDRESS:', inputX, emailLabelY);

    const emailBoxY = emailLabelY + 12;
    const isEmailActive = this.authActiveField === 'email';
    this.draw9Slice(isEmailActive ? 'buttonPressed9-Slice' : 'panelFrame9-Slice', inputX, emailBoxY, fieldW, fieldH);
    this.ctx.fillStyle = '#0a0a0a';
    this.ctx.fillRect(inputX + 4, emailBoxY + 4, fieldW - 8, fieldH - 8);

    this.ctx.font = this.getFont(8);
    this.ctx.fillStyle = this.authEmailInput ? '#ffffff' : '#64748b';
    const emailDisplayText = this.authEmailInput || 'Enter your email...';
    const emailCursor = (isEmailActive && Math.floor(Date.now() / 500) % 2 === 0) ? '|' : '';
    this.ctx.fillText(emailDisplayText + (this.authEmailInput ? emailCursor : ''), inputX + 16, emailBoxY + 26);

    // Password Label & Input Box
    const passLabelY = emailBoxY + 56;
    this.ctx.font = this.getFont(7);
    this.ctx.fillStyle = '#cbd5e1';
    this.ctx.fillText('PASSWORD:', inputX, passLabelY);

    const passBoxY = passLabelY + 12;
    const isPassActive = this.authActiveField === 'password';
    this.draw9Slice(isPassActive ? 'buttonPressed9-Slice' : 'panelFrame9-Slice', inputX, passBoxY, fieldW, fieldH);
    this.ctx.fillStyle = '#0a0a0a';
    this.ctx.fillRect(inputX + 4, passBoxY + 4, fieldW - 8, fieldH - 8);

    this.ctx.font = this.getFont(8);
    this.ctx.fillStyle = this.authPasswordInput ? '#ffffff' : '#64748b';
    const maskedPass = '*'.repeat(this.authPasswordInput.length);
    const passDisplayText = this.authPasswordInput ? maskedPass : 'Enter password...';
    const passCursor = (isPassActive && Math.floor(Date.now() / 500) % 2 === 0) ? '|' : '';
    this.ctx.fillText(passDisplayText + (this.authPasswordInput ? passCursor : ''), inputX + 16, passBoxY + 26);

    // 6. Action Submit Button (LOGIN / REGISTER) - Centered at the bottom area of modal
    const btnW = 180;
    const btnH = 42;
    const btnX = midX - Math.floor(btnW / 2);
    const btnY = modalY + modalH - btnH - 36;
    const isHoverBtn = this.mouseX >= btnX && this.mouseX <= btnX + btnW && this.mouseY >= btnY && this.mouseY <= btnY + btnH;

    this.draw9Slice(isHoverBtn ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', btnX, btnY, btnW, btnH);
    this.ctx.textAlign = 'center';
    this.ctx.font = this.getFont(8);
    this.ctx.fillStyle = isHoverBtn ? '#fef08a' : '#ffffff';
    const btnText = this.authIsLoading 
      ? 'CONNECTING...' 
      : (this.authMode === 'signin' ? 'LOGIN' : 'REGISTER');
    this.ctx.fillText(btnText, btnX + btnW / 2, btnY + 26);

    // Status / Feedback message centered directly above the submit button
    if (this.authStatusMessage) {
      this.ctx.textAlign = 'center';
      this.ctx.font = this.getFont(6);
      this.ctx.fillStyle = this.authStatusColor;
      this.ctx.fillText(this.authStatusMessage, midX, btnY - 14);
      this.ctx.textAlign = 'left';
    }

    // 7. Settings / Configuration Button (Below modal - centered)
    const setBtnW = 200;
    const setBtnH = 38;
    const setBtnX = midX - Math.floor(setBtnW / 2);
    const setBtnY = modalY + modalH + 24;
    const isHoverSettings = this.mouseX >= setBtnX && this.mouseX <= setBtnX + setBtnW && this.mouseY >= setBtnY && this.mouseY <= setBtnY + setBtnH;

    this.draw9Slice(isHoverSettings ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', setBtnX, setBtnY, setBtnW, setBtnH);
    this.ctx.textAlign = 'center';
    this.ctx.font = this.getFont(8);
    this.ctx.fillStyle = isHoverSettings ? '#fef08a' : '#cbd5e1';
    this.ctx.fillText('SETTINGS', setBtnX + setBtnW / 2, setBtnY + 24);

    // 8. Discord Button (Top-Right Corner)
    const discBtnW = 150;
    const discBtnH = 40;
    const discBtnX = this.canvas.width - discBtnW - 24;
    const discBtnY = 20;
    const isHoverDiscord = this.mouseX >= discBtnX && this.mouseX <= discBtnX + discBtnW && this.mouseY >= discBtnY && this.mouseY <= discBtnY + discBtnH;

    this.draw9Slice(isHoverDiscord ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', discBtnX, discBtnY, discBtnW, discBtnH);

    const discTex = this.textures.get('icon_discord');
    const discLabel = 'DISCORD';
    this.ctx.font = this.getFont(8);
    const labelW = this.ctx.measureText(discLabel).width;
    const iconSize = 20;
    const iconGap = 10;
    const contentW = iconSize + iconGap + labelW;
    const contentStartX = discBtnX + Math.floor((discBtnW - contentW) / 2);

    if (discTex && discTex.complete && discTex.naturalWidth > 0) {
      const iconY = discBtnY + Math.floor((discBtnH - iconSize) / 2);
      this.ctx.drawImage(discTex, contentStartX, iconY, iconSize, iconSize);

      this.ctx.textAlign = 'left';
      this.ctx.fillStyle = isHoverDiscord ? '#5865F2' : '#cbd5e1';
      this.ctx.fillText(discLabel, contentStartX + iconSize + iconGap, discBtnY + 25);
    } else {
      this.ctx.textAlign = 'center';
      this.ctx.fillStyle = isHoverDiscord ? '#5865F2' : '#cbd5e1';
      this.ctx.fillText(discLabel, discBtnX + discBtnW / 2, discBtnY + 25);
    }

    // 9. Footer Info Banner
    this.ctx.font = this.getFont(6);
    this.ctx.fillStyle = '#64748b';
    this.ctx.textAlign = 'left';
    this.ctx.fillText(FULL_GAME_VERSION, 30, this.canvas.height - 24);
    this.ctx.textAlign = 'right';
    this.ctx.fillText('SERVER: SA-EAST (SÃO PAULO)', this.canvas.width - 30, this.canvas.height - 24);
    this.ctx.textAlign = 'left';
  }

  public handleTitleScreenClick(mx: number, my: number): void {
    const midX = Math.floor(this.canvas.width / 2);
    const modalW = 600;
    const modalH = 500;
    const modalX = midX - Math.floor(modalW / 2);
    const modalY = 270;

    const tabW = Math.floor((modalW - 64) / 2);
    const tabH = 38;
    const tabY = modalY + 48;
    const tab1X = modalX + 28;
    const tab2X = tab1X + tabW + 8;

    // 1. Tab switches
    if (mx >= tab1X && mx <= tab1X + tabW && my >= tabY && my <= tabY + tabH) {
      audio.play('ui_click', 0.6);
      this.authMode = 'signin';
      this.authStatusMessage = '';
      return;
    }
    if (mx >= tab2X && mx <= tab2X + tabW && my >= tabY && my <= tabY + tabH) {
      audio.play('ui_click', 0.6);
      this.authMode = 'signup';
      this.authStatusMessage = '';
      return;
    }

    // 2. Input Field Focus
    const fieldW = modalW - 56;
    const fieldH = 42;
    const inputX = modalX + 28;
    const emailBoxY = tabY + 74;
    const passBoxY = emailBoxY + 68;

    if (mx >= inputX && mx <= inputX + fieldW && my >= emailBoxY && my <= emailBoxY + fieldH) {
      audio.play('ui_click', 0.6);
      this.authActiveField = 'email';
      return;
    }
    if (mx >= inputX && mx <= inputX + fieldW && my >= passBoxY && my <= passBoxY + fieldH) {
      audio.play('ui_click', 0.6);
      this.authActiveField = 'password';
      return;
    }

    // 3. Submit Button (Centered at bottom area of modal)
    const btnW = 180;
    const btnH = 42;
    const btnX = midX - Math.floor(btnW / 2);
    const btnY = modalY + modalH - btnH - 36;
    if (mx >= btnX && mx <= btnX + btnW && my >= btnY && my <= btnY + btnH) {
      audio.play('ui_click', 0.6);
      this.handleAuthSubmit();
      return;
    }

    // 4. Settings Button (Centered below modal)
    const setBtnW = 200;
    const setBtnH = 38;
    const setBtnX = midX - Math.floor(setBtnW / 2);
    const setBtnY = modalY + modalH + 24;
    if (mx >= setBtnX && mx <= setBtnX + setBtnW && my >= setBtnY && my <= setBtnY + setBtnH) {
      audio.play('ui_click', 0.6);
      this.settingsReturnView = 'title';
      this.activeView = 'settings';
      return;
    }

    // 5. Discord Hyperlink (Top-Right Corner)
    const discBtnW = 150;
    const discBtnH = 40;
    const discBtnX = this.canvas.width - discBtnW - 24;
    const discBtnY = 20;
    if (mx >= discBtnX && mx <= discBtnX + discBtnW && my >= discBtnY && my <= discBtnY + discBtnH) {
      audio.play('ui_click', 0.6);
      window.open('https://discord.gg/kju3TkHUhC', '_blank', 'noopener,noreferrer');
      return;
    }
  }

  public async handleAuthSubmit(): Promise<void> {
    if (this.authIsLoading) return;

    const email = this.authEmailInput.trim();
    const password = this.authPasswordInput.trim();

    if (!email || !email.includes('@')) {
      this.authStatusMessage = 'Please enter a valid email address.';
      this.authStatusColor = '#f87171';
      return;
    }
    if (!password || password.length < 6) {
      this.authStatusMessage = 'Password must be at least 6 characters.';
      this.authStatusColor = '#f87171';
      return;
    }

    this.authIsLoading = true;
    this.authStatusMessage = 'Authenticating with realm...';
    this.authStatusColor = '#fef08a';

    if (this.authMode === 'signup') {
      const res = await CloudSaveManager.signUp(email, password);
      this.authIsLoading = false;
      if (res.success) {
        if (res.user && res.user.identities && res.user.identities.length === 0) {
          this.authStatusMessage = 'User already exists. Please Sign In.';
          this.authStatusColor = '#f87171';
          return;
        }
        this.authStatusMessage = 'Account created successfully! Signing in...';
        this.authStatusColor = '#4ade80';
        // Auto sign-in after registration
        const loginRes = await CloudSaveManager.signIn(email, password);
        if (loginRes.success && loginRes.user) {
          this.authenticatedUser = loginRes.user;
          this.accountSaveData = await CloudSaveManager.loadAccount(loginRes.user.id);
          this.startLoadingTransition({
            duration: 1.6,
            targetView: 'character_select'
          });
        } else {
          const lowerMsg = (loginRes.message || '').toLowerCase();
          if (lowerMsg.includes('confirm') || lowerMsg.includes('verified')) {
            this.authStatusMessage = 'Account created! Please check your email to verify before signing in.';
            this.authStatusColor = '#38bdf8';
          } else {
            this.authStatusMessage = 'Account created! Please switch to Sign In and enter your credentials.';
            this.authStatusColor = '#4ade80';
          }
        }
      } else {
        const lowerMsg = (res.message || '').toLowerCase();
        if (lowerMsg.includes('confirm') || lowerMsg.includes('verified')) {
          this.authStatusMessage = 'Please verify your email address to complete registration.';
          this.authStatusColor = '#38bdf8';
        } else {
          this.authStatusMessage = res.message || 'Registration failed.';
          this.authStatusColor = '#f87171';
        }
      }
    } else {
      const res = await CloudSaveManager.signIn(email, password);
      this.authIsLoading = false;
      if (res.success && res.user) {
        this.authenticatedUser = res.user;
        this.authStatusMessage = 'Login successful! Entering realm...';
        this.authStatusColor = '#4ade80';

        // Load user's multi-character account save state
        this.accountSaveData = await CloudSaveManager.loadAccount(res.user.id);
        this.startLoadingTransition({
          duration: 1.6,
          targetView: 'character_select'
        });
      } else {
        const lowerMsg = (res.message || '').toLowerCase();
        if (lowerMsg.includes('confirm') || lowerMsg.includes('verified') || lowerMsg.includes('not confirmed')) {
          this.authStatusMessage = 'Email not confirmed. Please check your inbox and verify your email.';
          this.authStatusColor = '#38bdf8';
        } else {
          this.authStatusMessage = res.message || 'Invalid email or password.';
          this.authStatusColor = '#f87171';
        }
      }
    }
  }

  // -------------------------------------------------------------
  // CHARACTER SELECTION SCREEN (GRID OF 4 CARDS)
  // -------------------------------------------------------------
  public drawCharacterSelectScreen(): void {
    // 1. Dark Void Backdrop
    this.ctx.fillStyle = '#0a0a0f';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    const bgTex = this.textures.get('loading_bg_act1');
    if (bgTex) {
      this.ctx.save();
      this.ctx.globalAlpha = 0.20;
      this.ctx.drawImage(bgTex, 0, 0, this.canvas.width, this.canvas.height);
      this.ctx.restore();
    }

    const midX = Math.floor(this.canvas.width / 2);

    // 2. Title Banner
    this.ctx.textAlign = 'center';
    this.ctx.font = this.getFont(20);
    this.ctx.fillStyle = '#1c0404';
    this.ctx.fillText('CHARACTER SELECTION', midX + 2, 82);
    this.ctx.fillStyle = '#fef08a';
    this.ctx.fillText('CHARACTER SELECTION', midX, 80);

    this.ctx.font = this.getFont(8);
    this.ctx.fillStyle = '#94a3b8';
    const emailDisplay = this.authenticatedUser?.email || 'Authenticated Realm Hero';
    this.ctx.fillText(`SELECT YOUR HERO TO ENTER THE REALM • [ ${emailDisplay.toUpperCase()} ]`, midX, 108);

    // Role badge positioned in the bottom-right corner
    const userRole: import('./CloudSaveManager').UserRole = this.accountSaveData?.role || 'user';
    const roleColors: Record<import('./CloudSaveManager').UserRole, string> = {
      admin: '#ef4444',
      vip: '#eab308',
      user: '#38bdf8'
    };
    const roleColor = roleColors[userRole] || '#38bdf8';
    this.ctx.textAlign = 'right';
    this.ctx.font = this.getFont(8);
    this.ctx.fillStyle = roleColor;
    this.ctx.fillText(`ROLE: ${userRole.toUpperCase()}`, this.canvas.width - 24, this.canvas.height - 24);
    this.ctx.textAlign = 'center';

    // 3. Grid of Character Slots (4 Slots)
    const slotCount = 4;
    const cardW = 280;
    const cardH = 480;
    const gap = 24;
    const totalW = slotCount * cardW + (slotCount - 1) * gap;
    const startX = midX - Math.floor(totalW / 2);
    const startY = 150;

    const chars = this.accountSaveData?.characters || [];

    for (let i = 0; i < slotCount; i++) {
      const cardX = startX + i * (cardW + gap);
      const cardY = startY;
      const char = chars[i];
      const isSelected = this.selectedSlotIndex === i && !!char;
      const isHover = this.mouseX >= cardX && this.mouseX <= cardX + cardW && this.mouseY >= cardY && this.mouseY <= cardY + cardH;

      // Dark card backdrop
      this.ctx.fillStyle = isSelected ? 'rgba(30, 41, 59, 0.6)' : '#0c0a09';
      this.ctx.fillRect(cardX + 4, cardY + 4, cardW - 8, cardH - 8);

      // Card frame: maintain the clean, ornate mainPanel9-Slice permanently
      this.draw9Slice('mainPanel9-Slice', cardX, cardY, cardW, cardH);

      if (char) {
        // --- POPULATED CHARACTER CARD ---
        const charClass = this.characterClasses[char.characterClassIndex] || this.characterClasses[0];
        const classId = (charClass.id || 'warrior').toLowerCase();

        // Top Accent Ornaments
        this.ctx.save();
        this.ctx.translate(cardX + 16 + 24, cardY + 12);
        this.ctx.scale(-1, 1);
        this.drawOrnateSprite('ornateDesign4', 0, 0, 24, 12);
        this.ctx.restore();
        this.drawOrnateSprite('ornateDesign4', cardX + cardW - 40, cardY + 12, 24, 12);

        // Character Name
        this.ctx.textAlign = 'center';
        this.ctx.font = this.getFont(12);
        this.ctx.fillStyle = '#ffffff';
        this.ctx.fillText(char.name.toUpperCase(), cardX + cardW / 2, cardY + 48);

        // Class & Level
        this.ctx.font = this.getFont(8);
        this.ctx.fillStyle = '#ffd60a';
        this.ctx.fillText(`LVL ${char.level} • ${charClass.name.toUpperCase()}`, cardX + cardW / 2, cardY + 70);

        this.drawOrnateSprite('dividerMiddle', cardX + 24, cardY + 84, cardW - 48, 8);

        // Animated Character Sprite Preview
        const idleTex = this.textures.get(`${classId}_idle`) || this.textures.get('hero_idle');
        if (idleTex && idleTex.complete && idleTex.naturalWidth > 0) {
          const frameSize = idleTex.height;
          const totalFrames = Math.max(1, Math.floor(idleTex.width / frameSize));
          const animTimer = performance.now() / 150;
          const frame = Math.floor(animTimer) % totalFrames;
          const spriteDisplaySize = 120;
          const sprX = cardX + Math.floor((cardW - spriteDisplaySize) / 2);
          const sprY = cardY + 110;

          this.ctx.drawImage(
            idleTex,
            frame * frameSize,
            0,
            frameSize,
            frameSize,
            sprX,
            sprY,
            spriteDisplaySize,
            spriteDisplaySize
          );
        }

        // Zone Info & Last Saved Date
        const zoneName = this.getZoneName(char.currentZoneId);
        this.ctx.font = this.getFont(7);
        this.ctx.fillStyle = '#94a3b8';
        this.ctx.fillText(zoneName.toUpperCase(), cardX + cardW / 2, cardY + 260);

        const dateStr = this.formatDate(char.lastPlayedAt || char.createdAt);
        this.ctx.font = this.getFont(6);
        this.ctx.fillStyle = '#64748b';
        this.ctx.fillText(`SAVED: ${dateStr}`, cardX + cardW / 2, cardY + 282);

        this.drawOrnateSprite('dividerMiddle', cardX + 24, cardY + 304, cardW - 48, 8);

        // ENTER Button
        const enterBtnW = 200;
        const enterBtnH = 42;
        const enterBtnX = cardX + Math.floor((cardW - enterBtnW) / 2);
        const enterBtnY = cardY + 330;
        const isEnterHover = this.mouseX >= enterBtnX && this.mouseX <= enterBtnX + enterBtnW && this.mouseY >= enterBtnY && this.mouseY <= enterBtnY + enterBtnH;

        this.draw9Slice(isEnterHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', enterBtnX, enterBtnY, enterBtnW, enterBtnH);
        this.ctx.font = this.getFont(9);
        this.ctx.fillStyle = isEnterHover ? '#fef08a' : '#ffffff';
        this.ctx.fillText('ENTER', enterBtnX + enterBtnW / 2, enterBtnY + 27);

        // DELETE Button (positioned lower down near the bottom edge of the card)
        const isConfirmingDelete = this.characterDeleteConfirmId === char.id;
        const delBtnW = isConfirmingDelete ? 220 : 120;
        const delBtnH = 32;
        const delBtnX = cardX + Math.floor((cardW - delBtnW) / 2);
        const delBtnY = cardY + 424;
        const isDelHover = this.mouseX >= delBtnX && this.mouseX <= delBtnX + delBtnW && this.mouseY >= delBtnY && this.mouseY <= delBtnY + delBtnH;

        this.draw9Slice(isDelHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', delBtnX, delBtnY, delBtnW, delBtnH);
        this.ctx.font = this.getFont(7);
        this.ctx.fillStyle = isDelHover ? '#f87171' : (isConfirmingDelete ? '#f87171' : '#94a3b8');
        this.ctx.fillText(isConfirmingDelete ? 'CONFIRM DELETE?' : 'DELETE', delBtnX + delBtnW / 2, delBtnY + 21);
      } else {
        // --- EMPTY SLOT (CREATE) ---
        this.ctx.textAlign = 'center';
        this.ctx.font = this.getFont(10);
        this.ctx.fillStyle = '#64748b';
        this.ctx.fillText(`EMPTY SLOT ${i + 1}`, cardX + cardW / 2, cardY + 160);

        // Plus Icon / Visual Ornament
        this.ctx.font = this.getFont(24);
        this.ctx.fillStyle = isHover ? '#fef08a' : '#475569';
        this.ctx.fillText('+', cardX + cardW / 2, cardY + 230);

        // CREATE Button
        const createBtnW = 160;
        const createBtnH = 42;
        const createBtnX = cardX + Math.floor((cardW - createBtnW) / 2);
        const createBtnY = cardY + 330;
        const isCreateHover = this.mouseX >= createBtnX && this.mouseX <= createBtnX + createBtnW && this.mouseY >= createBtnY && this.mouseY <= createBtnY + createBtnH;

        this.draw9Slice(isCreateHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', createBtnX, createBtnY, createBtnW, createBtnH);
        this.ctx.font = this.getFont(9);
        this.ctx.fillStyle = isCreateHover ? '#fef08a' : '#ffffff';
        this.ctx.fillText('CREATE', createBtnX + createBtnW / 2, createBtnY + 27);
      }
    }

    // 4. Status Message
    if (this.charSelectStatusMessage) {
      this.ctx.textAlign = 'center';
      this.ctx.font = this.getFont(7);
      this.ctx.fillStyle = this.charSelectStatusColor;
      this.ctx.fillText(this.charSelectStatusMessage, midX, startY + cardH + 34);
    }

    // 5. Bottom Navigation Buttons: LOGOUT
    const navBtnW = 180;
    const navBtnH = 38;
    const navY = startY + cardH + 54;

    // Logout Button (Centered)
    const logoutBtnX = midX - Math.floor(navBtnW / 2);
    const isLogoutHover = this.mouseX >= logoutBtnX && this.mouseX <= logoutBtnX + navBtnW && this.mouseY >= navY && this.mouseY <= navY + navBtnH;
    this.draw9Slice(isLogoutHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', logoutBtnX, navY, navBtnW, navBtnH);
    this.ctx.textAlign = 'center';
    this.ctx.font = this.getFont(8);
    this.ctx.fillStyle = isLogoutHover ? '#f87171' : '#cbd5e1';
    this.ctx.fillText('LOGOUT', logoutBtnX + navBtnW / 2, navY + 24);
    this.ctx.textAlign = 'left';
  }

  // -------------------------------------------------------------
  // CHARACTER CREATION SCREEN
  // -------------------------------------------------------------
  public drawCharacterCreateScreen(): void {
    // 1. Dark Void Backdrop
    this.ctx.fillStyle = '#0a0a0f';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    const bgTex = this.textures.get('loading_bg_act1');
    if (bgTex) {
      this.ctx.save();
      this.ctx.globalAlpha = 0.20;
      this.ctx.drawImage(bgTex, 0, 0, this.canvas.width, this.canvas.height);
      this.ctx.restore();
    }

    const midX = Math.floor(this.canvas.width / 2);

    // 2. Title Banner
    this.ctx.textAlign = 'center';
    this.ctx.font = this.getFont(20);
    this.ctx.fillStyle = '#1c0404';
    this.ctx.fillText('FORGE YOUR HERO', midX + 2, 72);
    this.ctx.fillStyle = '#fef08a';
    this.ctx.fillText('FORGE YOUR HERO', midX, 70);

    this.ctx.font = this.getFont(8);
    this.ctx.fillStyle = '#94a3b8';
    this.ctx.fillText('NAME YOUR HERO AND CHOOSE YOUR DESTINY', midX, 98);

    // 3. Class Selection Cards (4 Classes, full-width screen layout matching Character Selection)
    const classCount = 4;
    const cardW = 280;
    const cardH = 460;
    const cardGap = 24;
    const totalCardsW = classCount * cardW + (classCount - 1) * cardGap;
    const cardStartX = midX - Math.floor(totalCardsW / 2);
    const cardStartY = 136;

    const classSummaries = [
      'Melee, Armor, Brute Force.',
      'Spells, Elements, Area Damage.',
      'Bows, Agility, Distance Shots.',
      'Daggers, Bleed, Shadows & Pets.'
    ];

    for (let c = 0; c < classCount; c++) {
      const cx = cardStartX + c * (cardW + cardGap);
      const cy = cardStartY;
      const isSelected = this.newCharClassIndex === c;
      const isHover = this.mouseX >= cx && this.mouseX <= cx + cardW && this.mouseY >= cy && this.mouseY <= cy + cardH;

      const charClass = this.characterClasses[c];
      const classId = (charClass.id || 'warrior').toLowerCase();

      // Dark card backdrop with subtle highlight when selected
      this.ctx.fillStyle = isSelected ? 'rgba(30, 41, 59, 0.6)' : '#0c0a09';
      this.ctx.fillRect(cx + 4, cy + 4, cardW - 8, cardH - 8);

      // Card frame: maintain the clean, ornate mainPanel9-Slice permanently
      this.draw9Slice('mainPanel9-Slice', cx, cy, cardW, cardH);

      // Top Accent Ornaments
      this.ctx.save();
      this.ctx.translate(cx + 16 + 24, cy + 12);
      this.ctx.scale(-1, 1);
      this.drawOrnateSprite('ornateDesign4', 0, 0, 24, 12);
      this.ctx.restore();
      this.drawOrnateSprite('ornateDesign4', cx + cardW - 40, cy + 12, 24, 12);

      // Class Name
      this.ctx.textAlign = 'center';
      this.ctx.font = this.getFont(12);
      this.ctx.fillStyle = isSelected ? '#fef08a' : (isHover ? '#ffffff' : '#cbd5e1');
      this.ctx.fillText(charClass.name.toUpperCase(), cx + cardW / 2, cy + 46);

      this.drawOrnateSprite('dividerMiddle', cx + 24, cy + 62, cardW - 48, 8);

      // Animated Sprite Preview
      const idleTex = this.textures.get(`${classId}_idle`) || this.textures.get('hero_idle');
      if (idleTex && idleTex.complete && idleTex.naturalWidth > 0) {
        const frameSize = idleTex.height;
        const totalFrames = Math.max(1, Math.floor(idleTex.width / frameSize));
        const animTimer = performance.now() / 150;
        const frame = Math.floor(animTimer) % totalFrames;
        const spriteDisplaySize = 120;
        const sprX = cx + Math.floor((cardW - spriteDisplaySize) / 2);
        const sprY = cy + 84;

        this.ctx.drawImage(
          idleTex,
          frame * frameSize,
          0,
          frameSize,
          frameSize,
          sprX,
          sprY,
          spriteDisplaySize,
          spriteDisplaySize
        );
      }

      this.drawOrnateSprite('dividerMiddle', cx + 24, cy + 220, cardW - 48, 8);

      // Characteristics & Playstyle
      this.ctx.font = this.getFont(8);
      this.ctx.fillStyle = isSelected ? '#fef08a' : '#e2e8f0';
      this.ctx.fillText('CHARACTERISTICS:', cx + cardW / 2, cy + 248);

      this.ctx.font = this.getFont(7.5);
      this.ctx.fillStyle = '#94a3b8';
      const summary = classSummaries[c] || '';
      const words = summary.split(' ');
      const line1 = words.slice(0, 2).join(' ');
      const line2 = words.slice(2).join(' ');
      this.ctx.fillText(line1, cx + cardW / 2, cy + 274);
      this.ctx.fillText(line2, cx + cardW / 2, cy + 294);

      // Base Attributes
      this.ctx.font = this.getFont(7);
      this.ctx.fillStyle = '#64748b';
      this.ctx.fillText(`HP: ${charClass.baseLife} • MP: ${charClass.baseMana}`, cx + cardW / 2, cy + 336);
      this.ctx.fillText(`ARMOR: ${charClass.baseArmor}`, cx + cardW / 2, cy + 358);

      // Select / Active Button inside Card
      const selBtnW = 180;
      const selBtnH = 38;
      const selBtnX = cx + Math.floor((cardW - selBtnW) / 2);
      const selBtnY = cy + 396;
      const isSelBtnHover = this.mouseX >= selBtnX && this.mouseX <= selBtnX + selBtnW && this.mouseY >= selBtnY && this.mouseY <= selBtnY + selBtnH;

      this.draw9Slice(isSelected ? 'buttonPressed9-Slice' : (isSelBtnHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice'), selBtnX, selBtnY, selBtnW, selBtnH);
      this.ctx.font = this.getFont(8);
      this.ctx.fillStyle = isSelected ? '#4ade80' : (isSelBtnHover ? '#fef08a' : '#cbd5e1');
      this.ctx.fillText(isSelected ? 'SELECTED' : 'CHOOSE', selBtnX + selBtnW / 2, selBtnY + 24);
    }

    // 4. Character Name Input Box (Positioned directly below the cards)
    const nameBoxW = 440;
    const nameBoxH = 42;
    const nameBoxX = midX - Math.floor(nameBoxW / 2);
    const nameLabelY = cardStartY + cardH + 28;

    this.ctx.textAlign = 'center';
    this.ctx.font = this.getFont(8);
    this.ctx.fillStyle = '#cbd5e1';
    this.ctx.fillText('CHARACTER NAME:', midX, nameLabelY);

    const nameBoxY = nameLabelY + 10;
    this.draw9Slice('buttonPressed9-Slice', nameBoxX, nameBoxY, nameBoxW, nameBoxH);
    this.ctx.fillStyle = '#0a0a0a';
    this.ctx.fillRect(nameBoxX + 4, nameBoxY + 4, nameBoxW - 8, nameBoxH - 8);

    this.ctx.font = this.getFont(9);
    this.ctx.fillStyle = this.newCharNameInput ? '#ffffff' : '#64748b';
    const cursor = (Math.floor(Date.now() / 500) % 2 === 0) ? '|' : '';
    const displayText = this.newCharNameInput || 'Enter character name...';
    this.ctx.fillText(displayText + (this.newCharNameInput ? cursor : ''), midX, nameBoxY + 27);

    // 5. Bottom Navigation Buttons: CANCEL & CREATE
    const actionBtnW = 160;
    const actionBtnH = 42;
    const actionY = nameBoxY + nameBoxH + 24;

    // CANCEL Button
    const cancelX = midX - actionBtnW - 16;
    const isCancelHover = this.mouseX >= cancelX && this.mouseX <= cancelX + actionBtnW && this.mouseY >= actionY && this.mouseY <= actionY + actionBtnH;
    this.draw9Slice(isCancelHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', cancelX, actionY, actionBtnW, actionBtnH);
    this.ctx.textAlign = 'center';
    this.ctx.font = this.getFont(8);
    this.ctx.fillStyle = isCancelHover ? '#f87171' : '#cbd5e1';
    this.ctx.fillText('CANCEL', cancelX + actionBtnW / 2, actionY + 26);

    // CREATE Button
    const createX = midX + 16;
    const isCreateHover = this.mouseX >= createX && this.mouseX <= createX + actionBtnW && this.mouseY >= actionY && this.mouseY <= actionY + actionBtnH;
    this.draw9Slice(isCreateHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', createX, actionY, actionBtnW, actionBtnH);
    this.ctx.font = this.getFont(8);
    this.ctx.fillStyle = isCreateHover ? '#fef08a' : '#ffffff';
    this.ctx.fillText('CREATE', createX + actionBtnW / 2, actionY + 26);

    // Status / Validation message
    if (this.charSelectStatusMessage) {
      this.ctx.font = this.getFont(7);
      this.ctx.fillStyle = this.charSelectStatusColor;
      this.ctx.fillText(this.charSelectStatusMessage, midX, actionY - 12);
    }
    this.ctx.textAlign = 'left';
  }

  // -------------------------------------------------------------
  // CHARACTER SELECT CLICK HANDLER
  // -------------------------------------------------------------
  public async handleCharacterSelectClick(mx: number, my: number): Promise<void> {
    const midX = Math.floor(this.canvas.width / 2);
    const slotCount = 4;
    const cardW = 280;
    const cardH = 480;
    const gap = 24;
    const totalW = slotCount * cardW + (slotCount - 1) * gap;
    const startX = midX - Math.floor(totalW / 2);
    const startY = 150;

    const chars = this.accountSaveData?.characters || [];

    for (let i = 0; i < slotCount; i++) {
      const cardX = startX + i * (cardW + gap);
      const cardY = startY;
      const char = chars[i];

      if (char) {
        // 1. Check ENTER Button -> Enters the Online Lobby with chosen character
        const enterBtnW = 200;
        const enterBtnH = 42;
        const enterBtnX = cardX + Math.floor((cardW - enterBtnW) / 2);
        const enterBtnY = cardY + 330;
        if (mx >= enterBtnX && mx <= enterBtnX + enterBtnW && my >= enterBtnY && my <= enterBtnY + enterBtnH) {
          audio.play('ui_click', 0.6);
          this.enterLobbyWithCharacter(char);
          return;
        }

        // 2. Check DELETE Button
        const isConfirmingDelete = this.characterDeleteConfirmId === char.id;
        const delBtnW = isConfirmingDelete ? 220 : 120;
        const delBtnH = 32;
        const delBtnX = cardX + Math.floor((cardW - delBtnW) / 2);
        const delBtnY = cardY + 424;
        if (mx >= delBtnX && mx <= delBtnX + delBtnW && my >= delBtnY && my <= delBtnY + delBtnH) {
          audio.play('ui_click', 0.6);
          if (isConfirmingDelete) {
            await this.deleteCharacter(char.id);
            this.characterDeleteConfirmId = null;
          } else {
            this.characterDeleteConfirmId = char.id;
          }
          return;
        }

        // Click anywhere on card selects it
        if (mx >= cardX && mx <= cardX + cardW && my >= cardY && my <= cardY + cardH) {
          this.selectedSlotIndex = i;
          if (this.characterDeleteConfirmId && this.characterDeleteConfirmId !== char.id) {
            this.characterDeleteConfirmId = null;
          }
          return;
        }
      } else {
        // Empty slot - check CREATE Button or Card Click
        const createBtnW = 160;
        const createBtnH = 42;
        const createBtnX = cardX + Math.floor((cardW - createBtnW) / 2);
        const createBtnY = cardY + 330;
        if (mx >= createBtnX && mx <= createBtnX + createBtnW && my >= createBtnY && my <= createBtnY + createBtnH) {
          audio.play('ui_click', 0.6);
          this.selectedSlotIndex = i;
          this.newCharNameInput = '';
          this.newCharClassIndex = 0;
          this.charSelectStatusMessage = '';
          this.activeView = 'character_create';
          return;
        }
        if (mx >= cardX && mx <= cardX + cardW && my >= cardY && my <= cardY + cardH) {
          audio.play('ui_click', 0.6);
          this.selectedSlotIndex = i;
          this.newCharNameInput = '';
          this.newCharClassIndex = 0;
          this.charSelectStatusMessage = '';
          this.activeView = 'character_create';
          return;
        }
      }
    }

    // Bottom Navigation Button: LOGOUT (Centered)
    const navBtnW = 180;
    const navBtnH = 38;
    const navY = startY + cardH + 54;
    const logoutBtnX = midX - Math.floor(navBtnW / 2);

    if (mx >= logoutBtnX && mx <= logoutBtnX + navBtnW && my >= navY && my <= navY + navBtnH) {
      audio.play('ui_click', 0.6);
      if (this.activeCharacterId) {
        await this.saveActiveCharacterData().catch(() => {});
      } else if (this.accountSaveData) {
        await CloudSaveManager.saveAccount(this.accountSaveData).catch(() => {});
      }
      await CloudSaveManager.signOut();
      this.authenticatedUser = null;
      this.activeCharacterId = null;
      this.startLoadingTransition({
        duration: 1.5,
        targetView: 'title'
      });
      return;
    }
  }

  // -------------------------------------------------------------
  // CHARACTER CREATE CLICK HANDLER
  // -------------------------------------------------------------
  public handleCharacterCreateClick(mx: number, my: number): void {
    const midX = Math.floor(this.canvas.width / 2);

    // 1. Class Selection Cards
    const classCount = 4;
    const cardW = 280;
    const cardH = 460;
    const cardGap = 24;
    const totalCardsW = classCount * cardW + (classCount - 1) * cardGap;
    const cardStartX = midX - Math.floor(totalCardsW / 2);
    const cardStartY = 136;

    for (let c = 0; c < classCount; c++) {
      const cx = cardStartX + c * (cardW + cardGap);
      const cy = cardStartY;
      if (mx >= cx && mx <= cx + cardW && my >= cy && my <= cy + cardH) {
        audio.play('ui_click', 0.6);
        this.newCharClassIndex = c;
        return;
      }
    }

    // 2. Action Buttons: CANCEL & CREATE
    const nameBoxH = 42;
    const nameLabelY = cardStartY + cardH + 28;
    const nameBoxY = nameLabelY + 10;
    const actionBtnW = 160;
    const actionBtnH = 42;
    const actionY = nameBoxY + nameBoxH + 24;

    // CANCEL
    const cancelX = midX - actionBtnW - 16;
    if (mx >= cancelX && mx <= cancelX + actionBtnW && my >= actionY && my <= actionY + actionBtnH) {
      audio.play('ui_click', 0.6);
      this.activeView = 'character_select';
      this.charSelectStatusMessage = '';
      return;
    }

    // CREATE
    const createX = midX + 16;
    if (mx >= createX && mx <= createX + actionBtnW && my >= actionY && my <= actionY + actionBtnH) {
      audio.play('ui_click', 0.6);
      this.handleCharacterCreateSubmit();
      return;
    }
  }

  // -------------------------------------------------------------
  // CHARACTER CREATION SUBMIT ACTION
  // -------------------------------------------------------------
  public async handleCharacterCreateSubmit(): Promise<void> {
    const name = this.newCharNameInput.trim();
    if (!name || name.length < 2) {
      this.charSelectStatusMessage = 'Name must be at least 2 characters.';
      this.charSelectStatusColor = '#f87171';
      return;
    }

    const userId = this.authenticatedUser?.id || CloudSaveManager.getOrCreateUserId();
    if (!this.accountSaveData) {
      this.accountSaveData = {
        userId,
        characters: [],
        updatedAt: Date.now()
      };
    }

    const classIdx = this.newCharClassIndex;
    const charClass = this.characterClasses[classIdx] || this.characterClasses[0];
    const defaultSkills = this.getDefaultSkillsForClass(charClass.id);

    const newChar: import('./CloudSaveManager').CharacterSaveData = {
      id: 'char_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 7),
      name,
      characterClassIndex: classIdx,
      level: 1,
      currentZoneId: 'act1_stage1',
      currentXp: 0,
      nextLevelXp: 100,
      gold: 0,
      selectedBloodlineIndex: 0,
      selectedAscendancyIds: [],
      materials: { ironScraps: 0, arcaneDust: 0, forgedIngot: 0, voidCore: 0 },
      playerMaterials: { scrap: 0, arcane_dust: 0, forged_steel: 0, primordial_essence: 0, void_core: 0 },
      playerEquippedSkills: defaultSkills,
      allocatedPassiveNodes: [],
      passivePointsAvailable: 0,
      equipment: {},
      inventory: Array(GameEngine.INVENTORY_SLOT_COUNT).fill(null),
      unlockedWaypoints: ['act1_stage1'],
      clearedWaypoints: [],
      createdAt: Date.now(),
      lastPlayedAt: Date.now()
    };

    this.accountSaveData.characters.push(newChar);
    this.accountSaveData.activeCharacterId = newChar.id;

    await CloudSaveManager.saveAccount(this.accountSaveData);
    this.enterLobbyWithCharacter(newChar);
  }

  // -------------------------------------------------------------
  // LOAD CHARACTER DATA INTO MEMORY
  // -------------------------------------------------------------
  public loadCharacterData(char: import('./CloudSaveManager').CharacterSaveData): void {
    this.activeCharacterId = char.id;
    this.selectedClassIndex = char.characterClassIndex;
    this.player.level = char.level;
    this.player.currentXp = char.currentXp;
    this.player.nextLevelXp = char.nextLevelXp;
    this.player.gold = char.gold;
    this.selectedBloodlineIndex = char.selectedBloodlineIndex || 0;
    // Only retain ascendancies belonging to this hero's active class
    const curClassObj = this.characterClasses[this.selectedClassIndex] || this.characterClasses[0];
    const validClassAscIds = new Set(curClassObj.ascendancies.map(a => a.id));
    this.selectedAscendancyIds = (char.selectedAscendancyIds || []).filter(id => validClassAscIds.has(id));
    this.fragmentsUnlocked = char.fragmentsUnlocked || 0;
    this.allocatedDestinyPerks.clear();
    if (Array.isArray(char.allocatedDestinyPerks)) {
      for (const p of char.allocatedDestinyPerks) {
        this.allocatedDestinyPerks.add(p);
      }
    }
    if (typeof char.destinyPointsAvailable === 'number') {
      this.destinyPointsAvailable = char.destinyPointsAvailable;
    } else {
      // Fallback: 5 points per fragment unlocked
      this.destinyPointsAvailable = Math.max(0, this.fragmentsUnlocked * 5 - this.allocatedDestinyPerks.size);
    }
    this.player.worldTier = char.worldTier || 1;

    if (char.materials) this.player.materials = { ...this.player.materials, ...char.materials };
    if (char.playerMaterials) this.playerMaterials = { ...this.playerMaterials, ...char.playerMaterials };
    if (Array.isArray(char.playerEquippedSkills) && char.playerEquippedSkills.length === 4) {
      this.playerEquippedSkills = [...char.playerEquippedSkills];
    } else {
      const curClass = this.characterClasses[this.selectedClassIndex] || this.characterClasses[0];
      this.playerEquippedSkills = this.getDefaultSkillsForClass(curClass.id);
    }
    if (char.playerSkillLevels && typeof char.playerSkillLevels === 'object') {
      this.playerSkillLevels = { ...char.playerSkillLevels };
    } else {
      this.playerSkillLevels = {};
    }
    if (typeof char.skillPointsAvailable === 'number') {
      this.skillPointsAvailable = char.skillPointsAvailable;
    } else {
      // Default fallback for legacy saves: 1 skill point per level above 1
      this.skillPointsAvailable = Math.max(0, this.player.level - 1);
    }

    // Passive Tree
    this.passiveTree.allocatedNodes.clear();
    if (Array.isArray(char.allocatedPassiveNodes)) {
      for (const n of char.allocatedPassiveNodes) {
        const numId = Number(n);
        if (!isNaN(numId)) {
          this.passiveTree.allocatedNodes.add(numId);
          const node = this.passiveTree.nodes.get(numId);
          if (node) node.allocated = true;
        }
      }
    }
    this.passiveTree.availablePoints = char.passivePointsAvailable ?? 0;

    // Equipment & Inventory
    this.equipment = {
      helm: null, amulet: null, weapon: null, chest: null,
      shield: null, gloves: null, ring1: null, ring2: null,
      belt: null, legs: null, boots: null
    };
    if (char.equipment) {
      this.equipment = { ...this.equipment, ...char.equipment };
    }
    for (let i = 0; i < GameEngine.INVENTORY_SLOT_COUNT; i++) {
      this.inventory[i] = (char.inventory && char.inventory[i]) || null;
    }

    // Waypoints
    if (Array.isArray(char.clearedWaypoints)) {
      this.worldMap.clearedWaypoints = new Set(char.clearedWaypoints);
    } else {
      this.worldMap.clearedWaypoints.clear();
    }
    if (Array.isArray(char.unlockedWaypoints)) {
      for (const wpId of char.unlockedWaypoints) {
        const wp = this.worldMap.waypoints.get(wpId);
        if (wp && wp.status === 'locked') {
          wp.status = 'unlocked';
        }
      }
    }
    this.worldMap.loadActWaypoints(this.worldMap.currentAct);

    this.recalculateStats();
    this.player.hp = this.player.maxHp;
    this.player.mana = this.player.maxMana;
  }

  // -------------------------------------------------------------
  // ENTER LOBBY WITH CHOSEN CHARACTER
  // -------------------------------------------------------------
  public enterLobbyWithCharacter(char: import('./CloudSaveManager').CharacterSaveData): void {
    this.loadCharacterData(char);

    // Initialize Realtime Lobby Network (Presence & Broadcast)
    const userId = this.authenticatedUser?.id || CloudSaveManager.getOrCreateUserId();
    LobbyNetworkManager.getInstance().init(
      userId,
      (updatedRooms) => {
        this.lobbyRooms = updatedRooms;
        if (this.lobbySelectedRoomId && !this.lobbyRooms.some(r => r.id === this.lobbySelectedRoomId)) {
          this.lobbySelectedRoomId = null;
        }
      },
      (newMsg) => {
        this.lobbyChatMessages.push(newMsg);
        if (this.lobbyChatMessages.length > 60) {
          this.lobbyChatMessages.shift();
        }
      }
    );

    this.startLoadingTransition({
      duration: 1.2,
      targetView: 'lobby'
    });
  }

  // -------------------------------------------------------------
  // ENTER REALM WITH CHOSEN CHARACTER
  // -------------------------------------------------------------
  public enterGameWithCharacter(char: import('./CloudSaveManager').CharacterSaveData): void {
    this.loadCharacterData(char);
    const startZone = char.currentZoneId || 'act1_stage1';
    this.travelToZone(startZone, false);
  }

  // -------------------------------------------------------------
  // DELETE CHARACTER ACTION
  // -------------------------------------------------------------
  public async deleteCharacter(charId: string): Promise<void> {
    if (!this.accountSaveData) return;
    this.accountSaveData.characters = this.accountSaveData.characters.filter(c => c.id !== charId);
    if (this.activeCharacterId === charId) {
      this.activeCharacterId = null;
    }
    await CloudSaveManager.saveAccount(this.accountSaveData);
    this.charSelectStatusMessage = 'Character removed from realm.';
    this.charSelectStatusColor = '#94a3b8';
  }

  // -------------------------------------------------------------
  // SAVE ACTIVE CHARACTER DATA TO ACCOUNT
  // -------------------------------------------------------------
  public async saveActiveCharacterData(): Promise<void> {
    if (!this.accountSaveData || !this.activeCharacterId) return;

    const char = this.accountSaveData.characters.find(c => c.id === this.activeCharacterId);
    if (!char) return;

    char.characterClassIndex = this.selectedClassIndex;
    char.level = this.player.level;
    char.currentXp = this.player.currentXp;
    char.nextLevelXp = this.player.nextLevelXp;
    char.gold = this.player.gold;
    char.selectedBloodlineIndex = this.selectedBloodlineIndex;
    char.selectedAscendancyIds = [...this.selectedAscendancyIds];
    char.allocatedDestinyPerks = Array.from(this.allocatedDestinyPerks);
    char.destinyPointsAvailable = this.destinyPointsAvailable;
    char.fragmentsUnlocked = this.fragmentsUnlocked;
    char.worldTier = this.player.worldTier;
    char.currentZoneId = this.currentZone?.id || 'act1_stage1';

    if (this.player.materials) char.materials = { ...this.player.materials };
    if (this.playerMaterials) char.playerMaterials = { ...this.playerMaterials };
    char.playerEquippedSkills = [...this.playerEquippedSkills];
    char.playerSkillLevels = { ...this.playerSkillLevels };
    char.skillPointsAvailable = this.skillPointsAvailable;

    char.allocatedPassiveNodes = Array.from(this.passiveTree.allocatedNodes).map(n => n.toString());
    char.passivePointsAvailable = this.passiveTree.availablePoints;

    char.equipment = { ...this.equipment };
    char.inventory = this.inventory.map(item => item ? { ...item } : null);

    const unlockedWps: string[] = [];
    this.worldMap.waypoints.forEach((wp, id) => {
      if (wp.status === 'unlocked' || wp.status === 'cleared') {
        unlockedWps.push(id);
      }
    });
    char.unlockedWaypoints = unlockedWps;
    char.clearedWaypoints = Array.from(this.worldMap.clearedWaypoints);
    char.lastPlayedAt = Date.now();

    this.accountSaveData.activeCharacterId = this.activeCharacterId;
    this.accountSaveData.updatedAt = Date.now();

    await CloudSaveManager.saveAccount(this.accountSaveData);
  }

  // Helper method: get clean display zone name
  private getZoneName(zoneId: string): string {
    const wp = this.worldMap.waypoints.get(zoneId);
    if (wp) return wp.name;
    if (zoneId === 'act1_stage1') return 'Oakhaven Town (Act 1)';
    if (zoneId === 'act2_stage1') return 'Port of Shadows (Act 2)';
    if (zoneId === 'act3_stage1') return 'Iron Bastion (Act 3)';
    return zoneId;
  }

  // Helper method: format timestamp to readable date
  private formatDate(timestamp: number): string {
    if (!timestamp) return 'Recent';
    const d = new Date(timestamp);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const hours = String(d.getHours()).padStart(2, '0');
    const mins = String(d.getMinutes()).padStart(2, '0');
    return `${day}/${month} ${hours}:${mins}`;
  }

  // -------------------------------------------------------------
  // ONLINE LOBBY SCREEN (CHAT ON LEFT, ROOMS ON RIGHT)
  // -------------------------------------------------------------
  public drawLobbyScreen(): void {
    // 0. Dark void backdrop
    this.ctx.fillStyle = '#0a0a0f';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    const bgTex = this.textures.get('loading_bg_act1');
    if (bgTex) {
      this.ctx.save();
      this.ctx.globalAlpha = 0.15;
      this.ctx.drawImage(bgTex, 0, 0, this.canvas.width, this.canvas.height);
      this.ctx.restore();
    }

    const startY = 30;
    const modalX = 40;
    const modalW = this.canvas.width - 80;
    const modalH = this.canvas.height - 60;

    // Single unified ornate frame
    this.draw9Slice('mainPanel9-Slice', modalX, startY, modalW, modalH);

    // 1. Header: Title & Back Button
    this.ctx.textAlign = 'left';
    this.ctx.font = this.getFont(14);
    this.ctx.fillStyle = '#fef08a';
    this.ctx.fillText('LOBBY', modalX + 32, startY + 44);

    // BACK Button [TOP-RIGHT]
    const backBtnW = 110;
    const backBtnH = 32;
    const backBtnX = modalX + modalW - backBtnW - 32;
    const backBtnY = startY + 24;
    const isBackHover = this.mouseX >= backBtnX && this.mouseX <= backBtnX + backBtnW && this.mouseY >= backBtnY && this.mouseY <= backBtnY + backBtnH;
    this.draw9Slice(isBackHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', backBtnX, backBtnY, backBtnW, backBtnH);
    this.ctx.textAlign = 'center';
    this.ctx.font = this.getFont(8);
    this.ctx.fillStyle = isBackHover ? '#f87171' : '#cbd5e1';
    this.ctx.fillText('BACK', backBtnX + backBtnW / 2, backBtnY + 21);

    // Top Header Divider
    this.drawOrnateSprite('dividerMiddle', modalX + 24, startY + 66, modalW - 48, 8);

    // =========================================================================
    // 2-COLUMN SPLIT LAYOUT:
    // LEFT: GLOBAL CHAT (58% width)
    // RIGHT: ROOMS & HOSTING (42% width)
    // =========================================================================
    const contentY = startY + 84;
    const contentH = modalH - 106;
    const colGap = 24;
    const leftColW = Math.floor((modalW - 64 - colGap) * 0.58);
    const rightColW = (modalW - 64 - colGap) - leftColW;
    const leftColX = modalX + 32;
    const rightColX = leftColX + leftColW + colGap;

    // -------------------------------------------------------------
    // LEFT COLUMN: GLOBAL CHAT
    // -------------------------------------------------------------
    this.ctx.textAlign = 'left';
    this.ctx.font = this.getFont(10);
    this.ctx.fillStyle = '#fef08a';
    this.ctx.fillText('GLOBAL CHAT', leftColX, contentY + 16);

    const chatBoxY = contentY + 28;
    const chatInputH = 38;
    const chatLogH = contentH - 28 - chatInputH - 12;

    // Chat Log Frame
    this.draw9Slice('panelFrame9-Slice', leftColX, chatBoxY, leftColW, chatLogH);
    this.ctx.fillStyle = '#060608';
    this.ctx.fillRect(leftColX + 4, chatBoxY + 4, leftColW - 8, chatLogH - 8);

    // Render Chat Messages (Latest on bottom, no timestamp)
    const maxVisibleMessages = Math.floor((chatLogH - 24) / 22);
    const visibleMessages = this.lobbyChatMessages.slice(-maxVisibleMessages);
    let msgY = chatBoxY + 24;

    for (const msg of visibleMessages) {
      this.ctx.font = this.getFont(7);
      this.ctx.fillStyle = msg.color || '#fef08a';
      this.ctx.fillText(`${msg.sender}:`, leftColX + 16, msgY);

      const senderWidth = this.ctx.measureText(`${msg.sender}:`).width;
      this.ctx.fillStyle = '#e2e8f0';
      this.ctx.fillText(msg.text, leftColX + 22 + senderWidth, msgY);

      msgY += 22;
    }

    // Chat Input Box & Send Button
    const chatInputY = chatBoxY + chatLogH + 10;
    const sendBtnW = 90;
    const chatInputW = leftColW - sendBtnW - 10;

    this.draw9Slice('buttonPressed9-Slice', leftColX, chatInputY, chatInputW, chatInputH);
    this.ctx.fillStyle = '#0b0c10';
    this.ctx.fillRect(leftColX + 4, chatInputY + 4, chatInputW - 8, chatInputH - 8);

    this.ctx.font = this.getFont(8);
    this.ctx.fillStyle = this.lobbyChatInput ? '#ffffff' : '#475569';
    const cursor = (Math.floor(Date.now() / 500) % 2 === 0) ? '|' : '';
    const chatDisplayText = this.lobbyChatInput || 'Click here or press Enter to chat...';
    this.ctx.fillText(chatDisplayText + (this.lobbyChatInput ? cursor : ''), leftColX + 14, chatInputY + 24);

    // SEND BUTTON
    const sendBtnX = leftColX + chatInputW + 10;
    const isSendHover = this.mouseX >= sendBtnX && this.mouseX <= sendBtnX + sendBtnW && this.mouseY >= chatInputY && this.mouseY <= chatInputY + chatInputH;
    this.draw9Slice(isSendHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', sendBtnX, chatInputY, sendBtnW, chatInputH);
    this.ctx.textAlign = 'center';
    this.ctx.font = this.getFont(8);
    this.ctx.fillStyle = isSendHover ? '#fef08a' : '#ffffff';
    this.ctx.fillText('SEND', sendBtnX + sendBtnW / 2, chatInputY + 24);

    // -------------------------------------------------------------
    // RIGHT COLUMN: ROOMS
    // -------------------------------------------------------------
    this.ctx.textAlign = 'center';
    this.ctx.font = this.getFont(10);
    this.ctx.fillStyle = '#fef08a';
    this.ctx.fillText('ROOMS', rightColX + rightColW / 2, contentY + 16);
    this.ctx.textAlign = 'left';

    // Rooms List Container
    const roomsListY = contentY + 28;
    const roomsActionH = 32;
    const roomsListH = contentH - 28 - roomsActionH - 12;

    this.draw9Slice('panelFrame9-Slice', rightColX, roomsListY, rightColW, roomsListH);
    this.ctx.fillStyle = '#060608';
    this.ctx.fillRect(rightColX + 4, roomsListY + 4, rightColW - 8, roomsListH - 8);

    // Render Room Cards
    let roomY = roomsListY + 10;
    const roomCardH = 50;

    if (this.lobbyRooms.length === 0) {
      this.ctx.textAlign = 'center';
      this.ctx.font = this.getFont(8);
      this.ctx.fillStyle = '#64748b';
      this.ctx.fillText('No open rooms found. Create one below!', rightColX + rightColW / 2, roomsListY + 80);
    } else {
      for (const room of this.lobbyRooms) {
        const isSelected = this.lobbySelectedRoomId === room.id;
        const isHover = this.mouseX >= rightColX + 8 && this.mouseX <= rightColX + rightColW - 8 && this.mouseY >= roomY && this.mouseY <= roomY + roomCardH;

        this.draw9Slice(isSelected ? 'buttonPressed9-Slice' : (isHover ? 'buttonHovered9-Slice' : 'panelFrame9-Slice'), rightColX + 8, roomY, rightColW - 16, roomCardH);

        this.ctx.textAlign = 'left';
        this.ctx.font = this.getFont(8);
        this.ctx.fillStyle = isSelected ? '#fef08a' : '#ffffff';
        this.ctx.fillText(room.name, rightColX + 22, roomY + 21);

        this.ctx.font = this.getFont(7);
        this.ctx.fillStyle = '#94a3b8';
        const lockText = room.hasPassword ? ' • [LOCKED]' : '';
        this.ctx.fillText(`Host: ${room.host} • Act ${room.act}${lockText}`, rightColX + 22, roomY + 38);

        // Player count badge [X/4]
        const isFull = room.players >= room.maxPlayers;
        this.ctx.textAlign = 'right';
        this.ctx.font = this.getFont(8);
        this.ctx.fillStyle = isFull ? '#ef4444' : '#4ade80';
        this.ctx.fillText(`[${room.players}/${room.maxPlayers}]`, rightColX + rightColW - 24, roomY + 30);

        roomY += roomCardH + 6;
      }
    }

    // Bottom Action Buttons: [REFRESH], [CREATE ROOM], [JOIN ROOM] (Moved to bottom right, compact)
    const actionBtnY = roomsListY + roomsListH + 10;
    const refreshBtnW = 90;
    const createBtnW = 120;
    const joinBtnW = 110;
    const btnGap = 8;
    const totalButtonsW = refreshBtnW + createBtnW + joinBtnW + btnGap * 2;
    const refreshBtnX = rightColX + rightColW - totalButtonsW;
    const createRoomBtnX = refreshBtnX + refreshBtnW + btnGap;
    const joinRoomBtnX = createRoomBtnX + createBtnW + btnGap;

    // 1. REFRESH Button
    const isRefreshHover = this.mouseX >= refreshBtnX && this.mouseX <= refreshBtnX + refreshBtnW && this.mouseY >= actionBtnY && this.mouseY <= actionBtnY + roomsActionH;
    this.draw9Slice(isRefreshHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', refreshBtnX, actionBtnY, refreshBtnW, roomsActionH);
    this.ctx.textAlign = 'center';
    this.ctx.font = this.getFont(7);
    this.ctx.fillStyle = isRefreshHover ? '#fef08a' : '#cbd5e1';
    this.ctx.fillText('REFRESH', refreshBtnX + refreshBtnW / 2, actionBtnY + 21);

    // 2. CREATE ROOM Button
    const isCreateHover = this.mouseX >= createRoomBtnX && this.mouseX <= createRoomBtnX + createBtnW && this.mouseY >= actionBtnY && this.mouseY <= actionBtnY + roomsActionH;
    this.draw9Slice(isCreateHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', createRoomBtnX, actionBtnY, createBtnW, roomsActionH);
    this.ctx.textAlign = 'center';
    this.ctx.font = this.getFont(7);
    this.ctx.fillStyle = isCreateHover ? '#fef08a' : '#38bdf8';
    this.ctx.fillText('CREATE ROOM', createRoomBtnX + createBtnW / 2, actionBtnY + 21);

    // 3. JOIN ROOM Button
    const canJoin = !!this.lobbySelectedRoomId;
    const isJoinHover = canJoin && this.mouseX >= joinRoomBtnX && this.mouseX <= joinRoomBtnX + joinBtnW && this.mouseY >= actionBtnY && this.mouseY <= actionBtnY + roomsActionH;
    this.draw9Slice(isJoinHover ? 'buttonHovered9-Slice' : (canJoin ? 'buttonNormal9-Slice' : 'buttonPressed9-Slice'), joinRoomBtnX, actionBtnY, joinBtnW, roomsActionH);
    this.ctx.fillStyle = canJoin ? (isJoinHover ? '#fef08a' : '#4ade80') : '#64748b';
    this.ctx.fillText('JOIN ROOM', joinRoomBtnX + joinBtnW / 2, actionBtnY + 21);

    // Status Feedback
    if (this.lobbyStatusMessage) {
      this.ctx.textAlign = 'left';
      this.ctx.font = this.getFont(7);
      this.ctx.fillStyle = this.lobbyStatusColor;
      this.ctx.fillText(this.lobbyStatusMessage, rightColX, actionBtnY + 21);
    }
    this.ctx.textAlign = 'left';

    // ---------------------------------------------------------
    // CREATE ROOM MODAL (Overlay)
    // ---------------------------------------------------------
    if (this.lobbyCreateModalOpen) {
      this.drawCreateRoomModal();
    }

    // ---------------------------------------------------------
    // JOIN ROOM PASSWORD MODAL (Overlay)
    // ---------------------------------------------------------
    if (this.lobbyJoinPasswordModalOpen) {
      this.drawJoinPasswordModal();
    }
  }

  // -------------------------------------------------------------
  // DRAW CREATE ROOM MODAL
  // -------------------------------------------------------------
  private drawCreateRoomModal(): void {
    const overlayW = this.canvas.width;
    const overlayH = this.canvas.height;

    // Dark backdrop
    this.ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
    this.ctx.fillRect(0, 0, overlayW, overlayH);

    // Modal Box (380px wide x 330px high)
    const modalW = 380;
    const modalH = 320;
    const modalX = Math.round((overlayW - modalW) / 2);
    const modalY = Math.round((overlayH - modalH) / 2);

    this.draw9Slice('panel9-Slice', modalX, modalY, modalW, modalH);

    // Modal Title
    this.ctx.textAlign = 'center';
    this.ctx.font = this.getFont(10);
    this.ctx.fillStyle = '#fef08a';
    this.ctx.fillText('CREATE ROOM', modalX + modalW / 2, modalY + 28);

    // Field 1: Room Name
    const fieldX = modalX + 24;
    const fieldW = modalW - 48;
    const nameY = modalY + 54;

    this.ctx.textAlign = 'left';
    this.ctx.font = this.getFont(7);
    this.ctx.fillStyle = '#94a3b8';
    this.ctx.fillText('ROOM NAME:', fieldX, nameY);

    const inputH = 30;
    const nameInputY = nameY + 6;
    this.draw9Slice('buttonPressed9-Slice', fieldX, nameInputY, fieldW, inputH);

    const displayName = this.lobbyCreateRoomName || 'Enter room name...';
    const isNameFocused = this.lobbyCreateFocusedField === 'name';
    const nameCursor = isNameFocused && Math.floor(Date.now() / 400) % 2 === 0 ? '_' : '';

    this.ctx.font = this.getFont(7);
    this.ctx.fillStyle = this.lobbyCreateRoomName ? '#f8fafc' : '#64748b';
    this.ctx.fillText(`${displayName}${nameCursor}`, fieldX + 10, nameInputY + 19);

    // Field 2: Password (Optional)
    const passY = nameInputY + inputH + 12;
    this.ctx.fillStyle = '#94a3b8';
    this.ctx.fillText('PASSWORD (LEAVE BLANK FOR PUBLIC):', fieldX, passY);

    const passInputY = passY + 6;
    this.draw9Slice('buttonPressed9-Slice', fieldX, passInputY, fieldW, inputH);

    const isPassFocused = this.lobbyCreateFocusedField === 'password';
    const passCursor = isPassFocused && Math.floor(Date.now() / 400) % 2 === 0 ? '_' : '';
    const displayPass = this.lobbyCreatePassword ? '•'.repeat(this.lobbyCreatePassword.length) : 'No password (Open room)';

    this.ctx.fillStyle = this.lobbyCreatePassword ? '#f8fafc' : '#64748b';
    this.ctx.fillText(`${displayPass}${passCursor}`, fieldX + 10, passInputY + 19);

    // Field 3: Starting Act Selector (Filtered by character's cleared progression)
    const actY = passInputY + inputH + 12;
    this.ctx.fillStyle = '#94a3b8';
    this.ctx.fillText('STARTING ACT:', fieldX, actY);

    const actBtnsY = actY + 6;
    const actBtnH = 28;

    // Check unlocked acts for current character
    const isAct2Unlocked = this.worldMap.clearedWaypoints.has('act1_stage8') || this.worldMap.clearedWaypoints.has('act2_stage1');
    const isAct3Unlocked = isAct2Unlocked && (this.worldMap.clearedWaypoints.has('act2_stage8') || this.worldMap.clearedWaypoints.has('act3_stage1'));
    const maxUnlockedAct = isAct3Unlocked ? 3 : (isAct2Unlocked ? 2 : 1);

    const actBtnW = Math.round((fieldW - (maxUnlockedAct - 1) * 8) / maxUnlockedAct);

    for (let act = 1; act <= maxUnlockedAct; act++) {
      const btnX = fieldX + (act - 1) * (actBtnW + 8);
      const isSelected = this.lobbyCreateAct === act;
      const isHover = this.mouseX >= btnX && this.mouseX <= btnX + actBtnW && this.mouseY >= actBtnsY && this.mouseY <= actBtnsY + actBtnH;

      this.draw9Slice(isSelected ? 'buttonHovered9-Slice' : (isHover ? 'buttonNormal9-Slice' : 'buttonPressed9-Slice'), btnX, actBtnsY, actBtnW, actBtnH);
      this.ctx.textAlign = 'center';
      this.ctx.font = this.getFont(7);
      this.ctx.fillStyle = isSelected ? '#fef08a' : (isHover ? '#ffffff' : '#94a3b8');
      this.ctx.fillText(`ACT ${act}`, btnX + actBtnW / 2, actBtnsY + 18);
    }

    // Bottom Action Buttons: [CANCEL] and [CONFIRM]
    const bottomBtnY = modalY + modalH - 44;
    const cancelW = 100;
    const confirmW = 130;
    const cancelX = modalX + 24;
    const confirmX = modalX + modalW - confirmW - 24;
    const btnH = 32;

    // CANCEL
    const isCancelHover = this.mouseX >= cancelX && this.mouseX <= cancelX + cancelW && this.mouseY >= bottomBtnY && this.mouseY <= bottomBtnY + btnH;
    this.draw9Slice(isCancelHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', cancelX, bottomBtnY, cancelW, btnH);
    this.ctx.textAlign = 'center';
    this.ctx.font = this.getFont(7);
    this.ctx.fillStyle = isCancelHover ? '#fef08a' : '#cbd5e1';
    this.ctx.fillText('CANCEL', cancelX + cancelW / 2, bottomBtnY + 20);

    // CONFIRM
    const isConfirmHover = this.mouseX >= confirmX && this.mouseX <= confirmX + confirmW && this.mouseY >= bottomBtnY && this.mouseY <= bottomBtnY + btnH;
    this.draw9Slice(isConfirmHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', confirmX, bottomBtnY, confirmW, btnH);
    this.ctx.fillStyle = isConfirmHover ? '#fef08a' : '#4ade80';
    this.ctx.fillText('CONFIRM', confirmX + confirmW / 2, bottomBtnY + 20);
    this.ctx.textAlign = 'left';
  }

  // -------------------------------------------------------------
  // DRAW JOIN PASSWORD PROMPT MODAL
  // -------------------------------------------------------------
  private drawJoinPasswordModal(): void {
    const overlayW = this.canvas.width;
    const overlayH = this.canvas.height;

    // Dark backdrop
    this.ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
    this.ctx.fillRect(0, 0, overlayW, overlayH);

    // Modal Box (340px wide x 190px high)
    const modalW = 340;
    const modalH = 190;
    const modalX = Math.round((overlayW - modalW) / 2);
    const modalY = Math.round((overlayH - modalH) / 2);

    this.draw9Slice('panel9-Slice', modalX, modalY, modalW, modalH);

    // Title
    this.ctx.textAlign = 'center';
    this.ctx.font = this.getFont(9);
    this.ctx.fillStyle = '#fef08a';
    this.ctx.fillText('PRIVATE ROOM', modalX + modalW / 2, modalY + 28);

    const fieldX = modalX + 24;
    const fieldW = modalW - 48;
    const passY = modalY + 50;

    this.ctx.textAlign = 'left';
    this.ctx.font = this.getFont(7);
    this.ctx.fillStyle = '#94a3b8';
    this.ctx.fillText('ENTER ROOM PASSWORD:', fieldX, passY);

    const inputH = 30;
    const passInputY = passY + 6;
    this.draw9Slice('buttonPressed9-Slice', fieldX, passInputY, fieldW, inputH);

    const passCursor = Math.floor(Date.now() / 400) % 2 === 0 ? '_' : '';
    const displayPass = this.lobbyJoinPasswordInput ? '•'.repeat(this.lobbyJoinPasswordInput.length) : 'Type password...';

    this.ctx.fillStyle = this.lobbyJoinPasswordInput ? '#f8fafc' : '#64748b';
    this.ctx.fillText(`${displayPass}${passCursor}`, fieldX + 10, passInputY + 19);

    // Bottom Action Buttons: [CANCEL] and [JOIN]
    const bottomBtnY = modalY + modalH - 44;
    const cancelW = 90;
    const joinW = 110;
    const cancelX = modalX + 24;
    const joinX = modalX + modalW - joinW - 24;
    const btnH = 30;

    // CANCEL
    const isCancelHover = this.mouseX >= cancelX && this.mouseX <= cancelX + cancelW && this.mouseY >= bottomBtnY && this.mouseY <= bottomBtnY + btnH;
    this.draw9Slice(isCancelHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', cancelX, bottomBtnY, cancelW, btnH);
    this.ctx.textAlign = 'center';
    this.ctx.font = this.getFont(7);
    this.ctx.fillStyle = isCancelHover ? '#fef08a' : '#cbd5e1';
    this.ctx.fillText('CANCEL', cancelX + cancelW / 2, bottomBtnY + 19);

    // JOIN
    const isJoinHover = this.mouseX >= joinX && this.mouseX <= joinX + joinW && this.mouseY >= bottomBtnY && this.mouseY <= bottomBtnY + btnH;
    this.draw9Slice(isJoinHover ? 'buttonHovered9-Slice' : 'buttonNormal9-Slice', joinX, bottomBtnY, joinW, btnH);
    this.ctx.fillStyle = isJoinHover ? '#fef08a' : '#4ade80';
    this.ctx.fillText('JOIN', joinX + joinW / 2, bottomBtnY + 19);
    this.ctx.textAlign = 'left';
  }

  // -------------------------------------------------------------
  // LOBBY CLICK HANDLER
  // -------------------------------------------------------------
  public handleLobbyClick(mx: number, my: number): void {
    // If Create Room Modal is open, intercept clicks
    if (this.lobbyCreateModalOpen) {
      const overlayW = this.canvas.width;
      const overlayH = this.canvas.height;
      const modalW = 380;
      const modalH = 320;
      const modalX = Math.round((overlayW - modalW) / 2);
      const modalY = Math.round((overlayH - modalH) / 2);

      // Field 1: Room Name Input
      const fieldX = modalX + 24;
      const fieldW = modalW - 48;
      const nameY = modalY + 54;
      const inputH = 30;
      const nameInputY = nameY + 6;
      if (mx >= fieldX && mx <= fieldX + fieldW && my >= nameInputY && my <= nameInputY + inputH) {
        audio.play('ui_click', 0.5);
        this.lobbyCreateFocusedField = 'name';
        return;
      }

      // Field 2: Room Password Input
      const passY = nameInputY + inputH + 12;
      const passInputY = passY + 6;
      if (mx >= fieldX && mx <= fieldX + fieldW && my >= passInputY && my <= passInputY + inputH) {
        audio.play('ui_click', 0.5);
        this.lobbyCreateFocusedField = 'password';
        return;
      }

      // Field 3: Starting Act Selector (Filtered by character's cleared progression)
      const actY = passInputY + inputH + 12;
      const actBtnsY = actY + 6;
      const actBtnH = 28;

      const isAct2Unlocked = this.worldMap.clearedWaypoints.has('act1_stage8') || this.worldMap.clearedWaypoints.has('act2_stage1');
      const isAct3Unlocked = isAct2Unlocked && (this.worldMap.clearedWaypoints.has('act2_stage8') || this.worldMap.clearedWaypoints.has('act3_stage1'));
      const maxUnlockedAct = isAct3Unlocked ? 3 : (isAct2Unlocked ? 2 : 1);

      const actBtnW = Math.round((fieldW - (maxUnlockedAct - 1) * 8) / maxUnlockedAct);

      for (let act = 1; act <= maxUnlockedAct; act++) {
        const btnX = fieldX + (act - 1) * (actBtnW + 8);
        if (mx >= btnX && mx <= btnX + actBtnW && my >= actBtnsY && my <= actBtnsY + actBtnH) {
          audio.play('ui_click', 0.6);
          this.lobbyCreateAct = act;
          return;
        }
      }

      // Bottom Action Buttons: [CANCEL] and [CONFIRM]
      const bottomBtnY = modalY + modalH - 44;
      const cancelW = 100;
      const confirmW = 130;
      const cancelX = modalX + 24;
      const confirmX = modalX + modalW - confirmW - 24;
      const btnH = 32;

      // Cancel Button
      if (mx >= cancelX && mx <= cancelX + cancelW && my >= bottomBtnY && my <= bottomBtnY + btnH) {
        audio.play('ui_click', 0.6);
        this.lobbyCreateModalOpen = false;
        return;
      }

      // Confirm Button
      if (mx >= confirmX && mx <= confirmX + confirmW && my >= bottomBtnY && my <= bottomBtnY + btnH) {
        audio.play('ui_click', 0.6);
        this.confirmCreateRoom();
        return;
      }

      // Click outside modal closes it
      if (mx < modalX || mx > modalX + modalW || my < modalY || my > modalY + modalH) {
        this.lobbyCreateModalOpen = false;
        return;
      }
      return;
    }

    // If Join Room Password Modal is open, intercept clicks
    if (this.lobbyJoinPasswordModalOpen) {
      const overlayW = this.canvas.width;
      const overlayH = this.canvas.height;
      const modalW = 340;
      const modalH = 190;
      const modalX = Math.round((overlayW - modalW) / 2);
      const modalY = Math.round((overlayH - modalH) / 2);

      const bottomBtnY = modalY + modalH - 44;
      const cancelW = 90;
      const joinW = 110;
      const cancelX = modalX + 24;
      const joinX = modalX + modalW - joinW - 24;
      const btnH = 30;

      // Cancel
      if (mx >= cancelX && mx <= cancelX + cancelW && my >= bottomBtnY && my <= bottomBtnY + btnH) {
        audio.play('ui_click', 0.6);
        this.lobbyJoinPasswordModalOpen = false;
        this.lobbyTargetJoinRoom = null;
        return;
      }

      // Join
      if (mx >= joinX && mx <= joinX + joinW && my >= bottomBtnY && my <= bottomBtnY + btnH) {
        audio.play('ui_click', 0.6);
        this.confirmJoinRoomWithPassword();
        return;
      }

      if (mx < modalX || mx > modalX + modalW || my < modalY || my > modalY + modalH) {
        this.lobbyJoinPasswordModalOpen = false;
        this.lobbyTargetJoinRoom = null;
        return;
      }
      return;
    }

    const startY = 30;
    const modalX = 40;
    const modalW = this.canvas.width - 80;
    const modalH = this.canvas.height - 60;

    // 1. Back Button
    const backBtnW = 120;
    const backBtnH = 34;
    const backBtnX = modalX + modalW - backBtnW - 32;
    const backBtnY = startY + 28;
    if (mx >= backBtnX && mx <= backBtnX + backBtnW && my >= backBtnY && my <= backBtnY + backBtnH) {
      audio.play('ui_click', 0.6);
      LobbyNetworkManager.getInstance().leaveLobby();
      this.startLoadingTransition({
        duration: 1.0,
        targetView: 'character_select'
      });
      return;
    }

    const contentY = startY + 98;
    const contentH = modalH - 120;
    const colGap = 24;
    const leftColW = Math.floor((modalW - 64 - colGap) * 0.58);
    const rightColW = (modalW - 64 - colGap) - leftColW;
    const leftColX = modalX + 32;
    const rightColX = leftColX + leftColW + colGap;

    // 2. Chat Send Button
    const chatBoxY = contentY + 28;
    const chatInputH = 42;
    const chatLogH = contentH - 28 - chatInputH - 12;
    const chatInputY = chatBoxY + chatLogH + 10;
    const sendBtnW = 100;
    const chatInputW = leftColW - sendBtnW - 10;
    const sendBtnX = leftColX + chatInputW + 10;

    if (mx >= sendBtnX && mx <= sendBtnX + sendBtnW && my >= chatInputY && my <= chatInputY + chatInputH) {
      this.sendLobbyChatMessage();
      return;
    }

    // 3. Rooms List Selection
    const roomsListY = contentY + 28;
    const roomCardH = 50;
    let rY = roomsListY + 10;
    for (const room of this.lobbyRooms) {
      if (mx >= rightColX + 8 && mx <= rightColX + rightColW - 8 && my >= rY && my <= rY + roomCardH) {
        audio.play('ui_click', 0.6);
        this.lobbySelectedRoomId = room.id;
        return;
      }
      rY += roomCardH + 6;
    }

    // 4. Bottom Action Buttons: [REFRESH], [CREATE ROOM], [JOIN ROOM]
    const roomsActionH = 32;
    const roomsListH = contentH - 28 - roomsActionH - 12;
    const actionBtnY = roomsListY + roomsListH + 10;
    const refreshBtnW = 90;
    const createBtnW = 120;
    const joinBtnW = 110;
    const btnGap = 8;
    const totalButtonsW = refreshBtnW + createBtnW + joinBtnW + btnGap * 2;
    const refreshBtnX = rightColX + rightColW - totalButtonsW;
    const createRoomBtnX = refreshBtnX + refreshBtnW + btnGap;
    const joinRoomBtnX = createRoomBtnX + createBtnW + btnGap;

    // REFRESH
    if (mx >= refreshBtnX && mx <= refreshBtnX + refreshBtnW && my >= actionBtnY && my <= actionBtnY + roomsActionH) {
      audio.play('ui_click', 0.6);
      this.lobbyStatusMessage = 'Refreshing rooms...';
      this.lobbyStatusColor = '#67e8f9';
      setTimeout(() => {
        this.lobbyStatusMessage = 'Rooms refreshed.';
        this.lobbyStatusColor = '#4ade80';
      }, 400);
      return;
    }

    // CREATE ROOM (Opens configuration modal)
    if (mx >= createRoomBtnX && mx <= createRoomBtnX + createBtnW && my >= actionBtnY && my <= actionBtnY + roomsActionH) {
      audio.play('ui_click', 0.6);
      const activeChar = this.accountSaveData?.characters.find(c => c.id === this.activeCharacterId);
      const hostName = activeChar?.name || 'Hero';
      this.lobbyCreateRoomName = `${hostName}'s Party`;
      this.lobbyCreatePassword = '';
      this.lobbyCreateAct = 1;
      this.lobbyCreateFocusedField = 'name';
      this.lobbyCreateModalOpen = true;
      return;
    }

    // JOIN ROOM
    if (this.lobbySelectedRoomId && mx >= joinRoomBtnX && mx <= joinRoomBtnX + joinBtnW && my >= actionBtnY && my <= actionBtnY + roomsActionH) {
      const room = this.lobbyRooms.find(r => r.id === this.lobbySelectedRoomId);
      if (room) {
        if (room.players >= room.maxPlayers) {
          audio.play('ui_reject', 0.8);
          this.lobbyStatusMessage = 'Room is full (4/4)!';
          this.lobbyStatusColor = '#ef4444';
          return;
        }

        // If room is password protected, prompt password modal
        if (room.hasPassword) {
          audio.play('ui_click', 0.6);
          this.lobbyTargetJoinRoom = room;
          this.lobbyJoinPasswordInput = '';
          this.lobbyJoinPasswordModalOpen = true;
          return;
        }

        // Public room: enter immediately
        this.executeJoinRoom(room);
      }
    }
  }

  // -------------------------------------------------------------
  // SEND LOBBY CHAT MESSAGE
  // -------------------------------------------------------------
  public sendLobbyChatMessage(): void {
    const text = this.lobbyChatInput.trim();
    if (!text) return;

    const activeChar = this.accountSaveData?.characters.find(c => c.id === this.activeCharacterId);
    const sender = activeChar?.name || this.authenticatedUser?.email?.split('@')[0] || 'Player';

    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const newMsg: LobbyChatMessage = {
      sender,
      text,
      time,
      color: '#cbd5e1'
    };

    // Add locally immediately
    this.lobbyChatMessages.push(newMsg);
    if (this.lobbyChatMessages.length > 60) {
      this.lobbyChatMessages.shift();
    }

    // Broadcast in real-time to other players in the Lobby
    LobbyNetworkManager.getInstance().sendChatMessage(newMsg);

    this.lobbyChatInput = '';
    audio.play('ui_click', 0.4);
  }

  // -------------------------------------------------------------
  // CONFIRM CREATE ROOM (From Modal)
  // -------------------------------------------------------------
  public async confirmCreateRoom(): Promise<void> {
    const activeChar = this.accountSaveData?.characters.find(c => c.id === this.activeCharacterId);
    const hostName = activeChar?.name || 'Hero';
    const userId = this.authenticatedUser?.id || CloudSaveManager.getOrCreateUserId();
    const finalRoomName = this.lobbyCreateRoomName.trim() || `${hostName}'s Party`;
    const finalPassword = this.lobbyCreatePassword.trim();

    const newRoom: LobbyRoom = {
      id: `room_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: finalRoomName,
      host: hostName,
      hostId: userId,
      act: this.lobbyCreateAct,
      players: 1,
      maxPlayers: this.lobbyCreateMaxPlayers,
      hasPassword: finalPassword.length > 0,
      password: finalPassword || undefined,
      updatedAt: Date.now()
    };

    // Track room via Presence so it exists as long as Host is in lobby
    await LobbyNetworkManager.getInstance().createOrUpdateRoom(newRoom);

    // Initialize Host WebRTC P2P session
    MultiplayerP2PManager.getInstance().initSession(newRoom.id, userId, true, userId);

    // Keep locally in list immediately
    if (!this.lobbyRooms.some(r => r.id === newRoom.id)) {
      this.lobbyRooms.push(newRoom);
    }
    this.lobbySelectedRoomId = newRoom.id;
    this.lobbyCreateModalOpen = false;
    audio.play('ui_click', 0.8);

    // Host enters the realm directly upon creating the room
    const startZone = newRoom.act === 2 ? 'act2_stage1' : (newRoom.act === 3 ? 'act3_stage1' : 'act1_stage1');
    this.startLoadingTransition({
      duration: 1.5,
      targetView: 'game',
      pendingZoneId: startZone
    });
  }

  // -------------------------------------------------------------
  // EXECUTE JOIN ROOM
  // -------------------------------------------------------------
  public executeJoinRoom(room: LobbyRoom): void {
    audio.play('ui_click', 0.6);
    room.players++;
    this.lobbyStatusMessage = `Connecting to ${room.name}...`;
    this.lobbyStatusColor = '#4ade80';

    // Connect WebRTC P2P DataChannel as client targeting the Host ID
    const userId = this.authenticatedUser?.id || CloudSaveManager.getOrCreateUserId();
    MultiplayerP2PManager.getInstance().initSession(room.id, userId, false, room.hostId);

    // Transition from Lobby to the game realm
    const startZone = room.act === 2 ? 'act2_stage1' : (room.act === 3 ? 'act3_stage1' : 'act1_stage1');
    this.startLoadingTransition({
      duration: 1.5,
      targetView: 'game',
      pendingZoneId: startZone
    });
  }

  // -------------------------------------------------------------
  // CONFIRM JOIN ROOM WITH PASSWORD
  // -------------------------------------------------------------
  public confirmJoinRoomWithPassword(): void {
    if (!this.lobbyTargetJoinRoom) return;

    if (this.lobbyTargetJoinRoom.password && this.lobbyJoinPasswordInput !== this.lobbyTargetJoinRoom.password) {
      audio.play('ui_reject', 0.8);
      this.lobbyStatusMessage = 'Incorrect room password!';
      this.lobbyStatusColor = '#ef4444';
      return;
    }

    const room = this.lobbyTargetJoinRoom;
    this.lobbyJoinPasswordModalOpen = false;
    this.lobbyTargetJoinRoom = null;
    this.lobbyJoinPasswordInput = '';
    this.executeJoinRoom(room);
  }
}


