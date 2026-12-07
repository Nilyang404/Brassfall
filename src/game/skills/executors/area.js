// Area family: things that land somewhere after a moment, or stay on the ground.
//   lob     { range = 620, radius = 105, delay = 0.42 }  — a shell arcs to the aim point and bursts
//           (extra projectiles add shells around it)
//   rain    { range = 620, count = 7, spread = 150, radius = 62 } — many small blasts fall over
//           the duration (extra projectiles add two each)
//   blast   { radius = 115, force = 280 } — bursts at once where the caster stands (traps, mines)
//   ground  { range = 600, radius = 90, ticks = 6, every = 0.5, delay = 0.3 } — a patch of ground
//           that strikes everything on it every `every` seconds (burning ground, storm calls)
// Lingering spell ground (spell world, see ./spellWorld.js; drawn by render3d/vfxSkills/spells.js):
//   meteor  { range = 620, radius = 180, delay = 1.2, burn = 0.25, burnTime = 3 } — a marked
//           point; a falling star hits it, then the ground burns for `burn` of the hit per second
//   dotZone { range = 600, zone: { radius, duration, max, style, wither = 0, heal = 0 } } — a
//           patch dealing the skill's damage per second (fire burns; other types are spell DoTs),
//           adding `wither` stacks a second; a kill inside heals `heal` of your life
//   omen    { range = 620, radius = 90, max = 3, prime = 0.5, fuse = 1.6 } — a storm sigil that
//           strikes after `fuse`; casting while any is primed sets them all off instead
//   flameWall { range = 600, length = 280, duration = 4, max = 3, feed = 0.3 } — a wall of fire;
//           projectiles crossing it gain `feed` × the wall's base fire as added fire
//   mist    { range = 600, radius = 100, travel = 3, max = 3, chill = 0.25, burstMult = 3 } — a
//           cloud creeps to the aim point dealing damage per second, then bursts
import { TAU, rand } from '../../../core/util.js';
import { sfx } from '../../../core/audio.js';
import { radiusOf } from '../../../systems/stats.js';
import { skillMult } from '../../../systems/damage.js';
import { addFx, explode, shake, skinOf, stampDecal } from '../../../fx/effects.js';
import { burst } from '../../../fx/particles.js';
import { applyBurn, applyChill, applyWither } from '../../combat.js';
import { aimPoint, blast, schedule, strike } from '../hits.js';
import { scatter } from './projectile.js';
import {
  applySpellDot, dotRate, enemiesNear, entitiesOf, makeRoom, segDist, spawnEntity, spellWorld, steadyHit, withAddedFire,
} from './spellWorld.js';

/** Seconds a ground burn or DoT lingers after the monster steps out. */
const LINGER = 0.4;
const SCORCH = Object.freeze({ imprint: false, secondary: '#000000' });

/** The main damage type of a skill (its largest base). */
const mainType = skill => Object.entries(skill.base || {}).sort((a, b) => b[1] - a[1])[0]?.[0] || 'phys';

/** One frame of ground damage on a monster: fire burns (an Ignite), other types are spell DoTs. */
function scorchOrRot(g, ent, e) {
  const dps = dotRate(ent.hit, e, ent.caster.sheet, ent.type);
  if (!(dps > 0)) return;
  if (ent.type === 'fire') {
    applyBurn(e, dps, LINGER);
    e.lastSource = ent.caster.kind; e.lastSkill = ent.skill;
  } else {
    applySpellDot(g, e, { id: ent.skill, type: ent.type, dps, dur: LINGER, source: ent.caster.kind });
  }
}

// ── ground zones: Crossroads, Burnt Offering, the burning crater ──

function updateZone(g, ent, dt) {
  if (ent.t >= ent.life) return true;
  ent.pulse -= dt;
  const pulse = ent.pulse <= 0;
  if (pulse) ent.pulse += 1;
  const A = ent.caster.sheet.ail;
  for (const e of enemiesNear(g, ent.x, ent.y, ent.r)) {
    scorchOrRot(g, ent, e);
    if (pulse && ent.wither > 0) applyWither(e, ent.wither, 4, A ? A.wither.max : 10, A ? A.wither.effect : 1);
  }
  return false;
}

