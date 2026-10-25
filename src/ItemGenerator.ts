export type ItemRarity = 'Normal' | 'Magic' | 'Rare' | 'Unique';

export interface ItemAffix {
  id: string;
  name: string;
  type: 'prefix' | 'suffix';
  stat: string;
  value: number;
}

export interface ItemImplicit {
  type: string;
  value: number;
}

export interface EquipmentItem {
  uid: string;
  baseId: string;
  name: string;
  slot: 'weapon' | 'helm' | 'chest' | 'boots' | 'legs' | 'gloves' | 'belt' | 'amulet' | 'ring' | 'shield' | 'potion';
  rarity: ItemRarity;
  itemLevel: number;
  prefixes: ItemAffix[];
  suffixes: ItemAffix[];
  implicit?: ItemImplicit; // Base item implicit modifier
  refineLevel?: number; // 0 to 10 (+N refinement level)
  isLocked?: boolean;   // Favorited/locked item protection against salvage/sell
  isTainted: boolean;
  taintedPower?: string;
  isBrick?: boolean;    // Corrupted brick status (cannot be modified further)
  isRefineLocked?: boolean; // Locked against blacksmith refinement (Tainted/Mutated)
  icon: string;
  spriteRect?: { x: number; y: number; w: number; h: number };
}

export interface SalvageResult {
  ironScraps: number;
  arcaneDust: number;
  forgedIngot: number;
  voidCore: number;
  goldFee: number;
}

export interface RefineRequirements {
  targetLevel: number;
  goldCost: number;
  ironScraps: number;
  arcaneDust: number;
  forgedIngot: number;
  voidCore: number;
  successRate: number;
  penaltyDesc: string;
  isMaxLevel: boolean;
}

export type TaintOutcome = 'awakening' | 'mutation' | 'brick' | 'obliteration';

export interface TaintForgeResult {
  outcome: TaintOutcome;
  message: string;
  itemDestroyed: boolean;
  compensation?: { arcaneDust: number; forgedIngot: number };
}

export class ItemGenerator {
  public static affixesDb: any[] = [];
  public static itemBasesDb: any[] = [];

  public static async load() {
    try {
      const [aRes, iRes] = await Promise.all([
        fetch('/data/affixes.json'),
        fetch('/data/items.json')
      ]);
      this.affixesDb = await aRes.json();
      this.itemBasesDb = await iRes.json();
    } catch (e) {
      console.error('Failed to load item databases', e);
    }
  }

  public static generateDrop(ilvl: number, forcedRarity?: ItemRarity): EquipmentItem {
    const base = this.itemBasesDb[Math.floor(Math.random() * this.itemBasesDb.length)] || {
      id: 'rusty_sword',
      name: 'Broadsword',
      slot: 'weapon',
      implicit: { type: 'damage', value: 12 },
      icon: '/textures/items/weapon_rusty_sword.png'
    };

    let rarity: ItemRarity = forcedRarity || 'Normal';
    if (!forcedRarity) {
      const roll = Math.random();
      if (roll < 0.25) rarity = 'Rare';
      else if (roll < 0.70) rarity = 'Magic';
      else rarity = 'Normal';
    }

    const prefixes: ItemAffix[] = [];
    const suffixes: ItemAffix[] = [];

    const numPrefixes = rarity === 'Rare' ? Math.floor(Math.random() * 3) + 1 : (rarity === 'Magic' ? 1 : 0);
    const numSuffixes = rarity === 'Rare' ? Math.floor(Math.random() * 3) + 1 : (rarity === 'Magic' ? (Math.random() > 0.5 ? 1 : 0) : 0);

    const availPrefixes = this.affixesDb.filter(a => a.type === 'prefix');
    const availSuffixes = this.affixesDb.filter(a => a.type === 'suffix');

    for (let i = 0; i < numPrefixes && availPrefixes.length > 0; i++) {
      const a = availPrefixes[Math.floor(Math.random() * availPrefixes.length)];
      const val = +(a.minValue + Math.random() * (a.maxValue - a.minValue)).toFixed(1);
      prefixes.push({ id: a.id, name: a.name, type: 'prefix', stat: a.stat, value: val });
    }

    for (let i = 0; i < numSuffixes && availSuffixes.length > 0; i++) {
      const a = availSuffixes[Math.floor(Math.random() * availSuffixes.length)];
      const val = +(a.minValue + Math.random() * (a.maxValue - a.minValue)).toFixed(1);
      suffixes.push({ id: a.id, name: a.name, type: 'suffix', stat: a.stat, value: val });
    }

    let fullName = base.name;
    if (rarity === 'Magic') {
      const p = prefixes[0] ? prefixes[0].name + ' ' : '';
      const s = suffixes[0] ? ' ' + suffixes[0].name : '';
      fullName = `${p}${base.name}${s}`;
    } else if (rarity === 'Rare') {
      const rareTitles = ['Brimstone Edge', 'Doom Ward', 'Viper Girdle', 'Dread Talon', 'Soul Mantle'];
      fullName = rareTitles[Math.floor(Math.random() * rareTitles.length)] + ` (${base.name})`;
    } else if (rarity === 'Unique') {
      fullName = `Crown of the Void (${base.name})`;
    }

    // Determine Base Item Implicit modifier (scaled with ilvl)
    let implicit: ItemImplicit | undefined = undefined;
    if (base.implicit) {
      const baseVal = Number(base.implicit.value) || 10;
      const scaledVal = Math.max(1, Math.round(baseVal * (1.0 + (ilvl - 1) * 0.08)));
      implicit = {
        type: String(base.implicit.type),
        value: scaledVal
      };
    } else if (base.slot) {
      const defaultTypeBySlot: Record<string, string> = {
        weapon: 'damage',
        shield: 'block',
        chest: 'armor',
        helm: 'armor',
        legs: 'armor',
        gloves: 'armor',
        boots: 'evasion',
        belt: 'max_life',
        amulet: 'all_attributes',
        ring: 'all_attributes'
      };
      const defType = defaultTypeBySlot[base.slot] || 'armor';
      const defVal = defType === 'damage' ? Math.max(8, Math.round(12 + ilvl * 1.8))
        : defType === 'max_life' ? Math.max(20, Math.round(30 + ilvl * 3.0))
        : defType === 'armor' ? Math.max(10, Math.round(20 + ilvl * 2.2))
        : defType === 'block' ? 15
        : defType === 'evasion' ? Math.max(10, Math.round(15 + ilvl * 1.5))
        : Math.max(4, Math.round(6 + ilvl * 0.8));
      implicit = { type: defType, value: defVal };
    }

    return {
      uid: Math.random().toString(36).substring(2, 9),
      baseId: base.id,
      name: fullName,
      slot: base.slot,
      rarity,
      itemLevel: ilvl,
      prefixes,
      suffixes,
      implicit,
      isTainted: false,
      icon: base.icon,
      spriteRect: base.spriteRect
    };
  }

