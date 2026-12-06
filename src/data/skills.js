// Every skill is data: a `type` picks the executor in game/skills.js and the rest are its
// parameters. Tags decide which supports fit and which scoped modifiers apply.
export const SKILLS = {
  rivet: {
    name: 'Rivet Volley', type: 'projectile', tags: ['projectile', 'physical'], cost: 2, castTime: 0.26, base: { phys: 13 }, eff: 1.2, pierce: 1,
    desc: 'Fire a fast volley of rivets that pierce one enemy. Loves extra projectiles, pierce and chain.',
  },
  saw: {
    name: 'Sawblade', type: 'boomerang', tags: ['projectile', 'physical'], cost: 8, castTime: 0.5, base: { phys: 15 }, eff: 0.9,
    desc: 'Hurl a spinning blade that pierces everything, ricochets off walls and returns to you.',
  },
  tesla: {
    name: 'Tesla Arc', type: 'arc', tags: ['lightning', 'chain'], cost: 7, castTime: 0.42, base: { lightning: 17 }, eff: 1.2,
    desc: 'An instant arc that leaps between enemies. Extra projectiles add extra arcs.',
  },
  mortar: {
    name: 'Slag Mortar', type: 'lob', tags: ['area', 'fire'], cost: 11, castTime: 0.6, base: { fire: 22 }, eff: 1.2,
    desc: 'Lob a shell of molten slag that detonates on impact.',
  },
  cyclone: {
    name: 'Flywheel', type: 'spin', channel: true, tags: ['melee', 'area', 'physical', 'channel'], cost: 3, castTime: 0.2, base: { phys: 10 }, eff: 0.7,
    desc: 'Hold to spin, shredding everything around you while you move.',
  },
  sentry: {
    name: 'Clockwork Sentry', type: 'sentry', tags: ['construct', 'projectile', 'physical', 'duration'], cost: 18, castTime: 0.4, base: { phys: 9 }, eff: 0.7,
    desc: 'Deploy a turret that fires rivets. It inherits your supports.',
  },
  hammer: {
    name: 'Hammerfall', type: 'slam', tags: ['melee', 'area', 'physical'], cost: 8, castTime: 0.55, base: { phys: 23 }, eff: 1.4, range: 150, arc: 1.05,
    desc: 'Bring your arm down in a wide arc, crushing and hurling back everything in front of you.',
  },
  lunge: {
    name: 'Piston Lunge', type: 'lunge', tags: ['melee', 'area', 'physical', 'movement'], cost: 9, castTime: 0.5, cd: 2.5, base: { phys: 38 }, eff: 2, range: 320,
    desc: 'Launch yourself to the cursor, untouchable in flight, and land with a shockwave.',
  },
  jet: {
    name: 'Flame Jet', type: 'jet', channel: true, tags: ['fire', 'area', 'channel'], cost: 3, castTime: 0.14, base: { fire: 5.5 }, eff: 0.32, range: 250, arc: 0.4, ignite: 25,
    desc: 'Hold to pour a cone of burning slag. Each tick can Ignite.',
  },
  rain: {
    name: 'Cinder Rain', type: 'rain', tags: ['fire', 'area', 'duration'], cost: 16, castTime: 0.7, cd: 1.2, base: { fire: 22 }, eff: 1.1,
    desc: 'Call down a scatter of meteors around the cursor. Extra projectiles add meteors.',
  },
  nova: {
    name: 'Storm Coil', type: 'nova', tags: ['lightning', 'area'], cost: 10, castTime: 0.5, base: { lightning: 15 }, eff: 0.9, shock: 30,
    desc: 'Discharge a ring of lightning around you, hurling enemies back. 30% chance to Shock.',
  },
  orb: {
    name: 'Arc Sphere', type: 'orb', tags: ['lightning', 'projectile', 'area', 'duration'], cost: 11, castTime: 0.6, base: { lightning: 8 }, eff: 0.45,
    desc: 'Release a slow sphere that zaps everything it drifts past.',
  },
  mine: {
    name: 'Shrapnel Mine', type: 'mine', tags: ['construct', 'area', 'physical', 'duration'], cost: 8, castTime: 0.4, base: { phys: 18 }, eff: 1,
    desc: 'Lay a mine at the cursor. It arms quickly and detonates when an enemy comes close.',
  },
  overclock: {
    name: 'Overclock', type: 'buff', tags: ['buff', 'duration'], cost: 15, castTime: 0.25, cd: 14, duration: 6, base: {}, eff: 0,
    buff: { incSpeed: 35, moveSpeed: 20, incDamage: 15 },
    desc: 'Run hot for 6 seconds: 35% increased Skill Speed, 20% increased Movement Speed, 15% increased Damage.',
  },
};

export const SKILL_IDS = Object.keys(SKILLS);
export const SLOT_KEYS = ['lmb', 'rmb', 'q', 'e', 'r'];
export const SLOT_LABEL = { lmb: 'LMB', rmb: 'RMB', q: 'Q', e: 'E', r: 'R' };

