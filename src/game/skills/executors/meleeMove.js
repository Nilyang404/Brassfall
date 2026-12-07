// Melee skills that move the body: the teleport strike, the shield charge, the channelled whirl
// and the thrown discus that comes back to the hand.
//   feint  { range = 450, near = 140, uses = 3, recharge = 2 } — step behind the enemy nearest the
//          aim point and strike it; `uses` that recharge one every `recharge` s; a rare or unique
//          target grants a Fury charge
//   charge { range = 420, speed = 900, radius = 80, distBonus = 1 } — run at the aim point hitting
//          and shoving aside what is in the way, then crash for up to (1 + distBonus)× damage
//   whirl  { radius = 110, whirl: 'kouretes' | 'censer' } — channelled: strikes all around
//   discus { bounces = 4 } — the boomerang disc; ricochets `bounces` times; catching it refunds
//          the cost (player only)
import { radiusOf } from '../../../systems/stats.js';
import { gainCharge } from '../../combat.js';
import { openPointNear } from '../../world.js';
import { aimPoint, schedule, strike } from '../hits.js';
import { PROJECTILE } from './projectile.js';
import { chargeFx, chargeHitFx, discTrailFx, feintFx, ricochetFx, whirlFx } from './meleeFx.js';
import { enemiesWhere } from './meleeKit.js';

const ELITE = { rare: true, unique: true, boss: true };
const PATH_TICK = 0.04, POLL = 0.05, CATCH_R = 48;

/** Spend one of a skill's recharging uses; the skill's cooldown shows the wait once none are left. */
export function spendUse(g, p, skill, sheet) {
  const max = Math.max(1, skill.uses || 1), rech = (skill.recharge || skill.cd || 1) / (sheet.cdr || 1);
  const st = (p.uses && p.uses[skill.id]) || { n: max, at: g.time };
  const gained = st.n >= max ? 0 : Math.floor((g.time - st.at) / rech);
  const had = Math.min(max, st.n + gained), at = had >= max ? g.time : st.at + gained * rech;
  const n = Math.max(0, had - 1);
  p.uses = { ...p.uses, [skill.id]: { n, at } };
  p.cds = { ...p.cds, [skill.id]: n > 0 ? 0 : Math.max(0, rech - (g.time - at)) };
  return n;
}

/** Strike one target, standing on the far side of it. */
function feintBlow(g, caster, skill, target) {
  const p = g.player, from = { x: p.x, y: p.y }, ang = Math.atan2(target.y - p.y, target.x - p.x);
  const behind = openPointNear(g.level, target.x + Math.cos(ang) * (target.r + 26), target.y + Math.sin(ang) * (target.r + 26)) || from;
  p.x = behind.x; p.y = behind.y; p.ang = ang + Math.PI;
  p.iframes = Math.max(p.iframes || 0, 0.15);
  strike(g, { ...caster, x: p.x, y: p.y }, skill, target, Math.cos(ang), Math.sin(ang), 140);
  if (ELITE[target.rarity] && caster.repeat === 0) gainCharge(g, 'fury');
  feintFx(g, from, behind, ang);
}

/** Run along the charge, hitting what it passes once each. */
function chargePath(g, caster, skill, time, dir) {
  const p = g.player, passed = [];
  const tick = () => {
    if (p.dead) return;
    for (const e of enemiesWhere(g, p.x, p.y, o => !passed.includes(o) && Math.hypot(o.x - p.x, o.y - p.y) < p.r + o.r + 20)) {
      passed.push(e);
      const side = Math.sign(dir.x * (e.y - p.y) - dir.y * (e.x - p.x)) || 1;
      strike(g, { ...caster, x: p.x, y: p.y }, skill, e, -dir.y * side, dir.x * side, 320, true);
    }
  };
  for (let t = 0; t < time; t += PATH_TICK) schedule(g, t, tick);
  return passed;
}

