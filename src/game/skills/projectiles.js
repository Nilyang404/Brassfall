// Flying projectiles of the player's side. Each carries the caster that fired it.
//   shaft  straight; pierces, chains, forks once (fork grant)
//   disc   flies out with drag, rebounds from walls, then returns to whoever threw it
//   orb    drifts, zapping the nearest enemies around it
import { sfx } from '../../core/audio.js';
import { SKILLS } from '../../data/skills/index.js';
import { radiusOf } from '../../systems/stats.js';
import { boltFx, shake, skinOf } from '../../fx/effects.js';
import { burst } from '../../fx/particles.js';
import { solid } from '../world.js';
import { nearestEnemy, strike } from './hits.js';
import { hookOf } from './executors/projectileHooks.js';
import { updateZones } from './executors/projectileZones.js';

const FORK_SPREAD = 0.45;
const MAX_PROJ = 600;

function removeAt(list, i) { list[i] = list[list.length - 1]; list.pop(); }

const skillOf = id => (Object.hasOwn(SKILLS, id) ? SKILLS[id] : null);

export function updateProjectiles(g, dt) {
  const skin = skinOf(g.player.skin);
  updateZones(g, dt, skillOf); // stakes, fuses, feathers, pools (executors/projectileZones.js)
  for (let i = g.proj.length - 1; i >= 0; i--) {
    const pr = g.proj[i], skill = SKILLS[pr.skill];
    pr.life -= dt;
    let dead = !skill || !pr.caster || (pr.life <= 0 && !turnBack(g, pr));
    if (dead) { if (skill && pr.caster) spent(g, pr, skill); removeAt(g.proj, i); continue; }
    if (pr.kind === 'disc') dead = updateDisc(g, pr, skill, dt);
    else if (pr.kind === 'orb') dead = updateOrb(g, pr, skill, dt, skin);
    else dead = updateShaft(g, pr, skill, dt, skin) && !turnBack(g, pr);
    if (dead) { spent(g, pr, skill); removeAt(g.proj, i); }
  }
}

/** A shaft with a hook gets its `end` call once it is spent (executors/projectileHooks.js). */
function spent(g, pr, skill) {
  const h = hookOf(pr);
  if (h && h.end) h.end(g, pr, skill);
}

/** flagProjectilesReturn: a spent shaft flies once more, back to whoever loosed it. */
function turnBack(g, pr) {
  if (!pr.returns || pr.back || pr.kind !== 'shaft') return false;
  const home = homeOf(g, pr), dx = home.x - pr.x, dy = home.y - pr.y, d = Math.hypot(dx, dy) || 1;
  const sp = Math.hypot(pr.vx, pr.vy) || 900;
  pr.back = true; pr.hit = []; pr.pierce = 99; pr.chain = 0; pr.fork = 0;
  pr.vx = (dx / d) * sp; pr.vy = (dy / d) * sp; pr.life = Math.min(1.2, d / sp + 0.05);
  return true;
}

function updateShaft(g, pr, skill, dt, skin) {
  if (pr.fresh) { pr.fresh = false; if (shaftCollide(g, pr, skill)) return true; } // fired from inside a target
  const h = hookOf(pr);
  if (h && h.steer) h.steer(pr, dt);
  pr.x += pr.vx * dt; pr.y += pr.vy * dt;
  if (pr.distMore) pr.travel += Math.hypot(pr.vx, pr.vy) * dt;
  if (pr.back || !solid(g.level, pr.x, pr.y)) return shaftCollide(g, pr, skill); // a returning shaft passes walls
  burst(g.ps, pr.x, pr.y, { n: 4, kind: 'spark', color: skin.primary, speed: [80, 260], life: [0.1, 0.25], size: [2, 4] });
  return true;
}

/** Split a shaft into two behind the enemy it struck. */
function fork(g, pr, e) {
  const sp = Math.hypot(pr.vx, pr.vy) || 1, a = Math.atan2(pr.vy, pr.vx);
  for (const s of [-1, 1]) {
    if (g.proj.length >= MAX_PROJ) return;
    const b = a + s * FORK_SPREAD;
    g.proj.push({ ...pr, x: e.x, y: e.y, vx: Math.cos(b) * sp, vy: Math.sin(b) * sp, fork: 0, chain: 0, pierce: 0, hit: [...pr.hit], life: Math.max(pr.life, 0.35) });
  }
}

