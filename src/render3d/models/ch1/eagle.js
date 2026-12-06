// Aetos Kaukasios: giant bronze-plated eagle. Hovers on beating wings, dives, lands to buffet.
import { G, chain, fan, finish, group, lathe, limb, lit, newRoot, paint, part, sweep } from '../../modelkit.js';
import { HALF, PI, ease, mix, wing } from './common.js';

const BODY = [[0.01, -36], [12, -33], [22, -22], [27, -6], [26, 8], [20, 20], [13, 28], [0.01, 31]];
const BEAK = [[7, 1, 0], [15, 1.6, 0], [20, -1, 0], [21, -6.5, 0]];
const ROWS = [[12, 25.5], [1, 27.4], [-10, 26.4], [-21, 22.6]];
const SKY = { nova: 1, rain: 1, summon: 1, cast: 1, spiral: 1, beam: 1, blink: 1 };
const GROUND = 62, HOVER = 104;

export const EAGLE = {
  eagle() {
    const root = newRoot(), fly = group(root, 0, HOVER, 0), tilt = group(fly);
    const white = paint('feather', 0xeee4ca), bronze = paint('bronze', 0xffffff), verd = paint('steel', 0x7aa890), gold = paint('gold', 0xffffff);
    const beak = paint('gold', 0xd2b684), claw = paint('obsidian', 0xffffff), shank = paint('skin', 0xcbb272), gore = paint('skin', 0xa82424);
    const plate = paint('bronze', 0xb4ccb4), ichor = lit(0xffd257), spark = lit(0xbfe9ff);
    part(tilt, lathe('eagleBody', BODY), bronze, [0, 0, 0], [1, 1, 1.05]);
    part(tilt, G.sphere, white, [6, 23, 0], [15, 11, 16.5]);
    part(tilt, G.taper, white, [4, 33, 0], [12.5, 15, 12.5]);
    ROWS.forEach(([y, r], row) => {
      for (let c = -1; c <= 1; c++) {
        const a = c * 0.42 + (row % 2) * 0.2 - 0.1;
        part(tilt, G.blade, (row + c) % 2 ? verd : bronze, [Math.cos(a) * r, y, Math.sin(a) * r * 1.05], [7.5, 5.4, 6], [0, HALF - a, HALF]);
        if (row < 3) part(tilt, G.blade, (row + c) % 2 ? bronze : verd, [-Math.cos(a) * r, y + 4, Math.sin(a) * r * 1.05], [8, 5.6, 6], [0, -(HALF - a), HALF]);
      }
    });
    const blood = [[24.6, 13, 2, 5], [26.6, 5, -4, 4.4], [23, 17, -6, 3.6], [27, -3, 3, 3.4]].map(([x, y, z, s]) => part(tilt, G.sphere, ichor, [x, y, z], [1.6, s, s * 0.8]));
    const head = group(tilt, 6, 44, 0);
    part(head, G.sphere, white, [0, 0, 0], [11, 11, 10]);
    for (let i = 0; i < 4; i++) part(head, G.blade, gold, [-8 - (i % 2) * 2, 3 - i * 4, (i % 2 ? -1 : 1) * 3], [5, 2.4, 5], [0, 0, 2.4 + i * 0.25]);
    part(head, sweep('eagleBeak', BEAK, [5.2, 4.5, 3, 0.3], 10, 16), beak, [0, 0, 0]);
    part(head, G.sphere, gore, [21, -5.4, 0], [1.3, 2, 1.3]);
    const jaw = group(head, 6, -3, 0);
    part(jaw, G.box, beak, [6, -1.2, 0], [10, 2.4, 5.6]);
    const pupils = [-1, 1].map(side => {
      part(head, G.box, white, [6, 5, side * 6.4], [7, 2.4, 3.4], [0, 0, -0.3]);
      return part(head, G.sphere, spark, [7.4, 2.4, side * 7.4], 2);
    });
    const wings = [-1, 1].map(side => wing(tilt, [-2, 22, side * 20], side, { mat: bronze, cover: plate, bone: bronze, span: 52, nIn: 6, lenIn: 46, nOut: 7, lenOut: 84, width: 20, r: 5 }));
    const tailBase = group(tilt, -14, -28, 0);
    tailBase.rotation.z = PI + 1;
    const tail = fan(tailBase, [0, 0, 0], bronze, 7, 44, 12, 1.2, 0.1);
    tail.root.rotation.set(HALF, 0, -0.6);
    const legs = [-1, 1].map(side => {
      const l = limb(tilt, [4, -24, side * 11], { mat: white, len: 16, r: 8 }, { mat: shank, len: 16, r: 3.4 });
      part(l.joint, G.cyl, gold, [0, -9, 0], [4.8, 7, 4.8]);
      part(l.joint, G.blade, spark, [4.9, -9, 0], [2.6, 1, 1.4], [0, HALF, 1.1]);
      const foot = group(l.end);
      part(foot, G.sphere, shank, [0, -1, 0], [4.6, 3.4, 5]);
      for (let i = -1; i <= 1; i++) {
        part(foot, G.cyl, shank, [5, -1.6, i * 4.4], [1.9, 8, 1.9], [0, i * -0.4, HALF]);
        part(foot, G.cone, claw, [11.5, -2.6, i * 6.6], [2, 8, 2], [0, i * -0.4, -HALF - 0.4]);
      }
      part(foot, G.cone, claw, [-5.6, -2.2, 0], [1.9, 7, 1.9], [0, 0, HALF + 0.4]);
      return { root: l.root, joint: l.joint, foot };
    });
    const links = chain(legs[1].joint, [0, -11, 5.4], 3, 5, 1.1, 1.1, gold);
    let wind = 0, dive = 0, land = 0, rest = 0, gust = 0, sky = 0;
    return finish(root, [bronze, white, verd], (e, rig) => {
      const t = e.anim, s = e.state, ph = e.phase || 0;
      wind = ease(wind, s === 'wind', 0.15); dive = ease(dive, s === 'charge', 0.25); land = ease(land, s === 'slam' || s === 'rest', 0.15);
      rest = ease(rest, s === 'rest', 0.15); gust = ease(gust, s === 'cone' || s === 'volley' || s === 'slam'); sky = ease(sky, SKY[s] === 1, 0.12);
      const y = HOVER - (ph >= 2 ? 22 : 0) + Math.sin(t * 2.5) * 4 + sky * 30 + wind * 22;
      fly.position.y = mix(mix(y, 46, dive), GROUND, land);
      let pitch = -0.45 - rig.move * 0.3 + wind * 0.6 + sky * 0.7 + gust * 0.25;
      pitch = mix(mix(pitch, -1.3, dive), -0.1 - gust * 0.15, land);
      tilt.rotation.z = pitch;
      tilt.rotation.x = Math.sin(t * 1.3) * 0.08 * (1 - land);
      const beat = Math.sin(t * (5.5 + ph * 1.2 + gust * 4 + wind * 2)), amp = (0.55 + gust * 0.15) * (1 - dive) * (1 - rest);
      wings.forEach((w, i) => {
        const side = i ? 1 : -1;
        w.flap.rotation.x = -side * (0.1 + beat * amp + wind * 0.55 + sky * 0.35 + dive * 0.25 - rest * 1.25);
        w.plane.rotation.z = dive * 0.9 + rest * 0.55 - gust * (0.35 + beat * 0.3);
        w.hand.rotation.z = 0.1 - beat * 0.25 * amp + dive * 0.5 + rest * 1.3;
      });
      head.rotation.z = -pitch * 0.85 - rest * 0.45 + sky * 0.2;
      head.rotation.y = Math.sin(t * 0.9) * 0.25 * (1 - dive) + Math.sin(t * 8) * 0.1 * rest;
      jaw.rotation.z = -(wind + gust + sky) * 0.45 - Math.max(0, Math.sin(t * 1.7)) * 0.08;
      const eye = 2 + ph * 0.4 + sky * 1.2 + Math.sin(t * 20) * 0.2 * ph;
      pupils[0].scale.setScalar(eye); pupils[1].scale.setScalar(eye);
      const glow = 1 + Math.sin(t * 3) * 0.12 + ph * 0.15;
      for (let i = 0; i < blood.length; i++) blood[i].scale.x = 1.6 * glow;
      ichor.color.setHex(0xffd257).multiplyScalar(0.8 + 0.2 * glow);
      legs.forEach((l, i) => {
        const hang = mix(mix(0.25 + Math.sin(t * 2.5 + i) * 0.08, 0.7, dive), 0, land);
        l.root.rotation.z = hang - pitch + (1 - land) * 0.3;
        l.joint.rotation.z = -(1 - land) * (0.6 - dive * 0.4);
        l.foot.rotation.z = -(l.root.rotation.z + l.joint.rotation.z + pitch) + (1 - land) * 0.5 - dive * 0.9;
      });
      links.root.rotation.z = -HALF - legs[1].root.rotation.z - legs[1].joint.rotation.z - pitch + Math.sin(t * 4) * 0.3;
      links.joints[1].rotation.z = Math.sin(t * 5) * 0.3; links.joints[2].rotation.z = Math.sin(t * 6) * 0.4;
      tail.root.scale.y = 1 + (wind + land) * 0.3 - dive * 0.3;
    });
  },
};
