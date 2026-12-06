// Keeps 3D objects in step with game entities and layers on presentation-only animation:
// spawn pop, walk cycles, attack wind-up and lunge, hit squash, death squish.
import * as THREE from 'three';
import { TAU, clamp } from '../core/util.js';
import { ENEMIES } from '../data/enemies.js';
import { HERALDS } from '../data/skills.js';
import { HOSTILE, RARITY_COLOR } from '../data/skins.js';
import { CURRENCY } from '../data/currency.js';
import { radiusOf } from '../systems/stats.js';
import { CYCLONE_R } from '../game/skills.js';
import { Chunks, bandGeo, col, gearGeo, slashGeo, toon } from './gfx.js';
import { allyModel, enemyModel, heroModel, portalModel, propModel, setEnemyState } from './models.js';
import { SKILLS } from '../data/skills.js';

const VIEW_X = 1050, VIEW_Y = 900;
const DEATH_TIME = 0.2, SPAWN_TIME = 0.28, LUNGE_TIME = 0.16;
const backOut = t => { const c = 2.2, u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };

export const lootColor = l => (l.item ? RARITY_COLOR[l.item.rarity] : (CURRENCY[l.currency.id] || {}).color || '#ffffff');
export const lootPos = l => {
  const k = clamp(l.t / 0.35, 0, 1);
  return { x: l.x0 + (l.x - l.x0) * k, y: l.y0 + (l.y - l.y0) * k, h: 10 + Math.sin(k * Math.PI) * 70 };
};

