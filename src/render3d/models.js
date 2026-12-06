// Procedural toon-shaded 3D models with inked outlines. Every model faces +X and stands on y = 0.
// A model is { root, mats, anim(entity, rig) }; `mats` are the body materials that
// flash / tint / petrify with the entity's state. `rig.move` (0..1) is how fast it is walking.
import * as THREE from 'three';
import { bandGeo, gearGeo, toon } from './gfx.js';

const TAU = Math.PI * 2;
const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  sphere: new THREE.SphereGeometry(1, 18, 14),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 16),
  taper: new THREE.CylinderGeometry(0.7, 1, 1, 16),
  hex: new THREE.CylinderGeometry(1, 1, 1, 6),
  cone: new THREE.ConeGeometry(1, 1, 14),
  octa: new THREE.OctahedronGeometry(1),
  torus: new THREE.TorusGeometry(1, 0.11, 8, 24),
  disc: new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2),
};
const INK = new THREE.MeshBasicMaterial({ color: 0x0d0a12, side: THREE.BackSide });
const INK_WIDTH = 1.5;

/** Unlit accent colour (eyes, cores, lenses). */
const lit = color => new THREE.MeshBasicMaterial({ color });

/** Add a mesh to a parent. s may be a number or [x, y, z]. Toon parts get an inked back-face hull. */
function part(parent, geo, mat, pos, s = 1, rot) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(pos[0], pos[1], pos[2]);
  const sx = typeof s === 'number' ? s : s[0], sy = typeof s === 'number' ? s : s[1], sz = typeof s === 'number' ? s : s[2];
  m.scale.set(sx, sy, sz);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = true;
  if (mat.isMeshToonMaterial) {
    const hull = new THREE.Mesh(geo, INK);
    hull.scale.set(1 + Math.min(0.7, INK_WIDTH / sx), 1 + Math.min(0.7, INK_WIDTH / sy), 1 + Math.min(0.7, INK_WIDTH / sz));
    m.add(hull);
  }
  parent.add(m);
  return m;
}

const group = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

function finish(root, mats, anim) {
  for (const m of mats) m.userData = { c0: m.color.clone(), e0: m.emissive.clone(), i0: m.emissiveIntensity };
  const aura = new THREE.Mesh(bandGeo('smooth', 0.84), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false }));
  aura.position.y = 1.4; aura.visible = false;
  root.add(aura);
  return { root, mats, anim, aura, stateKey: '' };
}

