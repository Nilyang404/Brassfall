// Olympus heavies: the bronze fire bull and the walking marble colossus.
import { G, chain, drape, eyes, finish, group, limb, lit, newRoot, paint, part } from '../../modelkit.js';
import { PI, biped, curls, face, hold, poser, skirt, stride, trunk, tube } from './common.js';

// [lSh, lEl, lOut, rSh, rEl, rOut, lean, twist, spearPitch, stomp]
const COLOSSUS = {
  idle: [0.75, 1.0, 0.1, 0.25, 0.6, 0.2, 0, 0, 0, 0],
  aim: [0.9, 0.6, 0.2, 2.75, 0.5, 0.15, 0.16, 0.35, -1.35, 0],
  windup: [1.2, 0.5, 0.7, 1.2, 0.6, 0.7, 0.14, 0, -0.5, 1],
};

export const MODELS = {
  // Hephaestus' fire-breathing bronze bull: a belly full of coals, glowing seams, flame vents down the spine.
  khalkotauros() {
    const root = newRoot(), body = group(root), bulk = group(body, 0, 5, 0);
    const hull = paint('bronze', 0xd09a7c), pale = paint('steel', 0xc9c0b4), trim = paint('bronze', 0xf2d9a0), gold = paint('gold', 0xffffff);
    const iron = paint('iron', 0x8a8494), blue = paint('steel', 0x5a8ab8), fire = lit(0xff7a2a), hoofMat = lit(0xff5a2a), soot = lit(0x1a0f0a);
    const legs = [];
    for (const [x, front] of [[17, 1], [-19, 0]]) for (const s of [-1, 1]) {
      const l = limb(body, [x, 36, s * 11], { mat: pale, len: 16.5, r: front ? 7.4 : 8 }, { mat: pale, len: 14, r: 5.4 });
      part(l.root, G.plate, blue, [0, -2, s * 7], [7.5, 7.5, 7.5], [PI / 2, 0, 0]);
      part(l.root, G.torus, trim, [0, -2, s * 7.4], 7.6);
      part(l.joint, G.torus, trim, [0, 0, 0], 6, [PI / 2, 0, 0]);
      part(l.end, G.cyl, trim, [0, 0.6, 0], [5.8, 2.4, 5.8]);
      part(l.end, G.taper, hoofMat, [0.8, -3, 0], [6.6, 4.6, 6.6]);
      legs.push({ l, phase: (front ? 0 : PI) + (s > 0 ? 0 : PI), front });
    }
    // barrel body in three plated sections with firelight in the seams
    part(bulk, G.sphere, hull, [15, 37, 0], [19, 19.5, 17.5]);
    part(bulk, G.cyl, hull, [-2, 35, 0], [16.6, 22, 16.6], [0, 0, PI / 2]);
    part(bulk, G.sphere, hull, [-18, 35, 0], [17, 17.5, 16.5]);
    const seams = [7, -11].map(x => part(bulk, G.cyl, fire, [x, 35.4, 0], [17.4, 3.4, 17.4], [0, 0, PI / 2]));
    for (const x of [9.6, 4.4, -8.4, -13.6]) {
      part(bulk, G.torus, trim, [x, 35.4, 0], 17.6, [0, PI / 2, 0]);
      for (let i = -2; i <= 2; i++) part(bulk, G.sphere, gold, [x, 35.4 + Math.cos(i * 0.55) * 18, Math.sin(i * 0.55) * 18], 1.5);
    }
    for (const s of [-1, 1]) part(bulk, G.dome, hull, [17, 45, s * 8], [13, 11, 10], [s * 0.5, 0, -0.2]);
    const vents = [14, 6, -3, -12, -21].map((x, i) => {
      part(bulk, G.cyl, hull, [x, 53.5 - Math.abs(i - 1.5) * 1.1, 0], [3.2, 7, 3.2], [0, 0, (i - 2) * -0.1]);
      part(bulk, G.torus, trim, [x - (i - 2) * 0.3, 57 - Math.abs(i - 1.5) * 1.1, 0], 3.4, [PI / 2, 0, 0]);
      return part(bulk, G.cyl, fire, [x - (i - 2) * 0.35, 57.3 - Math.abs(i - 1.5) * 1.1, 0], [2.5, 0.8, 2.5]);
    });
    // caged fire-pot slung under the belly
    const firepot = part(bulk, G.sphere, fire, [-2, 19, 0], [9.4, 8.2, 9.4]);
    for (let i = 0; i < 4; i++) part(bulk, G.torus, iron, [-2, 19, 0], [10.2, 9, 10.2], [0, (i / 4) * PI, 0]);
    part(bulk, G.torus, iron, [-2, 19, 0], 10.2, [PI / 2, 0, 0]);
    part(bulk, G.dome, iron, [-2, 15, 0], [9, 6, 9], [PI, 0, 0]);
    // neck, broken golden yoke, head
    part(bulk, G.sphere, pale, [29, 39, 0], [11, 12.5, 11.5]);
    part(bulk, G.ring, gold, [25.5, 39.5, 0], [14.5, 15.5, 14], [0, PI / 2, 0.15]);
    part(bulk, G.box, gold, [25, 53, 5], [5, 4, 16], [0.25, 0, 0]);
    const chainLink = group(bulk, 25, 51, 13.5);
    for (let i = 0; i < 3; i++) part(chainLink, G.torus, gold, [0, -2 - i * 3.2, 0], 2, [0, i % 2 ? PI / 2 : 0, 0]);
    const head = group(bulk, 36, 37, 0);
    head.scale.setScalar(1.3);
    part(head, G.box, pale, [6, -1, 0], [17, 15, 15]);
    part(head, G.box, pale, [15, -6.5, 0], [12, 9, 9.5]);
    part(head, G.box, soot, [20.8, -7, 0], [1.2, 4.4, 7.4]);
    const nostrils = [-1, 1].map(s => part(head, G.sphere, fire, [21.2, -6.6, s * 2.3], 1.8));
    part(head, G.dome, trim, [6, 4.6, 0], [9.5, 5, 8.4], [0, 0, -0.25]);
    part(head, G.slab, trim, [13.5, 0.5, 0], [10, 2.4, 6], [0, 0, -0.75]);
    part(head, G.torus, trim, [17, -6.5, 0], [5.6, 5.4, 5.6], [0, PI / 2, 0]);
    part(bulk, G.sphere, hull, [10, 49, 0], [12, 8, 11]);
    const look = eyes(head, [11.4, 1.2, 0], 0xff8a2a, 2, 6.9);
    for (const s of [-1, 1]) {
      part(head, tube(`c3bullHorn${s}`, [[0, 0, 0], [-1, 3, s * 6], [0, 8, s * 10], [4, 13, s * 9.5]], [2.9, 2.4, 1.5, 0.3]), trim, [3, 4, s * 6]);
      part(head, G.torus, gold, [2.8, 4.8, s * 7.5], 3.9, [0.3 * s, 0, 0]);
      part(head, G.blade, pale, [-1, 1, s * 9.5], [3, 2.4, 14], [0, 0, 0.3]);
    }
    const tail = chain(bulk, [-33, 42, 0], 4, 7, 1.9, 1.2, pale);
    tail.root.rotation.y = PI;
    part(tail.tip, G.cone, iron, [3, 0, 0], [2.8, 9, 2.8], [0, 0, PI / 2]);
    return finish(root, [hull, pale], (e, rig) => {
      const t = e.anim, st = e.state, wind = st === 'wind', charge = st === 'charge', rest = st === 'rest', hit = st === 'windup';
      const rate = charge ? 17 : 7, amp = charge ? 0.85 : 0.5 * rig.move, g = t * rate;
      for (const { l, phase, front } of legs) {
        const s = Math.sin(g + (charge ? (front ? 0 : 2.4) : phase));
        l.root.rotation.z = s * amp + (wind && !front ? 0.25 : 0);
        l.joint.rotation.z = (front ? -1 : 1) * Math.max(0, Math.cos(g + phase)) * amp * (front ? 1.1 : 0.6) - (front ? 0 : 0.15);
      }
      if (wind) { // paw the ground
        legs[1].l.root.rotation.z = 0.5 + Math.sin(t * 13) * 0.45;
        legs[1].l.joint.rotation.z = -0.9 - Math.sin(t * 13) * 0.5;
      }
      body.position.y = Math.abs(Math.sin(g)) * (charge ? 3 : 1.4 * rig.move) - (rest ? 2.5 : 0);
      body.rotation.z = wind ? -0.09 : charge ? -0.06 + Math.sin(g) * 0.05 : hit ? 0.1 : 0;
      const nod = wind ? -0.65 + Math.sin(t * 13) * 0.06 : charge ? -0.5 : rest ? -0.75 + Math.sin(t * 2.4) * 0.1 : hit ? 0.5 : Math.sin(t * 1.4) * 0.07 - 0.05;
      head.rotation.z += (nod - head.rotation.z) * 0.3;
      head.rotation.y = rest ? Math.sin(t * 1.9) * 0.3 : 0;
      const heat = rest ? 0.15 : wind || charge ? 1 : 0.55 + Math.sin(t * 3.4) * 0.12;
      fire.color.setRGB(1, 0.22 + heat * 0.5, heat * heat * 0.3);
      hoofMat.color.setRGB(0.7 + heat * 0.3, 0.2 + heat * 0.25, 0.1);
      seams.forEach(s => s.scale.set(17.1 + heat * 0.6, 3.4, 17.1 + heat * 0.6));
      firepot.scale.set(9.4 + Math.sin(t * 11) * 0.3 * heat, 8.2, 9.4 + Math.cos(t * 9) * 0.3 * heat);
      vents.forEach((v, i) => { v.scale.y = 0.8 + Math.max(0, Math.sin(t * (wind || charge ? 22 : 6) - i * 1.3)) * heat * 5; });
      nostrils.forEach(n => n.scale.setScalar(0.8 + heat * 0.8 + (wind ? Math.sin(t * 30) * 0.4 : 0)));
      look.forEach(m => m.scale.setScalar(1.6 + heat * 0.8));
      tail.joints.forEach((j, i) => { j.rotation.z = i ? 0.35 - (charge ? 0.5 : 0) : 0.5 - (charge ? 0.8 : 0); j.rotation.y = Math.sin(t * (wind ? 12 : 3) + i) * 0.25; });
      chainLink.rotation.x = Math.sin(g * 0.5) * 0.3 * (rig.move + (charge ? 1 : 0));
    });
  },

  // A temple statue that stepped off its pedestal: marble with gold light in the cracks.
  colossus() {
    const root = newRoot();
    const marble = paint('marble', 0xf4f1ea), robe = paint('marble', 0xd6cdbb), gold = paint('gold', 0xffffff), crack = lit(0xffd257);
    const H = 80, h = biped(root, { H, thick: 1.12, thigh: marble, arm: marble }), T = h.torso, R = h.R;
    trunk(T, marble, H * 0.38, H * 0.215);
    for (const s of [-1, 1]) part(T, G.sphere, marble, [H * 0.075, H * 0.275, s * H * 0.085], [H * 0.07, H * 0.062, H * 0.09]);
    // carved himation: wrap, shoulder sash, falls
    const wrap = skirt(T, robe, H * 0.07, H * 0.31, H * 0.2);
    part(T, G.torus, robe, [0, H * 0.06, 0], [H * 0.15, H * 0.2, H * 0.4], [PI / 2, 0, 0]);
    part(T, G.torus, robe, [0, H * 0.2, 0], [H * 0.165, H * 0.235, H * 0.5], [PI / 2 + 0.6, 0, 0]);
    const fall = part(T, drape('c3colFall', H * 0.2, H * 0.52, 0.12, 0.3, 2.4), robe, [-H * 0.11, H * 0.39, -H * 0.13]);
    part(h.arms[0].joint, drape('c3colSleeve', H * 0.1, H * 0.26, 0.1, 0.4, 2), robe, [0, -H * 0.02, -H * 0.03]);
    for (const [x, y, z, w] of [[0.17, -0.08, 0.06, 0.07], [0.12, -0.2, -0.12, 0.05], [-0.14, -0.14, 0.1, 0.06], [0.1, 0.27, -0.14, 0.05]]) {
      part(T, G.slab, gold, [H * x, H * y, H * z], [1.6, H * w, H * w * 1.3], [0, Math.atan2(-z, x), 0.2]);
    }
    const cracks = [
      part(T, G.box, crack, [H * 0.125, H * 0.2, H * 0.03], [1, H * 0.16, 1.5], [0.5, 0, 0]),
      part(T, G.box, crack, [H * 0.13, H * 0.12, H * 0.075], [1, H * 0.08, 1.5], [-0.6, 0, 0]),
      part(T, G.box, crack, [-H * 0.13, H * 0.24, H * 0.04], [1, H * 0.14, 1.5], [0.4, 0, 0]),
      part(T, G.box, crack, [H * 0.185, -H * 0.12, H * 0.05], [1, H * 0.2, 1.8], [0.35, 0.3, 0.1]),
      part(h.legs[1].joint, G.box, crack, [H * 0.05, -H * 0.08, 0], [1, H * 0.12, 1.5], [0.5, 0, 0]),
      part(h.arms[1].root, G.box, crack, [0, -H * 0.07, H * 0.05], [1.5, H * 0.1, 1], [0, 0, 0.5]),
    ];
    const head = h.head;
    face(head, marble, R, 0x2f5fd0);
    part(head, G.box, marble, [R * 0.92, R * 0.68, 0], [R * 0.3, R * 0.42, R * 0.26]);
    for (const s of [-1, 1]) part(head, G.torus, gold, [R * 0.86, R * 0.9, s * R * 0.36], [R * 0.2, R * 0.15, R * 0.2], [0, PI / 2, 0]);
    curls(head, marble, [-R * 0.12, R * 1.0, 0], R * 0.95, 26, R * 0.36, -0.45);
    // stone spear, victory statuette, a chunk of pedestal still on one foot
    const spear = group(h.arms[1].end, 0, -H * 0.02, 0);
    part(spear, G.cyl, robe, [0, H * 0.12, 0], [1.9, H * 1.1, 1.9]);
    part(spear, G.wedge, marble, [0, H * 0.75, 0], [3.8, H * 0.17, 2.2]);
    part(spear, G.cyl, gold, [0, H * 0.655, 0], [2.6, H * 0.05, 2.6]);
    const idol = group(h.arms[0].end, H * 0.01, -H * 0.03, 0);
    part(idol, G.cyl, gold, [0, 0, 0], [3.4, 1.4, 3.4]);
    part(idol, G.cone, gold, [0, 5, 0], [2.6, 9, 2.6]);
    part(idol, G.sphere, gold, [0, 10.6, 0], 1.9);
    const idolWings = [-1, 1].map(s => part(idol, G.blade, gold, [-1.2, 10, s * 4], [2.4, 6.5, 6], [s * 0.9, 0, 0.3]));
    part(h.legs[0].end, G.box, robe, [H * 0.03, -H * 0.01, 0], [H * 0.22, H * 0.085, H * 0.2], [0, 0.3, 0]);
    part(h.legs[0].end, G.box, marble, [-H * 0.06, H * 0.03, -H * 0.05], [H * 0.09, H * 0.07, H * 0.08], [0.3, 0.8, 0.2]);
    const pose = poser(h, 10);
    return finish(root, [marble, robe], (e, rig) => {
      const t = e.anim, cur = pose(COLOSSUS[e.state] || COLOSSUS.idle, 0.16), stomp = cur[9];
      const sw = stride(h, e, rig, 4.2, 0.45);
      h.legs[1].root.rotation.z += stomp * 1.35;
      h.legs[1].joint.rotation.z -= stomp * 1.5;
      h.body.position.y += stomp * 3 + Math.sin(t * 1.4) * 0.5;
      h.arms[0].root.rotation.z += sw * 0.08;
      hold(spear, cur, true, cur[8]);
      hold(idol, cur, false, 0);
      wrap.rotation.z = sw * 0.04 - stomp * 0.1;
      fall.rotation.z = -0.05 - rig.move * 0.12 + sw * 0.05;
      const glow = 0.75 + Math.sin(t * 2.6) * 0.25 + stomp * 0.6;
      crack.color.setRGB(1, 0.55 + glow * 0.3, 0.15 + glow * 0.2);
      cracks.forEach((c, i) => { c.scale.z = (i === 5 ? 1 : 1.5) * (0.7 + glow * 0.5); });
      idolWings.forEach((w, i) => { w.rotation.x = (i ? 1 : -1) * (0.9 + Math.sin(t * 3) * 0.12); });
      head.rotation.y = e.state === 'aim' ? -0.3 : Math.sin(t * 0.6) * 0.2;
    });
  },
};
