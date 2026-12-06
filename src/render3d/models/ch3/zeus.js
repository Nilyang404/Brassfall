// Zeus, king of the gods: storm-cloud beard, azure himation, aegis, the thunderbolt.
import { G, TAU, drape, eyes, fan, finish, ghost, group, lit, newRoot, paint, part } from '../../modelkit.js';
import { PI, biped, curls, face, hold, jag, poser, skirt, stride, trunk } from './common.js';

// [aegisSh, aegisEl, aegisOut, boltSh, boltEl, boltOut, lean, twist, boltPitch, aegisFront]
const POSES = {
  idle: [0.5, 0.9, 0.2, 0.35, 0.5, 0.3, 0, 0, -1.0, 0],
  chase: [0.8, 0.9, 0.1, -0.2, 0.9, 0.35, -0.12, 0, -1.2, 0.3],
  volley: [0.9, 0.8, 0.1, 2.4, 0.9, 0.2, 0.14, 0.4, -1.3, 0.3],
  spiral: [0.4, 0.6, 0.6, 2.9, 0.2, 0.1, 0.05, 0, -1.57, 0],
  slam: [0.6, 0.8, 0.5, 2.95, 0.12, 0.05, 0.16, 0, 0.2, 0],
  nova: [0.1, 0.3, 1.3, 0.1, 0.3, 1.3, 0.2, 0, 0, 0],
  cone: [1.45, 0.3, -0.2, -0.3, 0.9, 0.4, -0.15, -0.35, -0.8, 1],
  beam: [0.6, 1.0, 0.2, 1.5, 0.1, 0, -0.12, -0.3, -1.57, 0.2],
  summon: [2.5, 0.4, 0.3, 0.4, 0.6, 0.3, 0.14, 0, -0.9, 0],
  blink: [1.0, 1.3, 0, 0.8, 1.3, 0, -0.2, 0, -0.4, 1],
  wind: [1.3, 0.9, -0.2, -0.6, 1.2, 0.3, -0.2, 0.2, -1.4, 1],
  charge: [1.3, 0.6, -0.2, 1.3, 0.3, 0, -0.35, 0, -1.57, 1],
  rest: [0.2, 0.5, 0.1, 0.2, 0.4, 0.15, -0.3, 0, -0.3, 0],
};
POSES.rain = POSES.cast = POSES.slam;

