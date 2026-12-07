// Melee strikes and slams with their own rules (docs/SKILLS.md → Executors):
//   thrust { range = 220, width = 40, every = 3, knock = 60 }  — every enemy in a line; every
//          `every`-th thrust of the caster knocks back `knock`
//   bash   { range, arc, stun, knock, shieldArmour }  — a cone that knocks back and stuns; adds
//          `shieldArmour`% of the equipped shield's Armour as physical damage
//   cut    { range, arc, offering: { life, more, dur } } — a cone; kills become Offerings
//   flurry { range = 92, extra = 2, splash = 90, every = 5, upper = 1.5, lift = 0.4 } — the nearest
//          enemy in front and `extra` more beside it; every `every`-th blow is an uppercut
//   reap   { range = 100, deepen = 25, deepMax = 3 } — single target; a bleeding target hit again
//          bleeds `deepen`% harder per stack (to `deepMax`)
//   tremor { range = 360, arc, stun, time = 0.25 } — a cone fissure that ripples outward
//   quake  { radius = 140, after: { radius, delay, mult } } — a ring, then a wider aftershock
//   thunderStrike { range = 90, convert, bolts = 4, fan, boltRange = 400, boltMult } — a blow, then
//          lightning darts in a fan (instant, they pierce `pierce` enemies each)
import { radiusOf } from '../../../systems/stats.js';
import { baseByName } from '../../../data/items/bases.js';
import { itemDefences } from '../../../systems/itemStats.js';
import { applyBleed } from '../../combat.js';
import { schedule, strike } from '../hits.js';
import { bashFx, boltStrikeFx, dartFx, flurryFx, harpeFx, quakeFx, rippleFx, sacrificeFx, thrustFx, tremorFx } from './meleeFx.js';
import { STUN_AFTER_KNOCK, addPhys, convertPhys, countUse, enemiesWhere, holderOf, inCone, inLine, knockFor, stun, strikeHit, withGain } from './meleeKit.js';
import { MELEE_CRY, grantOffering } from './meleeCry.js';
import { MELEE_MOVE } from './meleeMove.js';

const area = caster => radiusOf(caster.sheet.area);
const dir = ang => ({ dx: Math.cos(ang), dy: Math.sin(ang) });

/** Armour of the shield the player holds (0 for anyone else or without one). */
function shieldArmour(g, caster) {
  if (caster.kind !== 'player' && caster.kind !== 'trigger') return 0;
  const item = g.player.equip && g.player.equip.offhand, b = item ? baseByName(item.base) : null;
  if (!b || b.cls !== 'shield') return 0;
  const d = itemDefences(item);
  return d && Number.isFinite(d.armour) ? d.armour : 0;
}

/** The nearest enemy in front of a caster within `R`. */
const nearestInFront = (g, caster, ang, R) => enemiesWhere(g, caster.x, caster.y, e => inCone(caster.x, caster.y, ang, R, 1.1, e))[0] || null;