function zoneKill(g, ent, e) {
  if (!(ent.heal > 0) || Math.hypot(e.x - ent.x, e.y - ent.y) > ent.r + e.r) return;
  const p = g.player;
  if (p && !p.dead && p.sheet) p.life = Math.min(p.sheet.maxLife, p.life + p.sheet.maxLife * ent.heal);
  addFx(g, { kind: 'spStar', dur: 0.18, x: e.x, y: e.y, r: 30, el: 'fire', seed: e.x });
}

/** Lay a ground zone. spec: { x, y, r, life, style, share, wither, heal, max } */
export function layZone(g, caster, skill, spec) {
  if (spec.max) makeRoom(g, skill.id, 'zone', spec.max);
  return spawnEntity(g, {
    kind: 'zone', skill: skill.id, caster, style: spec.style, x: spec.x, y: spec.y, r: spec.r, life: spec.life, pulse: 1,
    type: mainType(skill), hit: steadyHit(caster, skill, spec.share ?? 1), wither: spec.wither || 0, heal: spec.heal || 0,
    seed: Math.random() * 1000, update: updateZone, onKill: zoneKill,
  });
}

// ── Omen of the Thunderer ──

function omenStrike(g, ent) {
  const skill = ent.skillDef;
  blast(g, ent.caster, skill, ent.x, ent.y, ent.r, 160);
  addFx(g, { kind: 'spBolt', dur: 0.26, x: ent.x, y: ent.y, r: ent.r, seed: ent.seed });
  burst(g.ps, ent.x, ent.y, { n: 8, kind: 'smoke', speed: [ent.r, ent.r * 2.4], life: [0.35, 0.6], size: [14, 24], drag: 4 });
  burst(g.ps, ent.x, ent.y, { n: 6, kind: 'shard', colors: ['#8e63e8', '#efe6ff', '#3a3340'], speed: [120, 360], life: [0.4, 0.8], size: [3, 6] });
  shake(g, 0.12);
  sfx('zap'); sfx('thump', { vol: 0.5 });
}

function updateSigil(g, ent) {
  ent.primed = ent.t >= ent.prime;
  if (ent.t < ent.fuse) return false;
  omenStrike(g, ent);
  return true;
}

// ── Wall of Phlegethon ──

/** Projectiles crossing the wall come out burning: once each, the player's and the spell world's. */
function feedProjectiles(g, ent) {
  const near = pr => !pr.phleg && segDist(pr.x, pr.y, ent.ax, ent.ay, ent.bx, ent.by) < 26;
  for (let i = 0; i < g.proj.length; i++) {
    const pr = g.proj[i];
    if (pr.caster && near(pr)) g.proj[i] = { ...pr, phleg: true, caster: withAddedFire(pr.caster, ent.feed) };
  }
  for (const other of g.spellWorld.list) {
    if (other.vx === undefined || !other.caster || !near(other)) continue;
    other.phleg = true; // spell-world entities are mutated in place (hot path)
    other.caster = withAddedFire(other.caster, ent.feed);
  }
}

function updateWall(g, ent) {
  if (ent.t >= ent.life) return true;
  for (const e of g.enemies) {
    if (e.dead || e.invuln || segDist(e.x, e.y, ent.ax, ent.ay, ent.bx, ent.by) > ent.thick + e.r) continue;
    scorchOrRot(g, ent, e);
  }
  feedProjectiles(g, ent);
  return false;
}

// ── Hyperborean Mist ──

function mistBurst(g, ent) {
  const skill = ent.skillDef, c = ent.caster;
  for (const e of enemiesNear(g, ent.x, ent.y, ent.r)) strike(g, c, skill, e, e.x - ent.x, e.y - ent.y, 140, true, skill.burstMult ?? 3);
  addFx(g, { kind: 'spShards', dur: 0.5, x: ent.x, y: ent.y, r: ent.r, seed: ent.seed });
  shake(g, 0.1);
  sfx('shatter', { vol: 0.8 });
}

function updateMist(g, ent, dt) {
  const k = Math.min(1, ent.t / ent.travel);
  ent.x = ent.x0 + (ent.x1 - ent.x0) * k; ent.y = ent.y0 + (ent.y1 - ent.y0) * k;
  for (const e of enemiesNear(g, ent.x, ent.y, ent.r)) {
    scorchOrRot(g, ent, e);
    applyChill(e, ent.chill, LINGER);
  }
  if (k < 1) return false;
  mistBurst(g, ent);
  return true;
}

