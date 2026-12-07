// Placed casters: totems, mines and traps in one list (g.mines — the name game.js resets).
// A placed caster uses its skill with its own position and the owner's skill sheet:
//   totem  rises, then keeps using the skill at the nearest enemy in range until its time runs out
//   mine   is thrown, arms, and waits; Detonate (T) sets the armed ones off in sequence
//   trap   is thrown, arms, and springs on the first enemy that comes close
// A skill becomes placed through a form-changing support (cast.form) or natively (skill.form +
// skill.placed = { limit, arm, life, expire: 'cast', multi }).
import { TAU } from '../../core/util.js';
import { sfx } from '../../core/audio.js';
import { SKILLS } from '../../data/skills/index.js';
import { addFx, skinOf } from '../../fx/effects.js';
import { openPointNear } from '../world.js';
import { aimAt, makeCaster } from './casters.js';
import { aimPoint, nearestAwake, nearestEnemy, schedule } from './hits.js';
import { playerFlag, totemLinkedSpell, totemTaunt } from './flags.js';
import { tickSupports } from './supportEvents.js';
import { takeTriggerSlot } from './triggers.js';
import { execute } from './use.js';

export const FORM_CAP = 15;                      // mines and traps from a form support
const REACH = { totem: 360, mine: 380, trap: 420 };
const ARM = { totem: 0.35, mine: 0.3, trap: 0.5 };
const LIFE = { totem: 12, mine: 16, trap: 8 };    // seconds before it crumbles (× duration)
const TOTEM_LIFE = 140;                          // hit points at level 1, grows with level
const TOTEM_RANGE = 520, TRAP_TRIGGER = 60, MINE_RANGE = 420;
const THROW_TIME = 0.25, DETONATE_GAP = 0.1, MIN_INTERVAL = 0.12, TRAP_CLUSTER = 3;
/** A chain of mines (flagMinesChain) runs from mine to mine at this speed, never faster than CHAIN_MIN apart. */
export const CHAIN_SPEED = 1400, CHAIN_MIN = 0.03;
const SPREAD = { cluster: 60, scatter: 80 };
/** A held (not freshly pressed) totem skill at its limit re-places only when no totem stands this close to the new spot. */
export const HOLD_REPLACE_DIST = 300;
const ARM_FX = { mine: '#ff9a3c', trap: '#d9c9a0' };

export const placedOf = g => g.mines || (g.mines = []);
const famOf = (sheet, form) => sheet[form] || { max: 5, throwSpeed: 1, placeSpeed: 1, life: 1 };

/** How many of this form may stand at once for a skill. */
export function placedLimit(skill, sheet, form) {
  const fam = famOf(sheet, form);
  const native = skill.form === form && skill.placed && skill.placed.limit;
  if (form === 'totem') return Math.max(1, native ? skill.placed.limit + Math.max(0, fam.max - 1) : fam.max);
  const extra = Math.max(0, (fam.max || 5) - 5);
  return (skill.form && skill.placed ? skill.placed.limit || 5 : FORM_CAP) + extra;
}

function spawnOne(g, caster, skill, form, at, by) {
  const sheet = caster.sheet, fam = famOf(sheet, form), spec = (skill.form === form && skill.placed) || {};
  const spot = openPointNear(g.level, at.x, at.y) || { x: caster.x, y: caster.y };
  const speed = form === 'totem' ? fam.placeSpeed || 1 : fam.throwSpeed || 1;
  const flight = form === 'totem' ? 0 : THROW_TIME / speed;
  const life = form === 'totem' ? TOTEM_LIFE * (1 + caster.level * 0.08) * (fam.life || 1) : 1;
  return {
    kind: form, skill: skill.id, by, x: spot.x, y: spot.y, x0: caster.x, y0: caster.y, ang: caster.ang,
    flight, flightMax: flight, arm: flight + (spec.arm ?? ARM[form]) / speed, armT: (spec.arm ?? ARM[form]) / speed, t: (spec.life || LIFE[form]) * sheet.duration,
    life, maxLife: life, atk: 0, level: caster.level, seq: (g.placedSeq = (g.placedSeq || 0) + 1), born: g.time, expire: spec.expire || null,
  };
}

