// Passive tree panel (SVG).
import { sfx } from '../core/audio.js';
import { PASSIVES, TREE_EXTENT, TREE_LABELS, canAllocate, canRefund } from '../data/passives.js';
import { sourceLines } from '../data/text.js';
import { pointsLeft, recompute } from '../game/state.js';
import { ascPointsLeft } from '../systems/ascend.js';
import { t } from '../core/i18n.js';
import { ascSummary, renderAscend } from './ascendPanel.js';
import { h, hideTip, svg, withTip } from './dom.js';

const RADIUS = { start: 16, small: 12, notable: 18, keystone: 25 };
// View state survives re-renders and reopening the panel; it is never saved.
const ui = { tab: 'tree' };

export function renderTreePanel(root, g, close) {
  const p = g.player;
  const refresh = () => { recompute(p); g.dirty = true; hideTip(); renderTreePanel(root, g, close); };
  const has = id => id === 'start' || p.passives.includes(id);
  const ascLeft = ascPointsLeft(p);
  const tab = (id, label, badge) => h('button', { class: `tab ${ui.tab === id ? 'on' : ''}`, onclick: () => { ui.tab = id; sfx('ui'); hideTip(); renderTreePanel(root, g, close); } },
    label, badge > 0 && h('em', {}, String(badge)));
  const tabs = h('div', { class: 'tabs' }, tab('tree', t('Passives'), pointsLeft(p)), tab('asc', t('Ascendancy'), ascLeft));
  if (ui.tab === 'asc') {
    root.replaceChildren(
      h('button', { class: 'close', onclick: close }, '×'),
      h('h2', {}, t('ASCENDANCY'), h('small', {}, ascSummary(p))),
      tabs, ...renderAscend(g, refresh));
    return;
  }

  const click = id => {
    if (canAllocate(id, p.passives) && pointsLeft(p) > 0) {
      p.passives = [...p.passives, id];
      sfx('rare');
    } else if (canRefund(id, p.passives)) {
      p.passives = p.passives.filter(n => n !== id);
      sfx('ui');
    } else { sfx('deny'); return; }
    refresh();
  };

  const links = [], nodes = [];
  for (const n of Object.values(PASSIVES)) {
    for (const l of n.links) {
      if (l < n.id) continue;
      const o = PASSIVES[l];
      links.push(svg('line', { x1: n.x, y1: n.y, x2: o.x, y2: o.y, class: `link ${has(n.id) && has(l) ? 'on' : ''}` }));
    }
    const on = has(n.id);
    const avail = !on && canAllocate(n.id, p.passives) && pointsLeft(p) > 0;
    const r = RADIUS[n.kind];
    const node = svg('g', { class: `node ${on ? 'on' : ''} ${avail ? 'avail' : ''}`, onclick: () => click(n.id) },
      svg('circle', { cx: n.x, cy: n.y, r, style: on ? `fill:${n.color}` : `stroke:${avail ? '#fff' : n.color}` }),
      n.kind === 'keystone' ? svg('circle', { cx: n.x, cy: n.y, r: r - 7, style: `fill:none;stroke:${on ? '#14151b' : n.color};stroke-width:2` }) : null,
      n.kind === 'notable' ? svg('circle', { cx: n.x, cy: n.y, r: 4, style: `fill:${on ? '#14151b' : n.color};stroke:none` }) : null);
    nodes.push(withTip(node, () => [h('div', { class: 'tip' },
      h('div', { class: 'tag' }, n.kind === 'start' ? t('Origin') : `${t(n.theme)} · ${t(n.kind)}`),
      h('div', { class: 'name', style: `color:${n.color}` }, t(n.name)),
      sourceLines(n.mods).map(l => h('div', { class: l.bad ? 'warn' : 'mod' }, l.text)),
      n.kind !== 'start' && h('div', { class: 'base' }, t(on ? 'Allocated — click to refund' : avail ? 'Click to allocate' : 'Not connected')))]));
  }
  const labels = TREE_LABELS.map(l => svg('text', { x: l.x, y: l.y + 5, class: 'tlabel', fill: l.color }, t(l.name)));

  root.replaceChildren(
    h('button', { class: 'close', onclick: close }, '×'),
    h('h2', {}, t('PASSIVE TREE'), h('small', {}, t(pointsLeft(p) === 1 ? '{n} point available' : '{n} points available', { n: pointsLeft(p) }))),
    tabs,
    svg('svg', { viewBox: `${-TREE_EXTENT} ${-TREE_EXTENT} ${TREE_EXTENT * 2} ${TREE_EXTENT * 2}` }, links, nodes, labels),
    h('div', { class: 'tree-foot' },
      h('span', {}, t('One point per level. Click an allocated node to refund it for free.')),
      h('button', { onclick: () => { p.passives = []; sfx('ui'); refresh(); } }, t('Reset all'))));
}
