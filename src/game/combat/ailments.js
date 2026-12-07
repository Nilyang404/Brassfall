// Ailments and debuffs on monsters: application rules and the per-frame tick.
// Fields live on the monster (see game/spawn.js): burn/bleed/poison are { dps, t } or null,
// wither is { n, t, per } or null, chill/shock/freeze are seconds with chillAmt/shockAmt strengths.
import { rand } from '../../core/util.js';
import { AILMENT, EXPOSURE } from '../../systems/combatConst.js';
import { ailmentMagnitude, freezeDuration } from '../../systems/damage.js';
import { emit } from '../../fx/particles.js';
import { poolAdd, roll, strongest } from './shared.js';

const slot = (e, key) => e[key] || (e[key] = { dps: 0, t: 0 });
const NO_FLAGS = Object.freeze({});

/** Ignite: only the strongest burn counts; a weaker one prolongs it. */
export function applyBurn(e, dps, dur = AILMENT.ignite.dur) { if (dps > 0) strongest(slot(e, 'burn'), dps, dur); }
/** Bleed: only the strongest counts; deals more while the target moves. */
export function applyBleed(e, dps, dur = AILMENT.bleed.dur) { if (dps > 0) strongest(slot(e, 'bleed'), dps, dur); }

/** Poison stacks: every application adds its damage to the pool. */
export function applyPoison(e, dps, dur = AILMENT.poison.dur) {
  if (!(dps > 0)) return;
  const p = e.poison || (e.poison = { dps: 0, t: 0, n: 0 });
  if (!(p.t > 0)) p.n = 0;
  poolAdd(p, dps, dur);
  p.n++;
}

/** Wither: stacks of increased Styx and damage-over-time damage taken, refreshed together. */
export function applyWither(e, stacks = 1, dur = AILMENT.wither.dur, max = AILMENT.wither.max, effect = 1) {
  const w = e.wither || (e.wither = { n: 0, t: 0, per: AILMENT.wither.perStack });
  w.n = Math.min(Math.max(max, w.n), w.n + Math.max(1, Math.floor(stacks)));
  w.t = Math.max(w.t, dur);
  w.per = Math.max(w.per, AILMENT.wither.perStack * effect);
}

export function applyChill(e, amount, dur = AILMENT.chill.dur) {
  e.chillAmt = e.chill > 0 ? Math.max(e.chillAmt || 0, amount) : amount;
  e.chill = Math.max(e.chill > 0 ? e.chill : 0, dur);
}

export function applyShock(e, amount = AILMENT.shock.fallback, dur = AILMENT.shock.dur) {
  e.shockAmt = e.shock > 0 ? Math.max(e.shockAmt || 0, amount) : amount;
  e.shock = Math.max(e.shock > 0 ? e.shock : 0, dur);
}

/** Bosses cannot be frozen. */
export function applyFreeze(e, dur) {
  if (e.def.ai === 'boss' || !(dur > 0)) return;
  e.freeze = Math.max(e.freeze || 0, dur);
}

/** How much slower a chilled monster moves and acts (1 = unaffected). */
export function chillFactor(e) {
  if (!(e.chill > 0)) return 1;
  const amt = e.chillAmt > 0 ? e.chillAmt : AILMENT.chill.max;
  return 1 - amt * (e.def.ai === 'boss' ? AILMENT.chill.boss : 1);
}

export const witherBonus = e => (e.wither ? e.wither.n * e.wither.per : 0);
/** Multiplier on every hit a monster takes: Shock and "increased damage taken" debuffs. */
export const hitTaken = e => (e.shock > 0 ? 1 + (e.shockAmt > 0 ? e.shockAmt : AILMENT.shock.fallback) : 1) * (e.takenUp || 1);
/** Multiplier on damage over time a monster takes: the above, and Wither. */
export const dotTaken = e => hitTaken(e) * (1 + witherBonus(e));

/**
 * Roll the ailments of one hit. `dealt` is the per-type damage after mitigation, `sheet` the
 * attacker's sheet (null for sheetless hits: only the innate Chill and Wither apply), `extra`
 * optional added chances { ignite, shock, freeze, bleed, poison } from the skill itself.
 */
