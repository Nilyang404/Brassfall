// Melee totem: an archaic carved-wood xoanon with painted eyes that thrusts its spear.
import { G, finish, group, lathe, lit, newRoot, paint, part } from '../../modelkit.js';
import { detail } from '../heroes/common.js';
import { HALF, backOut, dieT, glowTo, kickT, lifeClock, riseT, tick } from './common.js';

const BODY = [[4.4, 0], [5, 5], [4.8, 14], [5.6, 22], [6.6, 28], [5.6, 31], [3, 32.6]];
const EMBER = 0x5a1a10;

function plinth(body, stone, dark) {
  part(body, G.slab, dark, [0, 2, 0], [15, 4, 15]);
  part(body, G.hex, stone, [0, 5, 0], [6.6, 2.4, 6.6]);
}

function trunk(col, wood, ochre, black) {
  part(col, lathe('idolBody', BODY), wood, [0, 0, 0], [1, 1, 0.82]);
  for (const y of [8]) part(col, G.torus, ochre, [0, y, 0], [5.1, 5.1, 4.4], [HALF, 0, 0]);
  for (const z of [-1.8, 0, 1.8]) part(col, G.slab, black, [4.8, 12, z], [0.4, 9, 0.6]); // carved pleats
  part(col, G.slab, ochre, [5.2, 25, 0], [0.5, 5, 7], [0, 0, 0.1]); // painted chest panel
}

function head(col, wood, ochre, black, ember, cream) {
  const h = group(col, 0, 32, 0);
  part(h, G.sphere, wood, [0.4, 5.2, 0], [5.4, 6, 5]);
  part(h, G.sphere, black, [-1.2, 6.6, 0], [4.8, 5.4, 5.1]); // painted hair
  part(h, G.sphere, cream, [1.6, 4.6, 0], [4.4, 4.8, 4.4]); // painted face
  part(h, G.cyl, wood, [0, 11.4, 0], [5.4, 3.6, 5.4]); // polos crown
  part(h, G.torus, ochre, [0, 10.4, 0], [5.5, 5.5, 3], [HALF, 0, 0]);
  part(h, G.wedge, cream, [6.2, 5, 0], [1.6, 3.6, 1.4], [0, 0, -0.25]);
  part(h, G.box, wood, [4, 0.6, 0], [3.4, 4.6, 5.6]); // block beard
  for (const z of [-1, 1]) {
    part(h, G.sphere, detail(0xf0e6d0), [5.6, 6.6, z * 2.1], [0.8, 1.2, 1.9]);
    part(h, G.sphere, ember, [6.2, 6.6, z * 2.1], [0.5, 0.8, 0.8]);
    part(h, G.slab, black, [5.6, 8.4, z * 2.1], [0.5, 0.6, 2.8], [z * 0.2, 0, 0]);
  }
  return h;
}

function armR(col, wood, bronze, black) {
  const sh = group(col, 0.6, 27, 6.2);
  part(sh, G.box, wood, [0, -5, 0], [3.4, 11, 3.4]);
  const fist = group(sh, 1.6, -10, 0);
  part(fist, G.box, wood, [0, 0, 0], [4, 3.6, 3.6]);
  const spear = group(fist);
  part(spear, G.cyl, wood, [6, 0, 0], [0.9, 40, 0.9], [0, 0, HALF]);
  part(spear, G.wedge, bronze, [28, 0, 0], [2.6, 8, 1.4], [0, 0, -HALF]);
  part(spear, G.cyl, black, [23.4, 0, 0], [1.2, 1.6, 1.2], [0, 0, HALF]);
  return { sh, spear };
}

function armL(col, wood, bronze, ochre) {
  const sh = group(col, 0.6, 27, -6.2);
  sh.rotation.x = 0.1;
  part(sh, G.box, wood, [0, -5, 0], [3.4, 11, 3.4]);
  part(sh, G.plate, bronze, [2.4, -8, -2.2], [6.8, 6, 6.8], [HALF, 0, 0]);
  part(sh, G.sphere, ochre, [2.4, -8, -3.2], [2.4, 2.4, 0.8]);
}

export function idol() {
  const root = newRoot(), body = group(root);
  const wood = paint('wood', 0xc89a70), ochre = paint('cloth', 0xa8402a), black = detail(0x2a1c16);
  const stone = paint('rock', 0xb0a594), dark = paint('rock', 0x6e6458), bronze = paint('bronze', 0xffe8c8);
  const ember = lit(EMBER);
  plinth(body, stone, dark);
  const col = group(body, 0, 6.2, 0);
  trunk(col, wood, ochre, black);
  const h = head(col, wood, ochre, black, ember, paint('linen', 0xe8d6b0));
  const arm = armR(col, wood, bronze, black);
  armL(col, wood, bronze, ochre);
  const c = lifeClock();
  return finish(root, [wood], (e) => {
    tick(c, e);
    const rise = riseT(c, 0.5), d = dieT(c, e, 0.9);
    body.position.y = (backOut(rise, 1.6) - 1) * 50 - d * d * 30;
    col.rotation.z = Math.sin(c.time * 1.3) * 0.015 + d * 0.9;
    col.rotation.x = d * 0.3;
    h.rotation.y = Math.sin(c.time * 0.5) * 0.08;
    thrust(c, e, arm, col, h, ember);
  });
}

function thrust(c, e, { sh, spear }, col, h, ember) {
  const k = kickT(c, 0.55), on = k >= 0 && k < 1;
  // anticipation 0-0.3: draw back; 0.3-0.4 snap forward past the mark; settle
  const back = on && k < 0.3 ? k / 0.3 : 0;
  const hit = on && k >= 0.3 ? (k < 0.4 ? (k - 0.3) / 0.1 : Math.max(0, 1 - (k - 0.4) / 0.6)) : 0;
  const over = on && k >= 0.4 && k < 0.55 ? Math.sin((k - 0.4) / 0.15 * Math.PI) * 0.25 : 0;
  sh.rotation.z = 1.25 + back * -0.35 + hit * 0.3;
  spear.position.x = -back * 6 + hit * 12 + over * 6;
  spear.rotation.z = -1.25 + back * 0.35 - hit * 0.3;
  col.rotation.z += back * 0.08 - hit * 0.12;
  h.rotation.z = -back * 0.1 + hit * 0.12;
  glowTo(ember, EMBER, 0xff8a3a, Math.max(back, hit) * (e.state === 'die' ? 0 : 1));
}
