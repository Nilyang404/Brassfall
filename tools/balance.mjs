// Headless balance harness. Run: node tools/balance.mjs [dps|run|all]
//   dps – every skill against training dummies (single target and an 8-pack)
//   run – each class played through the whole campaign by a simple bot
import { input } from '../src/core/input.js';
import { SKILLS, SKILL_IDS } from '../src/data/skills.js';
import { CLASS_IDS, CLASSES } from '../src/data/classes.js';
import { ENEMIES, LIFE_GROWTH } from '../src/data/enemies.js';
import { createGame, enterZone, respawn, startDepth, update } from '../src/game/game.js';
import { CAMPAIGN } from '../src/data/zones.js';
import { spawnEnemy } from '../src/game/enemies.js';
import { newPlayer, recompute } from '../src/game/state.js';
import { hasLOS, openPointNear } from '../src/game/world.js';
import { PASSIVES, canAllocate } from '../src/data/passives.js';
import { itemScore } from '../src/systems/loot.js';

/** What an ordinary player does between fights: spend passive points and wear better drops. */
function develop(p) {
  while (p.level - p.passives.length > 0) {
    const open = Object.keys(PASSIVES).filter(id => canAllocate(id, p.passives));
    if (!open.length) break;
    p.passives = [...p.passives, open[Math.floor(Math.random() * open.length)]];
  }
  p.inv.forEach((it, i) => {
    if (!it) return;
    const slot = it.slot === 'ring' ? (itemScore(p.equip.ring1) <= itemScore(p.equip.ring2) ? 'ring1' : 'ring2') : it.slot;
    if (itemScore(it) <= itemScore(p.equip[slot])) return;
    const old = p.equip[slot];
    p.equip = { ...p.equip, [slot]: it };
    p.inv = p.inv.map((x, j) => (j === i ? old : x));
  });
  recompute(p);
}

const DT = 1 / 60;
const BIG = 1e9;
const pad = (s, n) => String(s).padEnd(n);
const num = (v, n = 7) => String(Math.round(v * 10) / 10).padStart(n);
const releaseAll = () => { input.keys.clear(); input.pressed.clear(); input.mouse.lmb = false; input.mouse.rmb = false; };

function boot(depth, classId) {
  const g = createGame(newPlayer(classId));
  g.state = 'play';
  startDepth(g, depth);
  return g;
}

/** Expected player level on arriving at a depth (measured by `run`, used by `dps`). */
const LEVEL_AT = { 1: 1, 10: 10, 20: 20, 30: 30 };
const DUMMY = 'satyr';

function dummies(g, count, dist) {
  const p = g.player;
  g.enemies = []; g.leagueRun = []; g.props = []; g.leagues = [];
  const cx = p.x + dist, cy = p.y;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2, r = count === 1 ? 0 : 55;
    const spot = openPointNear(g.level, cx + Math.cos(a) * r, cy + Math.sin(a) * r) || { x: cx, y: cy };
    const e = spawnEnemy(g, DUMMY, spot.x, spot.y);
    e.frozen = true; e.awake = true; e.life = e.maxLife = BIG;
  }
  return { x: cx, y: cy };
}

function measure(id, depth, count, freeMana) {
  const g = boot(depth);
  const p = g.player;
  p.level = LEVEL_AT[depth];
  p.heralds = { gear: false, storm: false, cinder: false };
  p.slots = { lmb: id, rmb: null, q: null, e: null, r: null };
  p.passives = [];
  recompute(p);
  p.life = p.sheet.maxLife; p.mana = p.manaCap;
  const melee = SKILLS[id].tags.includes('melee');
  const at = dummies(g, count, melee ? 70 : 170);
  const seconds = 12;
  let spent = 0;
  for (let i = 0; i < seconds * 60; i++) {
    g.mouseW.x = at.x; g.mouseW.y = at.y;
    input.mouse.lmb = true;
    const before = p.mana;
    if (freeMana) p.mana = p.manaCap;
    p.life = p.sheet.maxLife; p.iframes = 1;
    if (melee) { p.x = at.x - 70; p.y = at.y; } // lunge would otherwise carry the player away
    update(g, DT);
    input.pressed.clear();
    if (!freeMana && p.mana < before) spent += before - p.mana;
  }
  releaseAll();
  let total = 0, top = 0;
  for (const e of g.enemies) { const d = BIG - e.life; total += d; top = Math.max(top, d); }
  return { total: total / seconds, single: top / seconds, manaPerSec: spent / seconds };
}

function dpsTable() {
  for (const depth of [1, 10, 20, 30]) {
    const life = ENEMIES[DUMMY].life * LIFE_GROWTH ** (depth - 1);
    console.info(`\n=== depth ${depth} · player level ${LEVEL_AT[depth]} · satyr life ${num(life, 0).trim()} · no gear/passives/supports ===`);
    console.info(`${pad('skill', 18)}${pad('single dps', 12)}${pad('pack dps', 12)}${pad('sustained', 12)}${pad('mana/s', 9)}kill time (1 satyr)`);
    for (const id of SKILL_IDS) {
      if (!Object.keys(SKILLS[id].base).length) continue;
      const one = measure(id, depth, 1, true), pack = measure(id, depth, 8, true), real = measure(id, depth, 8, false);
      console.info(`${pad(SKILLS[id].name, 18)}${num(one.single, 9)}   ${num(pack.total, 9)}   ${num(real.total, 9)}   ${num(real.manaPerSec, 6)}   ${num(life / Math.max(one.single, 0.01), 5)}s`);
    }
  }
}

