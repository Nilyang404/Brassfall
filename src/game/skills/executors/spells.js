// Spell family: slow spell projectiles that live in the spell world, anchored novas, corpse
// detonation and the rolling song ring. Lingering ground spells are in ./area.js.
//   fireball  { speed = 700, projLife = 1.1, radius = 50, radiusMax = 90, grow = 520 }
//             flies until it touches an enemy or a wall, then bursts; the burst grows with the
//             distance flown (extra projectiles fan out)
//   needle    { speed = 260, projLife = 2.5 } — a slow shard that pierces everything it passes;
//             live needles are anchors for `anchorNova`
//   kiss      { speed = 380, projLife = 1.6, touch = 0.25, dotTime = 3.8, heal = 0.005 } — a slow
//             wisp: a small hit (`touch` of the damage) plus the full damage as Styx over
//             `dotTime`; you recover `heal` of your life per second per afflicted enemy
//   anchorNova { radius = 160, anchors = 6, freezeAt = 0.15 } — frost bursts around you, or around
//             every live needle; hits of over `freezeAt` of a monster's life freeze it
//   pyre      { range = 600, reach = 120, radius = 110, lifeShare = 0.06 } — a corpse near the aim
//             point (else one of your minions) bursts for base + `lifeShare` of its life;
//             with neither, a smaller bare flare of the base damage
//   miasma    { range = 600, radius = 140, duration = 4, spread = 140 } — enemies near the aim point
//             take the damage per second as Styx; when one dies its Styx DoTs spread
//   lament    { radius = 260, roll = 0.35, slow = 0.2, slowTime = 4, wither = 1 } — a ring rolls
//             out; what it passes is hit, slowed and Withered `wither` extra stacks
import { TAU, lerp, rand } from '../../../core/util.js';
import { sfx } from '../../../core/audio.js';
import { radiusOf } from '../../../systems/stats.js';
import { freezeDuration, skillMult } from '../../../systems/damage.js';
import { addFx, shake, stampDecal } from '../../../fx/effects.js';
import { burst } from '../../../fx/particles.js';
import { applyDebuff, applyFreeze, applyWither } from '../../combat.js';
import { solid } from '../../world.js';
import { aimPoint, blast, schedule, strike } from '../hits.js';
import { applySpellDot, dotRate, enemiesNear, entitiesOf, spawnEntity, steadyHit, takeCorpse, touching } from './spellWorld.js';

/** Flat comic colours per element: fill, shade (ink-side) and a hot accent used sparingly. */
export const SPELL_PALETTE = Object.freeze({
  fire: { fill: '#ff8a1f', shade: '#c2361a', hot: '#ffe08a', ink: '#2a0d06' },
  cold: { fill: '#bfe6ff', shade: '#5a8fd6', hot: '#ffffff', ink: '#101a3d' },
  lightning: { fill: '#efe6ff', shade: '#8e63e8', hot: '#ffffff', ink: '#1d0f3a' },
  styx: { fill: '#3fbfa6', shade: '#155c55', hot: '#c9fff1', ink: '#061a1a' },
  miasma: { fill: '#8fc06a', shade: '#3d6b45', hot: '#d8f3a0', ink: '#0f1f12' },
});
const SCORCH = Object.freeze({ imprint: false, secondary: '#000000' });
const MAX_ANCHORS = 6;
/** Size of the pyre's burst when nothing was there to burn. */
const BARE_FLARE = 0.6;

/** Fan of `n` angles around `ang`. */
const fan = (ang, n, step) => Array.from({ length: n }, (_, i) => ang + (i - (n - 1) / 2) * step);

/** Shared flight for the spell-world projectiles: returns 'wall', the monster touched, or null. */
function fly(g, ent, dt) {
  ent.x += ent.vx * dt; ent.y += ent.vy * dt;
  ent.flown += Math.hypot(ent.vx, ent.vy) * dt;
  if (solid(g.level, ent.x, ent.y)) return 'wall';
  return touching(g, ent.x, ent.y, ent.r, ent.hit);
}

function shoot(g, caster, skill, aim, kind, fields) {
  const sheet = caster.sheet, n = 1 + sheet.projectiles, sp = (fields.speed || 600) * sheet.projSpeed;
  const off = caster.kind === 'player' ? 22 : 0;
  for (const a of fan(aim.ang, n, fields.step || 0.14)) {
    spawnEntity(g, {
      kind, skill: skill.id, skillDef: skill, caster, x: caster.x + Math.cos(a) * off, y: caster.y + Math.sin(a) * off,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, ang: a, r: fields.r || 10, flown: 0, hit: [],
      life: fields.life, update: fields.update, seed: Math.random() * 1000,
    });
  }
}

// ── Promethean Fire ──

