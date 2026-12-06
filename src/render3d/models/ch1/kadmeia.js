// Kadmeia and the Labyrinth foot soldiers: satyr, spartoi, petrified sentinel.
import { G, TAU, drape, eyes, finish, group, lathe, lit, newRoot, paint, part, sweep } from '../../modelkit.js';
import { HALF, PI, arm, ease, hoofLeg, leg, mirror, poseHoofLeg, stride } from './common.js';

const SATYR_CHEST = [[4.4, 0], [4.8, 3], [6, 8], [6.4, 11], [4.6, 13.6], [2, 14.6], [0.01, 15]];
const SATYR_HORN = [[0, 0, 0], [-0.6, 3, 0.6], [-2.8, 5.4, 1.2], [-5.4, 5.2, 1.6], [-6.6, 3.4, 1.8]];
const JUG = [[0.01, 0], [2.6, 0.4], [4.3, 2.6], [4.5, 5], [3, 7.4], [1.8, 8.4], [2.5, 9.6]];
const FANG = [[1.2, 11.5, 0], [6, 9, 0], [8.4, 3, 0], [6.6, -5, 0]];
const ROOT = [[0, 0, 0], [-3, -2, 1], [-5, -6, 0], [-8, -8, 2]];
const CUIRASS = [[6, 0], [6.6, 3], [7.6, 9], [8.3, 13], [6.6, 16], [3, 17.5], [0.01, 18]];
const HEAD_STEPS = [-0.9, 0, 0.35, 0];

