// Olympus rank and file: gilded hollow guard, shield dancer, golden handmaid.
import { G, TAU, drape, eyes, fan, finish, group, lit, newRoot, paint, part } from '../../modelkit.js';
import { PI, biped, face, hold, poser, skirt, stride, trunk } from './common.js';

const CHRYSOS = {
  idle: [0.55, 1.0, 0.1, 0.3, 0.7, 0.15, 0, 0, 0],
  windup: [0.8, 1.0, 0.1, -0.7, 1.9, 0.25, 0.1, 0.45, -1.45],
};

export const MODELS = {
  // Hollow gilded hoplite: white light in the mask and in the hole through the breastplate.
  chrysos() {
    const root = newRoot();
    const gold = paint('gold', 0xfff2d8), dark = paint('leather', 0x5a4a70), cape = paint('cloth', 0xefe9dc), blue = paint('steel', 0x5f86c0);
    const hollow = lit(0x2a2218), glow = lit(0xfff6d8);
    const H = 41, h = biped(root, { H, thigh: dark, shin: gold, arm: dark, fore: gold, hand: gold, foot: dark }), T = h.torso, R = h.R;
    skirt(T, cape, H * 0.03, H * 0.22, H * 0.18);
    skirt(T, gold, H * 0.06, H * 0.14, H * 0.2);
    trunk(T, gold, H * 0.38, H * 0.2);
    part(T, G.torus, blue, [0, H * 0.04, 0], [H * 0.15, H * 0.19, H * 0.3], [PI / 2, 0, 0]);
    part(T, G.cyl, hollow, [H * 0.105, H * 0.25, 0], [H * 0.07, H * 0.05, H * 0.07], [0, 0, PI / 2]);
    const heart = part(T, G.sphere, glow, [H * 0.1, H * 0.25, 0], H * 0.035);
    part(T, G.ring, gold, [H * 0.125, H * 0.25, 0], H * 0.075, [0, PI / 2, 0]);
    for (const s of [-1, 1]) {
      part(T, G.dome, gold, [0, H * 0.33, s * H * 0.2], [H * 0.09, H * 0.085, H * 0.09], [s * 0.35, 0, 0]);
      part(T, G.torus, blue, [0, H * 0.335, s * H * 0.205], H * 0.088, [PI / 2 + s * 0.35, 0, 0]);
      part(h.legs[s < 0 ? 0 : 1].joint, G.sphere, gold, [H * 0.02, 0, 0], H * 0.062);
    }
    const cloak = part(T, drape('c3chrCape', H * 0.4, H * 0.55, 0.16, 0.3), cape, [-H * 0.13, H * 0.37, 0]);
    part(T, G.torus, cape, [-H * 0.02, H * 0.385, 0], [H * 0.1, H * 0.13, H * 0.2], [PI / 2, 0, 0]);
    // Attic helmet, blank mask, sculpted crest
    const head = h.head;
    part(head, G.sphere, gold, [0, R * 0.9, 0], [R * 1.02, R * 1.08, R]);
    part(head, G.box, gold, [R * 0.55, R * 0.45, 0], [R * 0.95, R * 1.15, R * 1.5]);
    part(head, G.box, hollow, [R * 1.0, R * 0.78, 0], [R * 0.16, R * 0.34, R * 1.2]);
    part(head, G.box, gold, [R * 1.06, R * 0.5, 0], [R * 0.2, R * 0.95, R * 0.24]);
    part(head, G.torus, blue, [0, R * 0.55, 0], [R * 1.04, R * 1.0, R * 1.5], [PI / 2, 0, 0]);
    const look = eyes(head, [R * 1.06, R * 0.8, 0], 0xfff6d8, R * 0.2, R * 0.42);
    const crest = fan(head, [0, R * 0.95, 0], gold, 9, R * 2.05, R * 0.55, 2.3, 0.12);
    crest.root.rotation.z = 0.35;
    // thunderbolt shield
    const shield = group(h.arms[0].end, 0, -H * 0.02, -H * 0.07);
    part(shield, G.plate, gold, [0, 0, 0], H * 0.27, [PI / 2, 0, 0]);
    part(shield, G.torus, blue, [0, 0, -H * 0.012], H * 0.25);
    part(shield, G.dome, gold, [0, 0, -H * 0.015], [H * 0.09, H * 0.05, H * 0.09], [-PI / 2, 0, 0]);
    for (const s of [-1, 1]) part(shield, G.blade, blue, [s * H * 0.14, s * H * 0.02, -H * 0.03], [H * 0.05, H * 0.12, H * 0.04], [0, 0, 0.5]);
    const spear = group(h.arms[1].end, 0, -H * 0.02, 0);
    part(spear, G.cyl, dark, [0, H * 0.14, 0], [0.9, H * 1.05, 0.9]);
    part(spear, G.wedge, gold, [0, H * 0.78, 0], [2.6, H * 0.24, 2.6]);
    part(spear, G.sphere, gold, [0, H * 0.65, 0], 1.7);
    part(spear, G.cone, gold, [0, -H * 0.42, 0], [1.4, H * 0.08, 1.4], [PI, 0, 0]);
    const pose = poser(h, 9);
    return finish(root, [gold, cape], (e, rig) => {
      const sw = stride(h, e, rig, 8, 0.6), wind = e.state === 'windup';
      const cur = pose(CHRYSOS[e.state] || CHRYSOS.idle, 0.35);
      h.arms[0].root.rotation.z += sw * 0.1 * rig.move;
      hold(spear, cur, true, cur[8]);
      spear.position.y = -H * 0.02 + (wind ? H * 0.12 : 0);
      h.torso.position.y = H * 0.46 + Math.sin(e.anim * 2.2) * 0.4;
      cloak.rotation.z = -0.1 - rig.move * 0.4 + Math.sin(e.anim * 5) * 0.06 * (0.4 + rig.move);
      const p = 1 + Math.sin(e.anim * 3) * 0.2 + (wind ? 0.5 : 0);
      heart.scale.setScalar(H * 0.035 * p);
      look.forEach(m => m.scale.setScalar(R * 0.2 * (0.9 + p * 0.15)));
      head.rotation.y = wind ? -0.4 : Math.sin(e.anim * 0.8) * 0.15;
    });
  },

  // Chalk-white shield dancer, always on the beat, clashing sword on shield.
  kourete() {
    const root = newRoot();
    const chalk = paint('skin', 0xe9e2d2), ochre = paint('cloth', 0xb8452a), bronze = paint('bronze', 0xffffff), kilt = paint('leather', 0xc09a66);
    const black = paint('feather', 0x3a3442), white = paint('feather', 0xf4f1ea), steel = paint('steel', 0xd8dce4), bell = paint('gold', 0xffffff);
    const H = 42, h = biped(root, { H, thigh: chalk, shin: bronze, arm: chalk, fore: bronze, hand: chalk, foot: chalk }), T = h.torso, R = h.R;
    trunk(T, chalk, H * 0.38, H * 0.2);
    for (const r of [0.07, 0.035]) part(T, G.torus, ochre, [H * 0.118, H * 0.26, 0], H * r, [0, PI / 2, 0]);
    part(T, G.torus, ochre, [-H * 0.105, H * 0.24, 0], H * 0.06, [0, PI / 2, 0]);
    for (const l of [...h.legs, ...h.arms]) part(l.root, G.torus, ochre, [0, -H * 0.08, 0], H * (l.root.parent === T ? 0.052 : 0.066), [PI / 2, 0, 0]);
    skirt(T, kilt, H * 0.07, H * 0.17, H * 0.2);
    part(T, G.torus, bronze, [0, H * 0.055, 0], [H * 0.13, H * 0.17, H * 0.3], [PI / 2, 0, 0]);
    const bells = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + 0.3;
      bells.push(part(T, G.sphere, i % 2 ? bell : white, [Math.cos(a) * H * 0.2, -H * 0.1, Math.sin(a) * H * 0.2], 1.7));
    }
    for (const l of h.legs) part(l.end, G.torus, bell, [0, H * 0.03, 0], H * 0.055, [PI / 2, 0, 0]);
    const head = h.head;
    face(head, chalk, R);
    part(head, G.box, ochre, [R * 0.93, R * 0.55, 0], [R * 0.12, R * 0.2, R * 1.1]);
    part(head, G.dome, bronze, [-R * 0.05, R * 0.95, 0], [R * 1.1, R * 1.1, R * 1.06]);
    part(head, G.torus, bronze, [0, R * 1.0, 0], [R * 1.1, R * 1.06, R * 1.4], [PI / 2, 0, 0]);
    for (const s of [-1, 1]) part(head, G.box, bronze, [R * 0.35, R * 0.45, s * R * 0.88], [R * 0.6, R * 0.9, R * 0.22]);
    const crest = group(head, -R * 0.1, R * 1.5, 0);
    for (let i = 0; i < 9; i++) {
      const piv = group(crest);
      piv.rotation.z = 0.5 + i * 0.27;
      part(piv, G.blade, i % 2 ? white : black, [R * 1.5, 0, 0], [R * 1.5, R * 0.42, R * 1.5]);
    }
    const shield = group(h.arms[0].end, 0, -H * 0.02, -H * 0.05);
    part(shield, G.plate, bronze, [0, 0, 0], H * 0.19, [PI / 2, 0, 0]);
    part(shield, G.torus, ochre, [0, 0, -H * 0.012], H * 0.13);
    part(shield, G.dome, bell, [0, 0, -H * 0.012], [H * 0.07, H * 0.05, H * 0.07], [-PI / 2, 0, 0]);
    const sword = group(h.arms[1].end, 0, -H * 0.02, 0);
    part(sword, G.blade, steel, [0, H * 0.2, 0], [2.6, H * 0.2, 4]);
    part(sword, G.box, bronze, [0, H * 0.02, 0], [2, 1.6, 6]);
    part(sword, G.sphere, bronze, [0, -H * 0.05, 0], 1.6);
    const pose = poser(h, 9), tgt = new Float32Array(9);
    return finish(root, [chalk, bronze], (e, rig) => {
      const beat = e.anim * TAU, wind = e.state === 'windup';
      const sw = stride(h, e, rig, 11, 0.8);
      const clash = Math.pow(Math.max(0, Math.sin(beat)), 6), sway = Math.sin(beat * 0.5);
      tgt[0] = 1.0 + clash * 0.3; tgt[1] = 1.1; tgt[2] = wind ? 0.1 : -0.25 - clash * 0.35;
      tgt[3] = wind ? -1.2 : 0.9 + clash * 0.4; tgt[4] = wind ? 2.0 : 1.2; tgt[5] = wind ? 0.5 : -0.2 - clash * 0.4;
      tgt[6] = wind ? 0.15 : -0.05; tgt[7] = wind ? 0.7 : sway * 0.3;
      tgt[8] = wind ? 0.6 : -1.1 + clash * 0.3;
      const cur = pose(tgt, 0.4);
      hold(sword, cur, true, cur[8]);
      // one leg always lifted on the beat
      const hop = Math.abs(Math.sin(beat));
      h.body.position.y += hop * 2.2;
      if (rig.move < 0.5) {
        const k = 1 - rig.move, up = sway > 0 ? 0 : 1;
        h.legs[up].root.rotation.z += hop * 0.9 * k;
        h.legs[up].joint.rotation.z -= hop * 1.3 * k;
      }
      h.legs.forEach(l => { l.root.position.y = H * 0.46 + hop * 2.2 * (1 - rig.move * 0.5); });
      crest.rotation.z = Math.sin(beat + 1) * 0.08;
      bells.forEach((b, i) => { b.position.y = -H * 0.1 + Math.sin(beat * 2 + i) * 0.5 * (0.5 + hop); });
      head.rotation.y = -sw * 0.1 + sway * 0.2;
    });
  },

  // Hephaestus' golden handmaid; her red-hot core runs away before she bursts.
  goldmaid() {
    const root = newRoot();
    const gold = paint('gold', 0xfff0d0), pale = paint('gold', 0xfffbe8), bronze = paint('bronze', 0xffffff), skin = paint('marble', 0xf8f2ea), under = paint('cloth', 0xe8e2d6);
    const core = lit(0xff5a2a);
    const H = 40, h = biped(root, { H, legs: false, arm: gold, hand: gold }), T = h.torso, R = h.R;
    skirt(T, under, H * 0.05, H * 0.49, H * 0.2);
    const plates = [];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) {
      const piv = group(T, 0, H * (0.03 - j * 0.13), 0);
      piv.rotation.y = (i / 8) * TAU + j * 0.39;
      plates.push(part(piv, G.slab, (i + j) % 2 ? gold : pale, [H * (0.105 + j * 0.035), -H * 0.08, 0], [1.2, H * 0.19, H * (0.1 + j * 0.03)], [0, 0, 0.22]));
    }
    part(T, G.cyl, core, [0, H * 0.1, 0], [H * 0.085, H * 0.09, H * 0.1]);
    for (const y of [0.075, 0.125]) part(T, G.hex, bronze, [0, H * y, 0], [H * 0.11, H * 0.022, H * 0.125], [0, y * 20, 0]);
    part(T, G.torus, gold, [0, H * 0.045, 0], [H * 0.13, H * 0.15, H * 0.3], [PI / 2, 0, 0]);
    trunk(T, gold, H * 0.25, H * 0.19, H * 0.14, H * 0.14);
    for (const s of [-1, 1]) part(T, G.sphere, pale, [H * 0.085, H * 0.3, s * H * 0.07], H * 0.062);
    // fire door in the chest
    part(T, G.box, bronze, [H * 0.15, H * 0.2, 0], [H * 0.07, H * 0.1, H * 0.09]);
    const door = part(T, G.box, core, [H * 0.185, H * 0.2, 0], [H * 0.02, H * 0.065, H * 0.055]);
    part(T, G.cone, bronze, [H * 0.15, H * 0.265, 0], [H * 0.05, H * 0.04, H * 0.05]);
    const joints = [];
    for (const a of h.arms) {
      part(a.root, G.hex, bronze, [0, 0, 0], [H * 0.065, H * 0.05, H * 0.065], [PI / 2, 0, 0]);
      joints.push(part(a.root, G.sphere, core, [0, 0, (a.root.position.z > 0 ? 1 : -1) * H * 0.03], H * 0.04));
      joints.push(part(a.joint, G.sphere, core, [-H * 0.02, 0, 0], H * 0.036));
      part(a.joint, G.torus, bronze, [0, 0, 0], H * 0.048, [PI / 2, 0, 0]);
    }
    const feet = [-1, 1].map(s => part(root, G.box, skin, [H * 0.06, H * 0.025, s * H * 0.07], [H * 0.13, H * 0.05, H * 0.08]));
    // kore face, engraved hair, diadem
    const head = h.head;
    face(head, skin, R, 0x3f7fd0);
    part(head, G.sphere, gold, [-R * 0.28, R * 0.95, 0], [R * 0.98, R * 1.08, R * 1.06]);
    for (const y of [0.55, 0.95, 1.35]) part(head, G.torus, pale, [-R * 0.5, R * y, 0], [R * 0.86, R * 0.98, R * 1.2], [PI / 2, 0, 0]);
    part(head, G.sphere, gold, [-R * 0.9, R * 0.3, 0], [R * 0.6, R * 0.9, R * 0.8]);
    part(head, G.arc, gold, [-R * 0.25, R * 0.95, 0], [R * 1.45, R * 1.5, R * 0.9], [0, PI / 2, 0]);
    for (let i = 0; i < 5; i++) {
      const a = (i / 4) * PI;
      part(head, G.sphere, pale, [-R * 0.25, R * 0.95 + Math.sin(a) * R * 1.5, Math.cos(a) * R * 1.45], 1.15);
    }
    const pose = poser(h), tgt = new Float32Array(8);
    return finish(root, [gold, pale], (e, rig) => {
      const fuse = e.state === 'fuse', t = e.anim, tick = Math.floor(t * 9) / 9, step = Math.sin(tick * 10);
      const flick = fuse ? Math.sin(t * 46) : 0, heat = fuse ? 1 : 0.35 + Math.sin(t * 3) * 0.12;
      tgt[0] = fuse ? 0.5 : 0.35 + step * 0.5 * rig.move; tgt[1] = fuse ? 1.5 : 0.7; tgt[2] = fuse ? 0.9 : 0.12;
      tgt[3] = fuse ? 0.5 : 0.35 - step * 0.5 * rig.move; tgt[4] = fuse ? 1.5 : 0.7; tgt[5] = fuse ? 0.9 : 0.12;
      tgt[6] = fuse ? 0.22 : -0.08 * rig.move; tgt[7] = step * 0.12 * rig.move;
      pose(tgt, 0.45);
      const swell = fuse ? 1.12 + flick * 0.06 : 1;
      h.body.scale.setScalar(swell);
      h.body.position.set(fuse ? flick * 0.6 : 0, Math.abs(step) * 0.7 * rig.move, fuse ? Math.cos(t * 39) * 0.6 : 0);
      feet.forEach((f, i) => { f.position.x = H * 0.06 + (i ? -step : step) * H * 0.07 * rig.move; });
      plates.forEach((p, i) => { p.rotation.z = 0.22 + (fuse ? 0.5 + flick * 0.15 : Math.max(0, Math.sin(tick * 10 + i * 0.8)) * 0.3 * rig.move); });
      core.color.setRGB(1, 0.2 + heat * 0.45 + (flick > 0 ? 0.35 : 0), flick > 0 ? 0.75 : heat * 0.12);
      joints.forEach((j, i) => j.scale.setScalar(H * 0.038 * (0.8 + heat * 0.5 + (fuse ? 0.5 : 0))));
      door.scale.x = H * 0.02 * (1 + heat * 2);
      head.rotation.y = fuse ? flick * 0.2 : Math.sin(tick * 1.3) * 0.25;
      head.rotation.z = fuse ? 0.3 : 0;
    });
  },
};
