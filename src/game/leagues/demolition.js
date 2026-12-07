// The Pyre Line: a chain of pyres is laid along a line of markers. Light it and the
// bursts walk down the line, unearthing monsters and buried caches that crumble if ignored.
import { rand } from '../../core/util.js';
import { sfx } from '../../core/audio.js';
import { t } from '../../core/i18n.js';
import { DMG_GROWTH, LIFE_GROWTH } from '../../data/enemies.js';
import { LEAGUES, MIN_START_DIST } from '../../data/leagues.js';
import { HOSTILE } from '../../data/skins.js';
import { addFx, explode } from '../../fx/effects.js';
import { hitEnemy, hurtPlayer } from '../combat.js';
import { openPointNear } from '../world.js';
import { addProp, begin, finish, killProp, payout, playerNear, pressedF, rollType, secs, spawnMob, tracePath } from './common.js';

const D = LEAGUES.demolition;

export function init(g, m, rng) {
  const L = g.level;
  const ok = (x, y) => Math.hypot(x - L.start.x, y - L.start.y) >= MIN_START_DIST;
  const path = tracePath(L, m.x, m.y, D.chain * D.spacing, rng, ok);
  const spots = path.filter((_, i) => i > 0 && i % D.spacing === 0);
  if (!spots.length) spots.push({ x: m.x, y: m.y });
  m.plunger = addProp(g, m, { kind: 'charge', x: m.x, y: m.y, r: 0, color: D.color, active: true, label: D.prompt });
  m.charges = spots.map((s, i) => addProp(g, m, { kind: 'charge', x: s.x, y: s.y, r: 0, color: D.color, active: false, progress: 0, label: `${i + 1}` }));
  m.chests = [];
  m.next = 0; m.fuse = 0; m.unearthed = 0; m.opened = 0; m.phaseT = 0;
  m.last = spots[spots.length - 1];
}

function arm(g, m, delay) {
  const c = m.charges[m.next];
  m.fuse = delay;
  m.fuseMax = delay;
  c.active = true;
  c.r = D.blastR;
  m.ax = c.x; m.ay = c.y;
  addFx(g, { kind: 'tele', dur: delay, x: c.x, y: c.y, r: D.blastR, color: HOSTILE.primary });
  const from = m.next > 0 ? m.charges[m.next - 1] : m.plunger;
  addFx(g, { kind: 'line', dur: delay, x: from.x, y: from.y, x1: c.x, y1: c.y, width: 4, color: D.color });
}

function blast(g, m, i) {
  const c = m.charges[i], p = g.player;
  explode(g, c.x, c.y, D.blastR, HOSTILE, 1.1);
  sfx('boom');
  if (Math.hypot(p.x - c.x, p.y - c.y) < D.blastR + p.r * 0.5) hurtPlayer(g, D.blastDmg * DMG_GROWTH ** (g.depth - 1), 'fire', 'spell');
  const dmg = D.blastHit * LIFE_GROWTH ** (g.depth - 1);
  for (const e of g.enemies) {
    if (e.dead || Math.hypot(e.x - c.x, e.y - c.y) > D.blastR + e.r) continue;
    hitEnemy(g, e, { phys: 0, fire: dmg, lightning: 0, total: dmg, crit: false }, { quiet: true });
  }
  c.active = false; c.r = 0; c.label = '';
  c.dead = true;
  const last = i === m.charges.length - 1;
  const n = Math.round(rand(D.mobsMin, D.mobsMax)) + (last ? 2 : 0);
  for (let k = 0; k < n; k++) {
    const rarity = last && k === 0 ? 'rare' : Math.random() < 0.12 ? 'magic' : 'normal';
    spawnMob(g, m, rollType(g, D.pool), c.x + rand(-60, 60), c.y + rand(-60, 60), rarity);
  }
  if (last || Math.random() < D.chestChance) {
    const spot = openPointNear(g.level, c.x + rand(-34, 34), c.y + rand(-34, 34)) || c;
    m.chests.push(addProp(g, m, { kind: 'chest', x: spot.x, y: spot.y, r: 0, color: D.color, active: true, label: '[F] Pry open' }));
    m.unearthed++;
  }
}

function pry(g, m, chest) {
  payout(g, m, chest.x, chest.y, 0.5, { mult: 0.4, label: 'cache' });
  m.chests = m.chests.filter(c => c !== chest);
  killProp(m, chest);
  m.opened++;
  m.lastOpen = { x: chest.x, y: chest.y };
}

function settle(g, m) {
  if (m.opened === 0) {
    finish(g, m, 'failed', t('{name} — the dust settles over the caches.', { name: t(D.name) }));
    return;
  }
  const score = m.opened / Math.max(1, m.unearthed);
  payout(g, m, m.lastOpen.x, m.lastOpen.y, score, { mult: 0.6 + (score >= 1 ? 0.4 : 0) });
  finish(g, m, 'done', t('{name} — {opened} of {total} caches salvaged.', { name: t(D.name), opened: m.opened, total: m.unearthed }));
}

export function update(g, m, dt) {
  if (m.hud.state === 'idle') {
    if (playerNear(g, m.x, m.y, D.useR) && pressedF()) {
      begin(g, m, t('{name} — the first pyre catches. Stand clear of the bursts!', { name: t(D.name) }));
      m.plunger.active = false; m.plunger.label = '';
      arm(g, m, D.fuseFirst);
    }
    return;
  }
  m.t += dt;
  const total = m.charges.length;
  if (m.next < total) {
    m.fuse -= dt;
    m.charges[m.next].progress = 1 - Math.max(0, m.fuse / m.fuseMax);
    if (m.fuse <= 0) {
      blast(g, m, m.next);
      m.next++;
      if (m.next < total) arm(g, m, D.fuseGap);
      else { m.phaseT = D.salvageTime; g.toasts.push(t('The line is spent. Salvage the caches before they crumble.')); }
    }
  } else m.phaseT -= dt;

  for (const chest of [...m.chests]) {
    if (playerNear(g, chest.x, chest.y, D.chestTouch) || (playerNear(g, chest.x, chest.y, D.chestUse) && pressedF())) pry(g, m, chest);
    else if (m.next >= total) chest.label = t('[F] Pry open · {time}', { time: secs(m.phaseT) });
  }
  m.hud.progress = (m.next / total) * 0.5 + (m.unearthed ? (m.opened / m.unearthed) * 0.5 : 0);
  m.hud.hint = m.next < total ? t('Pyres {n}/{total}', { n: m.next, total })
    : t('Caches {n}/{total} · {time}', { n: m.opened, total: m.unearthed, time: secs(m.phaseT) });
  if (m.next >= total && (m.chests.length === 0 || m.phaseT <= 0)) settle(g, m);
}
