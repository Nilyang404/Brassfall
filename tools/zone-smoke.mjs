// Headless smoke run: enter every zone, let a bot fight for a while, and report what happened.
// Run: node tools/zone-smoke.mjs [seconds per zone]
import { input } from '../src/core/input.js';
import { CAMPAIGN, HUB, PINNACLES } from '../src/data/zones.js';
import { createGame, enterZone, update } from '../src/game/game.js';
import { newPlayer, recompute } from '../src/game/state.js';
import { openPointNear } from '../src/game/world.js';
import { CLASS_IDS } from '../src/data/classes.js';

const seconds = Number(process.argv[2]) || 20;

function bot(g) {
  const p = g.player;
  p.mana = p.manaCap; p.life = p.sheet.maxLife;
  let best = null, bd = Infinity;
  for (const e of g.enemies) {
    if (e.dead) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < bd) { bd = d; best = e; }
  }
  if (!best) return;
  if (bd > 200) { const s = openPointNear(g.level, best.x + 50, best.y + 25); if (s) { p.x = s.x; p.y = s.y; } }
  g.mouseW.x = best.x; g.mouseW.y = best.y;
  input.mouse.lmb = true; input.mouse.rmb = true;
  for (const k of ['q', 'e', 'r']) input.keys.add(k);
}

const zones = [...CAMPAIGN, HUB, ...Object.values(PINNACLES)];
let failed = 0;
zones.forEach((zone, i) => {
  const p = newPlayer(CLASS_IDS[i % CLASS_IDS.length]);
  p.level = zone.level; recompute(p);
  const g = createGame(p);
  g.state = 'play';
  try {
    enterZone(g, zone);
    const total = g.enemies.length, types = [...new Set(g.enemies.map(e => e.type))].join(',');
    for (let f = 0; f < seconds * 60; f++) { bot(g); update(g, 1 / 60); input.pressed.clear(); if (g.state === 'dead') g.state = 'play'; }
    const bad = g.enemies.some(e => !Number.isFinite(e.x + e.y + e.life)) || !Number.isFinite(p.x + p.y);
    if (bad) failed++;
    console.info(`${bad ? 'NaN ' : 'ok  '}${zone.id.padEnd(13)} lvl ${String(zone.level).padStart(2)} ${p.classId.padEnd(10)} rooms ${String(g.level.rooms.length).padStart(2)} mobs ${String(total).padStart(3)} kills ${String(g.kills).padStart(3)} boss ${g.boss ? Math.round(100 * g.boss.life / g.boss.maxLife) + '%' : g.portal ? 'dead' : '-'}  [${types}]`);
  } catch (err) {
    failed++;
    console.info(`FAIL ${zone.id}: ${err.stack.split('\n').slice(0, 4).join(' | ')}`);
  }
});
process.exit(failed ? 1 : 0);
