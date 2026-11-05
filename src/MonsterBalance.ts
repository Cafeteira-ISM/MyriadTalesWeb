// ============================================================================
// MYRIAD TALES - MONSTER DIFFICULTY & SCALING BALANCE CONFIG
// Use this file to fine-tune combat difficulty, HP, damage, and tier scaling.
// ============================================================================

export interface MonsterTierConfig {
  hpMult: number;
  dmgMult: number;
  scale: number;
  ccTenacity: number;
  knockbackResist: number;
}

export interface MonsterBalanceSettings {
  // Level progression curves: Base * (1.0 + rate * level)^exp
  scaling: {
    hpRate: number;      // default: 0.18
    hpExp: number;       // default: 1.35
    dmgRate: number;     // default: 0.12
    dmgExp: number;      // default: 1.20
    armorRate: number;   // default: 0.15
  };

  // Tiers multipliers
  tiers: {
    common: MonsterTierConfig;
    champion: MonsterTierConfig;
    elite: MonsterTierConfig;
    miniboss: MonsterTierConfig;
    bossByAct: Record<number, { hpMult: number; dmgMult: number; scale: number }>;
  };
}

export const MONSTER_BALANCE: MonsterBalanceSettings = {
  scaling: {
    hpRate: 0.18,
    hpExp: 1.35,
    dmgRate: 0.12,
    dmgExp: 1.20,
    armorRate: 0.15
  },

  tiers: {
    common: {
      hpMult: 1.0,
      dmgMult: 1.0,
      scale: 1.0,
      ccTenacity: 0.0,
      knockbackResist: 0.0
    },
    champion: {
      hpMult: 1.3,
      dmgMult: 1.3,
      scale: 1.3,
      ccTenacity: 0.30,
      knockbackResist: 0.40
    },
    elite: {
      hpMult: 1.9,
      dmgMult: 1.9,
      scale: 1.9,
      ccTenacity: 0.60,
      knockbackResist: 1.0
    },
    miniboss: {
      hpMult: 2.8,
      dmgMult: 2.8,
      scale: 2.8,
      ccTenacity: 0.80,
      knockbackResist: 1.0
    },
    bossByAct: {
      1: { hpMult: 3.0, dmgMult: 2.5, scale: 2.2 },
      2: { hpMult: 4.0, dmgMult: 3.2, scale: 2.2 },
      3: { hpMult: 5.0, dmgMult: 4.0, scale: 2.2 }
    }
  }
};