export const MELEE_EXTRA = {
  thrust(g, caster, skill, aim) {
    const len = (skill.range || 220) * area(caster), half = (skill.width || 40) / 2, ang = aim.ang;
    const third = countUse(holderOf(g, caster), skill.id) % (skill.every || 3) === 0;
    const force = third ? knockFor(skill.knock || 60) : 60, { dx, dy } = dir(ang);
    const hits = enemiesWhere(g, caster.x, caster.y, e => inLine(caster.x, caster.y, ang, len, half, e));
    for (const e of hits) strike(g, caster, skill, e, dx, dy, force, hits.length > 2);
    thrustFx(g, caster.x, caster.y, ang, len, hits, third);
  },

  bash(g, caster, skill, aim) {
    const R = (skill.range || 135) * area(caster), arc = skill.arc ?? 1.05, ang = aim.ang;
    const add = shieldArmour(g, caster) * (skill.shieldArmour || 0) / 100;
    const hits = enemiesWhere(g, caster.x, caster.y, e => inCone(caster.x, caster.y, ang, R, arc, e));
    for (const e of hits) {
      strikeHit(g, caster, skill, e, { dx: e.x - caster.x, dy: e.y - caster.y, force: knockFor(skill.knock || 120), shape: addPhys(add, caster.mult ?? 1) });
      stun(g, e, skill.stun || 0, STUN_AFTER_KNOCK);
    }
    bashFx(g, caster.x, caster.y, ang, R, arc, hits.length);
  },

  cut(g, caster, skill, aim) {
    const R = (skill.range || 125) * area(caster), arc = skill.arc ?? 0.96, ang = aim.ang;
    const hits = enemiesWhere(g, caster.x, caster.y, e => inCone(caster.x, caster.y, ang, R, arc, e));
    const fiery = withGain(caster, skill.gain);
    for (const e of hits) strike(g, fiery, skill, e, e.x - caster.x, e.y - caster.y, 160);
    const slain = hits.filter(e => e.dead);
    if (slain.length) grantOffering(g, caster, skill, slain.length);
    sacrificeFx(g, caster.x, caster.y, ang, R, arc, slain);
  },

  flurry(g, caster, skill, aim) {
    const R = (skill.range || 92) * area(caster), ang = aim.ang, { dx, dy } = dir(ang);
    const upper = countUse(holderOf(g, caster), skill.id) % (skill.every || 5) === 0;
    const first = nearestInFront(g, caster, ang, R);
    const beside = first ? enemiesWhere(g, first.x, first.y, e => e !== first && Math.hypot(e.x - first.x, e.y - first.y) < (skill.splash || 90) + e.r).slice(0, skill.extra ?? 2) : [];
    const struck = first ? [first, ...beside] : [];
    for (const e of struck) {
      strike(g, caster, skill, e, dx, dy, upper ? 220 : 90, e !== first, upper ? skill.upper || 1.5 : 1);
      if (upper) stun(g, e, skill.lift || 0.4);
    }
    flurryFx(g, caster.x, caster.y, ang, R, struck, upper);
  },

  reap(g, caster, skill, aim) {
    const R = (skill.range || 100) * area(caster), target = nearestInFront(g, caster, aim.ang, R);
    if (target) {
      const before = target.bleed && target.bleed.t > 0 ? target.bleed.dps : 0, was = target.harpe || { n: 0, base: 0 };
      const stacks = before > 0 ? Math.min(skill.deepMax || 3, was.n + 1) : 0;
      strike(g, caster, skill, target, Math.cos(aim.ang), Math.sin(aim.ang), 90);
      const now = target.bleed && target.bleed.t > 0 ? target.bleed.dps : 0;
      const base = now !== before || !(was.base > 0) ? now : was.base; // a fresh, stronger bleed resets the base
      target.harpe = { n: stacks, base };
      deepen(target, base, stacks * (skill.deepen || 25) / 100);
    }
    harpeFx(g, caster.x, caster.y, aim.ang, R, target);
  },

  tremor(g, caster, skill, aim) {
    const k = area(caster), R = (skill.range || 360) * k, arc = (skill.arc ?? 0.44) * Math.min(1.6, k), ang = aim.ang;
    const time = skill.time || 0.25, x = caster.x, y = caster.y;
    const hits = enemiesWhere(g, x, y, e => inCone(x, y, ang, R, arc, e));
    for (const e of hits) {
      const at = Math.min(1, Math.hypot(e.x - x, e.y - y) / R) * time;
      schedule(g, at, () => { if (e.dead) return; strike(g, caster, skill, e, e.x - x, e.y - y, 120, true); stun(g, e, skill.stun || 0.4); });
    }
    for (let i = 1; i <= 4; i++) schedule(g, (i / 4) * time, () => rippleFx(g, x + Math.cos(ang) * R * i / 4.4, y + Math.sin(ang) * R * i / 4.4));
    tremorFx(g, x, y, ang, R, arc, time);
  },

  quake(g, caster, skill) {
    const k = area(caster), R = (skill.radius || 140) * k, after = skill.after || {};
    const x = caster.x, y = caster.y;
    ringHit(g, caster, skill, x, y, R, 1);
    quakeFx(g, x, y, R, false);
    schedule(g, after.delay ?? 0.9, () => {
      const R2 = (after.radius || 200) * k;
      ringHit(g, caster, skill, x, y, R2, after.mult ?? 1.5);
      quakeFx(g, x, y, R2, true);
    });
  },

  thunderStrike(g, caster, skill, aim) {
    const R = (skill.range || 90) * area(caster), ang = aim.ang, target = nearestInFront(g, caster, ang, R);
    const shape = convertPhys(skill.convert ?? 0.5, 'lightning');
    if (target) strikeHit(g, caster, skill, target, { dx: Math.cos(ang), dy: Math.sin(ang), force: 120, shape });
    boltStrikeFx(g, caster.x, caster.y, target);
    const n = (skill.bolts || 4) + caster.sheet.projectiles, fan = skill.fan ?? 0.7;
    const len = (skill.boltRange || 400) * caster.sheet.projSpeed, pierce = 1 + (caster.sheet.pierce || 0);
    const bolt = { ...caster, mult: (caster.mult ?? 1) * (skill.boltMult ?? 0.7) };
    for (let i = 0; i < n; i++) {
      const a = ang + (n > 1 ? (i / (n - 1) - 0.5) * fan : 0);
      const struck = enemiesWhere(g, caster.x, caster.y, e => inLine(caster.x, caster.y, a, len, 10, e)).slice(0, pierce);
      for (const e of struck) strikeHit(g, bolt, skill, e, { quiet: true, shape });
      const last = struck.length && struck.length >= pierce ? struck[struck.length - 1] : null;
      const end = last ? { x: last.x, y: last.y } : { x: caster.x + Math.cos(a) * len, y: caster.y + Math.sin(a) * len };
      dartFx(g, caster.x + Math.cos(a) * 24, caster.y + Math.sin(a) * 24, end.x, end.y);
    }
  },
};

/** Hit everything within R of a point, pushing it outward. */
function ringHit(g, caster, skill, x, y, R, mult) {
  for (const e of enemiesWhere(g, x, y, o => Math.hypot(o.x - x, o.y - y) < R + o.r)) {
    strike(g, caster, skill, e, e.x - x, e.y - y, 220, true, mult);
  }
}

/** Set the monster's bleed to `base` × (1 + more), refreshed to full duration. */
function deepen(e, base, more) {
  if (!(more > 0) || !(base > 0) || !e.bleed) return;
  e.bleed.t = 0; // the deeper bleed replaces the old one at full duration
  applyBleed(e, base * (1 + more));
}

/** Every melee executor outside melee.js, for the registry. `whirl` is channelled. */
export const MELEE_MORE = Object.freeze({ ...MELEE_EXTRA, ...MELEE_MOVE, ...MELEE_CRY });
export const MELEE_CHANNEL = ['whirl'];
