// Binds a hero figure to the shared animator: weapon / off-hand switching (armory) plus the
// keyframed clip layers (render3d/anim). Heroes call rig.update(p, time) once per frame and use
// the returned phase record ({ walk, dash, idle, sw, cw, cast, ease, clip, t, held }) for cloth.
import { createAnimator } from '../../anim/animator.js';
import { armory } from './armory.js';

/**
 * native: the class's own kit ({ main, grip, mainObj, bow, off, offObj }, see armory.js).
 * opts: { stance, flutter } (see anim/animator.js).
 */
export function heroRig(f, metal, native, opts = {}) {
  const kit = armory(f, metal, native);
  const anim = createAnimator(f, kit, opts);
  return { update: anim.update, kit, bones: f.bones, skeleton: f.skeleton };
}
