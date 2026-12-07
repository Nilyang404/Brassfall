// Belts, rings and amulets: no defences of their own, only an implicit modifier.
// [name, drop level, implicit]
const BELTS = [
  ['Rope Girdle', 1, { flaskCharges: 15 }], ['Leather Zoster', 8, { life: 25 }],
  ['Bronze Zoster', 18, { armour: 80 }], ['Silk Sash', 26, { aegis: 15 }], ['Amazon Girdle', 34, { incDamage: 12 }],
];

const RINGS = [
  ['Copper Band', 1, { life: 12 }], ['Signet Ring', 1, { mana: 20 }], ['Iron Band', 6, { addPhysToAttacks: 2 }],
  ['Ruby Ring', 8, { fireRes: 15 }], ['Sapphire Ring', 8, { coldRes: 15 }], ['Topaz Ring', 8, { lightningRes: 15 }],
  ['Pearl Ring', 14, { aegis: 12 }], ['Gold Ring', 18, { incRarity: 12 }], ['Moonstone Ring', 22, { allRes: 8 }],
  ['Obsidian Ring', 28, { styxRes: 13 }],
];

const AMULETS = [
  ['Votive Charm', 1, { lifeRegen: 2 }], ['Coral Pendant', 5, { incManaRegen: 20 }], ['Amber Pendant', 10, { life: 25 }],
  ['Lapis Pendant', 15, { incElemental: 12 }], ['Owl Pendant', 20, { critChance: 20 }], ['Gorgoneion', 28, { allRes: 10 }],
];

const make = (slot, extra) => ([name, drop, imp]) => ({ name, slot, drop, imp, tags: [slot, ...extra] });

export const JEWELLERY_BASES = [
  ...BELTS.map(make('belt', [])),
  ...RINGS.map(make('ring', ['jewellery'])),
  ...AMULETS.map(make('amulet', ['jewellery'])),
];
