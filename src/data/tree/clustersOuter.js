// Outer ring (C) of the passive tree: twelve specialist clusters, each with a keystone on the rim.
// Shape documented in ./clustersInner.js; keystones in ./keystones.js.
import { per, tag, when } from './util.js';

export const OUTER_CLUSTERS = [
  { id: 'labrys', name: 'Labrys Grip', color: '#c86a4a', ring: 'C', at: 0, archetypes: ['twoHanded', 'attack'], keystone: 'fatedBlow',
    small: [['Broad Swing', when('twoHanded', { incDamage: 12 })], ['Full Arc', when('twoHanded', { incArea: 6, incPhys: 6 })]],
    notables: [
      ['Cleave the Bull', when('twoHanded', { incDamage: 25, critMulti: 15 })],
      ['Weight Behind It', [when('twoHanded', { incKnockback: 30, armourPen: 15 }), { life: 20 }]],
    ],
    mastery: [when('twoHanded', { critChance: 40 }), when('twoHanded', { cullThreshold: 5 }), when('twoHanded', { incSpeed: 6 }), when('twoHanded', { moreVsElite: 10 })] },

  { id: 'flaying', name: 'Flaying Knife', color: '#d0404a', ring: 'C', at: 1, archetypes: ['bleed', 'dot', 'physical'], keystone: 'marsyas',
    small: [['Opened Vein', { bleedChance: 5 }], ['Red Harvest', { incBleed: 12 }]],
    notables: [
      ['Blood on the Stone', { incBleed: 25, physDotMulti: 8 }],
      ['Torn Sinew', [{ bleedChance: 12, incBleedDuration: 15 }, { moreVsBleeding: 8 }]],
    ],
    mastery: [{ physDotMulti: 10 }, { moreVsBleeding: 12 }, { incBleedDuration: 30 }, { bleedChance: 15 }] },

  { id: 'sownField', name: 'Sown Field', color: '#a0b060', ring: 'C', at: 2, archetypes: ['mine'], keystone: 'kadmosSowing',
    small: [['Sown Seed', { mineDamage: 12 }], ['Furrow', { throwSpeed: 6 }]],
    notables: [
      ['Ploughed by Oxen', { mineDamage: 25, maxMines: 2 }],
      ['Harvest of Spears', [{ mineDamage: 15 }, tag('mine', { incArea: 15, critChance: 25 })]],
    ],
    mastery: [{ maxMines: 3 }, { throwSpeed: 15 }, per('mines', 8, { incDamage: 2 }), tag('mine', { moreVsFullLife: 20 })] },

  { id: 'hydraVenom', name: "Hydra's Venom", color: '#9be05a', ring: 'C', at: 3, archetypes: ['poison', 'dot', 'styx'], keystone: 'hydraBlood',
    small: [['Venomed Tip', { poisonChance: 5 }], ['Festering', { incPoison: 12 }]],
    notables: [
      ['Lernaean Bile', { incPoison: 25, styxDotMulti: 8 }],
      ['Nine Heads', [{ poisonChance: 12, incPoisonDuration: 15 }, { moreVsPoisoned: 8 }]],
    ],
    mastery: [{ styxDotMulti: 10 }, { incPoisonDuration: 25 }, { moreVsPoisoned: 12 }, { poisonChance: 15 }] },

  { id: 'wovenAegis', name: 'Woven Aegis', color: '#9fb4ff', ring: 'C', at: 4, archetypes: ['aegis'], keystone: 'hollowShade',
    small: [['Goatskin Ward', { aegis: 12 }], ['Gorgon Fringe', { incAegis: 6 }]],
    notables: [
      ['Shield of Thunder', { incAegis: 20, aegisRecharge: 15 }],
      ['Ward of Wisdom', [{ incAegis: 12 }, when('fullAegis', { incDamage: 20 })]],
    ],
    mastery: [{ aegisStart: 25 }, { aegisRecharge: 25 }, when('hasAegis', { ailmentAvoid: 25 }), { aegis: 40 }] },

  { id: 'mnemosyne', name: 'Well of Mnemosyne', color: '#6f9fff', ring: 'C', at: 5, archetypes: ['mana'], keystone: 'ichorPrice',
    small: [['Clear Draught', { mana: 12 }], ['Steady Flow', { incManaRegen: 12 }]],
    notables: [
      ["Memory's Spring", { incMana: 15, incManaRegen: 20 }],
      ['Tranquil Mind', { mana: 25, manaOnKill: 4, manaLeech: 0.5 }],
    ],
    mastery: [{ moreCost: -10 }, { incMana: 10 }, { manaOnHit: 2 }, when('lowMana', { incDamage: 25 })] },

  { id: 'wideningRings', name: 'Widening Rings', color: '#7ac0c0', ring: 'C', at: 6, archetypes: ['area'], keystone: 'poseidonReach',
    small: [['Ripple', { incArea: 8 }], ['Broad Sweep', tag('area', { incDamage: 10 })]],
    notables: [
      ['Ever-Widening Ring', { incArea: 18, incDamage: 8 }],
      ['Tide of Poseidon', tag('area', { incDamage: 25, incKnockback: 20 })],
    ],
    mastery: [{ moreArea: 10 }, tag('area', { incDamage: 15 }), { incDuration: 15, incArea: 6 }, tag('area', { critChance: 30 }), { incPhys: 15, armourPen: 10 }] },

  { id: 'redThirst', name: 'Red Thirst', color: '#ff5d5d', ring: 'C', at: 7, archetypes: ['leech', 'recovery'], keystone: 'erinyesThirst',
    small: [['Sip of Blood', { leech: 0.3 }], ["Victor's Meal", { lifeOnKill: 4 }]],
    notables: [
      ['Hunger of the Keres', { leech: 0.8, lifeOnHit: 3 }],
      ['Second Wind', [{ lifeRegenPct: 1 }, when('lowLife', { lifeRegenPct: 2, moreTaken: -10 })]],
    ],
    mastery: [{ recoup: 12 }, { leech: 0.5 }, { lifeOnHit: 4 }, when('recentKill', { lifeRegenPct: 1.5 })] },

  { id: 'nectarCup', name: 'Nectar Cup', color: '#ffb0d0', ring: 'C', at: 8, archetypes: ['flask'], keystone: 'drunkOnNectar',
    small: [['Honeyed Cup', { flaskEffect: 8 }], ['Deep Amphora', { flaskCharges: 10 }]],
    notables: [
      ['Ambrosial Draught', { flaskEffect: 20, maxFlasks: 1 }],
      ["Cupbearer's Grace", { flaskCharges: 25, flaskEffect: 8 }],
    ],
    mastery: [{ maxFlasks: 1 }, { flaskCharges: 20 }, { flaskEffect: 12 }] },

  { id: 'wingedStride', name: 'Winged Stride', color: '#a0f0e0', ring: 'C', at: 9, archetypes: ['movement'], keystone: 'neverStill',
    small: [['Swift Sandal', { moveSpeed: 3 }], ['Fleet Runner', when('moving', { evasion: 40 })]],
    notables: [
      ["Messenger's Pace", { moveSpeed: 6, incSpeed: 4 }],
      ['Never Caught', when('moving', { incDamage: 15, dodge: 5 })],
    ],
    mastery: [{ moveSpeed: 5 }, when('moving', { lifeRegenPct: 1 }), tag('movement', { incCdr: 20 }), when('recentKill', { moveSpeed: 8 })] },

  { id: 'lament', name: 'Lament', color: '#8a8aa0', ring: 'C', at: 10, archetypes: ['wither', 'dot', 'styx'], keystone: 'eurydiceLament',
    small: [['Ashen Touch', { witherEffect: 8 }], ['Dirge Note', { incDot: 10 }]],
    notables: [
      ['Funeral Song', { witherEffect: 20, incDot: 15 }],
      ['Asphodel Bloom', { maxWither: 2, moreVsWithered: 10 }],
    ],
    mastery: [{ dotMulti: 6 }, { maxWither: 3 }, { moreVsWithered: 12 }, { incDot: 20 }] },

  { id: 'templeWards', name: 'Temple Wards', color: '#e8e0c8', ring: 'C', at: 11, archetypes: ['resistance'], keystone: 'athenaMantle',
    small: [['Votive Charm', { allRes: 5 }], ['Salted Threshold', { styxRes: 7 }]],
    notables: [
      ['Blessing of Hestia', { allRes: 12, maxAllRes: 1 }],
      ['Stygian Seal', { styxRes: 15, ailmentAvoid: 10 }],
    ],
    mastery: [{ maxAllRes: 2 }, { ailmentAvoid: 20 }, { allRes: 10 }] },
];
