// Mine: a fanged bronze dragon's tooth half-sunk in the earth. The rune at its root pulses
// while it arms; on detonation the tooth cracks and bursts into shards.
// Cheap by design (≈ 25 meshes): materials and geometries are shared between every mine.
import { G, finish, group, lit, newRoot, paint, part } from '../../modelkit.js';
import { tube } from '../heroes/common.js';
import { HALF, clamp01, dieT, elementOf, glowTo, kickT, lifeClock, riseT, shared, smooth, tick, backOut } from './common.js';

const FANG = [[0, -1.8, 0], [0.5, 3, 0], [2.2, 9, 0], [5, 14, 0]];
const SHARDS = [[1, 0.2], [-0.6, 0.9], [-0.5, -0.9], [0.2, -0.3]];

const mats = el => shared(`mine-${el}`, () => {
  const c = elementOf(el);
  return {
    tooth: paint('bronze', c.tooth), mound: paint('rock', c.mound), stone: paint('rock', 0x9a8c78),
    band: paint('bronze', 0xd8b890), fang: tube('mineFang', FANG, [3.6, 3, 1.7, 0.25], 8, 12),
    small: tube('mineFangS', FANG.map(([x, y, z]) => [x * 0.55, y * 0.55, z]), [1.5, 1.2, 0.7, 0.12], 6, 8),
  };
});

export function mine(opts = {}) {
  const el = opts.element || 'phys', m = mats(el), runeHex = opts.color || elementOf(el).rune;
  const root = newRoot(), body = group(root);
  const rune = lit(0x000000);
  part(body, G.dome, m.mound, [0, -0.6, 0], [7.4, 2.6, 7.4]);
  for (const [x, z, s] of [[5.6, 3, 1.4], [-4.6, 4.8, 1.1], [-3.4, -5.6, 1.3]]) part(body, G.sphere, m.stone, [x, 0.4, z], s);
  const glyph = part(body, G.torus, rune, [0, 1.4, 0], [5, 5, 1.6], [HALF, 0, 0]);
  const tooth = group(body, -0.8, 0, 0);
  part(tooth, m.fang, m.tooth, [0, 0, 0]);
  part(tooth, G.torus, m.band, [0.4, 2.2, 0], [3.3, 3.3, 3.3], [HALF, 0, 0]);
  const mark = part(tooth, G.slab, rune, [2.9, 5, 0], [0.4, 3.2, 1.2], [0, 0, -0.2]);
  const small = group(body, 2.4, 0, -2.8);
  small.rotation.y = 0.9;
  part(small, m.small, m.tooth, [0, 0, 0]);
  const shards = SHARDS.map(([x, z]) => {
    const s = part(body, G.wedge, m.tooth, [0, 4, 0], [1.6, 3.4, 1.2], [x, 0, z]);
    s.visible = false;
    s.userData.dir = [x, z];
    return s;
  });
  const c = lifeClock();
  return finish(root, [], (e) => {
    tick(c, e);
    const rise = riseT(c, 0.3), d = dieT(c, e, 0.6);
    body.position.y = (backOut(rise, 2) - 1) * 4 - d * 5;
    body.scale.setScalar(0.6 + 0.4 * backOut(rise, 2));
    const k = runeLevel(c, e);
    glowTo(rune, 0x140c08, runeHex, k);
    glyph.scale.set(5 + k * 1.2, 5 + k * 1.2, 1.6);
    mark.scale.y = 3.2 + k;
    burst(c, e, tooth, small, shards, glyph);
  });
}

/** How brightly the rune shows: quickening flicker while arming, a slow heartbeat once armed. */
function runeLevel(c, e) {
  if (e.state === 'arming') {
    const p = clamp01(c.stateT / (e.armT || 0.6)), rate = 4 + p * 14;
    return 0.25 + 0.55 * Math.max(0, Math.sin(c.stateT * rate * 2)) * (0.4 + p * 0.6);
  }
  if (e.state === 'armed' || e.state === 'idle') return 0.35 + 0.25 * Math.pow(Math.max(0, Math.sin(c.time * 3.2)), 6);
  if (e.state === 'trigger') return 1 - smooth((c.stateT - 0.25) / 0.3);
  return 0.1;
}

function burst(c, e, tooth, small, shards, glyph) {
  const fire = e.state === 'trigger', k = fire ? kickT(c, 0.6) : -1;
  const crack = fire && k < 0.18, blown = fire && k >= 0.18;
  const shake = crack ? Math.sin(c.time * 90) * 0.12 * (k / 0.18) : 0;
  tooth.rotation.set(shake, 0, -shake * 0.6);
  tooth.scale.setScalar(crack ? 1 + k * 1.2 : 1);
  tooth.visible = small.visible = !blown;
  glyph.visible = !blown || k < 0.5;
  for (const s of shards) {
    s.visible = blown && k < 1;
    if (!s.visible) continue;
    const [x, z] = s.userData.dir, f = (k - 0.18) / 0.82;
    s.position.set(x * f * 26, 4 + f * 18 - f * f * 26, z * f * 26);
    s.rotation.set(x + f * 9, 0, z + f * 7);
  }
  if (!fire && e.state !== 'arming') tooth.position.y = 0;
  if (e.state === 'arming') tooth.position.y = -1.2 + 1.2 * smooth(c.stateT / (e.armT || 0.6));
}

