// Pooled particles with simple 3D ballistics (z = height above the floor).
// Mutated in place every frame by design (hot path). Rendering lives in src/render3d/vfx.js.
import { TAU, rand } from '../core/util.js';

const MAX = 3200;
// Debris kinds: [upLo, upHi, gravity, drag, bounce]. Heavy pieces arc and bounce; leaves, feathers
// and ash drift down slowly; water drops fall and stay where they land.
const DEBRIS = {
  shard: [160, 520, 1100, 3, true],
  bone: [180, 560, 1100, 3, true],
  drop: [220, 600, 1300, 2, false],
  leaf: [140, 380, 300, 3.4, false],
  feather: [120, 340, 220, 3.8, false],
  ash: [90, 300, 160, 4.2, false],
};
// per-kind defaults: [upLo, upHi, gravity]
const BALLISTICS = { spark: [-30, 300, 620], smoke: [25, 70, 0], glow: [0, 0, 0] };

export const createParticles = () => ({ list: [] });
export const isDebris = kind => Object.hasOwn(DEBRIS, kind);

export function emit(ps, p) {
  if (ps.list.length >= MAX) return;
  p.max = p.life;
  if (p.z === undefined) { p.z = 16; p.vz = 0; p.grav = 0; }
  ps.list.push(p);
}

/**
 * opt: { n, kind, color|colors, speed:[lo,hi], life:[lo,hi], size:[lo,hi], drag, angle, spread,
 *        add, z, up:[lo,hi], grav }
 */
export function burst(ps, x, y, opt) {
  const { n = 8, speed = [60, 240], life = [0.25, 0.6], size = [3, 7], spread = TAU, angle = 0 } = opt;
  const kind = opt.kind || 'glow';
  const b = DEBRIS[kind] || BALLISTICS[kind] || BALLISTICS.glow;
  const up = opt.up || b;
  for (let i = 0; i < n; i++) {
    const a = angle + (Math.random() - 0.5) * spread;
    const s = rand(speed[0], speed[1]);
    emit(ps, {
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      z: opt.z ?? 16, vz: rand(up[0], up[1]), grav: opt.grav ?? b[2],
      life: rand(life[0], life[1]), size: rand(size[0], size[1]),
      kind, color: opt.colors ? opt.colors[i % opt.colors.length] : opt.color,
      drag: opt.drag ?? b[3] ?? 2.5, rot: rand(TAU), vr: rand(-9, 9), add: opt.add,
    });
  }
}

export function updateParticles(ps, dt) {
  const list = ps.list;
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.life -= dt;
    if (p.life <= 0) { list[i] = list[list.length - 1]; list.pop(); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    const k = Math.max(0, 1 - p.drag * dt);
    p.vx *= k; p.vy *= k;
    if (p.grav) p.vz -= p.grav * dt;
    p.z += p.vz * dt;
    if (p.z < 0) {
      p.z = 0;
      const d = DEBRIS[p.kind];
      if (d && d[4] && p.vz < -60) { p.vz = -p.vz * 0.42; p.vx *= 0.6; p.vy *= 0.6; p.vr *= 0.6; } // bounce
      else { p.vz = 0; p.vr = 0; if (d) { p.vx *= 0.8; p.vy *= 0.8; } }
    }
    p.rot += p.vr * dt;
  }
}