  // Calculate materials and gold fee for dismantling an item
  public static calculateSalvageYield(item: EquipmentItem): SalvageResult {
    const ilvl = Math.max(1, item.itemLevel || 1);
    let ironScraps = 0;
    let arcaneDust = 0;
    let forgedIngot = 0;
    let voidCore = 0;
    let goldFee = 0;

    if (item.rarity === 'Normal') {
      ironScraps = 1 + Math.floor(Math.random() * 3); // 1-3
      goldFee = Math.floor(25 + ilvl * 5);
    } else if (item.rarity === 'Magic') {
      ironScraps = 1 + Math.floor(Math.random() * 2); // 1-2
      arcaneDust = 1 + Math.floor(Math.random() * 2); // 1-2
      goldFee = Math.floor(60 + ilvl * 12);
    } else if (item.rarity === 'Rare') {
      arcaneDust = 1 + Math.floor(Math.random() * 2); // 1-2
      forgedIngot = 1;
      goldFee = Math.floor(150 + ilvl * 30);
    } else if (item.rarity === 'Unique') {
      forgedIngot = 1 + Math.floor(Math.random() * 2); // 1-2
      voidCore = 1;
      goldFee = Math.floor(400 + ilvl * 80);
    }

    return { ironScraps, arcaneDust, forgedIngot, voidCore, goldFee };
  }

