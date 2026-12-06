// Character panel: equipment and bag, with tabs for attributes, the stash and the crafting bench.
import { sfx } from '../core/audio.js';
import { CURRENCY, isCurrency } from '../data/currency.js';
import {
  bagToStash, craftAt, craftBlockerAt, describeGains, equipFromBag, equipTarget, moveItem, scrapBag, scrapOne, sortBag, takeItem, unequipToBag,
} from '../systems/inventory.js';
import { sanitizeFilter } from '../systems/lootFilter.js';
import { dropByHand } from '../game/drops.js';
import { renderFilter } from './filterView.js';
import { itemScore } from '../systems/loot.js';
import { equipSlotOf, recompute } from '../game/state.js';
import { t } from '../core/i18n.js';
import { itemDisplayName } from '../systems/names.js';
import { h, hideTip, withTip } from './dom.js';
import { compareTip, icon, itemTip } from './itemTip.js';
import { renderBench, renderLedger } from './benchView.js';
import { renderStash } from './stashView.js';

export { itemTip };

const EQUIP_LAYOUT = [null, 'helm', 'amulet', 'weapon', 'body', 'gloves', 'ring1', 'boots', 'ring2'];
const TABS = [['char', 'Attributes'], ['stash', 'Stash'], ['bench', 'Crafting'], ['filter', 'Loot filter']];
const SCRAP_RARITIES = ['normal', 'magic', 'rare'];

// View state survives re-renders and reopening the panel; it is never saved.
const ui = { tab: 'char', stashTab: 0, held: null, armed: null, msg: null, drag: null };

// Dropping a dragged item anywhere outside the panel throws it on the ground. The window
// listeners are installed once; `discard` always points at the latest render's handler.
let discard = null, discardInstalled = false;
// The drop hint is drawn by CSS (body.dragging-item::after); its text rides along as a data attribute.
function setDragging(on) {
  if (typeof document === 'undefined' || !document.body) return;
  document.body.setAttribute('data-drag-hint', t('Drop outside the panel to throw the item on the ground'));
  document.body.classList.toggle('dragging-item', on);
}
function installDiscard(root) {
  if (discardInstalled || typeof window === 'undefined' || !window.addEventListener) return;
  discardInstalled = true;
  const outside = ev => ui.drag && !(root.contains && root.contains(ev.target));
  window.addEventListener('dragover', ev => { if (outside(ev)) ev.preventDefault(); });
  window.addEventListener('drop', ev => { if (outside(ev) && discard) { ev.preventDefault(); discard(); } });
}

const pct = v => `${Math.round(v)}%`;

function statRows(p) {
  const s = p.sheet;
  return [
    ['Life', s.maxLife], ['Mana', `${p.manaCap} / ${s.maxMana}`],
    ['Life regen', `${s.lifeRegen.toFixed(1)}/s`], ['Mana regen', `${s.manaRegen.toFixed(1)}/s`],
    ['Armour', Math.round(s.armour)], ['Elemental resist', pct(s.allRes)],
    ['Movement speed', Math.round(s.moveSpeed)], ['Skill speed', pct(s.speed * 100)],
    ['Crit chance', `${s.critChance.toFixed(1)}%`], ['Crit multiplier', pct(s.critMulti * 100)],
    ['Skill damage (more)', pct(s.damageMore * 100)],
    ['Physical damage', `+${pct(s.inc.phys)}`], ['Fire damage', `+${pct(s.inc.fire)}`], ['Lightning damage', `+${pct(s.inc.lightning)}`],
    ['Extra projectiles', `+${s.projectiles}`], ['Extra chains', `+${s.chain}`], ['Area of effect', pct(s.area * 100)],
    ['Herald damage', `+${pct(s.heraldInc)} × ${s.heraldMore.toFixed(2)}`], ['Item rarity', `+${pct(s.rarity)}`],
  ];
}

const HINTS = {
  char: 'Click a bag item to equip it, Shift-click to stash it, right-click to scrap it. ▲ marks a likely upgrade; hover to see exactly what would change.',
  stash: 'Click a bag item to store it in the open stash tab, Shift-click to equip it, right-click to scrap it.',
  bench: 'With a currency held, click an item to use it. Green items accept it; dimmed ones do not, and their tooltip says why.',
  filter: 'The filter decides what you pick up by walking over it. Nothing is destroyed: filtered items stay on the ground, dimmed.',
};
const DRAG_HINT = ' Drag items to rearrange, equip or stash them; drag one out of the panel to drop it on the ground.';

