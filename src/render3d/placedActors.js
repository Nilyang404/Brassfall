// The player's side's casters on the map: totems, mines and traps (g.mines), minions
// (g.sentries), reserved auras and curse zones (g.curseZones), drawn with CASTER_MODELS
// (render3d/models/casters; ids chosen in casterIds.js; contract in tools/MODELLING.md).
// Each model is built once per entity (pooled per id), fed { state, t, aim, ang, shot, armT,
// life, maxLife } every frame, and kept for DIE_TIME in state 'die' after its entity is gone.
// Mines, traps and markers share materials: never flash them (no setEnemyState).
import * as THREE from 'three';
import * as MODELS from './models/index.js';
import { clamp } from '../core/util.js';
import { AURAS } from '../data/skills/index.js';
import { auraModelId, curseModelId, elementOf, minionModelId, placedModelId } from './casterIds.js';
import { col, toon } from './gfx.js';
import { SKILLS } from '../data/skills/index.js';

const DIE_TIME = 0.9, TRIGGER_TIME = 0.3, MARK_R = 20, CAST_HOLD = 0.25;
const CURSE_STAR = '#b07cff';

/** A plain shape for a model id that does not build (never expected; a broken model must not stop the frame). */
function placeholder(color) {
  const root = new THREE.Group();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(7, 9, 30, 6).translate(0, 15, 0), toon(color));
  root.add(m);
  return { root, anim: null };
}

function build(id, opts) {
  const make = MODELS.CASTER_MODELS && MODELS.CASTER_MODELS[id];
  if (typeof make !== 'function') return placeholder(opts.color);
  try {
    const m = make(opts);
    if (m.aura) m.aura.visible = false;
    return m;
  } catch (err) {
    return placeholder(opts.color);
  }
}

const backArc = k => Math.sin(k * Math.PI) * 60;

