// The Hour of Kronos: turning his glass freezes the room and reveals an army locked in
// stone. Crack as many shells as you can before time resumes, then fight what you freed.
import { TAU } from '../../core/util.js';
import { sfx } from '../../core/audio.js';
import { t } from '../../core/i18n.js';
import { LEAGUES } from '../../data/leagues.js';
import { addFx, floatText, shake } from '../../fx/effects.js';
import { addProp, banish, begin, finish, liveMobs, payout, playerNear, pressedF, ringSpot, rollType, secs, spawnMob } from './common.js';

const D = LEAGUES.stasis;

export function init(g, m) {
  m.phase = 'idle';
  m.phaseT = 0;
  m.total = 0; m.freed = 0; m.slain = 0;
  m.held = [];
  m.onEnd = thaw;
  m.clock = addProp(g, m, { kind: 'monolith', x: m.x, y: m.y, r: 0, color: D.color, active: false, progress: 0, label: D.prompt });
}

/** Release every bystander the stopped hour was holding. */
function thaw(g, m) {
  for (const e of m.held) if (!e.dead) { e.frozen = false; e.kx = 0; e.ky = 0; }
  m.held = [];
}

function start(g, m) {
  begin(g, m, t('{name} — time stops. Break the statues free before it resumes!', { name: t(D.name) }));
  m.phase = 'still';
  m.phaseT = D.stillTime;
  m.clock.active = true;
  m.clock.r = D.fieldR * 0.5;
  for (const e of g.enemies) {
    if (e.dead || e.league || e.frozen || e.def.ai === 'boss') continue;
    if (Math.hypot(e.x - m.x, e.y - m.y) > D.fieldR) continue;
    e.frozen = true;
    m.held.push(e);
  }
  g.eproj = g.eproj.filter(b => Math.hypot(b.x - m.x, b.y - m.y) > D.fieldR);
  const n = Math.min(D.statuesMax, Math.round(D.statues + g.depth * D.statuesPerDepth));
  for (let i = 0; i < n; i++) {
    const ring = i % 3;
    const spot = ringSpot(g, m.x, m.y, 95 + ring * 62, (i / n) * TAU * 3 + ring * 0.4);
    const rarity = i === 0 ? 'rare' : i % 5 === 2 ? 'magic' : 'normal';
    const e = spawnMob(g, m, rollType(g, D.pool), spot.x, spot.y, rarity, { quiet: true });
    if (!e) continue;
    e.frozen = true;
    e.statue = true;
    e.shell = e.maxLife * D.shellFrac;
    m.total++;
  }
  sfx('zap');
}

function crack(g, m, e) {
  e.freed = true;
  e.invuln = true;
  e.tint = D.freedTint;
  m.freed++;
  floatText(g, e.x, e.y - e.r - 10, t('FREED'), D.freedTint, 14);
  addFx(g, { kind: 'ring', dur: 0.35, x: e.x, y: e.y, r0: 6, r1: e.r * 3, color: D.freedTint, width: 3, style: 'jag', rot: 0, spin: 3 });
  sfx('thump');
}

function resume(g, m) {
  thaw(g, m);
  for (const e of m.mobs) {
    if (e.dead) continue;
    if (!e.freed) { banish(g, e); continue; }
    e.frozen = false; e.invuln = false;
    e.life = e.maxLife;
    e.kx = 0; e.ky = 0;
    e.awake = true;
  }
  addFx(g, { kind: 'ring', dur: 0.7, x: m.x, y: m.y, r0: 20, r1: D.fieldR, color: D.color, width: 6, style: 'rosette', rot: 0, spin: -2 });
  shake(g, 0.4);
  sfx('boom');
  if (m.freed === 0) {
    finish(g, m, 'failed', t('{name} — the hour passes and nothing stirs.', { name: t(D.name) }));
    return;
  }
  m.phase = 'fight';
  m.phaseT = D.fightTime;
  m.clock.r = 0;
  g.toasts.push(t('Time resumes — {n} freed. Finish them!', { n: m.freed }));
}

function settle(g, m) {
  const score = m.total ? m.slain / m.total : 0;
  payout(g, m, m.x, m.y, Math.max(0.1, score));
  finish(g, m, 'done', t('{name} — {slain} of {total} claimed from the stopped hour.', { name: t(D.name), slain: m.slain, total: m.total }));
}

export function update(g, m, dt) {
  if (m.hud.state === 'idle') {
    if (playerNear(g, m.x, m.y, D.useR) && pressedF()) start(g, m);
    return;
  }
  m.t += dt;
  m.phaseT -= dt;
  const alive = liveMobs(m);
  if (m.phase === 'still') {
    for (const e of m.mobs) {
      if (!e.dead && !e.freed && e.life <= e.maxLife - e.shell) crack(g, m, e);
    }
    m.hud.progress = m.total ? m.freed / m.total : 0;
    m.hud.hint = t('Freed {n}/{total}', { n: m.freed, total: m.total });
    m.clock.progress = Math.max(0, m.phaseT / D.stillTime);
    m.clock.label = t('{time} · freed {n}/{total}', { time: secs(m.phaseT), n: m.freed, total: m.total });
    if (m.phaseT <= 0 || (m.total > 0 && m.freed >= m.total)) resume(g, m);
  } else {
    m.hud.progress = m.total ? m.slain / m.total : 0;
    m.hud.hint = t('Slain {n}/{total}', { n: m.slain, total: m.freed });
    m.clock.label = t('{alive} left · {time}', { alive, time: secs(m.phaseT) });
    if (alive === 0 || m.phaseT <= 0) settle(g, m);
  }
}

export function onKill(g, m, e) {
  if (!e.statue || !m.mobs.includes(e)) return;
  if (!e.freed) m.freed++; // shattered outright while still in stone
  m.slain++;
}
