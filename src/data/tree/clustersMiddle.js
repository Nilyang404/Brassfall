// Middle ring (B) of the passive tree: twelve clusters sitting between the inner ones, each with
// a keystone hanging outward. Shape documented in ./clustersInner.js; keystones in ./keystones.js.
import { per, tag, when } from './util.js';

export const MIDDLE_CLUSTERS = [
  { id: 'volley', name: 'Volley', color: '#b6f09c', ring: 'B', at: 0, archetypes: ['projectile', 'bow'], keystone: 'arrowThroat',
    small: [['Feathered Shaft', tag('projectile', { incDamage: 10 })], ['Swift Flight', { incProjSpeed: 8 }]],
    notables: [
      ['Rain of Bronze', [tag('projectile', { incDamage: 20 }), { pierce: 1 }]],
      ['Long Throw', [tag('projectile', { incDamage: 18, incProjSpeed: 15 }), { chain: 1 }]],
    ],
    mastery: [[{ projectiles: 1 }, tag('projectile', { moreDamage: -15 })], { pierce: 2 }, tag('projectile', { critChance: 40 }), { chain: 1 }] },

  { id: 'snares', name: "Hunter's Snares", color: '#8fbf6a', ring: 'B', at: 1, archetypes: ['trap'], keystone: 'hephaestusNet',
    small: [['Hidden Noose', { trapDamage: 12 }], ['Quick Set', { throwSpeed: 6 }]],
    notables: [
      ['Pit and Stake', { trapDamage: 25, maxTraps: 1 }],
      ['Snapping Jaws', [{ trapDamage: 15 }, tag('trap', { incArea: 15, bleedChance: 15 })]],
    ],
    mastery: [{ maxTraps: 2 }, { throwSpeed: 15 }, tag('trap', { critChance: 50 }), { moreTrapDamage: 10, throwSpeed: -10 }] },

  { id: 'windFooted', name: 'Wind-Footed', color: '#8fe3c8', ring: 'B', at: 2, archetypes: ['evasion'], keystone: 'daphneDance',
    small: [['Light Step', { evasion: 30, incEvasion: 6 }], ['Fleet Shade', { incEvasion: 10 }]],
    notables: [
      ['Dodge of the Doe', { incEvasion: 25, moveSpeed: 3 }],
      ['Untouchable', [{ incEvasion: 15 }, when('recentEvade', { incDamage: 15, incSpeed: 5 })]],
    ],
    mastery: [{ ailmentAvoid: 20 }, when('recentEvade', { lifeRegenPct: 1 }), { incEvasion: 15, moveSpeed: 2 }, { dodge: 5 }] },

  { id: 'twinBlades', name: 'Twin Blades', color: '#e07a7a', ring: 'B', at: 3, archetypes: ['dualWield', 'attack'], keystone: 'twinFates',
    small: [['Second Edge', when('dualWielding', { incDamage: 12 })], ['Ambidextrous', when('dualWielding', { incSpeed: 4 })]],
    notables: [
      ['Dioscuri Rhythm', when('dualWielding', { incSpeed: 8, incDamage: 18 })],
      ['Crossed Strikes', when('dualWielding', { critChance: 30, block: 5 })],
    ],
    mastery: [when('dualWielding', { block: 6 }), when('dualWielding', { leech: 0.5 }), when('dualWielding', { critMulti: 20 })] },

  { id: 'stolenThunder', name: 'Stolen Thunder', color: '#7fd4ff', ring: 'B', at: 4, archetypes: ['lightning', 'spell'], keystone: 'thunderTithe',
    small: [['Static Hair', { incLightning: 12 }], ['Crackling Air', { shockChance: 5 }]],
    notables: [
      ['Spark of Olympus', { incLightning: 25, penLightning: 8 }],
      ['Branching Bolt', { chain: 1, shockEffect: 15 }],
    ],
    mastery: [{ penLightning: 10 }, { shockEffect: 25 }, { physAsLightning: 10 }, { moreVsShocked: 12 }] },

  { id: 'answered', name: 'Answered Prayers', color: '#f0a0e0', ring: 'B', at: 5, archetypes: ['trigger'], keystone: 'overchargedHeavens',
    small: [['Swift Answer', tag('trigger', { incDamage: 12 })], ['Ready Rite', { incCdr: 5 }]],
    notables: [
      ['Echo of the Blow', [tag('trigger', { incDamage: 25 }), { insightOnCrit: 10 }]],
      ['Wrath Returned', [when('recentHit', { incDamage: 15 }), tag('trigger', { incArea: 15, critChance: 30 })]],
    ],
    mastery: [{ incCdr: 12 }, tag('trigger', { critMulti: 25 }), when('recentCrit', { incSpeed: 6 })] },

  { id: 'boreas', name: 'Boreal Wind', color: '#9fd8ff', ring: 'B', at: 6, archetypes: ['cold', 'spell'], keystone: 'demeterWinter',
    small: [['Hoarfrost', { incCold: 12 }], ['Biting Gust', { chillEffect: 8 }]],
    notables: [
      ['Breath of Boreas', { incCold: 25, penCold: 8 }],
      ['Winter Grief', [{ freezeChance: 10, incFreezeDuration: 20 }, { moreVsChilled: 10 }]],
    ],
    mastery: [{ penCold: 10 }, { chillEffect: 25 }, { physAsCold: 10 }, { freezeChance: 8 }] },

  { id: 'maenad', name: 'Maenad Trance', color: '#f2c14e', ring: 'B', at: 7, archetypes: ['channel', 'spin'], keystone: 'unbrokenHymn',
    small: [['Whirling Step', tag('channel', { incDamage: 12 })], ['Held Breath', when('channeling', { armour: 40 })]],
    notables: [
      ['Endless Dance', tag('channel', { incDamage: 25, incSpeed: 6 })],
      ['Eye of the Storm', when('channeling', { moreTaken: -8, lifeRegenPct: 1 })],
    ],
    mastery: [tag('channel', { moreCost: -15 }), when('channeling', { physReduction: 6 }), tag('channel', { incArea: 20 })] },

  { id: 'shades', name: 'Host of Shades', color: '#c9a0ff', ring: 'B', at: 8, archetypes: ['minion'], keystone: 'shepherdShades',
    small: [['Pale Voice', { minionDamage: 12 }], ['Lingering Shade', { minionLife: 10 }]],
    notables: [
      ['Captain of the Dead', { minionDamage: 25, minionSpeed: 8 }],
      ['Bound by Blood', { minionLife: 20, maxMinions: 1 }],
    ],
    mastery: [{ maxMinions: 1 }, { minionMoveSpeed: 20, minionSpeed: 6 }, per('minions', 10, { incDamage: 2 }), { minionLife: 20 }] },

  { id: 'herms', name: 'Herms of the Road', color: '#d0c8b0', ring: 'B', at: 9, archetypes: ['totem'], keystone: 'hermBound',
    small: [['Carved Pillar', { totemDamage: 12 }], ['Stone Patience', { totemLife: 12 }]],
    notables: [
      ['Waystone Ward', { totemDamage: 25, totemPlaceSpeed: 20 }],
      ['Watching Herm', { maxTotems: 1, totemLife: 15 }],
    ],
    mastery: [{ maxTotems: 1 }, per('totems', 3, { allRes: 4 }), { totemPlaceSpeed: 30 }, { totemDamage: 20, totemLife: 20 }] },

  { id: 'censer', name: 'Burning Censer', color: '#ff9a4a', ring: 'B', at: 10, archetypes: ['ignite', 'dot', 'fire'], keystone: 'pyreOeta',
    small: [['Smouldering Resin', { incIgnite: 12 }], ['Coal Bearer', { igniteChance: 5 }]],
    notables: [
      ['Incense of Ruin', { incIgnite: 25, fireDotMulti: 8 }],
      ['Long Pyre', { igniteChance: 12, incIgniteDuration: 20 }],
    ],
    mastery: [{ fireDotMulti: 10 }, { igniteSpread: 1 }, { moreVsBurning: 10 }, { incIgniteDuration: 30 }, { corpseExplode: 15 }] },

  { id: 'cuirass', name: 'Bronze Cuirass', color: '#d9b08c', ring: 'B', at: 11, archetypes: ['armour'], keystone: 'skinOfBronze',
    small: [['Hammered Plate', { armour: 25, incArmour: 6 }], ['Shoulder Guard', { incArmour: 10 }]],
    notables: [
      ['Unyielding Bronze', { incArmour: 30, physReduction: 3 }],
      ['Weathered Veteran', [{ incArmour: 15, life: 20 }, when('recentHit', { lifeRegenPct: 1 })]],
    ],
    mastery: [{ physReduction: 4 }, when('recentHit', { incArmour: 40 }), { armour: 80 }, { resolveOnHurt: 10 }] },
];