export const KADMEIA = {
  // Hunched goat-legged reveler with a knotted club and a broken wine jug.
  satyr() {
    const root = newRoot(), body = group(root);
    const fur = paint('fur', 0x80603e), skin = paint('skin', 0xbd8c62), horn = paint('bone', 0x70665a), hoof = paint('bone', 0x4c443a);
    const vine = paint('cloth', 0x5f7d2e), wood = paint('wood', 0xffffff), clay = paint('rock', 0xc86c3e), rag = paint('linen', 0x8f6c4c);
    const grape = paint('skin', 0x6a4a7a);
    const legs = [-1, 1].map(side => hoofLeg(root, [-1, 20.5, side * 4.2], fur, hoof));
    const torso = group(body, 0, 20, 0);
    part(torso, G.sphere, fur, [-0.5, 0.5, 0], [6, 5.4, 7]);
    const tail = part(torso, G.cone, fur, [-6.4, 2, 0], [1.9, 5.5, 1.9], [0, 0, 1.9]);
    part(torso, G.ring, vine, [0, 3.6, 0], [6.2, 7.2, 5], [HALF, 0, 0]);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.4;
      part(torso, G.blade, vine, [Math.cos(a) * 6.9, 3 - (i % 2), Math.sin(a) * 7.8], [2.4, 1.7, 3], [0, -a, -0.7]);
    }
    for (const [x, y, z] of [[6.6, 1, 1.4], [7, -0.6, 2.2], [6.6, -0.8, 0.6], [6.8, -2.2, 1.5]]) part(torso, G.sphere, grape, [x, y, z], 1.25);
    part(torso, drape('satyrRag', 7, 9, -0.12, 0.3), rag, [5.8, 2.6, -1], 1);
    part(torso, drape('satyrRagB', 8, 7, 0.2, 0.3), rag, [-5.4, 2.6, 0], 1);
    const chest = group(torso, 0, 3, 0);
    part(chest, lathe('satyrChest', SATYR_CHEST), skin, [0, 0, 0], [1, 1, 1.2]);
    part(chest, G.sphere, fur, [3.6, 9, 0], [2.4, 3.4, 2.6]); // chest hair
    const head = group(chest, 2.2, 16.6, 0);
    part(head, G.sphere, skin, [0, 0, 0], [4.5, 4.9, 4.3]);
    part(head, G.dome, fur, [-1, 0.8, 0], [4.7, 4.9, 4.7], [0, 0, 0.5]);
    part(head, G.sphere, skin, [4.5, -0.6, 0], [1.5, 1.2, 1.7]); // snub nose
    part(head, G.cone, fur, [3, -5, 0], [3, 7, 3.2], [0, 0, PI + 0.25]); // beard
    part(head, G.box, fur, [3.8, 1.9, 0], [1.2, 1, 6.4]); // brow
    eyes(head, [4, 0.8, 0], 0xffd23a, 0.85, 1.8);
    for (const side of [-1, 1]) {
      part(head, G.blade, skin, [-0.6, 0.6, side * 5.8], [3.6, 1.5, 5], [0, HALF, side * 0.35]);
      const pts = side > 0 ? SATYR_HORN : mirror(SATYR_HORN);
      part(head, sweep(`satyrHorn${side}`, pts, [1.4, 1.2, 0.9, 0.5, 0.12], 8, 14), horn, [0.8, 3.6, side * 2.2]);
    }
    const arms = [-1, 1].map(side => {
      const a = arm(chest, [0.6, 11.6, side * 7.4], skin, 8.5, 2);
      a.root.rotation.x = -side * 0.22;
      return a;
    });
    const club = group(arms[1].end, 0, -2, 0);
    club.rotation.z = -HALF + 0.3;
    part(club, G.flare, wood, [0, 7, 0], [2.5, 19, 2.5]);
    part(club, G.sphere, wood, [0, 16.4, 0], [3, 2.6, 3]);
    part(club, G.sphere, wood, [1.8, 12, 0.4], 1.7);
    part(club, G.sphere, wood, [-1.6, 9, 0.9], 1.4);
    const jug = group(arms[0].end, 0, -3, 0);
    part(jug, lathe('satyrJug', JUG), clay, [1, -10, 0]);
    part(jug, G.torus, clay, [1, -2, 0], 2.4);
    part(jug, G.sphere, lit(0x1a0c06), [4.6, -5.4, -1.6], [1.2, 2, 1.8]);
    let wind = 0;
    return finish(root, [fur, skin], (e, rig) => {
      const t = e.anim, gait = t * 12, sw = Math.sin(gait) * rig.move;
      wind = ease(wind, e.state === 'windup', 0.3);
      legs.forEach((l, i) => { const d = i ? -1 : 1; poseHoofLeg(l, d * sw * 0.6, Math.max(0, d * Math.cos(gait)) * rig.move); });
      body.position.y = Math.abs(Math.cos(gait)) * 1.4 * rig.move + Math.sin(t * 2.2) * 0.4;
      body.rotation.x = Math.sin(t * 1.7) * 0.07;
      chest.rotation.z = -0.42 + Math.sin(t * 2.2) * 0.03 + wind * 0.5 - rig.move * 0.1;
      head.rotation.z = 0.32 - wind * 0.25;
      head.rotation.y = Math.sin(t * 1.3) * 0.3 * (1 - wind);
      arms[1].root.rotation.z = 0.55 - sw * 0.5 + wind * 2.2;
      arms[1].joint.rotation.z = 0.7 + wind * 0.5;
      arms[0].root.rotation.z = 0.35 + sw * 0.5 - wind * 0.6;
      arms[0].joint.rotation.z = 0.35;
      jug.rotation.z = -arms[0].root.rotation.z - 0.2 + Math.sin(t * 3) * 0.15;
      tail.rotation.x = Math.sin(t * 7) * 0.4;
    });
  },

  // Skeleton hoplite packed with red earth, a glowing dragon fang lodged in the ribcage.
  spartoi() {
    const root = newRoot(), body = group(root);
    const bone = paint('bone', 0xe4d9b4), earth = paint('rock', 0xb5623c), verd = paint('steel', 0x4f9a82), bronze = paint('bronze', 0xffffff);
    const steel = paint('steel', 0xc8ccd4), wood = paint('wood', 0x8a7a6a), rag = paint('cloth', 0x6a5a48), fang = paint('bone', 0xfff6dc);
    const legs = [-1, 1].map(side => {
      const l = leg(root, [0, 22, side * 4], bone, 10, 1.5);
      part(l.joint, G.sphere, earth, [0, 0, 0], [2.6, 3, 2.6]);
      part(l.root, G.sphere, earth, [0, -1, 0], [2.4, 3.4, 2.6]);
      return l;
    });
    part(body, G.box, bone, [0, 22.6, 0], [5, 4.4, 9.4]);
    part(body, G.sphere, earth, [-1, 23.4, 0], [4, 3.4, 6.4]);
    part(body, drape('spartoiRag', 6, 10, 0.25, 0.2), rag, [-3, 22, 0], 1);
    const torso = group(body, 0, 24, 0);
    part(torso, G.cyl, bone, [-1.6, 7, 0], [1.4, 14, 1.4]);
    for (let i = 0; i < 4; i++) part(torso, G.ring, bone, [0.4, 4.6 + i * 2.7, 0], [4.2 + i * 0.3, 5.2 + i * 0.5, 4.6], [HALF, 0, 0]);
    part(torso, G.sphere, earth, [-2.6, 9, 0], [3, 5.4, 5]);
    part(torso, G.cyl, bone, [0, 13.8, 0], [1.1, 15, 1.1], [HALF, 0, 0]);
    const glow = part(torso, G.sphere, lit(0x6fe08a), [2.4, 7, 0], 4.7);
    part(torso, sweep('spartoiFang', FANG, [2.6, 3.1, 2.1, 0.15], 10, 16), fang, [0, 0, 0]);
    part(torso, sweep('spartoiRoot', ROOT, [0.7, 0.5, 0.3, 0.1], 6, 10), wood, [-3, 11, 3]);
    part(torso, sweep('spartoiRoot', ROOT, [0.7, 0.5, 0.3, 0.1], 6, 10), wood, [-2, 6, -4], 1, [0.6, 0.8, 0]);
    const head = group(torso, 0, 16, 0);
    part(head, G.sphere, bone, [0.3, 2.2, 0], [3.6, 3.8, 3.3]);
    const jaw = part(head, G.box, bone, [1.3, -0.9, 0], [3.4, 1.6, 3.6]);
    part(head, G.dome, verd, [0, 2.8, 0], [4.7, 4.9, 4.5]);
    part(head, G.cyl, verd, [-0.4, 1.8, 0], [4.6, 3.2, 4.4]);
    part(head, G.torus, bronze, [-0.4, 0.4, 0], [4.7, 4.5, 4.7], [HALF, 0, 0]);
    part(head, G.box, verd, [4.5, 1.8, 0], [0.9, 3.8, 1.1]);
    for (const side of [-1, 1]) part(head, G.box, verd, [2.8, 0.2, side * 2.9], [2.8, 4, 1.1]);
    eyes(head, [3.9, 2.6, 0], 0x6fe08a, 0.75, 1.5);
    const arms = [-1, 1].map(side => {
      const a = arm(torso, [0, 13.4, side * 7.8], bone, 8, 1.25);
      part(a.root, G.sphere, earth, [0, 0.4, 0], 2.9);
      part(a.joint, G.sphere, earth, [0, 0, 0], 2.1);
      a.root.rotation.x = -side * 0.2;
      return a;
    });
    const shield = group(arms[0].joint, 1, -4.5, -2.4);
    part(shield, G.plate, bronze, [0, 0, 0], 9.4, [HALF, 0, 0]);
    part(shield, G.torus, verd, [0, 0, -0.3], 9.2);
    part(shield, G.sphere, verd, [0, 0, -1], [2.6, 2.6, 1.4]);
    const sword = group(arms[1].end, 0, -1.5, 0);
    part(sword, G.blade, steel, [9, 0, 0], [8, 1.9, 3.4]);
    part(sword, G.box, bronze, [1.2, 0, 0], [1.1, 4.6, 1.5]);
    part(sword, G.sphere, bronze, [-2, 0, 0], 1.1);
    part(arms[1].joint, sweep('spartoiRoot', ROOT, [0.7, 0.5, 0.3, 0.1], 6, 10), wood, [0, -2, 1], 0.8, [0, 2, 0]);
    let wind = 0;
    return finish(root, [bone, earth], (e, rig) => {
      const t = e.anim, gait = t * 8, sw = Math.sin(gait) * rig.move;
      wind = ease(wind, e.state === 'windup', 0.3);
      stride(legs, gait, rig.move, 0.6, 0.7);
      body.position.y = Math.abs(Math.cos(gait)) * 1.2 * rig.move;
      torso.rotation.z = -0.1 + wind * 0.22 + Math.sin(t * 1.8) * 0.02;
      torso.rotation.y = wind * 0.5;
      head.rotation.y = Math.sin(t * 0.9) * 0.2 - wind * 0.4;
      arms[0].root.rotation.z = 0.85 + Math.sin(t * 1.8) * 0.04;
      arms[0].joint.rotation.z = 0.95;
      arms[1].root.rotation.z = 0.25 - sw * 0.4 + wind * 2.4;
      arms[1].joint.rotation.z = 0.55 + wind * 0.4;
      const chatter = Math.sin(t * 0.9) > 0.5 ? Math.max(0, Math.sin(t * 22)) * 0.5 : 0;
      jaw.position.y = -0.9 - wind * 1.1 - chatter;
      glow.scale.setScalar(4.7 + Math.sin(t * 4) * 0.4 + wind * 0.8);
    });
  },

  // Marble statue of a soldier; moves in held, stepped poses.
  petrified() {
    const root = newRoot(), body = group(root);
    const marble = paint('marble', 0xc4bfb2), armour = paint('marble', 0x9c978c), cape = paint('marble', 0xb08f84), moss = paint('cloth', 0x6b7a3e);
    const crack = lit(0xb6c94a), dark = lit(0x1c1a16);
    const legs = [-1, 1].map(side => {
      const l = leg(root, [0, 25.4, side * 5], marble, 11, 3.2);
      part(l.joint, G.taper, armour, [0.4, -5.6, 0], [3.5, 9, 3.5], [PI, 0, 0]);
      part(l.joint, G.sphere, armour, [0.8, 0, 0], [3, 3.4, 3.2]);
      return l;
    });
    part(legs[1].root, G.slab, crack, [3.1, -5, 0.6], [0.5, 6, 0.8], [0.5, 0, 0]);
    part(legs[0].end, G.sphere, moss, [3, -0.6, 0], [3.6, 1.6, 3]);
    const torso = group(body, 0, 25, 0);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      part(torso, G.slab, armour, [Math.cos(a) * 6.4, -2.4, Math.sin(a) * 7.6], [1.5, 7.6, 4.4], [0, -a, 0]);
    }
    part(torso, lathe('petCuirass', CUIRASS), marble, [0, 0, 0], [1, 1, 1.2]);
    part(torso, G.torus, armour, [0, 1.2, 0], [6.6, 7.9, 6], [HALF, 0, 0]);
    part(torso, G.torus, armour, [0, 9, 0], [8.6, 10, 8.6], [1.15, 0, 0.5]);
    part(torso, drape('petCape', 15, 25, 0.14, 0.2, 1.4), cape, [-7.6, 16, 0], 1);
    part(torso, G.slab, crack, [8, 9.5, 1.5], [0.5, 6.5, 0.8], [0.6, 0, 0]);
    part(torso, G.slab, crack, [7.4, 5, -2], [0.5, 4.5, 0.7], [-0.7, 0, 0]);
    part(torso, G.slab, crack, [-9.6, 4, 2], [0.5, 8, 0.8], [0.4, 0, 0.14]);
    const head = group(torso, 0, 19, 0);
    part(head, G.sphere, marble, [0.4, 3, 0], [3.9, 4.3, 3.7]);
    part(head, G.sphere, dark, [3.8, 1.2, 0], [1, 1.6, 1.4]); // silent scream
    part(head, G.box, marble, [4, 3.4, 0], [1, 2, 1.1]);
    eyes(head, [3.9, 3.9, 0], 0xb6c94a, 0.6, 1.6);
    part(head, G.dome, armour, [0, 4, 0], [4.8, 5.1, 4.6]);
    for (const side of [-1, 1]) part(head, G.box, armour, [2.4, 1.6, side * 3.4], [2.6, 4.4, 1.1]);
    for (let i = 0; i < 6; i++) {
      const a = 0.35 + i * 0.44;
      part(head, G.blade, marble, [Math.cos(a) * 6, 4.2 + Math.sin(a) * 6.4, 0], [3, 1.6, 5], [0, 0, a]);
    }
    part(head, G.sphere, moss, [-2, 8, 2], [2.6, 1.4, 2.4]);
    const arms = [-1, 1].map(side => {
      const a = arm(torso, [0, 14.6, side * 10.6], marble, 9.5, 2.7);
      part(a.root, G.dome, armour, [0, 0.6, 0], [4.8, 4, 4.8]);
      part(a.joint, G.taper, armour, [0, -5, 0], [3, 7, 3], [PI, 0, 0]);
      a.root.rotation.x = -side * 0.3;
      return a;
    });
    part(arms[1].root, G.sphere, moss, [0, 3.6, 1], [3, 1.4, 3]);
    const shield = group(arms[0].joint, 1, -5, -3.4);
    part(shield, G.plate, marble, [0, 0, 0], [10, 10, 12.5], [HALF, 0, 0]);
    part(shield, G.torus, armour, [0, 0, -0.4], [10, 12.4, 10]);
    part(shield, G.sphere, armour, [0, 0, -1.2], [3, 3, 1.6]);
    part(shield, G.slab, crack, [2, 3, -1], [0.7, 9, 0.5], [0, 0, 0.6]);
    const sword = group(arms[1].end, 0, -2, 0);
    part(sword, G.blade, marble, [11.5, 0, 0], [10, 2.4, 5]);
    part(sword, G.box, armour, [1.6, 0, 0], [1.4, 6, 2]);
    part(sword, G.sphere, armour, [-3, 0, 0], 1.5);
    return finish(root, [marble, armour, cape], (e, rig) => {
      const t = Math.floor(e.anim * 7) / 7, gait = t * 5.5, wind = e.state === 'windup' ? 1 : 0; // held frames
      stride(legs, gait, rig.move, 0.5, 0.3);
      body.position.y = Math.abs(Math.cos(gait)) * 0.8 * rig.move;
      body.rotation.x = Math.sin(gait) * 0.07 * rig.move;
      torso.rotation.y = wind ? 0.5 : -0.2 + rig.move * 0.2;
      torso.rotation.z = wind ? 0.15 : -0.06;
      head.rotation.y = wind || rig.move > 0.3 ? 0 : HEAD_STEPS[Math.floor(e.anim * 0.8) % 4];
      arms[0].root.rotation.z = 1 - wind * 0.3;
      arms[0].joint.rotation.z = 0.9;
      arms[1].root.rotation.z = wind ? 2.7 : 0.5 - Math.sin(gait) * 0.3 * rig.move;
      arms[1].joint.rotation.z = wind ? 0.9 : 0.6;
      crack.color.setHex(0xb6c94a).multiplyScalar(0.55 + 0.45 * Math.abs(Math.sin(t * 2.4)) + wind * 0.3);
    });
  },
};
