// Ranged family: the hunter's bow skills, the herald's bolt, the jar and the bear-trap.
//   arrow     shafts like `projectile`, plus the skill's `convert`, `noWeapon` and shaft hooks
//             (fan, hook, noHit, distMore: see executors/projectile.js → fireShafts)
//   volley    { range = 620, count = 6, spread = 110, radius = 30, delay = 0.35 } — one shaft goes up;
//             `count` (+1 per extra projectile) come down at random points around the aim
//   plague    { range = 620, count = 4, spread = 90, radius = 70, duration = 4, every, slow, maxStakes }
//             — shafts land around the aim and plant stakes that strike and slow (projectileZones.js)
//   feathers  { radius = 90, duration = 5, maxFeathers = 10, rehit = 0.3 } — one more feather circles
//             the caster; every cast refreshes them all
//   venomJar  { range = 500, radius = 80, delay = 0.45, pool = 3, poolEvery, poolMult } — a lobbed jar
//             bursts (the skill's `ail` poisons) and leaves a venom pool
//   snareJaw  { radius = 115, force, pin = 2, grab = 60 } — a sprung trap pins and bleeds the enemy on
//             it and strikes everything around
import { TAU, rand } from '../../../core/util.js';
import { sfx } from '../../../core/audio.js';
import { radiusOf } from '../../../systems/stats.js';
import { addFx, shake } from '../../../fx/effects.js';
import { burst } from '../../../fx/particles.js';
import { applyDebuff } from '../../combat.js';
import { aimPoint, nearestEnemy, schedule, strike } from '../hits.js';
import { fireShafts, scatter } from './projectile.js';
import { addFeather, addPool, addStake, strikeAround } from './projectileZones.js';

const PHYS_AS = { fire: 'physAsFire', lightning: 'physAsLightning', cold: 'physAsCold', styx: 'physAsStyx' };
const BRONZE = '#c8893e', BLOOD = '#a4161a', VENOM = '#3f8f4a';
const MUZZLE = { thunderArrow: '#b9a2ff', fuseArrow: '#ff9a3c', kerykeionBolt: '#fff0c0', piercingArrow: '#fff3c4' };

/**
 * A sheet with `conv` percent of physical damage converted: the physical part loses that share
 * (through its increase) and the same share is gained as the element from the unscaled base.
 */
export function convertedSheet(sheet, conv) {
  let kept = 1;
  const out = { ...sheet };
  for (const [type, pct] of Object.entries(conv || {})) {
    const key = PHYS_AS[type];
    if (!key || !(pct > 0)) continue;
    out[key] = (out[key] || 0) + pct;
    kept -= pct / 100;
  }
  if (kept === 1) return sheet;
  out.inc = { ...sheet.inc, phys: ((1 + sheet.inc.phys / 100) * Math.max(0, kept) - 1) * 100 };
  return out;
}

/** The caster a skill really hits with: no weapon for `noWeapon` attacks, converted damage. */
export function armed(caster, skill) {
  let c = caster;
  if (skill.noWeapon && c.weapon) c = { ...c, weapon: null };
  if (skill.convert) c = { ...c, sheet: convertedSheet(c.sheet, skill.convert) };
  return c;
}

function arrow(g, caster, skill, aim) {
  const c = armed(caster, skill), off = caster.kind === 'player' ? 20 : 0;
  const mx = c.x + Math.cos(aim.ang) * off, my = c.y + Math.sin(aim.ang) * off;
  fireShafts(g, c, skill, mx, my, aim.ang);
  burst(g.ps, mx, my, { n: 3, kind: 'spark', color: MUZZLE[skill.id] || BRONZE, speed: [150, 380], life: [0.08, 0.18], size: [3, 5], angle: aim.ang, spread: 0.7 });
  sfx('shoot', { vol: caster.kind === 'player' ? 1 : 0.5 });
}

function volley(g, caster, skill, aim) {
  const c = armed(caster, skill), area = radiusOf(c.sheet.area), t = aimPoint(c, aim, skill.range || 620);
  const n = (skill.count || 6) + c.sheet.projectiles, spread = (skill.spread || 110) * area, R = (skill.radius || 30) * area;
  const delay = skill.delay ?? 0.35;
  addFx(g, { kind: 'volleyMark', dur: delay + 0.12, x: t.x, y: t.y, r: spread + R });
  addFx(g, { kind: 'arrowArc', dur: delay * 0.8, x0: c.x, y0: c.y, x: c.x + (t.x - c.x) * 0.3, y: c.y + (t.y - c.y) * 0.3, h: 260, up: true });
  for (let i = 0; i < n; i++) {
    const p = scatter(t.x, t.y, spread), at = delay + i * 0.025;
    schedule(g, Math.max(0, at - 0.07), () => addFx(g, { kind: 'volleyArrow', dur: 0.6, x: p.x, y: p.y, drop: 0.07, seed: rand(1000) }));
    schedule(g, at, () => {
      strikeAround(g, c, skill, p.x, p.y, R, { force: 60 });
      burst(g.ps, p.x, p.y, { n: 2, kind: 'smoke', speed: [20, 60], life: [0.3, 0.5], size: [8, 12], drag: 3 });
    });
  }
  sfx('shoot');
}

