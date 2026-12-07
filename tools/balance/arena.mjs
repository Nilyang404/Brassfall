// Fights for the balance harness: training dummies (held in place, endless life) and live fights
// against a real zone pack or an act boss with the monster AI running. Everything is headless and
// seeded (Math.random is swapped for a seeded generator during a measurement) so runs repeat.
import { input } from '../../src/core/input.js';
import { mulberry32 } from '../../src/core/util.js';
import { SKILLS } from '../../src/data/skills/index.js';
import { placedLimit, placedOf } from '../../src/game/skills/index.js';
import { CAMPAIGN, PINNACLES, THREAD_PACKS, ZONE_BY_ID } from '../../src/data/zones.js';
import { createGame, enterZone, update } from '../../src/game/game.js';
import { spawnEnemy } from '../../src/game/spawn.js';
import { newPlayer } from '../../src/game/state.js';
import { hasLOS, openPointNear } from '../../src/game/world.js';
import { KIT_CLASS, dress } from './kit.mjs';

export const DT = 1 / 60;
const BIG = 1e9;
const NEAR = 60, FAR = 230;
const SELF_CENTRED = new Set(['nova', 'whirl', 'spin', 'feathers', 'anchorNova', 'lament', 'quake', 'warcry', 'summon']);

/** Run `fn` with Math.random replaced by a seeded generator. */
export function seeded(seed, fn) {
  const real = Math.random;
  Math.random = mulberry32(seed);
  try { return fn(); } finally { Math.random = real; }
}

export const releaseAll = () => { input.keys.clear(); input.pressed.clear(); input.mouse.lmb = false; input.mouse.rmb = false; };

/** The campaign (or endgame) zone whose monsters a character of this level meets. */
export function zoneAt(level) {
  let zone = CAMPAIGN[0];
  for (const z of CAMPAIGN) if (z.level <= level) zone = z;
  return level > 30 ? PINNACLES.khaos : zone;
}

/** The end fight measured at each level (a guardian at 1, act bosses after). */
export const BOSS_AT = { 1: 'kadmeia', 10: 'caucasus', 20: 'hadesthrone', 30: 'throne', 40: 'void' };

/** A fresh game in a zone at a level, the player dressed for a build. */
export function arenaGame(level, build, zone = zoneAt(level)) {
  const g = createGame(newPlayer(KIT_CLASS));
  g.state = 'play';
  dress(g.player, build.skill, level, build);
  enterZone(g, zone, { level, quiet: true });
  g.leagueRun = []; g.props = []; g.leagues = [];
  g.player.life = g.player.sheet.maxLife; g.player.mana = g.player.manaCap;
  return g;
}

/** A floor point about `dist` from the player that the player can see. */
export function clearSpot(g, dist) {
  const p = g.player;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2, x = p.x + Math.cos(a) * dist, y = p.y + Math.sin(a) * dist;
    const s = openPointNear(g.level, x, y, 30);
    if (s && Math.abs(Math.hypot(s.x - p.x, s.y - p.y) - dist) < 40 && hasLOS(g.level, p.x, p.y, s.x, s.y)) return s;
  }
  return openPointNear(g.level, p.x + dist, p.y) || { x: p.x + dist, y: p.y };
}

/** Held-in-place dummies (satyrs: no resistances, no armour) around a point `dist` away. */
function dummies(g, count, dist) {
  g.enemies = [];
  const c = clearSpot(g, dist);
  for (let i = 0; i < count; i++) {
    const a = (i / Math.max(1, count - 1)) * Math.PI * 2, r = i === 0 ? 0 : 70;
    const spot = openPointNear(g.level, c.x + Math.cos(a) * r, c.y + Math.sin(a) * r) || c;
    const e = spawnEnemy(g, 'satyr', spot.x, spot.y);
    e.frozen = true; e.awake = true; e.life = e.maxLife = BIG;
  }
  return c;
}

