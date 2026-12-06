// Populating zones and the per-frame monster update. Entities are mutated in place (hot path).
import { TAU, rand, randInt, weighted } from '../core/util.js';
import { HOSTILE } from '../data/skins.js';
import { THREAD_PACKS } from '../data/zones.js';
import { burst, emit } from '../fx/particles.js';
import { TILE, hasLOS, moveCircle, openPointNear } from './world.js';
import { hurtPlayer, killEnemy } from './combat.js';
import { spawnEnemy } from './spawn.js';
import { step } from './moves.js';
import { AI } from './ai.js';
import { bossAI } from './bosses.js';

export { spawnEnemy };

const SAFE_RADIUS = 620;    // no monsters this close to the zone entrance
const GUARDIAN_LIFE = 2.2;  // a zone guardian is a rare with this much extra life
const BEHAVIOUR = { ...AI, boss: bossAI };

const toTemplates = packs => packs.map(([w, types]) => ({ w, types }));

function spawnPack(g, room, t, density) {
  const L = g.level, roll = Math.random();
  const packRarity = roll < 0.18 ? 'magic' : 'normal';
  let leader = roll > 0.86;
  for (const [type, lo, hi] of t.types) {
    const n = Math.round(randInt(lo, hi) * density * (packRarity === 'magic' ? 0.6 : 1));
    for (let i = 0; i < n; i++) {
      const a = rand(TAU), d = rand(room.r * TILE * 0.8);
      const spot = openPointNear(L, (room.x + 0.5) * TILE + Math.cos(a) * d, (room.y + 0.5) * TILE + Math.sin(a) * d);
      if (!spot || Math.hypot(spot.x - L.start.x, spot.y - L.start.y) < SAFE_RADIUS) continue;
      spawnEnemy(g, type, spot.x, spot.y, leader ? 'rare' : packRarity);
      leader = false;
    }
  }
}

/** The zone's end fight: its boss, or an elite guardian for zones without one. */
function spawnEndFight(g, zone) {
  const L = g.level;
  if (zone.boss) {
    g.boss = spawnEnemy(g, zone.boss, L.bossPos.x, L.bossPos.y, 'boss');
    return;
  }
  if (!zone.guardian) return;
  const e = spawnEnemy(g, zone.guardian, L.bossPos.x, L.bossPos.y, 'rare');
  e.life = e.maxLife = e.life * GUARDIAN_LIFE;
  e.name = zone.guardianName || e.name;
  e.guardian = true;
}

export function populate(g) {
  const L = g.level, zone = g.zone;
  if (!zone || zone.hub) return;
  const thread = zone.thread;
  const density = (1 + Math.min(g.depth, 30) * 0.012) * (thread ? thread.scale.density : 1);
  const templates = toTemplates(thread ? [...zone.packs, ...THREAD_PACKS] : zone.packs);
  if (templates.length) {
    for (const room of L.rooms) {
      if (room === L.startRoom || room === L.bossRoom) continue;
      const packs = 1 + (room.r > 4.8 ? 1 : 0);
      for (let k = 0; k < packs; k++) spawnPack(g, room, weighted(templates), density);
    }
  }
  spawnEndFight(g, zone);
}

/** Damage-over-time effects. Returns true if the monster died. */
function tickAilments(g, e, dt) {
  if (e.invuln) { e.burn = null; e.wither = null; return false; }
  if (e.burn) {
    e.life -= e.burn.dps * dt;
    e.burn.t -= dt;
    if (Math.random() < dt * 14) emit(g.ps, { x: e.x + rand(-e.r, e.r), y: e.y + rand(-e.r, e.r), vx: rand(-15, 15), vy: rand(-90, -40), life: 0.45, size: 9, kind: 'glow', color: '#ff7a2a', drag: 1, rot: 0, vr: 0 });
    if (e.burn.t <= 0) e.burn = null;
  }
  if (e.wither) {
    e.life -= e.wither.dps * dt;
    e.wither.t -= dt;
    if (Math.random() < dt * 8) emit(g.ps, { x: e.x + rand(-e.r, e.r), y: e.y + rand(-e.r, e.r), vx: rand(-10, 10), vy: rand(20, 60), life: 0.5, size: 7, kind: 'smoke', color: '#3fd0c0', drag: 1, rot: 0, vr: 0 });
    if (e.wither.t <= 0) e.wither = null;
  }
  if (e.life > 0) return false;
  killEnemy(g, e);
  return true;
}

