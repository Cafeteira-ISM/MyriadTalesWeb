/**
 * SkillDatabase.ts - Myriad Tales Web
 * Authoritative Database for all 32 Active Skills across the 4 Classes.
 * Strictly enforces float precision, deterministic projectiles, explicit targeting shapes,
 * status ailments, and rendering layer instructions (renderAbovePlayer, clone flags).
 */

export type DamageType = 'PHYSICAL' | 'FIRE' | 'COLD' | 'LIGHTNING' | 'CHAOS';

export type TargetingShape = 
  | 'line_linear'        // Straight ballistic / piercing projectile
  | 'cone_directional'   // Directional forward cone arc
  | 'circle_ground'      // Targeted area on the floor at cursor
  | 'continuous_dot'     // Persistent ground hazard ticking over time
  | 'continuous_self'    // Persistent aura moving with the hero (e.g., Whirlwind)
  | 'continuous_beam'    // Channeled laser following cursor
  | 'summon_totem'       // Stationary ground turret or trap
  | 'summon_minion'      // Mobile autonomous minion / clone
  | 'pbaoe_self'         // Point-blank area of effect radiating from player
  | 'self_buff'          // Self enhancement aura / stance
  | 'target_unit';       // Single-target lock-on strike or chain origin

export interface ActiveSkillDefinition {
  id: string;
  name: string;
  shortName: string;
  className: 'warrior' | 'mage' | 'hunter' | 'rogue';
  damageType: DamageType;
  typeColor: string;
  targetShape: TargetingShape;
  
  // Float precision economy & cadence
  manaCost: number;
  cooldown: number; // in seconds
  castPoint: number; // wind-up time before hit in seconds
  multiplier: number; // percentage of base weapon damage (e.g. 180.0 = 180%)
  
  // Geometry & Hitbox ranges (pixels / radians)
  range: number;
  radius: number;
  coneAngle?: number; // for cone_directional in radians
  projectileSpeed?: number; // pixels per second
  pierceCount?: number;
  chainCount?: number;
  duration?: number; // for DoTs, buffs, summons in seconds
  tickRate?: number; // interval between damage pulses in seconds
  
  // Status Ailment & CC
  statusEffect: string;
  stunDuration?: number;
  slowPercent?: number;
  slowDuration?: number;
  freezeDuration?: number;
  dotDuration?: number;
  dotDamagePercent?: number; // per second
  knockbackDistance?: number;
  
  // Rendering layer rules
  renderAbovePlayer: boolean; // TRUE for Self Buff and Self AoE (draws OVER the player sprite)
  isRogueClone?: boolean;     // TRUE for Shadow Clone (instantiates duplicate Rogue model/sprite)
  spriteSheetPath: string;    // Relative path to 384x64 spritesheet
  frameCount: number;         // Standard 6 frames
  fps: number;
  
  descLines: string[];
  flavorLines: string[];
}

