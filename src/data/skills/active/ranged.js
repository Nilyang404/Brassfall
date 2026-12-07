// Ranged skills: arrows, bolts, thrown jars, the bear-trap and the circling feathers.
// Executors: `projectile` / `boomerang` (executors/projectile.js) and `arrow`, `volley`, `plague`,
// `feathers`, `venomJar`, `snareJaw` (executors/ranged.js). Shaft behaviour fields read by
// fireShafts: `fan` (total spread, radians), `hook` (projectileHooks.js), `noHit` (the shaft only
// carries its hook), `distMore` / `distFull` (more damage with distance travelled).
// `noWeapon` attacks count as attacks (supports, attack speed) but roll only their own base.
// `convert: { lightning: 50 }` converts that share of physical damage.
export const RANGED = {
  splitShot: {
    name: 'Split Shot', kind: 'attack', type: 'projectile', tags: ['attack', 'projectile', 'physical', 'bow'], reqLevel: 1, weapon: ['bow'],
    cost: 2, castTime: 0.3, base: { phys: 9 }, eff: 0.85, baseCrit: 5, proj: 3, fan: 0.52,
    desc: 'Loose three arrows in a fan. Extra projectiles add arrows.',
  },
  piercingArrow: {
    name: 'Starpiercer', kind: 'attack', type: 'arrow', tags: ['attack', 'projectile', 'physical', 'bow'], reqLevel: 4, weapon: ['bow'],
    cost: 10, castTime: 0.8, base: { phys: 46 }, eff: 1.9, baseCrit: 5, pierce: 99, projLife: 1.2, speed: 1000, distMore: 0.5, distFull: 600,
    desc: 'A drawn-out shot that passes through every enemy in its path, hitting harder the further it flies.',
  },
  discus: {
    name: 'Discus', kind: 'attack', type: 'discus', tags: ['attack', 'projectile', 'physical'], reqLevel: 3, weapon: null, family: 'throw',
    cost: 8, castTime: 0.5, base: { phys: 19 }, eff: 1.1, baseCrit: 5, bounces: 4, // executor: executors/meleeMove.js
    desc: 'Hurl a bronze discus that pierces everything, ricochets off walls and returns to your hand.',
  },
  arrowRain: {
    name: 'Volley of Artemis', kind: 'attack', type: 'volley', tags: ['attack', 'bow', 'projectile', 'area', 'physical'], reqLevel: 6, weapon: ['bow'],
    cost: 6, castTime: 0.35, base: { phys: 7 }, eff: 1.2, baseCrit: 5, range: 620, count: 6, spread: 110, radius: 40, delay: 0.35,
    desc: 'Loose a shaft into the sky. The goddess returns it as a hail of arrows at the cursor.',
  },
  plagueArrows: {
    name: "Apollo's Pestilence", kind: 'attack', type: 'plague', tags: ['attack', 'bow', 'projectile', 'area', 'duration', 'styx'], reqLevel: 14, weapon: ['bow'],
    cost: 14, castTime: 0.7, base: { styx: 5 }, eff: 0.2, baseCrit: 5, range: 620, count: 4, spread: 90, radius: 70, duration: 4,
    every: 0.6, slow: 15, maxStakes: 12,
    desc: 'The god of plague taught you his arrows. They plant stakes of pestilence that rot everything nearby.',
  },
  thunderArrow: {
    name: 'Arrow of the Kyklopes', kind: 'attack', type: 'arrow', tags: ['attack', 'bow', 'projectile', 'chain', 'lightning'], reqLevel: 10, weapon: ['bow'],
    cost: 5, castTime: 0.3, base: { phys: 9 }, eff: 1.4, baseCrit: 5, convert: { lightning: 50 }, hook: 'thunder',
    jumps: 3, jumpRange: 200, jumpMult: 0.75, ail: { shock: 15 },
    desc: 'An arrow fletched by the thunder-smiths. It strikes, then leaps from foe to foe.',
  },
  fuseArrow: {
    name: "Philoctetes' Brand", kind: 'attack', type: 'arrow', tags: ['attack', 'bow', 'projectile', 'area', 'duration', 'fire'], reqLevel: 16, weapon: ['bow'],
    cost: 10, castTime: 0.35, base: { fire: 26 }, eff: 1, baseCrit: 6, noWeapon: true, hook: 'fuse', noHit: true,
    fuse: { delay: 1.5, radius: 70, per: 8, areaMax: 5, max: 20 }, ail: { ignite: 25 },
    desc: 'The archer who lit the hero-pyre. Pile burning arrows into a foe and watch it go up.',
  },
  oxybeles: {
    name: 'Oxybeles', kind: 'attack', type: 'arrow', form: 'totem', tags: ['attack', 'totem', 'projectile', 'physical'], reqLevel: 12, weapon: ['bow'],
    cost: 18, castTime: 0.6, base: { phys: 11 }, eff: 1, baseCrit: 5, pierce: 1, speed: 1100,
    placed: { limit: 2, life: 12, interval: 0.35 },
    desc: 'Set up a Syracusan bolt-thrower that looses heavy bolts at anything in range.',
  },
  kerykeionBolt: {
    name: 'Kerykeion Bolt', kind: 'attack', type: 'arrow', tags: ['attack', 'projectile', 'physical'], reqLevel: 6, weapon: ['wand', 'sceptre', 'staff'],
    cost: 5, castTime: 0.3, base: { phys: 10 }, eff: 1.6, baseCrit: 5, family: 'cast', hook: 'zig', noHit: true, speed: 860, range: 600, burst: 60,
    desc: 'A bolt from the herald\'s staff that weaves like its two serpents before it bursts.',
  },
  stymphalianFeathers: {
    name: 'Stymphalian Feathers', kind: 'spell', type: 'feathers', tags: ['spell', 'area', 'duration', 'physical'], reqLevel: 10,
    cost: 7, castTime: 0.5, base: { phys: 9 }, eff: 0.5, baseCrit: 6, radius: 60, duration: 5, maxFeathers: 10, rehit: 0.3,
    desc: 'Pluck the bronze feathers of the man-eating birds and set them circling you. The more you call, the deadlier the storm.',
  },
  hydraVenom: {
    name: "Hydra's Venom", kind: 'attack', type: 'venomJar', tags: ['attack', 'projectile', 'area', 'duration', 'styx'], reqLevel: 11,
    cost: 8, castTime: 0.55, base: { styx: 8 }, eff: 1, baseCrit: 8, noWeapon: true, family: 'throw', range: 500, radius: 80, delay: 0.45,
    pool: 3, poolEvery: 0.5, poolMult: 0.2, ail: { poison: 100 },
    desc: 'A jar of the Lernaean venom Herakles dipped his arrows in. Throw it and let the bile do the work.',
  },
  // A native trap: an attack that rolls its own base, never the weapon.
  snare: {
    name: 'Bronze Snare', kind: 'attack', type: 'snareJaw', form: 'trap', tags: ['attack', 'trap', 'area', 'duration', 'physical'], reqLevel: 6,
    cost: 10, castTime: 0.35, base: { phys: 24 }, eff: 1.4, baseCrit: 6, noWeapon: true, radius: 115, force: 200, pin: 2, grab: 60,
    placed: { limit: 5, arm: 0.5, life: 9, expire: 'cast', multi: true },
    desc: 'Set a toothed bronze trap. It springs on the first enemy close by, pinning and bleeding it.',
  },
};