/** How many casters one use puts down: a multi skill's projectiles, a cluster of traps, Broadcast Sowing. */
function placedCount(g, caster, skill, form) {
  const n = skill.placed && skill.placed.multi ? 1 + caster.sheet.projectiles : 1;
  const sown = form !== 'totem' ? Math.floor((caster.grants && caster.grants.placeCount) || 0) : 0;
  const cluster = form === 'trap' && playerFlag(g, 'flagTrapsCluster') ? TRAP_CLUSTER : 0;
  return Math.max(n, sown, cluster);
}

/** The placed casters that count against a skill's limit, oldest first (a native totem counts its own kind). */
function standingOf(g, skill, form) {
  const ownLimit = form === 'totem' && skill.form === 'totem' && skill.placed && skill.placed.limit;
  return placedOf(g).filter(s => s.kind === form && ((form === 'totem' && !ownLimit) || s.skill === skill.id));
}

/**
 * Holding a totem skill does not churn totems. A fresh press always places; while the key is only
 * held and the limit is already full, a new totem goes down only if none of the standing ones is
 * within HOLD_REPLACE_DIST of the new spot — so the totems follow you as you advance, but the one
 * you just set up gets to shoot. Returns true when this held use should be skipped.
 */
export function heldTotemRefused(g, caster, skill, aim) {
  const standing = standingOf(g, skill, 'totem');
  if (standing.length < placedLimit(skill, caster.sheet, 'totem')) return false;
  const t = aimPoint(caster, aim, REACH.totem);
  return standing.some(s => Math.hypot(s.x - t.x, s.y - t.y) < HOLD_REPLACE_DIST);
}

/** Put down placed casters of a skill (from the player's cast). Returns how many were placed. */
export function placeCasters(g, caster, skill, aim, form, by = null) {
  const t = aimPoint(caster, aim, REACH[form]), n = placedCount(g, caster, skill, form);
  const list = placedOf(g);
  const spread = caster.grants && caster.grants.placeCount ? SPREAD.scatter : SPREAD.cluster;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, off = i === 0 ? 0 : spread;
    list.push(spawnOne(g, caster, skill, form, { x: t.x + Math.cos(a) * off, y: t.y + Math.sin(a) * off }, by));
  }
  const limit = placedLimit(skill, caster.sheet, form);
  const same = standingOf(g, skill, form);
  for (let i = 0; i < same.length - limit; i++) remove(g, same[i], same[i].expire === 'cast');
  const skin = skinOf(g.player.skin);
  addFx(g, { kind: 'ring', dur: 0.35, x: t.x, y: t.y, r0: 4, r1: form === 'totem' ? 46 : 30, color: skin.primary, width: 3, style: 'smooth', rot: 0, spin: 0 });
  sfx(form === 'totem' ? 'thump' : 'shoot', { vol: 0.5 });
  return n;
}

/** The placed caster uses its skill, aimed at `target` (or where it stands). */
function fire(g, s, target) {
  const skill = SKILLS[s.skill];
  if (!skill || !g.player.skillSheets[s.skill]) return;
  if (target) s.ang = Math.atan2(target.y - s.y, target.x - s.x);
  const caster = makeCaster(g, s.kind, s.skill, { x: s.x, y: s.y, ang: s.ang, entity: s, level: s.level });
  s.biteT = 0.2;
  s.shot = (s.shot || 0) + 1;
  s.fired = s.kind !== 'totem';
  const aim = target ? aimAt(caster, target.x, target.y) : { x: s.x, y: s.y, ang: s.ang };
  execute(g, caster, skill, aim);
  if (s.kind === 'totem') castLinked(g, s, aim);
}

/** flagTotemsCastLinked: the totem also casts the first spell its skill links to (one budget each). */
function castLinked(g, s, aim) {
  const id = totemLinkedSpell(g, s.skill);
  if (!id || !takeTriggerSlot(g)) return;
  const caster = makeCaster(g, 'totem', id, { x: s.x, y: s.y, ang: s.ang, entity: s, level: s.level });
  execute(g, caster, SKILLS[id], aim);
}

function remove(g, s, fires) {
  const list = placedOf(g), i = list.indexOf(s);
  if (i < 0) return;
  list.splice(i, 1);
  if (fires) fire(g, s, nearestEnemy(g, s.x, s.y, MINE_RANGE));
}