export function inflictAilments(e, hit, dealt, sheet, extra) {
  const A = sheet ? sheet.ail : null, cm = hit.critMult > 0 ? hit.critMult : 1, x = extra || null;
  const F = (sheet && sheet.flags) || NO_FLAGS;
  if (F.flagChillAlways && !(dealt.cold > 0) && dealt.total > 0) applyChill(e, ailmentMagnitude(AILMENT.chill, dealt.total, e.maxLife, A ? A.chill.effect : 1));
  if (dealt.cold > 0) {
    applyChill(e, ailmentMagnitude(AILMENT.chill, dealt.cold, e.maxLife, A ? A.chill.effect : 1), AILMENT.chill.dur * (A ? A.chill.dur : 1));
    if (A && (hit.crit || roll(A.freeze.chance + (x ? x.freeze || 0 : 0)))) applyFreeze(e, freezeDuration(dealt.cold, e.maxLife, A.freeze.dur));
  }
  if (dealt.styx > 0) applyWither(e, 1, AILMENT.wither.dur, A ? A.wither.max : AILMENT.wither.max, A ? A.wither.effect : 1);
  if (!A) return;
  if (dealt.fire > 0 && (hit.crit || roll(sheet.igniteChance + (x ? x.ignite || 0 : 0)))) {
    applyBurn(e, (dealt.fire / cm) * AILMENT.ignite.rate * sheet.igniteMult, AILMENT.ignite.dur * A.ignite.dur);
  }
  if (dealt.lightning > 0 && (hit.crit || roll(sheet.shockChance + (x ? x.shock || 0 : 0)))) {
    applyShock(e, ailmentMagnitude(AILMENT.shock, dealt.lightning, e.maxLife, A.shock.effect), AILMENT.shock.dur * A.shock.dur);
  } else if (hit.crit && F.flagCritsShock) {
    applyShock(e, ailmentMagnitude(AILMENT.shock, dealt.total, e.maxLife, A.shock.effect), AILMENT.shock.dur * A.shock.dur);
  }
  if (dealt.phys > 0 && roll(A.bleed.chance + (x ? x.bleed || 0 : 0))) {
    applyBleed(e, (dealt.phys / cm) * AILMENT.bleed.rate * A.bleed.mult, AILMENT.bleed.dur * A.bleed.dur);
  }
  const toxic = dealt.phys + dealt.styx;
  if (toxic > 0 && ((hit.crit && F.flagCritsPoison) || roll(A.poison.chance + (x ? x.poison || 0 : 0)))) {
    applyPoison(e, (toxic / cm) * AILMENT.poison.rate * A.poison.mult, AILMENT.poison.dur * A.poison.dur);
  }
  for (const t of ['fire', 'cold', 'lightning']) {
    if (dealt[t] > 0 && roll(sheet.exposure[t])) applyDebuff(e, { id: `exposure:${t}`, dur: EXPOSURE.dur, res: { [t]: EXPOSURE.res } });
  }
}

// ── debuffs: curses, marks, exposure ──

function recalcDebuffs(e) {
  const down = e.resDown || (e.resDown = { fire: 0, cold: 0, lightning: 0, styx: 0 });
  down.fire = 0; down.cold = 0; down.lightning = 0; down.styx = 0;
  let taken = 1, slow = 0;
  for (const d of e.debuffs) {
    if (d.res) for (const t of Object.keys(d.res)) if (t in down) down[t] += d.res[t];
    if (d.allRes) { down.fire += d.allRes; down.cold += d.allRes; down.lightning += d.allRes; }
    if (d.taken) taken *= 1 + d.taken / 100;
    if (d.slow) slow = Math.max(slow, d.slow);
  }
  e.takenUp = taken; e.slowed = slow;
}

/**
 * Put a timed debuff on a monster; the same `id` refreshes instead of stacking.
 * d: { id, dur, res: {fire, cold, lightning, styx} (negative lowers), allRes (elemental),
 *      taken (% increased damage taken), slow (0–1), curse (counts against `maxCurses`) }
 * `effect` scales every number (the caster's curseEffect); bosses feel curses at 60%.
 */
