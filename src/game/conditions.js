// Tracks the conditions and counters that scoped modifiers depend on, and rebuilds the
// stat sheet only when one of them actually changes.
import { RECENT } from '../systems/combatConst.js';
import { WEAPON_CLASSES, baseByName } from '../data/items/bases.js';
import { recompute } from './state.js';

const CHECK_EVERY = 0.1;

export function noteKill(g) { g.player.killTimes.push(g.time); }
export function noteHurt(g) { g.player.lastHurt = g.time; }

const recent = (g, at) => Number.isFinite(at) && g.time - at < RECENT;
const len = list => (Array.isArray(list) ? list.length : 0);

/** Conditions about the player's combat state: Aegis, charges, ailments, recent events. */
function combatConds(g, p) {
  const c = p.charges, max = p.sheet && p.sheet.charges ? p.sheet.charges.max : null, a = p.ail;
  const maxAegis = p.sheet ? p.sheet.maxAegis : 0;
  return {
    hasAegis: p.aegis > 0, fullAegis: maxAegis > 0 && p.aegis >= maxAegis,
    recentBlock: recent(g, p.lastBlock), recentEvade: recent(g, p.lastEvade), recentCrit: recent(g, p.lastCrit),
    maxFury: !!(c && max && max.fury > 0 && c.fury >= max.fury),
    maxInsight: !!(c && max && max.insight > 0 && c.insight >= max.insight),
    maxResolve: !!(c && max && max.resolve > 0 && c.resolve >= max.resolve),
    ignited: !!(a && a.ignite.t > 0), chilled: p.chillT > 0, shocked: !!(a && a.shock.t > 0),
    bleeding: !!(a && a.bleed.t > 0), poisoned: !!(a && a.poison.t > 0),
  };
}

/** How many hands a weapon item takes (1 when unknown). */
function handsOf(item) {
  const b = item && baseByName(item.base);
  if (!b || b.slot !== 'weapon') return 1;
  const cls = WEAPON_CLASSES[b.cls];
  return b.hands || (cls && cls.hands) || 1;
}

/** Conditions about what the player holds. Unknown bases (old saves) count as nothing special. */
export function gearConds(equip) {
  const weapon = equip && equip.weapon, off = equip && equip.offhand;
  const offBase = off && baseByName(off.base);
  return {
    holdingShield: !!(offBase && offBase.slot === 'offhand' && offBase.cls === 'shield'),
    dualWielding: !!(weapon && offBase && offBase.slot === 'weapon'),
    twoHanded: !!weapon && handsOf(weapon) === 2,
    unarmed: !weapon,
  };
}

/** Current context for computeSheet, derived from live game state. */
export function readContext(g) {
  const p = g.player, s = p.sheet;
  const lifeFrac = s ? p.life / s.maxLife : 1;
  while (p.killTimes.length && g.time - p.killTimes[0] > RECENT) p.killTimes.shift();
  const c = p.charges;
  return {
    conds: {
      lowLife: lifeFrac < 0.35, fullLife: lifeFrac >= 0.99, lowMana: p.mana < p.manaCap * 0.25,
      recentKill: p.killTimes.length > 0, recentHit: g.time - p.lastHurt < RECENT,
      channeling: !!p.channel, moving: !!p.moving, still: !p.moving, buffed: p.buffs.length > 0,
      ...combatConds(g, p),
      ...gearConds(p.equip),
    },
    counts: {
      recentKills: p.killTimes.length,
      heralds: Object.values(p.heralds).filter(Boolean).length,
      sentries: len(g.sentries), mines: len(g.mines),
      missingLife: Math.floor(Math.max(0, 1 - lifeFrac) * 10), levels: Math.floor(p.level / 5),
      fury: c ? c.fury : 0, insight: c ? c.insight : 0, resolve: c ? c.resolve : 0,
      totems: len(g.totems), minions: len(g.minions),
    },
  };
}

const keyOf = ctx => Object.values(ctx.conds).map(v => (v ? 1 : 0)).join('') + Object.values(ctx.counts).join(',');

export function refreshConditions(g, dt) {
  const p = g.player;
  p.ctxT -= dt;
  if (p.ctxT > 0) return;
  p.ctxT = CHECK_EVERY;
  const ctx = readContext(g);
  const key = keyOf(ctx);
  if (key === p.ctxKey) return;
  p.ctxKey = key;
  p.conds = ctx.conds; p.counts = ctx.counts;
  recompute(p);
}
