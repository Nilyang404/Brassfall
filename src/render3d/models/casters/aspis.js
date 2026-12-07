// Minion: an animated aspis — a floating bronze shield with a spear blade, carried by a veil
// of shadow. Bobs and leans while drifting; winds back and bashes on attack.
import { G, drape, finish, ghost, group, lathe, newRoot, paint, part } from '../../modelkit.js';
import { HALF, backOut, dieT, kickT, lifeClock, riseT, tick } from './common.js';

const ASPIS = [[0.01, 2.8], [4.6, 2.5], [8.6, 1.6], [11, 0.5], [11.6, -0.3], [0.01, -0.3]];

export function aspis() {
  const root = newRoot(), body = group(root, 0, 22, 0);
  const bronze = paint('bronze', 0xffe8c8), face = paint('cloth', 0x9a2a22), black = paint('cloth', 0x1c1618);
  const steel = paint('steel', 0xdfe6f0), wood = paint('wood', 0xd8c4a8), veil = ghost(0x4a4a66, 0.45);
  const disc = group(body);
  part(disc, lathe('aniAspis', ASPIS, 22), bronze, [0, 0, 0], 1, [0, 0, -HALF]); // faces +X
  part(disc, G.plate, face, [1.6, 0, 0], [9.4, 4, 9.4], [0, 0, HALF]);
  part(disc, G.torus, bronze, [0.6, 0, 0], 11.4, [0, HALF, 0]);
  part(disc, G.blade, black, [2.4, 0.6, 0], [1.6, 5.4, 18], [HALF, 0, 0]); // lunging-lion stripe
  part(disc, G.sphere, black, [2.6, 3.6, 2.8], [1, 2, 2]);
  const spear = group(body, -3, -2, 4);
  spear.rotation.z = -0.15;
  part(spear, G.cyl, wood, [4, 0, 0], [0.7, 22, 0.7], [0, 0, HALF]);
  part(spear, G.wedge, steel, [16.6, 0, 0], [2, 6.4, 1.1], [0, 0, -HALF]);
  const cloth = part(group(body, -2, 6, 0), drape('aniVeil', 16, 22, 0.5, 0.4, 0.8), veil, [0, 0, 0]);
  const c = lifeClock();
  return finish(root, [bronze], (e, rig) => {
    tick(c, e);
    const t = c.time, move = rig.move || 0, rise = riseT(c, 0.5), d = dieT(c, e, 0.6);
    const k = kickT(c, 0.5), on = k >= 0 && k < 1;
    const wind = on && k < 0.32 ? k / 0.32 : 0, bash = on && k >= 0.32 ? (k < 0.42 ? (k - 0.32) / 0.1 : 1 - (k - 0.42) / 0.58) : 0;
    body.position.y = 22 + Math.sin(t * 2.4) * 1.6 - (1 - backOut(rise, 1.8)) * 30 - d * d * 20;
    body.position.x = -wind * 5 + bash * 11;
    body.rotation.z = -0.15 * move + wind * 0.3 - bash * 0.25 + d * 1.2;
    disc.rotation.x = bash * Math.PI * 0.5 + Math.sin(t * 1.3) * 0.08;
    spear.position.x = -3 - wind * 3 + bash * 6;
    cloth.rotation.z = -0.3 - move * 0.4 + Math.sin(t * 3) * 0.1;
    veil.opacity = 0.45 * (1 - d);
  });
}
