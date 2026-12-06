// The Proving Spire: stand in the circle and survive escalating waves. After each wave,
// press F to stake the pot on the next one or walk out to claim it. Dying, running out of
// time or leaving mid-wave forfeits everything.
import { TAU } from '../../core/util.js';
import { sfx } from '../../core/audio.js';
import { t } from '../../core/i18n.js';
import { LEAGUES } from '../../data/leagues.js';
import { addFx, floatText, shake } from '../../fx/effects.js';
import { addProp, begin, finish, liveMobs, payout, playerNear, pressedF, ringSpot, rollType, secs, spawnMob } from './common.js';

const D = LEAGUES.gauntlet;

export function init(g, m) {
  m.phase = 'idle';
  m.phaseT = 0;
  m.wave = 0; m.cleared = 0; m.out = 0; m.armed = false;
  m.spire = addProp(g, m, { kind: 'obelisk', x: m.x, y: m.y, r: D.radius, color: D.color, active: false, progress: 0, label: D.prompt });
}

function startWave(g, m) {
  m.wave++;
  m.phase = 'wave';
  m.phaseT = D.waveTime;
  m.out = 0;
  const n = m.wave - 1;
  const count = Math.min(D.countMax, D.base + D.perWave * n + Math.floor(g.depth / 2));
  for (let i = 0; i < count; i++) {
    const spot = ringSpot(g, m.x, m.y, D.radius * 0.85, (i / count) * TAU + n);
    const rarity = n >= 2 && i === 0 ? 'rare' : n >= 1 && i % 4 === 1 ? 'magic' : 'normal';
    const e = spawnMob(g, m, rollType(g, D.pool), spot.x, spot.y, rarity);
    if (e) e.life = e.maxLife = e.life * (1 + D.lifePerWave * n);
  }
  addFx(g, { kind: 'ring', dur: 0.6, x: m.x, y: m.y, r0: D.radius, r1: 30, color: D.color, width: 5, style: 'star', rot: 0, spin: 2 });
  floatText(g, m.x, m.y - 60, t('WAVE {n}', { n: m.wave }), D.color, 22);
  sfx('thump');
}

function cashOut(g, m) {
  const score = m.cleared / D.maxWaves;
  payout(g, m, m.x, m.y, score);
  const full = m.cleared >= D.maxWaves;
  const source = full ? '{name} conquered — every wave broken.'
    : m.cleared === 1 ? '{name} — you claim the pot after {n} wave.' : '{name} — you claim the pot after {n} waves.';
  finish(g, m, 'done', t(source, { name: t(D.name), n: m.cleared }));
}

/** `source` is the English failure toast, with the league at {name}. */
function forfeit(g, m, source) {
  addFx(g, { kind: 'flash', dur: 0.4, x: m.x, y: m.y, r: 240, color: '#ff4030' });
  shake(g, 0.3);
  finish(g, m, 'failed', t(source, { name: t(D.name) }));
}

function wave(g, m, dt, inside) {
  const alive = liveMobs(m);
  m.out = inside ? 0 : m.out + dt;
  m.spire.progress = Math.max(0, m.phaseT / D.waveTime);
  m.spire.label = inside ? t('Wave {n}/{max} · {alive} left · {time}', { n: m.wave, max: D.maxWaves, alive, time: secs(m.phaseT) })
    : t('Return to the circle! {time}', { time: secs(D.grace - m.out) });
  m.hud.hint = t('Wave {n}/{max} · {alive} left', { n: m.wave, max: D.maxWaves, alive });
  if (m.out > D.grace) { forfeit(g, m, '{name} — you left the circle. The pot is forfeit.'); return; }
  if (m.phaseT <= 0) { forfeit(g, m, '{name} — the sand ran out. The pot is forfeit.'); return; }
  if (alive > 0) return;
  m.cleared = m.wave;
  m.hud.progress = m.cleared / D.maxWaves;
  sfx('league_win');
  if (m.cleared >= D.maxWaves) { cashOut(g, m); return; }
  m.phase = 'choice';
  m.phaseT = D.choiceTime;
  m.armed = false;
  g.toasts.push(t('Wave {n} broken. [F] to stake it on the next — or walk out with the pot.', { n: m.cleared }));
}

function choice(g, m, inside) {
  if (inside) m.armed = true;
  m.spire.progress = m.cleared / D.maxWaves;
  m.spire.label = t('[F] Wave {next} — or step out to claim {n}/{max} · {time}', { next: m.cleared + 1, n: m.cleared, max: D.maxWaves, time: secs(m.phaseT) });
  m.hud.hint = t('Pot {n}/{max} — [F] continue or walk out', { n: m.cleared, max: D.maxWaves });
  if (inside && pressedF()) startWave(g, m);
  else if ((m.armed && !inside) || m.phaseT <= 0) cashOut(g, m);
}

export function update(g, m, dt) {
  if (m.hud.state === 'idle') {
    if (playerNear(g, m.x, m.y, D.useR) && pressedF()) {
      begin(g, m, t('{name} — hold the circle. Leave mid-wave and lose it all.', { name: t(D.name) }));
      m.spire.active = true;
      startWave(g, m);
    }
    return;
  }
  m.t += dt;
  m.phaseT -= dt;
  const inside = playerNear(g, m.x, m.y, D.radius);
  if (m.phase === 'wave') wave(g, m, dt, inside);
  else choice(g, m, inside);
}
