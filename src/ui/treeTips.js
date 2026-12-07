// Tooltips and the mastery picker of the passive-tree panel.
import { sourceLines } from '../data/text.js';
import { t } from '../core/i18n.js';
import { h } from './dom.js';

const KIND_LABEL = { start: 'Class start', small: 'Small', notable: 'Notable', keystone: 'Keystone' };
const REFUND_BLOCKED = {
  orphans: 'Refund blocked: other nodes depend on it',
  mastery: 'Refund blocked: clear the mastery first',
};

const modLines = mods => sourceLines(mods).map(l => h('div', { class: l.bad ? 'warn' : 'mod' }, l.text));
export const masteryName = cluster => t('{name} Mastery', { name: t(cluster.name) });

/** Plain text of a node for search: name, cluster and every modifier line (in the current locale). */
export function nodeSearchText(n) {
  return [t(n.name), t(n.theme), ...sourceLines(n.mods).map(l => l.text)].join('\n').toLowerCase();
}
export function masterySearchText(c) {
  return [masteryName(c), ...c.mastery.flatMap(m => sourceLines(m.mods).map(l => l.text))].join('\n').toLowerCase();
}

/**
 * Tooltip for a node. `st` = { on, blocker, path (array|null), left, cost, currency }.
 */
export function nodeTip(n, st) {
  const status = n.kind === 'start' ? null
    : st.on ? (st.blocker ? t(REFUND_BLOCKED[st.blocker] || 'Not connected')
      : st.cost > 0 ? t('Allocated — click to refund for {n} {currency}', { n: st.cost, currency: st.currency }) : t('Allocated — click to refund'))
      : !st.path ? t('Not connected')
        : st.path.length > st.left ? t('Needs {n} points — you have {left}', { n: st.path.length, left: st.left })
          : st.path.length === 1 ? t('Click to allocate') : t('Click to allocate the path · {n} points', { n: st.path.length });
  return [h('div', { class: 'tip' },
    h('div', { class: 'tag' }, n.kind === 'start' ? t(KIND_LABEL.start) : `${t(n.theme)} · ${t(KIND_LABEL[n.kind])}`),
    h('div', { class: 'name', style: `color:${n.kind === 'start' ? '#ffffff' : n.color}` }, t(n.name)),
    modLines(n.mods),
    status && h('div', { class: 'base' }, status))];
}

export function masteryTip(c, state) {
  const status = state === 'locked' ? t('Take any notable in this cluster to unlock its mastery.')
    : state === 'chosen' ? t('Click to change or clear your choice.') : t('Click to choose a bonus · 1 point');
  return [h('div', { class: 'tip' },
    h('div', { class: 'tag' }, `${t(c.name)} · ${t('Mastery')}`),
    h('div', { class: 'name', style: `color:${c.color}` }, masteryName(c)),
    h('div', { class: 'base' }, status))];
}

/**
 * The mastery picker. `opts` = { cluster, chosen (mastery id|null), canPick (bool), note (string|null),
 * onPick(masteryId), onClear(), onClose() }.
 */
export function masteryDialog(opts) {
  const c = opts.cluster;
  // look: .mastery-dialog / .mastery-opt in style-ui.css; --c carries the cluster colour
  const option = m => h('button', {
    class: m.id === opts.chosen ? 'mastery-opt chosen' : 'mastery-opt',
    disabled: !opts.canPick && m.id !== opts.chosen,
    onclick: () => (m.id === opts.chosen ? null : opts.onPick(m.id)),
  }, modLines(m.mods), m.id === opts.chosen && h('div', { class: 'base' }, t('Chosen')));
  return h('div', { class: 'mastery-dialog', style: `--c:${c.color}`, role: 'dialog' },
    h('div', { class: 'name mastery-title' }, masteryName(c)),
    h('div', { class: 'base mastery-hint' }, t('Choose one bonus. Changing it later counts as a refund.')),
    c.mastery.map(option),
    opts.note && h('div', { class: 'warn mastery-note' }, opts.note),
    h('div', { class: 'mastery-actions' },
      opts.chosen && h('button', { class: 'btn', onclick: opts.onClear }, t('Clear')),
      h('button', { class: 'btn', onclick: opts.onClose }, t('Close'))));
}

