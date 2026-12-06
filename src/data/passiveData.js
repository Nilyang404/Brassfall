// Passive tree content. Layout lives in ./passives.js; this file is only names and modifiers.
// A node is [name, mods, kind?] where mods is any source shape understood by systems/stats.js.
const tag = (t, mods) => ({ mods, tag: t });
const when = (cond, mods) => ({ mods, cond });
const unless = (cond, mods) => ({ mods, cond, not: true });
const per = (counter, max, mods) => ({ mods, per: counter, max });

/**
 * Six spokes. `nodes` are s{i}n0..n4 (centre outward, n4 is the keystone);
 * `forkA` is s{i}n5 → s{i}n6 (clockwise side), `forkB` is s{i}n7 → s{i}n8.
 */
export const SPOKES = [
  { theme: 'Brutality', color: '#d9b08c',
    nodes: [
      ['Hammered Edge', { incPhys: 12 }],
      ['Heavy Gauge', { incPhys: 12, addPhys: 2 }],
      ['Forgehammer', { incPhys: 25, incArea: 12 }, 'notable'],
      ['Crushing Weight', { incDamage: 10, critMulti: 15 }],
      ['Glass Engine', { moreDamage: 40, moreLife: -25 }, 'keystone'],
    ],
    forkA: [
      ['Drop Forge', [{ incPhys: 8 }, tag('melee', { incDamage: 10 })]],
      ["Scrapper's Verdict", { cullThreshold: 10, moreVsLowLife: 20 }, 'notable'],
    ],
    forkB: [
      ['Dense Alloy', { incPhys: 10, armour: 30 }],
      ['Giantbreaker', { moreVsElite: 15, incPhys: 20 }, 'notable'],
    ] },
  { theme: 'Cinder', color: '#ff7a3a',
    nodes: [
      ['Kindling', { incFire: 12 }],
      ['Stoked Coals', { incFire: 10, igniteChance: 10 }],
      ['Slagheart', { physAsFire: 20, incFire: 15 }, 'notable'],
      ['Lingering Heat', { incIgnite: 25, igniteChance: 10 }],
      ['Conflagration', { moreIgnite: 100, moreDamage: -15 }, 'keystone'],
    ],
    forkA: [
      ['Bellows', { incFire: 10, incArea: 6 }],
      ['Wildfire Protocol', { igniteSpread: 1, incIgnite: 20 }, 'notable'],
    ],
    forkB: [
      ['Hot Rivets', { addFire: 3, igniteChance: 8 }],
      ['Scorched Earth', { moreVsBurning: 18, incFire: 15 }, 'notable'],
    ] },
  { theme: 'Storm', color: '#7fd4ff',
    nodes: [
      ['Static Charge', { incLightning: 12 }],
      ['Live Wire', { incLightning: 10, shockChance: 10 }],
      ['Arc Lattice', { chain: 1, incLightning: 15 }, 'notable'],
      ['Capacitor', { mana: 20, incManaRegen: 20 }],
      ['Overload', { chain: 2, shockChance: 25, moreCost: 30 }, 'keystone'],
    ],
    forkA: [
      ['Induction Loop', { incLightning: 10, shockChance: 8 }],
      ['Grounding Fault', { shockEffect: 20, moreVsShocked: 12 }, 'notable'],
    ],
    forkB: [
      ['Step-Up Coil', { incLightning: 8, mana: 15 }],
      ['Brownout Reserve', [{ incMana: 10 }, when('lowMana', { incDamage: 35, incManaRegen: 60 })], 'notable'],
    ] },
  { theme: 'Precision', color: '#b6f09c',
    nodes: [
      ['Fine Tolerances', { critChance: 20 }],
      ['Quick Release', { incSpeed: 6 }],
      ['Deadeye Calibration', { projectiles: 1, incProjSpeed: 15 }, 'notable'],
      ['Weak Points', { critMulti: 20, critChance: 15 }],
      ['Clockwork Tempo', { moreSpeed: 25, moreCost: 40 }, 'keystone'],
    ],
    forkA: [
      ['Hairspring', { critChance: 18 }],
      ['Opening Gambit', { moreVsFullLife: 25, critChance: 25 }, 'notable'],
    ],
    forkB: [
      ["Jeweller's Loupe", { critMulti: 15 }],
      ['Zeroed Sights', [{ critFlat: 2 }, tag('projectile', { critMulti: 30, incProjSpeed: 15 })], 'notable'],
    ] },
  { theme: 'Bulwark', color: '#ff8fa3',
    nodes: [
      ['Thick Plating', { life: 20 }],
      ['Reinforced Frame', { incLife: 6, armour: 40 }],
      ['Boilerplate Skin', { incLife: 12, allRes: 12 }, 'notable'],
      ['Self-Repair', { lifeRegenPct: 1, lifeOnKill: 3 }],
      ['Iron Constitution', { moreLife: 35, moreDamage: -12 }, 'keystone'],
    ],
    forkA: [
      ['Gasket Seals', { incLife: 5, allRes: 5 }],
      ['Hardened Response', [{ incLife: 8 }, when('recentHit', { armour: 150, allRes: 10 })], 'notable'],
    ],
    forkB: [
      ['Arterial Line', { life: 15, lifeOnHit: 1 }],
      ['Heartpump Circuit', [{ bloodCost: 1, lifeRegenPct: 1.5 }, per('missingLife', 8, { moreDamage: 4 })], 'keystone'],
    ] },
  { theme: 'Herald', color: '#ffd24a',
    nodes: [
      ['Attunement', { incHerald: 15 }],
      ['Wide Resonance', { incArea: 8, mana: 15 }],
      ['Resonant Core', { incHerald: 30, heraldArea: 15 }, 'notable'],
      ['Feedback Loop', { incHerald: 15, manaOnKill: 2 }],
      ['Chain Reaction', { moreHerald: 60, heraldArea: 30, moreDamage: -20 }, 'keystone'],
    ],
    forkA: [
      ['Tuning Fork', { incHerald: 12, heraldArea: 8 }],
      ['Three-Part Harmony', per('heralds', 3, { incDamage: 10, incHerald: 12 }), 'notable'],
    ],
    forkB: [
      ['Lean Reserve', { moreReserve: -8, mana: 10 }],
      ['Efficient Broadcast', { moreReserve: -20, incMana: 10 }, 'notable'],
    ] },
];

