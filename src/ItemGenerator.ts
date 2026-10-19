export type ItemRarity = 'Normal' | 'Magic' | 'Rare' | 'Unique';

export interface ItemAffix {
  id: string;
  name: string;
  type: 'prefix' | 'suffix';
  stat: string;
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
  isTainted: boolean;
  taintedPower?: string;
  icon: string;
  spriteRect?: { x: number; y: number; w: number; h: number };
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
      icon: '/textures/icons/gold.png'
    };

    let rarity: ItemRarity = forcedRarity || 'Normal';
    if (!forcedRarity) {
      const roll = Math.random();
      if (roll < 0.05) rarity = 'Unique';
      else if (roll < 0.25) rarity = 'Rare';
      else if (roll < 0.65) rarity = 'Magic';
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

    return {
      uid: Math.random().toString(36).substring(2, 9),
      baseId: base.id,
      name: fullName,
      slot: base.slot,
      rarity,
      itemLevel: ilvl,
      prefixes,
      suffixes,
      isTainted: false,
      icon: base.icon,
      spriteRect: base.spriteRect
    };
  }

  // Taint Forge mechanic: sacrifice a Unique to extract its power and graft onto a Rare
  public static taintGraft(targetRare: EquipmentItem, uniqueSacrifice: EquipmentItem): boolean {
    if (targetRare.rarity !== 'Rare' || uniqueSacrifice.rarity !== 'Unique') {
      return false;
    }
    targetRare.isTainted = true;
    targetRare.taintedPower = `[TAINTED]: ${uniqueSacrifice.name} Eldritch Resonance (+35% All Stats, Chaos Burst on Hit)`;
    return true;
  }
}
