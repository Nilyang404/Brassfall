// Attack totem: a bronze-and-wood scorpion bow on a stone block; kicks back on every shot.
import { G, finish, group, newRoot, paint, part } from '../../modelkit.js';
import { detail, tube } from '../heroes/common.js';
import { HALF, backOut, clamp01, dieT, kickT, lifeClock, riseT, smooth, tick } from './common.js';

const ARM = [[0, 0, 0], [-0.6, 0.4, 5], [-2.6, 0.6, 9.5], [-6, 0.4, 13]];
const TIP = [-6, 0.4, 13], ARM_X = 9, ARM_Z = 2.6;
const NOCK_DRAWN = -9, NOCK_LOOSE = 3;

function base(body, stone, dark, bronze) {
  part(body, G.slab, dark, [0, 3, 0], [16, 6, 16]);
  part(body, G.slab, stone, [0, 7, 0], [12, 2.4, 12]);
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) part(body, G.box, bronze, [x * 7.6, 3.4, z * 7.6], [2.4, 6.4, 2.4]);
  part(body, G.cyl, bronze, [0, 9.6, 0], [4.6, 2.6, 4.6]);
}

function frame(turret, wood, bronze, leather) {
  part(turret, G.box, wood, [2, 0, 0], [34, 3.6, 4.6]);
  part(turret, G.slab, bronze, [2, 2, 0], [30, 0.8, 1.8]); // bolt rail
  part(turret, G.wedge, bronze, [19.6, 0, 0], [3.4, 4, 3], [0, 0, -HALF]); // beak
  part(turret, G.slab, bronze, [ARM_X, 0, 0], [5.4, 7.6, 9]); // arm housing
  for (const z of [-1, 1]) part(turret, G.cyl, leather, [ARM_X, 0, z * ARM_Z], [1.7, 9.4, 1.7]); // sinew bundles
  part(turret, G.cyl, wood, [-12.4, 0, 0], [2.4, 7.6, 2.4], [HALF, 0, 0]); // winch drum
  for (const z of [-1, 1]) part(turret, G.box, bronze, [-12.4, 0, z * 4.6], [1, 7, 1]);
}

function arms(turret, wood, bronze) {
  return [-1, 1].map(side => {
    const pivot = group(turret, ARM_X, 0.4, side * ARM_Z);
    const pts = ARM.map(([x, y, z]) => [x, y, z * side]);
    part(pivot, tube(`balArm${side}`, pts, [1.5, 1.3, 1, 0.7], 8, 14), wood, [0, 0, 0]);
    part(pivot, G.sphere, bronze, [TIP[0], TIP[1], TIP[2] * side], 1.2);
    return pivot;
  });
}

function bolt(turret, wood, bronze, fletch) {
  const b = group(turret, NOCK_DRAWN, 3, 0);
  part(b, G.cyl, wood, [11, 0, 0], [0.7, 22, 0.7], [0, 0, HALF]);
  part(b, G.wedge, bronze, [23, 0, 0], [1.8, 4.4, 1.2], [0, 0, -HALF]);
  part(b, G.blade, fletch, [1.6, 0, 0], [2.6, 1.4, 4]);
  return b;
}

export function ballista() {
  const root = newRoot(), body = group(root);
  body.scale.setScalar(1.35);
  const stone = paint('rock', 0xb8ad98), dark = paint('rock', 0x6e6458), bronze = paint('bronze', 0xffe8c8);
  const wood = paint('wood', 0xa87858), leather = paint('leather', 0x7a4a2a), fletch = paint('feather', 0xb8402a);
  base(body, stone, dark, bronze);
  const turret = group(body, 0, 13.6, 0), recoil = group(turret);
  frame(recoil, wood, bronze, leather);
  const limbs = arms(recoil, wood, bronze), shaft = bolt(recoil, wood, bronze, fletch);
  const sinew = detail(0x2a2018);
  const strings = [-1, 1].map(() => part(recoil, G.cyl, sinew, [0, 0.4, 0], [0.35, 1, 0.35], [0, 0, HALF]));
  const c = lifeClock();
  let yaw = 0;
  return finish(root, [stone, wood], (e) => {
    tick(c, e);
    const rise = riseT(c), d = dieT(c, e, 0.8);
    body.position.y = (backOut(rise, 1.6) - 1) * 34 - d * d * 22;
    body.rotation.z = d * 0.5;
    const want = Number.isFinite(e.aim) ? -(e.aim - (e.ang || 0)) : 0;
    yaw += Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)) * 0.25;
    turret.rotation.y = yaw;
    shoot(c, recoil, limbs, shaft, strings);
  });
}

function shoot(c, recoil, limbs, shaft, strings) {
  const k = kickT(c, 0.7), on = k >= 0 && k < 1;
  const snap = on ? (k < 0.08 ? k / 0.08 : 1 - smooth((k - 0.08) / 0.3)) : 0;
  const reload = on ? smooth((k - 0.35) / 0.55) : 1;
  recoil.position.x = -snap * 4 + (on && k > 0.08 && k < 0.3 ? Math.sin((k - 0.08) * 40) * 0.6 : 0);
  recoil.rotation.z = snap * 0.12;
  const flex = (1 - snap) * reload; // 1 = cocked, 0 = loosed
  for (let i = 0; i < 2; i++) limbs[i].rotation.y = (i ? -1 : 1) * (0.38 * flex - 0.2 * snap);
  const nock = NOCK_LOOSE + (NOCK_DRAWN - NOCK_LOOSE) * flex;
  shaft.visible = !on || k > 0.55;
  shaft.position.x = nock - (on ? (1 - clamp01((k - 0.55) / 0.3)) * 6 : 0);
  for (let i = 0; i < 2; i++) {
    const side = i ? 1 : -1, a = limbs[i].rotation.y, ca = Math.cos(a), sa = Math.sin(a);
    const tz = TIP[2] * side, tx = ARM_X + TIP[0] * ca + tz * sa, z = ARM_Z * side - TIP[0] * sa + tz * ca;
    const dx = tx - nock, dz = z, len = Math.hypot(dx, dz);
    const s = strings[i];
    s.position.set((tx + nock) / 2, 0.8, dz / 2);
    s.scale.y = len;
    s.rotation.set(0, -Math.atan2(dz, dx), HALF);
  }
}