/** c{i}: bridges spoke i and spoke i+1, and is the root of cluster i. */
export const CONNECTORS = [
  ['Tempering', { incDamage: 8 }], ['Conductive Alloy', { mana: 15 }], ['Oiled Joints', { incSpeed: 4 }],
  ['Shock Absorbers', { allRes: 8 }], ['Ballast', { life: 12 }], ['Light Frame', { moveSpeed: 5 }],
];

/**
 * Cluster i sits between spoke i and spoke i+1 and hangs off connector c{i}.
 * Node ids: g{i}n0 (entry), g{i}a0 → g{i}a1 (notable), g{i}b0 → g{i}b1 (notable),
 * g{i}m (links both notables), g{i}k (keystone, reachable from either notable).
 */
export const CLUSTERS = [
  { theme: 'Hammerworks', color: '#e08a5a',
    n0: ['Close Quarters', tag('melee', { incDamage: 12 })],
    a0: ['Follow Through', tag('melee', { incArea: 10, incDamage: 8 })],
    a1: ['Ram Assembly', [{ life: 15 }, tag('melee', { incDamage: 30, incKnockback: 40 })], 'notable'],
    b0: ['Bloodied Knuckles', [{ lifeOnHit: 1 }, tag('melee', { incSpeed: 6 })]],
    b1: ["Brawler's Rhythm", [tag('melee', { incSpeed: 12, leech: 0.8 }), { mods: { incDamage: 20 }, tag: 'melee', cond: 'recentHit' }], 'notable'],
    m: ['Braced Stance', { armour: 40, life: 10 }],
    k: ['Anvil Doctrine', [tag('melee', { moreDamage: 40, incKnockback: 50 }), tag(['projectile', 'chain'], { moreDamage: -40 }), { moveSpeed: -10 }], 'keystone'] },
  { theme: 'Pressure', color: '#f2c14e',
    n0: ['Steady Feed', tag('channel', { incDamage: 12 })],
    a0: ['Open Valve', tag('channel', { incSpeed: 6 })],
    a1: ['Sustained Burn', [tag('channel', { incDamage: 25, incArea: 15 }), when('channeling', { manaRegen: 4 })], 'notable'],
    b0: ['Insulated Grip', [{ mana: 10 }, when('channeling', { armour: 60 })]],
    b1: ['Unbroken Stream', [when('channeling', { moreTaken: -10, lifeRegenPct: 1 }), tag('channel', { incDamage: 15 })], 'notable'],
    m: ['Fuel Economy', tag('channel', { moreCost: -12 })],
    k: ['Redline', [tag('channel', { moreSpeed: 30, moreDamage: 20 }), when('channeling', { moreTaken: 20 })], 'keystone'] },
  { theme: 'Artifice', color: '#c9a0ff',
    n0: ['Spare Parts', tag('construct', { incDamage: 12 })],
    a0: ['Quick Assembly', tag('construct', { incSpeed: 8 })],
    a1: ['Gun Line', [{ maxSentries: 1 }, per('sentries', 6, { incDamage: 6 })], 'notable'],
    b0: ['Packed Charges', tag('construct', { incArea: 10, incDamage: 8 })],
    b1: ["Sapper's Ledger", [{ maxMines: 2 }, { mods: { incDamage: 5 }, tag: 'construct', per: 'mines', max: 8 }], 'notable'],
    m: ['Long Winding', tag('construct', { incDuration: 15 })],
    k: ['Delegated Violence', [{ maxSentries: 2, maxMines: 3 }, tag('construct', { moreDamage: 100 }), { moreDamage: -30 }], 'keystone'] },
  { theme: 'Slipstream', color: '#8fe3c8',
    n0: ['Light Footing', { dodge: 4, moveSpeed: 3 }],
    a0: ['Sidestep', { dodge: 5 }],
    a1: ['Blurred Outline', [{ dodge: 8 }, when('moving', { dodge: 8 })], 'notable'],
    b0: ['Counterweight', { dodge: 3, life: 10 }],
    b1: ['Opportunist', [{ dodge: 6 }, unless('recentHit', { critChance: 40, incDamage: 15 })], 'notable'],
    m: ['Rolling Start', when('moving', { incDamage: 10, incSpeed: 4 })],
    k: ['Slipgear', [{ dodge: 30, moveSpeed: 8, incArmour: -100 }, when('moving', { dodge: 10 })], 'keystone'] },
  { theme: 'Regulator', color: '#9fb4ff',
    n0: ['Slow Release', { incDuration: 10 }],
    a0: ['Governor', { incDuration: 8, incCdr: 5 }],
    a1: ['Long Burn', [{ incDuration: 25 }, tag('duration', { incDamage: 20 })], 'notable'],
    b0: ['Priming Charge', { incCdr: 6, mana: 10 }],
    b1: ['Hot Running', when('buffed', { incDamage: 25, incSpeed: 8, lifeRegenPct: 1 }), 'notable'],
    m: ['Escapement', tag('duration', { incArea: 12 })],
    k: ['Perpetual Motion', [{ incDuration: 60, incCdr: -25 }, when('buffed', { moreDamage: 25 }), unless('buffed', { moreDamage: -15 })], 'keystone'] },
  { theme: 'Momentum', color: '#ff5d5d',
    n0: ['First Blood', { lifeOnKill: 3, manaOnKill: 1 }],
    a0: ['Rolling Boil', when('recentKill', { incDamage: 12 })],
    a1: ['Slaughter Line', [per('recentKills', 8, { incDamage: 5 }), when('recentKill', { moveSpeed: 10 })], 'notable'],
    b0: ['Scavenger', { lifeOnKill: 4, incRarity: 6 }],
    b1: ['Grisly Ordnance', { corpseExplode: 20, incArea: 10 }, 'notable'],
    m: ['Mop Up', { moreVsLowLife: 12 }],
    k: ['Killing Tempo', [per('recentKills', 10, { moreDamage: 6, moreSpeed: 3 }), unless('recentKill', { moreDamage: -20 })], 'keystone'] },
];