export const MODELS = {
  zeus() {
    const root = newRoot(), fly = group(root);
    const skin = paint('marble', 0xeee9e0), hair = paint('fur', 0xe6ecf2), azure = paint('cloth', 0x3a6cc4), gold = paint('gold', 0xffffff), scales = paint('scales', 0xe0aa48);
    const storm = paint('cloth', 0xb4b8d0), bolt = lit(0xcfc4ff), core = lit(0xffffff), eyeMat = lit(0xffffff);
    // storm cloud underfoot
    const puffs = [[0, 0, 15], [14, 8, 10], [-13, 9, 11], [-10, -12, 10], [12, -11, 9], [22, -2, 7], [-22, -1, 7], [0, 17, 8], [1, -19, 8]].map(([x, z, r]) => part(root, G.sphere, storm, [x, r * 0.45, z], [r, r * 0.6, r]));
    const sparks = [0, 1, 2, 3].map(i => part(root, jag(`c3zeusSpark${i % 2}`, 12, 1.6 + (i % 2), 5, 0.8), bolt, [Math.cos(i * 1.7) * 20, 3, Math.sin(i * 1.7) * 17], 1, [0.5 * (i - 1.5), i, 0.4 * (i - 1.5)]));
    const H = 100, h = biped(fly, { H, thick: 1.22, thigh: skin, arm: skin, foot: gold }), T = h.torso, R = h.R * 0.95;
    for (const l of h.legs) {
      part(l.end, G.ring, gold, [0, H * 0.035, 0], [H * 0.058, H * 0.058, H * 0.12], [PI / 2, 0, 0]);
      part(l.end, G.box, skin, [H * 0.06, H * 0.012, 0], [H * 0.11, H * 0.04, H * 0.09]);
    }
    for (const a of h.arms) part(a.joint, G.ring, gold, [0, -H * 0.115, 0], [H * 0.05, H * 0.05, H * 0.14], [PI / 2, 0, 0]);
    trunk(T, skin, H * 0.38, H * 0.24, H * 0.17);
    for (const s of [-1, 1]) {
      part(T, G.sphere, skin, [H * 0.09, H * 0.275, s * H * 0.095], [H * 0.075, H * 0.065, H * 0.1]);
      part(T, G.sphere, skin, [H * 0.105, H * 0.15, s * H * 0.045], [H * 0.04, H * 0.045, H * 0.05]);
    }
    // himation: wrap to the feet, gold border, sash over the left shoulder, fall behind
    const wrap = skirt(T, azure, H * 0.09, H * 0.48, H * 0.225);
    const hem = part(T, G.torus, gold, [0, -H * 0.355, 0], [H * 0.222, H * 0.222, H * 0.4], [PI / 2, 0, 0]);
    part(T, G.torus, azure, [0, H * 0.07, 0], [H * 0.165, H * 0.225, H * 0.5], [PI / 2, 0, 0]);
    part(T, G.torus, azure, [0, H * 0.21, 0], [H * 0.18, H * 0.265, H * 0.62], [PI / 2 + 0.58, 0, 0]);
    part(T, G.torus, gold, [H * 0.012, H * 0.235, 0], [H * 0.178, H * 0.262, H * 0.14], [PI / 2 + 0.58, 0, 0]);
    const fall = part(T, drape('c3zeusFall', H * 0.24, H * 0.72, 0.1, 0.35, 1.6), azure, [-H * 0.13, H * 0.4, -H * 0.15]);
    part(fall, G.box, gold, [-H * 0.075, -H * 0.69, 0], [2.2, H * 0.03, H * 0.31]);
    const sleeve = part(h.arms[0].root, drape('c3zeusSleeve', H * 0.13, H * 0.3, 0.1, 0.4, 1.4), azure, [-H * 0.02, H * 0.02, -H * 0.04]);
    part(T, G.plate, gold, [H * 0.1, H * 0.385, -H * 0.19], H * 0.06, [-0.5, 0, 1.0]);
    part(T, G.dome, gold, [H * 0.115, H * 0.4, -H * 0.2], H * 0.03, [-0.5, 0, -0.6]);
    // head: blank lightning eyes, oak crown, hair and beard like rolling cloud
    const head = h.head;
    face(head, skin, R, null);
    part(head, G.box, skin, [R * 0.94, R * 0.68, 0], [R * 0.3, R * 0.42, R * 0.26]);
    const look = eyes(head, [R * 0.86, R * 0.95, 0], 0xffffff, R * 0.15, R * 0.36);
    for (const s of [-1, 1]) part(head, G.sphere, hair, [R * 0.82, R * 1.18, s * R * 0.4], [R * 0.2, R * 0.13, R * 0.34], [s * 0.3, 0, 0]);
    const locks = curls(head, hair, [-R * 0.15, R * 0.95, 0], R * 1.0, 26, R * 0.42, -0.75);
    for (const [x, y, z, r] of [[-1.2, -0.3, 0.7, 0.55], [-1.3, -0.4, -0.7, 0.55], [-1.5, -1.0, 0, 0.6], [-1.3, -1.6, 0.6, 0.45], [-1.3, -1.7, -0.5, 0.45]]) locks.push(part(head, G.sphere, hair, [R * x, R * y, R * z], R * r));
    const beard = group(head, R * 0.55, R * 0.3, 0);
    const tufts = [[0.2, 0, 0, 0.55], [0.1, -0.1, 0.55, 0.5], [0.1, -0.1, -0.55, 0.5], [0.35, -0.6, 0.3, 0.52], [0.35, -0.6, -0.3, 0.52], [0.45, -1.15, 0, 0.5], [0.3, -1.1, 0.55, 0.4], [0.3, -1.1, -0.55, 0.4], [0.5, -1.7, 0.2, 0.4], [0.45, -1.75, -0.3, 0.36], [0.55, -2.2, 0, 0.3], [0.42, 0.22, 0.3, 0.26], [0.42, 0.22, -0.3, 0.26]]
      .map(([x, y, z, r]) => { const m = part(beard, G.sphere, hair, [R * x, R * y, R * z], R * r); m.userData.r = R * r; return m; });
    const crown = group(head, -R * 0.1, R * 1.62, 0);
    part(crown, G.ring, gold, [0, 0, 0], [R * 0.95, R * 0.95, R * 0.7], [PI / 2, 0, 0]);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + 0.3;
      part(crown, G.blade, gold, [Math.cos(a) * R * 1.0, R * 0.42, Math.sin(a) * R * 1.0], [R * 0.3, R * 0.52, R * 1.3], [0, -a + PI / 2, 0]);
    }
    const beardArcs = [0, 1, 2].map(i => part(head, jag('c3zeusBeard', R * 1.6, R * 0.22, 5, 0.45), i ? bolt : core, [R * (0.9 + i * 0.12), R * (-0.9 + i * 0.5), R * (i - 1) * 0.75], 1, [i - 1, 0, 0.5 - i * 0.5]));
    // aegis: scaled gold hide, gorgon face, tassels
    const aegis = group(h.arms[0].end, 0, -H * 0.01, -H * 0.06);
    part(aegis, G.plate, scales, [0, -H * 0.03, 0], [H * 0.16, H * 0.16, H * 0.25], [PI / 2, 0, 0]);
    part(aegis, G.torus, gold, [0, -H * 0.03, -H * 0.006], [H * 0.16, H * 0.25, H * 0.2]);
    const gorgon = group(aegis, 0, -H * 0.02, -H * 0.022);
    const snakes = fan(gorgon, [0, 0, 0], gold, 9, H * 0.105, H * 0.035, TAU * 8 / 9, 0);
    part(gorgon, G.sphere, gold, [0, 0, -H * 0.012], [H * 0.06, H * 0.068, H * 0.04]);
    for (const s of [-1, 1]) part(gorgon, G.sphere, lit(0x6ad8a0), [s * H * 0.024, H * 0.012, -H * 0.045], H * 0.011);
    part(gorgon, G.box, lit(0x3a2410), [0, -H * 0.03, -H * 0.045], [H * 0.04, H * 0.012, 1]);
    const tassels = [];
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.36;
      tassels.push(part(aegis, G.cone, gold, [Math.sin(a) * H * 0.16, -H * 0.03 - Math.cos(a) * H * 0.25, -H * 0.005], [H * 0.014, H * 0.07, H * 0.014], [0, 0, PI]));
    }
    // golden eagle on the aegis shoulder
    const eagle = group(T, -H * 0.02, H * 0.42, -H * 0.24);
    part(eagle, G.sphere, gold, [0, H * 0.05, 0], [H * 0.045, H * 0.065, H * 0.045], [0, 0, -0.3]);
    const eagleHead = group(eagle, H * 0.02, H * 0.12, 0);
    part(eagleHead, G.sphere, gold, [0, 0, 0], H * 0.032);
    part(eagleHead, G.cone, paint('bronze', 0xffffff), [H * 0.04, -H * 0.006, 0], [H * 0.014, H * 0.04, H * 0.014], [0, 0, -PI / 2 - 0.4]);
    for (const s of [-1, 1]) part(eagleHead, G.sphere, lit(0x1a1410), [H * 0.022, H * 0.008, s * H * 0.022], H * 0.007);
    const eagleWings = [-1, 1].map(s => part(eagle, G.blade, gold, [-H * 0.025, H * 0.04, s * H * 0.045], [H * 0.035, H * 0.085, H * 0.12], [s * 0.25, 0, 0.35]));
    part(eagle, G.blade, gold, [-H * 0.06, -H * 0.01, 0], [H * 0.05, H * 0.025, H * 0.12], [0, 0, 0.7]);
    // the thunderbolt: white core in violet forks, bound with gold
    const hand = group(h.arms[1].end, 0, -H * 0.02, 0), zap = group(hand);
    part(zap, G.octa, core, [0, 0, 0], [2.6, H * 0.4, 2.6]);
    const forks = [];
    for (const s of [-1, 1]) {
      forks.push(part(zap, G.octa, bolt, [1.5, s * H * 0.2, 0], [4.2, H * 0.15, 3], [0, 0, s * 0.2]));
      forks.push(part(zap, G.octa, bolt, [-1.8, s * H * 0.31, 0.6], [3.6, H * 0.13, 2.6], [0, 0, -s * 0.28]));
      forks.push(part(zap, G.wedge, core, [0.6, s * H * 0.41, 0], [3, H * 0.13, 3], [s > 0 ? 0 : PI, 0, s * 0.1]));
      part(hand, G.cyl, gold, [0, s * H * 0.055, 0], [3.4, H * 0.025, 3.4]);
    }
    part(hand, G.cyl, paint('wood', 0xffffff), [0, 0, 0], [2.6, H * 0.09, 2.6]);
    const glow = part(zap, G.sphere, ghost(0xb8a8ff, 0.14), [0, 0, 0], [6, H * 0.46, 6]);
    glow.castShadow = false;
    const arcs = [0, 1, 2].map(i => part(zap, jag('c3zeusArc', H * 0.3, 2.6, 6, 0.6), i === 1 ? core : bolt, [0, -H * 0.15, 0]));
    const pose = poser(h, 10);
    return finish(root, [skin, azure, hair], (e, rig) => {
      const t = e.anim, st = e.state, ph = Math.min(3, e.phase || 0), fury = ph / 3, cur = pose(POSES[st] || POSES.idle, 0.2);
      const sw = stride(h, e, rig, 5.5, 0.4), high = st === 'slam' || st === 'rain' || st === 'cast';
      fly.position.y = 6 + Math.sin(t * 1.5) * 1.5 + (high ? 5 : 0);
      h.torso.position.y = H * 0.46 + Math.sin(t * (1.8 + ph * 0.5)) * 0.9;
      h.arms[0].root.rotation.z += sw * 0.05;
      hold(hand, cur, true, cur[8] + (st === 'spiral' ? 0 : Math.sin(t * 2) * 0.04));
      hand.rotation.x = st === 'spiral' ? t * 10 : 0;
      aegis.rotation.y = -1.25 * cur[9];
      wrap.rotation.z = sw * 0.03; hem.rotation.z = sw * 0.03;
      fall.rotation.z = -0.05 - rig.move * 0.18 + Math.sin(t * 2.2) * (0.04 + fury * 0.05);
      sleeve.rotation.z = -cur[0] * 0.8;
      // bolt: flickers harder and whiter with every phase, flares when raised or levelled
      const live = high || st === 'beam' || st === 'volley' ? 1 : 0, flick = Math.sin(t * (31 + ph * 9)) * Math.sin(t * 17);
      zap.scale.setScalar(1 + fury * 0.25 + live * 0.25 + flick * 0.05 * (1 + ph));
      zap.rotation.y = t * (3 + ph * 2);
      bolt.color.setRGB(0.81 + fury * 0.19, 0.77 + fury * 0.2 + (flick > 0.5 ? 0.1 : 0), 1);
      glow.scale.set(6 + live * 4 + fury * 3 + flick * 1.5, H * 0.46, 6 + live * 4 + fury * 3 + flick * 1.5);
      forks.forEach((f, i) => { f.rotation.y = Math.sin(t * 23 + i * 2) * 0.5; });
      arcs.forEach((a, i) => { a.visible = Math.sin(t * (19 + i * 7) + i * 2) > 0.5 - fury * 0.6 - live * 0.5; a.rotation.y = t * 9 + i * 2.1; a.rotation.z = 0.25 + i * 0.1; });
      beardArcs.forEach((a, i) => { a.visible = Math.sin(t * (13 + i * 5) + i * 3) > 0.75 - ph * 0.45; });
      look.forEach(m => m.scale.setScalar(R * 0.15 * (1 + fury * 0.7 + (flick > 0.6 ? 0.25 : 0))));
      tufts.forEach((m, i) => { m.scale.setScalar(m.userData.r * (1 + Math.sin(t * 2.4 + i * 1.3) * 0.07)); });
      beard.rotation.x = Math.sin(t * 1.3) * 0.05;
      // storm cloud darkens and crackles
      storm.color.setRGB(0.86 - fury * 0.4, 0.88 - fury * 0.42, 1.0 - fury * 0.28);
      puffs.forEach((p, i) => { p.position.y = p.scale.x * 0.45 + Math.sin(t * 2 + i * 1.4) * 0.8; });
      sparks.forEach((s, i) => { s.visible = Math.sin(t * (11 + i * 3) + i * 4) > 0.8 - ph * 0.4; s.rotation.y = t * 2 + i; });
      tassels.forEach((k, i) => { k.rotation.x = Math.sin(t * 3 + i * 0.6) * 0.2 * (0.4 + rig.move + cur[9]); });
      snakes.root.rotation.z = Math.sin(t * 1.7) * 0.15;
      snakes.feathers.forEach((f, i) => { f.rotation.x = Math.sin(t * 4 + i * 1.3) * 0.25; });
      eagleHead.rotation.y = Math.sin(t * 0.9) * 0.7;
      eagleWings.forEach((w, i) => { w.rotation.x = (i ? 1 : -1) * (0.25 + Math.max(0, Math.sin(t * 1.1)) * (0.2 + live * 0.7 + fury * 0.4)); });
      head.rotation.y = Math.sin(t * 0.6) * 0.15 - cur[7] * 0.6;
      head.rotation.z = high ? 0.2 : 0;
    });
  },
};
