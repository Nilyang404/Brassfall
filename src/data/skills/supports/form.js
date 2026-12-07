// Supports that change HOW a skill is used: who casts it (totem, mine, trap), what sets it off
// (triggers) and how often it repeats. See docs/SKILLS.md → "Form-changing supports".
//   form     the skill is no longer cast by you but by a placed caster of this kind
//   trigger  { on, icd, link?, linkKinds?, ... } — icd: internal cooldown (s) of this support's casts;
//            every trigger also shares MAX_TRIGGERS_PER_SEC (game/skills/triggers.js) — `link: true` supports sit on a host skill and name
//            a target skill; the others sit on the very skill they fire
//   grants   behaviour numbers summed onto the skill (not stats): seals, escalate, repeatLock…
//   linkMods a modifier source applied to the linked skill while the link stands
const DAMAGING = ['attack', 'spell'];
const NOT_PLACEABLE = ['channel', 'movement', 'minion', 'trap', 'totem', 'buff'];
const NOT_REPEATED = ['channel', 'minion', 'trap', 'mine', 'totem', 'buff', 'curse'];
const SELF_FIRED = ['spell', 'guard', 'warcry', 'curse'];

export const FORM = {
  dragonsTeeth: {
    name: "Dragon's Teeth", reqLevel: 8, tags: null, notTags: NOT_PLACEABLE, kinds: DAMAGING, group: 'form', form: 'mine', addTags: ['mine'],
    mods: { moreDamage: 35, moreCost: 40 },
    desc: 'The skill is sown as a mine instead of being used. Up to 15 lie in wait; Detonate sets them off one after another and each uses the skill at the nearest enemy.',
    trade: 'Delayed, needs a detonation key press.',
  },
  waysideHerm: {
    name: 'Wayside Herm', reqLevel: 4, tags: null, notTags: ['movement', 'minion', 'trap', 'channel', 'buff'], kinds: ['spell'], group: 'form', form: 'totem', addTags: ['totem'],
    mods: { moreDamage: -20, moreSpeed: -20, moreCost: 100 },
    desc: 'You raise a herm that casts the spell for you at enemies in range until it falls or fades. You cannot cast the spell yourself.',
    trade: 'Cannot cast it yourself.',
  },
  gastraphetes: {
    name: 'Gastraphetes', reqLevel: 4, tags: ['projectile'], notTags: ['movement', 'minion', 'trap'], kinds: ['attack'], group: 'form', form: 'totem', addTags: ['totem'],
    mods: { moreDamage: -15, moreSpeed: -20, moreCost: 100 },
    desc: 'You set up a belly-bow on a post that looses the attack at enemies in range until it falls or fades. You cannot use the attack yourself.',
    trade: 'Cannot use it yourself.',
  },
  deadfall: {
    name: "Hunter's Deadfall", reqLevel: 8, tags: null, notTags: NOT_PLACEABLE, kinds: DAMAGING, group: 'form', form: 'trap', addTags: ['trap'],
    mods: { moreDamage: 25, moreCost: 30 },
    desc: 'The skill is thrown as a trap. It arms after a moment and springs on the first enemy to come near, using the skill at it. Up to 15 traps.',
    trade: 'Fires only where enemies walk.',
  },
  // ── triggers with a link ──
  kairos: {
    name: 'Kairos', reqLevel: 18, tags: null, notTags: ['minion', 'trap'], kinds: ['attack'],
    trigger: { on: 'crit', icd: 0.15, link: true, linkKinds: ['spell'] },
    mods: { moreCost: 20, critChance: 20 }, linkMods: { moreDamage: -20 },
    desc: "The seized moment: this attack's Critical Strikes cast the linked spell (at most once every 0.15 seconds). The linked spell cannot be cast by hand and deals 20% less Damage.",
    trade: 'Linked spell cannot be cast by hand.',
  },
  keres: {
    name: 'Flight of the Keres', reqLevel: 12, tags: null, notTags: ['minion', 'trap'], kinds: DAMAGING,
    trigger: { on: 'kill', icd: 0.25, link: true, linkKinds: ['spell', 'curse'] },
    mods: { moreCost: 25 }, linkMods: { moreDamage: -10 },
    desc: 'Kills with this skill cast the linked spell where the enemy fell (at most once every 0.25 seconds). The linked spell cannot be cast by hand.',
    trade: 'Needs kills to fire.',
  },
  strophe: {
    name: 'Strophe', reqLevel: 24, tags: ['channel'],
    trigger: { on: 'channel', interval: 0.35, icd: 0.35, link: true, linkKinds: ['spell', 'curse'] },
    mods: { moreCost: 30 }, linkMods: { moreDamage: -15 },
    desc: 'While you channel this skill it casts the linked spell every 0.35 seconds. The linked spell cannot be cast by hand.',
    trade: 'Only while standing and channelling.',
  },
  // ── triggers that sit on the skill they fire ──
  nemesisDue: {
    name: "Nemesis' Due", reqLevel: 16, tags: null, notTags: ['channel', 'movement'], kinds: SELF_FIRED, group: 'form',
    trigger: { on: 'hurt', icd: 0.25, threshold: 28, thresholdPerLevel: 4, levelCap: 0.7 },
    mods: { moreDamage: -25, moreCost: 20 },
    desc: 'The skill casts itself once you have taken enough Damage (the amount grows with your level; at most once every 0.25 seconds). It cannot be cast by hand, and its level is capped at 70% of yours.',
    trade: 'No manual cast; weak damage.',
  },
  lastLibation: {
    name: 'Last Libation', reqLevel: 20, tags: null, notTags: ['channel', 'movement', 'buff'], kinds: ['spell', 'curse'], group: 'form',
    trigger: { on: 'death', icd: 1, free: true },
    mods: { moreDamage: 80, incArea: 40 },
    desc: 'The skill is cast, free of cost, at the moment you die. It cannot be cast by hand.',
    trade: 'Only on death.',
  },
  // ── repeats ──
  antiphon: {
    name: 'Antiphon', reqLevel: 20, tags: ['spell'], notTags: NOT_REPEATED, kinds: ['spell'],
    mods: { repeat: 1, moreSpeed: 10, moreDamage: -15, moreCost: 40 }, grants: { repeatLock: 0.55 },
    desc: 'The spell answers itself: each cast is repeated once, and you stand through the repeat.',
    trade: 'You stand through the repeat.',
  },
  hundredHands: {
    name: 'Hundred Hands', reqLevel: 20, tags: ['melee'], notTags: ['channel', 'movement'], kinds: ['attack'],
    mods: { repeat: 2, moreSpeed: 20, moreDamage: -25, moreCost: 40 }, grants: { repeatLock: 0.6, escalate: 0.22 },
    desc: 'The attack repeats twice more. The second blow deals 22% more Damage and the third 44% more; once begun, the three blows cannot be cut short.',
    trade: 'Cannot be cut short.',
  },
  sealedPithos: {
    name: 'Sealed Pithos', reqLevel: 26, tags: ['spell'], notTags: NOT_REPEATED, kinds: ['spell'],
    mods: { moreCost: 35, moreDamage: -10 }, grants: { seals: 3, sealTime: 0.9, sealMult: 0.6 },
    desc: 'The spell gathers a seal every 0.9 seconds it goes unused, up to 3. Casting breaks them all: each seal repeats the spell at 60% Damage.',
    trade: 'Burst, not sustained.',
  },
};
