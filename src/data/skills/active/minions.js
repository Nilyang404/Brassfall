// Summoned allies and natively placed skills (traps, totems, mines).
// `minion` describes the ally (docs/SKILLS.md → Minions):
//   mode     'post' stands where raised | 'follow' keeps to heel | 'chase' runs enemies down
//   attack   the executor the minion uses; interval, range (to find a target), speed, reach (melee)
//   count    minions raised per cast (default 1); limit: how many of this skill may stand at once
//   life     hit points at level 1 (× minion life); armourShare: share of your Armour it has
//   leash    a chaser never strays further than this from you
//   formation 'wall': the raised minions stand shoulder to shoulder across the aim
//   blocks   the minion stops enemy projectiles without being hurt by them
//   prey     the minion goes for the enemy you last hit
//   permanent it stays until it dies; ward: modifiers you have while it stands
export const MINIONS = {
  spartoi: {
    name: 'Sown Men of Kadmos', kind: 'minion', type: 'summon', tags: ['minion', 'melee', 'duration', 'physical'], reqLevel: 4,
    cost: 14, castTime: 0.6, base: { phys: 12 }, eff: 0.8, baseCrit: 5, duration: 25,
    minion: { mode: 'chase', attack: 'strike', interval: 0.8, range: 520, speed: 260, reach: 44, count: 2, limit: 6, life: 150, armourShare: 0.5, leash: 640 },
    desc: "Sow the dragon's teeth in the furrow. Armed men spring up and fight for you.",
  },
  gegenes: {
    name: 'Earthborn Guardian', kind: 'minion', type: 'summon', tags: ['minion', 'melee', 'area', 'physical'], reqLevel: 16,
    cost: 30, castTime: 1, cd: 6, base: { phys: 40 }, eff: 1.2, baseCrit: 5, radius: 110,
    minion: {
      mode: 'chase', attack: 'nova', interval: 1.4, range: 300, speed: 200, reach: 70, count: 1, limit: 1, life: 520, armourShare: 1, leash: 320,
      permanent: true, ward: { incArmour: 10, lifeRegenPct: 1 },
    },
    desc: 'Wake one of the six-armed giants born of the earth. It guards you, and its stony calm settles into your skin.',
  },
  phalanx: {
    name: 'Phalanx of the Fallen', kind: 'minion', type: 'summon', tags: ['minion', 'melee', 'physical', 'duration'], reqLevel: 10,
    cost: 20, castTime: 0.5, base: { phys: 10 }, eff: 0.7, baseCrit: 5, duration: 12, range: 90,
    minion: { mode: 'post', attack: 'strike', interval: 0.7, range: 110, count: 3, limit: 6, life: 160, formation: 'wall', blocks: true },
    desc: 'Raise three fallen comrades as a shield wall. They stop arrows and spear whatever comes close.',
  },
  houndCall: {
    name: 'Call the Pack', kind: 'minion', type: 'summon', tags: ['minion', 'melee', 'physical', 'duration'], reqLevel: 8,
    cost: 22, castTime: 0.5, cd: 4, base: { phys: 14 }, eff: 0.8, baseCrit: 5, duration: 20, ail: { bleed: 25 },
    minion: { mode: 'chase', attack: 'strike', interval: 0.55, range: 620, speed: 300, reach: 46, count: 2, limit: 6, prey: true },
    desc: 'Whistle up two Laconian hounds that run down and savage your quarry.',
  },
  shadeChorus: {
    name: 'Chorus of Shades', kind: 'minion', type: 'summon', tags: ['minion', 'projectile', 'styx', 'song', 'duration'], reqLevel: 12,
    cost: 24, castTime: 0.6, base: { styx: 11 }, eff: 0.6, baseCrit: 5, duration: 20, pierce: 3,
    minion: { mode: 'follow', attack: 'projectile', interval: 1, range: 480, speed: 230, count: 2, limit: 4 },
    desc: 'Call up dead singers who drift after you and cast blades of sound at your enemies.',
  },
};

export const PLACED = {
  // Bronze Snare lives in active/ranged.js (owned by the Ranged area).
  // A herm that breathes three tongues of flame per use (one every 0.2 s at its 0.6 s use time).
  hearthHerm: {
    name: 'Herm of Hestia', kind: 'spell', type: 'hearthBreath', form: 'totem', tags: ['spell', 'totem', 'projectile', 'duration', 'fire'], reqLevel: 7,
    cost: 16, castTime: 0.6, base: { fire: 7 }, eff: 0.3, baseCrit: 5, range: 260, arc: 0.27, flames: 3, flameGap: 0.2, totemRange: 300,
    ail: { ignite: 20 }, placed: { limit: 1, life: 10 },
    desc: 'Set up a herm crowned with the hearth-fire. It breathes flame at whatever comes near.',
  },
  // Detonated apples go off in sequence; each one in a chain deals 8% more than the one before.
  erisApple: {
    name: 'Apple of Eris', kind: 'spell', type: 'appleBurst', form: 'mine', tags: ['spell', 'mine', 'area', 'duration', 'fire'], reqLevel: 15,
    cost: 8, castTime: 0.3, base: { fire: 13 }, eff: 0.6, baseCrit: 6, radius: 90, chainStep: 0.08, chainMax: 0.8,
    placed: { limit: 15, life: 20, arm: 0.3, expire: 'cast' }, // an apple pushed out or left too long bursts anyway
    desc: 'Roll the golden apple of strife among them. When you call, it bursts into ruinous fire, each louder than the last.',
  },
};
