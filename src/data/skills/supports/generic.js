// Supports that only bend numbers: every one is a modifier source (see systems/stats.js) with a
// cost multiplier, gated by the tags (`tags`: any of; `notTags`: none of) and kinds of the skill.
// `trade` names what the support gives up when its numbers do not say it plainly.
const perLevels = (key, flat, per) => [{ [key]: flat }, { mods: { [key]: per }, per: 'levels', max: 20 }];

export const GENERIC = {
  // ── projectiles ──
  multishot: { name: 'Multishot', reqLevel: 4, tags: ['projectile', 'chain'], mods: { projectiles: 2, moreDamage: -22, moreCost: 30 }, trade: 'Less single-target.' },
  hailOfShafts: { name: 'Hail of Shafts', reqLevel: 24, tags: ['projectile', 'chain'], mods: { projectiles: 4, moreDamage: -35, moreCost: 50 }, trade: 'Much less per projectile.' },
  chain: { name: 'Chain', reqLevel: 10, tags: ['projectile', 'chain'], mods: { chain: 2, moreDamage: -12, moreCost: 20 } },
  pierce: { name: 'Pierce', reqLevel: 1, tags: ['projectile'], mods: { pierce: 3, moreDamage: 8, moreCost: 10 }, trade: 'Gentle; low cost.' },
  hydraFork: {
    name: "Hydra's Fork", reqLevel: 12, tags: ['projectile'], notTags: ['minion'], mods: { moreDamage: -10, moreCost: 20 }, grants: { fork: 1 },
    desc: 'Arrows, spears and bolts split in two behind the first enemy they strike.',
  },
  // ── area ──
  magnify: { name: 'Magnify', reqLevel: 6, tags: ['area', 'chain'], mods: { incArea: 45, moreCost: 20 } },
  tightTolerance: { name: 'Focus', reqLevel: 14, tags: ['area'], mods: { moreArea: -30, moreDamage: 35, moreCost: 15 }, trade: 'Smaller area.' },
  scythingSweep: {
    name: 'Scything Sweep', reqLevel: 8, tags: ['melee'], kinds: ['attack', 'minion'], mods: { moreDamage: -15, moreCost: 25 }, grants: { splash: 0.6 },
    desc: 'Single-target melee hits also strike enemies beside the victim for 60% of the damage.',
  },
  // ── speed and cost ──
  swift: { name: 'Swift', reqLevel: 1, tags: null, mods: { incSpeed: 30, incProjSpeed: 20, moreCost: 15 }, trade: 'Low value later.' },
  pyrrhicStep: { name: 'Pyrrhic Step', reqLevel: 16, tags: ['attack'], mods: { moreSpeed: 20, moreCost: 15 } },
  quickTongue: { name: 'Quick Tongue', reqLevel: 16, tags: ['spell'], mods: { moreSpeed: 20, moreCost: 15 } },
  overpressure: { name: 'Hubris', reqLevel: 18, tags: null, mods: { moreDamage: 35, moreCost: 50 }, trade: 'Expensive.' },
  bloodLibation: {
    name: 'Ichor Tithe', reqLevel: 20, tags: null, mods: { bloodCost: 1, moreDamage: 12, moreCost: 30 }, trade: 'Spends life.',
  },
  mastersTouch: { name: "Master's Touch", reqLevel: 30, tags: null, mods: { skillLevel: 2, moreCost: 35 }, trade: 'Expensive.' },
  // ── damage types ──
  combustion: { name: 'Firebrand', reqLevel: 1, tags: null, mods: { physAsFire: 25, igniteChance: 40, moreCost: 15 } },
  stormcall: { name: 'Stormcall', reqLevel: 1, tags: null, mods: { physAsLightning: 25, shockChance: 40, moreCost: 15 } },
  frostbite: {
    name: 'Frostbite', reqLevel: 6, tags: ['cold'], mods: { moreVsChilled: 30, chillEffect: 20, incFreezeDuration: 10, moreCost: 15 },
    desc: 'Cold bites deeper into what is already chilled.',
  },
  lethe: { name: 'Waters of Lethe', reqLevel: 10, tags: null, mods: { physAsStyx: 25, moreCost: 20 } },
  emberOffering: { name: 'Ember Offering', reqLevel: 4, tags: null, mods: [{ moreCost: 20 }, perLevels('addFire', 5, 5)] },
  boreasBreath: { name: "Boreas' Breath", reqLevel: 4, tags: null, mods: [{ moreCost: 20 }, perLevels('addCold', 4, 4.5)] },
  keraunosShard: { name: 'Keraunos Shard', reqLevel: 4, tags: null, mods: [{ moreCost: 20 }, perLevels('addLightning', 5, 5.5)] },
  stygianDraught: { name: 'Stygian Draught', reqLevel: 22, tags: null, mods: [{ moreCost: 30 }, perLevels('addStyx', 4, 4)] },
  // ── sustain and conditions ──
  siphon: { name: 'Siphon', reqLevel: 8, tags: null, mods: { leech: 2, lifeOnKill: 2, moreCost: 10 } },
  rollingThunder: { name: 'Rampage', reqLevel: 14, tags: null, mods: [{ moreCost: 15 }, { mods: { moreDamage: 5 }, per: 'recentKills', max: 8 }], trade: 'Weak on bosses.' },
  discharge: { name: 'Discharge', reqLevel: 12, tags: null, mods: { moreVsShocked: 30, shockEffect: 15, moreCost: 15 } },
  finisher: { name: 'Finisher', reqLevel: 18, tags: null, mods: { cullThreshold: 12, moreVsLowLife: 15, moreCost: 15 } },
  wardensBane: { name: "Titan's Bane", reqLevel: 26, tags: null, mods: { moreVsElite: 30, moreVsFullLife: 15, moreCost: 15 }, trade: 'Narrow.' },
  desperation: {
    name: 'Desperation', reqLevel: 22, tags: null, mods: [{ moreCost: 10 }, { mods: { moreDamage: 5 }, per: 'missingLife', max: 8 }, { mods: { leech: 1 }, cond: 'lowLife' }],
    trade: 'Rewards danger.',
  },
  // ── melee ──
  heavySwing: { name: 'Heavy Swing', reqLevel: 4, tags: ['melee'], mods: { moreDamage: 30, incKnockback: 50, incSpeed: -10, moreCost: 10 }, trade: 'Slower.' },
  chargeCoupling: { name: 'Momentum', reqLevel: 10, tags: ['melee', 'movement'], mods: [{ moreDamage: 12, incArea: 15, moreCost: 10 }, { mods: { incCdr: 50 }, tag: 'movement' }] },
  // ── channels, durations, minions and placed things ──
  pressureFeed: { name: 'Fervour', reqLevel: 8, tags: ['channel'], mods: [{ moreSpeed: 22, moreCost: 25 }, { mods: { moreDamage: 15 }, cond: 'channeling' }] },
  slowBurn: { name: 'Slow Burn', reqLevel: 6, tags: ['duration'], mods: { incDuration: 50, moreDamage: 10, moreCost: 15 } },
  flashCycle: {
    name: 'Flash Cycle', reqLevel: 10, tags: ['duration'], mods: { incDuration: -35, incAilmentDuration: -35, moreDamage: 28, moreCost: 10 },
    desc: 'Everything burns out faster, and hotter: skill effects and the ailments the skill inflicts are shorter, and it deals more damage.', trade: 'Shorter uptime.',
  },
  // `sentries` counts minions (g.sentries is g.minions); `mines` counts every placed mine, trap and totem
  overstock: {
    name: 'Muster', reqLevel: 12, tags: ['minion', 'totem', 'trap', 'mine'],
    mods: [{ moreCost: 20 }, { mods: { moreDamage: 6 }, per: 'sentries', max: 6 }, { mods: { moreDamage: 6 }, per: 'totems', max: 6 }, { mods: { moreDamage: 4 }, per: 'mines', max: 8 }],
    desc: 'More allies on the field means more damage for each of them.',
  },
  nekyia: { name: 'Nekyia', reqLevel: 14, tags: ['minion'], mods: { moreDamage: 30, moreCost: 30 } },
};