/** Direction out of the nearest telegraphed attack the player is standing in, or null. */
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

/** Steps out of warning circles and lines, dashing when it can. Returns true while dodging. */
function dodge(g) {
  const away = dodgeDir(g);
  for (const k of ['w', 'a', 's', 'd']) input.keys.delete(k);
  if (!away) return false;
  if (away.x > 0.3) input.keys.add('d'); else if (away.x < -0.3) input.keys.add('a');
  if (away.y > 0.3) input.keys.add('s'); else if (away.y < -0.3) input.keys.add('w');
  input.pressed.add(' ');
  return true;
}

/** Fights like an ordinary player: walks to the nearest enemy, holds everything, leaves warning zones. */
function botStep(g) {
  const p = g.player;
  let best = null, bd = Infinity;
  for (const e of g.enemies) {
    if (e.dead || e.invuln) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < bd) { bd = d; best = e; }
  }
  if (!best) return false;
  // travel is not what is being measured: hop next to the target when far, walled off, or stalled
  const stalled = g.time - (g.botKillT ?? 0) > 3;
  if (g.kills !== g.botKills) { g.botKills = g.kills; g.botKillT = g.time; }
  if (bd > 420 || stalled || !hasLOS(g.level, p.x, p.y, best.x, best.y)) {
    if (stalled) g.botKillT = g.time;
    const sp = openPointNear(g.level, best.x + (stalled ? 45 : 120), best.y + (stalled ? 20 : 60));
    if (sp) { p.x = sp.x; p.y = sp.y; }
  }
  g.mouseW.x = best.x; g.mouseW.y = best.y;
  input.mouse.lmb = true; input.mouse.rmb = true;
  for (const k of ['q', 'e', 'r']) input.keys.add(k);
  // step out of telegraphs first; otherwise kite a little
  if (!dodge(g)) {
    const melee = SKILLS[p.slots.lmb] && SKILLS[p.slots.lmb].tags.includes('melee');
    if (melee) {
      if (bd > 60) input.keys.add(best.x > p.x ? 'd' : 'a');
      if (Math.abs(best.y - p.y) > 30) input.keys.add(best.y > p.y ? 's' : 'w');
    } else if (bd < 140) input.keys.add(best.x > p.x ? 'a' : 'd');
  }
  if (p.life < p.sheet.maxLife * 0.45) input.pressed.add('1');
  if (p.mana < p.manaCap * 0.2) input.pressed.add('2');
  return true;
}

const ZONE_TIMEOUT = 60 * 600; // frames

function playthrough(classId, zones) {
  const g = boot(1, classId);
  const rows = [];
  for (const zone of zones) {
    const p = g.player;
    enterZone(g, zone, { quiet: true });
    const t0 = g.time, deaths0 = g.deaths, lvl0 = p.level;
    g.leagueRun = []; g.leagues = []; g.props = []; // core loop only
    let lowest = 1, steps = 0, bossT = 0;
    while (g.zone === zone && !g.portal && steps++ < ZONE_TIMEOUT) {
      if (g.state === 'dead') respawn(g);
      if (steps % 300 === 0) develop(p);
      botStep(g);
      update(g, DT);
      input.pressed.clear();
      lowest = Math.min(lowest, p.life / p.sheet.maxLife);
      if (g.boss && g.boss.awake && !g.boss.dead && g.boss.life < g.boss.maxLife) bossT += DT;
    }
    const done = !!g.portal;
    if (!done) { const b = g.boss || g.enemies.find(e => e.guardian); if (b) console.info(`  stuck: ${b.type} life ${Math.round(100 * b.life / b.maxLife)}% state ${b.state} awake ${b.awake} invuln ${!!b.invuln} dist ${Math.round(Math.hypot(b.x - p.x, b.y - p.y))} enemies ${g.enemies.length} player dead ${p.dead}`); }
    rows.push({ zone, time: g.time - t0, deaths: g.deaths - deaths0, lvl0, lvl1: p.level, lowest, done, life: p.sheet.maxLife, bossT, kills: g.kills });
    if (!done) break;
  }
  releaseAll();
  return rows;
}

function runTable(only) {
  for (const id of CLASS_IDS) {
    if (only && id !== only) continue;
    console.info(`
=== ${CLASSES[id].name} · starting loadout, random passives, best drops worn ===`);
    console.info(`${pad('zone', 14)}${pad('mlvl', 6)}${pad('time', 8)}${pad('level', 10)}${pad('deaths', 8)}${pad('lowest', 8)}${pad('max life', 10)}${pad('end fight', 10)}`);
    let total = 0;
    for (const r of playthrough(id, CAMPAIGN)) {
      total += r.time;
      console.info(`${pad(r.zone.id, 14)}${pad(r.zone.level, 6)}${pad(Math.round(r.time) + 's', 8)}${pad(`${r.lvl0}→${r.lvl1}`, 10)}${pad(r.deaths, 8)}${pad(Math.round(r.lowest * 100) + '%', 8)}${pad(r.life, 10)}${pad(Math.round(r.bossT) + 's', 10)}${r.done ? '' : '  (timed out)'}`);
    }
    console.info(`campaign time ${Math.round(total / 60)} min (travel not counted)`);
  }
}

const mode = process.argv[2] || 'all';
if (mode === 'dps' || mode === 'all') dpsTable();
if (mode === 'run' || mode === 'all') runTable(process.argv[3]);
