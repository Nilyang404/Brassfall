// Loot filter tab: choose what is picked up automatically.
import { ITEM_SLOTS } from '../systems/loot.js';
import { FAMILY_IDS, FILTER_CLASSES, FILTER_RARITIES, describeFilter, filterReason } from '../systems/lootFilter.js';
import { t } from '../core/i18n.js';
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
  }, t(RARITY_LABEL[id]));

  const slot = id => {
    const hidden = f.hideSlots.includes(id);
    return h('button', {
      class: `fslot${hidden ? ' off' : ''}`, title: hidden ? t('{slot}: ignored', { slot: t(id) }) : t('{slot}: picked up', { slot: t(id) }),
      onclick: () => ctx.setFilter({ hideSlots: hidden ? f.hideSlots.filter(s => s !== id) : [...f.hideSlots, id] }),
    }, itemIcon(id), h('span', {}, t(id)));
  };

  /** A toggle chip that hides one weapon class / offhand kind (`list` 'hideClasses') or defence family. */
  const chip = (list, id, label) => {
    const hidden = (f[list] || []).includes(id);
    return h('button', {
      class: `fchip${hidden ? ' off' : ''}`, title: hidden ? t('{slot}: ignored', { slot: label }) : t('{slot}: picked up', { slot: label }),
      onclick: () => ctx.setFilter({ [list]: hidden ? f[list].filter(s => s !== id) : [...(f[list] || []), id] }),
    }, label);
  };

  return h('div', { class: 'filter-col' },
    h('h3', {}, t('Loot filter')),
    h('div', { class: 'fsummary' }, describeFilter(f)),
    h('h3', {}, t('Minimum rarity')),
    h('div', { class: 'frow' }, FILTER_RARITIES.map(rarity)),
    h('h3', {}, t('Item types')),
    h('div', { class: 'fslots' }, ITEM_SLOTS.map(slot)),
    h('h3', {}, t('Weapon and offhand kinds')),
    h('div', { class: 'fchips' }, FILTER_CLASSES.map(id => chip('hideClasses', id, t(`class|${id}`)))),
    h('h3', {}, t('Armour defences')),
    h('div', { class: 'fchips' }, FAMILY_IDS.map(id => chip('hideFamilies', id, t(`family|${id}`)))),
    h('h3', {}, t('Upgrades')),
    h('button', { class: `toggle${f.upgradesOnly ? ' on' : ''}`, onclick: () => ctx.setFilter({ upgradesOnly: !f.upgradesOnly }) },
      h('b', {}, `${f.upgradesOnly ? '◉' : '○'} ${t('Only likely upgrades')}`),
      h('span', {}, t('Skip items that score no better than what you are wearing in that slot.'))),
    h('div', { class: 'hint' },
      `${onGround.length ? t('{held} of {total} items on the ground here are filtered out. ', { held, total: onGround.length }) : ''}${t('Filtered items lie dimmed where they fell — stand next to one and press F to take it anyway. Uniques and currency are always picked up.')}`),
    h('button', { class: 'btn', onclick: () => ctx.setFilter({ minRarity: 'normal', hideSlots: [], hideClasses: [], hideFamilies: [], upgradesOnly: false }) }, t('Reset filter')));
}
