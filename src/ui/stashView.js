// Stash column: four tabs of 48 cells.
import { STASH_SIZE, STASH_TAB_NAMES, sortStashTab, stashToBag } from '../systems/inventory.js';
import { h, withTip } from './dom.js';
import { icon, itemTip } from './itemTip.js';

export function renderStash(ctx) {
  const { p, ui } = ctx;
  const tab = ui.stashTab;
  const list = p.stash[tab];

  const cell = (item, idx) => {
    const loc = { area: 'stash', tab, idx };
    if (!item) return h('div', { class: 'cell empty', ...ctx.dropOn(loc) });
    const el = h('div', {
      ...ctx.dropOn(loc), ...ctx.drag(loc),
      class: `cell ${item.rarity}`,
      onclick: () => ctx.act(stashToBag(p, tab, idx), 'ui'),
      oncontextmenu: ev => ev.preventDefault(),
    }, icon(item.slot));
    return withTip(el, () => [itemTip(item, 'Click to take into your bag')]);
  };

  return h('div', { class: 'stash-col' },
    h('h3', {}, 'Stash'),
    h('div', { class: 'tabs small' },
      STASH_TAB_NAMES.map((name, t) => h('button', {
        class: `tab${t === tab ? ' on' : ''}`, onclick: () => ctx.setStashTab(t),
      }, name, h('small', {}, `${p.stash[t].filter(Boolean).length}/${STASH_SIZE}`))),
      h('button', { class: 'btn', onclick: () => ctx.act(sortStashTab(p, tab), 'ui') }, 'Sort')),
    h('div', { class: 'stash' }, list.map(cell)),
    h('div', { class: 'hint' }, 'While this tab is open, clicking a bag item stores it here and clicking a stashed item takes it back. From any tab, Shift-click a bag item to stash it.'));
}