/** Starpiercer-style shafts hit harder the further they flew: up to 1 + distMore at distFull. */
const distanceBonus = pr => (pr.distMore ? 1 + pr.distMore * Math.min(1, pr.travel / (pr.distFull || 600)) : 1);

function shaftCollide(g, pr, skill) {
  for (const e of g.enemies) {
    if (e.dead || pr.hit.includes(e)) continue;
    const rr = pr.r + e.r;
    if ((e.x - pr.x) ** 2 + (e.y - pr.y) ** 2 > rr * rr) continue;
    const sp = Math.hypot(pr.vx, pr.vy) || 1;
    if (!pr.noHit) strike(g, pr.caster, skill, e, pr.vx, pr.vy, 90, false, distanceBonus(pr));
    pr.hit.push(e);
    const h = hookOf(pr);
    if (h && h.hit) h.hit(g, pr, skill, e);
    if (pr.chain > 0) {
      const next = nearestEnemy(g, e.x, e.y, 300, pr.hit);
      if (next) {
        const a = Math.atan2(next.y - e.y, next.x - e.x);
        pr.chain--; pr.x = e.x; pr.y = e.y;
        pr.vx = Math.cos(a) * sp; pr.vy = Math.sin(a) * sp;
        pr.life = Math.max(pr.life, 0.4);
        return false;
      }
    }
    if (pr.fork > 0) { fork(g, pr, e); return true; }
    if (pr.pierce > 0) { pr.pierce--; continue; }
    return true;
  }
  return false;
}

/** Where a returning disc flies home to: its thrower, or the totem / minion that threw it. */
const homeOf = (g, pr) => (pr.home && !pr.home.dead && (pr.home.t === undefined || pr.home.t > 0) ? pr.home : g.player);

function updateDisc(g, pr, skill, dt) {
  const L = g.level;
  pr.t += dt;
  pr.rot += dt * 26;
  if (pr.t < 0.55) {
    const drag = Math.max(0, 1 - 1.6 * dt);
    pr.vx *= drag; pr.vy *= drag;
    if (solid(L, pr.x + pr.vx * dt, pr.y)) { pr.vx = -pr.vx; pr.bounces--; shake(g, 0.04); }
    if (solid(L, pr.x, pr.y + pr.vy * dt)) { pr.vy = -pr.vy; pr.bounces--; }
    if (pr.bounces < 0) pr.t = 0.55;
  } else {
    const home = homeOf(g, pr), dx = home.x - pr.x, dy = home.y - pr.y, d = Math.hypot(dx, dy) || 1;
    if (d < 30) return true;
    pr.vx = (dx / d) * 700; pr.vy = (dy / d) * 700;
  }
  pr.x += pr.vx * dt; pr.y += pr.vy * dt;
  for (const e of g.enemies) {
    if (e.dead) continue;
    const rr = pr.r + e.r;
    if ((e.x - pr.x) ** 2 + (e.y - pr.y) ** 2 > rr * rr) continue;
    if (g.time - (pr.hitT.get(e) ?? -9) < 0.25) continue;
    pr.hitT.set(e, g.time);
    strike(g, pr.caster, skill, e, pr.vx, pr.vy, 50);
  }
  return false;
}

function updateOrb(g, pr, skill, dt, skin) {
  pr.x += pr.vx * dt; pr.y += pr.vy * dt;
  if (solid(g.level, pr.x, pr.y)) return true;
  pr.zapT -= dt;
  if (pr.zapT > 0) return false;
  pr.zapT = 0.22;
  const R = (skill.zap || 130) * radiusOf(pr.caster.sheet.area);
  const near = g.enemies
    .filter(e => !e.dead && Math.hypot(e.x - pr.x, e.y - pr.y) < R + e.r)
    .sort((a, b) => Math.hypot(a.x - pr.x, a.y - pr.y) - Math.hypot(b.x - pr.x, b.y - pr.y))
    .slice(0, 3);
  for (const e of near) { boltFx(g, pr.x, pr.y, e.x, e.y, skin.accent, 2); strike(g, pr.caster, skill, e, 0, 0, 0, true); }
  if (near.length) sfx('zap', { vol: 0.4 });
  return false;
}