  // Get Refine requirements, costs and success rates for target level (+1 to +10)
  public static getRefineRequirements(currentLevel: number, ilvl: number): RefineRequirements {
    const targetLevel = currentLevel + 1;
    if (targetLevel > 10) {
      return {
        targetLevel: 10,
        goldCost: 0,
        ironScraps: 0,
        arcaneDust: 0,
        forgedIngot: 0,
        voidCore: 0,
        successRate: 0,
        penaltyDesc: 'MAX REFINEMENT (+10 MASTERWORK)',
        isMaxLevel: true
      };
    }

    let ironScraps = 0;
    let arcaneDust = 0;
    let forgedIngot = 0;
    let voidCore = 0;
    let goldCost = 0;
    let successRate = 0;
    let penaltyDesc = '';

    switch (targetLevel) {
      case 1:
        ironScraps = 3;
        goldCost = Math.floor(50 + ilvl * 25);
        successRate = 100.0;
        penaltyDesc = 'Safe: 100% Guaranteed Success';
        break;
      case 2:
        ironScraps = 6;
        goldCost = Math.floor(120 + ilvl * 50);
        successRate = 90.0;
        penaltyDesc = 'Safe: Retains level on failure';
        break;
      case 3:
        ironScraps = 10;
        goldCost = Math.floor(250 + ilvl * 100);
        successRate = 80.0;
        penaltyDesc = 'Safe: Retains level on failure';
        break;
      case 4:
        ironScraps = 14;
        arcaneDust = 4;
        goldCost = Math.floor(500 + ilvl * 180);
        successRate = 70.0;
        penaltyDesc = 'Safe: Retains level on failure';
        break;
      case 5:
        ironScraps = 18;
        arcaneDust = 8;
        goldCost = Math.floor(1200 + ilvl * 350);
        successRate = 50.0;
        penaltyDesc = 'HIGH RISK: 100% REGRESSION (-1 Level on fail)';
        break;
      case 6:
        arcaneDust = 12;
        forgedIngot = 2;
        goldCost = Math.floor(2500 + ilvl * 600);
        successRate = 30.0;
        penaltyDesc = 'HIGH RISK: 100% REGRESSION (-1 Level on fail)';
        break;
      case 7:
        arcaneDust = 16;
        forgedIngot = 4;
        goldCost = Math.floor(5000 + ilvl * 1000);
        successRate = 18.0;
        penaltyDesc = 'HIGH RISK: 100% REGRESSION (-1 Level on fail)';
        break;
      case 8:
        forgedIngot = 6;
        voidCore = 1;
        goldCost = Math.floor(10000 + ilvl * 1800);
        successRate = 10.0;
        penaltyDesc = 'HIGH RISK: 100% REGRESSION (-1 Level on fail)';
        break;
      case 9:
        forgedIngot = 10;
        voidCore = 2;
        goldCost = Math.floor(20000 + ilvl * 3200);
        successRate = 5.0;
        penaltyDesc = 'HIGH RISK: 100% REGRESSION (-1 Level on fail)';
        break;
      case 10:
        forgedIngot = 15;
        voidCore = 4;
        goldCost = Math.floor(45000 + ilvl * 6000);
        successRate = 2.0;
        penaltyDesc = 'MASTERWORK: 100% REGRESSION (-1 Level on fail)';
        break;
    }

    return {
      targetLevel,
      goldCost,
      ironScraps,
      arcaneDust,
      forgedIngot,
      voidCore,
      successRate,
      penaltyDesc,
      isMaxLevel: false
    };
  }

  // Taint Forge Ritual execution: 10% Awakening, 25% Mutation, 30% Brick, 35% Obliteration
  public static executeTaintForge(target: EquipmentItem, sacrifice: EquipmentItem): TaintForgeResult {
    const roll = Math.random();

    if (roll < 0.10) {
      // 10.0% Jackpot: Eldritch Awakening
      target.isTainted = true;
      target.taintedPower = `[TAINTED]: ${sacrifice.name} Eldritch Resonance (+35% All Stats, Chaos Burst on Hit)`;
      return {
        outcome: 'awakening',
        message: 'ELDRITCH AWAKENING! THE ITEM ABSORBED SUPREME FORBIDDEN POWER!',
        itemDestroyed: false
      };
    } else if (roll < 0.35) {
      // 25.0% Twisted Mutation
      target.isTainted = true;
      target.isRefineLocked = true;
      // Mutate an affix or add twisted chaos stat
      target.taintedPower = `[TAINTED]: Twisted Mutation (+15% Chaos Damage, Refinement Locked)`;
      return {
        outcome: 'mutation',
        message: 'TWISTED MUTATION! THE ITEM MUTATED AND IS PERMANENTLY LOCKED AGAINST REFINEMENT.',
        itemDestroyed: false
      };
    } else if (roll < 0.65) {
      // 30.0% Corrupted Stasis (Brick)
      target.isTainted = true;
      target.isBrick = true;
      target.isRefineLocked = true;
      if (target.prefixes.length > 0) {
        target.prefixes.pop();
      } else if (target.suffixes.length > 0) {
        target.suffixes.pop();
      }
      target.taintedPower = `[TAINTED]: Corrupted Stasis (Affix collapsed, permanently bricked)`;
      return {
        outcome: 'brick',
        message: 'CORRUPTED STASIS! AN AFFIX COLLAPSED AND THE ITEM IS IRREVERSIBLY BRICKED.',
        itemDestroyed: false
      };
    } else {
      // 35.0% Catastrophic Obliteration
      return {
        outcome: 'obliteration',
        message: 'CATASTROPHIC OBLITERATION! THE ITEM COLLAPSED INTO ELDRITCH ASHES.',
        itemDestroyed: true,
        compensation: { arcaneDust: 5, forgedIngot: 2 }
      };
    }
  }

  // Legacy compatibility
  public static taintGraft(targetRare: EquipmentItem, uniqueSacrifice: EquipmentItem): boolean {
    if (targetRare.rarity !== 'Rare' || uniqueSacrifice.rarity !== 'Unique') {
      return false;
    }
    targetRare.isTainted = true;
    targetRare.taintedPower = `[TAINTED]: ${uniqueSacrifice.name} Eldritch Resonance (+35% All Stats, Chaos Burst on Hit)`;
    return true;
  }
}

