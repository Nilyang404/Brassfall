// What magic and rare monster modifiers do in a fight (data in data/monsterMods.js): auras for
// nearby allies, regeneration, soul-drinking, shields, darting away, on-hit and on-death effects.
// The aura pass runs a few times a second and allocates nothing.
import { rand } from '../../core/util.js';
import { HOSTILE } from '../../data/skins.js';
import { MONSTER_MODS, MOD_RULES } from '../../data/monsterMods.js';
import { addFx, explode } from '../../fx/effects.js';
import { emit } from '../../fx/particles.js';
import { moveCircle } from '../world.js';
import { spawnEnemy } from '../spawn.js';
import { hurtPlayer } from './defence.js';
import { afflictPlayer } from './vitals.js';
import { schedule } from './shared.js';

const PASS_EVERY = 0.25, AURA_LINGER = 0.6, VOLATILE_R = 90, VOLATILE_DELAY = 0.9, VOLATILE_MUL = 1.6;
const has = (e, id) => e.mods.length > 0 && e.mods.includes(id);

/** Reset aura bonuses that ran out, then let every aura bearer refresh its neighbours. */
function auraPass(g) {
  const R2 = MOD_RULES.auraR * MOD_RULES.auraR;
  for (const e of g.enemies) {
    if (e.auraT > 0) e.auraT -= PASS_EVERY;
    if (!(e.auraT > 0)) { e.auraDmg = 1; e.auraSpeed = 1; e.auraRes = 0; }
  }
  for (const src of g.enemies) {
    if (src.dead || !src.awake || !src.mods.length) continue;
    for (const id of src.mods) {
      const a = MONSTER_MODS[id].aura;
      if (!a) continue;
      for (const o of g.enemies) {
        if (o === src || o.dead || o.def.ai === 'boss' || (o.x - src.x) ** 2 + (o.y - src.y) ** 2 > R2) continue;
        o.auraT = AURA_LINGER;
        if (a.dmg) o.auraDmg = Math.max(o.auraDmg, a.dmg);
        if (a.speed) o.auraSpeed = Math.max(o.auraSpeed, a.speed);
        if (a.res) o.auraRes = Math.max(o.auraRes, a.res);
      }
    }
  }
}

/**
 * Fold aura and soul bonuses into the live numbers the AI reads (bosses keep their own). The
 * factors already applied are divided out first, so changes made by other systems survive.
 */
function settle(e) {
  if (e.def.ai === 'boss') return;
  const soul = 1 + e.soul * MOD_RULES.soulStep, fd = e.auraDmg * soul, fs = e.auraSpeed * soul;
  if (fd !== e.dmgF) { e.dmg = (e.dmg / (e.dmgF || 1)) * fd; e.dmgF = fd; }
  if (fs !== e.speedF) {
    e.speed = (e.speed / (e.speedF || 1)) * fs;
    e.atkMul = e.atkMul * (e.speedF || 1) / fs;
    e.speedF = fs;
  }
  e.resUp = e.auraRes;
}

/** A mote in the colour of one of its modifiers: the visible tell. */
function tellMote(g, e) {
  const md = MONSTER_MODS[e.mods[Math.floor(Math.random() * e.mods.length)]];
  if (!md.tint) return;
  emit(g.ps, { x: e.x + rand(-e.r, e.r), y: e.y + rand(-e.r, e.r), vx: 0, vy: rand(-50, -20), life: 0.6, size: 6, kind: 'glow', color: md.tint, drag: 1, rot: 0, vr: 0 });
  if (md.aura || md.shield) {
    const r = md.aura ? MOD_RULES.auraR : MOD_RULES.shieldR;
    if (Math.random() < 0.25) addFx(g, { kind: 'ring', dur: 0.6, x: e.x, y: e.y, r0: r * 0.85, r1: r, color: md.tint, width: 2, style: 'smooth', rot: 0, spin: 0 });
  }
}

/** Per-frame upkeep of monster modifiers. Called once per frame from updateEnemies. */
export function updateMonsterMods(g, dt) {
  g.modT = (g.modT || 0) - dt;
  const pass = g.modT <= 0;
  if (pass) { g.modT = PASS_EVERY; auraPass(g); }
  for (const e of g.enemies) {
    if (e.dead) continue;
    if (e.dartT > 0) e.dartT -= dt;
    if (e.regen > 0 && e.life < e.maxLife && !e.burn) e.life = Math.min(e.maxLife, e.life + e.maxLife * e.regen * dt);
    if (!pass) continue;
    settle(e);
    if (e.awake && e.mods.length) tellMote(g, e);
  }
}

