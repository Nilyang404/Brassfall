// Player movement, dash, flasks, regeneration, loot pickup.
import { input } from '../core/input.js';
import { sfx } from '../core/audio.js';
import { t } from '../core/i18n.js';
import { itemDisplayName } from '../systems/names.js';
import { addFx, skinOf } from '../fx/effects.js';
import { burst } from '../fx/particles.js';
import { moveCircle } from './world.js';
import { CURRENCY, addCurrency, isCurrency } from '../data/currency.js';
import { recompute } from './state.js';
import { canEquipInto, settleOffhand } from '../systems/equipRules.js';
import { updateCasting } from './skills.js';
import { refreshConditions } from './conditions.js';
import { updateVitals } from './combat.js';
import { passesFilter } from '../systems/lootFilter.js';

const CAST_MOVE = 0.78; // movement speed kept while a skill is firing
const CHILLED_MOVE = 0.75; // movement speed kept while Chilled by a cold attack
const FLASK_BURST = 0.15; // share of maximum healed the instant a flask is drunk
const DASH_SPEED = 1300, DASH_TIME = 0.16, DASH_CD = 1.6;
const flaskEffect = s => (s.flask ? s.flask.effect : 1);

export function updatePlayer(g, dt) {
  const p = g.player, s = p.sheet, L = g.level;
  if (p.dead) return;
  const k = input.keys;
  let mx = (k.has('d') ? 1 : 0) - (k.has('a') ? 1 : 0);
  let my = (k.has('s') ? 1 : 0) - (k.has('w') ? 1 : 0);
  const len = Math.hypot(mx, my);
  if (len) { mx /= len; my /= len; }
  p.moving = len > 0;
  p.ang = Math.atan2(g.mouseW.y - p.y, g.mouseW.x - p.x);
  p.dashCd -= dt; p.iframes -= dt;
  p.chillT = Math.max(0, (p.chillT || 0) - dt);

  if (input.pressed.has(' ') && p.dashCd <= 0 && !p.dash) {
    const dx = len ? mx : Math.cos(p.ang), dy = len ? my : Math.sin(p.ang);
    p.dash = { t: DASH_TIME, x: dx, y: dy };
    p.lockT = 0; p.buffer = null; // dodging interrupts whatever you were doing
    p.dashCd = DASH_CD / s.cdr;
    p.iframes = DASH_TIME + 0.12;
    sfx('dash');
  }

  if (p.dash) {
    const dashSpeed = p.dash.speed || DASH_SPEED;
    moveCircle(L, p, p.dash.x * dashSpeed * dt, p.dash.y * dashSpeed * dt);
    p.dash.t -= dt;
    const skin = skinOf(p.skin);
    addFx(g, { kind: 'ghost', dur: 0.25, x: p.x, y: p.y, color: skin.primary });
    if (p.dash.t <= 0) {
      p.dash = null;
      addFx(g, { kind: 'ring', dur: 0.3, x: p.x, y: p.y, r0: 8, r1: 46, color: skin.primary, width: 3, style: skin.ring, rot: 0, spin: 5 });
      burst(g.ps, p.x, p.y, { n: 6, kind: 'spark', color: skin.primary, speed: [80, 260], life: [0.1, 0.3], size: [2, 4] });
    }
  } else if (len) {
    const speed = s.moveSpeed * (p.lockT > 0 ? CAST_MOVE : 1) * (p.channel ? (p.channelMove ?? 0.85) : 1) * (p.chillT > 0 ? CHILLED_MOVE : 1);
    moveCircle(L, p, mx * speed * dt, my * speed * dt);
    p.walk += dt * speed * 0.06;
  }

  // flasks
  const f = p.flasks;
  if (input.pressed.has('1')) {
    if (f.life > 0 && p.life < s.maxLife) { f.life--; p.healT = 1.2; p.life = Math.min(s.maxLife, p.life + s.maxLife * FLASK_BURST * flaskEffect(s)); sfx('flask'); } else sfx('deny');
  }
  if (input.pressed.has('2')) {
    if (f.mana > 0 && p.mana < p.manaCap) { f.mana--; p.manaT = 1; p.mana = Math.min(p.manaCap, p.mana + s.maxMana * FLASK_BURST * flaskEffect(s)); sfx('flask'); } else sfx('deny');
  }
  if (p.healT > 0) { p.healT -= dt; p.life += s.maxLife * 0.3 * flaskEffect(s) * dt; }
  if (p.manaT > 0) { p.manaT -= dt; p.mana += s.maxMana * 0.6 * flaskEffect(s) * dt; }
  p.life = Math.min(s.maxLife, p.life + s.lifeRegen * dt);
  p.mana = Math.min(p.manaCap, p.mana + s.manaRegen * dt);

  updateVitals(g, dt);
  if (p.dead) return;
  updateCasting(g, dt);
  refreshConditions(g, dt);
}

