// The hero animator: locomotion (idle / run / dash) on the whole body, the hero's own stance, a
// skill clip on top (upper body only while moving, unless the clip is `full`), an additive hurt
// flinch and the death clip. Driven entirely by the player record:
//   moving, walk (gait phase), dash, castSkill, castFamily, castKind, castForm, castAnim (0..1),
//   castRapid (> 0 → looping rapid pose), channel, spin, hurtAnim, dead (or dieAnim 0..1)
// Viewer / tests may force a clip with p.animClip (+ p.animMirror), sampled at castAnim.
import { REST_PITCH } from '../models/heroes/weapons.js';
import { addInto, loadPose, mixInto, newPose, sample, zeroPose } from './clip.js';
import { aimRight, holdBow, kneel, plantHeight, writeBones } from './body.js';
import { CLIPS, getClip } from './library.js';
import { resolveClip } from './skillAnims.js';

const TAU = Math.PI * 2;
export const BLEND_RATE = 14;   // locomotion cross-fade speed (1/s)
export const RAPID_HZ = 5;      // rapid-use loop cycles per second
export const HOLD_HZ = 0.9;     // channel hold loops per second
export const DIE_TIME = 0.9;    // seconds the death clip takes
const { idle: IDLE, run: RUN, dash: DASH, hurt: HURT, die: DIE } = CLIPS;
const sm = v => (v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v));
const frac = v => v - Math.floor(v);
const envelope = t => sm(t / 0.06) * sm((1 - t) / 0.15);

/**
 * f: a figure with `bones` and `scale`; kit: armory ({ equip(p) → state }).
 * opts.stance: { hold: pose (absolute, idle + run·run), run: 0..1, idle: pose (additive, idle only),
 * bowTilt }; opts.flutter: cloth pivots that flutter while channelling.
 */
