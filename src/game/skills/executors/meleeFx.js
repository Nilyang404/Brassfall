// What the melee skills look like, game side: effect records (drawn by
// render3d/vfxSkills/melee.js), particles, shake and sound. Comic timing: a smear or impact frame
// that lands at once, a little debris, a quick fade. Light is an accent, never a wash.
import { TAU, rand } from '../../../core/util.js';
import { sfx } from '../../../core/audio.js';
import { addFx, hitstop, makeBolt, shake } from '../../../fx/effects.js';
import { burst } from '../../../fx/particles.js';
import { meleeFx } from './meleeKit.js';

/** Flat colour blocks for the melee skills: bronze, bone, ember, blood, ochre dust, storm violet. */
export const PAL = Object.freeze({
  bronze: '#c8873a', bronzeHi: '#f2c46e', bone: '#ece0c4', ember: '#e5552a', blood: '#9e1b1b',
  ochre: '#b8894a', clay: '#b5552e', storm: '#9a7cff', white: '#ffffff', gold: '#e8b84a',
  tawny: '#c89048', smoke: '#5d5852', grey: '#a4a19b',
});

const dust = (g, x, y, n, spread = TAU, angle = 0, size = [18, 32]) =>
  burst(g.ps, x, y, { n, kind: 'smoke', speed: [50, 170], life: [0.35, 0.7], size, drag: 3, spread, angle });
const chips = (g, x, y, n, kind, color, speed = [140, 380]) =>
  burst(g.ps, x, y, { n, kind, color, speed, life: [0.4, 0.8], size: [4, 8], drag: 3 });
const impact = (g, x, y, r, color) => addFx(g, { kind: 'flash', dur: 0.12, x, y, r, color });

/** Straight bronze smear for a thrust; bone chips at each enemy pierced; dust ring on the third. */
export function thrustFx(g, x, y, ang, len, hits, third) {
  meleeFx(g, 'meleeSmear', { dur: 0.1, x, y, ang, r: len, arc: 0, width: 14, color: PAL.bronze, edge: PAL.bronzeHi });
  for (const e of hits.slice(0, 6)) chips(g, e.x, e.y, 3, 'bone', PAL.bone);
  if (third) {
    addFx(g, { kind: 'ring', dur: 0.3, x: x + Math.cos(ang) * len * 0.5, y: y + Math.sin(ang) * len * 0.5, r0: 10, r1: 70, color: PAL.ochre, width: 4, style: 'smooth', rot: 0, spin: 0 });
    dust(g, x + Math.cos(ang) * len * 0.6, y + Math.sin(ang) * len * 0.6, 4);
  }
  if (hits.length) shake(g, third ? 0.12 : 0.05);
  sfx(hits.length ? 'hit' : 'dash', { vol: 0.5 });
}

/** Hooked crescent smear in bronze, flat red splats. */
export function harpeFx(g, x, y, ang, R, target) {
  meleeFx(g, 'meleeSmear', { dur: 0.13, x, y, ang, r: R, arc: 1.7, width: 16, color: PAL.bronze, edge: PAL.bone, hook: true });
  if (!target) return sfx('dash', { vol: 0.4 });
  burst(g.ps, target.x, target.y, { n: 6, kind: 'drop', color: PAL.blood, speed: [90, 260], life: [0.4, 0.8], size: [3, 6], angle: ang, spread: 1.4 });
  impact(g, target.x, target.y, 40, PAL.blood);
  sfx('hit');
}

/** A broad cut with an ember edge; smoke rises from what it killed. */
export function sacrificeFx(g, x, y, ang, R, arc, slain) {
  meleeFx(g, 'meleeSmear', { dur: 0.14, x, y, ang, r: R, arc: arc * 2, width: 18, color: PAL.bone, edge: PAL.ember });
  for (const e of slain.slice(0, 6)) {
    burst(g.ps, e.x, e.y, { n: 3, kind: 'smoke', speed: [10, 50], life: [0.6, 1], size: [16, 26], drag: 2, up: [60, 120] });
    burst(g.ps, e.x, e.y, { n: 3, kind: 'ash', color: PAL.ember, speed: [30, 90], life: [0.6, 1], size: [3, 5] });
  }
  sfx(slain.length ? 'chime' : 'dash', { vol: 0.5 });
}

/** Shield sweep: a fan of dust and broken pottery, one gold meander flash on the shield face. */
export function bashFx(g, x, y, ang, R, arc, landed) {
  const fx = x + Math.cos(ang) * 24, fy = y + Math.sin(ang) * 24;
  addFx(g, { kind: 'ring', dur: 0.08, x: fx, y: fy, r0: 20, r1: 26, color: PAL.gold, width: 4, style: 'rosette', rot: ang, spin: 0 });
  meleeFx(g, 'meleeFan', { dur: 0.22, x, y, ang, arc, r: R, color: PAL.ochre });
  // the shove's impact frame: one jagged ring per blow (tests/skillForms counts blows by it)
  addFx(g, { kind: 'ring', dur: 0.24, x: x + Math.cos(ang) * R * 0.5, y: y + Math.sin(ang) * R * 0.5, r0: R * 0.12, r1: R * 0.45, color: PAL.ochre, width: 4, style: 'jag', rot: ang, spin: 0 });
  dust(g, x + Math.cos(ang) * R * 0.5, y + Math.sin(ang) * R * 0.5, 5, arc * 2, ang);
  if (landed) burst(g.ps, fx, fy, { n: 6, kind: 'shard', color: PAL.clay, speed: [160, 380], life: [0.5, 0.9], size: [4, 7], angle: ang, spread: arc * 2 });
}

