// Asterion the Minotaur: hunched bull-headed giant with a labrys; drops to all fours in his last phase.
import { G, TAU, chain, drape, eyes, finish, group, lathe, lit, newRoot, paint, part, sweep } from '../../modelkit.js';
import { HALF, PI, arm, clamp01, ease, hoofLeg, mirror, mix, poseHoofLeg } from './common.js';

const TORSO = [[10, 0], [12, 6], [17, 17], [19.5, 26], [16, 33], [9, 37], [0.01, 38.5]];
const HORN = [[0, 0, 0], [1, 2, 6], [6, 5, 11], [14, 8, 12], [19, 12, 10]];
const ROAR = { nova: 1, summon: 1, rain: 1, cast: 1 };
const POINT = { volley: 1, cone: 1, beam: 1 };

export const MINOTAUR = {
  minotaur() {
    const root = newRoot(), spin = group(root), body = group(spin);
    const hide = paint('fur', 0x7a4c3a), dark = paint('fur', 0x4c3c3a), horn = paint('bone', 0x5a4e46), tip = paint('bone', 0xd8ceb8), hoof = paint('bone', 0xa49278);
    const bronze = paint('bronze', 0xffffff), gold = paint('gold', 0xffffff), cloth = paint('cloth', 0xa02c2c), iron = paint('iron', 0x9aa0b0);
    const wood = paint('wood', 0xffffff), steel = paint('steel', 0xccd0d8), scar = paint('skin', 0xa04a38), brand = lit(0xffb04a);
    const legs = [-1, 1].map(side => hoofLeg(spin, [-2, 45, side * 10], dark, hoof, 2.2, 1.3));
    const hips = group(body, 0, 45, 0);
    part(hips, G.sphere, dark, [0, 0, 0], [12, 10, 15]);
    part(hips, G.cyl, bronze, [0, 5, 0], [13, 6.4, 15.6]);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + 0.3;
      part(hips, G.slab, gold, [Math.cos(a) * 13.3, 5, Math.sin(a) * 15.9], [1, 3.2, 3.4], [0, -a, 0]);
    }
    part(hips, G.plate, gold, [13.6, 5, 0], [5, 6, 5], [0, 0, HALF]);
    const clothF = part(hips, drape('minoClothF', 15, 27, -0.05, 0.25, 1.2), cloth, [13, 3, 0], 1);
    const clothB = part(hips, drape('minoClothB', 18, 25, 0.1, 0.2, 1.2), cloth, [-12, 3, 0], 1);
    const torso = group(hips, 0, 7, 0);
    part(torso, lathe('minoTorso', TORSO), hide, [0, 0, 0], [1, 1, 1.3]);
    for (const side of [-1, 1]) part(torso, G.sphere, hide, [12.5, 25, side * 8.4], [7.4, 7, 9.4]);
    part(torso, G.sphere, dark, [14, 14, 0], [5, 9, 6]);
    part(torso, G.sphere, dark, [-6, 33, 0], [14, 10, 16.5]);
    for (let i = 0; i < 4; i++) part(torso, G.cone, dark, [-10 + i * 5, 42.5 - i * 0.6, 0], [3, 7, 2.6], [0, 0, 0.5]);
    part(torso, G.slab, scar, [18.6, 20, 9], [0.7, 9, 1.3], [0.8, 0.35, 0]);
    part(torso, G.slab, scar, [18.2, 16, -7], [0.7, 7, 1.2], [-0.6, -0.3, 0]);
    part(torso, G.slab, scar, [-16.4, 14, -10], [0.7, 9, 1.3], [0.7, -0.5, 0]);
    const star = group(torso, -19.6, 22, 0);
    for (let i = 0; i < 4; i++) part(star, G.blade, brand, [0, 0, 0], [i % 2 ? 4.6 : 7.4, 1.2, 1.4], [i * PI / 4, HALF, 0]);
    part(star, G.sphere, brand, [0, 0, 0], [0.5, 2, 2]);
    const head = group(torso, 13, 36, 0);
    part(head, G.box, dark, [2, 0, 0], [12, 11, 11]);
    part(head, G.box, dark, [10.4, -4, 0], [9.4, 7.6, 8.2]);
    part(head, G.sphere, horn, [14.6, -3.4, 0], [1.7, 3, 3.6]);
    part(head, G.torus, gold, [15, -7.4, 0], 2.7, [0, HALF, 0]);
    part(head, G.box, dark, [7, 3.6, 0], [3, 2.4, 11.6]);
    part(head, G.cone, dark, [0, 7, 0], [4, 6, 4], [0, 0, 0.5]);
    const pupils = eyes(head, [7.9, 1.4, 0], 0xffb04a, 1.3, 4.5);
    for (const side of [-1, 1]) {
      part(head, G.blade, dark, [-1, 1.6, side * 7.6], [4.6, 2, 6], [0, HALF, side * 0.4]);
      part(head, sweep(`minoHorn${side}`, side > 0 ? HORN : mirror(HORN), [3.3, 3, 2.3, 1.4, 0.2], 9, 18), horn, [0, 4, side * 4.6]);
      part(head, G.torus, bronze, [1.4, 6.4, side * 11], 3.5, [side * -0.3, 0, 0]);
      part(head, G.torus, bronze, [3.4, 7.6, side * 13.4], 3.2, [side * -0.5, side * 0.5, 0]);
      part(head, G.cone, tip, [18.4, 15.6, side * 14.8], [1.2, 3.4, 1.2], [side * -0.3, 0, -0.9]);
    }
    const arms = [-1, 1].map(side => {
      const a = arm(torso, [2, 29, side * 22], hide, 19, 7, dark);
      part(a.root, G.sphere, hide, [0, 1, 0], [9, 9, 9]);
      part(a.joint, G.cyl, bronze, [0, -12.4, 0], [6.5, 5, 6.5]);
      part(a.joint, G.cyl, iron, [0, -16.4, 0], [6.9, 2.6, 6.9]);
      const links = chain(a.joint, [0, -17, side * 6.4], 3, 4.4, 1.2, 1.1, iron);
      return { root: a.root, joint: a.joint, end: a.end, links, side };
    });
    const axe = group(arms[1].end, 0, -5, 0);
    part(axe, G.cyl, wood, [0, 10, 0], [1.8, 62, 1.8]);
    part(axe, G.sphere, bronze, [0, -21, 0], 2.8);
    for (const sx of [-1, 1]) {
      part(axe, G.plate, steel, [sx * 8, 34, 0], [9, 8, 11.5], [HALF, 0, 0]);
      part(axe, G.plate, bronze, [sx * 5.4, 34, 0], [5.6, 15, 7.6], [HALF, 0, 0]);
    }
    part(axe, G.sphere, gold, [0, 34, 0], [3.2, 5, 3.2]);
    part(axe, G.wedge, gold, [0, 44, 0], [1.8, 7, 1.8]);
    let wind = 0, charge = 0, rest = 0, slam = 0, whirl = 0, roar = 0, four = 0, point = 0, turn = 0;
    return finish(root, [hide, dark], (e, rig) => {
      const t = e.anim, s = e.state, ph = e.phase || 0;
      wind = ease(wind, s === 'wind'); charge = ease(charge, s === 'charge', 0.3); rest = ease(rest, s === 'rest');
      slam = ease(slam, s === 'slam', 0.3); whirl = ease(whirl, s === 'spiral'); roar = ease(roar, ROAR[s] === 1);
      point = ease(point, POINT[s] === 1); four = ease(four, ph >= 2, 0.1);
      const strike = s === 'slam' ? clamp01(1 - e.st / 0.2) : 0;
      const move = Math.max(rig.move, charge), gait = t * (8 + charge * 6 + four * 3), sw = Math.sin(gait) * move;
      turn = whirl > 0.02 ? (turn + whirl * 0.32) % TAU : turn * 0.8;
      spin.rotation.y = turn;
      legs.forEach((l, i) => {
        const d = i ? -1 : 1, paw = i ? wind * (0.3 + Math.sin(t * 11) * 0.5) : 0;
        poseHoofLeg(l, d * sw * 0.55 - paw, Math.max(0, d * Math.cos(gait)) * move * 0.8 + four * 0.45 + (i ? wind * 0.3 : 0));
      });
      body.position.y = Math.abs(Math.cos(gait)) * 2.4 * move - four * 5 - rest * 3 + Math.sin(t * 1.8) * 0.5;
      let pitch = -0.22 + Math.sin(t * 1.8) * 0.025 * (1 + ph);
      pitch = mix(pitch, -1.4, four); pitch = mix(pitch, -0.75, wind); pitch = mix(pitch, -0.95, charge * (1 - four));
      pitch = mix(pitch, 0.1 - strike * 0.7, slam * (1 - four)); pitch = mix(pitch, pitch + 0.3, roar); pitch = mix(pitch, -0.6, rest * (1 - four));
      torso.rotation.z = pitch;
      clothF.rotation.z = pitch * 0.25 + sw * 0.2; clothB.rotation.z = -charge * 0.6 - Math.abs(sw) * 0.2;
      head.rotation.z = -0.15 + four * 0.75 - wind * 0.35 - charge * 0.3 * (1 - four) + roar * 0.65 - rest * 0.4 - point * 0.25;
      head.rotation.x = Math.sin(t * 7) * 0.22 * rest;
      head.rotation.y = Math.sin(t * 0.9) * 0.2 * (1 - charge - wind);
      const eye = 1.3 + ph * 0.3 + roar * 0.5 + wind * 0.4;
      pupils[0].scale.setScalar(eye); pupils[1].scale.setScalar(eye);
      for (const a of arms) {
        const right = a.side > 0, d = right ? 1 : -1;
        let aw = 0.1 - d * sw * 0.3;
        aw = mix(aw, -d * Math.sin(gait) * 0.55 * move + 0.1, four); aw = mix(aw, -0.3, wind); aw = mix(aw, -0.6, charge * (1 - four));
        aw = mix(aw, 2.9 - strike * 1.9, slam); aw = mix(aw, 0.4, roar); if (!right) aw = mix(aw, 1.5, point);
        a.root.rotation.z = aw - pitch;
        a.root.rotation.x = -a.side * (0.3 + roar * 0.7 + whirl * 1.1 - slam * 0.45 - four * 0.2);
        a.joint.rotation.z = 0.35 + roar * 1.1 + slam * 0.3 - four * 0.2 - whirl * 0.3;
        a.links.root.rotation.z = -HALF - a.root.rotation.z - a.joint.rotation.z - pitch + Math.sin(t * 4 + d) * 0.25;
        a.links.joints[1].rotation.z = Math.sin(t * 5 + d) * 0.3; a.links.joints[2].rotation.z = Math.sin(t * 6 + d) * 0.4;
      }
      let ang = -0.35 + Math.sin(t * 1.8) * 0.04;
      ang = mix(ang, 0.3, wind); ang = mix(ang, 1.9, charge); ang = mix(ang, 0.6 - strike * 2.3, slam); ang = mix(ang, -0.9, roar); ang = mix(ang, -1.35, rest);
      axe.rotation.z = mix(ang - pitch - arms[1].root.rotation.z - arms[1].joint.rotation.z, -1.2, whirl);
      axe.visible = four < 0.5;
      const glow = 1 + ph * 0.3 + Math.sin(t * (3 + ph * 2)) * 0.08 * (1 + ph);
      star.scale.set(1, glow, glow);
      brand.color.setHex(0xffb04a).multiplyScalar(0.75 + 0.25 * glow);
    });
  },
};
