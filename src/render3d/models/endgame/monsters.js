// Endgame monsters: threadless, gigas, oneiros.
import { G, chain, drape, fan, finish, ghost, group, lathe, limb, lit, newRoot, paint, part, sweep } from '../../modelkit.js';
import { PI, cos, crack, sin, snakeHead, specks } from './shared.js';

const TL_TORSO = [[3.6, 0], [5.8, 2], [5.2, 6], [6.6, 11], [7.2, 14], [4.2, 16.4], [0.01, 17]];
const TL_WEIGHT = [[0.01, 0], [3.2, 0.3], [5.6, 2.6], [6, 5.2], [4.8, 7.8], [2.7, 8.8], [2.9, 9.6], [1.7, 9.8], [1.5, 8.6]];
const GI_TORSO = [[10, 0], [13, 3], [12, 8], [14.5, 14], [17.5, 20], [16.5, 24], [9, 27], [0.01, 28]];
const GI_LEG = [0, 0.12, -0.1, 0, 0.55, 0.6, 0.5, 0.1, 0.15];
const ON_BODY = [[0.01, 0], [3.4, 1], [3.9, 4], [3.1, 8], [4.6, 13], [5.2, 16], [3, 18.4], [0.01, 19]];

export const MONSTERS = {
  // Man-shaped bundle of thread with a clay loom-weight head; moves like a cut puppet.
  threadless() {
    const root = newRoot(), body = group(root);
    const thread = paint('linen', 0xd6d0c2), dark = paint('linen', 0xa9a292), clay = paint('marble', 0xb07c50);
    const bronze = paint('bronze', 0xffffff), hand = paint('skin', 0x6f6052), gold = lit(0xffd257), loose = lit(0xeee9dc);
    const strandGeo = sweep('tlLoose', [[0, 0, 0], [1, -3, 0.6], [-0.6, -6, 1.6], [1.6, -9.5, 0.4]], [0.4, 0.18], 5, 10);
    const ends = [];
    const looseEnd = (parent, at, s = 1) => { const m = part(parent, strandGeo, loose, at, s); m.castShadow = false; ends.push(m); return m; };
    const legs = [-1, 1].map(side => {
      const l = limb(body, [0, 20, side * 4.2], { mat: thread, len: 9.5, r: 3.5 }, { mat: dark, len: 9, r: 2.9 });
      part(l.root, G.torus, dark, [0, -4.5, 0], 3.3, [PI / 2 + 0.35, 0, 0.2]);
      part(l.joint, G.sphere, bronze, [1.2, 0, 0], 2.6);
      part(l.joint, G.torus, thread, [0, -5, 0], 2.8, [PI / 2 - 0.3, 0, 0]);
      part(l.end, G.sphere, hand, [2.4, -0.4, 0], [4.4, 1.9, 2.8]);
      looseEnd(l.end, [-1, 0.5, side * 2], 0.8).rotation.z = 1.2;
      return l;
    });
    const torso = group(body, 0, 20, 0);
    part(torso, lathe('tlTorso', TL_TORSO), thread, [0, 0, 0], [0.9, 1, 1.18]);
    // criss-crossed windings
    part(torso, G.torus, dark, [0, 8.5, 0], [7.4, 7.4, 8.6], [PI / 2 + 0.55, 0, 0.1]);
    part(torso, G.torus, dark, [0, 8.5, 0], [7.4, 7.4, 8.6], [PI / 2 - 0.55, 0, -0.1]);
    part(torso, G.torus, dark, [0, 3.4, 0], [5.6, 5.6, 6.6], [PI / 2, 0, 0.12]);
    part(torso, G.torus, thread, [0, 13, 0], [6.6, 6.6, 8.2], [PI / 2, 0, -0.1]);
    const arms = [-1, 1].map(side => {
      const l = limb(torso, [0, 14, side * 8.6], { mat: thread, len: 8.5, r: 2.7 }, { mat: dark, len: 8.5, r: 2.5 });
      part(l.root, G.dome, bronze, [0, 0.6, side * 0.6], [4.2, 3.8, 4.2], [side * 0.5, 0, 0]);
      part(l.joint, G.sphere, bronze, [-0.8, 0, 0], 2.1);
      part(l.joint, G.torus, thread, [0, -4.4, 0], 2.5, [PI / 2 + 0.3, 0, 0]);
      part(l.end, G.sphere, hand, [0, -1.6, 0], [2.3, 2.8, 2.6]);
      for (let f = -1; f <= 1; f++) part(l.end, G.wedge, hand, [0.8, -5, f * 1.5], [0.7, 4.4, 0.7], [PI, 0, 0.25]);
      looseEnd(l.end, [0, -2, side], 1.1);
      looseEnd(l.joint, [-1, 0, side * 1.5], 0.7);
      return l;
    });
    const head = group(torso, 1.2, 16.6, 0);
    part(head, lathe('tlWeight', TL_WEIGHT), clay, [0, 0, 0], 1);
    part(head, G.plate, lit(0x2a1a12), [0, 9.75, 0], [1.5, 0.6, 1.5]).castShadow = false;
    part(head, G.torus, lit(0x2a1a12), [3.6, 3.6, 0], [3.4, 1.6, 3.4], [PI / 2 - 0.5, 0, 0]).castShadow = false; // carved mouth line
    // the cut gold thread
    const cut = group(torso, 5.4, 14.5, 1);
    const goldLine = part(cut, sweep('tlGold', [[0, 0, 0], [1.2, -2.5, 0.6], [0.6, -5, -0.4], [1.3, -7.2, 0.2]], [0.5, 0.42], 5, 10), gold, [0, 0, 0]);
    const cutEnd = part(cut, G.torus, gold, [1.4, -8.8, 0.2], 1.6, [0, PI / 2, 0]);
    part(cut, G.sphere, gold, [1.3, -7.2, 0.2], 0.9);
    goldLine.castShadow = cutEnd.castShadow = false;
    return finish(root, [thread, dark, clay], (e, rig) => {
      const q = Math.floor(e.anim * 9) / 9; // stepped time: the jerk of a pulled string
      const gait = q * 11, sw = sin(gait) * rig.move, wind = e.state === 'windup';
      legs.forEach((l, i) => {
        const s = i ? -sw : sw;
        l.root.rotation.z = 0.22 + s * 0.85;
        l.joint.rotation.z = -0.4 - Math.max(0, (i ? -1 : 1) * cos(gait)) * rig.move;
        l.end.rotation.z = 0.18;
      });
      body.position.y = -0.8 + Math.abs(cos(gait)) * 1.6 * rig.move;
      torso.rotation.z = -0.3 + sin(q * 2.3) * 0.07 + (wind ? 0.38 : 0);
      torso.rotation.x = sin(q * 1.7) * 0.09;
      head.rotation.x = sin(q * 3.1) * 0.28;
      head.rotation.z = 0.12 + sin(q * 1.3) * 0.12;
      arms.forEach((a, i) => {
        const strike = wind && i === 1;
        a.root.rotation.z = strike ? -1.7 : 0.55 + sin(q * 2.1 + i * 2.4) * 0.3 + (i ? sw : -sw) * 0.5;
        a.root.rotation.x = (i ? -1 : 1) * (strike ? 0.5 : 0.28);
        a.joint.rotation.z = strike ? 1.9 : 0.95 + sin(q * 2.9 + i) * 0.25;
      });
      for (let i = 0; i < ends.length; i++) {
        ends[i].rotation.x = sin(e.anim * 3 + i * 1.7) * 0.5;
        ends[i].rotation.y = e.anim * 0.8 + i;
      }
      cut.rotation.z = 0.3 + sin(e.anim * 2.2) * 0.12;
      cutEnd.scale.setScalar(1.6 + sin(e.anim * 7) * 0.3);
    });
  },

  // Volcanic giant on two serpent legs, a smoking boulder on his shoulder.
  gigas() {
    const root = newRoot(), body = group(root);
    const skin = paint('rock', 0x6a6066), scale = paint('scales', 0x5f7046), belly = paint('scales', 0xb0a468);
    const hide = paint('leather', 0x8a6c4a), hair = paint('fur', 0x3a3030), stone = paint('rock', 0xa09c98), bone = paint('bone', 0xf0e6d0);
    const iron = paint('iron', 0x9aa0b0), gold = paint('gold', 0xffffff), wood = paint('wood', 0xffffff), moss = paint('fur', 0x5f8a34);
    const glow = lit(0xff7a2a), smokeMat = ghost(0x9a9aa2, 0.4);
    const legs = [-1, 1].map(side => {
      const hip = group(body, 0, 39, side * 9);
      hip.rotation.y = -side * 0.5;
      const c = chain(hip, [0, 0, 0], GI_LEG.length, 6, 7.4, 4.8, scale);
      c.root.rotation.z = -PI / 2;
      c.joints.forEach((j, i) => { if (i > 1) part(j, G.sphere, belly, [3, -(7.4 - i * 0.3) * 0.3, 0], [3.2, (7.4 - i * 0.3) * 0.72, (7.4 - i * 0.3) * 0.8]); });
      const h = snakeHead(c.tip, scale, belly, bone, 0xffd24a, 5.2);
      part(h.head, G.sphere, moss, [3, 4.2, 0], [3.4, 1.4, 3]);
      return { c, h, side };
    });
    const torso = group(body, 0, 38, 0);
    part(torso, lathe('giTorso', GI_TORSO), skin, [0, 0, 0], [0.86, 1, 1.25]);
    for (const side of [-1, 1]) {
      part(torso, G.sphere, skin, [8.4, 19, side * 7.4], [5.6, 6, 8], [0, 0, 0.15]);
      part(torso, G.sphere, skin, [-1, 23, side * 19], 8.6);
    }
    const cracks = [
      crack(torso, 'giC0', glow, GI_TORSO, 0.86, 1.25, [[24, 0.05], [19, -0.02], [14, 0.1], [8, -0.06], [4, 0.08]], 0.9, 1.6),
      crack(torso, 'giC1', glow, GI_TORSO, 0.86, 1.25, [[13, 0.1], [12, 0.6], [14.5, 1.0], [12, 1.4]], 0.8),
      crack(torso, 'giC2', glow, GI_TORSO, 0.86, 1.25, [[13.5, -0.1], [10, -0.7], [12, -1.2]], 0.8),
      crack(torso, 'giC3', glow, GI_TORSO, 0.86, 1.25, [[25, 3.1], [19, 3.25], [14, 3.0], [9, 3.2], [5, 3.05]], 1),
      crack(torso, 'giC4', glow, GI_TORSO, 0.86, 1.25, [[19, 3.25], [21, 2.6], [18, 2.1]], 0.8),
      crack(torso, 'giC5', glow, GI_TORSO, 0.86, 1.25, [[14, 3.0], [15.5, 3.7], [12, 4.2]], 0.8),
    ];
    // raw hides and a chain belt
    part(torso, G.torus, iron, [0, 2.6, 0], [12.4, 12.4, 16.4], [PI / 2, 0, 0]);
    part(torso, G.plate, gold, [12.4, 1.2, 0], [5, 5, 5], [0, 0, -PI / 2]);
    part(torso, G.sphere, lit(0x3a2410), [13.1, 1.2, 0], [0.6, 2.2, 2.2]).castShadow = false;
    const skirt = [
      part(torso, drape('giHideF', 17, 20, -0.12, 0.1, 1.2), hide, [11.5, 2.5, 0]),
      part(torso, drape('giHideB', 24, 24, 0.2, 0.25, 1.2), hide, [-11, 2.5, 0]),
      part(torso, drape('giHideS', 13, 15, 0.1, 0.2, 1.2), hide, [0, 2.5, 15.5], 1, [0, PI / 2, 0]),
      part(torso, drape('giHideS', 13, 15, 0.1, 0.2, 1.2), hide, [0, 2.5, -15.5], 1, [0, -PI / 2, 0]),
    ];
    const chainEnd = group(torso, 8, 1, 12);
    for (let i = 0; i < 3; i++) part(chainEnd, G.ring, iron, [0, -2 - i * 3.6, 0], [1.8, 2.5, 1.8], [0, i % 2 ? PI / 2 : 0, 0]);
    const arms = [-1, 1].map(side => {
      const l = limb(torso, [-1, 23, side * 20], { mat: skin, len: 14, r: 6.2 }, { mat: skin, len: 12.5, r: 5.4 });
      part(l.end, G.sphere, skin, [0, -3, 0], [6, 6.4, 6]);
      part(l.joint, G.torus, hide, [0, -8, 0], 5.2, [PI / 2, 0, 0]);
      const c = part(l.root, sweep('giArmCrack', [[4.6, -2, 0], [5.2, -6, 1.6], [4.6, -10, -0.6], [4.4, -13, 1]], [0.8, 0.4], 5, 10), glow, [0, 0, 0]);
      c.castShadow = false;
      return l;
    });
    const head = group(torso, 3, 27.5, 0);
    part(head, G.sphere, skin, [0, 7, 0], [7.6, 8.2, 7.4]);
    part(head, G.box, skin, [5.4, 9, 0], [4, 2.6, 10.6]);
    part(head, G.wedge, skin, [7.6, 6.6, 0], [2, 4.4, 2.2], [0, 0, -0.5]);
    for (const side of [-1, 1]) part(head, G.sphere, glow, [6.6, 7.9, side * 2.8], 1.15).castShadow = false;
    // beard and mane
    const beard = [0, -1, 1, -2, 2].map(i => part(head, G.cone, hair, [5.6 - Math.abs(i) * 1.6, 0.5 - Math.abs(i) * 0.4, i * 2.5], [2.8, 12 - Math.abs(i) * 2, 2.8], [PI, 0, -0.2]));
    for (let i = 0; i < 7; i++) {
      const a = PI * 0.5 + (i / 6) * PI;
      part(head, G.capsule, hair, [cos(a) * 6.4 - 2, 4.5 - (i % 2) * 2, sin(a) * 6.6], [2.7, 6.5 + (i % 3) * 1.5, 2.7], [sin(a) * 0.3, 0, -cos(a) * 0.3 + 0.2]);
    }
    part(head, G.dome, hair, [-0.6, 9.6, 0], [8.2, 6.6, 8.2]);
    part(head, G.torus, gold, [0.4, 11.6, 0], [7.5, 7.5, 7.5], [PI / 2, 0, 0.12]);
    // oak twigs and moss
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26 + 0.4;
      part(head, G.cyl, wood, [cos(a) * 5, 17.5, sin(a) * 5], [0.55, 8, 0.55], [sin(a) * 0.5, 0, -cos(a) * 0.5]);
      part(head, G.blade, moss, [cos(a) * 6.6, 19.6, sin(a) * 6.6], [2.4, 1.3, 2.2], [0.5, a, 0.4]);
    }
    part(torso, G.sphere, moss, [-4, 27, 12], [5, 2.2, 5.6]);
    part(torso, G.sphere, moss, [-6, 26, -9], [3.8, 1.8, 4.4]);
    // the boulder
    const rock = group(torso, -3, 44, 24);
    part(rock, G.gem, stone, [0, 0, 0], [13.5, 12, 12.5], [0.3, 0.5, 0.2]);
    part(rock, G.gem, stone, [5, 4, -4], [7, 6.4, 7], [1, 0.3, 0.6]);
    const rockGlow = part(rock, G.gem, glow, [0, -2, 0], [12.2, 9, 11.4], [0.9, 1.2, 0.4]);
    rockGlow.castShadow = false;
    const smoke = [0, 1, 2].map(i => { const m = part(rock, G.sphere, smokeMat, [0, 12 + i * 6, 0], 4); m.castShadow = false; return m; });
    return finish(root, [skin, scale], (e, rig) => {
      const t = e.anim, aim = e.state === 'aim', wind = e.state === 'windup', k = rig.move;
      for (const l of legs) {
        const ph = l.side > 0 ? 0 : PI;
        l.c.joints.forEach((j, i) => {
          j.rotation.z = (i ? GI_LEG[i] : -PI / 2) + sin(t * (2.4 + k * 5) - i * 0.9 + ph) * 0.07 * (0.4 + k) * (i ? 1 : 0.5);
          j.rotation.y = sin(t * (1.6 + k * 4) - i * 0.8 + ph) * 0.13 * (0.35 + k);
        });
        l.h.jaw.rotation.z = -0.25 - Math.max(0, sin(t * 1.9 + ph)) * 0.45;
        l.h.head.rotation.y = sin(t * 1.3 + ph) * 0.35;
      }
      body.position.y = sin(t * (2.4 + k * 5) * 2) * 0.8 * k + sin(t * 1.5) * 0.5;
      torso.rotation.z = aim ? 0.18 : wind ? 0.3 : -0.08 + sin(t * 1.5) * 0.02;
      torso.rotation.x = sin(t * (2.4 + k * 5)) * 0.05 * k;
      head.rotation.y = aim || wind ? 0 : sin(t * 0.9) * 0.3;
      head.rotation.z = aim ? 0.2 : 0;
      // right arm (+Z) carries the boulder; both hoist it to throw, both swing down to smash
      const up = aim ? 1 : 0;
      arms[1].root.rotation.x = aim ? -0.3 : wind ? -0.25 : -2.25;
      arms[1].root.rotation.z = aim ? 2.9 : wind ? 2.6 + sin(t * 30) * 0.03 : 0;
      arms[1].joint.rotation.x = aim || wind ? 0 : -0.95;
      arms[1].joint.rotation.z = aim ? 0.3 : wind ? 0.5 : 0;
      arms[0].root.rotation.x = aim ? 0.3 : wind ? 0.25 : 0.14;
      arms[0].root.rotation.z = aim ? 2.9 : wind ? 2.6 : 0.2 + sin(t * (2.4 + k * 5)) * 0.3 * k;
      arms[0].joint.rotation.z = aim ? 0.3 : wind ? 0.5 : 0.35;
      rock.position.set(aim ? 4 : wind ? 6 : -3, aim ? 53 + sin(t * 26) * 0.5 : wind ? 50 : 44, aim || wind ? 0 : 24);
      rock.rotation.y = t * 0.2;
      rockGlow.scale.setScalar((aim ? 1.12 : 1) + sin(t * 9) * 0.03 * (1 + up * 2));
      rockGlow.scale.x *= 12.2; rockGlow.scale.y *= 9; rockGlow.scale.z *= 11.4;
      smoke.forEach((m, i) => {
        const f = (t * 0.5 + i / 3) % 1;
        m.position.set(sin(t + i * 2) * 3, 10 + f * 22, cos(t * 0.7 + i) * 3);
        m.scale.setScalar(3 + f * 5);
      });
      skirt[0].rotation.z = 0.1 + sin(t * 2) * 0.05 + k * 0.2;
      skirt[1].rotation.z = -0.1 - sin(t * 2.2) * 0.05 - k * 0.2;
      beard.forEach((b, i) => { b.rotation.z = -0.2 + sin(t * 2 + i) * 0.06; });
      const g = 0.85 + sin(t * 3) * 0.15 + up * 0.3;
      glow.color.setRGB(1 * g, 0.48 * g, 0.16 * g);
    });
  },

  // Faceless night-sky dream daimon with moth wings; never touches the ground.
  oneiros() {
    const root = newRoot(), body = group(root);
    const sky = paint('marble', 0x1c2452), dusk = paint('feather', 0x4a3f6c), tan = paint('feather', 0xb08a5c), ink = paint('feather', 0x23202c);
    const linen = paint('linen', 0xb8ab90), leather = paint('leather', 0x8a5a44), bronze = paint('bronze', 0xffffff), green = paint('cloth', 0x5a7a3a), red = paint('cloth', 0xc23a34);
    const star = lit(0xcfd8ff), spot = lit(0xd9ad45), pupil = lit(0x15121c), mist = ghost(0xc8c6e6, 0.4);
    const float = group(body, 0, 9, 0);
    const legs = [-1, 1].map(side => {
      const l = limb(float, [0, 19, side * 2.2], { mat: sky, len: 10, r: 2.3 }, { mat: sky, len: 10, r: 1.8 });
      part(l.end, G.sphere, sky, [1.6, -1.4, 0], [3.2, 1.4, 1.7], [0, 0, -0.7]);
      return l;
    });
    const torso = group(float, 0, 18, 0);
    part(torso, lathe('onBody', ON_BODY), sky, [0, 0, 0], [0.82, 1, 1.12]);
    const stars = specks(torso, star, [[3.6, 13, 1.5], [3.9, 10, -2], [3.1, 7, 1], [3.5, 15.5, -2.6], [3.3, 4, -1], [-3.6, 12, 2], [-3.3, 8, -1.5], [-3.9, 15, -1], [1, 14, 5.7], [0, 12, -5.6], [2.6, 2.5, 2.2], [-2, 5, 3]], 0.55);
    // layered loincloth
    part(torso, G.torus, leather, [0, 2.4, 0], [3.8, 3.8, 4.6], [PI / 2, 0, 0]);
    const cloths = [
      part(torso, drape('onClothF', 6.5, 14, -0.1, 0.25, 0.6), linen, [3.2, 2.4, -0.6]),
      part(torso, drape('onClothB', 8, 17, 0.2, 0.3, 0.6), linen, [-3.2, 2.4, 0]),
      part(torso, drape('onClothS', 4.6, 11, -0.05, 0.2, 0.6), leather, [2.8, 2.4, 3], 1, [0, -0.7, 0]),
    ];
    const arms = [-1, 1].map(side => {
      const l = limb(torso, [0, 16, side * 5.6], { mat: sky, len: 9, r: 1.7 }, { mat: sky, len: 9, r: 1.4 });
      part(l.end, G.sphere, sky, [0, -1.4, 0], [1.6, 2.2, 1.5]);
      return l;
    });
    // horn cup pouring mist (+Z hand), poppies (-Z hand)
    const horn = group(arms[1].end, 0.5, -2.4, 0);
    part(horn, G.cone, bronze, [0, -3.4, 0], [3.4, 7.4, 3.4]);
    part(horn, G.torus, bronze, [0, -7.1, 0], 3.3, [PI / 2, 0, 0]);
    part(horn, G.plate, lit(0x1a1420), [0, -7.2, 0], [3, 1, 3]).castShadow = false;
    const mists = [0, 1, 2].map(i => { const m = part(horn, G.sphere, mist, [0, -9 - i * 4, 0], 2.4); m.castShadow = false; return m; });
    const poppy = group(arms[0].end, 0.5, -2, 0);
    for (const [dz, len] of [[-1.4, 13], [1.4, 10]]) {
      part(poppy, G.cyl, green, [1.6, len / 2 - 1.5, dz], [0.4, len, 0.4], [0, 0, -0.25 + dz * 0.1]);
      const f = group(poppy, 3.2 + len * 0.12, len - 1, dz * 1.5);
      part(f, G.dome, red, [0, 0, 0], [3.1, 2.2, 3.1], [PI, 0, 0.3]);
      part(f, G.sphere, ink, [0, 0.3, 0], 1.1);
    }
    const head = group(torso, 0.4, 19, 0);
    part(head, G.cyl, sky, [0, 0.8, 0], [1.4, 2.6, 1.4]);
    part(head, G.sphere, sky, [0.3, 5.6, 0], [3.5, 4.4, 3.4]);
    specks(head, star, [[3.2, 6.4, 1], [3.4, 4.6, -0.8], [1, 9.4, 1.4]], 0.5);
    const headWings = [-1, 1].map(side => {
      const f = fan(head, [-0.6, 7, side * 2.8], ink, 5, 10.5, 2.6, 1.0, 0.4);
      f.root.rotation.set(0, -side * (PI / 2 - 0.35), 0.25);
      return f.root;
    });
    // moth wings: tan-edged, eye-spotted, tilted so they read from above
    const wings = [];
    for (const side of [-1, 1]) for (const lower of [0, 1]) {
      const hinge = group(torso, -3.4, lower ? 9.5 : 14, side * 1.8);
      const tilt = group(hinge);
      tilt.rotation.z = lower ? 1.15 : 1.3;
      const len = lower ? 12.5 : 19, wide = lower ? 8.5 : 10.5, cz = side * (len * 0.94), cx = lower ? -5 : -1.5;
      part(tilt, G.plate, tan, [cx, 0, cz], [wide, 1, len], [0, side * (lower ? 0.5 : -0.2), 0]);
      part(tilt, G.plate, dusk, [cx + 0.6, 0, cz * 0.94], [wide * 0.8, 3, len * 0.84], [0, side * (lower ? 0.5 : -0.2), 0]);
      const eye = group(tilt, cx + 0.5, 0, cz * 1.15); // eye spot, showing on both faces
      part(eye, G.plate, spot, [0, 0, 0], [wide * 0.36, 3.6, wide * 0.36]).castShadow = false;
      part(eye, G.plate, pupil, [0, 0, 0], [wide * 0.2, 4.2, wide * 0.2]).castShadow = false;
      wings.push({ hinge, side, lower });
    }
    part(torso, G.sphere, ink, [-3.6, 13, 0], [2.6, 4.6, 3.2]);
    return finish(root, [sky, dusk], (e, rig) => {
      const t = e.anim, cast = e.state === 'cast', k = rig.move;
      float.position.y = 9 + sin(t * 2) * 1.6 + (cast ? 3 : 0);
      float.rotation.z = -0.1 * k + (cast ? 0.1 : 0);
      for (const w of wings) {
        const beat = sin(t * (cast ? 13 : 5 + k * 3) + w.lower * 0.6);
        w.hinge.rotation.x = -w.side * ((cast ? 0.5 : 0.18) + beat * (cast ? 0.2 : 0.3));
        w.hinge.rotation.y = w.side * (w.lower ? 0.25 : -0.1) * (1 + beat * 0.3);
      }
      headWings.forEach((w, i) => { w.rotation.z = 0.25 + sin(t * 6 + i) * 0.14 + (cast ? 0.35 : 0); });
      legs.forEach((l, i) => {
        l.root.rotation.z = -0.1 - k * 0.3 + sin(t * 1.7 + i * 1.5) * 0.07;
        l.joint.rotation.z = -0.22 - i * 0.2 - k * 0.2;
      });
      arms[1].root.rotation.z = cast ? 2.5 : 0.55 + sin(t * 1.4) * 0.06;
      arms[1].root.rotation.x = cast ? -0.35 : -0.3;
      arms[1].joint.rotation.z = cast ? 0.3 : 0.8;
      arms[0].root.rotation.z = cast ? 2.2 : 0.4 + sin(t * 1.4 + 2) * 0.06;
      arms[0].root.rotation.x = cast ? 0.4 : 0.3;
      arms[0].joint.rotation.z = cast ? 0.5 : 1.0;
      horn.rotation.z = cast ? 2.2 : -1.9 + sin(t * 1.4) * 0.1;
      mists.forEach((m, i) => {
        const f = (t * 0.6 + i / 3) % 1;
        m.position.set(sin(t * 2 + i * 2) * 1.6, -8 - f * 13, cos(t * 1.6 + i) * 1.6);
        m.scale.setScalar((1.6 + f * 3.4) * (cast ? 1.7 : 1));
      });
      head.rotation.y = sin(t * 0.8) * 0.3;
      head.rotation.z = cast ? 0.25 : -0.08;
      cloths.forEach((c, i) => { c.rotation.z = (i === 1 ? -1 : 1) * (0.08 + sin(t * 2.4 + i) * 0.07) - k * 0.25; });
      for (let i = 0; i < stars.length; i++) stars[i].scale.setScalar(0.5 + Math.max(0, sin(t * 2.2 + i * 1.9)) * (cast ? 0.9 : 0.45));
    });
  },
};