const EXTRA = ['q', 'e', 'r'];
const ROTATE_EVERY = 150, ROTATE_FOR = 30; // frames: every 2.5 s let go of the main skill for 0.5 s

/** True while the build should (re)place its totem: fewer than the limit stand, or one is crumbling. */
function wantsTotem(g, build) {
  const p = g.player, skill = SKILLS[build.skill], sheet = p.skillSheets[build.skill];
  const mine = placedOf(g).filter(s => s.kind === 'totem' && s.skill === build.skill);
  return !sheet || mine.length < placedLimit(skill, sheet, 'totem') || mine.some(s => s.t < 1);
}

/**
 * What the bot presses this frame, aiming at `at`. Holding the left button starves the other
 * slots (they are tried in order), so a build with skills in Q / E / R lets go of the main skill
 * for half a second every 2.5 s and taps them. Totems are put down only when one is missing,
 * a short step toward the target.
 */
function pressBuild(g, build, frame, at) {
  const p = g.player, pat = build.pattern;
  g.mouseW.x = at.x; g.mouseW.y = at.y;
  let main = !pat || (frame / 60) % (pat.on + pat.off) < pat.on;
  if (build.totem) {
    main = wantsTotem(g, build);
    const d = Math.hypot(at.x - p.x, at.y - p.y) || 1, k = Math.min(1, 90 / d);
    if (main) { g.mouseW.x = p.x + (at.x - p.x) * k; g.mouseW.y = p.y + (at.y - p.y) * k; }
  }
  const window = build.rotate && frame % ROTATE_EVERY < ROTATE_FOR;
  input.mouse.lmb = main && !window;
  input.mouse.rmb = !!(build.slots && build.slots.rmb) && !window;
  for (const k of EXTRA) {
    const on = window && build.slots && build.slots[k];
    if (on) { input.keys.add(k); if (frame % ROTATE_EVERY === 0) input.pressed.add(k); } else input.keys.delete(k);
  }
  if (build.detonate && frame % Math.round(build.detonate * 60) === 0) input.pressed.add('t');
}

/**
 * Damage per second against dummies: `count` of them `dist` away, for `seconds`.
 * `freeMana` refills mana and life every frame (raw output); otherwise mana is real and the
 * share of the time the build could pay is reported.
 */
export function dummyRun(level, build, { count = 1, dist = FAR, seconds = 12, freeMana = true, seed = 1 } = {}) {
  return seeded(seed, () => {
    const g = arenaGame(level, build);
    const p = g.player, at = dummies(g, count, dist);
    const home = { x: p.x, y: p.y };
    let spent = 0;
    for (let i = 0; i < seconds * 60; i++) {
      pressBuild(g, build, i, at);
      if (freeMana) p.mana = p.manaCap;
      p.life = p.sheet.maxLife; p.iframes = 1;
      if (!p.dash) { p.x = home.x; p.y = home.y; }
      const before = p.mana;
      update(g, DT);
      input.pressed.clear();
      if (p.mana < before) spent += before - p.mana;
    }
    releaseAll();
    let total = 0, top = 0;
    for (const e of g.enemies) {
      if (!e.frozen) continue;
      const d = BIG - Math.max(0, e.life);
      total += d; top = Math.max(top, d);
    }
    return { total: total / seconds, single: top / seconds, manaPerSec: spent / seconds, regen: p.sheet.manaRegen || 0, manaCap: p.manaCap };
  });
}

/** Best of standing close and standing back: a player picks the range that suits the skill. */
export function bestDummy(level, build, opts = {}) {
  const near = dummyRun(level, build, { ...opts, dist: NEAR }), far = dummyRun(level, build, { ...opts, dist: FAR });
  const key = opts.count > 1 ? 'total' : 'single';
  return near[key] >= far[key] ? { ...near, at: 'near' } : { ...far, at: 'far' };
}

export const prefersClose = skill => skill.tags.includes('melee') || SELF_CENTRED.has(skill.type);

// ---------- live fights ----------