/** Multiplier on a hit the monster takes (Hoplon-bearers shrug off hits from afar). */
export function modTaken(g, e) {
  if (!has(e, 'shieldBearer')) return 1;
  const p = g.player;
  return Math.hypot(p.x - e.x, p.y - e.y) > MOD_RULES.shieldR + e.r ? MOD_RULES.shieldTaken : 1;
}

/** The monster was hit: Elusive ones sometimes dart away from the player. */
export function onMonsterHit(g, e) {
  if (e.dead || !(e.dartT <= 0) || !has(e, 'elusive') || Math.random() > MOD_RULES.elusiveChance) return;
  const p = g.player, d = Math.hypot(e.x - p.x, e.y - p.y) || 1, k = MOD_RULES.elusiveDist / d;
  e.dartT = MOD_RULES.elusiveCd;
  addFx(g, { kind: 'flash', dur: 0.2, x: e.x, y: e.y, r: e.r * 2.5, color: MONSTER_MODS.elusive.tint });
  moveCircle(g.level, e, (e.x - p.x) * k, (e.y - p.y) * k);
}

/** A monster's hit got through to the player for `dealt`: on-hit modifiers. */
export function onPlayerHurt(g, e, dealt) {
  if (!e.mods || !e.mods.length) return;
  const p = g.player;
  for (const id of e.mods) {
    const md = MONSTER_MODS[id];
    if (md.onHit === 'bleed') afflictPlayer(p, 'bleed', e.dmg * MOD_RULES.bleedRate);
    else if (md.onHit === 'poison') afflictPlayer(p, 'poison', e.dmg * MOD_RULES.poisonRate);
    if (md.leech && !e.dead) e.life = Math.min(e.maxLife, e.life + dealt * md.leech);
    if (md.manaBurn) p.mana = Math.max(0, p.mana - dealt * md.manaBurn);
  }
}

function volatileBlast(g, x, y, dmg) {
  addFx(g, { kind: 'tele', dur: VOLATILE_DELAY, x, y, r: VOLATILE_R, color: HOSTILE.primary });
  schedule(g, VOLATILE_DELAY, () => {
    explode(g, x, y, VOLATILE_R, HOSTILE, 0.9);
    const p = g.player;
    if (Math.hypot(p.x - x, p.y - y) < VOLATILE_R + p.r) hurtPlayer(g, dmg * VOLATILE_MUL, 'fire', 'spell');
  });
}

/** Two lesser copies crawl out of a Sown monster's corpse. */
function split(g, e) {
  for (let i = 0; i < 2; i++) {
    const c = spawnEnemy(g, e.type, e.x + rand(-20, 20), e.y + rand(-20, 20));
    c.life = c.maxLife = e.maxLife * MOD_RULES.splitLife;
    c.noLoot = true; c.xp = 0; c.awake = true; c.r *= 0.8;
  }
}

function drinkSoul(g, dead) {
  const R2 = MOD_RULES.soulR * MOD_RULES.soulR;
  for (const o of g.enemies) {
    if (o.dead || o === dead || !has(o, 'soulDrinker') || (o.x - dead.x) ** 2 + (o.y - dead.y) ** 2 > R2) continue;
    o.soul = Math.min(MOD_RULES.soulMax, o.soul + 1);
    o.life = Math.min(o.maxLife, o.life + o.maxLife * MOD_RULES.soulHeal);
    settle(o);
    addFx(g, { kind: 'ring', dur: 0.4, x: o.x, y: o.y, r0: o.r * 3, r1: o.r, color: MONSTER_MODS.soulDrinker.tint, width: 3, style: 'smooth', rot: 0, spin: 0 });
  }
}

/** On-death modifiers of the monster that died, and soul-drinkers nearby feeding on it. */
export function onMonsterDeath(g, e) {
  drinkSoul(g, e);
  if (!e.mods || !e.mods.length) return;
  if (has(e, 'volatile')) volatileBlast(g, e.x, e.y, e.dmg);
  if (has(e, 'splitting')) split(g, e);
}
