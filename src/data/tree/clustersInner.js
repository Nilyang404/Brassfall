// Inner ring (A) of the passive tree: one cluster straight out from each class start and one
// between every pair of neighbouring starts. These are the archetypes a class reaches in 4–8 points.
// Five of them (strike, slam, warcry/charges, aura/herald, curse) carry a keystone, so those
// archetypes get a play-changer without a long walk (docs/TREE.md → Build paths).
//
// Cluster shape (shared by every ring, see ./build.js):
//   { id, name, color, ring, at, archetypes, small: [[name, mods] ×2], notables: [[name, mods] ×2],
//     mastery: [mods ×3–5], keystone? }
// `at` is the clock position 0–11 on the ring (0 = north, clockwise, 30° apart).
import { per, tag, when } from './util.js';

export const INNER_CLUSTERS = [
  { id: 'hoplon', name: 'Hoplon Wall', color: '#c8a46a', ring: 'A', at: 0, archetypes: ['block', 'shield', 'oneHandShield'],
    small: [['Bronze Rim', { block: 2 }], ['Shield Strap', { armour: 20, incArmour: 6 }]],
    notables: [
      ['Interlocked Shields', [{ block: 5, lifeOnBlock: 15 }, when('holdingShield', { incDamage: 15 })]],
      ['Phalanx Discipline', [{ block: 3, maxBlock: 3 }, when('recentBlock', { incDamage: 20, incSpeed: 5 })]],
    ],
    mastery: [{ lifeOnBlock: 25 }, { resolveOnBlock: 30 }, when('holdingShield', { allRes: 10, armour: 60 }), when('recentBlock', { moreTaken: -6 }),
      { mods: { incDamage: 25, incArea: 10 }, tag: 'strike', cond: 'holdingShield' }] },

  { id: 'shakenEarth', name: 'Shaken Earth', color: '#b98a5a', ring: 'A', at: 1, archetypes: ['slam', 'melee'], keystone: 'titanTread',
    small: [['Heavy Landing', tag('slam', { incDamage: 12 })], ['Wide Stance', tag('slam', { incArea: 8 })]],
    notables: [
      ['Ground Breaker', tag('slam', { incDamage: 25, incArea: 12 })],
      ['Tremor of Tartarus', [tag('slam', { incDamage: 15, incKnockback: 30 }), { physReduction: 3 }]],
    ],
    mastery: [tag('slam', { moreArea: 15 }), { cullThreshold: 5 }, tag('slam', { armourPen: 20 }), when('recentKill', { incDamage: 20 })] },

  { id: 'silverBow', name: 'Silver Bow', color: '#a9d98a', ring: 'A', at: 2, archetypes: ['bow', 'projectile'],
    small: [['Drawn Sinew', tag('bow', { incDamage: 12 })], ['Fletching', tag('bow', { incSpeed: 3, incProjSpeed: 6 })]],
    notables: [
      ['Hundredth Pelt', tag('bow', { incDamage: 25, critMulti: 15 })],
      ['Volley of Delos', tag('bow', { incSpeed: 8, pierce: 1 })],
    ],
    mastery: [tag('bow', { pierce: 2 }), { addPhysToAttacks: 6 }, tag('bow', { critChance: 40 }), { mods: { incDamage: 20 }, tag: 'bow', cond: 'moving' }] },

  { id: 'augury', name: 'Augury', color: '#e6e08a', ring: 'A', at: 3, archetypes: ['crit'],
    small: [['Keen Omen', { critChance: 15 }], ['Telling Entrails', { critMulti: 8 }]],
    notables: [
      ['Reading the Flight', { critChance: 35, critMulti: 10 }],
      ['Fatal Portent', [{ critMulti: 25 }, when('recentCrit', { incDamage: 15 })]],
    ],
    mastery: [{ insightOnCrit: 15 }, when('recentCrit', { incSpeed: 8 }), { critFlat: 1 }, when('maxInsight', { critMulti: 30 })] },

  { id: 'stolenFire', name: 'Stolen Fire', color: '#ff7a3a', ring: 'A', at: 4, archetypes: ['fire', 'spell'],
    small: [['Hollow Reed', { incFire: 12 }], ['Banked Embers', tag('spell', { incDamage: 10 })]],
    notables: [
      ['Gift of the Titan', { incFire: 25, penFire: 8 }],
      ['Pyre Litany', [tag('spell', { incDamage: 20, incSpeed: 6 }), { addFireToSpells: 4 }]],
    ],
    mastery: [{ penFire: 10 }, { igniteChance: 15, incIgnite: 20 }, { physAsFire: 15 }, tag('spell', { critChance: 40 })] },

  { id: 'harmonia', name: "Harmonia's Weave", color: '#c4a2f0', ring: 'A', at: 5, archetypes: ['elemental', 'attack', 'spell'],
    small: [['Fourfold Root', { incElemental: 10 }], ['Charged Fist', { addLightningToAttacks: 3 }]],
    notables: [
      ['Concord of Elements', { incElemental: 25, allRes: 6 }],
      ['Elemental Bride', [{ penElemental: 6 }, { addFireToAttacks: 4, addColdToAttacks: 4 }]],
    ],
    mastery: [{ penElemental: 6 }, { addLightningToSpells: 5 }, { physAsLightning: 10 }, { maxAllRes: 1 }] },

  // Strikes, and the pankration (fist-fighter) route: slots 3 and 5 and the second notable pay off
  // while Unarmed (no weapon equipped).
  { id: 'spearpoint', name: 'Spearpoint', color: '#d98c5f', ring: 'A', at: 6, archetypes: ['strike', 'melee', 'unarmed'], keystone: 'monomachia',
    small: [['Thrust', tag('strike', { incDamage: 12 })], ['Firm Footing', tag('melee', { incDamage: 8, incSpeed: 2 })],
      ['Bare Knuckles', when('unarmed', { incDamage: 14, addPhysToAttacks: 3 })], ['Hand Wraps', when('unarmed', { incSpeed: 5, critChance: 15 })]],
    notables: [
      ['Through the Gap', [tag('strike', { incDamage: 22, critChance: 25 }), { armourPen: 10 }]],
      ["Pankratiast's Grip", [tag('strike', { incSpeed: 6, incDamage: 12, lifeOnHit: 3 }), when('unarmed', { incDamage: 20, incSpeed: 6, critMulti: 15 })]],
    ],
    mastery: [tag('strike', { moreVsFullLife: 25 }), tag('strike', { critMulti: 25 }), tag('melee', { leech: 0.6 }), tag('strike', { incArea: 20 }),
      { mods: { addPhysToAttacks: 2 }, cond: 'unarmed', per: 'levels', max: 20 }] },

  { id: 'laurels', name: "Victor's Laurels", color: '#e0c050', ring: 'A', at: 7, archetypes: ['charges', 'warcry'], keystone: 'paeanVictory',
    small: [['Hot Blood', { furyOnKill: 5 }], ['Tempered Will', { incChargeDuration: 10 }]],
    notables: [
      ['Crown of Nike', [{ maxFury: 1, furyOnKill: 10 }, tag('warcry', { incArea: 20 })]],
      ['Ironbound Resolve', { maxResolve: 1, resolveOnHurt: 15 }],
    ],
    mastery: [{ maxInsight: 1, insightOnCrit: 10 }, per('fury', 5, { critChance: 10 }), per('resolve', 5, { life: 8 }), { incChargeDuration: 40 }] },

  { id: 'chorus', name: 'Choral Rites', color: '#ffd24a', ring: 'A', at: 8, archetypes: ['aura', 'reservation', 'herald'], keystone: 'manyVoices',
    small: [['Shared Breath', { reserveEff: 6 }], ['Echoing Hall', tag('aura', { incArea: 12 })]],
    notables: [
      ['Song That Binds', { reserveEff: 15, mana: 20 }],
      ['Many-Voiced Hymn', [{ incHerald: 25 }, per('heralds', 3, { incDamage: 6 })]],
    ],
    mastery: [{ reserveEff: 12 }, per('heralds', 3, { allRes: 4 }), { incManaRegen: 30 }] },

  { id: 'crossroads', name: 'Crossroads Hexes', color: '#9a7ad0', ring: 'A', at: 9, archetypes: ['curse'], keystone: 'hekateCrown',
    small: [['Whispered Name', { curseEffect: 5 }], ['Knotted Cord', tag('curse', { incDuration: 12, incArea: 8 })]],
    notables: [
      ['Three-Faced Malice', [{ curseEffect: 12 }, tag('curse', { incArea: 15 })]],
      ['Binding Tablet', [{ curseEffect: 8 }, tag('curse', { incSpeed: 15, incDuration: 15 })]],
    ],
    mastery: [{ curseEffect: 10 }, tag('curse', { incArea: 25 }), { maxCurses: 1, curseEffect: -10 }] },

  { id: 'styxOath', name: 'Oath of Styx', color: '#5fd0a0', ring: 'A', at: 10, archetypes: ['styx'],
    small: [['Black Water', { incStyx: 12 }], ['Drowned Vow', { styxRes: 6 }]],
    notables: [
      ['Unbreakable Oath', { incStyx: 25, penStyx: 8 }],
      ['River of Hate', [{ physAsStyx: 10 }, { addStyxToSpells: 4, addStyxToAttacks: 3 }]],
    ],
    mastery: [{ penStyx: 10 }, { styxRes: 20 }, { physAsStyx: 10 }, per('missingLife', 5, { incStyx: 6 })] },

  { id: 'heracles', name: "Herakles' Vigour", color: '#ff8fa3', ring: 'A', at: 11, archetypes: ['life'],
    small: [['Strong Heart', { incLife: 5 }], ['Thick Blood', { life: 12 }]],
    notables: [
      ['Labour of Twelve', { incLife: 12, lifeRegenPct: 0.5 }],
      ['Bull of Crete', { incLife: 8, life: 25 }],
    ],
    mastery: [{ lifeRegenPct: 1 }, { incLife: 6 }, { recoup: 10 }, { lifeOnKill: 8 }] },
];