/** Direction out of the nearest telegraphed attack the player stands in, or null. */
function dodgeDir(g) {
  const p = g.player;
  for (const f of g.fx) {
    if (f.kind === 'tele') {
      const dx = p.x - f.x, dy = p.y - f.y, d = Math.hypot(dx, dy);
      if (d < f.r + p.r + 10) return d > 1 ? { x: dx / d, y: dy / d } : { x: 1, y: 0 };
    } else if (f.kind === 'line') {
      const lx = f.x1 - f.x, ly = f.y1 - f.y, len = Math.hypot(lx, ly) || 1, ux = lx / len, uy = ly / len;
      const px = p.x - f.x, py = p.y - f.y, along = px * ux + py * uy, across = -px * uy + py * ux;
      if (along > -20 && along < len + 20 && Math.abs(across) < f.width / 2 + p.r + 10) return { x: -uy * (across >= 0 ? 1 : -1), y: ux * (across >= 0 ? 1 : -1) };
    }
  }
  return null;
}

function steer(dir) {
  for (const k of ['w', 'a', 's', 'd']) input.keys.delete(k);
  if (!dir) return;
  if (dir.x > 0.3) input.keys.add('d'); else if (dir.x < -0.3) input.keys.add('a');
  if (dir.y > 0.3) input.keys.add('s'); else if (dir.y < -0.3) input.keys.add('w');
}

/** Nearest live, hittable enemy. */
function nearest(g) {
  const p = g.player;
  let best = null, bd = Infinity;
  for (const e of g.enemies) {
    if (e.dead || e.invuln || e.life <= 0) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < bd) { bd = d; best = e; }
  }
  return best && { e: best, d: bd };
}

/** A floor point `r` from the enemy that can see it (travel is not what is measured). */
function hopNear(g, e, r) {
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.3, sp = openPointNear(g.level, e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, 20);
    if (sp && hasLOS(g.level, sp.x, sp.y, e.x, e.y)) return sp;
  }
  return openPointNear(g.level, e.x + r * 0.4, e.y);
}

/** One frame of an ordinary player: keep range, dodge telegraphs, drink, hold the build. */
export function liveStep(g, build, frame, state) {
  const p = g.player, t = nearest(g);
  if (!t) {
    releaseAll();
    const away = dodgeDir(g); // everything left is untouchable for now (a boss between phases)
    if (away) steer(away);
    return g.enemies.some(e => !e.dead && e.life > 0);
  }
  const { e, d } = t;
  if (g.kills !== state.kills) { state.kills = g.kills; state.lastProgress = g.time; }
  if (e.life < state.lastLife - 1) { state.lastLife = e.life; state.lastProgress = g.time; }
  const stalled = g.time - state.lastProgress > 4;
  if (d > 520 || stalled || !hasLOS(g.level, p.x, p.y, e.x, e.y)) {
    const sp = hopNear(g, e, build.close ? 50 : 160);
    if (sp) { p.x = sp.x; p.y = sp.y; }
    state.lastProgress = g.time; state.lastLife = e.life;
  }
  pressBuild(g, build, frame, e);
  const away = dodgeDir(g);
  if (away) { steer(away); input.pressed.add(' '); } else {
    const want = build.close ? 45 + (e.r || 14) : 210;
    const ux = (e.x - p.x) / (d || 1), uy = (e.y - p.y) / (d || 1);
    steer(d > want + 25 ? { x: ux, y: uy } : d < want - 60 ? { x: -ux, y: -uy } : null);
  }
  if (p.life < p.sheet.maxLife * 0.5) input.pressed.add('1');
  if (p.mana < p.manaCap * 0.2) input.pressed.add('2');
  return true;
}

