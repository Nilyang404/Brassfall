// Crafting bench column and the compact currency ledger.
import { currencyIcon } from './icons.js';
import { BASIC_IDS, CURRENCY, LEAGUE_IDS } from '../data/currency.js';
import { t } from '../core/i18n.js';
import { h, withTip } from './dom.js';

const count = (p, id) => p.currency[id] || 0;

const currencyTip = (id, n) => () => [h('div', { class: 'tip' },
  h('div', { class: 'name', style: `color:${CURRENCY[id].color}` }, t(CURRENCY[id].name)),
  h('div', { class: 'base' }, t(CURRENCY[id].league ? 'League currency · you hold {n}' : 'Basic currency · you hold {n}', { n })),
  h('div', {}, t(CURRENCY[id].desc)))];

/** One-line wallet: every basic currency plus any league currency you own. */
export function renderLedger(p) {
  const ids = [...BASIC_IDS, ...LEAGUE_IDS.filter(id => count(p, id) > 0)];
  return h('div', { class: 'ledger' },
    h('span', { class: 'ledger-title' }, t('Currency')),
    ids.map(id => withTip(h('span', { class: `chip${count(p, id) ? '' : ' none'}` },
      currencyIcon(id), String(count(p, id))), currencyTip(id, count(p, id)))));
}

function currencyButton(ctx, id) {
  const { p, ui } = ctx;
  const n = count(p, id), held = ui.held === id;
  return h('button', {
    class: `cur${held ? ' held' : ''}`, disabled: n < 1, style: `--c:${CURRENCY[id].color}`,
    onclick: () => ctx.hold(held ? null : id),
  },
  currencyIcon(id), h('b', {}, t(CURRENCY[id].name)), h('em', {}, `×${n}`), h('span', {}, t(CURRENCY[id].desc)));
}

/** Bench column: pick up a currency here, then click an item in the bag or on the character. */
export function renderBench(ctx) {
  const { ui } = ctx;
  const held = ui.held && CURRENCY[ui.held];
  return h('div', { class: 'bench' },
    h('h3', {}, t('Crafting Bench')),
    h('div', { class: `bench-held${held ? ' on' : ''}` }, held
      ? t('Holding {name}. Click an item in your bag or on your character to use it. Right-click or click it again to put it down.', { name: t(held.name) })
      : t('Click a currency to pick it up, then click the item to work on.')),
    h('div', { class: 'cur-list' }, BASIC_IDS.map(id => currencyButton(ctx, id))),
    h('h3', {}, t('League Currency')),
    h('div', { class: 'cur-list' }, LEAGUE_IDS.map(id => currencyButton(ctx, id))));
}