const ENEMY = {
  crawler() {
    const root = new THREE.Group(), body = group(root);
    const shell = toon(0x6f86b8), brass = toon(0xe0a23c), dark = toon(0x2d3350);
    part(body, G.sphere, shell, [0, 10, 0], [13, 7.5, 10]);
    part(body, G.sphere, brass, [-6, 12.5, 0], [6, 5.5, 8.5]);
    part(body, G.sphere, shell, [10, 9, 0], [6, 5.5, 7]);
    part(body, G.cone, brass, [15, 7, -3.5], [1.6, 6, 1.6], [0, 0, -1.9]);
    part(body, G.cone, brass, [15, 7, 3.5], [1.6, 6, 1.6], [0, 0, -1.9]);
    part(body, G.sphere, lit(0xff4326), [13.5, 11.5, -3.2], 2);
    part(body, G.sphere, lit(0xff4326), [13.5, 11.5, 3.2], 2);
    const legs = [];
    for (let i = -1; i <= 1; i++) for (const side of [-1, 1]) {
      const pivot = group(body, i * 6.5, 9, side * 7);
      part(pivot, G.box, dark, [0, 0, side * 6], [2.6, 2.6, 13], [side * 0.55, 0, 0]);
      part(pivot, G.box, dark, [0, -5.5, side * 12], [2.2, 9, 2.2]);
      legs.push({ pivot, phase: i * 2 + (side > 0 ? 0 : Math.PI) });
    }
    return finish(root, [shell, brass], (e, rig) => {
      const gait = 6 + rig.move * 12;
      for (const l of legs) { l.pivot.rotation.y = Math.sin(e.anim * gait + l.phase) * (0.2 + rig.move * 0.4); l.pivot.rotation.x = Math.cos(e.anim * gait + l.phase) * 0.12; }
      body.position.y = Math.abs(Math.sin(e.anim * gait)) * 1.5 * rig.move + (e.state === 'windup' ? 4 : 0);
      body.rotation.z = e.state === 'windup' ? 0.3 : 0;
    });
  },

  gunner() {
    const root = new THREE.Group(), body = group(root);
    const coat = toon(0xc8743a), dark = toon(0x3a3148), brass = toon(0xe8b44a), lens = lit(0xff5a3a);
    const feet = [-1, 1].map(side => part(root, G.box, dark, [0, 3.5, side * 6], [9, 7, 6]));
    part(body, G.taper, coat, [0, 15, 0], [12, 18, 12]);
    part(body, G.cyl, brass, [0, 24.5, 0], [9.5, 2.5, 9.5]);
    part(body, G.sphere, dark, [0, 29, 0], [8, 6.5, 8]);
    const eye = part(body, G.sphere, lens, [7, 29.5, 0], 2.8);
    const gun = group(body, 6, 18, 8);
    part(gun, G.cyl, dark, [8, 0, 0], [3.4, 20, 3.4], [0, 0, Math.PI / 2]);
    part(gun, G.cyl, brass, [18, 0, 0], [4.4, 4, 4.4], [0, 0, Math.PI / 2]);
    return finish(root, [coat], (e, rig) => {
      const aim = e.state === 'aim', gait = e.anim * 9;
      feet[0].position.x = Math.sin(gait) * 4 * rig.move; feet[1].position.x = -Math.sin(gait) * 4 * rig.move;
      body.position.y = Math.abs(Math.cos(gait)) * 1.6 * rig.move;
      body.rotation.z = aim ? 0.14 : -0.08 * rig.move;
      gun.position.x = aim ? 9 : 6;
      eye.scale.setScalar(aim ? 4.6 + Math.sin(e.anim * 40) : 2.8);
    });
  },

  brute() {
    const root = new THREE.Group(), body = group(root);
    const hull = toon(0x4e9a94), dark = toon(0x2a3a4c), brass = toon(0xe8a83c), fire = lit(0xff7a1f);
    const feet = [-1, 1].map(side => part(root, G.box, dark, [-2, 6, side * 11], [16, 12, 10]));
    part(body, G.sphere, hull, [0, 28, 0], [19, 17, 18]);
    part(body, G.box, dark, [-4, 46, 0], [14, 9, 14]);
    part(body, G.sphere, lit(0xffd24a), [3.2, 47, -3.5], 1.8);
    part(body, G.sphere, lit(0xffd24a), [3.2, 47, 3.5], 1.8);
    part(body, G.cyl, dark, [-12, 44, 6], [3, 14, 3]);
    const grill = [-1, 0, 1].map(i => part(body, G.box, fire, [17.5, 27 + i * 6.5, 0], [2, 3.6, 15]));
    const arms = [-1, 1].map(side => {
      const arm = group(body, 2, 30, side * 22);
      part(arm, G.sphere, brass, [0, 0, 0], 7.5);
      part(arm, G.cyl, dark, [9, -2, 0], [5.5, 18, 5.5], [0, 0, Math.PI / 2]);
      part(arm, G.box, brass, [22, -2, 0], [11, 13, 12]);
      return arm;
    });
    return finish(root, [hull], (e, rig) => {
      const wind = e.state === 'wind', charge = e.state === 'charge', gait = e.anim * 6;
      feet[0].position.x = -2 + Math.sin(gait) * 7 * rig.move; feet[1].position.x = -2 - Math.sin(gait) * 7 * rig.move;
      body.position.y = Math.abs(Math.cos(gait)) * 2.5 * rig.move;
      body.rotation.z = wind ? 0.3 : charge ? -0.35 : -0.06 * rig.move;
      arms.forEach((a, i) => { a.position.x = 2 + (charge ? 14 : wind ? -8 : Math.sin(gait + i * Math.PI) * 4 * rig.move); });
      const hot = wind || charge ? 1 : 0.5 + Math.sin(e.anim * 4) * 0.08;
      fire.color.setRGB(1, 0.25 + hot * 0.6, hot * 0.3);
      for (const g of grill) g.scale.y = 3.6 * (0.8 + hot * 0.4);
    });
  },

  wisp() {
    const root = new THREE.Group(), hover = group(root);
    const cage = toon(0x7a4a2a), core = lit(0xffb040);
    part(hover, G.torus, cage, [0, 0, 0], 11);
    part(hover, G.torus, cage, [0, 0, 0], 11, [Math.PI / 2, 0, 0]);
    part(hover, G.torus, cage, [0, 0, 0], 11, [0, Math.PI / 2, 0]);
    const ball = part(hover, G.sphere, core, [0, 0, 0], 6);
    const flame = part(hover, G.cone, lit(0xff6a1f), [0, 9, 0], [4.5, 12, 4.5]);
    return finish(root, [cage], e => {
      hover.position.y = 24 + Math.sin(e.anim * 5) * 3;
      hover.rotation.y = e.anim * 3;
      const fuse = e.state === 'fuse', pulse = fuse ? 1.3 + Math.sin(e.anim * 50) * 0.4 : 1 + Math.sin(e.anim * 9) * 0.08;
      ball.scale.setScalar(6 * pulse);
      flame.scale.set(4.5, 10 + Math.sin(e.anim * 17) * 3, 4.5);
      core.color.setHex(fuse && Math.sin(e.anim * 50) > 0 ? 0xffffff : 0xffb040);
    });
  },

  conduit() {
    const root = new THREE.Group();
    const stone = toon(0x3a4a78), gem = toon(0x4fd0e8, { emissive: 0x1a6a8a, emissiveIntensity: 0.6 }), orb = lit(0xb8f4ff);
    part(root, G.taper, stone, [0, 6, 0], [10, 12, 10]);
    part(root, G.torus, toon(0xe8b44a), [0, 13, 0], 8, [Math.PI / 2, 0, 0]);
    const crystal = part(root, G.octa, gem, [0, 32, 0], [10, 18, 10]);
    const orbs = [0, 1, 2].map(() => part(root, G.sphere, orb, [0, 0, 0], 2.8));
    return finish(root, [gem], e => {
      crystal.rotation.y = e.anim * 1.5;
      crystal.position.y = 32 + Math.sin(e.anim * 3) * 2.5;
      orbs.forEach((o, i) => {
        const a = e.anim * 3 + (i / 3) * TAU;
        o.position.set(Math.cos(a) * 17, 32 + Math.sin(a * 1.3) * 7, Math.sin(a) * 17);
      });
    });
  },

  warden() {
    const root = new THREE.Group(), spin = group(root);
    const iron = toon(0x5a5f80), brass = toon(0xf0b040), dark = toon(0x2a2438), core = lit(0xff5a3a);
    const g1 = part(spin, gearGeo(14, 0.3, 0.35), iron, [0, 12, 0], [46, 46, 46]);
    const g2 = part(spin, gearGeo(10, 0.4, 0.3), brass, [0, 31, 0], [34, 34, 34]);
    const g3 = part(spin, gearGeo(8, 0.5, 0.3), iron, [0, 50, 0], [22, 22, 22]);
    part(root, G.cyl, dark, [0, 32, 0], [9, 64, 9]);
    const heart = part(root, G.sphere, core, [0, 70, 0], 11);
    part(root, G.torus, brass, [0, 70, 0], 15, [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.78;
      part(root, G.taper, dark, [Math.cos(a) * 37, 10, Math.sin(a) * 37], [7, 20, 7]);
    }
    const cannon = group(root, 20, 36, 0);
    part(cannon, G.cyl, dark, [14, 0, 0], [6, 34, 6], [0, 0, Math.PI / 2]);
    part(cannon, G.cyl, brass, [31, 0, 0], [8, 6, 8], [0, 0, Math.PI / 2]);
    return finish(root, [iron, brass], e => {
      const t = e.anim, enraged = e.life < e.maxLife * 0.35, rate = enraged ? 1.8 : 1;
      spin.rotation.y = e.ang; // cancel the facing so the gears turn freely
      g1.rotation.y = t * 0.8 * rate; g2.rotation.y = -t * 1.4 * rate; g3.rotation.y = t * 2.2 * rate;
      heart.scale.setScalar(11 + Math.sin(t * (enraged ? 14 : 6)) * 1.8);
      core.color.setHex(enraged && Math.sin(t * 14) > 0 ? 0xffffff : 0xff5a3a);
      root.position.y = e.state === 'wind' ? 6 : 0;
    });
  },
};

export const enemyModel = shape => (ENEMY[shape] || ENEMY.crawler)();

const AURA = { magic: 0x4f8cff, rare: 0xffc22a, boss: 0xff4a2a };

/** Apply flash / tint / frozen / rarity state to a model (cheap when unchanged). */
export function setEnemyState(model, e, forceFlash = false) {
  const flash = forceFlash || e.flash > 0;
  const key = `${flash ? 1 : 0}${e.frozen ? 1 : 0}${e.tint || ''}${e.rarity}${forceFlash ? 'd' : ''}`;
  if (key === model.stateKey) return;
  model.stateKey = key;
  for (const m of model.mats) {
    const u = m.userData;
    if (e.frozen) m.color.setHex(0x9aa0aa); else m.color.copy(u.c0);
    if (flash) { m.emissive.setRGB(1, 1, 1); m.emissiveIntensity = 1; }
    else if (e.tint && !e.frozen) { m.emissive.set(e.tint); m.emissiveIntensity = 0.45; }
    else { m.emissive.copy(u.e0); m.emissiveIntensity = u.i0; }
  }
  const a = AURA[e.rarity];
  model.aura.visible = !!a && !forceFlash;
  if (a) { model.aura.material.color.setHex(a); model.aura.scale.setScalar(e.def.r * 1.45); }
}

export function playerModel() {
  const root = new THREE.Group(), body = group(root);
  const cloak = toon(0x6a3fa0), leather = toon(0x4a5a8a), hood = toon(0x3a2a5a), iron = toon(0x5a6480), skinTone = toon(0xe8b890);
  const metal = toon(0xf0b040);
  const accent = lit(0x7fe9ff);
  const legs = [-1, 1].map(side => {
    const hip = group(body, 0, 18, side * 4.6);
    part(hip, G.taper, leather, [0, -7, 0], [3.6, 12, 3.6]);
    part(hip, G.box, iron, [1.5, -15.5, 0], [8.5, 5, 6]);
    return hip;
  });
  const torso = group(body, 0, 18, 0);
  part(torso, G.taper, leather, [0, 9, 0], [8.5, 18, 10.5]);
  part(torso, G.cyl, metal, [0, 1.5, 0], [8.8, 3, 10.8]);
  part(torso, G.sphere, metal, [3.5, 11, 0], [3, 3, 3]);
  const cape = group(torso, -6, 17, 0);
  part(cape, G.cone, cloak, [-2, -13, 0], [11, 30, 14], [0, 0, -0.1]);
  const head = group(torso, 0, 23, 0);
  part(head, G.sphere, hood, [0, 3, 0], [7.8, 7.6, 7.8]);
  part(head, G.sphere, skinTone, [3.6, 1.4, 0], [4.6, 4.6, 5.2]);
  part(head, G.cone, hood, [-6, 6, 0], [4.5, 9, 4.5], [0, 0, 1.25]);
  part(head, G.box, iron, [6.6, 3, 0], [2.6, 3.4, 10.5]);
  part(head, G.sphere, accent, [8, 3, -2.7], 1.7);
  part(head, G.sphere, accent, [8, 3, 2.7], 1.7);
  part(torso, G.sphere, metal, [0, 17, -11.5], [6.5, 5, 6.5]);
  part(torso, G.sphere, metal, [0, 17, 11.5], [6.5, 5, 6.5]);
  const offArm = group(torso, 0, 15, -12);
  part(offArm, G.taper, leather, [0, -6, 0], [2.8, 12, 2.8]);
  part(offArm, G.sphere, iron, [0, -13, 0], 3.2);
  const gun = group(torso, 1, 12, 12.5);
  part(gun, G.cyl, iron, [10, 0, 0], [4.8, 22, 4.8], [0, 0, Math.PI / 2]);
  part(gun, G.cyl, metal, [3, 0, 0], [6, 5, 6], [0, 0, Math.PI / 2]);
  part(gun, G.cyl, metal, [21, 0, 0], [6.2, 5, 6.2], [0, 0, Math.PI / 2]);
  part(gun, G.cyl, accent, [11, 5, 0], [1.3, 13, 1.3], [0, 0, Math.PI / 2]);
  body.scale.setScalar(1.28);
  return {
    root, metal, accent,
    anim(p, time) {
      const walk = p.moving && !p.dash ? 1 : 0, sw = Math.sin(p.walk), cast = Math.max(0, p.castAnim) / 0.12;
      legs[0].rotation.z = sw * 0.75 * walk; legs[1].rotation.z = -sw * 0.75 * walk;
      offArm.rotation.z = -sw * 0.6 * walk + (p.dash ? 1.1 : 0);
      body.position.y = walk ? Math.abs(Math.cos(p.walk)) * 2.2 : Math.sin(time * 2.2) * 0.5;
      body.rotation.z = p.dash ? -0.55 : -0.14 * walk + cast * 0.14;
      body.rotation.y = p.channel ? -p.spin : cast * 0.3;
      body.scale.set(1.28 * (p.dash ? 1.25 : 1), 1.28 * (p.dash ? 0.85 : 1), 1.28);
      torso.rotation.y = walk ? sw * 0.12 : 0;
      torso.scale.y = 1 + Math.sin(time * 2.2) * 0.02;
      cape.rotation.z = -0.25 - walk * 0.45 - (p.dash ? 0.6 : 0) + Math.sin(time * 3 + p.walk) * 0.06;
      gun.position.x = 1 - cast * 7;
      gun.rotation.z = cast * 0.25 + (p.channel ? 0.2 : 0);
      head.rotation.z = walk * 0.1 - cast * 0.1;
    },
  };
}

export function sentryModel() {
  const root = new THREE.Group();
  const dark = toon(0x3a4060), metal = toon(0xf0b040), accent = lit(0x7fe9ff);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.5;
    part(root, G.box, dark, [Math.cos(a) * 9, 7, Math.sin(a) * 9], [3.2, 17, 3.2], [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]);
  }
  const gear = part(root, gearGeo(8, 0.35, 0.3), metal, [0, 16, 0], 12);
  const head = group(root, 0, 23, 0);
  part(head, G.box, dark, [3, 0, 0], [16, 9, 10]);
  part(head, G.cyl, dark, [15, 0, 0], [2.8, 14, 2.8], [0, 0, Math.PI / 2]);
  part(head, G.cyl, metal, [21, 0, 0], [3.8, 3, 3.8], [0, 0, Math.PI / 2]);
  part(head, G.sphere, accent, [4, 6, 0], 2.4);
  return { root, head, gear, metal, accent };
}

