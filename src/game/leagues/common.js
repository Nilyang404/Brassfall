// Shared helpers for league mechanics: props, monsters, rewards, paths and state changes.
// A mechanic instance `m` is { id, def, hud, x, y, ax, ay, props, mobs, t, deaths, onEnd }.
import { input } from '../../core/input.js';
import { sfx } from '../../core/audio.js';
import { t } from '../../core/i18n.js';
import { TAU, clamp, rand, weighted } from '../../core/util.js';
import { LEAGUE_CAP, REWARD, ROLES } from '../../data/leagues.js';
import { addFx, floatText, shake } from '../../fx/effects.js';
import { rollItem, rollLeagueUnique } from '../../systems/loot.js';
import { dropCurrency, dropItem } from '../drops.js';
import { spawnEnemy } from '../enemies.js';
import { TILE, bfs, openPointNear, solid } from '../world.js';

export const pressedF = () => input.pressed.has('f');
export const playerNear = (g, x, y, r) => !g.player.dead && Math.hypot(g.player.x - x, g.player.y - y) < r;
export const secs = t => `${Math.max(0, Math.ceil(t))}s`;

// ---- props ----------------------------------------------------------------

export function addProp(g, m, prop) {
  g.props.push(prop);
  m.props.push(prop);
  return prop;
}

export function killProp(m, prop) {
  prop.dead = true;
  m.props = m.props.filter(p => p !== prop);
}

export function pruneProps(g) {
  if (g.props.some(p => p.dead)) g.props = g.props.filter(p => !p.dead);
}

// ---- monsters -------------------------------------------------------------

export function leagueAlive(g) {
  let n = 0;
  for (const e of g.enemies) if (e.league && !e.dead) n++;
  return n;
}

/** Roll a monster type from a [type, weight, minDepth?] pool. */
export function rollType(g, pool) {
  const open = pool.filter(t => (t[2] || 1) <= g.depth).map(([type, w]) => ({ type, w }));
  const type = weighted(open).type;
  if (type[0] !== '@') return type;
  const roles = ROLES[(g.zone && g.zone.act) || 1] || ROLES[1];
  return roles[type.slice(1)] || roles.swarm;
}

/** Spawn a league monster owned by `m`. Returns null when capped or no open floor is near. */
export function spawnMob(g, m, type, x, y, rarity = 'normal', o = {}) {
  if (leagueAlive(g) >= LEAGUE_CAP) return null;
  const spot = openPointNear(g.level, x, y, 160);
  if (!spot) return null;
  const e = spawnEnemy(g, type, spot.x, spot.y, rarity);
  e.league = m.id;
  e.tint = o.tint || m.def.tint;
  e.awake = true;
  m.mobs.push(e);
  if (!o.quiet) {
    addFx(g, { kind: 'ring', dur: 0.35, x: e.x, y: e.y, r0: 4, r1: e.r * 2.4, color: e.tint, width: 3, style: 'smooth', rot: 0, spin: 0 });
  }
  return e;
}

/** Drop dead monsters from the mechanic's roster and return how many are still alive. */
export function liveMobs(m) {
  if (m.mobs.some(e => e.dead)) m.mobs = m.mobs.filter(e => !e.dead);
  return m.mobs.length;
}

/** Remove a monster without a kill (no loot, no xp). */
export function banish(g, e) {
  if (e.dead) return;
  e.dead = true;
  addFx(g, { kind: 'flash', dur: 0.25, x: e.x, y: e.y, r: e.r * 2.5, color: e.tint || '#ffffff' });
}

export function banishAll(g, m) {
  for (const e of m.mobs) banish(g, e);
  m.mobs = [];
}

/** An open point on a circle around (x, y); falls back to the centre. */
export function ringSpot(g, x, y, r, a = rand(TAU)) {
  for (let i = 0; i < 9; i++) {
    const px = x + Math.cos(a + i * 0.7) * r, py = y + Math.sin(a + i * 0.7) * r;
    if (!solid(g.level, px, py)) return { x: px, y: py };
  }
  return openPointNear(g.level, x, y) || { x, y };
}

// ---- paths ----------------------------------------------------------------

/**
 * A walkable tile path of roughly `len` steps leading away from (x, y), as world points.
 * `ok(px, py)` can veto end points. Returns at least the origin.
 */
