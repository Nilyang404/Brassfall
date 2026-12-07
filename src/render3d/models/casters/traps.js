// Traps: an iron jaw trap with a Greek-key engraved plate that snaps shut, and a stone seal
// whose lid flips open over a rune. Cheap by design (< 40 meshes); materials are shared.
import { G, finish, group, lit, newRoot, paint, part } from '../../modelkit.js';
import { detail } from '../heroes/common.js';
import { HALF, PI, backOut, clamp01, dieT, glowTo, kickT, lifeClock, riseT, shared, smooth, tick } from './common.js';

const R = 9;
const jawMats = () => shared('trap-jaw', () => ({
  iron: paint('steel', 0x8a909c), dark: paint('rock', 0x5a5650), teeth: paint('steel', 0xe0e4ec), bronze: paint('bronze', 0xffe0b8), key: detail(0xc9963c),
}));

/** One jaw: a half ring hinged on the Z axis; `dir` −1 lies toward +X when open, +1 toward −X. */
function jaw(parent, m, dir, angles) {
  const pivot = group(parent, 0, 1.4, 0);
  const inner = group(pivot);
  inner.rotation.y = HALF;
  part(inner, G.arc, m.iron, [0, 0, 0], [R, R, 4.5]);
  for (const deg of angles) {
    const a = deg * PI / 180;
    part(inner, G.wedge, m.teeth, [R * 0.84 * Math.cos(a), R * 0.84 * Math.sin(a), dir * 0.8], [1.6, 3.6, 1.4], [dir * 0.7, 0, a + HALF]);
  }
  return pivot;
}

function meander(parent, m) {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2, r = 5.4, step = i % 2 ? 1 : -1;
    const g = group(parent, Math.cos(a) * r, 0.8, Math.sin(a) * r);
    g.rotation.y = -a;
    part(g, G.slab, m.key, [0, 0, 0], [0.6, 0.3, 3.4]);
    if (step > 0) part(g, G.slab, m.key, [-0.8, 0, 1.1], [1.6, 0.3, 0.6]);
  }
}

/** Jaw opening 1 (flat) .. 0 (shut) for the current state. */
function opening(c, e) {
  if (e.state === 'arming') return backOut(c.stateT / (e.armT || 0.5), 1.8);
  if (e.state !== 'trigger') return 1;
  const k = kickT(c, 0.7);
  if (k < 0.07) return 1 - (k / 0.07) * 1.12; // snap past shut
  if (k < 0.4) { const f = (k - 0.07) / 0.33; return -0.12 * Math.cos(f * PI * 3) * (1 - f); }
  return 0;
}

export function jawTrap() {
  const m = jawMats(), root = newRoot(), body = group(root);
  part(body, G.plate, m.dark, [0, 0.4, 0], [R * 0.75, 6, R * 0.75]);
  meander(body, m);
  const pan = part(body, G.plate, m.bronze, [0, 1.2, 0], [3.6, 2.4, 3.6]);
  for (const z of [-1, 1]) part(body, G.slab, m.iron, [0, 1.2, z * (R + 3.2)], [2.4, 1.4, 8]); // leaf springs
  const jaws = [jaw(body, m, -1, [25, 65, 115, 155]), jaw(body, m, 1, [42, 78, 102, 138])];
  const c = lifeClock();
  return finish(root, [], (e) => {
    tick(c, e);
    const rise = riseT(c, 0.25), d = dieT(c, e, 0.5);
    body.scale.setScalar((0.5 + 0.5 * backOut(rise, 2)) * (1 - d * 0.6));
    const o = clamp01(opening(c, e) + 0.12) - 0.12;
    jaws[0].rotation.z = -HALF * o - 0.06;
    jaws[1].rotation.z = HALF * o + 0.06;
    const k = e.state === 'trigger' ? kickT(c, 0.7) : 1;
    body.position.y = (k < 0.3 ? Math.sin((k / 0.3) * PI) * 3.5 : 0) - d * 3;
    pan.position.y = 1.2 + (e.state === 'armed' ? Math.sin(c.time * 7) * 0.08 : 0) - (k < 0.3 ? 0.6 : 0);
  });
}

const sealMats = () => shared('trap-seal', () => ({
  stone: paint('rock', 0xb4aa98), dark: paint('rock', 0x6e6458), lid: paint('marble', 0xd8d0c0),
  bronze: paint('bronze', 0xffe0b8), carve: detail(0x6a6050),
}));

function lid(body, m) {
  const hinge = group(body, -8, 3.4, 0);
  const slab = group(hinge, 8, 0, 0);
  part(slab, G.plate, m.lid, [0, 0, 0], [8.4, 9, 8.4]);
  part(slab, G.slab, m.carve, [0, 0.6, 0], [0.6, 0.3, 9]);
  part(slab, G.slab, m.carve, [0, 0.6, 0], [9, 0.3, 0.6], [0, 0.8, 0]);
  part(slab, G.torus, m.carve, [0, 0.6, 0], [4.4, 4.4, 1.6], [HALF, 0, 0]);
  part(hinge, G.cyl, m.bronze, [0, 0, 0], [1.1, 7, 1.1], [HALF, 0, 0]);
  return hinge;
}

function rune(body, mat) {
  const g = group(body, 0, 2.5, 0);
  part(g, G.torus, mat, [0, 0, 0], [5.6, 5.6, 1.5], [HALF, 0, 0]);
  for (const a of [0, 1.05, 2.1]) part(g, G.slab, mat, [0, 0, 0], [0.7, 0.3, 9], [0, a, 0]);
  return g;
}

export function sealTrap(opts = {}) {
  const m = sealMats(), root = newRoot(), body = group(root);
  const glow = lit(0x000000), runeHex = opts.color || 0x9fe8f0;
  part(body, G.plate, m.dark, [0, 1.2, 0], [11, 20, 11]);
  part(body, G.torus, m.bronze, [0, 2.6, 0], [9.6, 9.6, 3], [HALF, 0, 0]);
  for (let i = 0; i < 4; i++) { const a = i * HALF + 0.785; part(body, G.sphere, m.bronze, [Math.cos(a) * 10.4, 2.4, Math.sin(a) * 10.4], 1.4); }
  const sigil = rune(body, glow), hinge = lid(body, m);
  const c = lifeClock();
  return finish(root, [], (e) => {
    tick(c, e);
    const rise = riseT(c, 0.25), d = dieT(c, e, 0.5);
    body.scale.setScalar((0.5 + 0.5 * backOut(rise, 2)) * (1 - d * 0.6));
    body.position.y = -d * 3;
    const fire = e.state === 'trigger', k = fire ? kickT(c, 0.8) : 0;
    const flip = fire ? (k < 0.12 ? backOut(k / 0.12, 2.6) : 1 - smooth((k - 0.6) / 0.4) * 0.15) : 0;
    const ajar = e.state === 'armed' ? Math.max(0, Math.sin(c.time * 2.2)) ** 8 * 0.06 : 0;
    hinge.rotation.z = flip * 2.2 + ajar;
    const lvl = fire ? 1 - smooth((k - 0.35) / 0.5) : e.state === 'armed' ? 0.18 + ajar * 4 : e.state === 'arming' ? clamp01(c.stateT * 2) * 0.25 : 0.1;
    glowTo(glow, 0x101418, runeHex, lvl);
    sigil.rotation.y = fire ? k * 2 : 0;
    sigil.position.y = 2.5 + (fire ? Math.sin(clamp01(k / 0.5) * PI) * 3 : 0);
  });
}
