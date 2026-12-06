// Headless helpers: run the real game loop in Node with a scripted player.
import { input } from '../../src/core/input.js';
import { createGame, startDepth, update } from '../../src/game/game.js';
import { newPlayer } from '../../src/game/state.js';
import { openPointNear } from '../../src/game/world.js';

/** Start a headless game at a depth. Exported pattern for other sim tests. */
export function bootGame(depth = 1) {
  const g = createGame(newPlayer());
  g.state = 'play';
  startDepth(g, depth);
  return g;
}

/** Crude bot: teleports next to the nearest enemy and holds every skill. */
export function botStep(g) {
  const p = g.player;
  p.mana = p.manaCap;
  if (p.life < p.sheet.maxLife * 0.5) p.life = p.sheet.maxLife;
  let best = null, bd = Infinity;
  for (const e of g.enemies) {
    if (e.dead || e.invuln) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < bd) { bd = d; best = e; }
  }
  if (!best) return;
  if (bd > 200) {
    const sp = openPointNear(g.level, best.x + 50, best.y + 25);
    if (sp) { p.x = sp.x; p.y = sp.y; }
  }
  g.mouseW.x = best.x; g.mouseW.y = best.y;
  input.mouse.lmb = true; input.mouse.rmb = true;
  for (const k of ['q', 'e', 'r']) input.keys.add(k);
}

export function runFor(g, seconds, step = botStep) {
  for (let i = 0; i < seconds * 60; i++) { step(g); update(g, 1 / 60); input.pressed.clear(); }
}

