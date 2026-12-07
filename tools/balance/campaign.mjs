// A class played through campaign zones by a simple bot: starting loadout, random passives, the
// best drops worn. Used by `node tools/balance.mjs run [class] [act]`.
import { input } from '../../src/core/input.js';
import { SKILLS, SKILL_IDS, SUPPORT_IDS, socketCount, supportCostMult, supportFits } from '../../src/data/skills/index.js';
import { canLearnSkill, canLearnSupport } from '../../src/systems/loadout.js';
import { createGame, enterZone, respawn, startDepth, update } from '../../src/game/game.js';
import { newPlayer, recompute } from '../../src/game/state.js';
import { hasLOS, openPointNear } from '../../src/game/world.js';
import { PASSIVES } from '../../src/data/passives.js';
import { canAllocate, passivePointsLeft } from '../../src/systems/passives.js';
import { itemScore } from '../../src/systems/loot.js';
import { DT, releaseAll, seeded } from './arena.mjs';

/** What an ordinary player does between fights: spend passive points and wear better drops. */
function develop(p) {
  while (passivePointsLeft(p) > 0) {
    const open = Object.keys(PASSIVES).filter(id => canAllocate(id, p.passives, p.classId));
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
  // skills and supports are free to learn once the level allows (docs/SKILLS.md)
  p.known = SKILL_IDS.filter(id => p.known.includes(id) || canLearnSkill(p, id));
  p.knownSupports = SUPPORT_IDS.filter(id => p.knownSupports.includes(id) || canLearnSupport(p, id));
  p.supports = { ...p.supports, ...Object.fromEntries(['lmb', 'rmb'].map(k => p.slots[k]).filter(Boolean).map(id => [id, pickSupports(p, id)])) };
  recompute(p);
}

/** Plain damage supports an ordinary player links first, best first. */
const SUPPORT_ORDER = ['overpressure', 'heavySwing', 'tightTolerance', 'nekyia', 'furiesLash', 'lynkeus', 'achillesHeel', 'pierce', 'swift', 'magnify', 'emberOffering', 'keraunosShard', 'boreasBreath', 'siphon'];

/**
 * The first fitting, known supports for a skill, as many as the level has sockets, stopping
 * before the skill would cost more mana per second held than the character regenerates.
 */
function pickSupports(p, id) {
  const out = [], skill = SKILLS[id], regen = (p.sheet && p.sheet.manaRegen) || 0;
  let perSec = (skill.cost || 0) / Math.max(0.1, skill.castTime || 0.5);
  for (const s of SUPPORT_ORDER) {
    if (out.length >= socketCount(p.level)) break;
    if (!p.knownSupports.includes(s) || !supportFits(s, id, out)) continue;
    if (perSec * supportCostMult(s) > regen) continue;
    perSec *= supportCostMult(s);
    out.push(s);
  }
  return out;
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

function dodge(g) {
  const away = dodgeDir(g);
  for (const k of ['w', 'a', 's', 'd']) input.keys.delete(k);
  if (!away) return false;
  if (away.x > 0.3) input.keys.add('d'); else if (away.x < -0.3) input.keys.add('a');
  if (away.y > 0.3) input.keys.add('s'); else if (away.y < -0.3) input.keys.add('w');
  input.pressed.add(' ');
  return true;
}

/** Fights like an ordinary player: walks to the nearest enemy, uses the loadout, leaves warning zones. */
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
  // held slots are tried in order, so the main skill would starve the rest: let go of it for
  // half a second every 2.5 s, as a player does to use the others
  const rest = g.time % 2.5 < 0.5;
  input.mouse.lmb = !rest; input.mouse.rmb = true;
  for (const k of ['q', 'e', 'r']) input.keys.add(k);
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

/** One class through `zones`; stops at the first zone it cannot finish. */
export function playthrough(classId, zones, seed = 1, trace = null) {
  return seeded(seed, () => {
    const g = createGame(newPlayer(classId));
    g.state = 'play';
    startDepth(g, 1);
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
        if (trace && steps % 600 === 0) trace(g, steps / 60);
        if (g.boss && g.boss.awake && !g.boss.dead && g.boss.life < g.boss.maxLife) bossT += DT;
      }
      const done = !!g.portal;
      const b = g.boss || g.enemies.find(e => e.guardian);
      const stuck = done || !b ? '' : `${b.type} at ${Math.round(100 * b.life / b.maxLife)}%`;
      rows.push({ zone, time: g.time - t0, deaths: g.deaths - deaths0, lvl0, lvl1: p.level, lowest, done, life: Math.round(p.sheet.maxLife), bossT, stuck });
      if (!done) break;
    }
    releaseAll();
    return rows;
  });
}