export function applyDebuff(e, d, effect = 1, maxCurses = 1) {
  if (!d || typeof d.id !== 'string' || !(d.dur > 0)) throw new Error('applyDebuff: a debuff needs an id and a duration');
  const k = effect * (d.curse && e.def.ai === 'boss' ? 0.6 : 1);
  const scaled = {
    id: d.id, t: d.dur, curse: !!d.curse, allRes: (d.allRes || 0) * k, taken: (d.taken || 0) * k, slow: Math.min(0.9, (d.slow || 0) * k),
    res: d.res ? Object.fromEntries(Object.entries(d.res).map(([t, v]) => [t, v * k])) : null,
  };
  const list = (e.debuffs || []).filter(o => o.id !== d.id);
  if (scaled.curse) while (list.filter(o => o.curse).length >= Math.max(1, maxCurses)) list.splice(list.findIndex(o => o.curse), 1);
  e.debuffs = [...list, scaled];
  recalcDebuffs(e);
}

export const hasDebuff = (e, id) => !!(e.debuffs && e.debuffs.some(d => d.id === id));

function tickDebuffs(e, dt) {
  let expired = false;
  for (const d of e.debuffs) { d.t -= dt; if (d.t <= 0) expired = true; }
  if (!expired) return;
  e.debuffs = e.debuffs.filter(d => d.t > 0);
  recalcDebuffs(e);
}

export function clearAilments(e) {
  if (e.burn) e.burn.t = 0;
  e.burn = null; e.bleed = null; e.poison = null; e.wither = null;
  e.chill = 0; e.shock = 0; e.freeze = 0; e.chillAmt = 0; e.shockAmt = 0;
  if (e.debuffs && e.debuffs.length) { e.debuffs = []; recalcDebuffs(e); }
}

const mote = (g, e, kind, color, vy0, vy1) => emit(g.ps, { x: e.x + rand(-e.r, e.r), y: e.y + rand(-e.r, e.r), vx: rand(-15, 15), vy: rand(vy0, vy1), life: 0.45, size: 8, kind, color, drag: 1, rot: 0, vr: 0 });

/** Count down one { dps, t } effect and return what it deals this second (0 when over). */
function run(e, key, dt) {
  const s = e[key];
  if (!s) return 0;
  if (!(s.t > 0)) { e[key] = null; return 0; }
  s.t -= dt;
  return s.dps;
}

/**
 * Advance timers and damage over time for one monster. Returns the damage dealt this frame
 * (the caller checks for death). Allocates nothing unless a particle is drawn.
 */
export function tickAilments(g, e, dt) {
  if (e.shock > 0) { e.shock -= dt; if (e.shock <= 0) e.shockAmt = 0; }
  if (e.chill > 0) { e.chill -= dt; if (e.chill <= 0) e.chillAmt = 0; }
  if (e.debuffs && e.debuffs.length) tickDebuffs(e, dt);
  if (e.wither) { e.wither.t -= dt; if (e.wither.t <= 0) e.wither = null; }
  if (!e.burn && !e.bleed && !e.poison) return 0;
  if (e.invuln) { e.burn = null; e.bleed = null; e.poison = null; e.wither = null; return 0; }
  const burn = run(e, 'burn', dt), bleed = run(e, 'bleed', dt) * (e.mv ? AILMENT.bleed.moving : 1), poison = run(e, 'poison', dt);
  const dmg = (burn + bleed + poison) * dotTaken(e) * dt;
  if (burn > 0 && Math.random() < dt * 14) mote(g, e, 'glow', '#ff7a2a', -90, -40);
  if (bleed > 0 && Math.random() < dt * 8) mote(g, e, 'spark', '#c22f2f', 30, 90);
  if (poison > 0 && Math.random() < dt * 8) mote(g, e, 'smoke', '#3fd0c0', 20, 60);
  e.life -= dmg;
  return dmg;
}
