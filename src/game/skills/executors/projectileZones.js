// Lingering things the Ranged skills leave behind, updated with the projectiles:
//   stake     Apollo's Pestilence: strikes and slows everything within `r` every `every` seconds
//   fuse      Philoctetes' Brand: burning shafts stuck in an enemy (or the ground) that all go off
//             `delay` seconds after the last one was added
//   feathers  Stymphalian Feathers: bronze feathers circling their caster, striking what they pass
//   pool      Hydra's Venom: a venom pool that strikes (and so poisons) whatever stands in it
// The list lives on g.rangedZones and is dropped whenever the level changes (a new zone).
// Every zone carries the caster snapshot that made it, so totems and triggers work unchanged.
import { TAU } from '../../../core/util.js';
import { sfx } from '../../../core/audio.js';
import { radiusOf } from '../../../systems/stats.js';
import { addFx, shake } from '../../../fx/effects.js';
import { burst } from '../../../fx/particles.js';
import { applyDebuff } from '../../combat.js';
import { strike } from '../hits.js';

const MAX_ZONES = 120;
const FEATHER_SPIN = 3.4;   // radians per second
const FEATHER_REACH = 18;   // a feather's own half-length
const FUSE_SPARK = 0.12;    // seconds between ember sparks on a burning fuse

/** The live zone list for this level (a new level starts empty). */
export function zonesOf(g) {
  if (!g.rangedZones || g.rangedZones.level !== g.level) g.rangedZones = { level: g.level, list: [] };
  return g.rangedZones.list;
}

function push(g, z) {
  const list = zonesOf(g);
  if (list.length >= MAX_ZONES) list.shift();
  list.push(z);
  return z;
}

/** Strike every live enemy within R of a point (optionally one excluded) for `extra` of a hit. */
export function strikeAround(g, caster, skill, x, y, R, { extra = 1, force = 0, skip = null, onHit = null } = {}) {
  let n = 0;
  for (const e of g.enemies) {
    if (e.dead || e === skip) continue;
    const dx = e.x - x, dy = e.y - y;
    if (dx * dx + dy * dy > (R + e.r) ** 2) continue;
    strike(g, caster, skill, e, dx, dy, force, true, extra);
    if (onHit && !e.dead) onHit(e);
    n++;
  }
  return n;
}

// ── stakes ──

export function addStake(g, caster, skill, x, y) {
  const sheet = caster.sheet, list = zonesOf(g);
  const mine = list.filter(z => z.kind === 'stake' && z.skill === skill.id);
  if (mine.length >= (skill.maxStakes || 16)) list.splice(list.indexOf(mine[0]), 1);
  const life = (skill.duration || 4) * sheet.duration;
  return push(g, { kind: 'stake', skill: skill.id, caster, x, y, r: (skill.radius || 70) * radiusOf(sheet.area), t: life, tMax: life, tick: 0.15, seed: Math.random() * 1000 });
}

function updateStake(g, z, skill, dt) {
  z.tick -= dt;
  if (z.tick > 0) return;
  z.tick = skill.every || 0.5;
  const slow = (skill.slow || 0) / 100;
  strikeAround(g, z.caster, skill, z.x, z.y, z.r, {
    extra: z.tick,
    onHit: slow > 0 ? e => applyDebuff(e, { id: `slow:${skill.id}`, dur: z.tick + 0.2, slow }) : null,
  });
}

// ── fuses ──

/** Stick one more fuse in an enemy (or the ground near x, y) and restart its countdown (not at the cap). */
export function addFuse(g, caster, skill, target, x, y) {
  const spec = skill.fuse || {}, list = zonesOf(g);
  const near = list.find(z => z.kind === 'fuse' && z.skill === skill.id && !z.gone &&
    (target ? z.target === target : !z.target && Math.hypot(z.x - x, z.y - y) < 40));
  if (near) {
    // Below the cap each new shaft adds to the pile and restarts the countdown; a full pile keeps
    // counting down, so holding fire on a capped target still sets it off.
    if (near.n < (spec.max || 20)) { near.n += 1; near.t = spec.delay || 1.5; }
    near.caster = caster;
    return near;
  }
  return push(g, { kind: 'fuse', skill: skill.id, caster, target, x, y, n: 1, t: spec.delay || 1.5, tMax: spec.delay || 1.5, spark: 0, seed: Math.random() * 1000 });
}

/** Radius a pile of `n` fuses bursts in: area grows up to `areaMax` fuses, damage keeps growing. */
export function fuseRadius(skill, sheet, n) {
  const spec = skill.fuse || {};
  return ((spec.radius || 70) + (spec.per || 8) * Math.min(n, spec.areaMax || 5)) * radiusOf(sheet.area);
}

