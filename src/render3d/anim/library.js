// Every hero clip by name, plus mirrored (other-hand) variants built on demand.
import { mirrorClip } from './clip.js';
import { BODY_CLIPS } from './clips/body.js';
import { MAGIC_CLIPS } from './clips/magic.js';
import { MELEE_CLIPS } from './clips/melee.js';
import { RANGED_CLIPS } from './clips/ranged.js';

export const CLIPS = Object.freeze({ ...BODY_CLIPS, ...MELEE_CLIPS, ...RANGED_CLIPS, ...MAGIC_CLIPS });
/** Clips a skill can play (everything except locomotion and reactions). */
export const ACTION_CLIPS = Object.keys(CLIPS).filter(n => !BODY_CLIPS[n]);

const mirrored = new Map();
/** A clip by name (mirrored for the left hand when asked); null if unknown. */
export function getClip(name, mirror = false) {
  const clip = CLIPS[name];
  if (!clip) return null;
  if (!mirror) return clip;
  if (!mirrored.has(name)) mirrored.set(name, mirrorClip(clip));
  return mirrored.get(name);
}
