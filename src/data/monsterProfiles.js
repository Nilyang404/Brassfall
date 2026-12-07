// What every monster and boss resists and what its blows are made of.
//   res    [fire, cold, lightning, styx] resistances in percent (negative = weak; capped at 75)
//   armour Armour tiers (× MONSTER_ARMOUR × the skill growth of its level; see systems/damage.js)
//   mix    shares of its melee and charge hits by damage type; ranged shots use `element`
// Divine bosses (data/bosses.js) additionally shrug off 25% of everything but Styx.
const P = (res, armour = 0, mix = { phys: 1 }) => ({ res: { fire: res[0], cold: res[1], lightning: res[2], styx: res[3] }, armour, mix });
const NONE = [0, 0, 0, 0];

export const PROFILES = {
  // Act I
  satyr: P(NONE),
  spartoi: P([10, 10, 0, 20], 2),
  centaur: P([0, 10, 0, 0], 1),
  harpy: P([0, 0, 20, 0]),
  maenad: P([0, 0, 0, 30], 0, { phys: 0.5, styx: 0.5 }),
  cyclops: P([25, 0, 0, 0], 2),
  marshserpent: P([0, 20, 0, 40], 0, { phys: 0.6, styx: 0.4 }),
  stymphalian: P([0, 0, -20, 0], 2),
  petrified: P([20, 20, 20, 0], 3),
  // Act II
  shade: P([0, 30, 0, 50], 0, { phys: 0.5, cold: 0.5 }),
  drowned: P([0, 40, -20, 0], 0, { phys: 0.7, cold: 0.3 }),
  keres: P([0, 0, 0, 40], 0, { phys: 0.6, styx: 0.4 }),
  lampad: P([50, -20, 0, 0], 0, { phys: 0.4, fire: 0.6 }),
  hellhound: P([60, -25, 0, 0], 0, { phys: 0.5, fire: 0.5 }),
  sisyphean: P([0, 0, 0, 20], 3),
  eurynomos: P([0, 0, 0, 60], 1, { phys: 0.5, styx: 0.5 }),
  empusa: P([40, 0, 0, 0], 0, { phys: 0.6, fire: 0.4 }),
  // Act III
  chrysos: P([0, 0, 20, 0], 3),
  hora: P([-10, 50, 0, 0], 0, { phys: 0.4, cold: 0.6 }),
  nephele: P([0, 20, 60, 0], 0, { phys: 0.4, lightning: 0.6 }),
  goldmaid: P([30, 0, 0, 0], 1, { phys: 0.5, fire: 0.5 }),
  khalkotauros: P([60, 0, 0, 0], 4, { phys: 0.6, fire: 0.4 }),
  nike: P([0, 0, 30, 0], 1),
  kourete: P([10, 10, 10, 0], 2),
  muse: P([10, 0, 40, 0], 0, { phys: 0.5, lightning: 0.5 }),
  colossus: P([25, 25, 25, 0], 4),
  // Endgame
  threadless: P([20, 20, 20, 20], 1, { phys: 0.7, styx: 0.3 }),
  gigas: P([50, 0, 0, 0], 3, { phys: 0.6, fire: 0.4 }),
  oneiros: P([0, 0, 20, 50], 0, { phys: 0.4, styx: 0.6 }),
  // League monsters
  sporeling: P([0, 0, 0, 30], 0, { phys: 0.7, styx: 0.3 }),
  riftspawn: P([0, 0, 0, 40], 0, { phys: 0.6, styx: 0.4 }),
  // Bosses
  hydra: P([-10, 0, 0, 40], 1, { phys: 0.5, styx: 0.5 }),
  minotaur: P([0, 0, 0, 0], 3),
  medusa: P([0, 0, 20, 30], 1, { phys: 0.5, styx: 0.5 }),
  eagle: P([0, 0, 25, 0], 1, { phys: 0.6, lightning: 0.4 }),
  charon: P([0, 30, 0, 50], 1, { phys: 0.5, styx: 0.5 }),
  cerberus: P([50, -10, 0, 0], 2, { phys: 0.5, fire: 0.5 }),
  erinyes: P([30, 0, 0, 30], 1, { phys: 0.6, fire: 0.4 }),
  hades: P([0, 30, 0, 60], 2, { phys: 0.4, styx: 0.6 }),
  hermes: P([0, 0, 30, 0]),
  ares: P([30, 0, 0, 0], 4, { phys: 0.7, fire: 0.3 }),
  twins: P([40, 40, 0, 0], 1, { phys: 0.5, fire: 0.25, cold: 0.25 }),
  zeus: P([0, 0, 75, 0], 2, { phys: 0.4, lightning: 0.6 }),
  typhon: P([50, 0, 0, 20], 3, { phys: 0.5, fire: 0.5 }),
  kronos: P([0, 40, 0, 20], 4, { phys: 0.7, cold: 0.3 }),
  moirai: P([30, 30, 30, 50], 1, { phys: 0.5, styx: 0.5 }),
  nyx: P([0, 50, 0, 50], 1, { cold: 0.5, styx: 0.5 }),
  khaos: P([40, 40, 40, 40], 2, { phys: 0.2, fire: 0.2, cold: 0.2, lightning: 0.2, styx: 0.2 }),
};

const FALLBACK = P(NONE);
/** The profile of a monster id; unknown ids (new content) fight unarmoured and unresisted. */
export const profileOf = id => PROFILES[id] || FALLBACK;