export function renderCharPanel(root, g, close) {
  const p = g.player;
  if (ui.held && !(isCurrency(ui.held) && p.currency[ui.held] >= 1)) ui.held = null;
  const crafting = ui.tab === 'bench' && !!ui.held;

  const rerender = () => { hideTip(); renderCharPanel(root, g, close); };
  const refresh = () => { recompute(p); g.dirty = true; rerender(); };
  const say = (text, kind = 'ok') => { ui.msg = text ? { text, kind } : null; };

  /** Apply the result of an inventory operation: assign its patch or report why it failed. */
  const act = (res, sound, okText) => {
    ui.armed = null;
    if (res.ok) {
      Object.assign(p, res.patch);
      say(okText || res.note || null);
      sfx(sound);
    } else {
      say(res.reason, 'bad');
      sfx('deny');
    }
    refresh();
    return res.ok;
  };
  // drag and drop: any cell is a target; cells holding an item are also sources
  const endDrag = () => { ui.drag = null; setDragging(false); };
  const drag = loc => (crafting ? {} : {
    draggable: 'true',
    ondragstart: ev => { ui.drag = loc; if (ev.dataTransfer) { ev.dataTransfer.effectAllowed = 'move'; ev.dataTransfer.setData('text/plain', 'item'); } hideTip(); setDragging(true); },
    ondragend: endDrag,
  });
  const dropOn = loc => ({
    ondragover: ev => { if (ui.drag) { ev.preventDefault(); if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'move'; } },
    ondrop: ev => {
      if (!ui.drag) return;
      ev.preventDefault(); ev.stopPropagation();
      const from = ui.drag;
      endDrag();
      act(moveItem(p, from, loc), 'ui');
    },
  });
  discard = () => {
    const from = ui.drag;
    endDrag();
    const res = takeItem(p, from);
    if (res.ok) dropByHand(g, res.item);
    act(res, 'thump', res.ok ? t('Dropped {name} at your feet. Press F beside it to pick it back up.', { name: itemDisplayName(res.item) }) : null);
  };
  installDiscard(root);
  const setFilter = patch => { p.filter = sanitizeFilter({ ...p.filter, ...patch }); p.filterSeq++; g.dirty = true; sfx('ui'); rerender(); };

  const ctx = {
    p, g, ui, act, drag, dropOn, setFilter,
    hold: id => { ui.held = id; ui.armed = null; say(null); sfx('ui'); rerender(); },
    setStashTab: idx => { ui.stashTab = idx; sfx('ui'); rerender(); },
  };
  const setTab = tab => { ui.tab = tab; ui.armed = null; say(null); sfx('ui'); rerender(); };

  const craft = loc => act(craftAt(p, loc, ui.held), 'craft');
  const scrapText = res => {
    const gains = describeGains(res.gained || {}), one = res.count === 1;
    return gains
      ? t(one ? 'Scrapped {n} item: {gains}' : 'Scrapped {n} items: {gains}', { n: res.count, gains })
      : t(one ? 'Scrapped {n} item.' : 'Scrapped {n} items.', { n: res.count });
  };
  const scrap = idx => { const res = scrapOne(p, idx); act(res, 'thump', res.ok ? scrapText(res) : null); };
  const bulkScrap = rarity => {
    const n = p.inv.filter(it => it && it.rarity === rarity).length;
    if (!n) return;
    if (ui.armed !== rarity) { ui.armed = rarity; say(t(n === 1 ? 'Scrap all {n} {rarity} item in your bag? Click again to confirm.' : 'Scrap all {n} {rarity} items in your bag? Click again to confirm.', { n, rarity: t(rarity) }), 'warn'); sfx('ui'); rerender(); return; }
    const res = scrapBag(p, it => it.rarity === rarity);
    act(res, 'thump', res.ok ? scrapText(res) : null);
  };

  /** Class and tooltip heading for an item while a currency is held. */
  const craftState = loc => {
    if (!crafting) return null;
    const why = craftBlockerAt(p, loc, ui.held);
    return { cls: why ? ' cant' : ' can', heading: t('Click to use {name}', { name: t(CURRENCY[ui.held].name) }), warn: why };
  };

  const equipCell = slot => {
    if (!slot) return h('div', {});
    const item = p.equip[slot];
    const loc = { area: 'equip', slot };
    const cs = item && craftState(loc);
    const cell = h('div', {
      ...dropOn(loc), ...(item ? drag(loc) : {}),
      class: `cell ${item ? item.rarity : 'empty'}${cs ? cs.cls : ''}`,
      onclick: () => { if (!item) return; if (crafting) craft(loc); else act(unequipToBag(p, slot), 'ui'); },
      oncontextmenu: ev => { ev.preventDefault(); if (crafting) ctx.hold(null); },
    }, icon(equipSlotOf(slot)), !item && h('div', { class: 'lbl' }, t(equipSlotOf(slot))));
    return item ? withTip(cell, () => [itemTip(item, cs ? cs.heading : t('Equipped — click to unequip'), { warn: cs && cs.warn })]) : cell;
  };

  const bagCell = (item, idx) => {
    if (!item) return h('div', { class: 'cell empty', ...dropOn({ area: 'inv', idx }) });
    const loc = { area: 'inv', idx };
    const cs = craftState(loc);
    const target = equipTarget(p, item);
    const worn = item.slot === 'ring' ? [p.equip.ring1, p.equip.ring2].filter(Boolean) : [p.equip[item.slot]].filter(Boolean);
    const better = itemScore(item) > itemScore(p.equip[target]);
    const toStash = ev => ev.shiftKey !== (ui.tab === 'stash');
    const heading = cs ? cs.heading : t(ui.tab === 'stash' ? 'Click to stash · Shift-click to equip · right-click to scrap'
      : 'Click to equip · Shift-click to stash · right-click to scrap');
    const cell = h('div', {
      ...dropOn(loc), ...drag(loc),
      class: `cell ${item.rarity}${cs ? cs.cls : ''}`,
      onclick: ev => {
        if (crafting) craft(loc);
        else if (toStash(ev)) act(bagToStash(p, idx, ui.stashTab), 'ui');
        else act(equipFromBag(p, idx), 'pickup');
      },
      oncontextmenu: ev => { ev.preventDefault(); if (crafting) ctx.hold(null); else scrap(idx); },
    }, icon(item.slot), better && h('div', { class: 'up' }, '▲'),
    item.affixes.some(a => a.locked) && h('div', { class: 'frost' }, '◆'));
    return withTip(cell, () => [itemTip(item, heading, { warn: cs && cs.warn }), compareTip(p, item), ...worn.map(w => itemTip(w, t('Equipped')))]);
  };

  const scrapButton = rarity => {
    const n = p.inv.filter(it => it && it.rarity === rarity).length;
    return h('button', { class: `btn scrap ${rarity}${ui.armed === rarity ? ' armed' : ''}`, disabled: n < 1, onclick: () => bulkScrap(rarity) },
      ui.armed === rarity ? t('Confirm {n}', { n }) : `${t(rarity)} (${n})`);
  };

  const side = ui.tab === 'stash' ? renderStash(ctx) : ui.tab === 'bench' ? renderBench(ctx) : ui.tab === 'filter' ? renderFilter(ctx)
    : h('div', {}, h('h3', {}, t('Attributes')), h('div', { class: 'stats' }, statRows(p).map(([k, v]) => h('div', {}, h('span', {}, t(k)), h('span', {}, String(v))))));

  root.replaceChildren(
    h('button', { class: 'close', onclick: close }, '×'),
    h('h2', {}, t('CHARACTER'), h('small', {}, t('Level {n} Oathsworn', { n: p.level }))),
    h('div', { class: 'tabs' }, TABS.map(([id, label]) => h('button', { class: `tab${ui.tab === id ? ' on' : ''}`, onclick: () => setTab(id) }, t(label)))),
    h('div', { class: `status ${ui.msg ? ui.msg.kind : ''}` }, ui.msg ? ui.msg.text : ''),
    h('div', { class: `char-grid tab-${ui.tab}` },
      h('div', {}, h('h3', {}, t('Equipment')), h('div', { class: 'equip' }, EQUIP_LAYOUT.map(equipCell))),
      h('div', {}, h('h3', {}, t('Inventory'), h('small', {}, ` ${p.inv.filter(Boolean).length}/${p.inv.length}`)),
        h('div', { class: 'inv' }, p.inv.map(bagCell)),
        h('div', { class: 'inv-tools' },
          h('button', { class: 'btn', onclick: () => act(sortBag(p), 'ui') }, t('Sort')),
          h('span', {}, t('Scrap all:')), SCRAP_RARITIES.map(scrapButton)),
        h('div', { class: 'hint' }, `${t(HINTS[ui.tab])}${ui.tab === 'bench' ? '' : t(DRAG_HINT)}`)),
      side),
    renderLedger(p));
}
