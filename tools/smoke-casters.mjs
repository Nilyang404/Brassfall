// Smoke checks for placed casters, minions and markers, and for the hero rigs (skeleton, every clip, family and skill).
// Imported by model-smoke.mjs (sets `casters`, `minions`, `markers`, `cast`).
import * as THREE from 'three';
import { CASTER_MODELS, CASTER_SETS, MINE_ELEMENTS } from '../src/render3d/models/index.js';
import { CAST_FAMILIES } from '../src/game/skills/pose.js';
import { CLIPS } from '../src/render3d/anim/library.js';
import { BY_ID } from '../src/render3d/anim/skillAnims.js';
import { BONE_NAMES } from '../src/render3d/anim/skeleton.js';
import { OFFHAND_CLASSES, WEAPON_CLASSES } from '../src/render3d/models/heroes/weapons.js';

const STATES = ['idle', 'cast', 'attack', 'windup', 'arming', 'armed', 'trigger', 'die'];
const BUDGET = { totems: 140, mines: 40, traps: 40, minions: 200, markers: 40 };
const STEADY = { idle: 1, cast: 1, attack: 1, windup: 1, arming: 1, armed: 1 };
const KINDS = ['attack', 'spell', 'minion', 'aura', 'curse', 'warcry', 'movement', 'guard', 'placed'];

const setOf = id => Object.keys(CASTER_SETS).find(k => CASTER_SETS[k].includes(id));
const meshes = root => { let n = 0; root.traverse(o => { if (o.isMesh) n++; }); return n; };

/** Play a spawn, then each state for 1.6 s; returns the lowest point seen in steady states. */
function run(m, finite, fail, label) {
  let low = Infinity;
  for (const state of STATES) {
    for (let t = 0; t < 3.2; t += 0.07) {
      const st = t < 1 ? 'idle' : state;
      m.anim({ state: st, t, dur: 8, armT: 0.5, life: 1, maxLife: 1, ang: 0.3, aim: 1.2, shot: Math.floor(t / 0.9) }, { move: t > 2 ? 1 : 0 });
      if (!finite(m.root)) { fail(label, `NaN transform in state ${state} at t=${t.toFixed(2)}`); return low; }
      if (t > 0.7 && STEADY[st]) {
        m.aura.visible = false;
        low = Math.min(low, new THREE.Box3().setFromObject(m.root).min.y);
      }
    }
  }
  return low;
}

export function smokeCaster(id, { finite, fail, out }) {
  const set = setOf(id), variants = set === 'mines' ? MINE_ELEMENTS : [undefined];
  for (const element of variants) {
    const label = element ? `${id}:${element}` : id;
    const m = CASTER_MODELS[id]({ element });
    if (!m.root || typeof m.anim !== 'function' || !m.aura) { fail(label, 'must be built with finish(root, mats, anim)'); continue; }
    const low = run(m, finite, fail, label);
    m.anim({ state: 'idle', t: 5, life: 1, maxLife: 1 }, { move: 0 });
    m.aura.visible = false;
    const box = new THREE.Box3().setFromObject(m.root), n = meshes(m.root);
    const foot = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2;
    out(`${label.padEnd(22)} height=${box.max.y.toFixed(0).padStart(4)} footprint=${foot.toFixed(0).padStart(4)} meshes=${n}`);
    if (low < -3.5) fail(label, `sinks below the ground (min y ${low.toFixed(1)})`);
    if (n > BUDGET[set]) fail(label, `${n} meshes is over the ${set} budget of ${BUDGET[set]}`);
  }
}

/** Every hero: skeleton bound, every clip (both hands) and every family / skill / weapon, no NaNs. */
export function smokeHeroCasts(id, make, { finite, fail }) {
  const m = make();
  const bones = m.rig && m.rig.bones;
  if (!bones) { fail(id, 'hero must return its rig (heroRig) with bones'); return; }
  const missing = BONE_NAMES.filter(n => !bones[n] || !bones[n].isBone);
  if (missing.length) { fail(id, `unbound bones: ${missing.join(' ')}`); return; }
  const base = { classId: id, moving: false, walk: 3, dash: null, channel: false, spin: 0 };
  const check = (p, t, what) => { m.anim({ ...base, ...p }, t); if (!finite(m.root)) { fail(id, `NaN with ${what}`); return false; } return true; };
  for (const name of Object.keys(CLIPS)) for (const animMirror of [false, true]) for (const t of [0.05, 0.3, 0.45, 0.6, 0.95]) {
    if (!check({ animClip: name, animMirror, castAnim: t, moving: t > 0.5 }, t * 3, `clip ${name}@${t}`)) return;
  }
  const weapons = [undefined, ...WEAPON_CLASSES], offs = [undefined, ...OFFHAND_CLASSES];
  for (const weaponClass of weapons) for (const castFamily of CAST_FAMILIES) for (const t of [0.05, 0.45, 0.95]) {
    if (!check({ weaponClass, castFamily, castAnim: t, moving: t > 0.5 }, t * 3, `${weaponClass}/${castFamily}@${t}`)) return;
  }
  for (const castSkill of Object.keys(BY_ID)) for (const weaponClass of [undefined, 'bow', 'staff']) {
    if (!check({ castSkill, weaponClass, castAnim: 0.44 }, 1.3, `skill ${castSkill}/${weaponClass}`)) return;
    if (!check({ castSkill, weaponClass, castRapid: 0.2, moving: true }, 1.4, `rapid ${castSkill}`)) return;
  }
  for (const offhandClass of offs) for (const castKind of KINDS) {
    if (!check({ offhandClass, castKind, castAnim: 0.4, hurtAnim: 0.7 }, 1, `${offhandClass}/${castKind}`)) return;
    if (!check({ castFamily: 'spin', channel: true, spin: 2.1, offhandClass }, 1.1, 'spin channel')) return;
    if (!check({ castFamily: 'channel', channel: true, hurtAnim: 1 }, 1.2, 'channel')) return;
  }
  for (const dieAnim of [0, 0.3, 0.7, 1]) if (!check({ dead: true, dieAnim }, 2, `die@${dieAnim}`)) return;
  m.anim({ ...base, castAnim: 0 }, 2);
  m.anim({ ...base, castAnim: 0 }, 3);
  const box = new THREE.Box3().setFromObject(m.root);
  if (box.min.y < -3) fail(id, `hero sinks below the ground after casts (min y ${box.min.y.toFixed(1)})`);
}
