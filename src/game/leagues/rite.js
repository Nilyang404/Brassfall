// Ember Rite: kindle the altar, the ring seals, and everything slain inside is banked as
// ash. When the first wave is spent the ashes rise again, stronger, for a final wave.
import { TAU, rand } from '../../core/util.js';
import { sfx } from '../../core/audio.js';
import { t } from '../../core/i18n.js';
import { LEAGUES } from '../../data/leagues.js';
import { addFx, floatText, shake } from '../../fx/effects.js';
import { solid } from '../world.js';
import { addProp, begin, finish, liveMobs, payout, playerNear, pressedF, ringSpot, rollType, secs, spawnMob } from './common.js';

const D = LEAGUES.rite;

export function init(g, m) {
  m.phase = 'idle';
  m.phaseT = 0;
  m.ashes = [];
  m.altar = addProp(g, m, { kind: 'altar', x: m.x, y: m.y, r: 0, color: D.color, active: false, progress: 0, label: D.prompt });
}

function start(g, m) {
  begin(g, m, t('{name} — the ring seals. What dies here will rise.', { name: t(D.name) }));
  m.phase = 'gather';
  m.phaseT = D.gatherTime;
  m.altar.active = true;
  m.altar.r = D.radius;
  const n = Math.min(D.waveMax, Math.round(D.wave + g.depth * D.wavePerDepth));
  for (let i = 0; i < n; i++) {
    const spot = ringSpot(g, m.x, m.y, rand(D.radius * 0.45, D.radius * 0.85), (i / n) * TAU);
    spawnMob(g, m, rollType(g, D.pool), spot.x, spot.y, i === 0 ? 'magic' : 'normal');
  }
}

/** Hold the player inside the sealed ring. */
function seal(g, m) {
  const p = g.player;
  const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy);
  const lim = D.radius - p.r;
  if (d <= lim) return;
  const nx = m.x + (dx / d) * lim, ny = m.y + (dy / d) * lim;
  if (solid(g.level, nx, ny)) return;
  p.x = nx; p.y = ny;
  if (Math.random() < 0.2) addFx(g, { kind: 'flash', dur: 0.15, x: nx, y: ny, r: 50, color: D.color });
}

function omen(g, m) {
  if (!m.ashes.length) {
    finish(g, m, 'failed', t('{name} — no ash was offered. The altar goes cold.', { name: t(D.name) }));
    return;
  }
  m.phase = 'omen';
  m.phaseT = D.omenTime;
  for (const a of m.ashes) addFx(g, { kind: 'tele', dur: D.omenTime, x: a.x, y: a.y, r: 34, color: D.color });
  g.toasts.push(t('The ashes stir…'));
  sfx('thump');
}

function rise(g, m) {
  m.phase = 'rise';
  m.phaseT = D.riseTime;
  m.ashes.forEach((a, i) => {
    const rarity = i === 0 ? 'rare' : a.rarity === 'normal' && i % 4 === 1 ? 'magic' : a.rarity;
    const e = spawnMob(g, m, a.type, a.x, a.y, rarity === 'boss' ? 'rare' : rarity, { tint: D.riseTint });
    if (!e) return;
    e.life = e.maxLife = e.life * D.riseLife;
    e.dmg *= D.riseDmg;
    e.risen = true;
  });
  addFx(g, { kind: 'ring', dur: 0.8, x: m.x, y: m.y, r0: D.radius, r1: 30, color: D.riseTint, width: 6, style: 'jag', rot: 0, spin: -2 });
  shake(g, 0.35);
  sfx('boom');
}

function win(g, m) {
  const score = Math.min(1, 0.2 + 0.8 * (m.ashes.length / D.ashFull));
  payout(g, m, m.x, m.y, score);
  finish(g, m, 'done', t('{name} complete — the altar pays its tithe.', { name: t(D.name) }));
}

export function update(g, m, dt) {
  if (m.hud.state === 'idle') {
    if (playerNear(g, m.x, m.y, D.useR) && pressedF()) start(g, m);
    return;
  }
  m.t += dt;
  m.phaseT -= dt;
  seal(g, m);
  const alive = liveMobs(m);
  if (m.phase === 'gather') {
    m.hud.progress = Math.min(0.5, (m.ashes.length / D.ashFull) * 0.5);
    m.hud.hint = t('Ash banked: {n}', { n: m.ashes.length });
    m.altar.label = t('Ash {n} · {time}', { n: m.ashes.length, time: secs(m.phaseT) });
    m.altar.progress = Math.min(1, m.ashes.length / D.ashFull);
    if (alive === 0 || m.phaseT <= 0) omen(g, m);
  } else if (m.phase === 'omen') {
    m.altar.label = t('The ashes stir…');
    if (m.phaseT <= 0) rise(g, m);
  } else {
    const total = Math.max(1, m.ashes.length);
    m.hud.progress = 0.5 + 0.5 * (1 - Math.min(1, alive / total));
    m.hud.hint = t('Risen left: {n}', { n: alive });
    m.altar.label = t('Risen {n} · {time}', { n: alive, time: secs(m.phaseT) });
    if (alive === 0) win(g, m);
    else if (m.phaseT <= 0) finish(g, m, 'failed', t('{name} — the embers gutter out.', { name: t(D.name) }));
  }
}

export function onKill(g, m, e) {
  if (m.phase !== 'gather' || e.def.ai === 'boss' || m.ashes.length >= D.ashCap) return;
  if (Math.hypot(e.x - m.x, e.y - m.y) > D.radius + e.r) return;
  m.ashes.push({ type: e.type, x: e.x, y: e.y, rarity: e.rarity });
  floatText(g, e.x, e.y - e.r - 12, t('ash'), D.color, 12);
}