function fireballBurst(g, ent) {
  const skill = ent.skillDef, sheet = ent.caster.sheet;
  const k = Math.min(1, ent.flown / (skill.grow || 520));
  const R = lerp(skill.radius || 50, skill.radiusMax || 90, k) * radiusOf(sheet.area);
  blast(g, ent.caster, skill, ent.x, ent.y, R, 200);
  addFx(g, { kind: 'spStar', dur: 0.22, x: ent.x, y: ent.y, r: R * 1.1, el: 'fire', seed: ent.seed });
  addFx(g, { kind: 'spSmokeRing', dur: 0.6, x: ent.x, y: ent.y, r: R, seed: ent.seed });
  burst(g.ps, ent.x, ent.y, { n: 8, kind: 'ash', colors: ['#ff8a1f', '#ffe08a', '#2a0d06'], speed: [R * 1.5, R * 4], life: [0.5, 1], size: [3, 6] });
  stampDecal(g, ent.x, ent.y, R * 0.7, SCORCH);
  shake(g, 0.08 + k * 0.06);
  sfx('explode', { vol: 0.45 + k * 0.3 });
}

function updateFireball(g, ent, dt) {
  const touched = fly(g, ent, dt);
  if (!touched && ent.t < ent.life) return false;
  if (touched === 'wall') { ent.x -= ent.vx * dt; ent.y -= ent.vy * dt; }
  fireballBurst(g, ent);
  return true;
}

// ── Khione's Needle ──

function updateNeedle(g, ent, dt) {
  if (ent.t >= ent.life) return true;
  for (let e = fly(g, ent, dt); e; e = touching(g, ent.x, ent.y, ent.r, ent.hit)) {
    if (e === 'wall') { shatter(g, ent.x - ent.vx * dt, ent.y - ent.vy * dt, 6); return true; }
    ent.hit.push(e);
    strike(g, ent.caster, ent.skillDef, e, ent.vx, ent.vy, 40, true);
    shatter(g, e.x, e.y, 4);
  }
  return false;
}

function shatter(g, x, y, n) {
  burst(g.ps, x, y, { n, kind: 'shard', colors: ['#bfe6ff', '#ffffff', '#5a8fd6'], speed: [120, 320], life: [0.3, 0.6], size: [2.5, 5] });
  sfx('shatter', { vol: 0.35 });
}

// ── Kiss of Thanatos ──

function updateKiss(g, ent, dt) {
  const e = fly(g, ent, dt);
  if (!e) return ent.t >= ent.life;
  if (e === 'wall') return true;
  const skill = ent.skillDef, c = ent.caster;
  strike(g, c, skill, e, 0, 0, 0, true, skill.touch ?? 0.25);
  const dur = (skill.dotTime || 3.8) * c.sheet.duration;
  applySpellDot(g, e, { id: skill.id, type: 'styx', dps: dotRate(steadyHit(c, skill), e, c.sheet, 'styx') / dur, dur, source: c.kind, heal: skill.heal ?? 0.005 });
  addFx(g, { kind: 'spMoth', dur: 0.45, x: e.x, y: e.y, seed: ent.seed });
  sfx('void', { vol: 0.4 });
  return true;
}

// ── Demeter's Grief ──

/** Where the grief bursts: the caster, or each live needle (newest first, at most `anchors`). */
function anchorsOf(g, caster, skill) {
  const needles = entitiesOf(g, 'khioneNeedle', 'needle').slice(-(skill.anchors || MAX_ANCHORS)).reverse();
  return needles.length ? needles.map(n => ({ x: n.x, y: n.y })) : [{ x: caster.x, y: caster.y }];
}

function griefHit(g, caster, skill, e, from) {
  const before = e.life;
  strike(g, caster, skill, e, e.x - from.x, e.y - from.y, 120, true);
  const dealt = before - Math.max(0, e.life);
  if (!e.dead && dealt > e.maxLife * (skill.freezeAt ?? 0.15)) applyFreeze(e, Math.max(0.6, freezeDuration(dealt, e.maxLife)));
}

// ── Pyre of Patroklos ──

/** A corpse near the point, or one of the caster's own minions given to the fire. */
function fuelFor(g, x, y, reach) {
  const corpse = takeCorpse(g, x, y, reach);
  if (corpse) return corpse;
  const minion = (g.minions || []).find(m => m.life > 0 && Math.hypot(m.x - x, m.y - y) < reach);
  if (!minion) return null;
  minion.life = 0; // the minion is given to the fire; minions.js removes it next frame
  return { x: minion.x, y: minion.y, maxLife: minion.maxLife || 0, r: 14 };
}

function pyreBurst(g, caster, skill, fuel) {
  const R = (skill.radius || 110) * radiusOf(caster.sheet.area) * (fuel.bare ? BARE_FLARE : 1);
  const bonus = (fuel.maxLife * (skill.lifeShare ?? 0.06)) / skillMult(caster.level);
  const fed = { ...skill, base: { ...skill.base, fire: (skill.base.fire || 0) + bonus } };
  blast(g, caster, fed, fuel.x, fuel.y, R, 300);
  addFx(g, { kind: 'spStar', dur: 0.26, x: fuel.x, y: fuel.y, r: R * 1.25, el: 'fire', seed: fuel.x });
  addFx(g, { kind: 'spSmokeRing', dur: 0.7, x: fuel.x, y: fuel.y, r: R * 1.1, seed: fuel.y });
  burst(g.ps, fuel.x, fuel.y, { n: 12, kind: 'ash', colors: ['#ff8a1f', '#ffe08a', '#c2361a'], speed: [R * 1.5, R * 5], life: [0.6, 1.2], size: [3, 7] });
  burst(g.ps, fuel.x, fuel.y, { n: 5, kind: 'bone', color: '#3a2414', speed: [R, R * 3.5], life: [0.7, 1.2], size: [4, 8] });
  stampDecal(g, fuel.x, fuel.y, R * 0.8, SCORCH);
  shake(g, 0.2);
  sfx('boom', { vol: 0.8 });
}