export function tracePath(L, x, y, len, rng, ok = () => true) {
  const sx = Math.floor(x / TILE), sy = Math.floor(y / TILE);
  const d = bfs(L.tiles, L.w, L.h, sx, sy, len + 1);
  const centre = i => ({ x: ((i % L.w) + 0.5) * TILE, y: (Math.floor(i / L.w) + 0.5) * TILE });
  let ends = [];
  for (let want = len; want >= 3 && !ends.length; want--) {
    for (let i = 0; i < d.length; i++) {
      if (d[i] !== want) continue;
      const c = centre(i);
      if (ok(c.x, c.y)) ends.push(i);
    }
  }
  if (!ends.length) return [{ x, y }];
  let i = ends[Math.floor(rng() * ends.length)];
  const path = [centre(i)];
  while (d[i] > 0) {
    const next = [i - 1, i + 1, i - L.w, i + L.w].find(n => n >= 0 && n < d.length && d[n] === d[i] - 1);
    if (next === undefined) break;
    i = next;
    path.push(centre(i));
  }
  path[path.length - 1] = { x, y };
  return path.reverse();
}

/** Position and heading at distance `s` along a polyline of points. */
export function alongPath(path, s) {
  let left = s;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1];
    const seg = Math.hypot(b.x - a.x, b.y - a.y);
    if (left <= seg) {
      const k = seg ? left / seg : 0;
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, ang: Math.atan2(b.y - a.y, b.x - a.x) };
    }
    left -= seg;
  }
  const end = path[path.length - 1];
  return { x: end.x, y: end.y, ang: 0 };
}

export function pathLength(path) {
  let total = 0;
  for (let i = 0; i < path.length - 1; i++) total += Math.hypot(path[i + 1].x - path[i].x, path[i + 1].y - path[i].y);
  return total;
}

// ---- state ----------------------------------------------------------------

export function begin(g, m, msg) {
  m.hud.state = 'active';
  m.hud.progress = 0;
  m.t = 0;
  m.deaths = g.deaths;
  g.toasts.push(msg);
  sfx('league_start');
  addFx(g, { kind: 'ring', dur: 0.7, x: m.x, y: m.y, r0: 20, r1: 300, color: m.def.color, width: 6, style: 'rosette', rot: 0, spin: 1.2 });
  addFx(g, { kind: 'flash', dur: 0.4, x: m.x, y: m.y, r: 220, color: m.def.color });
  shake(g, 0.2);
}

/** Move a mechanic to a terminal state and clean up everything it owns. */
export function finish(g, m, state, msg) {
  if (m.hud.state === 'done' || m.hud.state === 'failed') return;
  if (m.onEnd) m.onEnd(g, m);
  m.hud.state = state;
  m.hud.progress = state === 'done' ? 1 : 0;
  m.hud.hint = '';
  banishAll(g, m);
  for (const p of m.props) p.dead = true;
  m.props = [];
  pruneProps(g);
  if (msg) g.toasts.push(msg);
  sfx(state === 'done' ? 'league_win' : 'league_fail');
}

// ---- rewards --------------------------------------------------------------

/**
 * Burst a reward out at (x, y). `score` (0..1) is performance; `o.mult` scales the whole
 * payout (used for small per-chest prizes). Returns the league currency count dropped.
 */
export function payout(g, m, x, y, score, o = {}) {
  const s = clamp(score, 0, 1), mult = o.mult === undefined ? 1 : o.mult;
  const scale = 1 + (g.depth - 1) * REWARD.depthScale;
  const tithe = Math.max(1, Math.round(m.def.tithe * scale * (0.4 + s) * mult));
  const stacks = Math.min(4, tithe);
  for (let i = 0; i < stacks; i++) {
    dropCurrency(g, x, y, m.id, Math.floor(tithe / stacks) + (i < tithe % stacks ? 1 : 0));
  }
  const basics = Math.round((1 + s * 3) * mult);
  for (let i = 0; i < basics; i++) dropCurrency(g, x, y, weighted(REWARD.basics).id, 1);
  const items = Math.round((1 + Math.floor(s * 3)) * mult);
  for (let i = 0; i < items; i++) {
    dropItem(g, x, y, rollItem(g.depth, { rarity: Math.random() < 0.25 + s * 0.45 ? 'rare' : 'magic' }));
  }
  if (mult >= 1 && s >= REWARD.uniqueScore && Math.random() < REWARD.uniqueChance * s) {
    const unique = rollLeagueUnique(m.id, g.depth);
    if (unique) dropItem(g, x, y, unique);
  }
  const big = mult >= 1;
  addFx(g, { kind: 'flash', dur: 0.5, x, y, r: big ? 260 : 130, color: m.def.color });
  addFx(g, { kind: 'ring', dur: 0.7, x, y, r0: 10, r1: big ? 220 : 110, color: m.def.color, width: 5, style: 'star', rot: rand(TAU), spin: 1.5 });
  if (big) addFx(g, { kind: 'ring', dur: 0.9, x, y, r0: 10, r1: 320, color: '#ffffff', width: 2, style: 'smooth', rot: 0, spin: 0 });
  floatText(g, x, y - 30, `+${tithe} ${t(o.label || m.def.name)}`, m.def.color, big ? 20 : 15);
  shake(g, big ? 0.3 : 0.12);
  sfx('chest');
  m.paid = (m.paid || 0) + tithe;
  return tithe;
}