export function createAnimator(f, kit, opts = {}) {
  const { bones } = f, stance = opts.stance || {}, flutter = opts.flutter || [];
  const pose = newPose(), tmp = newPose(), hold = newPose(), offs = newPose();
  const holdCh = stance.hold ? loadPose(hold, stance.hold) : [];
  const offCh = stance.idle ? loadPose(offs, stance.idle) : [];
  const mem = { last: null, wI: 1, wR: 0, wD: 0, alt: -1, count: 0, was: false, prevT: 0, deadAt: null, hw: 0 };
  const K = { walk: 0, dash: 0, idle: 1, sw: 0, cw: 1, cast: 0, ease: 0, clip: null, t: 0, held: false };

  function locomotion(p, time, k) {
    const dash = p.dash ? 1 : 0, run = p.moving && !dash ? 1 : 0;
    mem.wI += (1 - Math.max(dash, run) - mem.wI) * k; mem.wR += (run - mem.wR) * k; mem.wD += (dash - mem.wD) * k;
    const sum = mem.wI + mem.wR + mem.wD || 1;
    zeroPose(pose);
    mixInto(pose, sample(IDLE, time / IDLE.len, tmp), IDLE.channels, 1);
    if (mem.wR > 1e-3) mixInto(pose, sample(RUN, (p.walk || 0) / TAU, tmp), RUN.channels, mem.wR / (mem.wI + mem.wR));
    if (mem.wD > 1e-3) mixInto(pose, sample(DASH, time / DASH.len, tmp), DASH.channels, mem.wD / sum);
    K.idle = mem.wI / sum; K.walk = mem.wR / sum; K.dash = mem.wD / sum;
    mixInto(pose, hold, holdCh, K.idle + K.walk * (stance.run ?? 0.5));
    addInto(pose, offs, offCh, K.idle);
  }

  /** Which clip, where in it and how strongly; null when not casting. */
  function castState(p, time, st, k) {
    const live = p.castAnim > 0 && p.castAnim < 1;
    const t0 = live ? p.castAnim : 0;
    if (live && (!mem.was || t0 < mem.prevT - 0.2)) { mem.alt = -mem.alt; mem.count++; }
    mem.was = live; mem.prevT = t0;
    if (p.dead) return null;
    const pick = p.animClip ? { name: p.animClip, mirror: !!p.animMirror }
      : resolveClip({ skillId: p.castSkill, family: p.castFamily, kind: p.castKind, form: p.castForm },
        { main: st.main || null, bow: !!st.bow, right: !!st.right, alt: mem.alt, count: mem.count }, CLIPS);
    const clip = pick && getClip(pick.name, pick.mirror);
    if (!clip) { mem.hw = 0; return null; }
    const held = !!(p.channel && clip.hold), rapid = !held && p.castRapid > 0;
    if (held || rapid) {
      mem.hw += (1 - mem.hw) * k;
      if (held) return { clip, held, t: clip.hold[0] + frac(time * HOLD_HZ) * (clip.hold[1] - clip.hold[0]), w: mem.hw };
      const b = clip.impact ?? 0.42, a = Math.max(0, b - 0.14), c = frac(time * RAPID_HZ);
      return { clip, held, rapid, t: a + (b - a) * (c < 0.5 ? c * 2 : 2 - c * 2), w: mem.hw };
    }
    mem.hw = 0;
    return live ? { clip, held, t: t0, w: envelope(t0) } : null;
  }

  function castLayer(p, time, cs) {
    sample(cs.clip, cs.t, tmp);
    mixInto(pose, tmp, cs.clip.channels, cs.w, cs.clip.full ? cs.w : cs.w * K.idle);
    K.cast = cs.w; K.clip = cs.clip.name; K.t = cs.t; K.held = cs.held; K.ease = Math.sin(cs.w * Math.PI / 2);
  }

  function reactions(p, time) {
    if (p.hurtAnim > 0) addInto(pose, sample(HURT, 1 - Math.min(1, p.hurtAnim), tmp), HURT.channels);
    if (p.dead && mem.deadAt === null) mem.deadAt = time;
    if (!p.dead) mem.deadAt = null;
    const d = Number.isFinite(p.dieAnim) ? p.dieAnim : p.dead ? (time - mem.deadAt) / DIE_TIME : null;
    if (d === null) return;
    mixInto(pose, sample(DIE, d, tmp), DIE.channels, 1);
    pose.wpn[0] += pose.root[2]; // the weapon falls with the body instead of staying upright
  }

  function extras(p, time, cs) {
    const root = bones.root;
    root.rotation.y = 0;
    if (!cs) return;
    if (cs.clip.spin) root.rotation.y = p.channel ? -(p.spin || 0) : cs.w > 0.3 ? -TAU * sm((cs.t - 0.1) / 0.8) : 0;
    const sh = cs.clip.shake;
    if (sh && cs.t > sh[0] && cs.t < sh[1]) root.position.z = Math.sin(time * 70) * (sh[2] ?? 0.4) * cs.w;
    if (cs.held && cs.clip.name === 'channel') {
      root.position.y += Math.sin(time * 6) * 0.6 * cs.w;
      for (let i = 0; i < flutter.length; i++) {
        flutter[i].rotation.x += Math.sin(time * 14 + i * 1.7) * 0.12 * cs.w;
        flutter[i].rotation.z += (Math.sin(time * 11 + i) * 0.08 - 0.12) * cs.w;
      }
    }
  }

  /** Pose the hero for this frame; returns the phase record heroes use for cloth and props. */
  function update(p, time) {
    const dt = mem.last === null || time < mem.last ? 1 : Math.min(0.1, time - mem.last);
    mem.last = time;
    const k = Math.min(1, dt * BLEND_RATE), st = kit.equip(p);
    locomotion(p, time, k);
    pose.wpn[0] = (REST_PITCH[st.main] ?? -0.8) + (stance.wpn || 0);
    pose.draw[0] = 0;
    K.cast = 0; K.clip = null; K.t = 0; K.held = false; K.ease = 0;
    const cs = castState(p, time, st, k);
    if (cs) castLayer(p, time, cs);
    reactions(p, time);
    kneel(pose, -Math.min(0, pose.drop[0]), f.scale);
    writeBones(bones, pose);
    bones.root.position.set(pose.fwd[0], plantHeight(pose, f.scale), 0);
    const stretch = 1 + 0.2 * K.dash;
    bones.root.scale.set(f.scale * stretch, f.scale / stretch, f.scale);
    bones.chest.scale.y = 1 + Math.sin(time * 2.2) * 0.016;
    aimRight(bones, pose, 0.15 * (1 - K.cast));
    const aiming = cs && st.bow && /^(bow|heavy|volley)/.test(cs.clip.name) ? cs.w : 0;
    holdBow(bones, pose, st.bow, (stance.bowTilt ?? 0.35) * (1 - aiming) * (1 - K.walk * 0.3));
    extras(p, time, cs);
    K.sw = Math.sin(p.walk || 0); K.cw = Math.cos(p.walk || 0);
    return K;
  }

  return { update, pose };
}