export const SUPPORTS = {
  multishot: { name: 'Multishot', tags: ['projectile', 'chain'], mods: { projectiles: 2, moreDamage: -22, moreCost: 30 } },
  chain: { name: 'Chain', tags: ['projectile', 'chain'], mods: { chain: 2, moreDamage: -12, moreCost: 20 } },
  pierce: { name: 'Pierce', tags: ['projectile'], mods: { pierce: 3, moreDamage: 8 } },
  magnify: { name: 'Magnify', tags: ['area', 'chain'], mods: { incArea: 45, moreCost: 20 } },
  swift: { name: 'Swift', tags: null, mods: { incSpeed: 30, incProjSpeed: 20 } },
  overpressure: { name: 'Overpressure', tags: null, mods: { moreDamage: 35, moreCost: 50 } },
  echo: { name: 'Echo', tags: ['projectile', 'chain', 'area'], notTags: ['channel', 'construct'], mods: { repeat: 1, moreDamage: -18, moreCost: 40 } },
  combustion: { name: 'Combustion', tags: null, mods: { physAsFire: 25, igniteChance: 40 } },
  galvanize: { name: 'Galvanize', tags: null, mods: { physAsLightning: 25, shockChance: 40 } },
  siphon: { name: 'Siphon', tags: null, mods: { leech: 2, lifeOnKill: 2 } },
  // `mods` may be any source shape (see systems/stats.js); `tags` still decide which skills a support fits.
  heavySwing: { name: 'Heavy Swing', tags: ['melee'], mods: { moreDamage: 30, incKnockback: 50, incSpeed: -10 } },
  chargeCoupling: { name: 'Charge Coupling', tags: ['melee', 'movement'], mods: [{ moreDamage: 12, incArea: 15 }, { mods: { incCdr: 50 }, tag: 'movement' }] },
  tightTolerance: { name: 'Tight Tolerance', tags: ['area'], mods: { moreArea: -30, moreDamage: 35 } },
  ramrod: { name: 'Ramrod', tags: ['melee', 'area'], mods: { incKnockback: 90, moreDamage: 10 } },
  pressureFeed: { name: 'Pressure Feed', tags: ['channel'], mods: [{ moreSpeed: 22, moreCost: 25 }, { mods: { moreDamage: 15 }, cond: 'channeling' }] },
  overstock: { name: 'Overstock', tags: ['construct'], mods: [{ moreCost: 20 }, { mods: { moreDamage: 6 }, per: 'sentries', max: 6 }, { mods: { moreDamage: 4 }, per: 'mines', max: 8 }] },
  hairTrigger: { name: 'Hair Trigger', tags: ['construct'], mods: { incSpeed: 25, incArea: 20, moreDamage: 10 } },
  slowBurn: { name: 'Slow Burn', tags: ['duration'], mods: { incDuration: 50, moreDamage: 10 } },
  flashCycle: { name: 'Flash Cycle', tags: ['duration'], mods: { incDuration: -35, moreDamage: 28 } },
  rollingThunder: { name: 'Rolling Thunder', tags: null, mods: [{ moreCost: 15 }, { mods: { moreDamage: 5 }, per: 'recentKills', max: 8 }] },
  stoke: { name: 'Stoke', tags: null, mods: { moreVsBurning: 35, incIgnite: 20 } },
  discharge: { name: 'Discharge', tags: null, mods: { moreVsShocked: 30, shockEffect: 15 } },
  finisher: { name: 'Finisher', tags: null, mods: { cullThreshold: 12, moreVsLowLife: 15 } },
  wardensBane: { name: "Warden's Bane", tags: null, mods: { moreVsElite: 30, moreVsFullLife: 15 } },
  desperation: { name: 'Desperation', tags: null, mods: [{ mods: { moreDamage: 5 }, per: 'missingLife', max: 8 }, { mods: { leech: 1 }, cond: 'lowLife' }] },
  mastersTouch: { name: "Master's Touch", tags: null, mods: { skillLevel: 2, moreCost: 35 } },
};

export function supportFits(supportId, skillId) {
  const s = SUPPORTS[supportId], k = SKILLS[skillId];
  if (!s || !k) return false;
  if (s.notTags && s.notTags.some(t => k.tags.includes(t))) return false;
  return !s.tags || s.tags.some(t => k.tags.includes(t));
}

export const socketCount = level => 2 + (level >= 8 ? 1 : 0) + (level >= 16 ? 1 : 0);

export const HERALDS = {
  gear: {
    name: 'Herald of the Mainspring', color: '#ffb84a',
    desc: 'Enemies you kill detonate, dealing 12% of their maximum Life as Physical Damage to those nearby.',
  },
  storm: {
    name: 'Herald of Storms', color: '#7fd4ff',
    desc: 'Kills call down 3 lightning strikes on nearby enemies. 30% chance to Shock.',
  },
  cinder: {
    name: 'Herald of Cinders', color: '#ff7a3a',
    desc: 'Kills release a wave of fire that Ignites nearby enemies. +15% chance to Ignite.',
    mods: { igniteChance: 15 },
  },
};
export const HERALD_RESERVE = 0.25;