export const SKILL_DATABASE: Record<string, ActiveSkillDefinition[]> = {
  warrior: [
    {
      id: 'heavy_strike',
      name: 'HEAVY STRIKE',
      shortName: 'STRK',
      className: 'warrior',
      damageType: 'PHYSICAL',
      typeColor: '#f1f5f9',
      targetShape: 'target_unit',
      manaCost: 8.0,
      cooldown: 0.60,
      castPoint: 0.15,
      multiplier: 180.0,
      range: 48.0,  // 3 tiles
      radius: 32.0, // 2 tiles
      knockbackDistance: 16.0,
      stunDuration: 0.35,
      statusEffect: 'HEAVY IMPACT / MINI-STUN (0.35S)',
      renderAbovePlayer: false,
      spriteSheetPath: '/assets/skills/warrior/heavy_strike.png',
      frameCount: 6,
      fps: 12,
      descLines: [
        'Direct concentrated blow crushing target',
        'armor for 180.0% physical damage and',
        'briefly staggering light enemies.'
      ],
      flavorLines: [
        '"A merciless executioner\'s blow with',
        'the weight of whole mountain ranges."'
      ]
    },
    {
      id: 'cleave',
      name: 'CLEAVE',
      shortName: 'CLEV',
      className: 'warrior',
      damageType: 'PHYSICAL',
      typeColor: '#f1f5f9',
      targetShape: 'cone_directional',
      manaCost: 12.0,
      cooldown: 1.50,
      castPoint: 0.20,
      multiplier: 130.0,
      range: 48.0,  // 3 tiles
      radius: 48.0, // 3 tiles
      coneAngle: Math.PI, // 180 degrees
      dotDuration: 3.00,
      dotDamagePercent: 25.0,
      statusEffect: '180 DEG ARC / BLEED (3.00S)',
      renderAbovePlayer: false,
      spriteSheetPath: '/assets/skills/warrior/cleave.png',
      frameCount: 6,
      fps: 12,
      descLines: [
        'Sweeping horizontal slash slicing all',
        'foes in a 180 degree frontal arc for',
        '130.0% weapon physical damage with bleed.'
      ],
      flavorLines: [
        '"No shield holds against a clean arc',
        'carving through vanguard ranks."'
      ]
    },
    {
      id: 'leap_slam',
      name: 'LEAP SLAM',
      shortName: 'LEAP',
      className: 'warrior',
      damageType: 'PHYSICAL',
      typeColor: '#f1f5f9',
      targetShape: 'circle_ground',
      manaCost: 22.0,
      cooldown: 8.00,
      castPoint: 0.45,
      multiplier: 200.0,
      range: 208.0, // 13 tiles
      radius: 64.0, // 4 tiles
      knockbackDistance: 32.0,
      slowPercent: 40.0,
      slowDuration: 2.00,
      statusEffect: 'LEAP IMPACT (208PX) / SLOW',
      renderAbovePlayer: false,
      spriteSheetPath: '/assets/skills/warrior/leap_slam.png',
      frameCount: 6,
      fps: 12,
      descLines: [
        'Athletic leap crashing down at cursor',
        'coordinates dealing 200.0% physical damage,',
        'creating a shockwave and slowing foes.'
      ],
      flavorLines: [
        '"Descending like a meteoric hammer',
        'pulverizing earth and bone alike."'
      ]
    },
    {
      id: 'ground_slam',
      name: 'GROUND SLAM',
      shortName: 'SLAM',
      className: 'warrior',
      damageType: 'PHYSICAL',
      typeColor: '#f1f5f9',
      targetShape: 'cone_directional',
      manaCost: 20.0,
      cooldown: 5.50,
      castPoint: 0.30,
      multiplier: 220.0,
      range: 80.0,  // 5 tiles
      radius: 64.0, // 4 tiles
      coneAngle: Math.PI / 3, // 60 degrees
      stunDuration: 1.50,
      statusEffect: 'CONE STUN (1.50S)',
      renderAbovePlayer: false,
      spriteSheetPath: '/assets/skills/warrior/ground_slam.png',
      frameCount: 6,
      fps: 12,
      descLines: [
        'Heavy seismic impact in a forward cone',
        'dealing 220.0% physical damage and stunning',
        'enemies for 1.50 seconds.'
      ],
      flavorLines: [
        '"The earth itself shudders and fractures',
        'under the weight of absolute authority."'
      ]
    },
    {
      id: 'war_cry',
      name: 'WAR CRY',
      shortName: 'WCRY',
      className: 'warrior',
      damageType: 'PHYSICAL',
      typeColor: '#f1f5f9',
      targetShape: 'pbaoe_self',
      manaCost: 25.0,
      cooldown: 12.00,
      castPoint: 0.10,
      multiplier: 25.0,
      range: 0.0,
      radius: 80.0, // 5 tiles
      duration: 6.00,
      statusEffect: '+35.0% ARMOR / +25.0% PHYS',
      renderAbovePlayer: true,
      spriteSheetPath: '/assets/skills/warrior/war_cry.png',
      frameCount: 6,
      fps: 12,
      descLines: [
        'Ancestral battle roar granting +35.0% armor',
        'and +25.0% physical damage bonus to the',
        'hero for 6.00 seconds.'
      ],
      flavorLines: [
        '"A resounding roar that emboldens',
        'flesh and steels ancient bone."'
      ]
    },
    {
      id: 'whirlwind',
      name: 'WHIRLWIND',
      shortName: 'WHIRL',
      className: 'warrior',
      damageType: 'PHYSICAL',
      typeColor: '#f1f5f9',
      targetShape: 'continuous_self',
      manaCost: 15.0,
      cooldown: 3.00,
      castPoint: 0.10,
      multiplier: 140.0,
      range: 0.0,
      radius: 64.0, // 4 tiles
      duration: 2.00,
      tickRate: 0.33,
      statusEffect: 'RADIAL SLICE (64PX)',
      renderAbovePlayer: true,
      spriteSheetPath: '/assets/skills/warrior/whirlwind.png',
      frameCount: 6,
      fps: 12,
      descLines: [
        'Continuous spinning blade strike dealing',
        '140.0% physical area damage to all',
        'surrounding enemies in a 64px radius.'
      ],
      flavorLines: [
        '"Steel and fury shearing through the',
        'ranks of darkness."'
      ]
    },
    {
      id: 'iron_fortress',
      name: 'IRON FORTRESS',
      shortName: 'FORT',
      className: 'warrior',
      damageType: 'PHYSICAL',
      typeColor: '#f1f5f9',
      targetShape: 'self_buff',
      manaCost: 30.0,
      cooldown: 18.00,
      castPoint: 0.10,
      multiplier: 50.0,
      range: 0.0,
      radius: 0.0,
      duration: 4.00,
      statusEffect: '-50.0% DMG / +8.0% HP/S',
      renderAbovePlayer: true,
      spriteSheetPath: '/assets/skills/warrior/iron_fortress.png',
      frameCount: 6,
      fps: 12,
      descLines: [
        'Defensive fortress stance mitigating 50.0%',
        'of all damage taken and regenerating',
        '8.0% max HP per second for 4.00s.'
      ],
      flavorLines: [
        '"An unyielding wall of adamantine',
        'will that defies mortal limits."'
      ]
    },
    {
      id: 'earthquake',
      name: 'EARTHQUAKE',
      shortName: 'QUAK',
      className: 'warrior',
      damageType: 'PHYSICAL',
      typeColor: '#f1f5f9',
      targetShape: 'pbaoe_self',
      manaCost: 45.0,
      cooldown: 24.00,
      castPoint: 0.40,
      multiplier: 320.0,
      range: 0.0,
      radius: 96.0, // 6 tiles
      statusEffect: 'SEISMIC FISSURE (96PX)',
      renderAbovePlayer: true,
      spriteSheetPath: '/assets/skills/warrior/earthquake.png',
      frameCount: 6,
      fps: 12,
      descLines: [
        'Cataclysmic fracture sundering the floor',
        'into 3 cascading shockwaves for 320.0%',
        'devastating physical impact.'
      ],
      flavorLines: [
        '"The world itself recoils in terror',
        'as fault lines tear beneath their feet."'
      ]
    }
  ],

  mage: [
    {
      id: 'firebolt',
      name: 'FIREBOLT',
      shortName: 'FBOLT',
      className: 'mage',
      damageType: 'FIRE',
      typeColor: '#f97316',
      targetShape: 'line_linear',
      manaCost: 8.0,
      cooldown: 0.50,
      castPoint: 0.10,
      multiplier: 125.0,
      range: 352.0,  // 22 tiles
      radius: 16.0,  // 1 tile
      projectileSpeed: 480.0,
      dotDuration: 3.00,
      dotDamagePercent: 30.0,
      statusEffect: 'IGNITE / BURN (3.00S)',
      renderAbovePlayer: false,
      spriteSheetPath: '/assets/skills/mage/firebolt.png',
      frameCount: 6,
      fps: 12,
      descLines: [
        'Swift searing bolt of eldritch fire dealing',
        '125.0% fire damage with a lingering',
        'ignite burning foes for 3.00s.'
      ],
      flavorLines: [
        '"The spark of creation turned into a',
        'pointed instrument of conflagration."'
      ]
    },
    {
      id: 'frost_nova',
      name: 'FROST NOVA',
      shortName: 'NOVA',
      className: 'mage',
      damageType: 'COLD',
      typeColor: '#38bdf8',
      targetShape: 'pbaoe_self',
      manaCost: 18.0,
      cooldown: 4.00,
      castPoint: 0.10,
      multiplier: 120.0,
      range: 0.0,
      radius: 64.0, // 4 tiles
      freezeDuration: 2.00,
      slowPercent: 35.0,
      slowDuration: 2.50,
      statusEffect: 'FREEZE (2.00S) / 35.0% CHILL',
      renderAbovePlayer: true,
      spriteSheetPath: '/assets/skills/mage/frost_nova.png',
      frameCount: 6,
      fps: 12,
      descLines: [
        'Radial burst of arctic rime dealing 120.0%',
        'cold damage and freezing nearby foes for',
        '2.00 seconds with 35.0% chill slow.'
      ],
      flavorLines: [
        '"Absolute cold halts blood and pulse',
        'in brittle frozen veins."'
      ]
    },
    {
      id: 'blink',
      name: 'BLINK',
      shortName: 'BLNK',
      className: 'mage',
      damageType: 'CHAOS',
      typeColor: '#c084fc',
      targetShape: 'circle_ground',
      manaCost: 15.0,
      cooldown: 6.00,
      castPoint: 0.05,
      multiplier: 0.0,
      range: 208.0, // 13 tiles
      radius: 32.0, // 2 tiles
      statusEffect: 'INSTANT TELEPORT (208PX)',
      renderAbovePlayer: true,
      spriteSheetPath: '/assets/skills/mage/blink.png',
      frameCount: 6,
      fps: 12,
      descLines: [
        'Fold space instantly repositioning hero',
        'to cursor position up to 208px away,',
        'evading monster traps and projectiles.'
      ],
      flavorLines: [
        '"A rift in the curtain of reality,',
        'leaving only ozone behind."'
      ]
    },
    {
      id: 'chain_lightning',
      name: 'CHAIN LIGHTNING',
      shortName: 'CHAIN',
      className: 'mage',
      damageType: 'LIGHTNING',
      typeColor: '#fef08a',
      targetShape: 'circle_ground',
      manaCost: 22.0,
      cooldown: 5.00,
      castPoint: 0.15,
      multiplier: 180.0,
      range: 288.0, // 18 tiles
      radius: 64.0, // 4 tiles
      chainCount: 4,
      statusEffect: 'GROUND CIRCLE 4 TARGETS / SHOCK',
      renderAbovePlayer: false,
      spriteSheetPath: '/assets/skills/mage/chain_lightning.png',
      frameCount: 6,
      fps: 12,
      descLines: [
        'Arcane storm striking targeted circle area,',
        'discharging lightning bolts downwards onto',
        'up to 4 random enemy monsters.'
      ],
      flavorLines: [
        '"Thunderbolts unleashed from above, seeking',
        'the quickest path to ground through flesh."'
      ]
    },
    {
      id: 'arcane_shield',
      name: 'ARCANE SHIELD',
      shortName: 'SHLD',
      className: 'mage',
      damageType: 'CHAOS',
      typeColor: '#c084fc',
      targetShape: 'self_buff',
      manaCost: 35.0,
      cooldown: 14.00,
      castPoint: 0.10,
      multiplier: 60.0,
      range: 0.0,
      radius: 0.0,
      duration: 8.00,
      statusEffect: 'ABSORB VIA MANA (8.00S)',
      renderAbovePlayer: true,
      spriteSheetPath: '/assets/skills/mage/arcane_shield.png',
      frameCount: 6,
      fps: 12,
      descLines: [
        'Conjures a shimmering mystic barrier',
        'absorbing 60.0% of incoming damage',
        'from mana before consuming health.'
      ],
      flavorLines: [
        '"Woven ether redirecting physical trauma',
        'into ethereal resonance."'
      ]
    },
    {
      id: 'blizzard',
      name: 'BLIZZARD',
      shortName: 'BLIZ',
      className: 'mage',
      damageType: 'COLD',
      typeColor: '#38bdf8',
      targetShape: 'circle_ground',
      manaCost: 40.0,
      cooldown: 15.00,
      castPoint: 0.25,
      multiplier: 210.0,
      range: 288.0, // 18 tiles
      radius: 80.0, // 5 tiles
      duration: 4.00,
      tickRate: 0.50,
      slowPercent: 40.0,
      slowDuration: 1.50,
      statusEffect: 'CURSOR AOE STORM (4.00S)',
      renderAbovePlayer: false,
      spriteSheetPath: '/assets/skills/mage/blizzard.png',
      frameCount: 6,
      fps: 12,
      descLines: [
        'Howling snowstorm at target cursor area,',
        'pelting an 80px zone with razor hail dealing',
        '210.0% total cold damage over 4.00 seconds.'
      ],
      flavorLines: [
        '"Glacial vortex sealing the earth in',
        'perpetual, unyielding frost."'
      ]
    },
    {
      id: 'flame_pillar',
      name: 'FLAME PILLAR',
      shortName: 'PILLR',
      className: 'mage',
      damageType: 'FIRE',
      typeColor: '#f97316',
      targetShape: 'circle_ground',
      manaCost: 32.0,
      cooldown: 9.00,
      castPoint: 0.25,
      multiplier: 260.0,
      range: 256.0, // 16 tiles
      radius: 48.0,  // 3 tiles
      dotDuration: 5.00,
      dotDamagePercent: 35.0,
      statusEffect: 'CURSOR AOE ERUPTION / BURN',
      renderAbovePlayer: false,
      spriteSheetPath: '/assets/skills/mage/flame_pillar.png',
      frameCount: 6,
      fps: 12,
      descLines: [
        'Dense volcanic pillar erupting at cursor',
        'area dealing 260.0% fire damage with high',
        'residual burn.'
      ],
      flavorLines: [
        '"The bowels of the earth boiling over',
        'in incandescent fury."'
      ]
    },
    {
      id: 'meteor',
      name: 'METEOR',
      shortName: 'METR',
      className: 'mage',
      damageType: 'FIRE',
      typeColor: '#f97316',
      targetShape: 'circle_ground',
      manaCost: 45.0,
      cooldown: 10.00,
      castPoint: 0.75,
      multiplier: 350.0,
      range: 320.0, // 20 tiles
      radius: 80.0, // 5 tiles
      stunDuration: 1.00,
      dotDuration: 4.00,
      dotDamagePercent: 40.0,
      statusEffect: 'CURSOR AOE METEOR (0.75S)',
      renderAbovePlayer: false,
      spriteSheetPath: '/assets/skills/mage/meteor.png',
      frameCount: 6,
      fps: 12,
      descLines: [
        'Summons a blazing cosmic meteor at cursor',
        'location dealing 350.0% fire area damage',
        'after a 0.75s impact delay.'
      ],
      flavorLines: [
        '"A dying star torn from the cosmos to',
        'incinerate the mortal realm."'
      ]
    }
  ],

  hunter: [
    {
      id: 'quick_shot',
      name: 'QUICK SHOT',
      shortName: 'SHOT',
      className: 'hunter',
      damageType: 'PHYSICAL',
      typeColor: '#f1f5f9',
      targetShape: 'line_linear',
      manaCost: 0.0,
      cooldown: 0.40,
      castPoint: 0.12,
      multiplier: 100.0,
      range: 416.0, // 26 tiles
      radius: 16.0, // 1 tile
      projectileSpeed: 640.0,
      pierceCount: 1,
      statusEffect: 'BASIC RANGED ARROW',
      renderAbovePlayer: false,
      spriteSheetPath: '/assets/skills/hunter/quick_shot.png',
      frameCount: 6,
      fps: 12,
      descLines: [
        'Rapid-fire shaft released with twitch',
        'reflexes dealing 100.0% physical damage',
        'at long distance without mana cost.'
      ],
      flavorLines: [
        '"Drawn and loosed in the span of an eye\'s',
        'unconscious blink."'
      ]
    },
    {
      id: 'split_arrow',
      name: 'SPLIT ARROW',
      shortName: 'SPLIT',
      className: 'hunter',
      damageType: 'PHYSICAL',
      typeColor: '#f1f5f9',
      targetShape: 'cone_directional',
      manaCost: 12.0,
      cooldown: 1.50,
      castPoint: 0.18,
      multiplier: 120.0,
      range: 288.0, // 18 tiles
      radius: 48.0, // 3 tiles
      coneAngle: 0.52, // ~30 degrees spread
      statusEffect: '3 PIERCING ARROWS',
      renderAbovePlayer: false,
      spriteSheetPath: '/assets/skills/hunter/split_arrow.png',
      frameCount: 6,
      fps: 12,
      descLines: [
        'Looses 3 barbed shafts simultaneously',
        'spreading out in a wide cone dealing',
        '120.0% physical damage.'
      ],
      flavorLines: [
        '"One string looses three fates into',
        'the thick of the horde."'
      ]
    },
    {
      id: 'tumble',
      name: 'TUMBLE',
      shortName: 'ROLL',
      className: 'hunter',
      damageType: 'PHYSICAL',
      typeColor: '#f1f5f9',
      targetShape: 'line_linear',
      manaCost: 10.0,
      cooldown: 5.00,
      castPoint: 0.05,
      multiplier: 0.0,
      range: 144.0, // 9 tiles
      radius: 32.0, // 2 tiles
      duration: 2.00,
      slowPercent: -40.0,
      statusEffect: 'EVASION +40.0% SPEED (2S)',
      renderAbovePlayer: false,
      spriteSheetPath: '/assets/skills/hunter/tumble.png',
      frameCount: 6,
      fps: 12,
      descLines: [
        'Acrobatic evasive combat roll granting',
        '0.3s invulnerability frames and +40.0%',
        'movement speed sprint for 2.00s.'
      ],
      flavorLines: [
        '"Diving under swinging axes and slipping',
        'past crushing pincers."'
      ]
    },
    {
      id: 'explosive_trap',
      name: 'EXPLOSIVE TRAP',
      shortName: 'TRAP',
      className: 'hunter',
      damageType: 'FIRE',
      typeColor: '#f97316',
      targetShape: 'summon_totem',
      manaCost: 20.0,
      cooldown: 8.00,
      castPoint: 0.20,
      multiplier: 260.0,
      range: 256.0, // 16 tiles
      radius: 64.0, // 4 tiles
      duration: 15.00,
      dotDuration: 3.00,
      dotDamagePercent: 30.0,
      statusEffect: 'PROXIMITY DETONATION',
      renderAbovePlayer: false,
      spriteSheetPath: '/assets/skills/hunter/explosive_trap.png',
      frameCount: 6,
      fps: 12,
      descLines: [
        'Primes a mechanical pressure trap on',
        'the ground detonating for 260.0% fire',
        'damage when monsters approach.'
      ],
      flavorLines: [
        '"Delicate brass clockwork soaked in',
        'alchemical volatile brimstone."'
      ]
    },
    {
      id: 'rain_of_arrows',
      name: 'RAIN OF ARROWS',
      shortName: 'RAIN',
      className: 'hunter',
      damageType: 'PHYSICAL',
      typeColor: '#f1f5f9',
      targetShape: 'continuous_dot',
      manaCost: 24.0,
      cooldown: 6.00,
      castPoint: 0.35,
      multiplier: 75.0,
      range: 288.0, // 18 tiles
      radius: 80.0, // 5 tiles
      duration: 4.00,
      tickRate: 0.25,
      slowPercent: 25.0,
      slowDuration: 1.00,
      statusEffect: 'AOE BARRAGE (4.00S)',
      renderAbovePlayer: false,
      spriteSheetPath: '/assets/skills/hunter/rain_of_arrows.png',
      frameCount: 6,
      fps: 12,
      descLines: [
        'Continuous deluge of ballistic projectiles',
        'in target zone dealing 75.0% damage',
        'per second for 4.00 seconds.'
      ],
      flavorLines: [
        '"Death descending from the overcast skies',
        'like torrential hail."'
      ]
    },
    {
      id: 'eagle_eye',
      name: 'EAGLE EYE',
      shortName: 'EYE',
      className: 'hunter',
      damageType: 'PHYSICAL',
      typeColor: '#f1f5f9',
      targetShape: 'self_buff',
      manaCost: 28.0,
      cooldown: 16.00,
      castPoint: 0.10,
      multiplier: 30.0,
      range: 0.0,
      radius: 0.0,
      duration: 6.00,
      statusEffect: '+30.0% CRIT / +25.0% SPEED',
      renderAbovePlayer: true,
      spriteSheetPath: '/assets/skills/hunter/eagle_eye.png',
      frameCount: 6,
      fps: 12,
      descLines: [
        'Hyper-focus eagle trance increasing',
        'critical strike chance by +30.0% and',
        'attack speed by +25.0% for 6.00s.'
      ],
      flavorLines: [
        '"Every subtle twitch and flaw laid bare',
        'beneath the raptor\'s sovereign gaze."'
      ]
    },
    {
      id: 'snipe',
      name: 'SNIPE',
      shortName: 'SNIP',
      className: 'hunter',
      damageType: 'PHYSICAL',
      typeColor: '#f1f5f9',
      targetShape: 'line_linear',
      manaCost: 35.0,
      cooldown: 12.00,
      castPoint: 0.60,
      multiplier: 400.0,
      range: 480.0, // 30 tiles
      radius: 16.0, // 1 tile
      projectileSpeed: 960.0,
      pierceCount: 99,
      dotDuration: 4.00,
      dotDamagePercent: 40.0,
      statusEffect: 'PIERCE ALL / CRIT 100%',
      renderAbovePlayer: false,
      spriteSheetPath: '/assets/skills/hunter/snipe.png',
      frameCount: 6,
      fps: 12,
      descLines: [
        'Maximum draw sniper shot piercing in a',
        'straight path through all monsters dealing',
        '400.0% colossal critical damage.'
      ],
      flavorLines: [
        '"The arrowhead finds the target\'s marrow',
        'before the bowstring sounds its release."'
      ]
    },
    {
      id: 'ballista',
      name: 'BALLISTA',
      shortName: 'BALS',
      className: 'hunter',
      damageType: 'PHYSICAL',
      typeColor: '#f1f5f9',
      targetShape: 'summon_totem',
      manaCost: 40.0,
      cooldown: 20.00,
      castPoint: 0.20,
      multiplier: 85.0,
      range: 208.0, // 13 tiles
      radius: 64.0, // 4 tiles
      duration: 8.00,
      tickRate: 1.00,
      statusEffect: 'AUTOMATED TURRET (8S)',
      renderAbovePlayer: false,
      spriteSheetPath: '/assets/skills/hunter/ballista.png',
      frameCount: 6,
      fps: 12,
      descLines: [
        'Deployable mechanized siege ballista',
        'auto-firing heavy bolts at neighboring',
        'enemies dealing 85.0% damage for 8s.'
      ],
      flavorLines: [
        '"Miniature siegecraft engineering, turn-key',
        'lethality anchored in foreign soil."'
      ]
    }
  ],

  rogue: [
    {
      id: 'twin_daggers',
      name: 'TWIN DAGGERS',
      shortName: 'TWIN',
      className: 'rogue',
      damageType: 'PHYSICAL',
      typeColor: '#f1f5f9',
      targetShape: 'target_unit',
      manaCost: 0.0,
      cooldown: 0.40,
      castPoint: 0.10,
      multiplier: 110.0,
      range: 48.0,  // 3 tiles
      radius: 32.0, // 2 tiles
      statusEffect: 'DUAL STRIKE FLURRY',
      renderAbovePlayer: false,
      spriteSheetPath: '/assets/skills/rogue/twin_daggers.png',
      frameCount: 6,
      fps: 12,
      descLines: [
        'Rapid double stiletto stab inflicting 110.0%',
        'physical damage in close quarters at',
        'maximum attack cadence.'
      ],
      flavorLines: [
        '"Left hand opens the seam, right hand',
        'finishes the work."'
      ]
    },
    {
      id: 'poison_blade',
      name: 'COSMIC BLADE',
      shortName: 'COSM',
      className: 'rogue',
      damageType: 'CHAOS',
      typeColor: '#c084fc',
      targetShape: 'target_unit',
      manaCost: 18.0,
      cooldown: 3.00,
      castPoint: 0.15,
      multiplier: 160.0,
      range: 48.0,  // 3 tiles
      radius: 32.0, // 2 tiles
      dotDuration: 5.00,
      dotDamagePercent: 32.0,
      statusEffect: 'COSMIC DECAY (-10% RES) (5.00S)',
      renderAbovePlayer: false,
      spriteSheetPath: '/assets/skills/rogue/poison_blade.png',
      frameCount: 6,
      fps: 12,
      descLines: [
        'Rapid surgical thrust infusing the target',
        'with cosmic decay dealing 160.0% cosmic',
        'damage and shredding 10% cosmic resistance.'
      ],
      flavorLines: [
        '"A needle\'s prick infused with cosmic void',
        'that unravels reality."'
      ]
    },
    {
      id: 'shadow_step',
      name: 'SHADOW STEP',
      shortName: 'STEP',
      className: 'rogue',
      damageType: 'CHAOS',
      typeColor: '#c084fc',
      targetShape: 'target_unit',
      manaCost: 14.0,
      cooldown: 4.50,
      castPoint: 0.05,
      multiplier: 190.0,
      range: 208.0, // 13 tiles
      radius: 32.0, // 2 tiles
      stunDuration: 0.50,
      statusEffect: 'TELEPORT BEHIND / CRIT',
      renderAbovePlayer: true,
      spriteSheetPath: '/assets/skills/rogue/shadow_step.png',
      frameCount: 6,
      fps: 12,
      descLines: [
        'Teleport instantly behind target monster,',
        'delivering a guaranteed critical strike',
        'dealing 190.0% chaos damage.'
      ],
      flavorLines: [
        '"Vanishing into twilight, reappearing at',
        'the jugular vein."'
      ]
    },
    {
      id: 'fan_of_knives',
      name: 'FAN OF KNIVES',
      shortName: 'FAN',
      className: 'rogue',
      damageType: 'PHYSICAL',
      typeColor: '#f1f5f9',
      targetShape: 'pbaoe_self',
      manaCost: 16.0,
      cooldown: 4.00,
      castPoint: 0.15,
      multiplier: 135.0,
      range: 0.0,
      radius: 64.0, // 4 tiles
      dotDuration: 3.00,
      dotDamagePercent: 20.0,
      slowPercent: 20.0,
      slowDuration: 2.00,
      statusEffect: '360° KNIFE BURST (64PX)',
      renderAbovePlayer: true,
      spriteSheetPath: '/assets/skills/rogue/fan_of_knives.png',
      frameCount: 6,
      fps: 12,
      descLines: [
        'Spins in a circle spraying throwing blades',
        'in all directions dealing 135.0% physical',
        'damage to all foes within 64px.'
      ],
      flavorLines: [
        '"A sudden silver burst extinguishing',
        'every torch and life in the room."'
      ]
    },
    {
      id: 'smoke_screen',
      name: 'SMOKE SCREEN',
      shortName: 'SMOK',
      className: 'rogue',
      damageType: 'CHAOS',
      typeColor: '#c084fc',
      targetShape: 'pbaoe_self',
      manaCost: 22.0,
      cooldown: 15.00,
      castPoint: 0.10,
      multiplier: 0.0,
      range: 0.0,
      radius: 64.0, // 4 tiles
      duration: 3.50,
      statusEffect: '100% EVASION / BLIND (3.5S)',
      renderAbovePlayer: true,
      spriteSheetPath: '/assets/skills/rogue/smoke_screen.png',
      frameCount: 6,
      fps: 12,
      descLines: [
        'Disperses an obscuring cloud granting',
        '100.0% dodge chance and blinding foes',
        'in a 64px radius for 3.50 seconds.'
      ],
      flavorLines: [
        '"Where there was flesh and bone, now',
        'only shadows linger."'
      ]
    },
    {
      id: 'adrenaline',
      name: 'ADRENALINE',
      shortName: 'ADRN',
      className: 'rogue',
      damageType: 'PHYSICAL',
      typeColor: '#f1f5f9',
      targetShape: 'self_buff',
      manaCost: 15.0,
      cooldown: 16.00,
      castPoint: 0.05,
      multiplier: 40.0,
      range: 0.0,
      radius: 0.0,
      duration: 5.00,
      statusEffect: '+40% ATK/MV / RECOVER 30MP',
      renderAbovePlayer: true,
      spriteSheetPath: '/assets/skills/rogue/adrenaline.png',
      frameCount: 6,
      fps: 12,
      descLines: [
        'Adrenal surge instantly restoring 30 MP',
        'and accelerating movement and attack',
        'speed by +40.0% for 5.00 seconds.'
      ],
      flavorLines: [
        '"The pulse accelerates until heartbeats',
        'merge into a single hum."'
      ]
    },
    {
      id: 'blade_flurry',
      name: 'BLADE FLURRY',
      shortName: 'FLUR',
      className: 'rogue',
      damageType: 'PHYSICAL',
      typeColor: '#f1f5f9',
      targetShape: 'cone_directional',
      manaCost: 32.0,
      cooldown: 7.50,
      castPoint: 0.15,
      multiplier: 360.0,
      range: 48.0,  // 3 tiles
      radius: 48.0, // 3 tiles
      coneAngle: Math.PI / 3, // 60 degrees
      knockbackDistance: 16.0,
      statusEffect: '6 RAPID PIERCING STABS',
      renderAbovePlayer: false,
      spriteSheetPath: '/assets/skills/rogue/blade_flurry.png',
      frameCount: 6,
      fps: 12,
      descLines: [
        'Frenetic series of high-speed thrusts,',
        'striking 6 consecutive times for 60.0%',
        'physical damage on each hit.'
      ],
      flavorLines: [
        '"A flashing silver hurricane carving',
        'plate and leather into ribbons."'
      ]
    },
    {
      id: 'shadow_clone',
      name: 'SHADOW CLONE',
      shortName: 'CLON',
      className: 'rogue',
      damageType: 'CHAOS',
      typeColor: '#c084fc',
      targetShape: 'summon_minion',
      manaCost: 45.0,
      cooldown: 25.00,
      castPoint: 0.20,
      multiplier: 75.0,
      range: 64.0,  // 4 tiles
      radius: 32.0, // 2 tiles
      duration: 10.00,
      statusEffect: 'MIRROR SHADOW CLONE (10.0S)',
      renderAbovePlayer: false,
      isRogueClone: true,
      spriteSheetPath: '/textures/hero/rogue_Idle.png',
      frameCount: 6,
      fps: 10,
      descLines: [
        'Manifests an ethereal shadow duplicate',
        'mimicking rogue strikes for 75.0% chaos',
        'damage for 10.00 seconds.'
      ],
      flavorLines: [
        '"Two shadows fall upon the moonlight,',
        'yet only one casts a silhouette."'
      ]
    }
  ],
};

export const ALL_SKILLS_LIST: ActiveSkillDefinition[] = [];
export const ALL_SKILLS_BY_ID: Record<string, ActiveSkillDefinition> = {};

for (const cls in SKILL_DATABASE) {
  for (const sk of SKILL_DATABASE[cls]) {
    ALL_SKILLS_LIST.push(sk);
    ALL_SKILLS_BY_ID[sk.id] = sk;
  }
}

export function getSkillDefinition(id: string): ActiveSkillDefinition | undefined {
  return ALL_SKILLS_BY_ID[id];
}
