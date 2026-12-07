// Minions: allies that are casters of their summoning skill's own attack. They inherit the
// owner's supports for that skill (they use its sheet), and scale with the `minion*` stats.
//   skill.minion = { mode, attack, interval, range, speed?, reach?, life?, count?, limit?, leash?,
//                    formation?, blocks?, prey?, permanent?, ward?, armourShare? }  (data/skills/active/minions.js)
// The live list is g.sentries (the name game.js resets on zone change and death). Monsters may
// attack minions (game/allyAggro.js); a minion whose life runs out falls.
import { clamp } from '../../core/util.js';
import { sfx } from '../../core/audio.js';
import { SKILLS } from '../../data/skills/index.js';
import { addFx, skinOf } from '../../fx/effects.js';
import { openPointNear, solid } from '../world.js';
import { recompute } from '../state.js';
import { aimAt, makeCaster } from './casters.js';
import { aimPoint, nearestAwake } from './hits.js';
import { EXECUTE } from './executors/index.js';
import { minionBurst } from './flags.js';
import { tickAllyWorld } from './allyEvents.js';

const FOLLOW_DIST = 85;
const BASE_LIFE = 120;
const LIFE_PER_LEVEL = 0.08;       // minion life grows like a totem's
const WALL_GAP = 46, WALL_REACH = 170, RAISE_REACH = 360, SCATTER = 34;
const WARD_T = 0.5;                // a ward buff lasts this long after its minion falls
const DEFAULTS = { mode: 'post', attack: 'projectile', interval: 0.5, range: 480, speed: 230, reach: 46, count: 1 };

export const minionsOf = g => g.sentries || (g.sentries = []);
export const specOf = skill => ({ ...DEFAULTS, ...((skill && skill.minion) || {}) });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** How many minions of this skill may stand at once. */
export const minionLimit = (skill, sheet) => Math.max(1, specOf(skill).limit || sheet.maxSentries) + Math.max(0, sheet.minion.extra);

/** Where one cast raises its minions: a wall across the aim, or a small cluster at it. */
function raiseSpots(g, caster, spec, aim) {
  const n = Math.max(1, Math.round(spec.count)), wall = spec.formation === 'wall';
  const t = aimPoint(caster, aim, wall ? WALL_REACH : RAISE_REACH);
  const out = [];
  for (let i = 0; i < n; i++) {
    const off = i - (n - 1) / 2;
    const a = wall ? aim.ang + Math.PI / 2 : (i / n) * Math.PI * 2;
    const r = wall ? off * WALL_GAP : n > 1 ? SCATTER : 0;
    out.push(openPointNear(g.level, t.x + Math.cos(a) * r, t.y + Math.sin(a) * r) || { x: caster.x, y: caster.y });
  }
  return out;
}

function raiseOne(g, skill, spec, caster, at, ang) {
  const sheet = caster.sheet;
  const life = (spec.life || BASE_LIFE) * sheet.minion.life * (1 + caster.level * LIFE_PER_LEVEL);
  return {
    kind: 'minion', skill: skill.id, mode: spec.mode, x: at.x, y: at.y, ang, r: spec.permanent ? 30 : 16,
    t: spec.permanent ? Infinity : (skill.duration || 16) * sheet.duration, born: g.time, atk: 0.3, biteT: 0, hurtT: 0,
    walk: 0, moving: false, life, maxLife: life, level: caster.level,
  };
}

/** Executor: raise the skill's minions at the aim point. The oldest fall past the limit. */
export function summon(g, caster, skill, aim) {
  if (caster.repeat > 0) return;
  const spec = specOf(skill), list = minionsOf(g);
  for (const at of raiseSpots(g, caster, spec, aim)) {
    list.push(raiseOne(g, skill, spec, caster, at, aim.ang));
    addFx(g, { kind: 'allySummon', dur: 0.45, x: at.x, y: at.y, r: spec.permanent ? 70 : 40, skill: skill.id, seed: Math.random() * 1000 });
  }
  const limit = minionLimit(skill, caster.sheet), mine = list.filter(s => s.skill === skill.id);
  for (let i = 0; i < mine.length - limit; i++) list.splice(list.indexOf(mine[i]), 1);
  const skin = skinOf(g.player.skin);
  sfx(skin.sound || 'thump');
}