// ---------- league / encounter props ----------
const STONE = 0x4a4a6a, BRASS = 0xe8a83c;
const PROP = {
  altar(c) { const r = new THREE.Group(); part(r, G.hex, toon(STONE), [0, 7, 0], [26, 14, 26]); part(r, G.hex, toon(0x6a4a5a), [0, 17, 0], [18, 6, 18]); return [r, part(r, G.octa, lit(c), [0, 38, 0], [7, 12, 7])]; },
  monolith(c) { const r = new THREE.Group(); part(r, G.box, toon(STONE), [0, 36, 0], [20, 72, 12], [0, 0.4, 0.06]); return [r, part(r, G.box, lit(c), [0, 40, 0], [21, 40, 3], [0, 0.4, 0.06])]; },
  rift(c) { const r = new THREE.Group(); const m = part(r, G.octa, lit(c), [0, 34, 0], [5, 34, 14]); part(r, G.torus, lit(c), [0, 34, 0], 20, [0, Math.PI / 2, 0]); return [r, m]; },
  fissure(c) { const r = new THREE.Group(); part(r, G.disc, lit(0x000000), [0, 1, 0], [26, 1, 12]); return [r, part(r, G.cone, lit(c), [0, 9, 0], [7, 18, 7])]; },
  obelisk(c) { const r = new THREE.Group(); part(r, G.box, toon(STONE), [0, 5, 0], [26, 10, 26]); part(r, G.cone, toon(0x7a6a8a), [0, 44, 0], [11, 70, 11]); return [r, part(r, G.octa, lit(c), [0, 86, 0], 7)]; },
  charge(c) { const r = new THREE.Group(); part(r, G.cyl, toon(0xa0503a), [0, 9, 0], [9, 18, 9]); part(r, G.torus, toon(BRASS), [0, 10, 0], 9.5, [Math.PI / 2, 0, 0]); return [r, part(r, G.sphere, lit(c), [0, 21, 0], 3.5)]; },
  pump(c) { const r = new THREE.Group(); part(r, G.taper, toon(0x5a8a6a), [0, 16, 0], [20, 32, 20]); part(r, gearGeo(10, 0.3, 0.3), toon(BRASS), [0, 34, 0], 24); return [r, part(r, G.sphere, lit(c), [0, 46, 0], 9)]; },
  tower(c) { const r = new THREE.Group(); part(r, G.hex, toon(STONE), [0, 20, 0], [10, 40, 10]); part(r, G.hex, toon(BRASS), [0, 42, 0], [14, 5, 14]); return [r, part(r, G.octa, lit(c), [0, 54, 0], 6)]; },
  pad(c) { const r = new THREE.Group(); part(r, G.hex, toon(STONE), [0, 2, 0], [16, 4, 16]); return [r, part(r, G.torus, lit(c), [0, 5, 0], 12, [Math.PI / 2, 0, 0])]; },
  chest(c) { const r = new THREE.Group(); part(r, G.box, toon(0x9a5a2a), [0, 9, 0], [28, 18, 18]); part(r, G.cyl, toon(BRASS), [0, 18, 0], [9, 28.5, 9], [0, 0, Math.PI / 2]); return [r, part(r, G.box, lit(c), [0, 12, 9.6], [5, 7, 1.4])]; },
  statue(c) { const r = new THREE.Group(); const s = toon(0x9aa0aa); part(r, G.box, s, [0, 4, 0], [20, 8, 20]); part(r, G.cyl, s, [0, 24, 0], [8, 32, 8]); part(r, G.sphere, s, [0, 45, 0], 7); return [r, part(r, G.sphere, lit(c), [0, 45, 0], 3)]; },
};

export function propModel(kind, color) {
  const [root, emissive] = (PROP[kind] || PROP.obelisk)(color);
  return { root, emissive, kind };
}

export function portalModel() {
  const root = new THREE.Group();
  const rings = [46, 34, 22].map((r, i) => {
    const m = part(root, gearGeo(12 - i * 2, 0.12, 0.8), lit([0x2f7fff, 0x7fd0ff, 0xe8fbff][i]), [0, 4 + i * 6, 0], r);
    m.castShadow = false;
    return m;
  });
  part(root, G.disc, lit(0x05060c), [0, 1, 0], 36).castShadow = false;
  return { root, rings };
}