/** Watch a thrown disc: sparks at ricochets, and the cost back when it is caught. */
function watchDisc(g, pr, refund) {
  let vx = pr.vx, vy = pr.vy, x = pr.x, y = pr.y;
  const poll = () => {
    if (!g.proj.includes(pr)) {
      const p = g.player;
      if (refund > 0 && !p.dead && Math.hypot(p.x - x, p.y - y) < CATCH_R + Math.hypot(vx, vy) * POLL) p.mana = Math.min(p.manaCap, p.mana + refund);
      return;
    }
    if (pr.t < 0.55 && (Math.sign(pr.vx) !== Math.sign(vx) || Math.sign(pr.vy) !== Math.sign(vy))) ricochetFx(g, pr.x, pr.y);
    vx = pr.vx; vy = pr.vy; x = pr.x; y = pr.y;
    schedule(g, POLL, poll);
  };
  schedule(g, POLL, poll);
}

export const MELEE_MOVE = {
  feint(g, caster, skill, aim) {
    const R = skill.range || 450, near = skill.near || 140;
    const target = enemiesWhere(g, aim.x, aim.y, e => !e.invuln && Math.hypot(e.x - aim.x, e.y - aim.y) < near + e.r && Math.hypot(e.x - caster.x, e.y - caster.y) < R + e.r)[0];
    if (caster.kind !== 'player') { if (target) strike(g, caster, skill, target, target.x - caster.x, target.y - caster.y, 140); return; }
    if (caster.repeat === 0) spendUse(g, g.player, skill, caster.sheet);
    if (target) { feintBlow(g, caster, skill, target); return; }
    const p = g.player, from = { x: p.x, y: p.y }, t = aimPoint(caster, aim, R * 0.5), spot = openPointNear(g.level, t.x, t.y);
    if (!spot) return;
    p.x = spot.x; p.y = spot.y;
    feintFx(g, from, spot, aim.ang);
  },

  charge(g, caster, skill, aim) {
    const R = (skill.radius || 80) * radiusOf(caster.sheet.area), max = skill.range || 420, speed = skill.speed || 900;
    const t = aimPoint(caster, aim, max);
    if (caster.kind !== 'player') {
      for (const e of enemiesWhere(g, t.x, t.y, o => Math.hypot(o.x - t.x, o.y - t.y) < R + o.r)) strike(g, caster, skill, e, e.x - t.x, e.y - t.y, 260, true);
      chargeHitFx(g, t.x, t.y, aim.ang, R, 0);
      return;
    }
    const p = g.player, dx = t.x - caster.x, dy = t.y - caster.y, d = Math.max(40, Math.hypot(dx, dy)), time = d / speed;
    const dir = { x: dx / d, y: dy / d }, power = Math.min(1, d / max);
    p.dash = { t: time, x: dir.x, y: dir.y, speed };
    chargeFx(g, time);
    chargePath(g, caster, skill, time, dir);
    schedule(g, time, () => {
      if (p.dead) return;
      const at = { ...caster, x: p.x, y: p.y }, extra = 1 + power * (skill.distBonus ?? 1);
      for (const e of enemiesWhere(g, p.x, p.y, o => Math.hypot(o.x - p.x, o.y - p.y) < R + o.r)) strike(g, at, skill, e, e.x - p.x, e.y - p.y, 420, true, extra);
      chargeHitFx(g, p.x + dir.x * 20, p.y + dir.y * 20, Math.atan2(dir.y, dir.x), R, power);
    });
  },

  whirl(g, caster, skill) {
    const R = (skill.radius || 110) * radiusOf(caster.sheet.area);
    const struck = enemiesWhere(g, caster.x, caster.y, e => Math.hypot(e.x - caster.x, e.y - caster.y) < R + e.r);
    for (const e of struck) strike(g, caster, skill, e, e.x - caster.x, e.y - caster.y, 60, true);
    whirlFx(g, caster, R, skill.whirl || 'kouretes', struck, skill.castTime || 0.25);
  },

  discus(g, caster, skill, aim) {
    const before = new Set(g.proj);
    PROJECTILE.boomerang(g, caster, skill, aim);
    const mine = g.proj.filter(pr => !before.has(pr));
    const refund = caster.kind === 'player' && caster.repeat === 0 ? Math.round((skill.cost || 0) * (caster.sheet.costMult || 1)) : 0;
    mine.forEach((pr, i) => {
      pr.bounces = (skill.bounces ?? 2) + (caster.sheet.chain || 0);
      discTrailFx(g, pr);
      watchDisc(g, pr, i === 0 ? refund : 0);
    });
  },
};
