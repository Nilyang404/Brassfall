// Spells (docs/roster.json → actives, Area "Spells"): bolts and chains, fire, frost, storm and
// Styx. Executors: projectile.js (arc, boomerang), spells.js (fireball, needle, kiss, anchorNova,
// pyre, lament), area.js (meteor, dotZone, omen, flameWall, mist), channel.js (jet).
export const SPELLS = {
  stolenSpark: {
    name: 'Stolen Spark', kind: 'spell', type: 'arc', tags: ['spell', 'lightning', 'chain'], reqLevel: 1,
    cost: 4, castTime: 0.45, base: { lightning: 21 }, eff: 1.2, baseCrit: 6,
    desc: 'Fling a spark from the brazier that leaps between enemies.',
  },
  moonBlade: {
    name: 'Triple Moon', kind: 'spell', type: 'boomerang', tags: ['spell', 'projectile', 'cold'], reqLevel: 4,
    cost: 11, castTime: 0.55, base: { cold: 6 }, eff: 0.8, baseCrit: 6, proj: 3,
    desc: 'Cast three moon-blades that slice outward and return, Chilling what they cut.',
  },
  prometheanFire: {
    name: 'Promethean Fire', kind: 'spell', type: 'fireball', tags: ['spell', 'projectile', 'area', 'fire'], reqLevel: 1,
    cost: 6, castTime: 0.65, base: { fire: 22 }, eff: 1.6, baseCrit: 6, ail: { ignite: 25 },
    speed: 700, projLife: 1.1, radius: 50, radiusMax: 90, grow: 520,
    desc: 'The fire carried down in a fennel stalk, thrown back at those who chained the thief.',
  },
  khioneNeedle: {
    name: "Khione's Needle", kind: 'spell', type: 'needle', tags: ['spell', 'projectile', 'duration', 'cold'], reqLevel: 4,
    cost: 7, castTime: 0.6, base: { cold: 20 }, eff: 1.3, baseCrit: 7, speed: 260, projLife: 2.5,
    desc: "A sliver of the snow-nymph's winter, slow and patient, piercing all it passes.",
  },
  thanatosKiss: {
    name: 'Kiss of Thanatos', kind: 'spell', type: 'kiss', tags: ['spell', 'projectile', 'duration', 'styx'], reqLevel: 6,
    cost: 9, castTime: 0.6, base: { styx: 36 }, eff: 0.9, baseCrit: 5, speed: 380, projLife: 1.6, touch: 0.25, dotTime: 3.8, heal: 0.005,
    desc: 'The kindly god of death bends close. What he kisses wastes away, and you drink the warmth it loses.',
  },
  demeterGrief: {
    name: "Demeter's Grief", kind: 'spell', type: 'anchorNova', tags: ['spell', 'area', 'cold'], reqLevel: 8,
    cost: 12, castTime: 0.7, base: { cold: 26 }, eff: 1.2, baseCrit: 6, radius: 160, anchors: 6, freezeAt: 0.15,
    desc: 'The mother\'s grief turns the year to winter. Frost bursts from you, or from every needle of ice you have cast.',
  },
  burntOffering: {
    name: 'Burnt Offering', kind: 'spell', type: 'dotZone', tags: ['spell', 'area', 'duration', 'fire'], reqLevel: 8,
    cost: 16, castTime: 0.7, base: { fire: 24 }, eff: 0.6, baseCrit: 5,
    zone: { radius: 120, duration: 6, max: 2, style: 'altar', heal: 0.01 },
    desc: 'Kindle an altar fire at the cursor. Enemies standing in it burn; those that die there feed you.',
  },
  miasma: {
    name: 'Ritual Miasma', kind: 'spell', type: 'miasma', tags: ['spell', 'area', 'duration', 'styx'], reqLevel: 9,
    cost: 10, castTime: 0.5, base: { styx: 20 }, eff: 0.5, baseCrit: 5, radius: 140, duration: 4, spread: 140,
    desc: 'Spill blood on the threshold. The pollution clings, and when it kills, it moves on to the next.',
  },
  crossroads: {
    name: 'Crossroads', kind: 'spell', type: 'dotZone', tags: ['spell', 'area', 'duration', 'styx'], reqLevel: 10,
    cost: 18, castTime: 0.7, base: { styx: 18 }, eff: 0.6, baseCrit: 5,
    zone: { radius: 150, duration: 5, max: 3, style: 'crossroads', wither: 1 },
    desc: "Mark Hecate's crossing at the cursor. Those who stand in it rot and Wither.",
  },
  phlegethonWall: {
    name: 'Wall of Phlegethon', kind: 'spell', type: 'flameWall', tags: ['spell', 'area', 'duration', 'fire'], reqLevel: 12,
    cost: 14, castTime: 0.6, base: { fire: 24 }, eff: 0.6, baseCrit: 5, length: 280, duration: 4, max: 3, feed: 0.3,
    desc: 'Draw up the burning river of the underworld in a line. Anything you throw through it comes out burning.',
  },
  funeralPyre: {
    name: 'Pyre of Patroklos', kind: 'spell', type: 'pyre', tags: ['spell', 'area', 'fire'], reqLevel: 13,
    cost: 12, castTime: 0.5, base: { fire: 8 }, eff: 0.4, baseCrit: 5, reach: 120, radius: 110, lifeShare: 0.06,
    desc: 'Give the fallen the funeral the hero had. The flames reach everyone standing too close.',
  },
  thunderOmen: {
    name: 'Omen of the Thunderer', kind: 'spell', type: 'omen', tags: ['spell', 'area', 'duration', 'lightning'], reqLevel: 14,
    cost: 10, castTime: 0.5, base: { lightning: 34 }, eff: 1.6, baseCrit: 6, radius: 90, max: 3, prime: 0.5, fuse: 1.6,
    desc: 'Mark the ground with the god\'s omen. When it ripens, or when you speak again, the sky answers.',
  },
  hyperboreanMist: {
    name: 'Hyperborean Mist', kind: 'spell', type: 'mist', tags: ['spell', 'area', 'duration', 'cold'], reqLevel: 18,
    cost: 16, castTime: 0.75, base: { cold: 22 }, eff: 0.6, baseCrit: 6, radius: 100, travel: 3, max: 3, chill: 0.25, burstMult: 3,
    desc: 'Breathe out the wind from beyond the north. It creeps toward your enemies, freezing them, and shatters when it stops.',
  },
  prophecy: {
    name: 'Fulfilment', kind: 'spell', type: 'meteor', tags: ['spell', 'area', 'fire'], reqLevel: 18,
    cost: 24, castTime: 0.9, base: { fire: 40 }, eff: 1.5, baseCrit: 6, radius: 180, delay: 1.2, burn: 0.25, burnTime: 3,
    desc: 'Speak a doom. A moment later a falling star makes it true and the ground burns.',
  },
  dissonance: {
    name: 'Dissonance', kind: 'spell', type: 'jet', channel: true, tags: ['spell', 'channel', 'area', 'cold', 'song'], reqLevel: 1,
    cost: 1, castTime: 0.15, base: { cold: 7 }, eff: 0.3, baseCrit: 5, range: 250, arc: 0.44, chillStack: 0.06, chillMax: 0.3, jetFx: 'spChevrons',
    desc: 'Hold to rake the strings, pouring a cone of jagged sound that Chills.',
  },
  dirge: {
    name: 'Dirge', kind: 'spell', type: 'lament', tags: ['spell', 'area', 'styx', 'song'], reqLevel: 5,
    cost: 14, castTime: 0.6, base: { styx: 17 }, eff: 1.1, baseCrit: 5, radius: 260, roll: 0.35, slow: 0.2, slowTime: 4, wither: 1,
    desc: 'Sing one line of lament. A ring of grief rolls outward and Withers everything it passes.',
  },
};
