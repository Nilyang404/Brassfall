// Arcadian wilds: centaur raider, harpy, maenad, cyclops herdsman.
import { G, TAU, chain, drape, eyes, fan, finish, group, lathe, limb, lit, newRoot, paint, part } from '../../modelkit.js';
import { HALF, PI, arm, clamp01, ease, leg, mix, stride, wing } from './common.js';

const CENT_TORSO = [[5, 0], [5.4, 4], [7, 11], [7.6, 15], [5.5, 18.5], [2.4, 19.6], [0.01, 20]];
const POT = [[0.01, 0], [3, 0.5], [4.6, 3], [4.4, 6], [2.6, 8], [3.2, 9.4]];
const HARPY_CHEST = [[4.6, 0], [4.4, 3], [5.2, 7], [4.6, 9.6], [2, 11], [0.01, 11.5]];
const SKIRT = [[7.8, -9], [6.8, -4], [5.3, 0], [4.4, 3]];
const MAENAD_TOP = [[4.3, 2.5], [4, 5], [5.2, 9.5], [5.4, 12], [4, 14.4], [1.8, 15.4], [0.01, 15.8]];
const BELLY = [[13, 0], [19, 4], [23, 12], [22, 22], [19, 30], [13, 36], [6, 39], [0.01, 40]];
const BASKET = [[0.01, 0], [4.5, 0.4], [5.6, 3], [5.8, 6]];
const LOCKS = [[-4, -1, 0, 0, 1], [-3, -1, 3.4, -1, 0.7], [-3, -1, -3.4, 1, 0.7], [0, -0.5, 4.4, -1, 0], [0, -0.5, -4.4, 1, 0], [-4.4, 1.5, 2, -0.5, 1], [-4.4, 1.5, -2, 0.5, 1]];

