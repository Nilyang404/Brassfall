// Crafting bench column and the compact currency ledger.
import { currencyIcon } from './icons.js';
import { BASIC_IDS, CURRENCY, ESSENCE_IDS, LEAGUE_IDS, META_IDS, RESPEC_CURRENCY } from '../data/currency.js';
import { t } from '../core/i18n.js';
import { h, withTip } from './dom.js';

const count = (p, id) => p.currency[id] || 0;

const KIND_LABEL = {
  basic: 'Basic currency · you hold {n}', essence: 'Essence · you hold {n}', meta: 'Rare currency · you hold {n}',
  respec: 'Passive tree currency · you hold {n}', league: 'League currency · you hold {n}',
};

const currencyTip = (id, n) => () => [h('div', { class: 'tip' },
  h('div', { class: 'name', style: `color:${CURRENCY[id].color}` }, t(CURRENCY[id].name)),
  h('div', { class: 'base' }, t(KIND_LABEL[CURRENCY[id].kind] || KIND_LABEL.basic, { n })),
  h('div', {}, t(CURRENCY[id].desc)))];

/** One-line wallet: every basic currency plus anything else you own. */
export function renderLedger(p) {
  const rest = [...ESSENCE_IDS, ...META_IDS, RESPEC_CURRENCY, ...LEAGUE_IDS].filter(id => count(p, id) > 0);
  const ids = [...BASIC_IDS, ...rest];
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

/** A titled group of currency buttons; essences and rare currencies show only once owned. */
function group(ctx, label, ids, always) {
  const shown = always ? ids : ids.filter(id => count(ctx.p, id) > 0);
  return shown.length ? [h('h3', {}, t(label)), h('div', { class: 'cur-list' }, shown.map(id => currencyButton(ctx, id)))] : [];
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
    ...group(ctx, 'Essences', ESSENCE_IDS, false),
    ...group(ctx, 'Seals and the Styx', META_IDS, false),
    h('h3', {}, t('League Currency')),
    h('div', { class: 'cur-list' }, LEAGUE_IDS.map(id => currencyButton(ctx, id))));
}