/**
 * flagMinesChain: the order and delay of a chain. It starts at the mine nearest `from` and runs to
 * the nearest mine not yet reached, each going off when the blast travelling from the last arrives.
 */
export function chainOrder(mines, from) {
  const left = [...mines], out = [];
  let at = from, delay = 0;
  while (left.length) {
    let bi = 0, bd = Infinity;
    left.forEach((s, i) => { const d = Math.hypot(s.x - at.x, s.y - at.y); if (d < bd) { bd = d; bi = i; } });
    const s = left.splice(bi, 1)[0];
    if (out.length) delay += Math.max(CHAIN_MIN, bd / CHAIN_SPEED);
    out.push({ s, delay, from: out.length ? at : null });
    at = s;
  }
  return out;
}

/** Set off every armed mine: one after another in throw order, or (flagMinesChain) as a chain by distance. */
export function detonateMines(g) {
  const mines = placedOf(g).filter(s => s.kind === 'mine' && s.arm <= 0 && !s.detonating).sort((a, b) => a.seq - b.seq);
  const plan = playerFlag(g, 'flagMinesChain') ? chainOrder(mines, g.player) : mines.map((s, i) => ({ s, delay: i * DETONATE_GAP, from: null }));
  for (const { s, delay, from } of plan) {
    s.detonating = true;
    schedule(g, delay, () => {
      if (from) addFx(g, { kind: 'supChain', dur: 0.22, x: s.x, y: s.y, x0: from.x, y0: from.y, color: ARM_FX.mine });
      remove(g, s, true);
    });
  }
  if (mines.length) sfx('thump', { vol: 0.6 });
  return mines.length;
}

function updateTotem(g, s, skill, sheet) {
  if (s.atk > 0) return;
  const target = nearestAwake(g, s.x, s.y, skill.totemRange || TOTEM_RANGE);
  if (!target) { s.atk = 0.15; return; }
  const every = skill.form === 'totem' && skill.placed && skill.placed.interval > 0 ? skill.placed.interval : skill.castTime;
  s.atk = Math.max(MIN_INTERVAL, every / Math.max(0.2, sheet.speed));
  totemTaunt(g, s);
  fire(g, s, target);
}

/** Radius a trap springs at: a native trap's own `placed.trigger`, else 60; Vigilance widens it. */
export function triggerRadius(g, s) {
  const cast = g.player.loadout && g.player.loadout.casts[s.skill], skill = SKILLS[s.skill];
  const base = skill && skill.form === 'trap' && skill.placed && skill.placed.trigger > 0 ? skill.placed.trigger : TRAP_TRIGGER;
  return base * (1 + ((cast && cast.grants.triggerRadius) || 0));
}

function trapSprung(g, s) {
  const R = triggerRadius(g, s);
  for (const e of g.enemies) if (!e.dead && Math.hypot(e.x - s.x, e.y - s.y) < R + e.r) return e;
  return null;
}

/** The click of a mine or trap arming: a small inked tick ring (render3d/vfxSkills/supports.js). */
function armed(g, s) {
  s.armed = true;
  if (s.kind !== 'totem') addFx(g, { kind: 'supArm', dur: 0.3, x: s.x, y: s.y, r: s.kind === 'trap' ? 26 : 20, color: ARM_FX[s.kind] });
}

export function updatePlaced(g, dt) {
  tickSupports(g, dt);
  const list = placedOf(g), p = g.player;
  for (let i = list.length - 1; i >= 0; i--) {
    const s = list[i], skill = SKILLS[s.skill], sheet = p.skillSheets[s.skill];
    if (!skill || !sheet) { list.splice(i, 1); continue; }
    s.t -= dt; s.arm -= dt; s.atk -= dt; s.flight = Math.max(0, s.flight - dt); s.biteT = (s.biteT || 0) - dt;
    if (s.t <= 0 || s.life <= 0) { remove(g, s, s.expire === 'cast'); continue; }
    if (s.arm > 0 || s.detonating) continue;
    if (!s.armed) armed(g, s);
    if (s.kind === 'totem') updateTotem(g, s, skill, sheet);
    else if (s.kind === 'trap') { const e = trapSprung(g, s); if (e) { list.splice(i, 1); fire(g, s, e); } }
  }
}
