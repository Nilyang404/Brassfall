// Melee: thrusts, cuts, strikes, slams, the whirls, the charge and the leap, plus the hoplite's
// guard and war-shout. Executors: game/skills/executors/melee*.js (docs/SKILLS.md → Executors).
// `weapon` names what each is meant for (shown, not enforced); 'unarmed' and 'shield' included.
// Attacks: `eff` = the roster's weaponPct / 100; `base` is the level-1 fallback hit.
export const MELEE = {
  spearThrust: {
    name: 'Dory Thrust', kind: 'attack', type: 'thrust', tags: ['attack', 'melee', 'strike', 'physical'], reqLevel: 1,
    weapon: ['spear', 'sword', 'dagger', 'unarmed'], family: 'strike',
    cost: 0, castTime: 0.38, base: { phys: 16 }, eff: 1.2, baseCrit: 5, range: 220, width: 40, every: 3, knock: 60,
    desc: 'Drive the spear through everything in a short line ahead of you. Every third thrust hurls them back. Costs nothing.',
  },
  shieldBash: {
    name: 'Aspis Bash', kind: 'attack', type: 'bash', tags: ['attack', 'melee', 'strike', 'area', 'physical'], reqLevel: 2,
    weapon: ['shield'], family: 'strike',
    cost: 8, castTime: 0.5, base: { phys: 21 }, eff: 1.4, baseCrit: 5, range: 135, arc: 1.05, knock: 120, stun: 0.5, shieldArmour: 2,
    desc: 'Sweep the shield across a wide arc, stunning and hurling back everything in front of you. Hits harder with a heavier shield.',
  },
  earthshaker: {
    name: 'Earthshaker', kind: 'attack', type: 'quake', tags: ['attack', 'melee', 'slam', 'area', 'duration', 'physical'], reqLevel: 12,
    weapon: ['mace', 'staff', 'spear', 'axe', 'unarmed'], family: 'slam',
    cost: 14, castTime: 0.85, base: { phys: 28 }, eff: 1, baseCrit: 5, radius: 140,
    after: { radius: 200, delay: 0.9, mult: 1.25 },
    desc: 'Crack the earth around you. A moment later it heaves again, harder and wider.',
  },
  pankration: {
    name: 'Pankration', kind: 'attack', type: 'flurry', tags: ['attack', 'melee', 'strike', 'physical'], reqLevel: 1,
    weapon: ['unarmed', 'dagger', 'sword', 'spear'], family: 'strike',
    cost: 0, castTime: 0.22, base: { phys: 11 }, eff: 1.05, baseCrit: 5, range: 92, extra: 2, splash: 90, every: 5, upper: 1.5, lift: 0.4,
    desc: 'A flurry of fists that catches the man beside him too. Every fifth blow is an uppercut. Free.',
  },
  leap: {
    name: 'Long Jump', kind: 'movement', type: 'lunge', tags: ['attack', 'melee', 'slam', 'area', 'movement', 'physical'], reqLevel: 8,
    weapon: null, family: 'movement',
    cost: 10, castTime: 0.45, cd: 2.5, base: { phys: 34 }, eff: 1.6, baseCrit: 5, range: 340, radius: 110, stun: 0.6,
    desc: 'Leap to the cursor, untouchable in the air, and land with a shockwave.',
  },
  sacrificialBlade: {
    name: 'Sacrificial Cut', kind: 'attack', type: 'cut', tags: ['attack', 'melee', 'strike', 'area', 'physical', 'fire'], reqLevel: 1,
    weapon: ['dagger', 'sword', 'axe', 'unarmed'], family: 'strike',
    cost: 0, castTime: 0.45, base: { phys: 12, fire: 5 }, eff: 1, baseCrit: 5, range: 125, arc: 0.96,
    gain: { physAsFire: 30 }, offering: { life: 2, more: 20, dur: 3 },
    desc: 'A broad cut with the altar knife. What falls becomes an offering that feeds your next blow. Free.',
  },
  censer: {
    name: 'Swinging Censer', kind: 'attack', type: 'whirl', channel: true, tags: ['attack', 'melee', 'channel', 'area', 'fire'], reqLevel: 4,
    weapon: null, family: 'spin', whirl: 'censer', channelMove: 0.7,
    cost: 4, castTime: 0.2, base: { fire: 9 }, eff: 0.6, baseCrit: 5, radius: 120,
    desc: 'Hold to whirl the burning censer on its chain, scorching everything around you while you walk.',
  },
  harpeCut: {
    name: 'Harpe Reap', kind: 'attack', type: 'reap', tags: ['attack', 'melee', 'strike', 'duration', 'physical'], reqLevel: 4,
    weapon: ['sword', 'axe', 'dagger', 'spear'], family: 'strike',
    cost: 6, castTime: 0.5, base: { phys: 18 }, eff: 1.15, baseCrit: 5, range: 100, ail: { bleed: 100 }, deepen: 25, deepMax: 3,
    desc: "Perseus' hooked blade. Every cut opens a wound, and every wound opened again runs deeper.",
  },
  tremor: {
    name: 'Tremor of Enkelados', kind: 'attack', type: 'tremor', tags: ['attack', 'melee', 'slam', 'area', 'physical'], reqLevel: 4,
    weapon: ['mace', 'staff', 'axe', 'spear', 'unarmed'], family: 'slam',
    cost: 8, castTime: 0.8, base: { phys: 26 }, eff: 1.3, baseCrit: 5, range: 360, arc: 0.44, stun: 0.4, time: 0.25,
    desc: 'Strike the ground as the giant under Etna does when he turns in his sleep. The earth splits ahead of you.',
  },
  boltStrike: {
    name: 'Strike of the Keraunos', kind: 'attack', type: 'thunderStrike', tags: ['attack', 'melee', 'strike', 'projectile', 'lightning'], reqLevel: 10,
    weapon: ['spear', 'sword', 'mace', 'staff', 'unarmed'], family: 'strike',
    cost: 7, castTime: 0.4, base: { phys: 18 }, eff: 1.1, baseCrit: 5, range: 90, convert: 0.5, bolts: 4, fan: 1.2, boltRange: 400, boltMult: 0.35,
    desc: 'Strike with borrowed thunder. The blow lands, and the bolt goes on through the crowd.',
  },
  feint: {
    name: "Hermes' Feint", kind: 'attack', type: 'feint', tags: ['attack', 'melee', 'strike', 'movement', 'physical'], reqLevel: 14,
    weapon: ['dagger', 'sword', 'spear', 'unarmed'], family: 'strike',
    cost: 9, castTime: 0.35, cd: 2, uses: 3, recharge: 1.5, base: { phys: 40 }, eff: 2.5, baseCrit: 5, range: 450, near: 140,
    desc: 'Step as the messenger steps: you are already behind them when they see you. Three uses that recharge.',
  },
  kouretes: {
    name: 'Dance of the Kouretes', kind: 'attack', type: 'whirl', channel: true, tags: ['attack', 'melee', 'channel', 'area', 'physical'], reqLevel: 12,
    weapon: ['melee'], family: 'spin', whirl: 'kouretes', channelMove: 0.8,
    cost: 3, castTime: 0.25, base: { phys: 9 }, eff: 0.7, baseCrit: 5, radius: 110,
    desc: 'The war-dance that hid the infant Zeus: a whirl of clashing bronze that no one can hear past and no one can step through.',
  },
  marathonCharge: {
    name: 'Marathon Charge', kind: 'movement', type: 'charge', tags: ['attack', 'melee', 'movement', 'area', 'physical'], reqLevel: 6,
    weapon: ['shield'], family: 'guard',
    cost: 8, castTime: 0.6, base: { phys: 16 }, eff: 0.7, baseCrit: 5, range: 420, speed: 900, radius: 80, distBonus: 1,
    desc: 'Run at them behind the shield, as the citizens ran at Marathon. The longer the run, the harder the crash.',
  },
  lionSkin: {
    name: 'Skin of the Nemean Lion', kind: 'guard', type: 'hide', tags: ['spell', 'duration', 'physical'], reqLevel: 7,
    weapon: null, family: 'guard',
    cost: 12, castTime: 0.1, cd: 4, duration: 1.5, base: {}, eff: 0, baseCrit: 0, prevent: 70, pool: 60, poolPerLevel: 18, cleanse: ['bleed'],
    desc: "Throw the lion's hide over your shoulders. For a heartbeat, no blade can find you.",
  },
  stentorCry: {
    name: "Stentor's Cry", kind: 'warcry', type: 'warcry', tags: ['warcry', 'area', 'duration'], reqLevel: 15,
    weapon: null, family: 'warcry', cry: 'stentor',
    cost: 12, castTime: 0.3, cd: 6, duration: 4, base: {}, eff: 0, baseCrit: 0, radius: 380, taunt: 2,
    debuff: { taken: 10, perEnemy: 1, max: 20, dur: 4 }, empower: { count: 3, more: 30, stun: 0.3, dur: 8 },
    desc: 'The herald with a bronze voice shouts as loud as fifty men. Your enemies falter, and your next blows land like thunder.',
  },
};