export function createPlacedActors(scene, vfx) {
  const recs = new Map(), pool = new Map(), ghosts = [], auraEnts = new Map();
  let stamp = 0, lastLevel = null;

  function take(key, id, opts) {
    const list = pool.get(key);
    const m = list && list.length ? list.pop() : build(id, opts);
    m.root.visible = true;
    scene.add(m.root);
    return m;
  }

  function release(rec) {
    scene.remove(rec.m.root);
    const list = pool.get(rec.key) || [];
    list.push(rec.m);
    pool.set(rec.key, list);
  }

  /** The record of a live entity, created on first sight. */
  function recOf(ent, id, opts) {
    let rec = recs.get(ent);
    if (!rec) {
      const key = `${id}|${opts.element || ''}`;
      rec = { key, m: take(key, id, opts), view: { state: 'idle', t: 0, aim: 0, ang: 0, shot: 0, armT: 0.5, life: 1, maxLife: 1 }, rig: { move: 0 }, fired: false, scale: 1 };
      recs.set(ent, rec);
    }
    rec.stamp = stamp;
    return rec;
  }

  function pose(rec, x, h, y, ang) {
    const root = rec.m.root;
    root.position.set(x, h, y);
    root.rotation.y = -ang;
    root.scale.setScalar(rec.scale);
    if (rec.m.anim) rec.m.anim(rec.view, rec.rig);
  }

  function syncPlaced(g, skin) {
    for (const s of g.mines || []) {
      const opts = s.kind === 'mine' ? { element: elementOf(SKILLS[s.skill]), color: skin.primary } : { color: skin.primary };
      const rec = recOf(s, placedModelId(s), opts), v = rec.view;
      v.t = Math.max(0, g.time - s.born); v.ang = s.ang; v.aim = s.ang; v.shot = s.shot || 0;
      v.armT = s.armT || 0.5; v.life = s.life; v.maxLife = s.maxLife;
      if (s.kind === 'totem') v.state = s.biteT > -CAST_HOLD ? 'cast' : 'idle';
      else v.state = s.arm > 0 ? 'arming' : s.detonating ? 'trigger' : 'armed';
      rec.fired = !!s.fired;
      const k = s.flightMax > 0 ? 1 - clamp(s.flight / s.flightMax, 0, 1) : 1;
      pose(rec, s.x0 + (s.x - s.x0) * k, backArc(k), s.y0 + (s.y - s.y0) * k, s.ang);
      if (s.kind !== 'totem' && s.arm <= 0) vfx.disc(s.x, s.y, s.kind === 'trap' ? 75 : 34, skin.primary, 0, s.detonating ? 0.8 : 0.3);
      if (s.kind === 'totem') vfx.disc(s.x, s.y, 22, skin.accent, 0, 0.55);
    }
  }

  function syncMinions(g, skin, dt) {
    for (const s of g.sentries || []) {
      const rec = recOf(s, minionModelId(s), { color: skin.primary }), v = rec.view;
      v.t = Math.max(0, g.time - (s.born ?? g.time)); v.ang = s.ang; v.aim = s.ang; v.shot = s.shot || 0;
      v.life = s.life; v.maxLife = s.maxLife;
      v.state = s.biteT > 0 ? 'attack' : 'idle';
      rec.rig.move += ((s.moving ? 1 : 0) - rec.rig.move) * Math.min(1, dt * 10);
      pose(rec, s.x, 0, s.y, s.ang);
      vfx.disc(s.x, s.y, 20, skin.accent, 0, 0.55);
    }
  }

  /** Reserved auras follow the player; curse zones lie where they were laid. */
  function syncMarks(g, skin) {
    const p = g.player;
    if (!p.dead) {
      (p.reserved || []).forEach((id, i) => {
        const a = AURAS[id];
        if (!a) return;
        if (!auraEnts.has(id)) auraEnts.set(id, { aura: id, born: g.time });
        const key = auraEnts.get(id);
        const rec = recOf(key, auraModelId(id, i), { color: a.color || skin.accent });
        rec.view.t = g.time - key.born; rec.view.state = 'idle';
        rec.scale = (a.radius || 300) / MARK_R;
        pose(rec, p.x, 0.5, p.y, 0);
      });
    }
    for (const z of g.curseZones || []) {
      if (z.level !== g.level || z.until <= g.time) continue;
      const rec = recOf(z, curseModelId(z.skill), { color: CURSE_STAR });
      rec.view.t = g.time - z.born; rec.view.state = 'idle';
      rec.scale = z.r / MARK_R;
      pose(rec, z.x, 0.6, z.y, 0);
    }
    for (const e of g.enemies) {
      if (!e.dead && e.debuffs && e.debuffs.some(d => d.curse)) vfx.star(e.x, e.r * 2.6 + 44, e.y, 8, CURSE_STAR, 0.85, g.time * 2);
    }
  }

  /** Entities gone this frame become ghosts that play 'trigger' / 'die' and then return to the pool. */
  function retire(dt) {
    for (const [ent, rec] of recs) {
      if (rec.stamp === stamp) continue;
      recs.delete(ent);
      if (ent.aura) auraEnts.delete(ent.aura);
      rec.ghostT = 0;
      ghosts.push(rec);
    }
    for (let i = ghosts.length - 1; i >= 0; i--) {
      const rec = ghosts[i];
      rec.ghostT += dt;
      if (rec.ghostT >= DIE_TIME) { release(rec); ghosts.splice(i, 1); continue; }
      rec.view.t += dt;
      rec.view.state = rec.fired && rec.ghostT < TRIGGER_TIME ? 'trigger' : 'die';
      rec.rig.move = 0;
      if (rec.m.anim) rec.m.anim(rec.view, rec.rig);
    }
  }

  function clearAll() {
    for (const rec of recs.values()) release(rec);
    for (const rec of ghosts) release(rec);
    recs.clear();
    auraEnts.clear();
    ghosts.length = 0;
  }

  function sync(g, skin, dt) {
    if (g.level !== lastLevel) { clearAll(); lastLevel = g.level; }
    stamp++;
    syncPlaced(g, skin);
    syncMinions(g, skin, dt);
    syncMarks(g, skin);
    retire(dt);
  }

  return { sync, colorOf: hex => col(hex) };
}
