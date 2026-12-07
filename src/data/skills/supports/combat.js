// Supports added with the v0.4 roster that change numbers: damage types, crits, charges,
// ailments, minions and totems. Like generic.js, every one is a modifier source with a cost
// multiplier and a trade-off (`trade`). A few also carry `grants` read by the engine at hit time
// (game/skills/supportHits.js): elementalMore, physOnly, furyOnKill, furyOnEliteHit, allyRegen.
const DAMAGING = ['attack', 'spell'];
/** Elemental ailments reduced to nothing (crits always try, so chances alone are not enough):
 *  ignite deals no damage; shock, chill and freeze are floored and last a blink. */
const NO_ELEMENTAL_AILMENTS = {
  moreIgnite: -100, shockEffect: -100, incShockDuration: -100, incFreezeDuration: -100, chillEffect: -100, incChillDuration: -100,
};

export const COMBAT = {
  // ── projectiles ──
  heavyShaft: {
    name: 'Heavy Shaft', reqLevel: 6, tags: ['projectile'],
    mods: [{ incProjSpeed: -30, incKnockback: 30, moreCost: 15 }, { mods: { moreDamage: 25 }, tag: 'projectile' }],
    desc: 'Weighted projectiles fly slower but hit much harder.', trade: 'Slow projectiles.',
  },
  // ── damage types ──
  rimeTemper: {
    name: 'Rime-Tempered', reqLevel: 6, tags: null, kinds: DAMAGING, mods: { physAsCold: 25, chillEffect: 20, moreCost: 15 },
    desc: 'Physical damage carries cold and Chills harder.',
  },
  ichor: {
    name: 'Ichor of the Gods', reqLevel: 18, tags: ['fire', 'cold', 'lightning'], mods: { ...NO_ELEMENTAL_AILMENTS, moreCost: 30 }, grants: { elementalMore: 0.35 },
    desc: 'Pure divine blood: 35% more Elemental Damage, but the skill no longer burns, chills, freezes or shocks.', trade: 'No elemental ailments.',
  },
  sophrosyne: {
    name: 'Sophrosyne', reqLevel: 10, tags: ['spell'], mods: [{ critChance: -100, moreCost: 30 }, { mods: { moreDamage: 30 }, tag: 'spell' }],
    desc: 'Measure in all things: steadier, stronger spells that almost never crit.', trade: 'Crits all but gone.',
  },
  cyclopeanForce: {
    name: 'Cyclopean Might', reqLevel: 14, tags: ['physical'], kinds: DAMAGING, mods: { moreCost: 30 }, grants: { physOnly: 0.4 },
    desc: 'Raw strength of the wall-builders: 40% more Physical Damage, and the skill deals no fire, cold, lightning or styx damage.', trade: 'Physical only.',
  },
  // ── conditions and crits ──
  unbowed: {
    name: 'Unbroken Pride', reqLevel: 16, tags: null, kinds: DAMAGING, mods: [{ moreCost: 20 }, { mods: { moreDamage: 35 }, cond: 'fullLife' }],
    desc: 'Untouched, you strike like a god. One scratch and the spell is broken.', trade: 'Lost the moment you are hit.',
  },
  lynkeus: {
    name: 'Eye of Lynkeus', reqLevel: 8, tags: null, kinds: DAMAGING, mods: { critFlat: 1.5, critChance: 80, moreCost: 20 },
    desc: 'The sharpest eye of the Argonauts: far more Critical Strikes.',
  },
  achillesHeel: {
    name: "Achilles' Heel", reqLevel: 15, tags: null, kinds: DAMAGING, mods: { critMulti: 60, moreCost: 20 },
    desc: 'Find the one weak spot: Critical Strikes hit much harder.', trade: 'Needs crit chance.',
  },
  delphicInsight: {
    name: 'Delphic Insight', reqLevel: 18, tags: null, kinds: DAMAGING,
    mods: [{ insightOnCrit: 100, moreCost: 20 }, { mods: { moreDamage: 5 }, per: 'insight', max: 10 }],
    desc: 'Every Critical Strike is a vision: gain Insight charges.',
  },
  lyssa: {
    name: 'Frenzy of Lyssa', reqLevel: 12, tags: null, kinds: DAMAGING,
    mods: [{ moreCost: 20 }, { mods: { moreDamage: 4 }, per: 'fury', max: 10 }], grants: { furyOnKill: 1, furyOnEliteHit: 25 },
    desc: 'The spirit of mad rage rides the skill: its kills (and a quarter of its hits on rare or unique enemies) grant a Fury charge.',
  },
  // ── ailments ──
  barbedBronze: {
    name: 'Barbed Bronze', reqLevel: 4, tags: ['attack'], mods: { bleedChance: 40, moreBleed: 15, moreCost: 15 },
    desc: 'Barbed edges: hits make enemies bleed.',
  },
  aconite: {
    name: 'Aconite', reqLevel: 6, tags: null, kinds: DAMAGING, mods: { poisonChance: 40, morePoison: 15, moreCost: 15 },
    desc: "Hekate's poison: hits Poison.",
  },
  // Damaging ailments are rolled from the hit, so "25% less hit damage" also lowers them: 100% more
  // damage over time × 25% less hit leaves ailments 50% stronger, as the roster intends.
  nessosBlood: {
    name: 'Blood of Nessos', reqLevel: 16, tags: null, kinds: DAMAGING, mods: { moreDot: 100, moreDamage: -25, moreCost: 30 },
    desc: "The centaur's poisoned blood: damage over time is far stronger, hits weaker.", trade: 'Weak hits.',
  },
  tantalos: {
    name: 'Curse of Tantalos', reqLevel: 20, tags: null, kinds: DAMAGING,
    mods: { incAilmentDuration: 30, incDot: 20, shockEffect: 20, chillEffect: 20, witherEffect: 20, moreCost: 25 },
    desc: 'Suffering that never ends: ailments last longer and bite harder.',
  },
  // ── minions and totems ──
  earthbornVigour: {
    name: 'Earthborn Vigour', reqLevel: 8, tags: ['minion', 'totem'], mods: { minionLife: 40, totemLife: 40, moreCost: 20 }, grants: { allyRegen: 2 },
    desc: 'What the earth bears, it sustains: minions and totems have more life and regenerate 2% of it per second.', trade: 'No damage.',
  },
  furiesLash: {
    name: 'Lash of the Furies', reqLevel: 12, tags: ['minion'], mods: { minionSpeed: 25, minionMoveSpeed: 25, moreCost: 20 },
    desc: 'Drive the dead with the scourge: minions move and strike faster.',
  },
  fieldOfHerms: {
    name: 'Field of Herms', reqLevel: 18, tags: ['totem'], mods: { maxTotems: 1, moreDamage: -20, moreCost: 30 },
    desc: 'Raise one more totem of this kind.', trade: 'Less per totem.',
  },
};
