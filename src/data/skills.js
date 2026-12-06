// Every skill is data: a `type` picks the executor in game/skills.js and the rest are its
// parameters. Tags decide which supports fit and which scoped modifiers apply.
export const SKILLS = {
  // ── Hoplite ──
  spearThrust: {
    name: 'Dory Thrust', type: 'projectile', tags: ['melee', 'projectile', 'physical'], cost: 0, castTime: 0.38, base: { phys: 16 }, eff: 1.3, pierce: 4, projLife: 0.26,
    desc: 'Drive the spear through everything in a short line ahead of you. Costs nothing.',
  },
  shieldBash: {
    name: 'Aspis Bash', type: 'slam', tags: ['melee', 'area', 'physical'], cost: 8, castTime: 0.5, base: { phys: 21 }, eff: 1.3, range: 135, arc: 1.05,
    desc: 'Sweep the shield across a wide arc, hurling back everything in front of you.',
  },
  phalanx: {
    name: 'Phalanx of the Fallen', type: 'sentry', tags: ['construct', 'projectile', 'physical', 'duration'], cost: 20, castTime: 0.5, base: { phys: 10 }, eff: 0.7,
    desc: 'Raise the shade of a fallen comrade who holds the line and casts spears. It inherits your supports.',
  },
  earthshaker: {
    name: 'Earthshaker', type: 'nova', tags: ['melee', 'area', 'physical'], cost: 16, castTime: 0.75, cd: 4, base: { phys: 42 }, eff: 1.8,
    desc: 'Slam the spear-butt into the ground, cracking the earth around you and throwing enemies back.',
  },
  // ── Huntress ──
  splitShot: {
    name: 'Split Shot', type: 'projectile', tags: ['projectile', 'physical'], cost: 2, castTime: 0.3, base: { phys: 11 }, eff: 1.1, proj: 3,
    desc: 'Loose three arrows in a fan. Extra projectiles add arrows.',
  },
  piercingArrow: {
    name: 'Starpiercer', type: 'projectile', tags: ['projectile', 'physical'], cost: 12, castTime: 0.8, base: { phys: 46 }, eff: 2.2, pierce: 99, projLife: 1.2,
    desc: 'A drawn-out shot that passes through every enemy in its path.',
  },
  snare: {
    name: 'Bronze Snare', type: 'mine', tags: ['construct', 'area', 'physical', 'duration'], cost: 10, castTime: 0.35, base: { phys: 30 }, eff: 1.4,
    desc: 'Set a toothed bronze trap at the cursor. It springs when an enemy steps close.',
  },
  houndCall: {
    name: 'Call the Pack', type: 'sentry', minion: 'chase', tags: ['construct', 'physical', 'duration'], cost: 22, castTime: 0.5, cd: 6, base: { phys: 14 }, eff: 0.8,
    desc: 'Whistle up a Laconian hound that runs down and savages nearby enemies.',
  },
  // ── Mystes ──
  stolenSpark: {
    name: 'Stolen Spark', type: 'arc', tags: ['lightning', 'chain', 'spell'], cost: 3, castTime: 0.4, base: { lightning: 16 }, eff: 1.2,
    desc: 'Fling a spark from the brazier that leaps between enemies. Extra projectiles add sparks.',
  },
  moonBlade: {
    name: 'Triple Moon', type: 'boomerang', tags: ['projectile', 'cold', 'spell'], cost: 11, castTime: 0.5, base: { cold: 14 }, eff: 0.8, proj: 3,
    desc: 'Cast three moon-blades that slice outward, rebound from walls and return, Chilling what they cut.',
  },
  crossroads: {
    name: 'Crossroads', type: 'rain', tags: ['area', 'styx', 'spell', 'duration'], cost: 18, castTime: 0.7, cd: 1.5, base: { styx: 12 }, eff: 0.6,
    desc: "Mark Hecate's crossing at the cursor. Baleful fires fall there, Withering all they touch.",
  },
  prophecy: {
    name: 'Fulfilment', type: 'lob', tags: ['area', 'fire', 'spell'], cost: 22, castTime: 0.6, cd: 5, base: { fire: 60 }, eff: 2.4,
    desc: 'Speak a doom. A moment later a falling star makes it true.',
  },
  // ── Agonist ──
  pankration: {
    name: 'Pankration', type: 'slam', tags: ['melee', 'area', 'physical'], cost: 0, castTime: 0.22, base: { phys: 9 }, eff: 0.8, range: 92, arc: 0.9, light: true,
    desc: 'A flurry of studded fists. Very fast, and free.',
  },
  discus: {
    name: 'Discus', type: 'boomerang', tags: ['projectile', 'physical'], cost: 9, castTime: 0.5, base: { phys: 19 }, eff: 1.0,
    desc: 'Hurl a bronze discus that pierces everything, ricochets off walls and returns to your hand.',
  },
  leap: {
    name: 'Long Jump', type: 'lunge', tags: ['melee', 'area', 'physical', 'movement'], cost: 10, castTime: 0.45, cd: 3, base: { phys: 34 }, eff: 1.8, range: 340,
    desc: 'Leap to the cursor, untouchable in the air, and land with a shockwave.',
  },
  warPaean: {
    name: 'War Paean', type: 'buff', tags: ['warcry', 'buff', 'duration'], cost: 14, castTime: 0.3, cd: 10, duration: 6, base: {}, eff: 0,
    buff: { incSpeed: 20, incDamage: 12, lifeOnHit: 3 },
    desc: 'Roar the victory hymn: for 6 seconds, 20% increased Skill Speed, 12% increased Damage and Life gained on Hit.',
  },
  // ── Rhapsode ──
  dissonance: {
    name: 'Dissonance', type: 'jet', channel: true, tags: ['area', 'cold', 'song', 'channel'], cost: 1, castTime: 0.15, base: { cold: 5.5 }, eff: 0.3, range: 250, arc: 0.45,
    desc: 'Hold to rake the strings, pouring a cone of jagged sound that Chills.',
  },
  dirge: {
    name: 'Dirge', type: 'nova', tags: ['area', 'styx', 'song'], cost: 14, castTime: 0.6, base: { styx: 20 }, eff: 1.1,
    desc: 'Sing one line of lament. A ring of grief rolls outward and Withers everything it passes.',
  },
  shadeChorus: {
    name: 'Chorus of Shades', type: 'sentry', minion: 'follow', tags: ['construct', 'projectile', 'styx', 'song', 'duration'], cost: 24, castTime: 0.6, base: { styx: 8 }, eff: 0.6,
    desc: 'Call up a dead singer who drifts after you and casts blades of sound at your enemies.',
  },
  frenzySong: {
    name: 'Dithyramb', type: 'buff', tags: ['song', 'buff', 'duration'], cost: 16, castTime: 0.3, cd: 12, duration: 8, base: {}, eff: 0,
    buff: { incSpeed: 25, moveSpeed: 15 },
    desc: 'A hymn to the mad god: for 8 seconds, 25% increased Skill Speed and 15% increased Movement Speed.',
  },
  // ── Hierophant ──
  sacrificialBlade: {
    name: 'Sacrificial Cut', type: 'slam', tags: ['melee', 'area', 'physical', 'fire'], cost: 0, castTime: 0.45, base: { phys: 14, fire: 6 }, eff: 1.3, range: 125, arc: 1.0,
    desc: 'A broad cut with the altar knife, as you would open a bull. Costs nothing.',
  },
  censer: {
    name: 'Swinging Censer', type: 'spin', channel: true, tags: ['melee', 'area', 'fire', 'channel'], cost: 4, castTime: 0.2, base: { fire: 9 }, eff: 0.6,
    desc: 'Hold to whirl the burning censer on its chain, scorching everything around you while you walk.',
  },
  burntOffering: {
    name: 'Burnt Offering', type: 'rain', tags: ['area', 'fire', 'spell', 'duration'], cost: 18, castTime: 0.7, cd: 2, base: { fire: 18 }, eff: 0.8,
    desc: 'Kindle an altar at the cursor. Fire falls on it again and again.',
  },
  stygianVow: {
    name: 'Stygian Vow', type: 'buff', tags: ['styx', 'buff', 'duration'], cost: 20, castTime: 0.5, cd: 14, duration: 10, base: {}, eff: 0,
    buff: { moreDamage: 25, physAsStyx: 30, moreTaken: 10 },
    desc: 'Swear by the river: for 10 seconds, 25% more Damage and 30% of Physical Damage gained as Styx, but you take 10% more Damage.',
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
  overpressure: { name: 'Hubris', tags: null, mods: { moreDamage: 35, moreCost: 50 } },
  echo: { name: 'Echo', tags: ['projectile', 'chain', 'area'], notTags: ['channel', 'construct'], mods: { repeat: 1, moreDamage: -18, moreCost: 40 } },
  combustion: { name: 'Firebrand', tags: null, mods: { physAsFire: 25, igniteChance: 40 } },
  galvanize: { name: 'Stormcall', tags: null, mods: { physAsLightning: 25, shockChance: 40 } },
  frostbite: { name: 'Frostbite', tags: ['cold'], mods: { incCold: 30, moreVsLowLife: 15 } },
  lethe: { name: 'Waters of Lethe', tags: null, mods: { physAsStyx: 25, moreCost: 20 } },
  siphon: { name: 'Siphon', tags: null, mods: { leech: 2, lifeOnKill: 2 } },
  // `mods` may be any source shape (see systems/stats.js); `tags` still decide which skills a support fits.
  heavySwing: { name: 'Heavy Swing', tags: ['melee'], mods: { moreDamage: 30, incKnockback: 50, incSpeed: -10 } },
  chargeCoupling: { name: 'Momentum', tags: ['melee', 'movement'], mods: [{ moreDamage: 12, incArea: 15 }, { mods: { incCdr: 50 }, tag: 'movement' }] },
  tightTolerance: { name: 'Focus', tags: ['area'], mods: { moreArea: -30, moreDamage: 35 } },
  ramrod: { name: 'Battering Ram', tags: ['melee', 'area'], mods: { incKnockback: 90, moreDamage: 10 } },
  pressureFeed: { name: 'Fervour', tags: ['channel'], mods: [{ moreSpeed: 22, moreCost: 25 }, { mods: { moreDamage: 15 }, cond: 'channeling' }] },
  overstock: { name: 'Muster', tags: ['construct'], mods: [{ moreCost: 20 }, { mods: { moreDamage: 6 }, per: 'sentries', max: 6 }, { mods: { moreDamage: 4 }, per: 'mines', max: 8 }] },
  hairTrigger: { name: 'Vigilance', tags: ['construct'], mods: { incSpeed: 25, incArea: 20, moreDamage: 10 } },
  slowBurn: { name: 'Slow Burn', tags: ['duration'], mods: { incDuration: 50, moreDamage: 10 } },
  flashCycle: { name: 'Flash Cycle', tags: ['duration'], mods: { incDuration: -35, moreDamage: 28 } },
  rollingThunder: { name: 'Rampage', tags: null, mods: [{ moreCost: 15 }, { mods: { moreDamage: 5 }, per: 'recentKills', max: 8 }] },
  stoke: { name: 'Stoke', tags: null, mods: { moreVsBurning: 35, incIgnite: 20 } },
  discharge: { name: 'Discharge', tags: null, mods: { moreVsShocked: 30, shockEffect: 15 } },
  finisher: { name: 'Finisher', tags: null, mods: { cullThreshold: 12, moreVsLowLife: 15 } },
  wardensBane: { name: "Titan's Bane", tags: null, mods: { moreVsElite: 30, moreVsFullLife: 15 } },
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
    name: 'Herald of Bronze', color: '#d9a441',
    desc: 'Enemies you kill detonate, dealing 12% of their maximum Life as Physical Damage to those nearby.',
  },
  storm: {
    name: 'Herald of the Stolen Bolt', color: '#7fd4ff',
    desc: 'Kills call down 3 lightning strikes on nearby enemies. 30% chance to Shock.',
  },
  cinder: {
    name: 'Herald of the Pyre', color: '#ff7a3a',
    desc: 'Kills release a wave of fire that Ignites nearby enemies. +15% chance to Ignite.',
    mods: { igniteChance: 15 },
  },
};
export const HERALD_RESERVE = 0.25;