function walkTo(g, s, x, y, speed, dt) {
  const dx = x - s.x, dy = y - s.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d, speed * dt);
  if (!solid(g.level, s.x + (dx / d) * v, s.y + (dy / d) * v)) { s.x += (dx / d) * v; s.y += (dy / d) * v; }
  s.walk += v * 0.08;
  s.moving = v > 0.5;
}

/** Use the minion's attack on a target. */
function attack(g, s, skill, spec, target, sheet) {
  s.ang = Math.atan2(target.y - s.y, target.x - s.x);
  s.atk = spec.interval / clamp(sheet.speed * sheet.minion.speed, 0.3, 5);
  s.biteT = 0.2;
  s.shot = (s.shot || 0) + 1;
  const caster = makeCaster(g, 'minion', skill.id, { x: s.x + Math.cos(s.ang) * 14, y: s.y + Math.sin(s.ang) * 14, ang: s.ang, entity: s, level: s.level });
  const run = EXECUTE[spec.attack];
  if (run) run(g, caster, skill, aimAt(caster, target.x, target.y));
}

/** The enemy a minion goes for: the player's last victim for a pack hunter, else the nearest. */
function targetFor(g, s, spec, range) {
  const prey = spec.prey && g.prey;
  if (prey && !prey.dead && !prey.invuln && dist(prey, s) < range) return prey;
  return nearestAwake(g, s.x, s.y, range);
}

/** Move per mode: a chaser runs its quarry down (on a leash), a follower keeps to heel, a post stands. */
function step(g, s, skill, sheet, dt) {
  const p = g.player, spec = specOf(skill), move = spec.speed * sheet.minion.moveSpeed;
  const cast = p.loadout && p.loadout.casts[skill.id];
  const chase = spec.mode === 'chase' || (spec.mode === 'follow' && !!(cast && cast.grants.frenzy)); // Maenad Frenzy: followers charge
  const leashed = !!spec.leash && dist(p, s) > spec.leash;
  const target = leashed ? null : targetFor(g, s, spec, chase ? spec.range + 140 : spec.range);
  const far = dist(p, s) > FOLLOW_DIST;
  if (!target || (!chase && spec.mode === 'follow' && far)) {
    if (spec.mode !== 'post' && far) walkTo(g, s, p.x, p.y, move, dt); else s.moving = false;
    if (!target || s.atk > 0) return;
  }
  if (chase && dist(target, s) > spec.reach + target.r) { s.ang = Math.atan2(target.y - s.y, target.x - s.x); walkTo(g, s, target.x, target.y, move, dt); return; }
  if (chase) s.moving = false;
  if (s.atk <= 0) attack(g, s, skill, spec, target, sheet);
}

/** Minions with a `ward` lend you its modifiers while they stand (a short buff, refreshed). */
function syncWards(g, list) {
  const p = g.player;
  for (const s of list) {
    const spec = specOf(SKILLS[s.skill]);
    if (!spec.ward) continue;
    const id = `ward:${s.skill}`, have = p.buffs.find(b => b.id === id);
    if (have && have.t > WARD_T / 2) continue;
    p.buffs = [...p.buffs.filter(b => b.id !== id), { id, t: WARD_T, mods: spec.ward }];
    if (!have) recompute(p);
  }
}

export function updateMinions(g, dt) {
  const list = minionsOf(g), p = g.player;
  tickAllyWorld(g, dt);
  for (let i = list.length - 1; i >= 0; i--) {
    const s = list[i], skill = SKILLS[s.skill], sheet = p.skillSheets[s.skill];
    s.t -= dt; s.atk -= dt; s.biteT -= dt; s.hurtT = (s.hurtT || 0) - dt;
    if (s.t <= 0 || s.life <= 0 || !skill || !sheet) {
      list.splice(i, 1);
      if (sheet) minionBurst(g, s, sheet);
      if (s.life <= 0) addFx(g, { kind: 'allySummon', dur: 0.35, x: s.x, y: s.y, r: (s.r || 16) * 2, skill: s.skill, fall: true, seed: Math.random() * 1000 });
      continue;
    }
    step(g, s, skill, sheet, dt);
  }
  if (!p.dead) syncWards(g, list);
}
