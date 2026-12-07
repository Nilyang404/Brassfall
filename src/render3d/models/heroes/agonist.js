// Agonist: bare oiled athlete, studded boxing thongs, discus and javelins on the back.
import { G, drape, group, lit, paint, part } from '../../modelkit.js';
import { HALF, brows, detail, figure, trimMetal } from './common.js';
import { heroRig } from './rig.js';

// boxer's guard: fists up, crouched, left foot forward
const STANCE = {
  hold: {
    'upperArm.L': [0.2, -0.4, 1], 'lowerArm.L': [0, 0, 2.1], 'upperArm.R': [-0.2, 0.4, 1], 'lowerArm.R': [0, 0, 2],
    chest: [0, -0.3, 0], head: [0, 0.25, 0],
  },
  run: 0.45,
  idle: { 'thigh.L': [0.2, 0, 0.32], 'thigh.R': [-0.2, 0, -0.32], 'foot.L': [0, 0, -0.32], 'foot.R': [0, 0, 0.32], drop: -1.6 },
};

export function agonist() {
  const skin = paint('skin', 0xc89a6e), thong = paint('leather', 0xd0a070), leather = paint('leather', 0x7a4a2a);
  const white = paint('linen', 0xe8dfc9), hair = paint('fur', 0x2c2019), bronze = paint('bronze', 0xfff2dc);
  const wood = paint('wood', 0xd8c4a8), laurel = paint('feather', 0x4a4630);
  const metal = trimMetal(), accent = lit(0xffd27a), stud = detail(0xe0a850), wrap = detail(0x5a3a22);
  const f = figure({ skin, w: 11, armR: 3.4, legR: 3.9, hipMat: white });
  const { torso, chest, head, legs, armL, armR } = f;

  // musculature
  for (const side of [-1, 1]) {
    part(chest, G.sphere, skin, [3.9, 8.8, side * 3.6], [2.9, 2.9, 3.9]);
    part(chest, G.sphere, skin, [-1, 11.9, side * 5.4], [3.2, 2, 3.2]);
    part(chest, G.sphere, skin, [-3.4, 7.6, side * 3.4], [2.6, 4.4, 3.6]);
    for (const y of [1.2, 3.6, 5.8]) part(chest, G.sphere, skin, [4.3, y, side * 1.7], [1.5, 1.3, 1.7]);
    const a = side < 0 ? armL : armR;
    part(a.root, G.sphere, skin, [0.2, 0.6, side * 0.6], [4.3, 4.1, 4.3]);
    part(a.root, G.sphere, skin, [1.2, -4, 0], [3, 3.3, 3]);
    part(legs[side < 0 ? 0 : 1].joint, G.sphere, skin, [-1.3, -3.4, 0], [2.6, 3.6, 2.8]);
    part(legs[side < 0 ? 0 : 1].root, G.sphere, skin, [0.9, -3.8, 0], [3.6, 4.6, 3.8]);
  }

  // loincloth and studded belt
  const flapF = part(group(torso, 4.4, 2.4, 0), drape('agoFlapF', 8, 7.5, -0.12, 0.1), white, [0, 0, 0]).parent;
  const flapB = part(group(torso, -4.4, 2.4, 0), drape('agoFlapB', 9, 7, -0.12, 0.15), white, [0, 0, 0], 1, [0, Math.PI, 0]).parent;
  part(torso, G.cyl, leather, [0, 4, 0], [5.6, 3.8, 8]);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    part(torso, G.sphere, stud, [Math.cos(a) * 5.7, 4, Math.sin(a) * 8.1], 1.05);
  }
  part(torso, G.gem, accent, [5.9, 4, 0], 1.1);

  // baldric and bronze shoulder guard
  part(chest, G.torus, leather, [0.2, 6.4, 0], [6.9, 11, 6.9], [1.2, 0, -0.5]);
  const guard = group(armR.root, 0, 2, 0.8);
  part(guard, G.dome, bronze, [0, 0, 0], [5, 4.2, 5]);
  part(guard, G.torus, metal, [0, 0.2, 0], [4.9, 4.9, 4.9], [HALF, 0, 0]);
  for (const [x, z] of [[2.6, 0], [-2.6, 0], [0, 2.6], [0, -2.6]]) part(guard, G.sphere, stud, [x, 3.2, z], 0.8);

  // himantes: wrapped forearms, studded fists
  for (const a of [armL, armR]) {
    part(a.joint, G.taper, thong, [0, -4, 0], [3.5, 6.6, 3.5], [Math.PI, 0, 0]);
    for (const y of [-1.6, -3.6, -5.6]) part(a.joint, G.torus, wrap, [0, y, 0], [3.5, 3.5, 3.5], [HALF + 0.3, 0, 0]);
    part(a.end, G.box, thong, [0.4, -2.2, 0], [5, 5, 4.8]);
    for (const z of [-1.5, 0, 1.5]) part(a.end, G.sphere, stud, [2.2, -4.4, z], 0.9);
  }

  // short curls, broken nose
  part(head, G.sphere, hair, [-0.6, 7.4, 0], [5.2, 4.9, 5.2]);
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4, r = 1.4 + (i % 5) * 0.95, y = 11.6 - r * 0.62;
    part(head, G.sphere, hair, [-0.4 + Math.cos(a) * r * 0.92, y, Math.sin(a) * r * 0.92], 1.7);
  }
  for (const z of [-2.2, 0, 2.2]) part(head, G.sphere, hair, [3.2, 10.6, z], 1.5);
  brows(head, 0x2c2019, 0.35);
  part(head, G.slab, detail(0x8a5a44), [6.05, 5.4, 0], [0.5, 0.6, 1.5]);

  // discus and two javelins slung on the back
  const pack = group(chest, -6.4, 7.4, 0);
  for (const [z, tilt] of [[-2.6, -0.42], [1.6, -0.2]]) {
    const j = group(pack, -1.2, 0, z);
    j.rotation.set(tilt, 0, 0.12);
    part(j, G.cyl, wood, [0, 5, 0], [0.7, 30, 0.7]);
    part(j, G.wedge, metal, [0, 22.6, 0], [1.9, 6, 1.1]);
    part(j, G.cyl, bronze, [0, 19.4, 0], [1, 1.6, 1]);
  }
  const discus = group(pack, -1.2, -0.6, 2.2);
  part(discus, G.plate, bronze, [0, 0, 0], [7.4, 10, 7.4], [0, 0, HALF]);
  part(discus, G.torus, metal, [-0.7, 0, 0], [5, 5, 5], [0, HALF, 0]);
  part(discus, G.sphere, metal, [-0.6, 0, 0], [1, 1.8, 1.8]);

  // charred laurel on the right ankle
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    part(legs[1].end, G.blade, laurel, [Math.cos(a) * 3.4, 1.4 + (i % 2), Math.sin(a) * 3.4], [2.6, 1.1, 5], [0.4, -a, 0.5]);
  }
  part(legs[1].end, G.torus, thong, [0, 0.8, 0], [2.9, 2.9, 2.9], [HALF, 0, 0]);

  const rig = heroRig(f, metal, { main: null, off: null }, { stance: STANCE, flutter: [flapB] });
  return {
    root: f.root, metal, accent, rig,
    anim(p, time) {
      const k = rig.update(p, time);
      const a0 = legs[0].root.rotation.z, a1 = legs[1].root.rotation.z, bob = Math.sin(time * 5);
      flapF.rotation.z = Math.max(a0, a1, 0) * 0.7 + bob * 0.02;
      flapB.rotation.z = Math.min(a0, a1, 0) * 0.6 - k.dash * 0.7 - k.walk * 0.25;
      discus.rotation.x = Math.sin((p.walk || 0) * 2) * 0.06 * k.walk;
    },
  };
}