/** Radial ink cracks; the aftershock adds jutting rocks, heavy shake and warm dust. */
export function quakeFx(g, x, y, R, after) {
  meleeFx(g, 'meleeCrack', { dur: after ? 0.9 : 1.1, x, y, ang: 0, spread: TAU, r: R, n: after ? 11 : 8, seed: rand(1000), color: '#2a1d14' });
  if (after) {
    meleeFx(g, 'meleeRocks', { dur: 0.6, x, y, r: R * 0.85, n: 10, seed: rand(1000), color: PAL.ochre });
    chips(g, x, y, 8, 'shard', PAL.ochre, [160, 420]);
    dust(g, x, y, 7, TAU, 0, [26, 44]);
    shake(g, 0.25); hitstop(g, 0.04);
    sfx('boom'); sfx('shatter', { vol: 0.6 });
    return;
  }
  dust(g, x, y, 4);
  shake(g, 0.12);
  sfx('thump');
}

/** A wedge of cracked ground that ripples out over `time`, throwing chunky rocks as it goes. */
export function tremorFx(g, x, y, ang, R, arc, time) {
  meleeFx(g, 'meleeCrack', { dur: 1, x, y, ang, spread: arc * 2, r: R, n: 7, seed: rand(1000), color: '#2a1d14', grow: time });
  meleeFx(g, 'meleeRocks', { dur: time + 0.4, x, y, ang, spread: arc * 2, r: R, n: 9, seed: rand(1000), color: PAL.ochre, grow: time });
  shake(g, 0.2);
  sfx('thump'); sfx('boom', { vol: 0.5 });
}

/** Debris where the ripple passes. */
export function rippleFx(g, x, y) {
  chips(g, x, y, 2, 'shard', PAL.ochre, [120, 300]);
  dust(g, x, y, 1);
}

/** Short arcs of motion lines and an impact star; the uppercut adds a vertical streak. */
export function flurryFx(g, x, y, ang, R, struck, upper) {
  meleeFx(g, 'meleeSmear', { dur: 0.08, x, y, ang: ang + rand(-0.3, 0.3), r: R * 0.8, arc: 0.9, width: 8, color: PAL.bone, edge: PAL.white, lines: true });
  for (const e of struck) impact(g, e.x, e.y, upper ? 60 : 34, upper ? PAL.bronzeHi : PAL.bone);
  if (upper && struck[0]) {
    meleeFx(g, 'meleeUpper', { dur: 0.3, x: struck[0].x, y: struck[0].y, color: PAL.white });
    dust(g, struck[0].x, struck[0].y, 3);
    shake(g, 0.1); hitstop(g, 0.04);
  }
  sfx(struck.length ? (upper ? 'crit' : 'hit') : 'dash', { vol: 0.5 });
}

/** Impact star and short white-violet zigzag darts. */
export function boltStrikeFx(g, x, y, target) {
  if (target) impact(g, target.x, target.y, 54, PAL.storm);
  sfx('zap');
}

/** One inked zigzag dart from (x0, y0) to (x1, y1). */
export function dartFx(g, x0, y0, x1, y1) {
  addFx(g, { kind: 'bolt', dur: 0.2, pts: makeBolt(x0, y0, x1, y1, 9), color: PAL.storm, width: 2.2, x: x1, y: y1, r: 0 });
}

/** Grey winged-sandal afterimage at the start, a short white crescent at the target. */
export function feintFx(g, from, to, ang) {
  meleeFx(g, 'meleeSandal', { dur: 0.45, x: from.x, y: from.y, ang, color: PAL.grey });
  meleeFx(g, 'meleeSmear', { dur: 0.1, x: to.x, y: to.y, ang: ang + Math.PI, r: 70, arc: 1.3, width: 10, color: PAL.white, edge: PAL.bone });
  sfx('dash'); sfx('hit', { vol: 0.6 });
}