export const SPELLS = {
  fireball(g, caster, skill, aim) {
    shoot(g, caster, skill, aim, 'fireball', { speed: skill.speed || 700, life: skill.projLife || 1.1, r: 12, update: updateFireball });
    sfx('shoot', { vol: 0.6 });
  },

  needle(g, caster, skill, aim) {
    const life = (skill.projLife || 2.5) * caster.sheet.duration;
    shoot(g, caster, skill, aim, 'needle', { speed: skill.speed || 260, life, r: 10, step: 0.12, update: updateNeedle });
    sfx('shatter', { vol: 0.3 });
  },

  kiss(g, caster, skill, aim) {
    shoot(g, caster, skill, aim, 'kiss', { speed: skill.speed || 380, life: skill.projLife || 1.6, r: 12, step: 0.2, update: updateKiss });
    sfx('void', { vol: 0.3 });
  },

  anchorNova(g, caster, skill) {
    const R = (skill.radius || 160) * radiusOf(caster.sheet.area), struck = new Set();
    for (const at of anchorsOf(g, caster, skill)) {
      addFx(g, { kind: 'spShards', dur: 0.55, x: at.x, y: at.y, r: R, seed: Math.random() * 1000 });
      for (const e of enemiesNear(g, at.x, at.y, R)) {
        if (struck.has(e)) continue;
        struck.add(e);
        griefHit(g, caster, skill, e, at);
      }
    }
    shake(g, 0.08);
    sfx('shatter', { vol: 0.7 });
  },

  pyre(g, caster, skill, aim) {
    const t = aimPoint(caster, aim, skill.range || 600);
    // no corpse and no minion: a bare flare of the base damage in a smaller burst
    const fuel = fuelFor(g, t.x, t.y, skill.reach || 120) || { x: t.x, y: t.y, maxLife: 0, r: 10, bare: true };
    addFx(g, { kind: 'spLogs', dur: 0.2, x: fuel.x, y: fuel.y, r: Math.max(14, fuel.r), seed: fuel.x + fuel.y });
    schedule(g, 0.18, () => pyreBurst(g, caster, skill, fuel));
    sfx('thump', { vol: 0.6 });
  },

  miasma(g, caster, skill, aim) {
    const sheet = caster.sheet, t = aimPoint(caster, aim, skill.range || 600), area = radiusOf(sheet.area);
    const R = (skill.radius || 140) * area, dur = (skill.duration || 4) * sheet.duration, hit = steadyHit(caster, skill);
    addFx(g, { kind: 'spPuff', dur: 0.7, x: t.x, y: t.y, r: R, el: 'miasma', seed: Math.random() * 1000 });
    for (const e of enemiesNear(g, t.x, t.y, R)) {
      applySpellDot(g, e, { id: skill.id, type: 'styx', dps: dotRate(hit, e, sheet, 'styx'), dur, source: caster.kind, spread: (skill.spread || 140) * area });
    }
    sfx('void', { vol: 0.5 });
  },

  lament(g, caster, skill) {
    const sheet = caster.sheet, R = (skill.radius || 260) * radiusOf(sheet.area), roll = skill.roll || 0.35;
    const { x, y } = caster, A = sheet.ail;
    addFx(g, { kind: 'ring', dur: roll + 0.15, x, y, r0: 20, r1: R, color: SPELL_PALETTE.styx.fill, width: 7, style: 'smooth', rot: rand(TAU), spin: 1.2 });
    addFx(g, { kind: 'ring', dur: roll + 0.05, x, y, r0: 10, r1: R * 0.92, color: SPELL_PALETTE.styx.ink, width: 3, style: 'smooth', rot: 0, spin: 0 });
    burst(g.ps, x, y, { n: 14, kind: 'ash', colors: ['#155c55', '#c9fff1', '#1c1c22'], speed: [R * 1.2, R * 2.6], life: [0.6, 1.1], size: [3, 6], drag: 2.5 });
    for (const e of enemiesNear(g, x, y, R)) {
      schedule(g, roll * Math.min(1, Math.hypot(e.x - x, e.y - y) / R), () => {
        if (e.dead) return;
        strike(g, caster, skill, e, e.x - x, e.y - y, 60, true);
        if (e.dead) return;
        applyWither(e, skill.wither ?? 1, 4, A ? A.wither.max : 10, A ? A.wither.effect : 1);
        applyDebuff(e, { id: `slow:${skill.id}`, dur: skill.slowTime || 4, slow: skill.slow ?? 0.2 });
      });
    }
    sfx('chime', { vol: 0.6 });
  },
};
