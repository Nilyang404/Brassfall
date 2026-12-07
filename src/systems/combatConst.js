// Combat constants shared by the stat sheet, the damage maths and the game loop.
// Everything a content author may need to know is restated in docs/COMBAT.md.
export const DAMAGE_TYPES = ['phys', 'fire', 'lightning', 'cold', 'styx'];
export const ELEMENTS = ['fire', 'cold', 'lightning'];
export const RES_TYPES = ['fire', 'cold', 'lightning', 'styx'];

export const CAPS = {
  res: 75,            // default maximum of every resistance
  resHard: 90,        // "+% to maximum resistance" cannot go past this
  resFloor: -100,
  armourDr: 0.9,      // physical reduction from armour and flat reduction together
  evade: 0.95,
  block: 75,
  blockHard: 90,
  dodge: 60,
  crit: 95,
  monsterRes: 75,
};

/** Elemental resistance lost by campaign act; threads, pinnacles and the hub count as act 3. */
export const ACT_PENALTY = { 1: 0, 2: 15, 3: 30 };

export const AEGIS = { delay: 4, rate: 1 / 3 };   // seconds without a hit, share of maximum per second

export const CHARGES = {
  kinds: ['fury', 'insight', 'resolve'],
  max: 3, duration: 10,
  // what one charge of each kind is worth (folded into the sheet as ordinary modifiers)
  fury: { incSpeed: 4, moreDamage: 4 },
  insight: { critChance: 50 },
  resolve: { physReduction: 4, allRes: 4 },
};

// Ailments. `rate` is the share of the hit dealt per second; durations are seconds.
export const AILMENT = {
  ignite: { rate: 0.4, dur: 4 },
  bleed: { rate: 0.35, dur: 5, moving: 2 },        // bleeding targets take `moving`× while they move
  poison: { rate: 0.2, dur: 2 },
  chill: { dur: 3, max: 0.3, min: 0.05, boss: 0.5 },  // slow; bosses feel half of it
  shock: { dur: 4, max: 0.5, min: 0.05, fallback: 0.15 },
  freeze: { perPct: 0.06, min: 0.3, max: 3 },      // seconds per 1% of maximum life dealt as cold
  wither: { perStack: 0.05, max: 10, dur: 4 },
  scale: 0.5, power: 0.4,                          // magnitude = scale · (damage / maxLife)^power
};

/** What a monster's hit does to the player when it carries an ailment. */
export const PLAYER_AILMENT = {
  igniteChance: 0.25, igniteRate: 0.2, igniteDur: 3,
  shockChance: 0.25, shockDur: 3,
  chillDur: 2, chillSlow: 0.25,
  bleedRate: 0.15, bleedDur: 4, bleedMoving: 2,
  poisonRate: 0.12, poisonDur: 3,
};

export const LEECH_CAP = 0.1;       // most life one hit can leech, as a share of maximum life
export const RECOUP_TIME = 4;       // seconds over which recouped damage returns
export const RECENT = 4;            // seconds that "recently" lasts
export const EXPOSURE = { res: -15, dur: 4 };
export const DIVINE_RESIST = 0.25;  // the Olympians shrug off this much of everything but Styx
export const MONSTER_ARMOUR = 10;   // armour per tier at level 1; grows with skill damage
export const ACCURACY = { base: 20, perLevel: 8 }; // monster accuracy = base + perLevel × level
