// Spell world: the lingering things spells leave behind and that act every frame — slow spell
// projectiles, ground zones, walls of fire, storm sigils, creeping clouds — plus spell damage
// over time on monsters and the corpses corpse spells feed on.
//
// It is driven by one self-rescheduling game timer (g.timers), so it needs no frame hook outside
// this module. The world is rebuilt when the level changes; if the timers were wiped (respawn,
// a test arena reset) the next spell restarts the ticker and drops whatever had gone stale.
//
//   g.spellWorld = { level, list, corpses, afflicted: Set<monster>, ticker, last }
//   entity = { kind, skill, caster, x, y, t, update(g, ent, dt) → true when finished,
//              onKill?(g, ent, monster), …fields the renderer reads (render3d/vfxSkills/spells.js) }
//   monster.spellDots = { [skillId]: { id, type, dps, t, source, spread?, heal? } }
//
// Entities and dot records are mutated in place: this is a per-frame hot path, like particles.
import { clamp } from '../../../core/util.js';
import { mitigateHit, rollHit } from '../../../systems/damage.js';
import { dotTaken, killEnemy } from '../../combat.js';
import { on } from '../../events.js';
import { solid } from '../../world.js';

export const MAX_ENTITIES = 160;
const MAX_CORPSES = 40;
const CORPSE_LIFE = 10;
const MAX_DT = 0.1;
/** A world whose ticker has been gone this long (respawn, wiped timers) is stale and dropped. */
const STALE_AFTER = 0.5;
/** Spell damage over time scales like the ailment of its type (incDot, moreDot, dot multipliers). */
const DOT_AILMENT = { fire: 'ignite', styx: 'poison', phys: 'bleed' };
const FAMILIES = ['totem', 'mine', 'trap', 'minion'];

function freshWorld(g) {
  return { level: g.level, list: [], corpses: [], afflicted: new Set(), ticker: null, last: g.time };
}

/** This game's spell world, (re)built for the current level, with its ticker running. */
export function spellWorld(g) {
  if (!g || !Array.isArray(g.timers)) throw new Error('spellWorld: a game with timers is required');
  let w = g.spellWorld;
  if (!w || w.level !== g.level) w = g.spellWorld = freshWorld(g);
  listen(g);
  if (!w.inTick && (!w.ticker || !g.timers.includes(w.ticker))) {
    if (g.time - w.last > STALE_AFTER) dropAll(w);
    w.last = g.time;
    w.ticker = { t: 0, fn: () => tick(g, w) };
    g.timers.push(w.ticker);
  }
  return w;
}

function dropAll(w) {
  for (const e of w.afflicted) e.spellDots = null;
  w.afflicted.clear();
  w.list.length = 0;
}

/** Add an entity; past MAX_ENTITIES the oldest goes. Returns the entity. */
export function spawnEntity(g, ent) {
  if (!ent || typeof ent.update !== 'function') throw new Error('spawnEntity: an entity needs an update function');
  const w = spellWorld(g);
  if (w.list.length >= MAX_ENTITIES) w.list.shift();
  ent.t = ent.t || 0;
  w.list.push(ent);
  return ent;
}

/** Live entities of a skill (optionally of one kind). */
export function entitiesOf(g, skillId, kind) {
  const w = g.spellWorld;
  if (!w || w.level !== g.level) return [];
  return w.list.filter(e => e.skill === skillId && (!kind || e.kind === kind) && !e.done);
}

/** Keep at most `max - 1` entities of a skill, so a new one fits; the oldest leave first. */
export function makeRoom(g, skillId, kind, max) {
  const mine = entitiesOf(g, skillId, kind);
  for (let i = 0; i <= mine.length - Math.max(1, max); i++) mine[i].done = true;
}

function tick(g, w) {
  if (g.spellWorld !== w) return;
  const dt = clamp(g.time - w.last, 0, MAX_DT);
  w.last = g.time;
  w.inTick = true;
  try {
    for (let i = w.list.length - 1; i >= 0; i--) {
      const ent = w.list[i];
      if (!ent.done) { ent.t += dt; if (ent.update(g, ent, dt)) ent.done = true; }
    }
    w.list = w.list.filter(ent => !ent.done);
    tickDots(g, w, dt);
  } finally {
    w.inTick = false;
  }
  if (!w.list.length && !w.afflicted.size) { w.ticker = null; return; }
  w.ticker.t = 0;
  if (!g.timers.includes(w.ticker)) g.timers.push(w.ticker);
}

// ── damage ──

/** The steady (average, never critical) hit of a skill from a caster: the base of its DoTs. */
export function steadyHit(caster, skill, share = 1) {
  const fam = FAMILIES.includes(caster.kind) ? caster.sheet[caster.kind] : null;
  const form = fam && Number.isFinite(fam.damage) ? fam.damage : 1;
  let calls = 0;
  const rng = () => (calls++ === 0 ? 0.5 : 0.9999); // mid variance, then "no crit"
  return rollHit(skill.base, skill.eff, caster.sheet, caster.level, rng, (caster.mult ?? 1) * form * share, { kind: 'spell', baseCrit: 0 });
}

/** Damage per second a steady hit deals as damage over time to one monster, after its resistances. */
export function dotRate(hit, e, sheet, type) {
  const a = sheet && sheet.ail && sheet.ail[DOT_AILMENT[type]];
  const mult = a && Number.isFinite(a.mult) ? a.mult : 1;
  return mitigateHit(hit, e, sheet).total * mult;
}

