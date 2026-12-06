// Loot filter tab: choose what is picked up automatically.
import { ITEM_SLOTS } from '../systems/loot.js';
import { FILTER_RARITIES, describeFilter, filterReason } from '../systems/lootFilter.js';
import { h } from './dom.js';
import { itemIcon } from './icons.js';

const RARITY_LABEL = { normal: 'Everything', magic: 'Magic or better', rare: 'Rare or better', unique: 'Uniques only' };

export function renderFilter(ctx) {
  const { p, g } = ctx;
  const f = p.filter;
  const onGround = g.loot.filter(l => l.item);
  const held = onGround.filter(l => filterReason(l.item, f, p.equip)).length;

  const rarity = id => h('button', {
    class: `btn frar ${id}${f.minRarity === id ? ' on' : ''}`, onclick: () => ctx.setFilter({ minRarity: id }),
  }, RARITY_LABEL[id]);

  const slot = id => {
    const hidden = f.hideSlots.includes(id);
    return h('button', {
      class: `fslot${hidden ? ' off' : ''}`, title: hidden ? `${id}: ignored` : `${id}: picked up`,
      onclick: () => ctx.setFilter({ hideSlots: hidden ? f.hideSlots.filter(s => s !== id) : [...f.hideSlots, id] }),
    }, itemIcon(id), h('span', {}, id));
  };

  return h('div', { class: 'filter-col' },
    h('h3', {}, 'Loot filter'),
    h('div', { class: 'fsummary' }, describeFilter(f)),
    h('h3', {}, 'Minimum rarity'),
    h('div', { class: 'frow' }, FILTER_RARITIES.map(rarity)),
    h('h3', {}, 'Item types'),
    h('div', { class: 'fslots' }, ITEM_SLOTS.map(slot)),
    h('h3', {}, 'Upgrades'),
    h('button', { class: `toggle${f.upgradesOnly ? ' on' : ''}`, onclick: () => ctx.setFilter({ upgradesOnly: !f.upgradesOnly }) },
      h('b', {}, `${f.upgradesOnly ? '◉' : '○'} Only likely upgrades`),
      h('span', {}, 'Skip items that score no better than what you are wearing in that slot.')),
    h('div', { class: 'hint' },
      `${onGround.length ? `${held} of ${onGround.length} items on the ground here are filtered out. ` : ''}Filtered items lie dimmed where they fell — stand next to one and press F to take it anyway. Uniques and currency are always picked up.`),
    h('button', { class: 'btn', onclick: () => ctx.setFilter({ minRarity: 'normal', hideSlots: [], upgradesOnly: false }) }, 'Reset filter'));
}
