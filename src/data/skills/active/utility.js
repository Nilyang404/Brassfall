// Warcries, marks, curses and movement: skills that change the fight rather than deal the damage.
//   buff   { buff: mods, duration, onKill?: { extend, fury, furyEvery } }   (warcries)
//   curse  { debuff: { moreTaken, slow, res: { fire, cold, lightning, styx }, chill }, radius, range }
//   mark   { debuff, range, pick, onDeath: { reset, heal } }  — one enemy at a time
//   shadowStep { range, unseen }  — blink, then enemies lose track of you for `unseen` seconds
export const UTILITY = {
  warPaean: {
    name: 'War Paean', kind: 'warcry', type: 'warcry', tags: ['warcry', 'area', 'duration'], reqLevel: 10, weapon: null, family: 'warcry', cry: 'paean',
    cost: 14, castTime: 0.3, cd: 8, duration: 6, base: {}, eff: 0, radius: 350, taunt: 3, perEnemy: 0.3, perMax: 4,
    buff: { incAttackSpeed: 20, lifeOnHit: 3 }, // executor: game/skills/executors/meleeCry.js
    desc: 'Roar the victory hymn: nearby enemies turn on you, and for 6 seconds you attack faster and heal on every hit.',
  },
  frenzySong: {
    name: 'Dithyramb', kind: 'warcry', type: 'buff', tags: ['warcry', 'buff', 'duration', 'song'], reqLevel: 20,
    cost: 16, castTime: 0.3, cd: 12, duration: 8, base: {}, eff: 0,
    buff: { incSpeed: 25, moveSpeed: 15 }, onKill: { extend: 0.5, fury: 1, furyEvery: 1 },
    desc: 'A hymn to the mad god: for 8 seconds you act faster and move quicker, and kills stretch the frenzy and grant Fury.',
  },
  stygianVow: {
    name: 'Stygian Vow', kind: 'curse', type: 'mark', tags: ['curse', 'spell', 'duration', 'styx'], reqLevel: 16,
    cost: 20, castTime: 0.4, cd: 6, duration: 10, base: {}, eff: 0, range: 620, pick: 140,
    debuff: { moreTaken: 25 }, onDeath: { reset: true, heal: 10 },
    desc: 'Swear by the river against one enemy: it takes more damage and cannot heal. If it dies before the oath runs out, swear again.',
  },
  // A curse lays a debuff bundle on every enemy in an area (see game/skills/executors/buffs.js).
  evilEye: {
    name: 'Evil Eye', kind: 'curse', type: 'curse', tags: ['curse', 'spell', 'area', 'duration'], reqLevel: 6,
    cost: 16, castTime: 0.5, duration: 8, base: {}, eff: 0, radius: 170, range: 560,
    debuff: { moreTaken: 14, slow: 15 },
    desc: 'Fix the baleful gaze on a patch of ground: enemies there take more damage and move slower.',
  },
  niobeCurse: {
    name: 'Curse of Niobe', kind: 'curse', type: 'curse', tags: ['curse', 'spell', 'area', 'duration'], reqLevel: 13,
    cost: 16, castTime: 0.5, duration: 8, base: {}, eff: 0, radius: 170, range: 560,
    debuff: { res: { fire: -25, cold: -25, lightning: -25 } },
    desc: 'The mother who boasted to the gods was turned to weeping stone. Those you curse lose their pride before every element.',
  },
  persephoneWinter: {
    name: "Persephone's Winter", kind: 'curse', type: 'curse', tags: ['curse', 'spell', 'area', 'duration', 'cold'], reqLevel: 17,
    cost: 16, castTime: 0.5, duration: 8, base: {}, eff: 0, radius: 170, range: 560,
    debuff: { res: { cold: -25 }, chill: 15 },
    desc: 'While she is below, nothing grows. Those you curse feel the winter in their bones.',
  },
  helmOfHades: {
    name: 'Cap of Darkness', kind: 'movement', type: 'shadowStep', tags: ['spell', 'movement', 'duration'], reqLevel: 9,
    cost: 10, castTime: 0.2, cd: 3, base: {}, eff: 0, range: 320, unseen: 1.5,
    desc: 'Don the helm of the unseen king. You step through the dark and are gone before they look.',
  },
};
