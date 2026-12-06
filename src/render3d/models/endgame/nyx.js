// Nyx: tall lightless woman under a cloak of night, black wings, crescent-and-stars crown.
import { G, drape, finish, group, lathe, limb, lit, newRoot, paint, part } from '../../modelkit.js';
import { PI, clamp, cos, mix, rng, setFold, sin, specks, tube, wing } from './shared.js';

const ROBE = [[29, 0], [25, 6], [16, 30], [11.5, 56], [10, 74], [12.5, 85], [14, 93], [9, 100], [4.4, 104], [0.01, 105]];
const CLOAK = { w: 30, h: 100, bend: 0.85, flare: 2.4 };
const PANELS = [-1.1, -0.55, 0, 0.55, 1.1];

/** A point on the upper face of a drape() panel: k 0..1 down its length, u -0.5..0.5 across. */
const onDrape = (d, k, u) => [0.9 - d.bend * d.h * k * k - u * u * d.w * 0.25, -d.h * k, u * d.w * (1 + d.flare * k)];

export function nyx() {
  const root = newRoot(), body = group(root);
  const black = paint('marble', 0x101016), robe = paint('cloth', 0x343a86), robeD = paint('cloth', 0x1c2052), night = paint('cloth', 0x20286a);
  const feather = paint('feather', 0x34343f), gold = paint('gold', 0xffffff), pale = paint('marble', 0xf0f0f6), coal = paint('marble', 0x24242c);
  const star = lit(0xffffff), starB = lit(0xc9d6ff), moon = lit(0xe8ecff), milky = lit(0x3a3f86);
  const rnd = rng(31);

  // cloak of night: five wide panels of sky fanning out behind her
  const cloak = group(body, -8, 99, 0), panels = [], cloakStars = [];
  PANELS.forEach((yaw, i) => {
    const g = group(cloak);
    g.rotation.y = yaw;
    const m = part(g, drape('nyCloak', CLOAK.w, CLOAK.h, CLOAK.bend, CLOAK.flare, 1.2), night, [0, 0, 0]);
    const pts = [];
    for (let n = 0; n < 9; n++) pts.push(onDrape(CLOAK, 0.3 + rnd() * 0.68, (rnd() - 0.5) * 0.9));
    cloakStars.push(...specks(m, i % 2 ? star : starB, pts, 1.5));
    if (i === 2) for (let n = 0; n < 5; n++) { // the milky way down the middle
      const p = onDrape(CLOAK, 0.3 + n * 0.15, sin(n * 1.7) * 0.12);
      part(m, G.sphere, milky, [p[0] - 0.4, p[1], p[2]], [9, 1, 7 + n * 2], [0, 0, 0.9 + n * 0.12]).castShadow = false;
    }
    panels.push(m);
  });

  // robe and body
  part(body, lathe('nyRobe', ROBE, 22), robe, [0, 0, 0], [0.84, 1, 1.08]);
  part(body, G.slab, black, [9.2, 62, 0], [3, 62, 6.4], [0, 0, -0.06]);
  const hems = [-1, 1].map(side => part(body, drape('nyHem', 15, 84, -0.1, 0.9, 1), robeD, [7.5, 90, side * 8.4], 1, [0, side * -0.3, 0]));
  for (const side of [-1, 1]) part(body, tube(`nyTrim${side}`, [[5, 102, side * 3], [9, 94, side * 5.4], [10.5, 78, side * 4.2], [10.4, 60, side * 4.4]], [1.5, 1.1], 6, 14), gold, [0, 0, 0]);
  part(body, G.torus, gold, [1, 71, 0], [10.6, 10.6, 11.6], [PI / 2 + 0.08, 0, 0]);
  const torso = group(body, 0, 96, 0);
  const arms = [-1, 1].map(side => {
    const l = limb(torso, [1, -1, side * 13.5], { mat: robe, len: 22, r: 4 }, { mat: black, len: 20, r: 2.9 });
    part(l.root, G.flare, robeD, [0, -17, 0], [6.6, 14, 6.6]);
    part(l.joint, drape('nySleeve', 9, 26, 0.1, 0.8, 0.8), robeD, [-2, -1, 0], 1, [0, 0, 0.2]);
    part(l.joint, G.torus, gold, [0, -15, 0], 3.1, [PI / 2, 0, 0]);
    part(l.end, G.sphere, black, [0, -3, 0], [2.9, 4.2, 3.2]);
    for (let f = -1; f <= 1; f++) part(l.end, G.capsule, black, [0.5, -8.6, f * 2], [0.9, 2.6, 0.9], [0, 0, 0.15]);
    return l;
  });
  // Sleep and Death asleep against her
  const twins = group(torso, 13, -21, 0);
  for (const [side, mat] of [[-1, pale], [1, coal]]) {
    part(twins, G.capsule, mat, [0, -2, side * 5.4], [3.6, 6, 3.6], [0.25 * side, 0, 0.3]);
    part(twins, G.sphere, mat, [1.2, 6.2, side * 4], 3.5);
  }

  // head: star eyes, no hair, only sky
  const head = group(torso, 1, 6, 0);
  part(head, G.cyl, black, [0, 3, 0], [3, 8, 3]);
  part(head, G.sphere, black, [0.8, 13.5, 0], [7.4, 9, 7]);
  part(head, G.wedge, black, [8, 12.4, 0], [1.4, 4, 1.8], [0, 0, -0.5]);
  const eyes = [-1, 1].map(side => { const m = part(head, G.octa, star, [7, 14.4, side * 3], 1.3); m.castShadow = false; return m; });
  part(head, G.dome, night, [-1.6, 13.6, 0], [9.2, 10.6, 9], [0, 0, 0.45]);
  part(head, G.torus, gold, [0.6, 20, 0], [7.6, 7.6, 7.6], [PI / 2, 0, 0.18]);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * PI * 2;
    part(head, G.wedge, gold, [0.6 + cos(a) * 7.4, 23.5 + (i % 2) * 1.6, sin(a) * 7.4], [1.3, 6 + (i % 2) * 3, 1.3], [sin(a) * 0.3, 0, -cos(a) * 0.3]);
  }
  const crescent = part(head, G.arc, moon, [-6, 30, 0], [11, 11, 14], [PI, PI / 2, 0]);
  crescent.castShadow = false;
  const halo = group(head, -2, 28, 0);
  const haloPts = [];
  for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2; haloPts.push([cos(a) * 3, sin(a) * 15, cos(a + 0.5) * 17]); }
  const haloStars = specks(halo, star, haloPts, 2.1);

  // wings: gold-armed, every feather tipped with a star
  const wings = [-1, 1].map(side => {
    const w = wing(body, [-9, 94, side * 8], side, feather, 9, 90, 34, -2.2, 0.22, 0.22);
    part(w.root, tube('nyWingArm', [[0, 0, 0], [24, 4, 0], [52, 2, 0], [72, -12, 0]], [5, 4, 2], 8, 16), gold, [0, 0, 0]);
    const tips = w.feathers.map((f, i) => { const m = part(f, G.octa, i % 2 ? star : starB, [90 * (1 - 0.22 * (i / 8)) * 0.84, 0, -side * 4.4], 2); m.castShadow = false; return m; });
    return { w, tips };
  });

  return finish(root, [black, robe, robeD, night, feather], (e, rig) => {
    const t = e.anim, s = e.state, ph = e.phase || 0, mv = rig.move, fury = clamp(ph / 3, 0, 1);
    const k = clamp((e.st || 0) / 0.5, 0, 1);
    const call = s === 'cast' || s === 'summon' || s === 'rain' || s === 'nova' || s === 'wind', aimed = s === 'volley' || s === 'cone' || s === 'beam' || s === 'spiral';
    const slam = s === 'slam' || s === 'charge', blink = s === 'blink', stun = s === 'rest';
    body.position.y = sin(t * 1.3) * 1.6 + (call ? 6 : 0) + 1.5;
    body.rotation.z = -mv * 0.12 + (slam ? mix(-0.3, 0.12, k) : call ? 0.08 : stun ? -0.25 : 0);
    body.scale.set(blink ? 0.12 : 1, blink ? 1.25 : 1, blink ? 0.12 : 1);
    head.rotation.y = stun ? 0 : sin(t * 0.5) * 0.15;
    head.rotation.z = call ? 0.25 : stun ? -0.4 : -0.05;
    // cloak billows and streams behind her
    for (let i = 0; i < panels.length; i++) {
      panels[i].rotation.z = -0.12 - mv * 0.3 - (call ? 0.25 : 0) - fury * 0.12 + sin(t * 1.1 + i * 1.3) * 0.06;
      panels[i].rotation.x = sin(t * 0.8 + i * 2) * 0.05;
    }
    hems.forEach((h, i) => { h.rotation.z = -0.02 - mv * 0.12 + sin(t * 1.4 + i) * 0.03; });
    for (let i = 0; i < cloakStars.length; i++) cloakStars[i].scale.setScalar(1.1 + Math.max(0, sin(t * (1.6 + fury) + i * 2.3)) * (0.8 + fury));
    // wings: half furled at dusk, flung wide at midnight
    const open = 0.28 + clamp(ph - 1, 0, 1) * 0.35 + (call ? 0.3 : 0) + (slam ? 0.25 * k : 0), beat = sin(t * (1.6 + mv * 3 + fury * 2)) * (0.07 + mv * 0.08);
    for (const { w, tips } of wings) {
      setFold(w, 0.75 - open + beat, 0.85 + (call ? 0.2 : 0) + beat * 0.5 - (stun ? 0.5 : 0));
      for (let i = 0; i < tips.length; i++) tips[i].scale.setScalar(1.6 + Math.max(0, sin(t * 2 + i * 1.4)) * (0.8 + fury));
    }
    // arms: cradle the twins; one hand rises to cast or sweeps down to strike
    const L = arms[0], R = arms[1];
    L.root.rotation.z = 0.42 + sin(t * 1.3) * 0.02; L.root.rotation.x = 0.1; L.joint.rotation.z = 1.25; L.joint.rotation.x = -0.75;
    R.root.rotation.z = call ? 2.6 : aimed ? 1.5 : slam ? mix(0.8, 2.8, k) : 0.42 + sin(t * 1.3 + 1) * 0.02;
    R.root.rotation.x = call ? -0.5 : aimed ? -0.1 : -0.1;
    R.joint.rotation.z = call ? 0.3 : aimed ? 0.15 : slam ? 0.4 : 1.25;
    R.joint.rotation.x = call || aimed || slam ? 0 : 0.75;
    twins.position.y = -21 + sin(t * 1.3) * 0.4;
    halo.rotation.x = t * (0.4 + fury * 0.8);
    for (let i = 0; i < haloStars.length; i++) haloStars[i].scale.setScalar(1.7 + sin(t * 3 + i * 2) * 0.6 + (call ? 1 : 0));
    eyes.forEach((m, i) => { m.scale.setScalar(1.2 + sin(t * 4 + i) * 0.2 + fury * 0.6 + (aimed ? 0.8 : 0)); m.rotation.y = t * 2; });
    crescent.scale.set(11 + fury * 2, 11 + fury * 2, 14);
  });
}