export const AREA = {
  lob(g, caster, skill, aim) {
    const sheet = caster.sheet, skin = skinOf(g.player.skin);
    const n = 1 + sheet.projectiles, R = (skill.radius || 105) * radiusOf(sheet.area), t = aimPoint(caster, aim, skill.range || 620);
    sfx('thump');
    for (let i = 0; i < n; i++) {
      const a = (i / Math.max(1, n - 1)) * TAU + rand(0.5);
      const x = i === 0 ? t.x : t.x + Math.cos(a) * R * 0.9, y = i === 0 ? t.y : t.y + Math.sin(a) * R * 0.9;
      const delay = (skill.delay || 0.42) + i * 0.05;
      addFx(g, { kind: 'shell', dur: delay, x0: caster.x, y0: caster.y, x, y, h: 130, r: R, color: skin.secondary });
      schedule(g, delay, () => { explode(g, x, y, R, skin, 1.15); blast(g, caster, skill, x, y, R, 260); });
    }
  },

  rain(g, caster, skill, aim) {
    const sheet = caster.sheet, skin = skinOf(g.player.skin), t = aimPoint(caster, aim, skill.range || 620);
    const n = (skill.count || 7) + sheet.projectiles * 2, spread = (skill.spread || 150) * radiusOf(sheet.area), R = (skill.radius || 62) * radiusOf(sheet.area);
    addFx(g, { kind: 'tele', dur: 0.5, x: t.x, y: t.y, r: spread + R, color: skin.secondary });
    for (let i = 0; i < n; i++) {
      const { x, y } = scatter(t.x, t.y, spread), delay = 0.35 + (i / n) * 1.3 * sheet.duration;
      schedule(g, delay - 0.3, () => addFx(g, { kind: 'shell', dur: 0.3, x0: x - 90, y0: y - 40, x, y, h: 150, r: R, color: skin.secondary }));
      schedule(g, delay, () => { explode(g, x, y, R, skin, 0.55); blast(g, caster, skill, x, y, R, 120); });
    }
    sfx('thump');
  },

  blast(g, caster, skill) {
    const R = (skill.radius || 115) * radiusOf(caster.sheet.area);
    explode(g, caster.x, caster.y, R, g.player.skin, 0.9);
    blast(g, caster, skill, caster.x, caster.y, R, skill.force ?? 280);
  },

  ground(g, caster, skill, aim) {
    const sheet = caster.sheet, skin = skinOf(g.player.skin), t = aimPoint(caster, aim, skill.range || 600);
    const R = (skill.radius || 90) * radiusOf(sheet.area), every = skill.every || 0.5;
    const ticks = Math.max(1, Math.round((skill.ticks || 6) * sheet.duration)), delay = skill.delay ?? 0.3;
    addFx(g, { kind: 'tele', dur: delay + ticks * every, x: t.x, y: t.y, r: R, color: skin.secondary });
    for (let i = 0; i < ticks; i++) {
      schedule(g, delay + i * every, () => {
        addFx(g, { kind: 'ring', dur: 0.3, x: t.x, y: t.y, r0: R * 0.3, r1: R, color: skin.secondary, width: 4, style: 'smooth', rot: 0, spin: 0 });
        blast(g, caster, skill, t.x, t.y, R, 0);
      });
    }
    sfx('thump', { vol: 0.6 });
  },

  meteor(g, caster, skill, aim) {
    const sheet = caster.sheet, t = aimPoint(caster, aim, skill.range || 620);
    const R = (skill.radius || 180) * radiusOf(sheet.area), delay = skill.delay || 1.2, seed = Math.random() * 1000;
    spellWorld(g);
    addFx(g, { kind: 'spMark', dur: delay, x: t.x, y: t.y, r: R, seed });
    // the star is seen coming the whole time (the 'shell' arc), then plunges in the last 150 ms
    addFx(g, { kind: 'shell', dur: delay, x0: t.x - 260, y0: t.y - 320, x: t.x, y: t.y, h: 240, r: R * 0.35, color: '#ff8a1f' });
    schedule(g, Math.max(0, delay - 0.15), () => addFx(g, { kind: 'spStreak', dur: 0.15, x: t.x, y: t.y, r: R, seed }));
    schedule(g, delay, () => {
      blast(g, caster, skill, t.x, t.y, R, 320);
      addFx(g, { kind: 'spStar', dur: 0.3, x: t.x, y: t.y, r: R * 1.2, el: 'fire', seed });
      addFx(g, { kind: 'spSmokeRing', dur: 0.8, x: t.x, y: t.y, r: R * 1.1, seed });
      burst(g.ps, t.x, t.y, { n: 12, kind: 'shard', colors: ['#3a2a22', '#6b4a36', '#ff8a1f'], speed: [R * 1.5, R * 4], life: [0.6, 1.2], size: [5, 11] });
      stampDecal(g, t.x, t.y, R * 0.85, SCORCH);
      shake(g, 0.35);
      sfx('boom');
      layZone(g, caster, skill, { x: t.x, y: t.y, r: R * 0.7, life: (skill.burnTime || 3) * sheet.duration, style: 'embers', share: skill.burn ?? 0.25 });
    });
    sfx('thump', { vol: 0.5 });
  },

  dotZone(g, caster, skill, aim) {
    const z = skill.zone || {}, sheet = caster.sheet, t = aimPoint(caster, aim, skill.range || 600);
    const r = (z.radius || 120) * radiusOf(sheet.area);
    layZone(g, caster, skill, { x: t.x, y: t.y, r, life: (z.duration || 5) * sheet.duration, style: z.style || 'embers', wither: z.wither, heal: z.heal, max: z.max || 3 });
    addFx(g, { kind: 'ring', dur: 0.3, x: t.x, y: t.y, r0: r * 0.4, r1: r, color: '#1c1c22', width: 4, style: 'smooth', rot: 0, spin: 0 });
    sfx('thump', { vol: 0.5 });
  },

  omen(g, caster, skill, aim) {
    const primed = entitiesOf(g, skill.id, 'sigil').filter(s => s.primed);
    if (primed.length) {
      for (const s of primed) { s.done = true; omenStrike(g, s); }
      return;
    }
    const t = aimPoint(caster, aim, skill.range || 620);
    makeRoom(g, skill.id, 'sigil', skill.max || 3);
    spawnEntity(g, {
      kind: 'sigil', skill: skill.id, skillDef: skill, caster, x: t.x, y: t.y, r: (skill.radius || 90) * radiusOf(caster.sheet.area),
      prime: skill.prime ?? 0.5, fuse: (skill.fuse || 1.6), primed: false, seed: Math.random() * 1000, update: updateSigil,
    });
    sfx('chime', { vol: 0.35 });
  },

  flameWall(g, caster, skill, aim) {
    const sheet = caster.sheet, t = aimPoint(caster, aim, skill.range || 600);
    const half = ((skill.length || 280) * radiusOf(sheet.area)) / 2, a = aim.ang + Math.PI / 2;
    const dx = Math.cos(a) * half, dy = Math.sin(a) * half;
    makeRoom(g, skill.id, 'wall', skill.max || 3);
    const feed = (skill.feed ?? 0.3) * (skill.base.fire || 0) * skillMult(caster.level);
    spawnEntity(g, {
      kind: 'wall', skill: skill.id, caster, x: t.x, y: t.y, ax: t.x - dx, ay: t.y - dy, bx: t.x + dx, by: t.y + dy, ang: a,
      thick: 22, life: (skill.duration || 4) * sheet.duration, type: 'fire', hit: steadyHit(caster, skill), feed,
      seed: Math.random() * 1000, update: updateWall,
    });
    burst(g.ps, t.x, t.y, { n: 8, kind: 'shard', colors: ['#2a1a14', '#4a2a1a'], speed: [80, 200], life: [0.4, 0.7], size: [3, 6] });
    sfx('thump', { vol: 0.6 });
  },

  mist(g, caster, skill, aim) {
    const sheet = caster.sheet, t = aimPoint(caster, aim, skill.range || 600);
    makeRoom(g, skill.id, 'mist', skill.max || 3);
    spawnEntity(g, {
      kind: 'mist', skill: skill.id, skillDef: skill, caster, x: caster.x, y: caster.y, x0: caster.x, y0: caster.y, x1: t.x, y1: t.y,
      r: (skill.radius || 100) * radiusOf(sheet.area), travel: (skill.travel || 3) * sheet.duration, chill: skill.chill ?? 0.25,
      type: 'cold', hit: steadyHit(caster, skill), seed: Math.random() * 1000, update: updateMist,
    });
    sfx('dash', { vol: 0.4 });
  },
};
