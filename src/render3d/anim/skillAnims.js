// Which clip a hero plays for a skill. Content never writes animation code: add the skill id to
// BY_ID (an action name below) or leave it to the defaults (form → id → family → kind).
// Actions are weapon-aware: `strike` thrusts with a spear / dagger, chops with a staff, slashes
// (alternating fore- / backhand) with blades and maces and jabs (alternating fists) unarmed; bow
// actions fall back to a throw without a bow; a spell bolt levels a staff / wand / sceptre.
// Playback speed: the clip spans the skill's use time, so its rate is clip.len / useTime
// (playbackRate); uses faster than MIN_ANIM_TIME (game/skills/pose.js) hold a looping rapid pose.

/** Per-skill actions (roster ids). `null` plays no hero action (auras, heralds). */
export const BY_ID = Object.freeze({
  // melee
  spearThrust: 'thrust', shieldBash: 'bash', earthshaker: 'slam', tremor: 'slam', pankration: 'combo',
  sacrificialBlade: 'slash', harpeCut: 'reap', boltStrike: 'strike', feint: 'strike', kouretes: 'spin',
  censer: 'spin', leap: 'leap', marathonCharge: 'charge', lionSkin: 'guard', warPaean: 'warcry',
  stentorCry: 'warcry', discus: 'discus',
  // ranged
  splitShot: 'bowQuick', piercingArrow: 'heavyShot', arrowRain: 'volley', plagueArrows: 'bowArc',
  thunderArrow: 'bowQuick', fuseArrow: 'bowQuick', oxybeles: 'place', snare: 'throw', kerykeionBolt: 'castBolt',
  stymphalianFeathers: 'nova', hydraVenom: 'lob',
  // spells
  prometheanFire: 'castBolt', khioneNeedle: 'castBolt', thanatosKiss: 'castBolt', stolenSpark: 'castBolt',
  moonBlade: 'throw', thunderOmen: 'castArea', crossroads: 'castArea', burntOffering: 'castArea',
  miasma: 'castArea', funeralPyre: 'castArea', phlegethonWall: 'sweep', prophecy: 'skyCall',
  demeterGrief: 'nova', dirge: 'nova', hyperboreanMist: 'push', dissonance: 'channel',
  // allies, curses, commands
  spartoi: 'summon', gegenes: 'summon', phalanx: 'summon', houndCall: 'summon', shadeChorus: 'summon',
  hearthHerm: 'place', erisApple: 'throw', niobeCurse: 'curse', persephoneWinter: 'curse', evilEye: 'curse',
  stygianVow: 'point', helmOfHades: 'blink', frenzySong: 'warcry',
  // reservations: no action
  bronze: null, storm: null, cinder: null, rime: null, ferryman: null, aresBanner: null,
  aegisHymn: null, talaria: null, hestiaHearth: null, kastalia: null, thunderAura: null,
});

/** Actions for a skill `family` (game/skills/pose.js CAST_FAMILIES plus finer names). */
export const BY_FAMILY = Object.freeze({
  bow: 'bowShot', strike: 'strike', thrust: 'thrust', slash: 'slash', cleave: 'cleave', bash: 'bash', slam: 'slam',
  spin: 'spin', channel: 'channel', throw: 'throw', lob: 'lob', warcry: 'warcry', totem: 'place', place: 'place',
  summon: 'summon', curse: 'curse', aura: 'aura', movement: 'blink', leap: 'leap', charge: 'charge', guard: 'guard',
  cast: 'castBolt', area: 'castArea', nova: 'nova', heavy: 'heavyShot', volley: 'volley',
});
/** Actions by skill kind when nothing else matched. */
export const BY_KIND = Object.freeze({
  attack: 'strike', spell: 'castBolt', minion: 'summon', curse: 'curse', warcry: 'warcry', movement: 'blink',
  guard: 'guard', placed: 'place', aura: null, herald: null,
});
/** Support forms: a totem is planted, mines and traps are tossed. */
export const BY_FORM = Object.freeze({ totem: 'place', mine: 'throw', trap: 'throw' });

const THRUSTING = { spear: true, dagger: true };
const CASTING = { staff: true, wand: true, sceptre: true };
const BOW_FALLBACK = { bowShot: 'throw', bowQuick: 'throw', heavyShot: 'throw', volley: 'lob', bowArc: 'lob' };

/** Weapon-aware choice of clip for an action. ctx: { main, bow, alt, count }. */
const ADAPT = {
  strike: c => (!c.main || c.main === 'bow' ? 'jab' : THRUSTING[c.main] ? 'thrust' : c.main === 'staff' ? 'cleave' : c.alt > 0 ? 'slashA' : 'slashB'),
  slash: c => (THRUSTING[c.main] || !c.main || c.main === 'bow' ? ADAPT.strike(c) : c.main === 'staff' ? 'cleave' : c.alt > 0 ? 'slashA' : 'slashB'),
  thrust: c => (!c.main || c.main === 'bow' ? 'jab' : 'thrust'),
  combo: c => ((c.count || 0) % 5 === 4 ? 'uppercut' : 'jab'),
  castBolt: c => (CASTING[c.main] ? 'castStaff' : 'castBolt'),
};

/** The action for a cast: form, then skill id, then family, then kind. Returns null for none. */
export function actionOf({ skillId, family, kind, form }) {
  if (form && BY_FORM[form]) return BY_FORM[form];
  if (skillId && Object.hasOwn(BY_ID, skillId)) return BY_ID[skillId];
  if (family && BY_FAMILY[family]) return BY_FAMILY[family];
  if (kind && Object.hasOwn(BY_KIND, kind)) return BY_KIND[kind];
  return family || kind ? 'castBolt' : null;
}

/**
 * Resolve a cast to { name, mirror } (or null). ctx: { main (weapon class or null), bow (a bow is
 * held), right (the right hand holds a weapon), alt (±1, alternates strikes), count (strikes so far) }.
 * `mirror` asks for the left-handed variant of a gesture clip when the right hand is busy.
 */
export function resolveClip(cast, ctx, clips) {
  const action = actionOf(cast);
  if (!action) return null;
  let name = ADAPT[action] ? ADAPT[action](ctx) : action;
  if (BOW_FALLBACK[name] && !ctx.bow) name = BOW_FALLBACK[name];
  const clip = clips[name];
  if (!clip) return null;
  const unarmedJab = name === 'jab' && ctx.alt < 0;
  const mirror = unarmedJab || (!!clip.gesture && !!ctx.right && !CASTING[ctx.main]);
  return { name, mirror };
}

/** How fast a clip plays when it must fit the skill's use time (1 = its authored speed). */
export function playbackRate(clip, useTime) {
  if (!(useTime > 0) || !clip) return 1;
  return clip.len / useTime;
}