/** Fight until every enemy is dead or `cap` seconds pass. Deaths revive in place and are counted. */
function fight(g, build, cap) {
  const p = g.player, state = { kills: 0, lastProgress: 0, lastLife: Infinity };
  let taken = 0, deaths = 0, lowest = 1, frame = 0, last = p.life;
  const t0 = g.time;
  while (g.time - t0 < cap) {
    if (!liveStep(g, build, frame++, state)) break;
    update(g, DT);
    input.pressed.clear();
    if (p.life < last) taken += last - p.life;
    if (g.state === 'dead' || p.dead) {
      deaths++; p.dead = false; g.state = 'play'; p.life = p.sheet.maxLife; p.iframes = 1.5;
    }
    last = p.life;
    lowest = Math.min(lowest, p.life / p.sheet.maxLife);
  }
  releaseAll();
  const time = g.time - t0, alive = g.enemies.filter(e => !e.dead && e.life > 0).length;
  return { time, done: alive === 0, deaths, takenPct: taken / p.sheet.maxLife / Math.max(time, 1), lowest };
}

/** The level's zone pack: its first template at full size, awake, `dist` away. */
export function packFight(level, build, { seed = 1, cap = 60 } = {}) {
  return seeded(seed, () => {
    const zone = zoneAt(level), g = arenaGame(level, build, level > 30 ? ZONE_BY_ID.kadmeia : zone);
    g.depth = level;
    const tmpl = level > 30 ? THREAD_PACKS[0][1] : zone.packs[0][1];
    g.enemies = []; g.boss = null;
    const c = clearSpot(g, 320);
    let n = 0;
    for (const [type, , max] of tmpl) {
      for (let i = 0; i < max; i++, n++) {
        const a = n * 2.4, spot = openPointNear(g.level, c.x + Math.cos(a) * 60, c.y + Math.sin(a) * 60) || c;
        spawnEnemy(g, type, spot.x, spot.y).awake = true;
      }
    }
    const life = g.enemies.reduce((s, e) => s + e.maxLife, 0), mobs = g.enemies.length;
    return { ...fight(g, build, cap), mobs, life };
  });
}

/** The level's end fight: only the boss (or guardian) in its arena, the player brought close. */
export function bossFight(level, build, { seed = 1, cap = 180 } = {}) {
  const zone = ZONE_BY_ID[BOSS_AT[level]];
  if (!zone) return null;
  return seeded(seed, () => {
    const g = arenaGame(level, build, zone);
    const boss = g.boss || g.enemies.find(e => e.guardian);
    g.enemies = boss ? [boss] : [];
    const p = g.player, b = g.level.bossPos;
    const sp = openPointNear(g.level, b.x - 260, b.y) || openPointNear(g.level, b.x, b.y + 260);
    if (sp) { p.x = sp.x; p.y = sp.y; }
    if (boss) boss.awake = true;
    const res = fight(g, build, cap);
    return { ...res, boss: boss ? boss.type : '-', bossLife: boss ? boss.maxLife : 0, left: boss ? Math.max(0, boss.life / boss.maxLife) : 0 };
  });
}

/** Skills a player fires in bursts rather than holding (the fuse waits for the last arrow). */
const PATTERNS = { fuseArrow: { on: 2.1, off: 1.6 } };

/** A build: one skill in the left button, optional sockets and extra slots. */
export function buildOf(skillId, opts = {}) {
  const skill = SKILLS[skillId];
  const sockets = opts.sockets || [];
  const slots = opts.slots || { lmb: skillId, rmb: null, q: null, e: null, r: null };
  const totem = skill.form === 'totem' || sockets.some(id => id === 'waysideHerm' || id === 'gastraphetes');
  return {
    totem, rotate: opts.rotate ?? EXTRA.some(k => slots[k]),
    skill: skillId, close: opts.close ?? prefersClose(skill),
    slots,
    supports: { ...(opts.supports || {}), [skillId]: sockets },
    detonate: opts.detonate || (skill.form === 'mine' || sockets.includes('dragonsTeeth') ? 0.9 : null), pattern: opts.pattern || PATTERNS[skillId] || null, label: opts.label || skill.name,
  };
}
