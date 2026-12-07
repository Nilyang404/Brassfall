// Supports added with the v0.4 roster whose point is behaviour rather than numbers. Each names its
// rule in `grants` (summed per skill by systems/loadout.js), read where the rule lives:
//   parallel       projectile executor: shafts fly side by side, this many units apart
//   pointBlank     supportHits: more damage up close, less far away (1.3× → 0.8× at 600)
//   returning      projectile executor: spent shafts fly home, hitting again
//   extraTargets   hits.js strikeOne: a single-target blow also hits this many enemies near it
//   aftershock     use.js execute: the skill repeats where it was used 0.4 s later at this share
//   inspire        supportHits: +1 Inspiration per use (max this many), 5% more damage each
//   surge          supportEvents: spending this % of max mana on the spell grants Surge
//   thirdCut       supportHits: every third hit 80% more and stuns, the rest 10% less
//   closeGrip      supportHits: more damage at grappling range and after a movement skill
//   frenzy         minions chase; their kills hasten you
//   shades         supportEvents: % chance per hit to raise a shade
//   placeCount     placed.js: traps / mines thrown at once
//   fortify        supportEvents: seconds of Fortify per hit
//   stokeRes       supportHits: fire resistance a burning enemy loses to the skill
//   triggerRadius  placed.js: share added to a trap's trigger radius
const DAMAGING = ['attack', 'spell'];

export const BEHAVIOUR = {
  // ── projectiles ──
  massedRanks: {
    name: 'Massed Ranks', reqLevel: 14, tags: ['projectile'], notTags: ['chain'], mods: { projectiles: 2, moreDamage: -25, moreCost: 30 }, grants: { parallel: 30 },
    desc: 'Two more projectiles, and they fly side by side in a rank instead of spreading out.', trade: 'Narrow cover, but shotguns big targets.',
  },
  closeQuarters: {
    name: 'Close Quarters', reqLevel: 8, tags: ['projectile'], kinds: DAMAGING, mods: { moreCost: 10 }, grants: { pointBlank: 1 },
    desc: 'Projectiles hit up to 30% harder at point-blank range, falling to 20% less at long range.', trade: 'Punishes range.',
  },
  nostos: {
    name: 'Nostos', reqLevel: 16, tags: ['projectile'], notTags: ['chain', 'minion', 'totem'], mods: { moreDamage: -15, moreCost: 25 }, grants: { returning: 1 },
    desc: 'Every projectile makes the long voyage home, striking again on the way back.', trade: 'Less forward range.',
  },
  // ── melee ──
  briareos: {
    name: 'Arms of Briareos', reqLevel: 12, tags: ['strike'], notTags: ['channel'], mods: { moreDamage: -20, moreCost: 30 }, grants: { extraTargets: 2 },
    desc: 'Your strikes reach two more enemies near the one you hit, as if you had arms to spare.', trade: 'Less per target.',
  },
  echo: {
    name: 'Echo', reqLevel: 12, tags: ['slam'], notTags: ['channel', 'movement'], mods: { moreDamage: -10, moreCost: 30 }, grants: { aftershock: 0.6 },
    desc: 'The ground answers your slam with an aftershock at the same spot 0.4 seconds later, for 60% of the damage.', trade: 'Delayed second hit.',
  },
  atropos: {
    name: "Atropos' Shears", reqLevel: 12, tags: ['melee'], kinds: ['attack'], mods: { moreCost: 20 }, grants: { thirdCut: 1 },
    desc: 'Every third hit with the skill deals 80% more Damage and stuns for 0.4 seconds; the other hits deal 10% less.', trade: 'Bursty.',
  },
  antaeus: {
    name: 'Embrace of Antaeus', reqLevel: 9, tags: ['melee'], kinds: ['attack'], mods: { moreCost: 20 }, grants: { closeGrip: 1 },
    desc: 'Fight chest to chest: up to 25% more Damage against enemies right beside you, and 15% more for 2 seconds after a movement skill.', trade: 'Must stay close.',
  },
  ramrod: {
    name: 'Battering Ram', reqLevel: 6, tags: ['melee'], mods: { incKnockback: 60, moreDamage: 10, moreCost: 20 }, grants: { fortify: 4 },
    desc: "Every blow braces you like a ram's head: hitting grants Fortify (20% less damage taken from hits) for 4 seconds.",
  },
  // ── cost ──
  museBreath: {
    name: 'Breath of the Muses', reqLevel: 14, tags: null, kinds: DAMAGING, mods: { moreCost: -25 }, grants: { inspire: 5 },
    desc: 'The Muses lend breath: the skill is cheaper, and each use grants Inspiration (5% more Damage each, up to 5), lost after 3 seconds unused.', trade: 'Rewards constant casting only.',
  },
  nousSurge: {
    name: 'Surge of Nous', reqLevel: 22, tags: ['spell'], mods: { moreCost: 20 }, grants: { surge: 15 },
    desc: 'Spend 15% of your maximum mana on this spell and the mind floods: 10% more spell damage and cast speed and 30% increased mana regeneration for 4 seconds.', trade: 'Needs mana churn.',
  },
  // ── ailments ──
  stoke: {
    name: 'Stoke', reqLevel: 12, tags: null, mods: { moreVsBurning: 35, incIgnite: 20, moreCost: 15 }, grants: { stokeRes: 10 },
    desc: 'Feed the fire: burning enemies take more from everything, and lose 10% fire resistance to the skill.',
  },
  // ── minions ──
  maenadFrenzy: {
    name: 'Maenad Frenzy', reqLevel: 20, tags: ['minion'], mods: { moreMinionDamage: 20, moreCost: 30 }, grants: { frenzy: 1 },
    desc: "Your dead charge into the enemy like the god's wild women; each of their kills grants you 5% attack and cast speed for 4 seconds (up to 15%).", trade: 'Minions over-extend.',
  },
  restlessShades: {
    name: 'Restless Shades', reqLevel: 18, tags: null, kinds: DAMAGING, notTags: ['minion'], mods: { moreCost: 25 }, grants: { shades: 15 },
    desc: 'Every blow risks waking the dead: hits have a 15% chance to raise a shade for 8 seconds (up to 8) that flies at enemies and casts small styx bolts.', trade: 'Random.',
  },
  // ── placed ──
  scatterSeed: {
    name: 'Broadcast Sowing', reqLevel: 15, tags: ['trap', 'mine'], mods: { moreDamage: -25, moreCost: 40 }, grants: { placeCount: 3 },
    desc: 'Scatter them like seed: three traps or mines at a time.', trade: 'Less per device.',
  },
  hairTrigger: {
    name: 'Vigilance', reqLevel: 8, tags: ['trap', 'mine', 'totem'], mods: { throwSpeed: 25, totemPlaceSpeed: 25, moreDamage: 10, moreCost: 15 }, grants: { triggerRadius: 0.2 },
    desc: 'Traps, mines and totems go down faster, and traps spring from 20% further away.',
  },
};