/**
 * Put or refresh a spell's damage over time on a monster. One per skill: the stronger rate
 * wins and the timer refreshes. d = { id, type, dps, dur, source, spread?, heal? }
 */
export function applySpellDot(g, e, d) {
  if (!e || e.dead || e.invuln || !(d.dps > 0) || !(d.dur > 0)) return;
  const w = spellWorld(g), dots = e.spellDots || (e.spellDots = {});
  const cur = dots[d.id];
  if (cur && cur.t > 0) {
    cur.dps = Math.max(cur.dps, d.dps); cur.t = Math.max(cur.t, d.dur);
    cur.spread = d.spread || cur.spread; cur.heal = d.heal || cur.heal; cur.source = d.source;
  } else {
    dots[d.id] = { id: d.id, type: d.type, dps: d.dps, t: d.dur, source: d.source || 'player', spread: d.spread || 0, heal: d.heal || 0 };
  }
  w.afflicted.add(e);
}

function tickDots(g, w, dt) {
  const p = g.player;
  let heal = 0;
  for (const e of w.afflicted) {
    if (e.dead || !e.spellDots || e.invuln) { e.spellDots = null; w.afflicted.delete(e); continue; }
    let dps = 0, last = null;
    for (const id of Object.keys(e.spellDots)) {
      const d = e.spellDots[id];
      if (!(d.t > 0)) { delete e.spellDots[id]; continue; }
      d.t -= dt; dps += d.dps; last = d; heal += d.heal;
    }
    if (!last) { e.spellDots = null; w.afflicted.delete(e); continue; }
    e.life -= dps * dotTaken(e) * dt;
    if (e.life <= 0) { e.lastSource = last.source; e.lastSkill = last.id; killEnemy(g, e); }
  }
  if (heal > 0 && p && !p.dead && p.sheet) p.life = Math.min(p.sheet.maxLife, p.life + p.sheet.maxLife * heal * dt);
}

// ── kills, corpses and spreading ──

function listen(g) {
  if (g.spellEvents) return;
  g.spellEvents = true;
  on(g, 'kill', (gg, ev) => onKill(gg, ev && ev.target));
}

function onKill(g, e) {
  const w = g.spellWorld;
  if (!e || !w || w.level !== g.level) return;
  w.corpses.push({ x: e.x, y: e.y, maxLife: e.maxLife || 0, r: e.r || 14, at: g.time });
  if (w.corpses.length > MAX_CORPSES) w.corpses.shift();
  if (e.spellDots) spreadDots(g, e);
  for (const ent of w.list) if (ent.onKill && !ent.done) ent.onKill(g, ent, e);
}

/** A dot with `spread` jumps, with what is left of every Styx dot, to the monsters nearby. */
function spreadDots(g, e) {
  const dots = Object.values(e.spellDots).filter(d => d.t > 0);
  const R = Math.max(0, ...dots.map(d => d.spread || 0));
  if (!(R > 0)) return;
  const moving = dots.filter(d => d.type === 'styx');
  for (const o of g.enemies) {
    if (o === e || o.dead || Math.hypot(o.x - e.x, o.y - e.y) > R + o.r) continue;
    for (const d of moving) applySpellDot(g, o, { ...d, dur: d.t });
    g.spellWorld.spreads = [...(g.spellWorld.spreads || []).slice(-11), { x0: e.x, y0: e.y, x1: o.x, y1: o.y, at: g.time }];
  }
}

/** Take the corpse nearest a point within R (it is consumed). */
export function takeCorpse(g, x, y, R) {
  const w = g.spellWorld;
  if (!w || w.level !== g.level) return null;
  let best = -1, bd = R * R;
  for (let i = 0; i < w.corpses.length; i++) {
    const c = w.corpses[i];
    if (g.time - c.at > CORPSE_LIFE || solid(g.level, c.x, c.y)) continue;
    const d = (c.x - x) ** 2 + (c.y - y) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return best < 0 ? null : w.corpses.splice(best, 1)[0];
}

// ── geometry ──

/** Distance from a point to the segment a–b. */
export function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
  const k = L2 > 0 ? clamp(((px - ax) * dx + (py - ay) * dy) / L2, 0, 1) : 0;
  return Math.hypot(px - (ax + dx * k), py - (ay + dy * k));
}

/** The first live monster overlapping a circle, skipping those in `skip`. */
export function touching(g, x, y, r, skip) {
  for (const e of g.enemies) {
    if (e.dead || e.invuln || (skip && skip.includes(e))) continue;
    const rr = r + e.r;
    if ((e.x - x) ** 2 + (e.y - y) ** 2 <= rr * rr) return e;
  }
  return null;
}

/** Live monsters within R of a point (centre distance minus their radius). */
export function enemiesNear(g, x, y, R) {
  return g.enemies.filter(e => !e.dead && !e.invuln && Math.hypot(e.x - x, e.y - y) < R + e.r);
}

/** A caster whose hits carry `amount` more added fire (Wall of Phlegethon). */
export function withAddedFire(caster, amount) {
  const sheet = caster.sheet;
  return { ...caster, sheet: { ...sheet, add: { ...sheet.add, fire: (sheet.add.fire || 0) + amount } } };
}
