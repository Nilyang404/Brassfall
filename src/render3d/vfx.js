// Stylised (comic-book) effects: solid inked shapes instead of glow. Impact stars, banded
// shockwaves, faceted crystal bursts, cartoon smoke puffs, chunky streaks and ribbons.
import * as THREE from 'three';
import { TAU, clamp, easeOut, lerp } from '../core/util.js';
import { isDebris } from '../fx/particles.js';
import { rosettePath } from '../render/shapes.js';
import { Beams, Chunks, Glows, bandGeo, bladeGeo, col, fillGeo, hash, spikeGeo, spoutGeo, starGeo, toon, unitBeamGeo } from './gfx.js';
import { SKILL_VFX, SKILL_VFX_LAYERS } from './vfxSkills/index.js';

const MAX_DECALS = 220;
const INK = 0.28; // outline colour = effect colour × INK
// Crown styles: geometry, thickness and length factors, [min, spread] tilt from vertical, and
// whether some pieces take the skin's metal colour.
const CROWN = {
  shard: { geo: 'blade', thick: 1.5, len: 0.9, tilt: [0.3, 0.85], metal: true }, // torn bronze plate
  thorn: { geo: 'cone', thick: 0.6, len: 1.15, tilt: [0.35, 0.8], metal: true }, // thorns of dusk
  ray: { geo: 'cone', thick: 0.42, len: 1.5, tilt: [0.05, 0.45], metal: false }, // shafts of light
  spout: { geo: 'spout', thick: 1.25, len: 0.85, tilt: [0.02, 0.3], metal: true }, // black water thrown up
};

function scorchTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  // a ragged, hard-edged burn rather than a soft gradient
  x.fillStyle = 'rgba(0,0,0,0.55)';
  x.beginPath();
  for (let i = 0; i <= 28; i++) {
    const a = (i / 28) * TAU, r = 44 + hash(i * 3.7) * 16;
    x.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
  }
  x.fill();
  x.fillStyle = 'rgba(0,0,0,0.45)';
  x.beginPath(); x.arc(64, 64, 30, 0, TAU); x.fill();
  return new THREE.CanvasTexture(c);
}

function imprintTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  // a wreath pressed into the floor: a petalled ring around a plain one
  x.strokeStyle = '#ffffff'; x.lineWidth = 4;
  rosettePath(x, 64, 64, 50, 14, 7); x.stroke();
  x.lineWidth = 2;
  x.beginPath(); x.arc(64, 64, 34, 0, TAU); x.stroke();
  return new THREE.CanvasTexture(c);
}