/** Add an item to the bag, auto-equipping into an empty slot. Returns false if full. */
export function giveItem(g, item) {
  const p = g.player;
  const target = item.slot === 'ring' ? (!p.equip.ring1 ? 'ring1' : !p.equip.ring2 ? 'ring2' : null)
    : (!p.equip[item.slot] ? item.slot : null);
  // equip rules: an offhand must suit the weapon; a new weapon may push a clashing offhand to the bag
  const next = target && canEquipInto(p.equip, target, item) ? settleOffhand({ inv: p.inv, equip: { ...p.equip, [target]: item } }) : null;
  if (next) {
    p.equip = next.equip; p.inv = next.inv;
    recompute(p);
    g.toasts.push(t('Equipped {item}', { item: itemDisplayName(item) }));
    g.dirty = true;
    return true;
  }
  const idx = p.inv.indexOf(null);
  if (idx < 0) return false;
  p.inv = p.inv.map((it, i) => (i === idx ? item : it));
  g.dirty = true;
  return true;
}

const MANUAL_REACH = 90;

/** Mark each ground item as filtered or not; recomputed only when the filter or gear changes. */
function applyFilter(g) {
  const p = g.player, key = p.filterSeq * 1e6 + p.sheetSeq;
  for (const l of g.loot) {
    if (!l.item || l.fkey === key) continue;
    l.fkey = key;
    l.hidden = !passesFilter(l.item, p.filter, p.equip);
  }
}

/** F picks up the nearest item that is not collected automatically (filtered or dropped by hand). */
function takeByHand(g) {
  const p = g.player;
  let best = -1, bd = MANUAL_REACH;
  g.loot.forEach((l, i) => {
    if (!l.item || !(l.hidden || l.manual) || l.t < 0.35) return;
    const d = Math.hypot(p.x - l.x, p.y - l.y);
    if (d < bd) { bd = d; best = i; }
  });
  if (best < 0) return;
  if (giveItem(g, g.loot[best].item)) { g.loot.splice(best, 1); sfx('pickup'); }
  else { sfx('deny'); g.toasts.push(t('Inventory full')); }
}

export function updateLoot(g, dt) {
  const p = g.player;
  applyFilter(g);
  if (!p.dead && input.pressed.has('f')) takeByHand(g);
  for (let i = g.loot.length - 1; i >= 0; i--) {
    const l = g.loot[i];
    l.t += dt;
    l.near = !!l.item && (l.hidden || l.manual) && Math.hypot(p.x - l.x, p.y - l.y) < MANUAL_REACH;
    if (l.item && (l.hidden || l.manual)) continue;
    if (p.dead || l.t < 0.5 || Math.hypot(p.x - l.x, p.y - l.y) > 54) continue;
    if (l.currency) {
      const { id, count } = l.currency;
      p.currency = addCurrency(p.currency, { [id]: count });
      g.loot.splice(i, 1);
      g.dirty = true;
      sfx('currency');
      if (isCurrency(id) && CURRENCY[id].league) g.toasts.push(t('{name} ×{count}', { name: t(CURRENCY[id].name), count }));
    } else if (!l.item) {
      g.loot.splice(i, 1); // malformed entry: nothing to pick up
    } else if (giveItem(g, l.item)) {
      g.loot.splice(i, 1);
      sfx('pickup');
    } else if (g.fullT <= 0) {
      g.fullT = 2;
      g.toasts.push(t('Inventory full — open [C] to scrap or stash items'));
    }
  }
  g.fullT -= dt;
}
