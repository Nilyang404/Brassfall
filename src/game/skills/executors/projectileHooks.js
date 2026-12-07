// Shaft hooks: per-skill behaviour a flying shaft runs (projectiles.js calls them by `pr.hook`).
//   steer(pr, dt)            changes the flight each frame (before the move)
//   hit(g, pr, skill, e)     after the shaft struck an enemy (or touched it, for `noHit` shafts)
//   end(g, pr, skill)        when the shaft is spent: life over, a wall, its last enemy
// Hooks:
//   thunder  an arc leaps from the struck enemy to `jumps` more within `jumpRange` (× jumpMult)
//   fuse     the shaft sticks as a fuse in the enemy, or in the ground where it stops
//   zig      weaves in two turns, then bursts for a full hit in `burst` radius where it ends
import { sfx } from '../../../core/audio.js';
import { radiusOf } from '../../../systems/stats.js';
import { addFx } from '../../../fx/effects.js';
import { burst } from '../../../fx/particles.js';
import { nearestEnemy, schedule, strike } from '../hits.js';
import { addFuse, strikeAround } from './projectileZones.js';

const ARC_GAP = 0.05;      // seconds between chain jumps
const ZIG_ANGLE = 0.42;    // radians each leg of the zigzag leans off the aim
const ZIG_LEGS = 3;        // legs (two turns)
const STORM = '#b9a2ff';

/** One leap of the thunder arc: from (x, y) to the nearest fresh enemy, then on. */
function leap(g, caster, skill, x, y, struck, left) {
  if (left <= 0) return;
  const R = (skill.jumpRange || 200) * radiusOf(caster.sheet.area);
  const next = nearestEnemy(g, x, y, R, struck);
  if (!next) return;
  struck.push(next);
  addFx(g, { kind: 'inkArc', dur: 0.09, x0: x, y0: y, x: next.x, y: next.y, seed: Math.random() * 1000, color: STORM });
  const nx = next.x, ny = next.y;
  strike(g, caster, skill, next, 0, 0, 0, true, skill.jumpMult ?? 0.6);
  schedule(g, ARC_GAP, () => leap(g, caster, skill, nx, ny, struck, left - 1));
}

const thunder = {
  hit(g, pr, skill, e) {
    const jumps = (skill.jumps ?? 3) + Math.max(0, pr.caster.sheet.chain || 0);
    addFx(g, { kind: 'flash', dur: 0.1, x: e.x, y: e.y, r: 40, color: STORM });
    sfx('zap', { vol: 0.45 });
    schedule(g, ARC_GAP, () => leap(g, pr.caster, skill, e.x, e.y, [...pr.hit, e], jumps));
  },
};

const fuse = {
  hit(g, pr, skill, e) {
    pr.stuck = true;
    addFuse(g, pr.caster, skill, e, e.x, e.y);
    burst(g.ps, e.x, e.y, { n: 2, kind: 'spark', color: '#ff9a3c', speed: [80, 200], life: [0.1, 0.2], size: [2, 4] });
  },
  end(g, pr, skill) {
    if (pr.stuck) return;
    const sp = Math.hypot(pr.vx, pr.vy) || 1; // back off a wall so the fuse lies on the floor
    addFuse(g, pr.caster, skill, null, pr.x - (pr.vx / sp) * 12, pr.y - (pr.vy / sp) * 12);
  },
};

const zig = {
  steer(pr, dt) {
    if (pr.life0 === undefined) pr.life0 = pr.life + dt;
    const flown = pr.life0 - pr.life, leg = Math.min(ZIG_LEGS - 1, Math.floor((flown / pr.life0) * ZIG_LEGS));
    if (leg === pr.leg) return;
    pr.leg = leg;
    const a = pr.ang0 + (leg % 2 ? -ZIG_ANGLE : ZIG_ANGLE), sp = Math.hypot(pr.vx, pr.vy);
    pr.vx = Math.cos(a) * sp; pr.vy = Math.sin(a) * sp;
  },
  end(g, pr, skill) {
    const R = (skill.burst || 45) * radiusOf(pr.caster.sheet.area);
    addFx(g, { kind: 'zigBurst', dur: 0.28, x: pr.x, y: pr.y, r: R, seed: Math.random() * 1000 });
    burst(g.ps, pr.x, pr.y, { n: 5, kind: 'spark', colors: ['#fff6d8', '#e8c46a'], speed: [120, 320], life: [0.12, 0.25], size: [2, 4] });
    strikeAround(g, pr.caster, skill, pr.x, pr.y, R, { force: 120 });
  },
};

export const SHAFT_HOOKS = Object.freeze({ thunder, fuse, zig });

/** The hook object of a shaft, or null. */
export const hookOf = pr => (pr.hook && Object.hasOwn(SHAFT_HOOKS, pr.hook) ? SHAFT_HOOKS[pr.hook] : null);