/** Frozen monsters are statues: no AI, no movement, but burns still tick unless invulnerable. */
function tickFrozen(g, e, dt) {
  e.flash -= dt;
  e.kx = 0; e.ky = 0;
  tickAilments(g, e, dt);
}

/** Scripted walk for league monsters: e.march = { x, y, stop } replaces the normal AI. */
function march(g, e, dt) {
  const t = e.march;
  const dx = t.x - e.x, dy = t.y - e.y, d = Math.hypot(dx, dy) || 1;
  if (d <= (t.stop || 0)) { e.ang = Math.atan2(dy, dx); return; }
  step(g, e, dx / d, dy / d, e.speed, dt);
}

export function updateEnemies(g, dt) {
  const p = g.player, L = g.level;
  const awake = [];
  let anyDead = false;
  for (const e of g.enemies) {
    if (e.dead) { anyDead = true; continue; }
    if (e.frozen) { tickFrozen(g, e, dt); continue; }
    const d = Math.hypot(p.x - e.x, p.y - e.y);
    if (!e.awake) {
      e.wakeT -= dt;
      if (e.wakeT <= 0) {
        e.wakeT = 0.3;
        if (d < 620 && (d < 240 || hasLOS(L, e.x, e.y, p.x, p.y))) e.awake = true;
      }
      if (!e.awake) continue;
    }
    if (d > 1700 && e.def.ai !== 'boss' && !e.march) { e.awake = false; continue; }
    awake.push(e);
    e.anim += dt; e.flash -= dt; e.atkT -= dt * (e.chill > 0 ? 0.75 : 1); e.shock -= dt;
    e.losT -= dt;
    if (e.losT <= 0) { e.losT = rand(0.2, 0.35); e.los = hasLOS(L, e.x, e.y, p.x, p.y); }
    e.chill -= dt;
    if ((e.burn || e.wither) && tickAilments(g, e, dt)) continue;
    if (e.shock > 0 && Math.random() < dt * 6) burst(g.ps, e.x, e.y, { n: 1, kind: 'spark', color: '#8fe0ff', speed: [80, 200], life: [0.1, 0.2], size: [2, 4] });
    if (e.kx || e.ky) {
      moveCircle(L, e, e.kx * dt, e.ky * dt);
      const k = Math.max(0, 1 - 9 * dt);
      e.kx *= k; e.ky *= k;
      if (Math.abs(e.kx) + Math.abs(e.ky) < 4) { e.kx = 0; e.ky = 0; }
    }
    if (e.march) march(g, e, dt);
    else if (!p.dead) BEHAVIOUR[e.def.ai](g, e, dt, d);
  }
  // soft separation so packs spread instead of stacking
  for (let i = 0; i < awake.length; i++) {
    const a = awake[i];
    for (let j = i + 1; j < awake.length; j++) {
      const b = awake[j];
      const dx = b.x - a.x, dy = b.y - a.y, min = (a.r + b.r) * 0.85;
      if (Math.abs(dx) > min || Math.abs(dy) > min) continue;
      const d = Math.hypot(dx, dy) || 0.01;
      if (d >= min) continue;
      const push = (min - d) * 0.5, ux = dx / d, uy = dy / d;
      if (a.def.ai !== 'boss' && a.state !== 'charge') moveCircle(L, a, -ux * push, -uy * push);
      if (b.def.ai !== 'boss' && b.state !== 'charge') moveCircle(L, b, ux * push, uy * push);
    }
  }
  if (anyDead) g.enemies = g.enemies.filter(e => !e.dead);
}

export function updateEnemyProjectiles(g, dt) {
  const p = g.player, L = g.level;
  for (let i = g.eproj.length - 1; i >= 0; i--) {
    const b = g.eproj[i];
    b.life -= dt;
    b.x += b.vx * dt; b.y += b.vy * dt;
    let dead = b.life <= 0;
    const tx = Math.floor(b.x / TILE), ty = Math.floor(b.y / TILE);
    if (tx < 0 || ty < 0 || tx >= L.w || ty >= L.h || !L.tiles[ty * L.w + tx]) {
      dead = true;
      burst(g.ps, b.x, b.y, { n: 3, kind: 'spark', color: b.color || HOSTILE.primary, speed: [60, 200], life: [0.1, 0.25], size: [2, 4] });
    } else if (!p.dead && p.iframes <= 0 && Math.hypot(p.x - b.x, p.y - b.y) < b.r + p.r * 0.75) {
      dead = true;
      hurtPlayer(g, b.dmg, b.el || 'phys');
    }
    if (dead) { g.eproj[i] = g.eproj[g.eproj.length - 1]; g.eproj.pop(); }
  }
}
