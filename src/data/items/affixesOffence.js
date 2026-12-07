// Offensive affix families: flat added damage (to attacks, to spells, and local to weapons),
// increased damage by type, speed, critical strikes, skill levels, ailments and damage over time.
import { CASTER_W, G3, G4, G5, G6, G7, G8, LATE3, ONE_HAND, P, S, TWO_HAND, fam } from './affixLadders.js';

const ATTACK_JEWEL = { ring: 1000, gloves: 1000, quiver: 1000, amulet: 500 };
const SPELL_FLAT = { caster: 1000, amulet: 300 };
const ELE_CHANCE = { weapon: 500, gloves: 500, quiver: 500, amulet: 300, ring: 300 };
const LEVEL_ELE = { sceptre: 500, wand: 500, staff: 500, focus: 300, amulet: 100 };
const LOCAL_PHYS_TW = [1000, 1000, 1000, 400, 200, 100];

export const OFFENCE_AFFIXES = [
  // flat added damage to attacks and to spells (values are the average added per hit)
  fam('addPhysToAttacks', P, 'Jagged', ATTACK_JEWEL, G8, [2, 3], [14, 17]),
  fam('addFireToAttacks', P, 'Molten', ATTACK_JEWEL, G8, [2, 4], [22, 28]),
  fam('addColdToAttacks', P, 'Rimed', ATTACK_JEWEL, G8, [2, 4], [20, 26]),
  fam('addLightningToAttacks', P, 'Arcing', ATTACK_JEWEL, G8, [2, 5], [24, 32]),
  fam('addStyxToAttacks', P, "Ferryman's", { quiver: 500, ring: 300, gloves: 300 }, [12, 20, 30, 38], [4, 6], [16, 22]),
  fam('addFireToSpells', P, 'Kindling', SPELL_FLAT, G7, [2, 4], [30, 38]),
  fam('addColdToSpells', P, 'Boreal', SPELL_FLAT, G7, [2, 4], [28, 36]),
  fam('addLightningToSpells', P, 'Fulminating', SPELL_FLAT, G7, [2, 5], [34, 42]),

  // local weapon modifiers: they change the weapon's own damage, speed and critical chance
  fam('localIncPhys', P, 'Merciless', { weapon: 1000 }, [1, 5, 11, 16, 21, 28], [40, 49], [135, 154], { local: true, tw: LOCAL_PHYS_TW }),
  fam('localAddPhys', P, 'Honed', ONE_HAND, G8, [2, 3], [24, 30], { local: true }),
  fam('localAddPhys2h', P, 'Titanic', TWO_HAND, G8, [3, 5], [38, 46], { local: true }),
  fam('localAddFire', P, 'Smouldering', ONE_HAND, G8, [2, 4], [40, 52], { local: true }),
  fam('localAddFire2h', P, 'Volcanic', TWO_HAND, G8, [4, 6], [70, 88], { local: true }),
  fam('localAddCold', P, 'Frosted', ONE_HAND, G8, [2, 4], [36, 46], { local: true }),
  fam('localAddCold2h', P, 'Glacial', TWO_HAND, G8, [3, 6], [62, 78], { local: true }),
  fam('localAddLightning', P, 'Crackling', ONE_HAND, G8, [2, 5], [44, 58], { local: true }),
  fam('localAddLightning2h', P, 'Thunderous', TWO_HAND, G8, [4, 8], [76, 98], { local: true }),
  fam('localAttackSpeed', S, 'of Tempo', { weapon: 1000 }, [1, 5, 10, 14, 17, 21, 28], [5, 7], [23, 25], { local: true }),
  fam('localCrit', S, 'of Precision', { weapon: 1000 }, [1, 10, 20, 28, 34, 37], [10, 14], [35, 38], { local: true }),

  // increased damage
  fam('incSpellDamage', P, 'Mystic', CASTER_W, G7, [10, 19], [70, 79], { grants: ['incSpell'] }),
  fam('incSpellDamage2h', P, 'Oracular', { staff: 1000 }, G7, [15, 29], [105, 119], { grants: ['incSpell'] }),
  fam('incFire', P, 'Blazing', { caster: 1000, amulet: 300 }, G7, [10, 14], [60, 70]),
  fam('incCold', P, 'Frigid', { caster: 1000, amulet: 300 }, G7, [10, 14], [60, 70]),
  fam('incLightning', P, 'Charged', { caster: 1000, amulet: 300 }, G7, [10, 14], [60, 70]),
  fam('incStyx', P, 'Abyssal', { caster: 500, dagger: 500, amulet: 300 }, G7, [10, 14], [60, 70]),
  fam('incElemental', P, 'Primal', { ring: 500, amulet: 500, weapon: 300 }, G5, [6, 10], [22, 28]),
  fam('incPhys', P, 'Brutal', { amulet: 500, ring: 300, gloves: 300 }, G5, [6, 10], [22, 28]),
  fam('incDamage', P, 'Keen', { amulet: 500, ring: 300 }, G5, [4, 6], [16, 20]),
  fam('incAttackDamage', P, 'Martial', { ring: 500, gloves: 500, quiver: 500, amulet: 300 }, G5, [6, 10], [22, 28], { grants: ['incAttack'] }),
  fam('incDot', P, 'Putrid', { amulet: 500, caster: 300, dagger: 300 }, G5, [6, 10], [24, 30]),
  fam('physAsFire', P, 'Forgefired', { weapon: 300, quiver: 300 }, [8, 16, 26], [6, 10], [16, 24]),
  fam('physAsLightning', P, 'Stormborn', { weapon: 300, quiver: 300 }, [8, 16, 26], [6, 10], [16, 24]),
  fam('physAsCold', P, 'Icebound', { weapon: 300, quiver: 300 }, [8, 16, 26], [6, 10], [16, 24]),

  // +levels of skills by tag
  fam('levelFire', P, 'Hephaestean', LEVEL_ELE, [5, 30], [1, 1], [2, 2]),
  fam('levelCold', P, "Boreas'", LEVEL_ELE, [5, 30], [1, 1], [2, 2]),
  fam('levelLightning', P, 'Zeus-favoured', LEVEL_ELE, [5, 30], [1, 1], [2, 2]),
  fam('levelPhysical', P, 'Warlike', { mace: 300, axe: 300, sword: 300, spear: 300, amulet: 100 }, [5, 30], [1, 1], [2, 2]),
  fam('levelStyx', P, 'Chthonic', { dagger: 300, wand: 300 }, [5, 30], [1, 1], [2, 2]),
  fam('levelMinion', P, "Psychopomp's", { helm: 300, focus: 300, sceptre: 300, wand: 300 }, [5, 30], [1, 1], [2, 2]),
  fam('levelMelee', P, "Champion's", { melee: 200, amulet: 100 }, [8, 32], [1, 1], [2, 2]),
  fam('levelProjectile', P, "Archer's", { bow: 500, quiver: 300, wand: 200 }, [8, 32], [1, 1], [2, 2]),

  // minions
  fam('minionDamage', P, "Commander's", { wand: 500, sceptre: 500, focus: 500, amulet: 300, gloves: 300 }, G6, [10, 14], [40, 49]),
  fam('minionLife', S, 'of the Shades', { helm: 500, focus: 500, body: 300, shield: 300 }, G5, [8, 12], [30, 35]),
  fam('minionSpeed', S, 'of the Pack', { boots: 300, gloves: 300, ring: 300 }, G4, [6, 8], [18, 20]),

  // speed and critical strikes
  fam('incAttackSpeed', S, 'of the Hecatoncheires', { gloves: 1000, quiver: 1000, ring: 300, amulet: 300 }, G4, [5, 7], [14, 16]),
  fam('incCastSpeed', S, 'of Incantation', { caster: 1000, amulet: 500, ring: 500 }, G6, [5, 8], [26, 28]),
  fam('critMulti', S, 'of Ruin', { weapon: 1000, amulet: 1000, quiver: 1000, ring: 300, gloves: 300 }, G6, [8, 12], [35, 38]),
  fam('critChance', S, 'of the Omen', { amulet: 1000, quiver: 1000, focus: 1000, helm: 300 }, G6, [10, 14], [35, 38]),
  fam('spellCrit', S, 'of the Sibyl', { caster: 1000 }, G6, [10, 19], [60, 69], { grants: ['critChance'], tag: 'spell' }),
  fam('furyOnKill', S, 'of Frenzy', { weapon: 300, gloves: 300, quiver: 300 }, G3, [5, 10], [20, 25]),
  fam('insightOnCrit', S, 'of Insight', { caster: 300, amulet: 300, focus: 300 }, G3, [5, 10], [20, 25]),

  // ailments and damage over time
  fam('igniteChance', S, 'of Embers', ELE_CHANCE, G4, [6, 10], [20, 25]),
  fam('shockChance', S, 'of Sparks', ELE_CHANCE, G4, [6, 10], [20, 25]),
  fam('freezeChance', S, 'of Rime', ELE_CHANCE, G4, [4, 6], [14, 18]),
  fam('bleedChance', S, 'of Laceration', { axe: 1000, sword: 1000, spear: 500, gloves: 500, quiver: 500, amulet: 300 }, G4, [6, 10], [20, 25]),
  fam('poisonChance', S, 'of the Hydra', { dagger: 1000, bow: 500, wand: 500, gloves: 500, quiver: 500, amulet: 300 }, G4, [6, 10], [20, 25]),
  fam('incAilmentDuration', S, 'of Lingering', { amulet: 300, ring: 300, gloves: 300, weapon: 200 }, G4, [6, 8], [18, 22]),
  fam('incPoison', S, 'of Venom', { dagger: 500, bow: 300, wand: 300, amulet: 300 }, G5, [10, 14], [36, 40]),
  fam('incBleed', S, 'of Haemorrhage', { axe: 500, sword: 500, spear: 300, amulet: 300 }, G5, [10, 14], [36, 40]),
  fam('incIgnite', S, 'of Cinders', { caster: 300, weapon: 200, amulet: 300 }, G5, [10, 14], [36, 40]),
  fam('shockEffect', S, 'of Thunderclap', { weapon: 200, ring: 300, amulet: 300 }, G4, [6, 8], [18, 25]),
  fam('dotMulti', S, 'of Decay', { staff: 500, amulet: 300 }, LATE3, [8, 10], [18, 22]),
  fam('fireDotMulti', S, 'of the Pyre', { caster: 500 }, LATE3, [11, 15], [21, 25]),
  fam('physDotMulti', S, 'of Flaying', { axe: 500, sword: 500, spear: 300 }, LATE3, [11, 15], [21, 25]),
  fam('styxDotMulti', S, 'of Nightshade', { dagger: 500, wand: 500, bow: 300 }, LATE3, [11, 15], [21, 25]),
  fam('penElemental', S, 'of Unmaking', { weapon: 200, amulet: 200, quiver: 200 }, [20, 34], [4, 6], [8, 10]),
];