function plague(g, caster, skill, aim) {
  const c = armed(caster, skill), area = radiusOf(c.sheet.area), t = aimPoint(c, aim, skill.range || 620);
  const n = (skill.count || 4) + c.sheet.projectiles, spread = (skill.spread || 90) * area;
  for (let i = 0; i < n; i++) {
    const p = i === 0 ? t : scatter(t.x, t.y, spread), at = 0.28 + i * 0.05;
    addFx(g, { kind: 'arrowArc', dur: at, x0: c.x, y0: c.y, x: p.x, y: p.y, h: 120, color: '#2c2a2e' });
    schedule(g, at, () => {
      strikeAround(g, c, skill, p.x, p.y, 24, { force: 40 });
      addStake(g, c, skill, p.x, p.y);
      burst(g.ps, p.x, p.y, { n: 3, kind: 'smoke', color: '#5fb8a0', speed: [30, 90], life: [0.4, 0.7], size: [10, 16], drag: 3 });
    });
  }
  sfx('shoot');
}

function feathers(g, caster, skill) {
  const ring = addFeather(g, caster, skill);
  addFx(g, { kind: 'ring', dur: 0.25, x: caster.x, y: caster.y, r0: 20, r1: (skill.radius || 90) * radiusOf(caster.sheet.area), color: BRONZE, width: 3, style: 'smooth', rot: 0, spin: 3 });
  burst(g.ps, caster.x, caster.y, { n: 3, kind: 'feather', color: BRONZE, speed: [80, 200], life: [0.5, 0.9], size: [5, 8] });
  sfx('shoot', { vol: 0.4 + Math.min(0.4, ring.n * 0.04) });
}

function venomJar(g, caster, skill, aim) {
  const c = armed(caster, skill), area = radiusOf(c.sheet.area), t = aimPoint(c, aim, skill.range || 500);
  const n = 1 + c.sheet.projectiles, R = (skill.radius || 80) * area;
  for (let i = 0; i < n; i++) {
    const a = (i / Math.max(1, n - 1)) * TAU + rand(0.5);
    const x = i === 0 ? t.x : t.x + Math.cos(a) * R * 0.9, y = i === 0 ? t.y : t.y + Math.sin(a) * R * 0.9;
    const delay = (skill.delay || 0.45) + i * 0.06;
    addFx(g, { kind: 'venomJar', dur: delay, x0: c.x, y0: c.y, x, y, h: 110, r: R, seed: rand(1000) });
    schedule(g, delay, () => shatter(g, c, skill, x, y, R));
  }
  sfx('shoot', { vol: 0.6 });
}

function shatter(g, c, skill, x, y, R) {
  addFx(g, { kind: 'venomSplash', dur: 0.45, x, y, r: R, seed: rand(1000) });
  burst(g.ps, x, y, { n: 5, kind: 'shard', color: '#9a5a36', speed: [R * 1.2, R * 3], life: [0.5, 0.8], size: [3, 6] });
  burst(g.ps, x, y, { n: 6, kind: 'drop', colors: [VENOM, '#1d2b1f'], speed: [R, R * 2.6], life: [0.4, 0.7], size: [3, 6] });
  strikeAround(g, c, skill, x, y, R, { force: 100 });
  addPool(g, c, skill, x, y, R);
  shake(g, 0.06);
  sfx('thump', { vol: 0.6 });
}

function snareJaw(g, caster, skill) {
  const c = armed(caster, skill), area = radiusOf(c.sheet.area), R = (skill.radius || 115) * area;
  const victim = nearestEnemy(g, c.x, c.y, (skill.grab || 60) + 40);
  if (victim) {
    const jaws = { ...skill, ail: { ...(skill.ail || {}), bleed: 100 } };
    strike(g, c, jaws, victim, 0, 0, 0);
    if (!victim.dead) applyDebuff(victim, { id: 'pin:snare', dur: (skill.pin || 2) * c.sheet.duration, slow: 0.9 });
  }
  strikeAround(g, c, skill, c.x, c.y, R, { skip: victim, force: skill.force ?? 200 });
  addFx(g, { kind: 'snareSnap', dur: 0.4, x: c.x, y: c.y, r: R, seed: rand(1000) });
  burst(g.ps, c.x, c.y, { n: 2, kind: 'shard', color: BRONZE, speed: [160, 320], life: [0.5, 0.8], size: [3, 5] });
  if (victim) burst(g.ps, victim.x, victim.y, { n: 4, kind: 'drop', color: BLOOD, speed: [60, 160], life: [0.4, 0.7], size: [3, 5] });
  shake(g, 0.07);
  sfx('thump', { vol: 0.7 });
}

export const RANGED = { arrow, volley, plague, feathers, venomJar, snareJaw };
