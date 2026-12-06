// Clockwork monsters. Each builder returns { root, mats, anim(entity, rig) } via finish();
// `rig.move` (0..1) is how fast the entity is walking.
import { gearGeo } from '../gfx.js';
import { G, TAU, finish, glass, group, lathe, limb, lit, newRoot, paint, part } from '../modelkit.js';

const SHELL = [[0.01, 0], [6, 0.6], [9.6, 3], [10.4, 6], [8.6, 9.4], [5, 11.4], [0.01, 12]];
const BARREL = [[9, 0], [15, 3], [18.5, 12], [19, 22], [16.5, 31], [11, 36], [0.01, 37.5]];
const COAT = [[8, 0], [10.5, 3], [11.6, 10], [9.6, 17], [6.4, 20], [0.01, 21]];
const LANTERN = [[0.01, 0], [4, 0.6], [6.4, 3], [6.8, 8], [5.4, 11], [0.01, 12]];

export const MONSTERS = {
  // Low armoured beetle: plated shell, mandibles, six jointed legs.
  crawler() {
    const root = newRoot(), body = group(root);
    const shell = paint('steel', 0x7c98d8), brass = paint('brass', 0xffffff), dark = paint('iron', 0x9aa6d0);
    part(body, lathe('shell', SHELL), shell, [-1, 4, 0], [1.25, 1, 1], [0, 0, -0.12]);
    part(body, G.dome, brass, [-7, 9.5, 0], [6.6, 5.4, 7.6], [0, 0, 0.25]);
    part(body, G.torus, dark, [-1, 9, 0], [9.6, 9.6, 9.6], [Math.PI / 2, 0, 0.1]);
    const head = group(body, 10, 8, 0);
    part(head, G.sphere, shell, [0, 0, 0], [5.6, 4.8, 6.4]);
    part(head, G.dome, brass, [0.6, 1.6, 0], [5, 3.6, 5.6]);
    const jaws = [-1, 1].map(side => part(head, G.spike, brass, [5.6, -1.6, side * 3.4], [1.5, 7, 1.5], [0, side * 0.5, -1.75]));
    for (const side of [-1, 1]) part(head, G.sphere, lit(0xff4326), [4.2, 1.6, side * 3], 1.9);
    part(body, G.cyl, dark, [-12, 9, 0], [1.6, 6, 1.6], [0, 0, 0.9]);
    const legs = [];
    for (let i = -1; i <= 1; i++) for (const side of [-1, 1]) {
      const hip = group(body, i * 6.4 - 1, 8, side * 7.4);
      part(hip, G.sphere, brass, [0, 0, 0], 2.3);
      part(hip, G.cyl, dark, [0, 1.6, side * 4.6], [1.5, 9.5, 1.5], [side * 1.15, 0, 0]);
      const knee = group(hip, 0, 3.6, side * 9);
      part(knee, G.sphere, brass, [0, 0, 0], 1.9);
      part(knee, G.spike, dark, [0, -5.4, side * 2.2], [1.5, 12, 1.5], [side * 0.4 + Math.PI, 0, 0]);
      legs.push({ hip, phase: i * 2.1 + (side > 0 ? 0 : Math.PI) });
    }
    return finish(root, [shell, brass], (e, rig) => {
      const gait = 6 + rig.move * 12, wind = e.state === 'windup';
      for (const l of legs) {
        l.hip.rotation.y = Math.sin(e.anim * gait + l.phase) * (0.15 + rig.move * 0.45);
        l.hip.rotation.x = Math.cos(e.anim * gait + l.phase) * 0.14 * (0.3 + rig.move);
      }
      body.position.y = Math.abs(Math.sin(e.anim * gait)) * 1.4 * rig.move + (wind ? 3 : 0);
      body.rotation.z = wind ? 0.32 : Math.sin(e.anim * gait * 0.5) * 0.03;
      head.rotation.z = wind ? -0.3 : 0;
      jaws.forEach((j, i) => { j.rotation.y = (i ? 1 : -1) * (wind ? 0.95 : 0.5 + Math.sin(e.anim * 9) * 0.12); });
    });
  },

  // Squat rifleman in a long coat with one big lens.
  gunner() {
    const root = newRoot(), body = group(root);
    const coat = paint('cloth', 0xd8793a), dark = paint('iron', 0xa0a8cc), brass = paint('brass', 0xffffff), strap = paint('leather', 0xc8a078);
    const legs = [-1, 1].map(side => {
      const l = limb(root, [0, 13, side * 5], { mat: dark, len: 6, r: 2.8 }, { mat: dark, len: 5, r: 2.4 });
      part(l.end, G.box, dark, [1.6, -1.6, 0], [8.4, 4, 5.6]);
      return l;
    });
    const torso = group(body, 0, 11, 0);
    part(torso, lathe('gcoat', COAT), coat, [0, 0, 0], [1, 1, 1.05]);
    part(torso, G.torus, strap, [0, 9, 0], [11.4, 11.4, 11.4], [1.2, 0, 0.4]);
    part(torso, G.cyl, brass, [-7.4, 9, -5], [3.6, 6, 3.6], [0.3, 0, 0]);
    const head = group(torso, 0, 19.5, 0);
    part(head, G.sphere, dark, [0, 3, 0], [6.6, 5.6, 6.6]);
    part(head, G.dome, brass, [0, 4.6, 0], [8.4, 4.4, 8.4]);
    part(head, G.cyl, brass, [5.4, 2.6, 0], [3.6, 3, 3.6], [0, 0, Math.PI / 2]);
    const eye = part(head, G.sphere, lit(0xff5a3a), [6.6, 2.6, 0], 2.6);
    const gun = group(torso, 4, 9, 9);
    part(gun, G.cyl, dark, [9, 0, 0], [2.6, 26, 2.6], [0, 0, Math.PI / 2]);
    part(gun, G.box, strap, [-2, -1.6, 0], [9, 5, 3.4]);
    part(gun, G.cyl, brass, [4, 0, 0], [3.6, 5, 3.6], [0, 0, Math.PI / 2]);
    part(gun, G.flare, brass, [22.6, 0, 0], [3.8, 3, 3.8], [0, 0, -Math.PI / 2]);
    part(gun, G.cyl, brass, [3, -4.4, 0], [3.4, 2.4, 3.4]);
    return finish(root, [coat], (e, rig) => {
      const aim = e.state === 'aim', gait = e.anim * 9, sw = Math.sin(gait);
      legs.forEach((l, i) => {
        const s = (i ? -sw : sw) * rig.move;
        l.root.rotation.z = s * 0.7;
        l.joint.rotation.z = -Math.max(0, (i ? -1 : 1) * Math.cos(gait)) * 0.9 * rig.move;
      });
      body.position.y = Math.abs(Math.cos(gait)) * 1.5 * rig.move;
      body.rotation.z = aim ? 0.16 : -0.08 * rig.move;
      gun.position.x = aim ? 7 : 4;
      gun.rotation.z = aim ? 0 : -0.25;
      head.rotation.y = aim ? 0 : Math.sin(e.anim * 1.3) * 0.35;
      eye.scale.setScalar(aim ? 4.4 + Math.sin(e.anim * 40) * 0.8 : 2.6);
    });
  },

  // Walking furnace: barrel body, grill belly, smokestacks, piston fists.
  brute() {
    const root = newRoot(), body = group(root);
    const hull = paint('steel', 0x4fb0a6), dark = paint('iron', 0xa8b2d8), brass = paint('brass', 0xffffff), fire = lit(0xff7a1f);
    const legs = [-1, 1].map(side => {
      const l = limb(root, [-2, 16, side * 11], { mat: dark, len: 7, r: 5 }, { mat: dark, len: 6, r: 4.4 });
      part(l.end, G.box, dark, [2, -2.6, 0], [15, 6.4, 11]);
      part(l.end, G.sphere, brass, [8, -2.4, 0], [4.4, 3.6, 5.4]);
      return l;
    });
    const torso = group(body, 0, 12, 0);
    part(torso, lathe('barrel', BARREL), hull, [0, 0, 0], [1, 1, 1.04]);
    for (const y of [5, 20, 30]) part(torso, G.torus, brass, [0, y, 0], y === 20 ? 19.4 : y === 5 ? 16.6 : 17, [Math.PI / 2, 0, 0]);
    // furnace mouth
    part(torso, G.cyl, lit(0x1a0c06), [15.6, 15, 0], [8.4, 4, 8.4], [0, 0, Math.PI / 2]);
    part(torso, G.torus, brass, [17.4, 15, 0], [8.8, 8.8, 8.8], [0, Math.PI / 2, 0]);
    const grill = [-1, 0, 1].map(i => part(torso, G.cyl, fire, [17.8, 15 + i * 4.6, 0], [1.3, 13 - Math.abs(i) * 3, 1.3], [Math.PI / 2, 0, 0]));
    for (const z of [-5, 0, 5]) part(torso, G.cyl, dark, [18.6, 15, z], [0.9, 15, 0.9]);
    // head sunk between the shoulders
    const head = group(torso, 2, 36, 0);
    part(head, G.dome, dark, [0, 0, 0], [8, 7, 8]);
    part(head, G.box, lit(0x1a0c06), [5.6, 2.6, 0], [3, 2.6, 9]);
    for (const side of [-1, 1]) part(head, G.sphere, lit(0xffd24a), [6.6, 2.6, side * 2.6], 1.5);
    const stacks = [-1, 1].map(side => {
      part(torso, G.cyl, dark, [-10, 38, side * 7], [3, 14, 3], [0, 0, 0.12]);
      return part(torso, G.flare, brass, [-10.8, 45.6, side * 7], [4.2, 3, 4.2], [0, 0, 0.12]);
    });
    const arms = [-1, 1].map(side => {
      const arm = group(torso, 2, 27, side * 23);
      part(arm, G.dome, brass, [0, 2, 0], [9, 8, 9], [side * -0.3, 0, 0]);
      part(arm, G.cyl, dark, [8, -4, 0], [4.4, 16, 4.4], [0, 0, Math.PI / 2 - 0.4]);
      const fist = group(arm, 17, -8, 0);
      part(fist, G.cyl, brass, [-3, 0, 0], [3, 9, 3], [0, 0, Math.PI / 2]);
      part(fist, G.box, hull, [5, 0, 0], [13, 13, 13]);
      part(fist, G.box, brass, [11.6, 0, 0], [3, 10, 10]);
      return { arm, fist };
    });
    return finish(root, [hull], (e, rig) => {
      const wind = e.state === 'wind', charge = e.state === 'charge', swing = e.state === 'windup', gait = e.anim * 6, sw = Math.sin(gait);
      legs.forEach((l, i) => {
        l.root.rotation.z = (i ? -sw : sw) * 0.55 * rig.move;
        l.joint.rotation.z = -Math.max(0, (i ? -1 : 1) * Math.cos(gait)) * 0.8 * rig.move;
      });
      body.position.y = Math.abs(Math.cos(gait)) * 2.6 * rig.move;
      body.rotation.z = wind ? 0.3 : charge ? -0.38 : swing ? 0.2 : -0.06 * rig.move;
      body.rotation.y = swing ? 0.5 : sw * 0.08 * rig.move;
      arms.forEach((a, i) => {
        a.arm.rotation.z = charge ? 0.5 : wind ? -0.5 : swing && i ? 1.3 : Math.sin(gait + i * Math.PI) * 0.35 * rig.move;
        a.fist.position.x = 17 + (charge ? 9 : wind ? -5 : 0);
      });
      const hot = wind || charge ? 1 : 0.5 + Math.sin(e.anim * 4) * 0.1;
      fire.color.setRGB(1, 0.25 + hot * 0.62, hot * 0.32);
      grill.forEach((g, i) => { g.scale.x = g.scale.z = 1.3 * (0.8 + hot * 0.5 + Math.sin(e.anim * 20 + i) * 0.1); });
      stacks.forEach((s, i) => { s.scale.y = 3 * (1 + Math.sin(e.anim * 12 + i * 2) * 0.12 * (0.4 + hot)); });
    });
  },

  // Floating caged lantern that runs at you and bursts.
  wisp() {
    const root = newRoot(), hover = group(root);
    const cage = paint('iron', 0xd8a070), brass = paint('brass', 0xffffff), core = lit(0xffb040), flameMat = lit(0xff6a1f);
    part(hover, G.dome, brass, [0, 6, 0], [8.4, 5, 8.4]);
    part(hover, G.cone, brass, [0, 12.6, 0], [2.4, 5, 2.4]);
    part(hover, G.torus, cage, [0, 15.6, 0], [2.8, 2.8, 2.8]);
    part(hover, G.cyl, brass, [0, -7, 0], [7.6, 1.8, 7.6]);
    part(hover, G.spike, brass, [0, -11, 0], [3.6, 6, 3.6], [Math.PI, 0, 0]);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      part(hover, G.cyl, cage, [Math.cos(a) * 7.4, -0.5, Math.sin(a) * 7.4], [0.9, 13, 0.9]);
    }
    part(hover, lathe('lantern', LANTERN), glass(0xffe2a0, 0.22), [0, -6.4, 0], [0.86, 1, 0.86]);
    const ball = part(hover, G.sphere, core, [0, -1, 0], 4.6);
    const flames = [0, 1, 2].map(i => part(hover, G.cone, i === 2 ? lit(0xfff2b3) : flameMat, [0, 1.5, 0], [3.4 - i, 8 - i * 2, 3.4 - i]));
    return finish(root, [cage, brass], e => {
      hover.position.y = 26 + Math.sin(e.anim * 5) * 3;
      hover.rotation.y = e.anim * 2.4;
      hover.rotation.z = Math.sin(e.anim * 3.3) * 0.16;
      const fuse = e.state === 'fuse', pulse = fuse ? 1.4 + Math.sin(e.anim * 50) * 0.5 : 1 + Math.sin(e.anim * 9) * 0.1;
      ball.scale.setScalar(4.6 * pulse);
      flames.forEach((f, i) => { f.scale.y = (8 - i * 2) * (1 + Math.sin(e.anim * (15 + i * 5) + i) * 0.25) * (fuse ? 1.5 : 1); });
      core.color.setHex(fuse && Math.sin(e.anim * 50) > 0 ? 0xffffff : 0xffb040);
    });
  },

  // Hovering tesla pylon: clawed base, stacked coils, a crystal and orbiting sparks.
  conduit() {
    const root = newRoot(), spin = group(root, 0, 0, 0);
    const stone = paint('iron', 0x8a9ae0), gem = paint('steel', 0x58dcf0, { emissive: 0x1a6a8a, emissiveIntensity: 0.7 }), brass = paint('brass', 0xffffff), orb = lit(0xc8f8ff);
    part(root, G.flare, stone, [0, 9, 0], [9, 8, 9]);
    part(root, G.cyl, brass, [0, 13.6, 0], [9.6, 1.6, 9.6]);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.78;
      part(root, G.spike, stone, [Math.cos(a) * 8, 3.4, Math.sin(a) * 8], [2.4, 9, 2.4], [Math.sin(a) * 0.7 + Math.PI, 0, -Math.cos(a) * 0.7]);
    }
    const coils = [0, 1, 2].map(i => part(spin, G.ring, brass, [0, 18 + i * 5, 0], 7.4 - i * 1.4, [Math.PI / 2, 0, 0]));
    part(root, G.cyl, stone, [0, 22, 0], [2.2, 16, 2.2]);
    const crystal = part(root, G.octa, gem, [0, 39, 0], [8, 15, 8]);
    const shards = [0, 1, 2].map(i => part(root, G.octa, gem, [0, 0, 0], [2.4, 5, 2.4]));
    const orbs = [0, 1, 2].map(() => part(root, G.sphere, orb, [0, 0, 0], 2.4));
    return finish(root, [gem], e => {
      const t = e.anim;
      spin.rotation.y = t * 2;
      coils.forEach((c, i) => { c.position.y = 18 + i * 5 + Math.sin(t * 4 + i * 1.3) * 1.2; });
      crystal.rotation.y = t * 1.5;
      crystal.position.y = 39 + Math.sin(t * 3) * 2.4;
      shards.forEach((s, i) => {
        const a = -t * 1.2 + (i / 3) * TAU;
        s.position.set(Math.cos(a) * 12, 40 + Math.sin(t * 2 + i) * 4, Math.sin(a) * 12);
        s.rotation.set(t, t * 1.3, 0.4);
      });
      orbs.forEach((o, i) => {
        const a = t * 3.4 + (i / 3) * TAU;
        o.position.set(Math.cos(a) * 17, 30 + Math.sin(a * 1.3) * 9, Math.sin(a) * 17);
      });
    });
  },

  // The boss: a crowned clockwork colossus built from stacked, counter-rotating gears.
  warden() {
    const root = newRoot(), spin = group(root);
    const iron = paint('iron', 0xb0b8e8), brass = paint('brass', 0xffffff), dark = paint('iron', 0x70789c), core = lit(0xff5a3a);
    const g1 = part(spin, gearGeo(16, 0.28, 0.4), iron, [0, 11, 0], [48, 48, 48]);
    const g2 = part(spin, gearGeo(12, 0.4, 0.34), brass, [0, 30, 0], [36, 36, 36]);
    const g3 = part(spin, gearGeo(9, 0.5, 0.34), iron, [0, 50, 0], [25, 25, 25]);
    part(root, G.cyl, dark, [0, 30, 0], [11, 58, 11]);
    for (const y of [20, 40]) part(root, G.torus, brass, [0, y, 0], [12.4, 12.4, 12.4], [Math.PI / 2, 0, 0]);
    // furnace heart in a caged chest
    const heart = part(root, G.sphere, core, [0, 68, 0], 11);
    part(root, G.torus, brass, [0, 68, 0], [15.6, 15.6, 15.6], [Math.PI / 2, 0, 0]);
    part(root, G.torus, brass, [0, 68, 0], [15.6, 15.6, 15.6], [0, 0, 0]);
    part(root, G.torus, brass, [0, 68, 0], [15.6, 15.6, 15.6], [0, Math.PI / 2, 0]);
    // crown
    const crown = group(root, 0, 84, 0);
    part(crown, G.cyl, brass, [0, 0, 0], [10, 3.4, 10]);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      part(crown, G.spike, brass, [Math.cos(a) * 8.6, 6, Math.sin(a) * 8.6], [2.4, 10, 2.4]);
    }
    part(crown, G.gem, core, [0, 5, 0], 3.6);
    // buttress legs
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.78;
      part(root, G.taper, dark, [Math.cos(a) * 39, 10, Math.sin(a) * 39], [8, 20, 8]);
      part(root, G.dome, brass, [Math.cos(a) * 39, 20, Math.sin(a) * 39], [8.6, 5, 8.6]);
    }
    // shoulder cannons
    const cannons = [-1, 1].map(side => {
      const c = group(root, 8, 60, side * 26);
      part(c, G.sphere, iron, [0, 0, 0], 9);
      part(c, G.cyl, dark, [14, 0, 0], [6, 30, 6], [0, 0, Math.PI / 2]);
      part(c, G.flare, brass, [30, 0, 0], [8.4, 6, 8.4], [0, 0, -Math.PI / 2]);
      part(c, G.torus, brass, [10, 0, 0], [7, 7, 7], [0, Math.PI / 2, 0]);
      return c;
    });
    return finish(root, [iron, brass], e => {
      const t = e.anim, enraged = e.life < e.maxLife * 0.35, rate = enraged ? 1.8 : 1;
      spin.rotation.y = e.ang; // cancel the facing so the gears turn freely
      g1.rotation.y = t * 0.8 * rate; g2.rotation.y = -t * 1.4 * rate; g3.rotation.y = t * 2.2 * rate;
      heart.scale.setScalar(11 + Math.sin(t * (enraged ? 14 : 6)) * 1.8);
      core.color.setHex(enraged && Math.sin(t * 14) > 0 ? 0xffffff : 0xff5a3a);
      crown.rotation.y = -t * 0.6;
      crown.position.y = 84 + Math.sin(t * 2) * 1.5;
      const recoil = e.state === 'chase' ? Math.max(0, (e.fireT || 0) - 0.65) * 30 : 0;
      cannons.forEach((c, i) => { c.position.x = 8 - recoil; c.rotation.z = e.state === 'slam' ? 0.5 : Math.sin(t * 1.5 + i) * 0.06; });
      root.position.y = e.state === 'wind' ? 6 : 0;
    });
  },
};
