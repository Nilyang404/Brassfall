// What the hero animations read while the player uses a skill (contract: docs/SKILLS.md → Hero
// animation; the rig is render3d/anim, the per-skill clip map render3d/anim/skillAnims.js):
//   p.castSkill    the skill id (the rig maps ids to clips)
//   p.castForm     'totem' | 'mine' | 'trap' when a support turned the skill into a placed form
//   p.castKind     'attack' | 'spell' | 'minion' | 'warcry' | 'guard' | 'curse' | 'movement' | 'placed'
//   p.castFamily   one of CAST_FAMILIES below (or a finer family a skill names itself)
//   p.castAnim     progress 0..1 over the motion (0 = start, 1 = done); 0 while not casting.
//                  The clip spans the use time, so it plays at clip.len / useTime speed.
//   p.castTime     how long the motion lasts (s) — the engine's per-use time (attack / cast speed)
//   p.castRapid    > 0 while the skill is used faster than MIN_ANIM_TIME per use: the rig holds a
//                  looping rapid pose instead of restarting the clip every use
//   p.weaponClass  the equipped weapon's class family, or null (the class's own kit)
//   p.offhandClass 'shield' | 'quiver' | 'focus', or null
//   p.hurtAnim     1 at the moment of a hit, decaying to 0 over HURT_TIME
// p.castType keeps the executor type. Triggered casts (source 'trigger') never pose.
import { offhandOf, weaponOf } from './casters.js';

export const CAST_FAMILIES = [
  'bow', 'strike', 'slam', 'spin', 'channel', 'throw', 'warcry', 'totem', 'summon', 'curse', 'aura', 'movement', 'guard', 'cast',
];
const HURT_TIME = 0.3;
/** A use shorter than this (s) does not restart the clip: the rig loops a rapid pose instead. */
export const MIN_ANIM_TIME = 0.13;
/** How long (s) the rapid pose lingers after the last rapid use. */
export const RAPID_HOLD = 0.25;
const SPIN_RATE = 24; // radians per second, as cast.js turns a 'spin' channel

/** Attack families by executor type. */
const ATTACK_BY_TYPE = {
  projectile: 'throw', boomerang: 'throw', orb: 'throw', arc: 'throw', lob: 'throw', rain: 'throw', ground: 'slam',
  slam: 'slam', nova: 'slam', strike: 'strike', lunge: 'movement', blink: 'movement', spin: 'spin', jet: 'channel', blast: 'slam',
  thrust: 'strike', bash: 'strike', cut: 'strike', flurry: 'strike', reap: 'strike', thunderStrike: 'strike', feint: 'strike',
  tremor: 'slam', quake: 'slam', charge: 'guard', whirl: 'spin', discus: 'throw',
};
/** Families by skill kind, for everything that is not an attack. */
const BY_KIND = { spell: 'cast', minion: 'summon', warcry: 'warcry', guard: 'guard', curse: 'curse', movement: 'movement', placed: 'throw' };
const BY_FORM = { totem: 'totem', mine: 'throw', trap: 'throw' };
const CHANNEL_TYPES = { spin: 'spin', jet: 'channel', whirl: 'spin' };

/** The animation family of a skill as the player uses it (`skill.family` wins). */
export function familyOf(skill, form) {
  if (form) return BY_FORM[form] || 'throw';
  if (skill.family) return skill.family;
  if (skill.tags.includes('bow')) return 'bow';
  if (CHANNEL_TYPES[skill.type]) return CHANNEL_TYPES[skill.type];
  if (skill.kind === 'attack') return ATTACK_BY_TYPE[skill.type] || 'strike';
  return BY_KIND[skill.kind] || 'cast';
}

/**
 * Start the cast pose. `time` is the engine's use time for this cast (s). opts.source 'trigger'
 * plays nothing. Uses faster than MIN_ANIM_TIME keep the running motion and mark castRapid.
 * Returns 'clip', 'rapid' or null (no pose).
 */
export function startPose(p, skill, form, time, opts = {}) {
  if (opts.source === 'trigger' || !skill) return null;
  p.castSkill = skill.id || null;
  p.castForm = form || null;
  p.castKind = skill.kind;
  p.castFamily = familyOf(skill, form);
  p.castType = skill.type;
  const w = weaponOf(p);
  p.weaponClass = w ? w.class : null;
  p.offhandClass = offhandOf(p);
  if (!(time >= MIN_ANIM_TIME)) {
    p.castRapid = RAPID_HOLD;
    p.castLeft = 0; p.castAnim = 0;
    return 'rapid';
  }
  p.castRapid = 0;
  p.castTime = time;
  p.castLeft = p.castTime;
  p.castAnim = 0.001; // under way: the rig treats exactly 0 as idle
  return 'clip';
}

/** Advance the pose, the rapid hold, the whirl turn and the hurt flinch. */
export function updatePose(p, dt, time) {
  p.hurtAnim = Number.isFinite(p.lastHurt) ? Math.max(0, 1 - (time - p.lastHurt) / HURT_TIME) : 0;
  p.castRapid = Math.max(0, (p.castRapid || 0) - dt);
  if (p.channel && p.castType === 'whirl') p.spin = (p.spin || 0) + dt * SPIN_RATE; // cast.js turns only 'spin'
  if (!(p.castLeft > 0)) { p.castAnim = 0; return; }
  p.castLeft -= dt;
  p.castAnim = p.castLeft > 0 ? Math.min(0.999, 1 - p.castLeft / p.castTime) : 0;
}
