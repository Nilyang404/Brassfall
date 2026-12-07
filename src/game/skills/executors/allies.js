// Allies family: the hearth herm's breath, the apple mine's burst, the single-target mark and
// the shadow step.
//   hearthBreath { range = 260, arc = 0.27, flames = 3, flameGap = 0.2 } — tongues of flame in a cone,
//                one every `flameGap` seconds (a totem uses it every cast time)
//   appleBurst   { radius = 90, chainStep = 0.08, chainMax = 0.8 } — a burst at the caster; bursts
//                within CHAIN_GAP of each other form a chain, each one `chainStep` stronger
//   mark         { debuff, range = 620, pick = 140, duration } — marks the enemy nearest the aim;
//                one mark at a time (g.mark), its death resets the cooldown (skills/allyEvents.js)
//   shadowStep   { range = 320, unseen = 1.5 } — blink; enemies that have not been hit lose track of
//                you for `unseen` seconds (p.unseen, read by game/allyAggro.js)
import { TAU, rand } from '../../../core/util.js';
import { sfx } from '../../../core/audio.js';
import { radiusOf } from '../../../systems/stats.js';
import { addFx, explode, shake, skinOf } from '../../../fx/effects.js';
import { burst } from '../../../fx/particles.js';
import { openPointNear } from '../../world.js';
import { aimPoint, angleOff, blast, nearestEnemy, schedule, strike } from '../hits.js';
import { applyCurse } from '../curses.js';

/** Bursts closer together than this belong to one chain. */
export const CHAIN_GAP = 0.35;
const FLAME_COLORS = ['#ffcf6b', '#ff8a3a', '#e0482a'];
const INK = '#14110f';

/** One tongue of the herm's flame: every enemy in the cone. */
function flame(g, caster, skill, ang) {
  const R = (skill.range || 260) * radiusOf(caster.sheet.area), arc = skill.arc ?? 0.27;
  for (const e of g.enemies) {
    if (e.dead) continue;
    const dx = e.x - caster.x, dy = e.y - caster.y, d = Math.hypot(dx, dy);
    if (d > R + e.r || Math.abs(angleOff(dx, dy, ang)) > arc + e.r / Math.max(d, 1)) continue;
    strike(g, caster, skill, e, dx, dy, 40, true);
  }
  addFx(g, { kind: 'allyFlame', dur: 0.32, x: caster.x, y: caster.y, ang, r: R, arc, seed: rand(1000) });
}

/** The chain step this burst belongs to (0 for the first of a chain). */
function chainStep(g) {
  const prev = g.appleChain, n = prev && g.time - prev.t <= CHAIN_GAP ? prev.n + 1 : 0;
  g.appleChain = { t: g.time, n };
  return n;
}

/** The enemy nearest the aim point (within `pick`), else the nearest to the caster in range. */
function markTarget(g, caster, skill, aim) {
  const t = aimPoint(caster, aim, skill.range || 620);
  return nearestEnemy(g, t.x, t.y, skill.pick || 140) || nearestEnemy(g, caster.x, caster.y, (skill.range || 620) * 0.5);
}

/** Lift the mark: its debuff ends with the next tick and the enemy may regenerate again. */
export function endMark(g) {
  const m = g.mark;
  if (!m) return;
  g.mark = null;
  if (m.e.dead) return;
  m.e.regen = m.regen;
  for (const d of m.e.debuffs || []) if (d.id === m.id) d.t = Math.min(d.t, 1e-4);
}

export const ALLIES = {
  hearthBreath(g, caster, skill, aim) {
    const n = Math.max(1, skill.flames || 1), gap = skill.flameGap || 0.2;
    flame(g, caster, skill, aim.ang);
    for (let i = 1; i < n; i++) schedule(g, gap * i, () => flame(g, caster, skill, aim.ang));
    sfx('dash', { vol: 0.3 });
  },

  appleBurst(g, caster, skill) {
    const step = chainStep(g), bonus = Math.min(skill.chainMax ?? 0.8, (skill.chainStep ?? 0.08) * step);
    const R = (skill.radius || 90) * radiusOf(caster.sheet.area);
    const loud = { ...caster, mult: (caster.mult ?? 1) * (1 + bonus) };
    explode(g, caster.x, caster.y, R, g.player.skin, 0.8 + bonus);
    addFx(g, { kind: 'allyApple', dur: 0.45, x: caster.x, y: caster.y, r: R, step, seed: rand(1000) });
    burst(g.ps, caster.x, caster.y, { n: 6 + Math.min(6, step), kind: 'shard', colors: ['#e8b93a', '#c9402a'], speed: [140, 380], life: [0.4, 0.8], size: [4, 7], drag: 3 });
    shake(g, 0.08 + bonus * 0.15);
    blast(g, loud, skill, caster.x, caster.y, R, 220);
  },

  mark(g, caster, skill, aim) {
    if (caster.repeat > 0) return;
    const e = markTarget(g, caster, skill, aim);
    if (!e) { sfx('deny', { vol: 0.5 }); return; }
    if (g.mark && g.mark.e !== e) endMark(g);
    const dur = (skill.duration || 10) * caster.sheet.duration;
    const regen = g.mark && g.mark.e === e ? g.mark.regen : e.regen || 0;
    applyCurse(g, e, skill, caster.sheet, dur);
    e.regen = 0; // the oath forbids healing
    g.mark = { e, skill: skill.id, id: `mark:${skill.id}`, until: g.time + dur, regen };
    addFx(g, { kind: 'allyMark', dur, e, seed: rand(TAU) });
    sfx('chime', { vol: 0.5 });
  },

  shadowStep(g, caster, skill, aim) {
    if (caster.kind !== 'player') return;
    const p = g.player, t = aimPoint(caster, aim, skill.range || 320), spot = openPointNear(g.level, t.x, t.y);
    if (!spot) return;
    const puff = (x, y) => {
      burst(g.ps, x, y, { n: 7, kind: 'smoke', color: INK, speed: [40, 140], life: [0.35, 0.6], size: [18, 30], drag: 3 });
      addFx(g, { kind: 'allyInk', dur: 0.4, x, y, r: 46, seed: rand(1000) });
    };
    puff(p.x, p.y);
    p.x = spot.x; p.y = spot.y; p.iframes = Math.max(p.iframes || 0, 0.2);
    puff(p.x, p.y);
    p.unseen = { until: g.time + (skill.unseen || 1.5) * caster.sheet.duration, id: ((p.unseen && p.unseen.id) || 0) + 1 };
    addFx(g, { kind: 'ring', dur: 0.3, x: p.x, y: p.y, r0: 8, r1: 54, color: skinOf(p.skin).secondary, width: 3, style: 'smooth', rot: 0, spin: 0 });
    sfx('dash');
  },
};
