// Flat ground glyphs placed under the player (auras) or a cursed enemy (curses).
// Built at radius ≈ 20 around the origin; scale the root by (radius / 20). `e.color` tints them.
import * as THREE from 'three';
import { G, finish, group, newRoot, paint, part } from '../../modelkit.js';
import { HALF, TAU, backOut, dieT, lifeClock, riseT, tick } from './common.js';

const flat = color => new THREE.MeshLambertMaterial({ color, transparent: true, opacity: 0.9 });

function base(root, rimHex) {
  const body = group(root);
  const rim = paint('bronze', rimHex);
  part(body, G.torus, rim, [0, 0.5, 0], [20, 20, 1.4], [HALF, 0, 0]);
  return { body, rim };
}

/** Grow in on spawn, shrink away on 'die'. */
function lifeScale(c, e, body) {
  const s = backOut(riseT(c, 0.35), 2) * (1 - dieT(c, e, 0.4));
  body.scale.set(Math.max(0.01, s), 1, Math.max(0.01, s));
}

export function laurel(opts = {}) {
  const root = newRoot(), { body } = base(root, 0xfff0d0);
  const leaf = flat(opts.color || 0x7aa04a), ring = group(body, 0, 0.7, 0);
  for (let i = 0; i < 16; i++) {
    const g = group(ring), side = i % 2 ? 1 : -1;
    g.rotation.y = -(i / 16) * TAU + side * 0.35;
    part(g, G.blade, leaf, [16 + side * 1.2, 0, 0], [2.8, 5.2, 8], [HALF, 0, 0]);
  }
  const c = lifeClock();
  return finish(root, [], (e) => {
    tick(c, e);
    lifeScale(c, e, body);
    ring.rotation.y = c.time * 0.35;
  });
}

export function meanderRing(opts = {}) {
  const root = newRoot(), { body } = base(root, 0xe8e0d0);
  const ink = flat(opts.color || 0xd8b060), band = group(body, 0, 0.7, 0);
  part(band, G.torus, ink, [0, 0, 0], [13, 13, 1.2], [HALF, 0, 0]);
  for (let i = 0; i < 10; i++) { // Greek key hooks kept inside the band so the outline stays round
    const g = group(band);
    g.rotation.y = -(i / 10) * TAU;
    part(g, G.slab, ink, [15.3, 0, 0], [4.6, 0.3, 0.9]);
    part(g, G.slab, ink, [17.6, 0, 2.2], [0.9, 0.3, 5.3]);
    part(g, G.slab, ink, [16.4, 0, 4.4], [3.2, 0.3, 0.9]);
  }
  const c = lifeClock();
  return finish(root, [], (e) => {
    tick(c, e);
    lifeScale(c, e, body);
    band.rotation.y = -c.time * 0.25;
  });
}

export function brokenChain(opts = {}) {
  const root = newRoot(), body = group(root);
  const iron = flat(opts.color || 0x7a7a8a), links = [];
  for (let i = 0; i < 11; i++) {
    const a = (i / 12) * TAU + 0.3, g = group(body, Math.cos(a) * 16, 0.9, Math.sin(a) * 16);
    g.rotation.y = -a + HALF;
    part(g, G.ring, iron, [0, 0, 0], [4.4, 2.6, 3.4], [HALF + (i % 2 ? 0.6 : -0.2), 0, 0]);
    links.push(g);
  }
  links[0].rotation.x = 0.6; links[10].rotation.x = -0.7; // the broken ends
  const c = lifeClock();
  return finish(root, [], (e) => {
    tick(c, e);
    lifeScale(c, e, body);
    for (let i = 0; i < links.length; i++) links[i].position.y = 0.9 + Math.max(0, Math.sin(c.time * 5 - i * 0.7)) * 0.8;
    body.rotation.y = Math.sin(c.time * 0.8) * 0.1;
  });
}

export function evilEye(opts = {}) {
  const root = newRoot(), { body } = base(root, 0xd8c8a0);
  const rings = [[18.4, 0x23408a], [12, 0xece6da], [7.4, opts.color || 0x4a8ad8], [3.8, 0x141018]];
  const discs = rings.map(([r, hex], i) => part(body, G.disc, flat(hex), [0, 0.5 + i * 0.12, 0], r));
  const c = lifeClock();
  return finish(root, [], (e) => {
    tick(c, e);
    lifeScale(c, e, body);
    const blink = Math.max(0, Math.sin(c.time * 0.9)) ** 40, look = Math.sin(c.time * 0.7) * 1.6;
    for (let i = 1; i < 4; i++) discs[i].scale.set(rings[i][0], 1, rings[i][0] * (1 - blink * 0.92));
    discs[3].scale.x = rings[3][0] * (1 + Math.sin(c.time * 3) * 0.12);
    discs[2].position.x = discs[3].position.x = look;
  });
}
