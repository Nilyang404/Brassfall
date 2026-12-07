// Reservations: toggles that hold back a share of your mana for as long as they are on.
//   herald  reacts to your kills (bronze / storm / cinder in game/combat/kill.js, rime / ferryman in
//           game/skills/heralds.js); its `mods` apply while it is on
//   aura    applies `mods` to you, and to your minions and totems within `radius`
// A content author only writes the bundle: { name, kind, reserve (% of mana), color, desc, mods, radius }.
// `mods` is any modifier source (systems/stats.js), so `per: 'levels'` scales it with your level.
import { table } from './schema.js';

/** Grows by `v` every 5 character levels (the `levels` counter). */
const perLevels = mods => ({ mods, per: 'levels' });

export const RESERVATIONS = table({
  bronze: {
    kind: 'herald', name: 'Herald of Bronze', color: '#c48a4a', reserve: 25, radius: 110,
    desc: 'Enemies you kill burst apart, wounding those beside them with 12% of their life.',
    mods: { incPhys: 10 },
  },
  storm: {
    kind: 'herald', name: 'Herald of the Stolen Bolt', color: '#7fd4ff', reserve: 25,
    desc: 'Kills call down three lightning strikes on nearby enemies.',
    mods: { incLightning: 10 },
  },
  cinder: {
    kind: 'herald', name: 'Herald of the Pyre', color: '#ff7a3a', reserve: 25,
    desc: 'Kills release a wave of fire that Ignites nearby enemies.',
    mods: { igniteChance: 15, incFire: 10 },
  },
  rime: {
    kind: 'herald', name: 'Herald of Boreas', color: '#9fd8ff', reserve: 25, reqLevel: 14, radius: 130,
    desc: 'Enemies that die cold shatter into shards that freeze their neighbours.',
    mods: { incCold: 10 },
  },
  ferryman: {
    kind: 'herald', name: 'Herald of the Ferryman', color: '#3fc9b0', reserve: 25, reqLevel: 18, radius: 220,
    desc: 'Every soul pays the fare. What rotted in the dead is passed to the living.',
    mods: { incStyx: 10, styxDotMulti: 10 },
  },
  aresBanner: {
    kind: 'aura', name: 'Banner of Ares', color: '#d8503c', reserve: 35, reqLevel: 12, radius: 520,
    desc: 'You and your allies nearby deal more damage and act faster.',
    mods: { incDamage: 16, incSpeed: 6 },
  },
  aegisHymn: {
    kind: 'aura', name: 'Hymn of the Aegis', color: '#8fb8e8', reserve: 35, reqLevel: 12, radius: 520,
    desc: 'You and your allies nearby gain Armour and Elemental Resistances.',
    mods: [{ armour: 60, allRes: 12 }, perLevels({ armour: 15 })],
  },
  talaria: {
    kind: 'aura', name: 'Talaria', color: '#e8d27a', reserve: 35, reqLevel: 16, radius: 520,
    desc: "The messenger's winged sandals: you and your allies move and strike faster.",
    mods: { incSpeed: 12, moveSpeed: 12 },
  },
  hestiaHearth: {
    kind: 'aura', name: 'Hearth of Hestia', color: '#e0773a', reserve: 35, reqLevel: 20, radius: 520,
    desc: 'Gather round the first fire: elements bite less, and burns, chills and shocks take hold less often.',
    mods: { allRes: 20, maxAllRes: 2, ailmentAvoid: 30 },
  },
  kastalia: {
    kind: 'aura', name: 'Spring of Kastalia', color: '#9cc8e0', reserve: 15, reqLevel: 4, radius: 520,
    desc: "The poets' spring at Delphi: you and your allies regenerate mana.",
    mods: [{ manaRegen: 2 }, perLevels({ manaRegen: 2 })],
  },
  thunderAura: {
    kind: 'aura', name: 'Wrath of the Thunderer', color: '#b9a4ff', reserve: 50, reqLevel: 22, radius: 520,
    desc: 'The king of the gods lends his anger: you and your allies strike with added lightning.',
    mods: [{ addLightning: 10 }, perLevels({ addLightning: 4 }), { mods: { moreDamage: 15 }, tag: 'lightning' }],
  },
});

const ofKind = kind => Object.fromEntries(Object.entries(RESERVATIONS).filter(([, r]) => r.kind === kind));
export const HERALDS = ofKind('herald');
export const AURAS = ofKind('aura');
export const AURA_IDS = Object.keys(AURAS);
/** Legacy constant: the share of mana one herald reserves. */
export const HERALD_RESERVE = 0.25;
/** Reservations may never take the last of your mana. */
export const MAX_RESERVED = 0.95;