export function createActors(scene, vfx) {
  const flat = extra => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, ...extra });
  let player = null, playerClass = null;
  const sigilMat = flat({ opacity: 0.55 });
  const sigils = [new THREE.Mesh(bandGeo('cog', 0.9), sigilMat), new THREE.Mesh(bandGeo('cog', 0.86), sigilMat)];
  scene.add(...sigils);
  const heraldGears = Object.keys(HERALDS).map(id => {
    const m = new THREE.Mesh(gearGeo(8, 0.3, 0.3), toon(HERALDS[id].color, { emissive: HERALDS[id].color, emissiveIntensity: 0.35 }));
    m.castShadow = true;
    scene.add(m);
    return { id, mesh: m };
  });
  // flywheel slashes: a coloured crescent with a white inner edge, three blades
  const slashes = [0, 1, 2].map(() => {
    const outer = new THREE.Mesh(slashGeo(1.5), flat()), inner = new THREE.Mesh(slashGeo(1.5), flat({ color: 0xffffff }));
    outer.renderOrder = 4; inner.renderOrder = 5;
    scene.add(outer, inner);
    return { outer, inner };
  });

  const bullets = new Chunks(scene, new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial(), 400);
  const gems = new Chunks(scene, new THREE.OctahedronGeometry(1), toon(0xffffff, { flatShading: true }), 300, true);
  const saws = new Chunks(scene, gearGeo(12, 0.16, 0.25), toon(0xffffff), 24, true);

  const live = new Map(), free = {}, dying = [];
  const allies = new Map(), props = new Map(); // game sentry → model
  const spinSkill = p => { for (const k of Object.keys(p.slots)) { const id = p.slots[k]; if (id && SKILLS[id] && SKILLS[id].type === 'spin') return id; } return null; };
  let portal = null, stamp = 0, skinId = '', lastTime = 0;

  function applySkin(skin, id) {
    if (id === skinId || !player) return;
    skinId = id;
    player.metal.color.set(skin.metal);
    player.accent.color.set(skin.accent);
  }

  function syncPlayer(g, skin, time) {
    const p = g.player;
    if (p.classId !== playerClass) { // a different class wears a different body
      if (player) scene.remove(player.root);
      player = heroModel(p.classId);
      playerClass = p.classId;
      scene.add(player.root);
      skinId = '';
      applySkin(skin, p.skin);
    }
    player.root.visible = !p.dead;
    player.root.position.set(p.x, 0, p.y);
    player.root.rotation.y = -p.ang;
    player.anim(p, time);
    const active = heraldGears.filter(h => p.heralds[h.id] && !p.dead);
    for (const h of heraldGears) h.mesh.visible = false;
    active.forEach((h, i) => {
      const a = time * 1.7 + (i / active.length) * TAU;
      h.mesh.visible = true;
      h.mesh.position.set(p.x + Math.cos(a) * 34, 32 + Math.sin(time * 3 + i) * 4, p.y + Math.sin(a) * 34);
      h.mesh.scale.setScalar(7.5);
      h.mesh.rotation.set(time * 2, time * 5, 0.5);
    });
    sigilMat.color.copy(col(skin.primary));
    sigils[0].position.set(p.x, 1.6, p.y); sigils[0].scale.set(44, 1, 44); sigils[0].rotation.y = time * 0.9;
    sigils[1].position.set(p.x, 1.8, p.y); sigils[1].scale.set(29, 1, 29); sigils[1].rotation.y = -time * 1.4;
    sigils[0].visible = sigils[1].visible = !p.dead && active.length > 0;

    const spinId = p.castType === 'spin' ? spinSkill(p) : null;
    const spinning = p.channel && !p.dead && !!spinId;
    const R = spinning ? CYCLONE_R * radiusOf(p.skillSheets[spinId].area) : 0;
    slashes.forEach((s, i) => {
      s.outer.visible = s.inner.visible = spinning;
      if (!spinning) return;
      const rot = -(p.spin + (i / 3) * TAU), h = 20 + i * 9;
      s.outer.position.set(p.x, h, p.y); s.outer.scale.set(R, 1, R); s.outer.rotation.y = rot;
      s.inner.position.set(p.x, h + 0.6, p.y); s.inner.scale.set(R * 0.93, 1, R * 0.93); s.inner.rotation.y = rot - 0.12;
      s.outer.material.color.copy(col(i === 1 ? skin.accent : skin.primary));
    });
    if (p.dead) return;
    if (p.castAnim > 0.04) {
      const d = 34 * 1.28;
      vfx.star(p.x + Math.cos(p.ang) * d, 40, p.y + Math.sin(p.ang) * d, 20 * (p.castAnim / 0.12), skin.primary, 1, time * 40);
    }
  }

  function release(e, m) {
    live.delete(e);
    if (e.dead) { m.dieT = 0; dying.push(m); return; }
    m.root.visible = false;
    (free[m.shape] || (free[m.shape] = [])).push(m);
  }

  function syncEnemies(g, cx, cy, time, dt) {
    stamp++;
    for (const e of g.enemies) {
      if (e.dead || Math.abs(e.x - cx) > VIEW_X || Math.abs(e.y - cy) > VIEW_Y) continue;
      const shape = e.def.shape || e.type;
      let m = live.get(e);
      if (!m) {
        m = (free[shape] && free[shape].pop()) || enemyModel(shape);
        m.shape = shape;
        if (!m.root.parent) scene.add(m.root);
        m.root.visible = true;
        m.stateKey = '';
        m.born = time; m.lx = e.x; m.ly = e.y; m.move = 0; m.lungeT = 0; m.prev = e.state; m.squash = 0;
        m.base = (e.r / (ENEMIES[shape] || e.def).r) * 1.18;
        m.ent = e;
        live.set(e, m);
      }
      m.stamp = stamp;
      // walking speed drives the gait
      const moved = Math.hypot(e.x - m.lx, e.y - m.ly) / Math.max(dt, 1e-3);
      m.move += (clamp(moved / Math.max(40, e.speed), 0, 1) - m.move) * Math.min(1, dt * 10);
      m.lx = e.x; m.ly = e.y;
      // attack wind-up pulls back, the release lunges forward
      if (m.prev === 'windup' && e.state !== 'windup') m.lungeT = LUNGE_TIME;
      m.prev = e.state;
      m.lungeT = Math.max(0, m.lungeT - dt);
      const off = e.state === 'windup' ? -9 * (1 - clamp(e.st / 0.28, 0, 1)) : 16 * (m.lungeT / LUNGE_TIME);
      m.root.position.set(e.x + Math.cos(e.ang) * off, 0, e.y + Math.sin(e.ang) * off);
      m.root.rotation.y = -e.ang;
      // spawn pop and hit squash
      m.squash += ((e.flash > 0 ? 1 : 0) - m.squash) * Math.min(1, dt * 30);
      const pop = backOut(clamp((time - m.born) / SPAWN_TIME, 0, 1));
      m.root.scale.set(m.base * pop * (1 + m.squash * 0.2), m.base * pop * (1 - m.squash * 0.2), m.base * pop * (1 + m.squash * 0.2));
      setEnemyState(m, e);
      if (!e.frozen) m.anim(e, m);
      if ((e.state === 'wind' || e.state === 'fuse' || e.state === 'aim') && !e.frozen) {
        vfx.star(e.x, e.r * 2.6 + 30, e.y, 11 + Math.sin(time * 30) * 2, HOSTILE.primary, 1, time * 6);
      }
    }
    for (const [e, m] of live) if (m.stamp !== stamp) release(e, m);
    // death squish: flash white, flatten and spread, then recycle
    for (let i = dying.length - 1; i >= 0; i--) {
      const m = dying[i];
      m.dieT += dt;
      const k = clamp(m.dieT / DEATH_TIME, 0, 1);
      setEnemyState(m, m.ent, true);
      m.root.scale.set(m.base * (1 + k * 0.7), m.base * Math.max(0.04, 1 - k * 1.1), m.base * (1 + k * 0.7));
      if (k >= 1) {
        m.root.visible = false;
        m.ent = null;
        (free[m.shape] || (free[m.shape] = [])).push(m);
        dying.splice(i, 1);
      }
    }
  }

  function syncProjectiles(g, skin, time) {
    const c = col(skin.primary), mc = col(skin.metal), hc = col(HOSTILE.primary);
    saws.begin(); bullets.begin();
    for (const pr of g.proj) {
      if (pr.kind === 'orb') {
        const ac = col(skin.accent), pulse = 1 + Math.sin(time * 18) * 0.12;
        vfx.puffs.add(pr.x, 34, pr.y, time * 3, time * 4, pr.r * pulse, ac.r, ac.g, ac.b);
        vfx.puffs.add(pr.x, 34, pr.y, -time * 5, time * 2, pr.r * 0.55, 1, 1, 1);
        vfx.star(pr.x, 34, pr.y, pr.r * 1.9, skin.primary, 0.55, time * 5);
      } else if (pr.kind === 'saw') {
        saws.add(pr.x, 20, pr.y, 0.2, pr.rot, pr.r * 1.3, mc.r, mc.g, mc.b);
        // motion arcs trailing the blade
        for (let i = 0; i < 2; i++) {
          const a = pr.rot * 0.5 + i * Math.PI, a2 = a + 1.1, r = pr.r * 1.25;
          vfx.beams.add(pr.x + Math.cos(a) * r, 21, pr.y + Math.sin(a) * r, pr.x + Math.cos(a2) * r, 21, pr.y + Math.sin(a2) * r, 3, 1.5, 1, 1, 1);
        }
      } else {
        const sp = Math.hypot(pr.vx, pr.vy) || 1, ux = pr.vx / sp, uy = pr.vy / sp;
        vfx.beams.add(pr.x - ux * 46, 30, pr.y - uy * 46, pr.x - ux * 10, 30, pr.y - uy * 10, 3, 1.4, c.r, c.g, c.b);
        vfx.beams.add(pr.x - ux * 12, 30, pr.y - uy * 12, pr.x + ux * 6, 30, pr.y + uy * 6, 6.5, 6.5, mc.r, mc.g, mc.b);
        vfx.beams.add(pr.x - ux * 22, 31, pr.y - uy * 22, pr.x - ux * 6, 31, pr.y - uy * 6, 2.2, 2.4, 1, 1, 1);
      }
    }
    for (const b of g.eproj) {
      const bc = b.color ? col(b.color) : hc;
      bullets.add(b.x, 26, b.y, 0, 0, 6, bc.r, bc.g, bc.b);
      bullets.add(b.x, 28, b.y, 0, 0, 3.2, 1, 0.95, 0.85);
    }
    for (const m of g.mines || []) {
      const armed = m.arm <= 0, blink = armed && Math.sin(time * 10 + m.x) > 0;
      vfx.puffs.add(m.x, 6, m.y, 0, m.x, 9, 0.25, 0.26, 0.34);
      vfx.puffs.add(m.x, 13, m.y, 0, 0, 3.6, blink ? 1 : c.r, blink ? 1 : c.g, blink ? 1 : c.b);
      if (armed) vfx.disc(m.x, m.y, 75, skin.primary, 0, 0.3);
    }
    saws.end(); bullets.end();

    gems.begin();
    for (const l of g.loot) {
      const pos = lootPos(l), c2 = col(lootColor(l));
      if (l.hidden) { gems.add(pos.x, pos.h, pos.y, 0, l.x, 3.4, 0.32, 0.33, 0.38); continue; }
      const notable = l.currency || (l.item.rarity !== 'normal' && l.item.rarity !== 'magic');
      gems.add(pos.x, pos.h + 4 + Math.sin(time * 4 + l.x) * 2.5, pos.y, 0, time * 2 + l.x, l.currency ? 5 : 6.5, c2.r, c2.g, c2.b);
      if (notable && l.t > 0.35) {
        const tall = l.currency ? 90 : 200;
        vfx.beams.add(l.x, 0, l.y, l.x, tall, l.y, 2.4, 2.4, c2.r, c2.g, c2.b);
        vfx.halo.add(l.x, 12, l.y, 70, c2.r, c2.g, c2.b, 0.35);
      }
    }
    gems.end();
  }

  /** Summoned allies borrow monster bodies; a ring in the player's colours marks them as yours. */
  function syncSentries(g, skin, time, dt) {
    stamp++;
    for (const s of g.sentries) {
      let m = allies.get(s);
      if (!m) {
        m = allyModel(s.mode);
        m.fake = { anim: Math.random() * 5, state: 'idle', st: 0, life: 1, maxLife: 1, phase: 0, enraged: false, ang: 0 };
        m.rig = { move: 0 }; m.age = 0;
        scene.add(m.root);
        allies.set(s, m);
      }
      m.stamp = stamp;
      m.age += dt; m.fake.anim += dt; m.fake.ang = s.ang;
      m.fake.state = s.biteT > 0 ? 'windup' : 'idle'; m.fake.st = Math.max(0, s.biteT);
      m.rig.move += ((s.moving ? 1 : 0) - m.rig.move) * Math.min(1, dt * 10);
      m.root.position.set(s.x, 0, s.y);
      m.root.rotation.y = -s.ang;
      m.root.scale.setScalar(m.size * (m.age < 0.3 ? backOut(m.age / 0.3) : s.t < 0.6 ? Math.max(0.05, s.t / 0.6) : 1));
      m.anim(m.fake, m.rig);
      vfx.disc(s.x, s.y, 20, skin.accent, 0, 0.55);
    }
    for (const [s, m] of allies) {
      if (m.stamp === stamp) continue;
      scene.remove(m.root);
      allies.delete(s);
    }
  }

  function syncProps(g, time) {
    stamp++;
    for (const pr of g.props) {
      if (pr.dead) continue;
      let m = props.get(pr);
      if (!m) { m = propModel(pr.kind, pr.color || '#ffffff'); m.born = time; scene.add(m.root); props.set(pr, m); }
      m.stamp = stamp;
      m.root.position.set(pr.x, 0, pr.y);
      m.root.scale.setScalar(backOut(clamp((time - m.born) / 0.3, 0, 1)));
      if (pr.ang !== undefined) m.root.rotation.y = -pr.ang;
      const c = col(pr.color || '#ffffff');
      const k = pr.active ? 0.75 + Math.sin(time * 7) * 0.25 : 0.55;
      m.emissive.material.color.copy(c).multiplyScalar(k).addScalar(pr.active ? 0.2 : 0);
      if (!pr.loom) m.emissive.rotation.y = time * (pr.active ? 2.5 : 0.7);
      if (pr.r > 0) vfx.disc(pr.x, pr.y, pr.r, pr.color || '#ffffff', pr.progress || 0, pr.active ? 1 : 0.45);
    }
    for (const [pr, m] of props) {
      if (m.stamp === stamp) continue;
      scene.remove(m.root);
      props.delete(pr);
    }
  }

  function syncPortal(g, time) {
    if (!g.portal) { if (portal) portal.root.visible = false; return; }
    if (!portal) { portal = portalModel(); scene.add(portal.root); }
    const k = Math.min(1, g.portal.t / 1.2);
    portal.root.visible = true;
    portal.root.position.set(g.portal.x, 0, g.portal.y);
    portal.root.scale.setScalar(Math.max(0.01, backOut(k)));
    portal.rings.forEach((r, i) => { r.rotation.y = time * (1.5 + i) * (i % 2 ? -1 : 1); r.position.y = 4 + i * 6 + Math.sin(time * 3 + i) * 2; });
    vfx.halo.add(g.portal.x, 30, g.portal.y, 300, 0.5, 0.8, 1, 0.3 * k);
  }

  return {
    sync(g, skin, time) {
      const dt = clamp(time - lastTime, 0, 0.05);
      lastTime = time;
      applySkin(skin, g.player.skin);
      syncPlayer(g, skin, time);
      syncEnemies(g, g.cam.x, g.cam.y, time, dt);
      syncProjectiles(g, skin, time);
      syncSentries(g, skin, time, dt);
      syncProps(g, time);
      syncPortal(g, time);
    },
  };
}
