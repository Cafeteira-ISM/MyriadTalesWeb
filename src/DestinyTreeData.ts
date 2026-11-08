export interface DestinyPerk {
  id: string;
  name: string;
  desc: string;
  stats: Record<string, number>;
  col: number; // 0, 1, or 2 (3 columns grid)
  row: number; // 0, 1, 2, 3 (4 rows / tiers)
  requires?: string[]; // IDs of prerequisite perks in the same Path
  icon?: string;
}

export interface AscendancyPathTree {
  pathId: string;
  name: string;
  element: string;
  perks: DestinyPerk[];
}

export const DESTINY_TREES: Record<string, DestinyPerk[]> = {
  // =========================================================================
  // WARRIOR PATHS
  // =========================================================================

  // 1. VANGUARD (Defensive, Phalanx, Armor, Shield, Retaliation)
  vanguard: [
    // Row 0 (Tier 1) - Roots
    {
      id: 'vanguard_iron_skin',
      name: 'Iron Skin',
      desc: '+30 Base Armor and +50 Max Life.',
      stats: { baseArmor: 30, max_life: 50 },
      col: 0,
      row: 0
    },
    {
      id: 'vanguard_shield_mastery',
      name: 'Shield Mastery',
      desc: '+6% Block Chance and +40 Base Armor.',
      stats: { block: 6, baseArmor: 40 },
      col: 2,
      row: 0
    },

    // Row 1 (Tier 2)
    {
      id: 'vanguard_unflinching',
      name: 'Unflinching',
      desc: '+80 Max Life and +2.0 Life Regen.',
      stats: { max_life: 80, lifeRegen: 2.0 },
      col: 0,
      row: 1,
      requires: ['vanguard_iron_skin']
    },
    {
      id: 'vanguard_bulwark',
      name: 'Bulwark',
      desc: '+12% Increased Physical Damage and +40 Base Armor.',
      stats: { inc_physical_damage: 12, baseArmor: 40 },
      col: 1,
      row: 1,
      requires: ['vanguard_iron_skin', 'vanguard_shield_mastery']
    },
    {
      id: 'vanguard_aegis_stance',
      name: 'Aegis Stance',
      desc: '+8% Block Chance and +60 Base Armor.',
      stats: { block: 8, baseArmor: 60 },
      col: 2,
      row: 1,
      requires: ['vanguard_shield_mastery']
    },

    // Row 2 (Tier 3)
    {
      id: 'vanguard_retaliation',
      name: 'Retaliation',
      desc: '+25 Flat Physical Damage and +15% Increased Physical Damage.',
      stats: { damage: 25, inc_physical_damage: 15 },
      col: 0,
      row: 2,
      requires: ['vanguard_unflinching']
    },
    {
      id: 'vanguard_stalwart_guard',
      name: 'Stalwart Guard',
      desc: '+120 Max Life, +80 Base Armor, and +3.5 Life Regen.',
      stats: { max_life: 120, baseArmor: 80, lifeRegen: 3.5 },
      col: 1,
      row: 2,
      requires: ['vanguard_bulwark']
    },
    {
      id: 'vanguard_impenetrable',
      name: 'Impenetrable',
      desc: '+100 Base Armor and +10% Fire/Cold/Lightning Resistance.',
      stats: { baseArmor: 100, fire_res: 10, cold_res: 10, lightning_res: 10 },
      col: 2,
      row: 2,
      requires: ['vanguard_aegis_stance']
    },

    // Row 3 (Tier 4) - Keystones
    {
      id: 'vanguard_fortress_will',
      name: 'Fortress Will',
      desc: '+150 Max Life and +10% Action Speed.',
      stats: { max_life: 150, action_speed: 10 },
      col: 0,
      row: 3,
      requires: ['vanguard_retaliation']
    },
    {
      id: 'vanguard_apex_bastion',
      name: 'Apex Bastion',
      desc: '+150 Base Armor, +10% Block Chance, and +30 Flat Physical Damage.',
      stats: { baseArmor: 150, block: 10, damage: 30 },
      col: 1,
      row: 3,
      requires: ['vanguard_stalwart_guard']
    }
  ],

  // 2. BERSERKER (Offensive, Attack Speed, Movement, Physical / Fire Crit)
  berserker: [
    // Row 0
    {
      id: 'berserker_blood_rush',
      name: 'Blood Rush',
      desc: '+20 Movement Speed and +15 Flat Physical Damage.',
      stats: { move_speed: 20, damage: 15 },
      col: 0,
      row: 0
    },
    {
      id: 'berserker_rage_strike',
      name: 'Rage Strike',
      desc: '+20% Increased Physical Damage and +5% Attack Speed.',
      stats: { inc_physical_damage: 20, action_speed: 5 },
      col: 1,
      row: 0
    },

    // Row 1
    {
      id: 'berserker_frenzy',
      name: 'Frenzy',
      desc: '+10% Attack Speed and +15 Movement Speed.',
      stats: { action_speed: 10, move_speed: 15 },
      col: 0,
      row: 1,
      requires: ['berserker_blood_rush']
    },
    {
      id: 'berserker_ignited_fervor',
      name: 'Ignited Fervor',
      desc: '+25% Increased Fire Damage and +15 Flat Physical Damage.',
      stats: { inc_fire_damage: 25, damage: 15 },
      col: 1,
      row: 1,
      requires: ['berserker_rage_strike']
    },
    {
      id: 'berserker_cruelty',
      name: 'Cruelty',
      desc: '+8% Critical Strike Chance and +25% Critical Multiplier.',
      stats: { crit_chance: 8, crit_multi: 25 },
      col: 2,
      row: 1,
      requires: ['berserker_rage_strike']
    },

    // Row 2
    {
      id: 'berserker_slaughterhouse',
      name: 'Slaughterhouse',
      desc: '+35 Flat Physical Damage and +15% Attack Speed.',
      stats: { damage: 35, action_speed: 15 },
      col: 0,
      row: 2,
      requires: ['berserker_frenzy']
    },
    {
      id: 'berserker_molten_veins',
      name: 'Molten Veins',
      desc: '+30% Increased Fire Damage, +30% Fire Resistance, and +60 Max Life.',
      stats: { inc_fire_damage: 30, fire_res: 30, max_life: 60 },
      col: 1,
      row: 2,
      requires: ['berserker_ignited_fervor']
    },
    {
      id: 'berserker_brutal_ferocity',
      name: 'Brutal Ferocity',
      desc: '+12% Critical Strike Chance and +40% Critical Multiplier.',
      stats: { crit_chance: 12, crit_multi: 40 },
      col: 2,
      row: 2,
      requires: ['berserker_cruelty']
    },

    // Row 3
    {
      id: 'berserker_unbridled_wrath',
      name: 'Unbridled Wrath',
      desc: '+50 Flat Physical Damage and +25 Movement Speed.',
      stats: { damage: 50, move_speed: 25 },
      col: 0,
      row: 3,
      requires: ['berserker_slaughterhouse']
    },
    {
      id: 'berserker_avatar_of_carnage',
      name: 'Avatar of Carnage',
      desc: '+40% Increased Physical Damage, +15% Attack Speed, and +15% Crit Multi.',
      stats: { inc_physical_damage: 40, action_speed: 15, crit_multi: 15 },
      col: 2,
      row: 3,
      requires: ['berserker_brutal_ferocity']
    }
  ],

  // 3. JUGGERNAUT (Earth / Endurance, Unstoppable, Massive Life, High Armor)
  juggernaut: [
    // Row 0
    {
      id: 'juggernaut_thick_hide',
      name: 'Thick Hide',
      desc: '+100 Max Life and +40 Base Armor.',
      stats: { max_life: 100, baseArmor: 40 },
      col: 1,
      row: 0
    },
    {
      id: 'juggernaut_stone_stance',
      name: 'Stone Stance',
      desc: '+50 Base Armor and +3.0 Life Regen.',
      stats: { baseArmor: 50, lifeRegen: 3.0 },
      col: 2,
      row: 0
    },

    // Row 1
    {
      id: 'juggernaut_unyielding',
      name: 'Unyielding',
      desc: '+150 Max Life and +15 Movement Speed.',
      stats: { max_life: 150, move_speed: 15 },
      col: 0,
      row: 1,
      requires: ['juggernaut_thick_hide']
    },
    {
      id: 'juggernaut_earth_resonance',
      name: 'Earth Resonance',
      desc: '+15% All Elemental Resistances and +60 Base Armor.',
      stats: { fire_res: 15, cold_res: 15, lightning_res: 15, baseArmor: 60 },
      col: 1,
      row: 1,
      requires: ['juggernaut_thick_hide']
    },
    {
      id: 'juggernaut_enduring_flesh',
      name: 'Enduring Flesh',
      desc: '+5.0 Life Regen and +80 Max Life.',
      stats: { lifeRegen: 5.0, max_life: 80 },
      col: 2,
      row: 1,
      requires: ['juggernaut_stone_stance']
    },

    // Row 2
    {
      id: 'juggernaut_colossus_might',
      name: 'Colossus Might',
      desc: '+200 Max Life and +20 Flat Physical Damage.',
      stats: { max_life: 200, damage: 20 },
      col: 0,
      row: 2,
      requires: ['juggernaut_unyielding']
    },
    {
      id: 'juggernaut_mountain_fortitude',
      name: 'Mountain Fortitude',
      desc: '+120 Base Armor and +8% Block Chance.',
      stats: { baseArmor: 120, block: 8 },
      col: 1,
      row: 2,
      requires: ['juggernaut_earth_resonance']
    },
    {
      id: 'juggernaut_living_boulder',
      name: 'Living Boulder',
      desc: '+8.0 Life Regen and +15% Chaos Resistance.',
      stats: { lifeRegen: 8.0, chaos_res: 15 },
      col: 2,
      row: 2,
      requires: ['juggernaut_enduring_flesh']
    },

    // Row 3
    {
      id: 'juggernaut_indomitable_will',
      name: 'Indomitable Will',
      desc: '+250 Max Life, +80 Base Armor, and +5.0 Life Regen.',
      stats: { max_life: 250, baseArmor: 80, lifeRegen: 5.0 },
      col: 0,
      row: 3,
      requires: ['juggernaut_colossus_might']
    },
    {
      id: 'juggernaut_titan_form',
      name: 'Titan Form',
      desc: '+200 Base Armor, +10% Block Chance, and +30 Flat Physical Damage.',
      stats: { baseArmor: 200, block: 10, damage: 30 },
      col: 1,
      row: 3,
      requires: ['juggernaut_mountain_fortitude']
    }
  ],

  // =========================================================================
  // MAGE PATHS
  // =========================================================================

  // 4. PYROMANCER (Conflagration, High Burning, Fire Spikes, Mana Regen)
  pyromancer: [
    // Row 0
    {
      id: 'pyromancer_spark',
      name: 'Cinder Spark',
      desc: '+25% Increased Fire Damage and +20 Flat Fire Damage.',
      stats: { inc_fire_damage: 25, damage: 20 },
      col: 0,
      row: 0
    },
    {
      id: 'pyromancer_warmth',
      name: 'Flame Heart',
      desc: '+60 Max Mana and +3.0 Mana Regen.',
      stats: { maxMana: 60, manaRegen: 3.0 },
      col: 1,
      row: 0
    },

    // Row 1
    {
      id: 'pyromancer_blaze',
      name: 'Blazing Trail',
      desc: '+35% Increased Fire Damage and +15 Movement Speed.',
      stats: { inc_fire_damage: 35, move_speed: 15 },
      col: 0,
      row: 1,
      requires: ['pyromancer_spark']
    },
    {
      id: 'pyromancer_pyre',
      name: 'Pyre Catalyst',
      desc: '+30 Flat Fire Damage and +5.0 Mana Regen.',
      stats: { damage: 30, manaRegen: 5.0 },
      col: 1,
      row: 1,
      requires: ['pyromancer_spark', 'pyromancer_warmth']
    },
    {
      id: 'pyromancer_combustion',
      name: 'Combustion',
      desc: '+8% Critical Strike Chance and +25% Fire Critical Multiplier.',
      stats: { crit_chance: 8, crit_multi: 25 },
      col: 2,
      row: 1,
      requires: ['pyromancer_warmth']
    },

    // Row 2
    {
      id: 'pyromancer_inferno',
      name: 'Inferno Tempest',
      desc: '+45% Increased Fire Damage and +25 Flat Fire Damage.',
      stats: { inc_fire_damage: 45, damage: 25 },
      col: 0,
      row: 2,
      requires: ['pyromancer_blaze']
    },
    {
      id: 'pyromancer_scorch_shield',
      name: 'Scorched Barrier',
      desc: '+100 Max Mana, +50 Energy Shield, and +25% Fire Resistance.',
      stats: { maxMana: 100, flat_energy_shield: 50, fire_res: 25 },
      col: 1,
      row: 2,
      requires: ['pyromancer_pyre']
    },
    {
      id: 'pyromancer_conflagration',
      name: 'Conflagration',
      desc: '+12% Critical Strike Chance and +40% Fire Critical Multiplier.',
      stats: { crit_chance: 12, crit_multi: 40 },
      col: 2,
      row: 2,
      requires: ['pyromancer_combustion']
    },

    // Row 3
    {
      id: 'pyromancer_supernova',
      name: 'Supernova',
      desc: '+50 Flat Fire Damage and +50% Increased Fire Damage.',
      stats: { damage: 50, inc_fire_damage: 50 },
      col: 0,
      row: 3,
      requires: ['pyromancer_inferno']
    },
    {
      id: 'pyromancer_lord_of_ashes',
      name: 'Lord of Ashes',
      desc: '+40 Flat Fire Damage, +8.0 Mana Regen, and +15% Cast Speed.',
      stats: { damage: 40, manaRegen: 8.0, action_speed: 15 },
      col: 1,
      row: 3,
      requires: ['pyromancer_scorch_shield']
    }
  ],

  // 5. CRYOMANCER (Frost Monarch, Shatter, Energy Shield, Cold Resist)
  cryomancer: [
    // Row 0
    {
      id: 'cryo_frostbite',
      name: 'Frostbite',
      desc: '+25% Increased Cold Damage and +15 Flat Cold Damage.',
      stats: { inc_cold_damage: 25, damage: 15 },
      col: 1,
      row: 0
    },
    {
      id: 'cryo_ice_armor',
      name: 'Glacial Armor',
      desc: '+50 Base Armor and +40 Energy Shield.',
      stats: { baseArmor: 50, flat_energy_shield: 40 },
      col: 2,
      row: 0
    },

    // Row 1
    {
      id: 'cryo_chilling_gust',
      name: 'Chilling Gust',
      desc: '+30% Increased Cold Damage and +15 Movement Speed.',
      stats: { inc_cold_damage: 30, move_speed: 15 },
      col: 0,
      row: 1,
      requires: ['cryo_frostbite']
    },
    {
      id: 'cryo_permafrost',
      name: 'Permafrost',
      desc: '+80 Max Mana, +20 Flat Cold Damage, and +2.5 Mana Regen.',
      stats: { maxMana: 80, damage: 20, manaRegen: 2.5 },
      col: 1,
      row: 1,
      requires: ['cryo_frostbite']
    },
    {
      id: 'cryo_shatter_crystal',
      name: 'Crystal Carapace',
      desc: '+80 Energy Shield and +25% Cold Resistance.',
      stats: { flat_energy_shield: 80, cold_res: 25 },
      col: 2,
      row: 1,
      requires: ['cryo_ice_armor']
    },

    // Row 2
    {
      id: 'cryo_blizzard',
      name: 'Blizzard King',
      desc: '+45% Increased Cold Damage and +25 Flat Cold Damage.',
      stats: { inc_cold_damage: 45, damage: 25 },
      col: 0,
      row: 2,
      requires: ['cryo_chilling_gust']
    },
    {
      id: 'cryo_ice_barrier',
      name: 'Glacial Bulwark',
      desc: '+120 Energy Shield, +60 Base Armor, and +6% Block Chance.',
      stats: { flat_energy_shield: 120, baseArmor: 60, block: 6 },
      col: 1,
      row: 2,
      requires: ['cryo_permafrost', 'cryo_shatter_crystal']
    },
    {
      id: 'cryo_frozen_shards',
      name: 'Shatter Shards',
      desc: '+10% Critical Strike Chance and +35% Cold Critical Multiplier.',
      stats: { crit_chance: 10, crit_multi: 35 },
      col: 2,
      row: 2,
      requires: ['cryo_shatter_crystal']
    },

    // Row 3
    {
      id: 'cryo_absolute_zero',
      name: 'Absolute Zero',
      desc: '+50 Flat Cold Damage and +40% Increased Cold Damage.',
      stats: { damage: 50, inc_cold_damage: 40 },
      col: 0,
      row: 3,
      requires: ['cryo_blizzard']
    },
    {
      id: 'cryo_frost_monarch',
      name: 'Frost Monarch',
      desc: '+160 Energy Shield, +100 Max Mana, and +15% Cast Speed.',
      stats: { flat_energy_shield: 160, maxMana: 100, action_speed: 15 },
      col: 1,
      row: 3,
      requires: ['cryo_ice_barrier']
    }
  ],

  // 6. STORMCALLER (Thunder, Cascading Lightning, Movement Speed, Critical Strikes)
  stormcaller: [
    // Row 0
    {
      id: 'storm_spark',
      name: 'Static Charge',
      desc: '+25% Increased Lightning Damage and +15 Movement Speed.',
      stats: { inc_lightning_damage: 25, move_speed: 15 },
      col: 0,
      row: 0
    },
    {
      id: 'storm_surge',
      name: 'Volt Surge',
      desc: '+20 Flat Lightning Damage and +50 Max Mana.',
      stats: { damage: 20, maxMana: 50 },
      col: 1,
      row: 0
    },

    // Row 1
    {
      id: 'storm_cyclone',
      name: 'Gale Velocity',
      desc: '+25 Movement Speed and +8% Attack/Cast Speed.',
      stats: { move_speed: 25, action_speed: 8 },
      col: 0,
      row: 1,
      requires: ['storm_spark']
    },
    {
      id: 'storm_lightning_rod',
      name: 'Lightning Rod',
      desc: '+35% Increased Lightning Damage and +25 Flat Lightning Damage.',
      stats: { inc_lightning_damage: 35, damage: 25 },
      col: 1,
      row: 1,
      requires: ['storm_spark', 'storm_surge']
    },
    {
      id: 'storm_overcharge',
      name: 'Overcharge',
      desc: '+10% Critical Strike Chance and +25% Lightning Resistance.',
      stats: { crit_chance: 10, lightning_res: 25 },
      col: 2,
      row: 1,
      requires: ['storm_surge']
    },

    // Row 2
    {
      id: 'storm_thunderclap',
      name: 'Thunderclap',
      desc: '+35 Flat Lightning Damage and +12% Cast Speed.',
      stats: { damage: 35, action_speed: 12 },
      col: 0,
      row: 2,
      requires: ['storm_cyclone']
    },
    {
      id: 'storm_arcane_conduit',
      name: 'Arcane Conduit',
      desc: '+100 Max Mana, +6.0 Mana Regen, and +60 Energy Shield.',
      stats: { maxMana: 100, manaRegen: 6.0, flat_energy_shield: 60 },
      col: 1,
      row: 2,
      requires: ['storm_lightning_rod']
    },
    {
      id: 'storm_high_voltage',
      name: 'High Voltage',
      desc: '+14% Critical Strike Chance and +45% Critical Multiplier.',
      stats: { crit_chance: 14, crit_multi: 45 },
      col: 2,
      row: 2,
      requires: ['storm_overcharge']
    },

    // Row 3
    {
      id: 'storm_wrath_of_heavens',
      name: 'Wrath of Heavens',
      desc: '+55 Flat Lightning Damage and +45% Increased Lightning Damage.',
      stats: { damage: 55, inc_lightning_damage: 45 },
      col: 0,
      row: 3,
      requires: ['storm_thunderclap']
    },
    {
      id: 'storm_tempest_lord',
      name: 'Tempest Lord',
      desc: '+40 Flat Lightning Damage, +20 Movement Speed, and +15% Cast Speed.',
      stats: { damage: 40, move_speed: 20, action_speed: 15 },
      col: 1,
      row: 3,
      requires: ['storm_arcane_conduit']
    }
  ],

  // =========================================================================
  // HUNTER PATHS
  // =========================================================================

  // 7. DEADEYE (Marksmanship, High Velocity, Physical Projectiles, Bleed)
  deadeye: [
    // Row 0
    {
      id: 'deadeye_quickdraw',
      name: 'Quickdraw',
      desc: '+20 Movement Speed and +15 Flat Physical Damage.',
      stats: { move_speed: 20, damage: 15 },
      col: 0,
      row: 0
    },
    {
      id: 'deadeye_eagle_eye',
      name: 'Eagle Eye',
      desc: '+20% Increased Physical Damage and +6% Critical Chance.',
      stats: { inc_physical_damage: 20, crit_chance: 6 },
      col: 2,
      row: 0
    },

    // Row 1
    {
      id: 'deadeye_tailwind',
      name: 'Tailwind',
      desc: '+25 Movement Speed and +10% Attack Speed.',
      stats: { move_speed: 25, action_speed: 10 },
      col: 0,
      row: 1,
      requires: ['deadeye_quickdraw']
    },
    {
      id: 'deadeye_fletching',
      name: 'Point Blank',
      desc: '+25 Flat Physical Damage and +15% Increased Physical Damage.',
      stats: { damage: 25, inc_physical_damage: 15 },
      col: 1,
      row: 1,
      requires: ['deadeye_quickdraw', 'deadeye_eagle_eye']
    },
    {
      id: 'deadeye_far_shot',
      name: 'Far Shot',
      desc: '+10% Critical Strike Chance and +30% Critical Multiplier.',
      stats: { crit_chance: 10, crit_multi: 30 },
      col: 2,
      row: 1,
      requires: ['deadeye_eagle_eye']
    },

    // Row 2
    {
      id: 'deadeye_ricochet',
      name: 'Ricochet',
      desc: '+35 Flat Physical Damage and +15% Attack Speed.',
      stats: { damage: 35, action_speed: 15 },
      col: 0,
      row: 2,
      requires: ['deadeye_tailwind']
    },
    {
      id: 'deadeye_rupture',
      name: 'Rupture',
      desc: '+30% Increased Physical Damage and +80 Max Life.',
      stats: { inc_physical_damage: 30, max_life: 80 },
      col: 1,
      row: 2,
      requires: ['deadeye_fletching']
    },
    {
      id: 'deadeye_deadly_aim',
      name: 'Deadly Aim',
      desc: '+14% Critical Strike Chance and +45% Critical Multiplier.',
      stats: { crit_chance: 14, crit_multi: 45 },
      col: 2,
      row: 2,
      requires: ['deadeye_far_shot']
    },

    // Row 3
    {
      id: 'deadeye_gathering_winds',
      name: 'Gathering Winds',
      desc: '+35 Movement Speed, +15% Attack Speed, and +20 Flat Physical Damage.',
      stats: { move_speed: 35, action_speed: 15, damage: 20 },
      col: 0,
      row: 3,
      requires: ['deadeye_ricochet']
    },
    {
      id: 'deadeye_endless_munitions',
      name: 'Endless Munitions',
      desc: '+50 Flat Physical Damage and +40% Increased Physical Damage.',
      stats: { damage: 50, inc_physical_damage: 40 },
      col: 1,
      row: 3,
      requires: ['deadeye_rupture']
    }
  ],

  // 8. BEASTMASTER (Companion, Feral Vitality, Life Regen, Pack Power)
  beastmaster: [
    // Row 0
    {
      id: 'beast_pack_leader',
      name: 'Pack Leader',
      desc: '+80 Max Life and +15 Flat Physical Damage.',
      stats: { max_life: 80, damage: 15 },
      col: 1,
      row: 0
    },
    {
      id: 'beast_feral_instinct',
      name: 'Feral Instinct',
      desc: '+3.0 Life Regen and +15 Movement Speed.',
      stats: { lifeRegen: 3.0, move_speed: 15 },
      col: 2,
      row: 0
    },

    // Row 1
    {
      id: 'beast_primal_roar',
      name: 'Primal Roar',
      desc: '+25% Increased Physical Damage and +10% Attack Speed.',
      stats: { inc_physical_damage: 25, action_speed: 10 },
      col: 0,
      row: 1,
      requires: ['beast_pack_leader']
    },
    {
      id: 'beast_symbiosis',
      name: 'Symbiosis',
      desc: '+120 Max Life, +5.0 Life Regen, and +40 Base Armor.',
      stats: { max_life: 120, lifeRegen: 5.0, baseArmor: 40 },
      col: 1,
      row: 1,
      requires: ['beast_pack_leader']
    },
    {
      id: 'beast_stalking_panther',
      name: 'Stalking Panther',
      desc: '+20 Movement Speed and +8% Critical Strike Chance.',
      stats: { move_speed: 20, crit_chance: 8 },
      col: 2,
      row: 1,
      requires: ['beast_feral_instinct']
    },

    // Row 2
    {
      id: 'beast_savage_rend',
      name: 'Savage Rend',
      desc: '+35 Flat Physical Damage and +15% Attack Speed.',
      stats: { damage: 35, action_speed: 15 },
      col: 0,
      row: 2,
      requires: ['beast_primal_roar']
    },
    {
      id: 'beast_alpha_call',
      name: 'Alpha Presence',
      desc: '+180 Max Life and +7.0 Life Regen.',
      stats: { max_life: 180, lifeRegen: 7.0 },
      col: 1,
      row: 2,
      requires: ['beast_symbiosis']
    },
    {
      id: 'beast_furious_pack',
      name: 'Apex Predator',
      desc: '+12% Critical Strike Chance and +40% Critical Multiplier.',
      stats: { crit_chance: 12, crit_multi: 40 },
      col: 2,
      row: 2,
      requires: ['beast_stalking_panther']
    },

    // Row 3
    {
      id: 'beast_great_bear_heart',
      name: 'Great Bear Heart',
      desc: '+250 Max Life, +80 Base Armor, and +6.0 Life Regen.',
      stats: { max_life: 250, baseArmor: 80, lifeRegen: 6.0 },
      col: 1,
      row: 3,
      requires: ['beast_alpha_call']
    },
    {
      id: 'beast_untamed_wrath',
      name: 'Untamed Wrath',
      desc: '+50 Flat Physical Damage and +15% Movement Speed.',
      stats: { damage: 50, move_speed: 15 },
      col: 2,
      row: 3,
      requires: ['beast_furious_pack']
    }
  ],

  // 9. TRAPPER (Sapper Saboteur, Explosive Traps, Elemental / Chaos)
  trapper: [
    // Row 0
    {
      id: 'trap_cluster',
      name: 'Cluster Sapper',
      desc: '+20 Flat Elemental Damage and +50 Max Mana.',
      stats: { damage: 20, maxMana: 50 },
      col: 0,
      row: 0
    },
    {
      id: 'trap_spring_loader',
      name: 'Spring Loader',
      desc: '+15 Movement Speed and +20 Base Armor.',
      stats: { move_speed: 15, baseArmor: 20 },
      col: 1,
      row: 0
    },

    // Row 1
    {
      id: 'trap_chain_reaction',
      name: 'Chain Reaction',
      desc: '+30% Increased Elemental Damage and +10% Attack/Cast Speed.',
      stats: { inc_elemental_damage: 30, action_speed: 10 },
      col: 0,
      row: 1,
      requires: ['trap_cluster']
    },
    {
      id: 'trap_demolitions',
      name: 'Demolitions Expert',
      desc: '+30 Flat Elemental Damage and +80 Max Life.',
      stats: { damage: 30, max_life: 80 },
      col: 1,
      row: 1,
      requires: ['trap_cluster', 'trap_spring_loader']
    },
    {
      id: 'trap_minefield',
      name: 'Minefield',
      desc: '+8% Critical Strike Chance and +25% Critical Multiplier.',
      stats: { crit_chance: 8, crit_multi: 25 },
      col: 2,
      row: 1,
      requires: ['trap_spring_loader']
    },

    // Row 2
    {
      id: 'trap_pyroclast',
      name: 'Pyroclast Traps',
      desc: '+35% Increased Fire & Cold Damage and +25 Flat Damage.',
      stats: { inc_fire_damage: 35, inc_cold_damage: 35, damage: 25 },
      col: 0,
      row: 2,
      requires: ['trap_chain_reaction']
    },
    {
      id: 'trap_saboteur_wit',
      name: 'Saboteur Wit',
      desc: '+100 Max Mana, +5.0 Mana Regen, and +60 Energy Shield.',
      stats: { maxMana: 100, manaRegen: 5.0, flat_energy_shield: 60 },
      col: 1,
      row: 2,
      requires: ['trap_demolitions']
    },
    {
      id: 'trap_blast_specialist',
      name: 'Blast Specialist',
      desc: '+12% Critical Strike Chance and +40% Critical Multiplier.',
      stats: { crit_chance: 12, crit_multi: 40 },
      col: 2,
      row: 2,
      requires: ['trap_minefield']
    },

    // Row 3
    {
      id: 'trap_high_explosive',
      name: 'High Explosive Payload',
      desc: '+50 Flat Elemental Damage and +40% Increased Elemental Damage.',
      stats: { damage: 50, inc_elemental_damage: 40 },
      col: 0,
      row: 3,
      requires: ['trap_pyroclast']
    },
    {
      id: 'trap_master_saboteur',
      name: 'Master Saboteur',
      desc: '+40 Flat Damage, +20 Movement Speed, and +15% Cast Speed.',
      stats: { damage: 40, move_speed: 20, action_speed: 15 },
      col: 1,
      row: 3,
      requires: ['trap_saboteur_wit']
    }
  ],

  // =========================================================================
  // ROGUE PATHS
  // =========================================================================

  // 10. ASSASSIN (Shadow Executioner, Ambush, Critical Strikes, Chaos / Poison)
  assassin: [
    // Row 0
    {
      id: 'assassin_toxic_blade',
      name: 'Toxic Blade',
      desc: '+20 Flat Chaos Damage and +15 Movement Speed.',
      stats: { damage: 20, move_speed: 15 },
      col: 0,
      row: 0
    },
    {
      id: 'assassin_keen_edge',
      name: 'Keen Edge',
      desc: '+8% Critical Strike Chance and +20% Critical Multiplier.',
      stats: { crit_chance: 8, crit_multi: 20 },
      col: 1,
      row: 0
    },

    // Row 1
    {
      id: 'assassin_noxious_strike',
      name: 'Noxious Strike',
      desc: '+30% Increased Chaos Damage and +20 Flat Physical Damage.',
      stats: { inc_chaos_damage: 30, damage: 20 },
      col: 0,
      row: 1,
      requires: ['assassin_toxic_blade']
    },
    {
      id: 'assassin_shadow_stalker',
      name: 'Shadow Stalker',
      desc: '+25 Movement Speed and +10% Attack Speed.',
      stats: { move_speed: 25, action_speed: 10 },
      col: 1,
      row: 1,
      requires: ['assassin_toxic_blade', 'assassin_keen_edge']
    },
    {
      id: 'assassin_cold_blooded',
      name: 'Cold Blooded',
      desc: '+12% Critical Strike Chance and +30% Critical Multiplier.',
      stats: { crit_chance: 12, crit_multi: 30 },
      col: 2,
      row: 1,
      requires: ['assassin_keen_edge']
    },

    // Row 2
    {
      id: 'assassin_viper_venom',
      name: 'Viper Venom',
      desc: '+40 Flat Chaos Damage and +35% Increased Chaos Damage.',
      stats: { damage: 40, inc_chaos_damage: 35 },
      col: 0,
      row: 2,
      requires: ['assassin_noxious_strike']
    },
    {
      id: 'assassin_mist_walker',
      name: 'Mist Walker',
      desc: '+80 Max Life, +50 Base Armor, and +25 Movement Speed.',
      stats: { max_life: 80, baseArmor: 50, move_speed: 25 },
      col: 1,
      row: 2,
      requires: ['assassin_shadow_stalker']
    },
    {
      id: 'assassin_ambush_assassinate',
      name: 'Ambush & Assassinate',
      desc: '+16% Critical Strike Chance and +50% Critical Multiplier.',
      stats: { crit_chance: 16, crit_multi: 50 },
      col: 2,
      row: 2,
      requires: ['assassin_cold_blooded']
    },

    // Row 3
    {
      id: 'assassin_executioner',
      name: 'Master Executioner',
      desc: '+50 Flat Chaos Damage and +15% Attack Speed.',
      stats: { damage: 50, action_speed: 15 },
      col: 0,
      row: 3,
      requires: ['assassin_viper_venom']
    },
    {
      id: 'assassin_deadly_infusion',
      name: 'Deadly Infusion',
      desc: '+20% Critical Strike Chance, +50% Critical Multiplier, and +20 Movement Speed.',
      stats: { crit_chance: 20, crit_multi: 50, move_speed: 20 },
      col: 2,
      row: 3,
      requires: ['assassin_ambush_assassinate']
    }
  ],

  // 11. TRICKSTER (Ghostwalker, Evasion, Mana & Energy Shield Weave, Speed)
  trickster: [
    // Row 0
    {
      id: 'trickster_weave_the_unseen',
      name: 'Weave The Unseen',
      desc: '+20 Movement Speed and +40 Energy Shield.',
      stats: { move_speed: 20, flat_energy_shield: 40 },
      col: 1,
      row: 0
    },
    {
      id: 'trickster_ghost_dance',
      name: 'Ghost Dance',
      desc: '+40 Base Armor and +50 Max Mana.',
      stats: { baseArmor: 40, maxMana: 50 },
      col: 2,
      row: 0
    },

    // Row 1
    {
      id: 'trickster_escape_artist',
      name: 'Escape Artist',
      desc: '+80 Energy Shield and +25 Movement Speed.',
      stats: { flat_energy_shield: 80, move_speed: 25 },
      col: 0,
      row: 1,
      requires: ['trickster_weave_the_unseen']
    },
    {
      id: 'trickster_patient_reaper',
      name: 'Patient Reaper',
      desc: '+5.0 Mana Regen, +4.0 Life Regen, and +20 Flat Damage.',
      stats: { manaRegen: 5.0, lifeRegen: 4.0, damage: 20 },
      col: 1,
      row: 1,
      requires: ['trickster_weave_the_unseen', 'trickster_ghost_dance']
    },
    {
      id: 'trickster_swift_killer',
      name: 'Swift Killer',
      desc: '+12% Attack/Cast Speed and +15 Flat Chaos Damage.',
      stats: { action_speed: 12, damage: 15 },
      col: 2,
      row: 1,
      requires: ['trickster_ghost_dance']
    },

    // Row 2
    {
      id: 'trickster_soul_drinker',
      name: 'Soul Drinker',
      desc: '+120 Energy Shield, +15 Movement Speed, and +20% Chaos Damage.',
      stats: { flat_energy_shield: 120, move_speed: 15, inc_chaos_damage: 20 },
      col: 0,
      row: 2,
      requires: ['trickster_escape_artist']
    },
    {
      id: 'trickster_polymath',
      name: 'Polymath',
      desc: '+100 Max Life, +100 Max Mana, and +30 Flat Damage.',
      stats: { max_life: 100, maxMana: 100, damage: 30 },
      col: 1,
      row: 2,
      requires: ['trickster_patient_reaper']
    },
    {
      id: 'trickster_prolonged_pain',
      name: 'Prolonged Pain',
      desc: '+35% Increased Chaos & Cold Damage and +15% Chaos Resistance.',
      stats: { inc_chaos_damage: 35, inc_cold_damage: 35, chaos_res: 15 },
      col: 2,
      row: 2,
      requires: ['trickster_swift_killer']
    },

    // Row 3
    {
      id: 'trickster_spellbreaker',
      name: 'Spellbreaker',
      desc: '+160 Energy Shield and +15% All Elemental Resistances.',
      stats: { flat_energy_shield: 160, fire_res: 15, cold_res: 15, lightning_res: 15 },
      col: 0,
      row: 3,
      requires: ['trickster_soul_drinker']
    },
    {
      id: 'trickster_harness_the_void',
      name: 'Harness The Void',
      desc: '+50 Flat Chaos Damage and +15% Action Speed.',
      stats: { damage: 50, action_speed: 15 },
      col: 1,
      row: 3,
      requires: ['trickster_polymath']
    }
  ],

  // 12. BLOODWEAVER (Crimson Siphon, Vampiric Life Leech, Blood & Physical)
  bloodweaver: [
    // Row 0
    {
      id: 'blood_crimson_touch',
      name: 'Crimson Touch',
      desc: '+80 Max Life and +15 Flat Physical Damage.',
      stats: { max_life: 80, damage: 15 },
      col: 0,
      row: 0
    },
    {
      id: 'blood_vampiric_rite',
      name: 'Vampiric Rite',
      desc: '+4.0 Life Regen and +40 Base Armor.',
      stats: { lifeRegen: 4.0, baseArmor: 40 },
      col: 1,
      row: 0
    },

    // Row 1
    {
      id: 'blood_hemorrhage',
      name: 'Hemorrhage',
      desc: '+25% Increased Physical Damage and +10 Movement Speed.',
      stats: { inc_physical_damage: 25, move_speed: 10 },
      col: 0,
      row: 1,
      requires: ['blood_crimson_touch']
    },
    {
      id: 'blood_sanguine_veil',
      name: 'Sanguine Veil',
      desc: '+120 Max Life, +5.0 Life Regen, and +50 Base Armor.',
      stats: { max_life: 120, lifeRegen: 5.0, baseArmor: 50 },
      col: 1,
      row: 1,
      requires: ['blood_crimson_touch', 'blood_vampiric_rite']
    },
    {
      id: 'blood_cruor_slash',
      name: 'Cruor Slash',
      desc: '+8% Critical Strike Chance and +25% Critical Multiplier.',
      stats: { crit_chance: 8, crit_multi: 25 },
      col: 2,
      row: 1,
      requires: ['blood_vampiric_rite']
    },

    // Row 2
    {
      id: 'blood_blood_tithe',
      name: 'Blood Tithe',
      desc: '+35 Flat Physical Damage and +15% Attack Speed.',
      stats: { damage: 35, action_speed: 15 },
      col: 0,
      row: 2,
      requires: ['blood_hemorrhage']
    },
    {
      id: 'blood_transfusion',
      name: 'Transfusion',
      desc: '+180 Max Life and +8.0 Life Regen.',
      stats: { max_life: 180, lifeRegen: 8.0 },
      col: 1,
      row: 2,
      requires: ['blood_sanguine_veil']
    },
    {
      id: 'blood_coagulation',
      name: 'Coagulation',
      desc: '+100 Base Armor, +8% Block Chance, and +15% Chaos Resistance.',
      stats: { baseArmor: 100, block: 8, chaos_res: 15 },
      col: 2,
      row: 2,
      requires: ['blood_cruor_slash']
    },

    // Row 3
    {
      id: 'blood_crimson_feast',
      name: 'Crimson Feast',
      desc: '+50 Flat Physical Damage and +10.0 Life Regen.',
      stats: { damage: 50, lifeRegen: 10.0 },
      col: 0,
      row: 3,
      requires: ['blood_blood_tithe']
    },
    {
      id: 'blood_apex_siphon',
      name: 'Apex Siphon',
      desc: '+250 Max Life, +80 Base Armor, and +30 Flat Physical Damage.',
      stats: { max_life: 250, baseArmor: 80, damage: 30 },
      col: 1,
      row: 3,
      requires: ['blood_transfusion']
    }
  ]
};