export function createVfx(scene) {
  const flat = extra => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, ...extra });
  const beams = new Beams(scene, unitBeamGeo(), new THREE.MeshBasicMaterial(), 5000);
  const ghostBeams = new Beams(scene, unitBeamGeo(), flat({ opacity: 0.4 }), 200);
  // crown pieces by geometry; CROWN picks one per skin
  const crowns = {
    cone: new Beams(scene, spikeGeo(), toon(0xffffff, { flatShading: true }), 900),
    blade: new Beams(scene, bladeGeo(), toon(0xffffff, { flatShading: true }), 900),
    spout: new Beams(scene, spoutGeo(), toon(0xffffff), 600),
  };
  for (const k of Object.keys(crowns)) crowns[k].mesh.castShadow = true;
  const dots = new Glows(scene, 5000, 'cel');
  const halo = new Glows(scene, 600, 'soft');
  const puffs = new Chunks(scene, new THREE.IcosahedronGeometry(1, 1), toon(0xffffff, { flatShading: true }), 700, true);
  const debrisMat = toon(0xffffff, { flatShading: true });
  const chunk = (geo, cap = 600) => new Chunks(scene, geo, debrisMat, cap, true);
  const debris = {
    shard: chunk(new THREE.TetrahedronGeometry(1).scale(1.3, 0.5, 0.8), 900),
    bone: chunk(new THREE.CapsuleGeometry(0.22, 1.5, 2, 6).rotateZ(Math.PI / 2)),
    leaf: chunk(new THREE.OctahedronGeometry(1).scale(1.5, 0.1, 0.6)),
    feather: chunk(new THREE.ConeGeometry(0.42, 2.4, 4).scale(1, 1, 0.14).rotateZ(Math.PI / 2)),
    drop: chunk(new THREE.IcosahedronGeometry(0.6, 1).scale(0.8, 1.25, 0.8)),
    ash: chunk(new THREE.TetrahedronGeometry(0.8).scale(1, 0.18, 1)),
  };

  // pooled flat meshes
  const bands = [], discs = [], stars = [];
  let bandN = 0, discN = 0, starN = 0;
  const getBand = i => {
    if (!bands[i]) {
      const ink = new THREE.Mesh(bandGeo('smooth'), flat()), band = new THREE.Mesh(bandGeo('smooth'), flat()), fill = new THREE.Mesh(fillGeo('smooth'), flat());
      fill.renderOrder = 2; ink.renderOrder = 3; band.renderOrder = 4;
      scene.add(ink, band, fill);
      bands[i] = { ink, band, fill };
    }
    return bands[i];
  };
  const discGeo = new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2);
  const rimGeo = new THREE.RingGeometry(0.965, 1, 72).rotateX(-Math.PI / 2);
  const getDisc = i => {
    if (!discs[i]) {
      const fill = new THREE.Mesh(discGeo, flat()), inner = new THREE.Mesh(discGeo, flat()), rim = new THREE.Mesh(rimGeo, flat());
      fill.renderOrder = inner.renderOrder = rim.renderOrder = 1;
      scene.add(fill, inner, rim);
      discs[i] = { fill, inner, rim };
    }
    return discs[i];
  };
  const getStar = i => {
    if (!stars[i]) {
      const outer = new THREE.Mesh(starGeo(8, 0.38), flat()), inner = new THREE.Mesh(starGeo(8, 0.38), flat());
      outer.renderOrder = 6; inner.renderOrder = 7;
      scene.add(outer, inner);
      stars[i] = { outer, inner };
    }
    return stars[i];
  };
  let camQuat = new THREE.Quaternion();

  /** Ground warning circle; k (0..1) fills it. Also used for prop rings. */
  function disc(x, y, r, hex, k, strength = 1) {
    const d = getDisc(discN++), c = col(hex);
    d.fill.visible = d.inner.visible = d.rim.visible = true;
    d.fill.position.set(x, 1.2, y); d.fill.scale.setScalar(r);
    d.fill.material.color.copy(c); d.fill.material.opacity = 0.12 * strength;
    d.inner.position.set(x, 1.5, y); d.inner.scale.setScalar(Math.max(0.001, r * clamp(k, 0, 1)));
    d.inner.material.color.copy(c); d.inner.material.opacity = 0.3 * strength;
    d.rim.position.set(x, 1.8, y); d.rim.scale.setScalar(r);
    d.rim.material.color.copy(c); d.rim.material.opacity = 0.95 * strength;
  }

  /** Camera-facing comic impact star: a coloured burst with a white-hot centre. */
  function star(x, h, y, r, hex, alpha = 1, rot = 0) {
    const s = getStar(starN++), c = col(hex);
    for (const [m, scale, z] of [[s.outer, r, 0], [s.inner, r * 0.55, 0.5]]) {
      m.visible = true;
      m.position.set(x, h + z, y);
      m.quaternion.copy(camQuat);
      m.rotateZ(rot + (z ? 0.39 : 0));
      m.scale.setScalar(scale);
      m.material.opacity = alpha;
    }
    s.outer.material.color.copy(c);
    s.inner.material.color.setRGB(1, 1, 0.92);
  }

  // floor decals
  const decalGeo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const scorch = new THREE.InstancedMesh(decalGeo, new THREE.MeshBasicMaterial({ map: scorchTexture(), transparent: true, depthWrite: false, color: 0x000000 }), MAX_DECALS);
  const imprint = new THREE.InstancedMesh(decalGeo, new THREE.MeshBasicMaterial({ map: imprintTexture(), transparent: true, depthWrite: false, opacity: 0.4 }), MAX_DECALS);
  imprint.setColorAt(0, new THREE.Color(1, 1, 1));
  scorch.frustumCulled = imprint.frustumCulled = false;
  scorch.count = imprint.count = 0;
  scene.add(scorch, imprint);
  let decalSeq = -1;
  const dummy = new THREE.Object3D(), tmp = new THREE.Color();

  function syncDecals(g) {
    if (decalSeq === g.decalSeq) return;
    decalSeq = g.decalSeq;
    let n = 0, m = 0;
    for (const d of g.decals) {
      dummy.position.set(d.x, 0.6 + n * 0.002, d.y);
      dummy.rotation.set(0, d.rot, 0); dummy.scale.setScalar(d.r);
      dummy.updateMatrix();
      scorch.setMatrixAt(n++, dummy.matrix);
      if (d.imprint) {
        dummy.position.y = 1.1; dummy.scale.setScalar(d.r * 0.75); dummy.updateMatrix();
        imprint.setMatrixAt(m, dummy.matrix);
        imprint.setColorAt(m++, tmp.copy(col(d.color)).multiplyScalar(0.45));
      }
    }
    scorch.count = n; imprint.count = m;
    scorch.instanceMatrix.needsUpdate = true; imprint.instanceMatrix.needsUpdate = true;
    if (imprint.instanceColor) imprint.instanceColor.needsUpdate = true;
  }

  function drawParticles(g) {
    for (const p of g.ps.list) {
      const k = p.life / p.max, c = col(p.color || '#ffffff');
      if (p.kind === 'glow') {
        dots.add(p.x, p.z, p.y, p.size * (0.45 + k * 0.9), c.r, c.g, c.b, Math.min(1, k * 4));
      } else if (p.kind === 'spark') {
        const t = 0.05, w = p.size * (0.5 + k * 0.5);
        beams.add(p.x, p.z, p.y, p.x - p.vx * t, p.z - p.vz * t, p.y - p.vy * t, w, w, c.r, c.g, c.b);
      } else if (p.kind === 'smoke') {
        const a = 1 - k, s = Math.sin(Math.min(1, a * 2.4) * Math.PI / 2) * (1 - a * a * a);
        const shade = 0.82 - a * 0.42;
        puffs.add(p.x, p.z + 12 + a * 26, p.y, p.rot, p.rot * 0.6, p.size * 0.5 * s, shade, shade * 0.97, shade * 0.94);
      } else if (isDebris(p.kind)) {
        (debris[p.kind] || debris.shard).add(p.x, p.z + p.size * 0.3, p.y, p.rot * 0.7, p.rot, p.size * Math.min(1, k * 3), c.r, c.g, c.b);
      }
    }
  }

  function drawFx(g) {
    for (const f of g.fx) {
      const k = clamp(f.t / f.dur, 0, 1), c = col(f.color || '#ffffff');
      if (f.kind === 'ring') {
        const r = lerp(f.r0, f.r1, easeOut(k)), a = k < 0.55 ? 1 : 1 - (k - 0.55) / 0.45;
        const b = getBand(bandN++);
        const thick = (f.width * 3.2 * (1 - k * 0.7)) / Math.max(r, 1);
        const geo = bandGeo(f.style, Math.round(clamp(1 - thick, 0.55, 0.97) * 30) / 30);
        b.band.geometry = b.ink.geometry = geo;
        b.fill.geometry = fillGeo(f.style);
        b.band.visible = b.ink.visible = b.fill.visible = true;
        const y = 3 + k * 8, rot = -(f.rot + f.spin * f.t);
        b.band.position.set(f.x, y, f.y); b.band.scale.set(r, 1, r); b.band.rotation.y = rot;
        b.ink.position.set(f.x, y - 0.4, f.y); b.ink.scale.set(r * 1.045, 1, r * 1.045); b.ink.rotation.y = rot;
        b.fill.position.set(f.x, y - 0.8, f.y); b.fill.scale.set(r, 1, r); b.fill.rotation.y = rot;
        b.band.material.color.copy(c).lerp(tmp.setRGB(1, 1, 1), 0.25 * (1 - k)); b.band.material.opacity = a;
        b.ink.material.color.copy(c).multiplyScalar(INK); b.ink.material.opacity = a;
        b.fill.material.color.copy(c); b.fill.material.opacity = 0.16 * (1 - k);
      } else if (f.kind === 'spikes') {
        drawSpikes(f, k);
      } else if (f.kind === 'bolt') {
        drawBolt(f, k, c);
      } else if (f.kind === 'flash') {
        const pop = 0.35 + 0.65 * easeOut(Math.min(1, k * 3.5)), a = k < 0.5 ? 1 : 1 - (k - 0.5) / 0.5;
        star(f.x, 36, f.y, f.r * 0.42 * pop, f.color, a, hash(f.x + f.y) * TAU);
        halo.add(f.x, 30, f.y, f.r * 1.5, c.r, c.g, c.b, 0.22 * (1 - k));
      } else if (f.kind === 'tele') {
        disc(f.x, f.y, f.r, f.color, k);
      } else if (f.kind === 'line') {
        ghostBeams.add(f.x, 2, f.y, f.x1, 2, f.y1, f.width, 1, c.r, c.g, c.b);
      } else if (f.kind === 'shell') {
        const x = lerp(f.x0, f.x, k), y = lerp(f.y0, f.y, k), h = 24 + Math.sin(k * Math.PI) * f.h * 2.2;
        puffs.add(x, h, y, f.t * 9, f.t * 6, 10, c.r, c.g, c.b);
        puffs.add(x, h, y, f.t * 9, f.t * 6, 5.5, 1, 1, 0.9);
        disc(f.x, f.y, f.r * (1 - k * 0.5), f.color, 0, 0.85);
      } else if (f.kind === 'ghost') {
        dots.add(f.x, 26, f.y, 44 * (1 - k * 0.5), c.r, c.g, c.b, (1 - k) * 0.4);
      } else if (SKILL_VFX[f.kind]) {
        SKILL_VFX[f.kind](kit, f, k, g); // per-skill effects (render3d/vfxSkills)
      }
    }
  }

  // The shatter: a crown erupting from the ground. What it is made of comes from the skin.
  function drawSpikes(f, k) {
    const grow = easeOut(Math.min(1, k / 0.14)), shrink = 1 - Math.max(0, (k - 0.5) / 0.5) ** 1.6;
    const c = col(f.color), ac = col(f.accent), mc = col(f.metal);
    const cr = CROWN[f.crown] || CROWN.thorn, pieces = crowns[cr.geo];
    for (let i = 0; i < f.n; i++) {
      const h1 = hash(f.seed + i), h2 = hash(f.seed + i * 7.3 + 1), h3 = hash(f.seed + i * 3.1 + 2);
      const ang = (i / f.n) * TAU + h1 * 0.6;
      const tilt = cr.tilt[0] + h2 * cr.tilt[1]; // radians from vertical
      const base = f.r * (0.1 + h3 * 0.45), len = f.r * (0.5 + h1 * 0.65) * grow * cr.len;
      const bx = f.x + Math.cos(ang) * base, by = f.y + Math.sin(ang) * base;
      const dx = Math.cos(ang) * Math.sin(tilt), dy = Math.sin(ang) * Math.sin(tilt), dz = Math.cos(tilt);
      const th = f.r * (0.13 + h2 * 0.12) * shrink * cr.thick;
      if (th < 0.3) continue;
      const m = i % 3 === 0 ? ac : (cr.metal && i % 2 ? mc : c);
      pieces.add(bx, 0, by, bx + dx * len, dz * len, by + dy * len, th, th, m.r, m.g, m.b);
    }
  }

  // A jagged ribbon: wide coloured strip with a raised white core.
  function drawBolt(f, k, c) {
    const w = f.width * (k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4);
    if (w < 0.2) return;
    const seg = (x0, h0, y0, x1, h1, y1) => {
      beams.add(x0, h0, y0, x1, h1, y1, w * 3.4, w * 0.9, c.r, c.g, c.b);
      beams.add(x0, h0 + w * 0.4, y0, x1, h1 + w * 0.4, y1, w * 1.3, w * 1.6, 1, 1, 1);
    };
    if (f.sky) {
      const x = f.pts[0], y = f.pts[1], n = 8;
      let px = x + (hash(f.seed) - 0.5) * 160, ph = 760, py = y + (hash(f.seed + 5) - 0.5) * 160;
      for (let i = 1; i <= n; i++) {
        const t = i / n, j = i === n ? 0 : 44;
        const nx = lerp(px, x, t * t) + (hash(f.seed + i) - 0.5) * j, ny = lerp(py, y, t * t) + (hash(f.seed + i * 2.7) - 0.5) * j;
        const nh = 760 * (1 - t);
        seg(px, ph, py, nx, nh, ny);
        px = nx; ph = nh; py = ny;
      }
      if (k < 0.5) star(x, 14, y, 46 * (1 - k), f.color, 1, f.seed);
      return;
    }
    const p = f.pts;
    for (let i = 2; i < p.length; i += 2) {
      const h0 = 26 + (hash(p[i - 2] + i) - 0.5) * 18, h1 = 26 + (hash(p[i] + i + 2) - 0.5) * 18;
      seg(p[i - 2], h0, p[i - 1], p[i], h1, p[i + 1]);
    }
    if (k < 0.45 && f.r) star(p[p.length - 2], 30, p[p.length - 1], 26 * (1 - k), f.color, 1, p[0]);
  }

  const kit = { beams, ghostBeams, dots, halo, puffs, crowns, debris, disc, star };
  const layers = SKILL_VFX_LAYERS.map(make => make(scene, kit)); // pooled per-area layers (vfxSkills)
  const groups = [beams, ghostBeams, puffs, ...Object.values(crowns), ...Object.values(debris)];
  return {
    beams, dots, halo, puffs, disc, star,
    begin(camera) {
      camQuat = camera.quaternion;
      for (const grp of groups) grp.begin();
      dots.begin(); halo.begin();
      bandN = 0; discN = 0; starN = 0;
      for (const l of layers) l.begin();
    },
    draw(g) { syncDecals(g); drawParticles(g); drawFx(g); for (const l of layers) l.draw(g); },
    end(pixelScale) {
      for (const grp of groups) grp.end();
      dots.end(pixelScale); halo.end(pixelScale);
      for (const l of layers) l.end();
      for (let i = bandN; i < bands.length; i++) bands[i].band.visible = bands[i].ink.visible = bands[i].fill.visible = false;
      for (let i = discN; i < discs.length; i++) discs[i].fill.visible = discs[i].inner.visible = discs[i].rim.visible = false;
      for (let i = starN; i < stars.length; i++) stars[i].outer.visible = stars[i].inner.visible = false;
    },
  };
}
