// Headless helpers: run the real game loop in Node with a scripted player.
import { input } from '../../src/core/input.js';
import { createGame, startDepth, update } from '../../src/game/game.js';
import { newPlayer } from '../../src/game/state.js';
import { hasLOS, openPointNear } from '../../src/game/world.js';

/** Start a headless game at a depth. Exported pattern for other sim tests. */
export function bootGame(depth = 1) {
  const g = createGame(newPlayer());
  g.state = 'play';
  startDepth(g, depth);
  return g;
}

/** Crude bot: teleports next to the nearest enemy and holds every skill. */
export function botStep(g) {
  const p = g.player;
  p.mana = p.manaCap;
  if (p.life < p.sheet.maxLife * 0.5) p.life = p.sheet.maxLife;
  let best = null, bd = Infinity;
  for (const e of g.enemies) {
    if (e.dead || e.invuln) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < bd) { bd = d; best = e; }
  }
  if (!best) return;
  // too far to fight, or standing inside the target where forward attacks pass over it: step beside it
  if (bd > 200 || bd < 30) {
    const sp = openPointNear(g.level, best.x + 50, best.y + 25);
    if (sp) { p.x = sp.x; p.y = sp.y; }
  }
  g.mouseW.x = best.x; g.mouseW.y = best.y;
  input.mouse.lmb = true; input.mouse.rmb = true;
  for (const k of ['q', 'e', 'r']) input.keys.add(k);
}

export function runFor(g, seconds, step = botStep) {
  for (let i = 0; i < seconds * 60; i++) { step(g); update(g, 1 / 60); input.pressed.clear(); }
}

const totalLife = g => g.enemies.reduce((n, e) => n + (e.dead ? 0 : e.life), 0);

/**
 * Like runFor, but reports what the fight achieved in a way that survives zone changes: a strong
 * bot can clear a zone and walk through its exit portal, which resets g.kills and g.enemies.
 * Returns { kills (across zones), moved (left the starting zone), dealt (any damage was done) }.
 */
export function fightFor(g, seconds, step = botStep) {
  const zone = g.zone, lifeBefore = totalLife(g);
  let kills = 0, last = g.kills;
  for (let i = 0; i < seconds * 60; i++) {
    step(g); update(g, 1 / 60); input.pressed.clear();
    if (g.kills < last) last = 0; // entered a new zone
    kills += g.kills - last;
    last = g.kills;
  }
  const moved = g.zone !== zone;
  return { kills, moved, dealt: kills > 0 || moved || totalLife(g) < lifeBefore };
}

/** Release everything the bot holds down, so the next test starts with idle input. */
export function releaseInput() {
  input.keys.clear(); input.pressed.clear(); input.mouse.lmb = false; input.mouse.rmb = false;
}


// ---------- skill arenas ----------
import { spawnEnemy } from '../../src/game/spawn.js';
import { update as stepGame } from '../../src/game/game.js';
import { recompute } from '../../src/game/state.js';
import { SKILL_IDS, SUPPORT_IDS } from '../../src/data/skills/index.js';

/**
 * A game with the player at the start and `count` monsters standing `dist` to the east, awake.
 * Monsters are held in place (frozen) unless `free`; `life` overrides their life.
 */
export function skillArena({ count = 1, dist = 180, life = 1e7, free = false, type = 'satyr', level = 20 } = {}) {
  const g = bootGame(2);
  const p = g.player;
  g.enemies = []; g.proj = []; g.eproj = []; g.timers = []; g.props = []; g.leagues = [];
  p.level = level;
  p.known = [...SKILL_IDS];
  p.knownSupports = [...SUPPORT_IDS];
  p.heralds = Object.fromEntries(Object.keys(p.heralds).map(h => [h, false]));
  p.slots = { lmb: null, rmb: null, q: null, e: null, r: null };
  const c = clearSpot(g, dist);
  for (let i = 0; i < count; i++) {
    const a = (i / Math.max(1, count)) * Math.PI * 2, r = count === 1 ? 0 : 50;
    const spot = openPointNear(g.level, c.x + Math.cos(a) * r, c.y + Math.sin(a) * r) || c;
    const e = spawnEnemy(g, type, spot.x, spot.y);
    e.awake = true; e.life = e.maxLife = life;
    if (!free) e.frozen = true;
  }
  const aim = g.enemies[0] || { x: p.x + dist, y: p.y };
  g.mouseW.x = aim.x; g.mouseW.y = aim.y;
  recompute(p);
  p.life = p.sheet.maxLife; p.mana = p.manaCap;
  return g;
}

/** A floor point about `dist` from the player that the player can see (the arena's centre). */
function clearSpot(g, dist) {
  const p = g.player;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, x = p.x + Math.cos(a) * dist, y = p.y + Math.sin(a) * dist;
    const s = openPointNear(g.level, x, y, 30);
    if (s && Math.abs(Math.hypot(s.x - p.x, s.y - p.y) - dist) < 40 && hasLOS(g.level, p.x, p.y, s.x, s.y)) return s;
  }
  return openPointNear(g.level, p.x + dist, p.y) || { x: p.x + dist, y: p.y };
}

/** Give a skill to a slot with these sockets (ids or { id, link }). */
export function equipSkill(g, id, sockets = [], slot = 'lmb') {
  const p = g.player;
  p.slots = { ...p.slots, [slot]: id };
  p.supports = { ...p.supports, [id]: sockets };
  recompute(p);
  p.mana = p.manaCap;
}

/** Run the loop for `seconds`, holding the given slots (or pressing them once with `tap`). */
export function play(g, seconds, { hold = [], tap = [], keepMana = true } = {}) {
  const p = g.player;
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    if (keepMana) p.mana = p.manaCap;
    input.mouse.lmb = hold.includes('lmb'); input.mouse.rmb = hold.includes('rmb');
    for (const k of ['q', 'e', 'r', 't']) { if (hold.includes(k)) input.keys.add(k); else input.keys.delete(k); }
    if (i === 0) for (const k of tap) input.pressed.add(k);
    stepGame(g, 1 / 60);
    input.pressed.clear();
  }
  releaseInput();
}

/** Total damage the monsters have taken. */
export const damageTaken = g => g.enemies.reduce((n, e) => n + (e.maxLife - Math.max(0, e.life)), 0);

/** Bring the arena back to `count` live monsters around the point east of the player. */
export function refill(g, { count = 4, dist = 150, life = 400, type = 'satyr' } = {}) {
  const p = g.player;
  g.enemies = g.enemies.filter(e => !e.dead);
  for (let i = g.enemies.length; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const spot = openPointNear(g.level, p.x + dist + Math.cos(a) * 50, p.y + Math.sin(a) * 50) || { x: p.x + dist, y: p.y };
    const e = spawnEnemy(g, type, spot.x, spot.y);
    e.awake = true; e.life = e.maxLife = life;
  }
}