/** One turn of a whirl: a full circular smear; `style` picks bronze (Kouretes) or smoke (Censer). */
export function whirlFx(g, caster, R, style, struck, tick) {
  const follow = caster.kind === 'player';
  meleeFx(g, 'meleeSpin', { dur: Math.max(0.12, tick * 1.15), x: caster.x, y: caster.y, r: R, style, follow, color: style === 'censer' ? PAL.smoke : PAL.bronze, edge: style === 'censer' ? PAL.ember : PAL.bronzeHi });
  if (style === 'censer') {
    burst(g.ps, caster.x + rand(-R, R) * 0.5, caster.y + rand(-R, R) * 0.5, { n: 2, kind: 'smoke', speed: [10, 40], life: [1.2, 2], size: [22, 34], drag: 2 });
    burst(g.ps, caster.x, caster.y, { n: 3, kind: 'ash', color: PAL.ember, speed: [R, R * 2], life: [0.4, 0.8], size: [2, 4] });
  } else {
    for (const e of struck.slice(0, 4)) impact(g, e.x, e.y, 30, PAL.bronzeHi);
    if (Math.random() < 0.5) dust(g, caster.x, caster.y, 1);
  }
  sfx(style === 'censer' ? 'saw' : 'clank', { vol: struck.length ? 0.5 : 0.25 });
}

/** A dust arc from take-off to landing, then a landing ring of cracks and debris. */
export function leapFx(g, from, to, time) {
  meleeFx(g, 'meleeLeapArc', { dur: time + 0.35, x: from.x, y: from.y, x1: to.x, y1: to.y, fly: time, color: PAL.ochre });
  dust(g, from.x, from.y, 3);
  sfx('dash');
}

export function landFx(g, x, y, R) {
  meleeFx(g, 'meleeCrack', { dur: 0.8, x, y, ang: 0, spread: TAU, r: R, n: 8, seed: rand(1000), color: '#2a1d14' });
  addFx(g, { kind: 'ring', dur: 0.32, x, y, r0: R * 0.2, r1: R, color: PAL.ochre, width: 5, style: 'jag', rot: rand(TAU), spin: 0 });
  impact(g, x, y, R * 0.7, PAL.bronzeHi);
  chips(g, x, y, 7, 'shard', PAL.ochre);
  dust(g, x, y, 5);
  shake(g, 0.2);
  sfx('thump'); sfx('shatter', { vol: 0.5 });
}

/** Shield-front dust wake and speed lines while charging. */
export function chargeFx(g, time) {
  meleeFx(g, 'meleeWake', { dur: time, follow: true, color: PAL.white, dust: PAL.ochre });
  sfx('dash');
}

/** Charge impact: a flat shock fan and bronze sparks. */
export function chargeHitFx(g, x, y, ang, R, power) {
  meleeFx(g, 'meleeFan', { dur: 0.25, x, y, ang, arc: 1.1, r: R * 1.6, color: PAL.bronzeHi });
  burst(g.ps, x, y, { n: 6 + Math.round(power * 6), kind: 'spark', colors: [PAL.bronze, PAL.bronzeHi], speed: [180, 460], life: [0.12, 0.3], size: [3, 5], angle: ang, spread: 2.2 });
  impact(g, x, y, R, PAL.bronzeHi);
  dust(g, x, y, 4, 2.4, ang);
  shake(g, 0.1 + power * 0.12); hitstop(g, 0.03 + power * 0.03);
  sfx('thump'); sfx('clank', { vol: 0.6 });
}

/** War Paean: two inked sound rings and a laurel flash over the head. */
export function paeanFx(g, x, y) {
  for (const [i, r1] of [[0, 150], [1, 230]]) addFx(g, { kind: 'ring', dur: 0.45 + i * 0.12, x, y, r0: 20, r1, color: PAL.gold, width: 5 - i, style: 'smooth', rot: 0, spin: 0 });
  addFx(g, { kind: 'ring', dur: 0.25, x, y, r0: 18, r1: 34, color: PAL.gold, width: 4, style: 'laurel', rot: 0, spin: 1 });
  sfx('chime');
}

/** Stentor's Cry: a wide fan of three sound arcs and dust blown outward. */
export function stentorFx(g, x, y, ang, R) {
  meleeFx(g, 'meleeArcs', { dur: 0.5, x, y, ang, arc: 1.2, r: R, n: 3, color: PAL.bone });
  dust(g, x + Math.cos(ang) * 60, y + Math.sin(ang) * 60, 6, 2.4, ang, [20, 34]);
  shake(g, 0.12);
  sfx('boom', { vol: 0.6 });
}

/** The lion's hide wraps the hero for a few frames, then a faint gold rim while it lasts. */
export function hideFx(g, time) {
  meleeFx(g, 'meleeHide', { dur: time, follow: true, color: PAL.tawny, edge: PAL.gold });
  sfx('clank', { vol: 0.5 });
}

/** Speed lines behind a flying discus and sparks where it ricochets. */
export function discTrailFx(g, pr) {
  meleeFx(g, 'meleeDiscTrail', { dur: 3, pr, color: PAL.bronzeHi });
}

export function ricochetFx(g, x, y) {
  burst(g.ps, x, y, { n: 6, kind: 'spark', colors: [PAL.bronzeHi, PAL.white], speed: [160, 380], life: [0.1, 0.25], size: [2.5, 4.5], drag: 4 });
  sfx('clank', { vol: 0.4 });
}