function updateFuse(g, z, skill, dt) {
  if (z.target && !z.target.dead) { z.x = z.target.x; z.y = z.target.y; }
  z.spark -= dt;
  if (z.spark <= 0) {
    z.spark = FUSE_SPARK;
    burst(g.ps, z.x, z.y, { n: 1, kind: 'spark', color: '#ff9a3c', speed: [40, 120], life: [0.15, 0.3], size: [2, 3], z: 40 });
  }
  z.R = fuseRadius(skill, z.caster.sheet, z.n); // the renderer draws the countdown at this size
  if (z.t > 0) return false;
  const R = z.R;
  addFx(g, { kind: 'fuseBurst', dur: 0.5, x: z.x, y: z.y, r: R, n: z.n, seed: z.seed });
  addFx(g, { kind: 'flash', dur: 0.16, x: z.x, y: z.y, r: R * 1.1, color: '#ff8a2a' });
  burst(g.ps, z.x, z.y, { n: Math.min(10, 4 + z.n), kind: 'shard', color: '#3a2a22', speed: [R * 1.5, R * 4], life: [0.5, 0.9], size: [4, 8] });
  burst(g.ps, z.x, z.y, { n: 4, kind: 'smoke', speed: [R * 0.6, R * 1.4], life: [0.5, 0.9], size: [R * 0.25, R * 0.4], drag: 3 });
  strikeAround(g, z.caster, skill, z.x, z.y, R, { extra: z.n, force: 260 });
  shake(g, Math.min(0.35, 0.1 + z.n * 0.03));
  sfx('explode', { vol: Math.min(1, 0.4 + z.n * 0.08) });
  return true;
}

// ── feathers ──

/** One more feather around the caster (up to the limit); every cast refreshes them all. */
export function addFeather(g, caster, skill) {
  const anchor = caster.entity || null, life = (skill.duration || 5) * caster.sheet.duration;
  const ring = zonesOf(g).find(z => z.kind === 'feathers' && z.skill === skill.id && z.anchor === anchor);
  if (ring) {
    ring.n = Math.min(skill.maxFeathers || 10, ring.n + 1);
    ring.t = life; ring.tMax = life; ring.caster = caster;
    return ring;
  }
  return push(g, { kind: 'feathers', skill: skill.id, caster, anchor, n: 1, t: life, tMax: life, rot: 0, x: caster.x, y: caster.y, r: 0, hitT: new Map() });
}

/** Where feather i of a ring is: [x, y]. */
export function featherAt(z, i) {
  const a = z.rot + (i / z.n) * TAU;
  return [z.x + Math.cos(a) * z.r, z.y + Math.sin(a) * z.r];
}

function updateFeathers(g, z, skill, dt) {
  const home = z.anchor && !z.anchor.dead && (z.anchor.t === undefined || z.anchor.t > 0) ? z.anchor : g.player;
  if (z.anchor && home === g.player) return true; // its totem or minion is gone
  z.x = home.x; z.y = home.y; z.rot += FEATHER_SPIN * dt;
  z.r = (skill.radius || 90) * radiusOf(z.caster.sheet.area);
  const rehit = skill.rehit || 0.3;
  for (let i = 0; i < z.n; i++) {
    const [fx, fy] = featherAt(z, i);
    for (const e of g.enemies) {
      if (e.dead) continue;
      const dx = e.x - fx, dy = e.y - fy;
      if (dx * dx + dy * dy > (e.r + FEATHER_REACH) ** 2) continue;
      const times = z.hitT.get(e) || [];
      if (g.time - (times[i] ?? -9) < rehit) continue;
      z.hitT.set(e, Object.assign([...times], { [i]: g.time }));
      strike(g, z.caster, skill, e, dx, dy, 40, true);
      burst(g.ps, fx, fy, { n: 2, kind: 'shard', color: '#c8893e', speed: [120, 260], life: [0.25, 0.45], size: [2, 4] });
    }
  }
  if (z.hitT.size > 64) for (const e of z.hitT.keys()) if (e.dead) z.hitT.delete(e);
  return false;
}

// ── venom pools ──

export function addPool(g, caster, skill, x, y, r) {
  const life = (skill.pool || 3) * caster.sheet.duration;
  return push(g, { kind: 'pool', skill: skill.id, caster, x, y, r, t: life, tMax: life, tick: skill.poolEvery || 0.5, seed: Math.random() * 1000 });
}

function updatePool(g, z, skill, dt) {
  z.tick -= dt;
  if (z.tick > 0) return;
  z.tick = skill.poolEvery || 0.5;
  strikeAround(g, z.caster, skill, z.x, z.y, z.r, { extra: skill.poolMult || 0.3 });
}

const UPDATE = {
  stake: (g, z, s, dt) => { updateStake(g, z, s, dt); return false; },
  fuse: updateFuse,
  feathers: updateFeathers,
  pool: (g, z, s, dt) => { updatePool(g, z, s, dt); return false; },
};

/** Advance every zone; `skillOf(id)` resolves skill definitions (passed in to avoid a cycle). */
export function updateZones(g, dt, skillOf) {
  if (!g.rangedZones) return;
  const list = zonesOf(g);
  for (let i = list.length - 1; i >= 0; i--) {
    const z = list[i], skill = skillOf(z.skill), run = UPDATE[z.kind];
    z.t -= dt;
    const done = !skill || !run || !z.caster || (z.kind !== 'fuse' && z.t <= 0) || run(g, z, skill, dt);
    if (done) { z.gone = true; list.splice(i, 1); }
  }
}