export const ARCADIA = {
  // Stocky chestnut horse body with a bearded, chalk-painted raider and a stone-tipped lance.
  centaur() {
    const root = newRoot(), rear = group(root, -13, 23, 0), body = group(rear, 13, -23, 0);
    const coat = paint('fur', 0xa05c30), sock = paint('fur', 0xeee6d6), mane = paint('fur', 0x3c2c26), hoof = paint('bone', 0x5c5248);
    const skin = paint('skin', 0xb47a50), pelt = paint('fur', 0x5e4838), chalk = paint('linen', 0xf2ecde), wood = paint('wood', 0xffffff);
    const stone = paint('rock', 0xb4b4bc), verd = paint('steel', 0x4f9a82), bronze = paint('bronze', 0xffffff), strap = paint('leather', 0xc8a078);
    const horseLeg = (parent, x, side) => {
      const l = limb(parent, [x, 22, side * 6], { mat: coat, len: 10, r: 3.3 }, { mat: sock, len: 9, r: 1.9 });
      part(l.end, G.taper, hoof, [0.4, -1.4, 0], [2.7, 3, 2.5]);
      return l;
    };
    const hind = [-1, 1].map(side => horseLeg(root, -13, side));
    const fore = [-1, 1].map(side => horseLeg(body, 12, side));
    part(body, G.capsule, coat, [0, 30, 0], [9, 10, 9.6], [0, 0, HALF]);
    part(body, G.sphere, coat, [13, 30.5, 0], [8, 10, 9.4]);
    part(body, G.sphere, coat, [-13, 31, 0], [9.6, 10, 10]);
    part(body, G.torus, strap, [8, 30, 0], [9.9, 9.9, 9.9], [0, HALF, 0]);
    part(body, G.slab, strap, [-5, 39.2, 0], [15, 1.6, 17]);
    part(body, lathe('centPot', POT), verd, [-4, 39, 6], 1, [0.5, 0, 0]);
    part(body, lathe('centPot', POT), verd, [-10, 39, -5], 0.9, [-0.6, 0.4, 0]);
    part(body, lathe('centPot', POT), bronze, [-12, 36, 8], 0.75, [1, 0, 0.3]);
    part(body, G.plate, bronze, [-13, 31, -10.6], 7, [HALF, 0, 0]);
    part(body, G.sphere, verd, [-13, 31, -11.6], [2.2, 2.2, 1.2]);
    const tail = chain(body, [-22, 35, 0], 4, 6, 2.4, 1.3, mane);
    tail.root.rotation.y = PI;
    const torso = group(body, 15, 37, 0);
    part(torso, G.sphere, coat, [-1, 0, 0], [7, 6, 7.6]);
    part(torso, lathe('centTorso', CENT_TORSO), skin, [0, 0, 0], [1, 1, 1.25]);
    part(torso, G.ring, strap, [0, 2.4, 0], [5.6, 6.8, 5], [HALF, 0, 0]);
    part(torso, G.sphere, pelt, [-2, 16.6, 1.5], [7.6, 4.6, 10.8]);
    part(torso, drape('centPelt', 15, 17, 0.2, 0.25, 1.4), pelt, [-6.6, 17, 0], 1);
    part(torso, G.blade, chalk, [7.5, 11.5, 0], [4, 1.1, 1.6], [0, HALF, HALF]);
    for (const side of [-1, 1]) part(torso, G.blade, chalk, [7, 13.5, side * 3.4], [2.6, 0.9, 1.6], [side * 0.6, HALF, 0]);
    const head = group(torso, 1, 20.6, 0);
    part(head, G.sphere, skin, [0, 3, 0], [4.3, 4.7, 4.1]);
    part(head, G.dome, mane, [-0.8, 3.6, 0], [4.7, 4.8, 4.7], [0, 0, 0.45]);
    part(head, G.sphere, mane, [-3.4, 1, 0], [3, 5, 4.4]);
    part(head, G.cone, mane, [2.8, -1.6, 0], [3, 6, 3.2], [0, 0, PI + 0.2]);
    part(head, G.box, chalk, [3.9, 3.9, 0], [0.9, 1.1, 5.6]);
    part(head, G.box, chalk, [4.1, 2, 0], [0.8, 3, 1.1]);
    eyes(head, [4, 3.9, 0], 0x1c140e, 0.65, 1.6);
    const arms = [-1, 1].map(side => {
      const a = arm(torso, [0, 16, side * 9.4], skin, 9, 2.4);
      part(a.joint, G.taper, strap, [0, -5.4, 0], [2.5, 5, 2.5], [PI, 0, 0]);
      a.root.rotation.x = -side * 0.2;
      return a;
    });
    const lance = group(arms[1].end, 0, -1.5, 0);
    part(lance, G.cyl, wood, [8, 0, 0], [0.95, 54, 0.95], [0, 0, HALF]);
    part(lance, G.wedge, stone, [39.5, 0, 0], [2.6, 10, 2.6], [0, 0, -HALF]);
    part(lance, G.torus, strap, [34, 0, 0], 1.7, [0, HALF, 0]);
    part(lance, G.torus, strap, [32.4, 0, 0], 1.5, [0, HALF, 0]);
    let wind = 0, charge = 0, rest = 0, hit = 0;
    return finish(root, [coat, skin], (e, rig) => {
      const t = e.anim, s = e.state;
      wind = ease(wind, s === 'wind'); charge = ease(charge, s === 'charge'); rest = ease(rest, s === 'rest'); hit = ease(hit, s === 'windup', 0.3);
      const move = Math.max(rig.move, charge), gait = t * (9 + charge * 7);
      for (let i = 0; i < 2; i++) {
        const pf = gait + i * PI, ph = gait + (1 - i) * PI + charge * 0.8;
        fore[i].root.rotation.z = Math.sin(pf) * move * 0.7 + wind * (0.9 + Math.sin(t * 13 + i * PI) * 0.5);
        fore[i].joint.rotation.z = -Math.max(0, Math.cos(pf)) * move - wind * (1 + Math.cos(t * 13 + i * PI) * 0.4);
        hind[i].root.rotation.z = Math.sin(ph) * move * 0.7 - wind * 0.25;
        hind[i].joint.rotation.z = -Math.max(0, Math.cos(ph)) * 0.8 * move;
      }
      rear.rotation.z = wind * 0.5 - rest * 0.04;
      body.position.y = -23 + Math.abs(Math.cos(gait)) * 2 * move + Math.sin(t * 2) * 0.3;
      torso.rotation.z = -0.04 - charge * 0.45 - wind * 0.3 + hit * 0.2 - rest * 0.5;
      head.rotation.z = -rest * 0.5 + charge * 0.3;
      head.rotation.y = Math.sin(t * 1.1) * 0.3 * (1 - charge) + Math.sin(t * 9) * 0.15 * rest;
      const up = 0.5 + charge * 0.5 + hit * 0.2, bend = 1 - charge * 0.3;
      arms[1].root.rotation.z = up - bend + 0.3;
      arms[1].joint.rotation.z = bend;
      lance.position.x = -hit * 9;
      lance.rotation.z = -(arms[1].root.rotation.z + bend) - torso.rotation.z - rear.rotation.z + 0.45 * (1 - charge) * (1 - hit) - rest * 0.8;
      arms[0].root.rotation.z = 0.2 + Math.sin(gait) * 0.3 * move + wind * 1.6;
      arms[0].joint.rotation.z = 0.5 + wind * 0.6;
      tail.joints[0].rotation.z = -1.15 + charge * 0.9 + Math.sin(t * 3) * 0.1;
      for (let i = 1; i < 4; i++) { tail.joints[i].rotation.z = -0.12 * (1 - charge); tail.joints[i].rotation.y = Math.sin(t * 5 + i) * 0.2; }
    });
  },

  // Gaunt crone fused with a vulture: wings for arms, huge talons, a mouth split too wide.
  harpy() {
    const root = newRoot(), fly = group(root, 0, 42, 0), body = group(fly);
    const feather = paint('feather', 0x80705c), dark = paint('feather', 0x4c4238), skin = paint('skin', 0xb0a692), claw = paint('bone', 0x3c3632);
    const down = paint('fur', 0xb4a892), tunic = paint('cloth', 0xb8582e), band = paint('cloth', 0x3f7a5a), tooth = paint('bone', 0xf4eedc);
    part(body, G.sphere, feather, [-0.5, 0, 0], [6, 7, 6.4]);
    part(body, G.sphere, down, [2.4, -0.6, 0], [4.6, 5.6, 5]);
    part(body, lathe('harpyChest', HARPY_CHEST), skin, [0, 3, 0], [1, 1, 1.1]);
    part(body, drape('harpyTunic', 8.6, 12, -0.1, 0.2), tunic, [4.9, 12.6, 0], 1);
    part(body, G.ring, band, [0.6, 12.6, 0], [4, 4.6, 4], [HALF, 0.25, 0]);
    part(body, G.cyl, skin, [0.8, 15, 0], [1.7, 4, 1.7]);
    const head = group(body, 1.5, 18, 0);
    part(head, G.sphere, skin, [0, 0.4, 0], [3.8, 4.2, 3.6]);
    part(head, G.sphere, down, [-2.6, 0, 0], [2.4, 3.6, 3.3]);
    part(head, G.ring, band, [-0.3, 2.3, 0], [3.5, 3.4, 3.5], [HALF, 0.2, 0]);
    part(head, G.cone, tooth, [4.5, 0.2, 0], [1.2, 3.6, 1.2], [0, 0, -HALF - 0.6]);
    part(head, G.box, lit(0x3a0c0c), [3, -2, 0], [1.8, 1.4, 5.4]);
    for (let i = 0; i < 5; i++) part(head, G.wedge, tooth, [3.9, -1.9, (i - 2) * 1.1], [0.45, 1.2, 0.45], [PI, 0, 0]);
    const jaw = part(head, G.box, skin, [2.2, -3.4, 0], [3.6, 1.4, 5]);
    eyes(head, [3.5, 1.2, 0], 0xe8d86a, 0.7, 1.7);
    const wings = [-1, 1].map(side => wing(body, [-0.5, 11.4, side * 4.6], side, { mat: dark, cover: feather, bone: feather, span: 12, nIn: 4, lenIn: 13, nOut: 5, lenOut: 21, width: 4.6 }));
    const tailBase = group(body, -4, -2, 0);
    tailBase.rotation.z = PI + 0.95;
    const tail = fan(tailBase, [0, 0, 0], dark, 5, 13, 4.4, 1, 0.1);
    tail.root.rotation.set(HALF, 0, -0.5);
    const legs = [-1, 1].map(side => {
      const l = limb(body, [0.5, -4, side * 3.2], { mat: down, len: 5, r: 2.5 }, { mat: skin, len: 7, r: 1.1 });
      for (let i = -1; i <= 1; i++) part(l.end, G.cone, claw, [2.6, -0.9, i * 1.9], [0.95, 5.4, 0.95], [0, i * -0.35, -HALF - 0.45]);
      part(l.end, G.cone, claw, [-1.8, -0.8, 0], [0.9, 3.6, 0.9], [0, 0, HALF + 0.4]);
      part(l.end, G.sphere, skin, [0, -0.2, 0], 1.6);
      return l;
    });
    let wind = 0, charge = 0, rest = 0;
    return finish(root, [feather, dark, skin], (e, rig) => {
      const t = e.anim, s = e.state;
      wind = ease(wind, s === 'wind'); charge = ease(charge, s === 'charge', 0.3); rest = ease(rest, s === 'rest');
      fly.position.y = mix(mix(42 + Math.sin(t * 2.4) * 2.5 + wind * 8, 16, charge), 17.5, rest);
      const pitch = mix(mix(-0.45 - rig.move * 0.2 + wind * 0.55, -1.25, charge), -0.12, rest);
      body.rotation.z = pitch;
      body.rotation.x = Math.sin(t * 1.2) * 0.12 * (1 - rest);
      const beat = Math.sin(t * (9 + wind * 5)), amp = 0.6 * (1 - charge) * (1 - rest);
      wings.forEach((w, i) => {
        const side = i ? 1 : -1;
        w.flap.rotation.x = -side * (0.12 + beat * amp + wind * 0.45 + charge * 0.15 - rest * 0.75);
        w.plane.rotation.z = charge * 0.95 + rest * 0.9;
        w.hand.rotation.z = 0.15 - beat * 0.25 * amp + charge * 0.3 + rest * 0.9;
      });
      head.rotation.z = -pitch * 0.8;
      head.rotation.y = Math.sin(t * 1.7) * 0.25 * (1 - charge);
      jaw.position.y = -3.4 - (wind + charge) * 1.2 - Math.max(0, Math.sin(t * 3)) * 0.3;
      legs.forEach((l, i) => {
        l.root.rotation.z = mix(0.35 + wind * 0.9 + charge * 1.5 + Math.sin(t * 2.4 + i) * 0.08, -pitch, rest);
        l.joint.rotation.z = -0.7 * (1 - rest) + wind * 0.4 + charge * 0.5;
      });
      tail.root.scale.y = 1 + wind * 0.5 - charge * 0.4;
    });
  },

  // Frenzied dancer of Dionysus: torn chiton, fawn skin, thyrsus and tambourine.
  maenad() {
    const root = newRoot(), spin = group(root), body = group(spin);
    const skin = paint('skin', 0xcc946c), chiton = paint('linen', 0xe6dcc8), stain = paint('skin', 0x70367a), hair = paint('fur', 0x2c2832);
    const ivy = paint('cloth', 0x4c7432), fawn = paint('fur', 0xb48c5e), wood = paint('wood', 0xffffff), gold = paint('brass', 0xffffff), drum = paint('linen', 0xcaaa7a);
    const legs = [-1, 1].map(side => leg(spin, [0, 21.5, side * 3.2], skin, 9.5, 2.3, stain));
    const torso = group(body, 0, 21, 0);
    const skirt = part(torso, lathe('maenadSkirt', SKIRT), chiton, [0, 0, 0], [1, 1, 1.1]);
    part(torso, drape('maenadRag', 6, 14, 0.1, 0.4), chiton, [-4.6, 1, 2], 1);
    part(torso, drape('maenadRag2', 5, 13, -0.08, 0.3), chiton, [4.4, 1, -2.6], 1);
    part(torso, lathe('maenadTop', MAENAD_TOP), chiton, [0, 0, 0], [1, 1, 1.15]);
    part(torso, G.ring, ivy, [0, 4.2, 0], [4.3, 4.9, 4], [HALF, 0, 0]);
    part(torso, G.ring, fawn, [0, 9.6, 0], [5.6, 7.4, 5.6], [1.2, 0, 0.5]);
    part(torso, drape('maenadFawn', 9, 13, 0.18, 0.2, 1), fawn, [-4.8, 14, 1.6], 1);
    part(torso, G.sphere, fawn, [0.6, 15.4, 6.4], [2.6, 2, 2]);
    part(torso, G.cone, fawn, [0.6, 17, 6.6], [0.7, 2.4, 0.7]);
    for (const side of [-1, 1]) part(torso, G.sphere, skin, [0, 13.6, side * 5.6], 2.1);
    const head = group(torso, 0.5, 19.6, 0);
    part(head, G.sphere, skin, [0, 0, 0], [3.7, 4.1, 3.6]);
    part(head, G.sphere, hair, [-1.3, 1.2, 0], [4.6, 4.6, 5.2]);
    eyes(head, [3.3, 0.5, 0], 0xffffff, 0.8, 1.5);
    const locks = LOCKS.map(([x, y, z, rx, rz]) => {
      const g = group(head, x, y, z);
      part(g, G.cone, hair, [0, -4.6, 0], [1.8, 9.4, 1.8], [PI, 0, 0]);
      return { g, rx, rz };
    });
    for (let i = 0; i < 5; i++) {
      const a = i * 1.3 + 0.4;
      part(head, G.blade, ivy, [-1.4 + Math.cos(a) * 4.4, 3.4 + (i % 2), Math.sin(a) * 5], [1.9, 1.4, 3], [0.4, -a, 0.5]);
    }
    const arms = [-1, 1].map(side => arm(torso, [0, 13.2, side * 6.4], skin, 7.6, 1.7, stain));
    const staff = group(arms[1].end, 0, -1.5, 0);
    part(staff, G.cyl, wood, [0, 8, 0], [0.85, 46, 0.85]);
    part(staff, G.gem, gold, [0, 33.6, 0], [2.7, 4.4, 2.7]);
    part(staff, G.blade, ivy, [1.6, 29.6, 0], [2.2, 1.4, 3], [0, 0, -0.6]);
    part(staff, G.blade, ivy, [-1.6, 28.6, 0], [2.2, 1.4, 3], [0, 0, 0.6 + PI]);
    const tam = group(arms[0].end, 0, -2.5, 0);
    part(tam, G.plate, drum, [0, -4.4, 0], [5, 7, 5], [0, 0, HALF]);
    part(tam, G.torus, wood, [0, -4.4, 0], 5.2, [0, HALF, 0]);
    for (let i = 0; i < 6; i++) part(tam, G.sphere, gold, [0, -4.4 + Math.sin(i * TAU / 6) * 5.3, Math.cos(i * TAU / 6) * 5.3], 0.9);
    let cast = 0, turn = 0;
    return finish(root, [chiton, skin], (e, rig) => {
      const t = e.anim, gait = t * 9, sw = Math.sin(gait) * rig.move;
      cast = ease(cast, e.state === 'cast', 0.18);
      turn = cast > 0.02 ? (turn + cast * 0.2) % TAU : turn * 0.8; // whirling dance
      spin.rotation.y = turn;
      stride(legs, gait, Math.max(rig.move, cast * 0.5), 0.6, 0.8);
      body.position.y = Math.abs(Math.cos(gait)) * 1.3 * Math.max(rig.move, cast) + Math.sin(t * 2.6) * 0.4;
      body.rotation.x = Math.sin(t * 2.1) * 0.08;
      torso.rotation.z = -0.05 + cast * 0.22 + Math.sin(t * 2.6) * 0.03;
      head.rotation.z = cast * 0.45;
      head.rotation.y = Math.sin(t * 1.6) * 0.3 * (1 - cast);
      skirt.scale.set(1 + cast * 0.3, 1 - cast * 0.12, 1.1 + cast * 0.3);
      arms[0].root.rotation.z = 2.5 + cast * 0.4 + Math.sin(t * 2.6) * 0.1;
      arms[0].root.rotation.x = 0.35;
      arms[0].joint.rotation.z = 0.5 - cast * 0.3;
      tam.rotation.x = Math.sin(t * 22) * (0.12 + cast * 0.3);
      arms[1].root.rotation.z = 0.6 - sw * 0.3 + cast * 2;
      arms[1].root.rotation.x = -0.25 - cast * 0.3;
      arms[1].joint.rotation.z = 0.7 - cast * 0.5;
      staff.rotation.z = -(arms[1].root.rotation.z + arms[1].joint.rotation.z) - torso.rotation.z + 0.1 - cast * 0.4;
      for (let i = 0; i < locks.length; i++) {
        const l = locks[i], f = cast * 1.1 + Math.sin(t * 3 + i) * 0.12;
        l.g.rotation.x = l.rx * f; l.g.rotation.z = -l.rz * f;
      }
    });
  },

  // Fat one-eyed giant in stitched sheepskins with an uprooted pine for a club.
  cyclops() {
    const root = newRoot(), body = group(root);
    const skin = paint('skin', 0x9c937f), moss = paint('cloth', 0x4e6440), fleece = paint('fur', 0xdad1ba), hide = paint('leather', 0xb87c4c);
    const bone = paint('bone', 0xf2ead2), wood = paint('wood', 0xffffff), pine = paint('cloth', 0x2f6040), rock = paint('rock', 0xaaa69c), wicker = paint('wood', 0xe0b874);
    const legs = [-1, 1].map(side => leg(root, [0, 26, side * 11], skin, 9.5, 6.6));
    const torso = group(body, 0, 24, 0);
    part(torso, lathe('cycBelly', BELLY), skin, [0, 0, 0], [1.05, 1, 1.12]);
    part(torso, G.sphere, skin, [8, 12, 0], [17, 14, 20]);
    part(torso, drape('cycApron', 30, 23, -0.03, 0.1, 1.6), hide, [26.4, 9, 0], 1);
    part(torso, drape('cycBack', 34, 30, 0.04, 0.1, 1.8), fleece, [-21, 27, 0], 1);
    part(torso, G.sphere, fleece, [-3, 30, 0], [17, 7, 23.5]);
    part(torso, G.sphere, hide, [14, 27, 7], [8, 8, 13]);
    part(torso, G.sphere, fleece, [14, 26, -9], [8, 7, 10]);
    part(torso, G.torus, hide, [1, 9.5, 0], [24.4, 25.6, 16], [HALF, 0, 0]);
    part(torso, G.cyl, hide, [10, 20, 0], [1.4, 30, 1.4], [0.9, 0, 0.5]);
    for (const [x, z] of [[24, -9], [21, -15]]) {
      const sk = group(torso, x, 4, z);
      part(sk, G.sphere, bone, [0, 0, 0], [3.2, 3.4, 3]);
      part(sk, G.box, bone, [1, -3.4, 0], [2.4, 4, 2.2]);
      for (const side of [-1, 1]) part(sk, G.arc, bone, [-0.5, 1, side * 3], 2.4, [0, HALF, 0]);
    }
    const basket = group(torso, 21, 0, 15);
    part(basket, lathe('cycBasket', BASKET), wicker, [0, 0, 0]);
    part(basket, G.arc, wicker, [0, 5.6, 0], [5.6, 6, 5.6]);
    part(basket, G.cyl, bone, [0, 5.4, 0], [3.4, 2.6, 3.4]);
    for (const [x, y, z, s] of [[-14, 33, 12, 5], [-18, 14, -8, 5]]) part(torso, G.sphere, moss, [x, y, z], [s, s * 0.5, s]);
    const head = group(torso, 8, 46, 0);
    head.scale.setScalar(1.18);
    part(head, G.sphere, skin, [0, 0, 0], [11, 11.5, 11]);
    const jaw = part(head, G.box, skin, [5, -6.5, 0], [11, 6, 13.5]);
    for (const side of [-1, 1]) {
      part(head, G.cone, bone, [10, -3.6, side * 4.8], [1.7, 5.4, 1.7], [0, 0, 0.15]);
      part(head, G.sphere, skin, [-1, 0, side * 11], [2.6, 3.6, 1.8]);
    }
    part(head, G.sphere, moss, [-5, 8.6, 3], [4.6, 1.8, 4.6]);
    part(head, G.sphere, bone, [8.6, 3, 0], 4.8);
    const iris = part(head, G.sphere, lit(0xe0a23a), [12, 3, 0], [1.8, 3, 3]);
    part(head, G.sphere, lit(0x140c08), [13.3, 3, 0], [0.9, 1.5, 1.5]);
    const lid = part(head, G.dome, skin, [8.6, 3, 0], 5.3);
    const arms = [-1, 1].map(side => {
      const a = arm(torso, [0, 31, side * 24], skin, 13, 6);
      a.root.rotation.x = -side * 0.25;
      return a;
    });
    part(arms[1].joint, G.sphere, moss, [-1, -5, 4.8], [3, 4, 1.4]);
    const tree = group(arms[1].end, 0, -4, 0);
    part(tree, G.taper, wood, [0, 20, 0], [3.6, 66, 3.6]);
    for (const [a, b] of [[0.6, 0], [-0.5, 0.5], [0, -0.7]]) part(tree, G.taper, wood, [a * 4, -14, b * 6], [1.5, 7, 1.5], [b, 0, PI - a]);
    [[40, 13], [48, 11], [56, 8]].forEach(([y, r]) => part(tree, G.cone, pine, [0, y, 0], [r, 15, r]));
    const boulder = group(arms[0].end, 0, -11, 0);
    part(boulder, G.gem, rock, [0, 0, 0], [10, 9, 10]);
    part(boulder, G.sphere, rock, [4, 4, 3], 5);
    part(boulder, G.sphere, rock, [-4, -2, -4], 5.6);
    let aim = 0, smash = 0;
    return finish(root, [skin], (e, rig) => {
      const t = e.anim, gait = t * 5, sw = Math.sin(gait) * rig.move, s = e.state;
      aim = ease(aim, s === 'aim', 0.2); smash = ease(smash, s === 'windup', 0.25);
      const fling = s === 'aim' ? clamp01(1 - e.st / 0.18) : 0;
      stride(legs, gait, rig.move, 0.5, 0.6);
      body.position.y = Math.abs(Math.cos(gait)) * 2 * rig.move;
      body.rotation.x = Math.sin(gait) * 0.07 * rig.move;
      torso.rotation.z = -0.03 + aim * (0.2 - fling * 0.4) + smash * 0.22;
      torso.scale.y = 1 + Math.sin(t * 1.6) * 0.015;
      head.rotation.y = Math.sin(t * 0.8) * 0.3 * (1 - aim - smash);
      head.rotation.z = aim * 0.2 + smash * 0.2;
      jaw.position.y = -6.5 - (aim + smash) * 1.6;
      const blink = (t % 3.4) < 0.14 ? 1 : 0;
      lid.rotation.z = blink ? -1.1 : 0.45 + (aim + smash) * 0.25;
      iris.scale.y = iris.scale.z = 3 + (aim + smash) * 0.6;
      const az = mix(0.95 + sw * 0.1, 2.9, smash), aj = mix(1.75, 0.3, smash);
      arms[1].root.rotation.z = az; arms[1].joint.rotation.z = aj;
      arms[1].root.rotation.x = -0.25 - 0.5 * (1 - smash);
      tree.rotation.z = mix(1.05 + Math.sin(t * 1.6) * 0.03, 0.75, smash) - az - aj - torso.rotation.z;
      arms[0].root.rotation.z = mix(0.15 - sw * 0.4, 3.0 - fling * 1.5, aim) + smash * 2.6;
      arms[0].joint.rotation.z = 0.3 + smash * 0.2;
      boulder.visible = s === 'aim' && fling < 0.9;
    });
  },
};
