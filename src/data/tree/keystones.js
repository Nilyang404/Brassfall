// Keystones: rule-bending nodes on the rim of the middle and outer clusters. Every one pairs a
// real gain with a real cost; tests/tree.test.js checks that each has a drawback line.
// KEYSTONES[id] = { name, mods }. The cluster that carries it names it in its `keystone` field.
import { tag, when } from './util.js';

const ELEMENTS = ['fire', 'cold', 'lightning'];

export const KEYSTONES = {
  // ── inner ring: the play-changers of the archetypes a class meets first ──
  titanTread: { name: 'Tread of the Titans', mods: [tag('slam', { moreDamage: 25, moreArea: 25 }), { moreSpeed: -12 }] },
  monomachia: { name: 'Monomachia', mods: [tag('strike', { moreDamage: 30, critChance: 30 }), { moreArea: -30 }] },
  paeanVictory: { name: 'Paean of Victory', mods: [tag('warcry', { incCdr: 40, incDuration: 30 }), { maxFury: 2, incChargeDuration: -50 }] },
  manyVoices: { name: 'Many Voices, One Song', mods: { reserveEff: 30, moreHerald: 25, moreLife: -8 } },
  hekateCrown: { name: "Hekate's Threefold Crown", mods: { maxCurses: 1, curseEffect: 15, moreDamage: -10 } },
  // ── middle ring ──
  arrowThroat: { name: 'Arrow at the Throat', mods: [tag('projectile', { moreDamage: 30 }), { incProjSpeed: -40 }] },
  hephaestusNet: { name: "Hephaestus' Net", mods: { maxTraps: 3, moreTrapDamage: 30, throwSpeed: -30 } },
  daphneDance: { name: 'Dance of Daphne', mods: { dodge: 25, incArmour: -60, incLife: -10 } },
  demeterWinter: { name: 'Winter of Demeter', mods: { chillEffect: 40, freezeChance: 15, incFreezeDuration: 40, fireRes: -30 } },
  thunderTithe: { name: "Thunder's Tithe", mods: { shockEffect: 50, shockChance: 20, moreCost: 40 } },
  overchargedHeavens: { name: 'Overcharged Heavens', mods: [{ critMulti: -50 }, { mods: { moreDamage: 40 }, tag: ELEMENTS, cond: 'recentCrit' }] },
  twinFates: { name: 'Twin Fates', mods: [when('dualWielding', { moreSpeed: 20, moreDamage: 10 }), { moreLife: -10 }] },
  unbrokenHymn: { name: 'Unbroken Hymn', mods: [tag('channel', { moreDamage: 40 }), when('channeling', { moreTaken: 15 })] },
  shepherdShades: { name: 'Shepherd of Shades', mods: { moreMinionDamage: 35, maxMinions: 1, moreLife: -15 } },
  hermBound: { name: 'Herm-Bound', mods: [{ maxTotems: 1 }, tag('totem', { moreDamage: 60 }), { moreDamage: -40 }] },
  pyreOeta: { name: 'Pyre of Oeta', mods: { moreIgnite: 50, igniteChance: 25, fireRes: -30 } },
  skinOfBronze: { name: 'Skin of Bronze', mods: { incArmour: 60, physReduction: 5, moveSpeed: -8 } },
  // ── outer ring ──
  fatedBlow: { name: 'Fated Blow', mods: { critFlat: -100, moreDamage: 30 } },
  marsyas: { name: "Marsyas' Flaying", mods: { moreBleed: 50, bleedChance: 25, incSpeed: -10 } },
  kadmosSowing: { name: "Kadmos' Sowing", mods: { maxMines: 4, moreMineDamage: 25, throwSpeed: -30 } },
  neverStill: { name: 'Never Still', mods: [{ moveSpeed: 15 }, when('moving', { moreDamage: 10 }), when('still', { moreTaken: 20 })] },
  hollowShade: { name: 'Hollow Shade', mods: { moreLife: -99, styxRes: 100, maxStyxRes: 15, moreAegis: 30, aegisStopsStyx: 1 } },
  ichorPrice: { name: 'Ichor Price', mods: { bloodCost: 1, moreLife: 15 } },
  poseidonReach: { name: "Poseidon's Reach", mods: { moreArea: 40, moreDamage: -15 } },
  erinyesThirst: { name: 'Thirst of the Erinyes', mods: { leech: 2, lifeOnHit: 5, moreLife: -15 } },
  drunkOnNectar: { name: 'Drunk on Nectar', mods: { flaskEffect: 50, flaskCharges: -40 } },
  hydraBlood: { name: 'Blood of the Hydra', mods: { morePoison: 50, poisonChance: 25, critMulti: -40 } },
  eurydiceLament: { name: "Eurydice's Lament", mods: { witherEffect: 40, maxWither: 5, moveSpeed: -10 } },
  athenaMantle: { name: 'Mantle of Athena', mods: { maxAllRes: 5, styxRes: -40 } },
};
