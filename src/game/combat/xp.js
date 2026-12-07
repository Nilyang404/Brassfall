// Experience and levelling up.
import { sfx } from '../../core/audio.js';
import { t } from '../../core/i18n.js';
import { xpToNext } from '../../systems/damage.js';
import { addFx, floatText, skinOf } from '../../fx/effects.js';
import { recompute } from '../state.js';

export function gainXp(g, amount) {
  const p = g.player;
  p.xp += amount;
  let leveled = false;
  while (p.xp >= xpToNext(p.level)) {
    p.xp -= xpToNext(p.level);
    p.level++;
    leveled = true;
  }
  if (!leveled) return;
  recompute(p);
  if (!p.dead) { p.life = p.sheet.maxLife; p.mana = p.manaCap; }
  const skin = skinOf(p.skin);
  addFx(g, { kind: 'ring', dur: 0.8, x: p.x, y: p.y, r0: 20, r1: 260, color: skin.accent, width: 6, style: skin.ring, rot: 0, spin: 1.5 });
  addFx(g, { kind: 'flash', dur: 0.5, x: p.x, y: p.y, r: 200, color: skin.accent });
  floatText(g, p.x, p.y - 40, t('LEVEL {n}', { n: p.level }), '#fff2b3', 24);
  sfx('levelup');
  g.toasts.push(t('Level {n} — passive point gained [P]', { n: p.level }));
  g.dirty = true;
}
