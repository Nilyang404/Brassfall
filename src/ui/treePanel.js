// Passive tree panel: the tree (pan, zoom, search, path preview), the mastery picker, respec,
// and the ascendancy tab (drawn by ./ascendPanel.js).
import { sfx } from '../core/audio.js';
import { t } from '../core/i18n.js';
import { CURRENCY } from '../data/currency.js';
import { CLUSTERS, PASSIVES } from '../data/passives.js';
import { recompute } from '../game/state.js';
import { ascPointsLeft } from '../systems/ascend.js';
import {
  RESPEC_CURRENCY, chooseMastery, chosenMastery, clearMastery, connectedFrom, masteryUnlocked, passivePointsLeft,
  pathTo, payRespec, pointsSpent, refundBlocker, respecCharged, respecCost, startOf,
} from '../systems/passives.js';
import { ascSummary, renderAscend } from './ascendPanel.js';
import { h, hideTip, withTip } from './dom.js';
import { masteryDialog, masterySearchText, masteryTip, nodeSearchText, nodeTip } from './treeTips.js';
import { buildTreeView, centreOn, zoomAt } from './treeView.js';

// View state survives re-renders and reopening the panel; it is never saved.
const ui = { tab: 'tree', query: '', dialog: null };

const currencyName = () => t(CURRENCY[RESPEC_CURRENCY] ? CURRENCY[RESPEC_CURRENCY].name : RESPEC_CURRENCY);

export function renderTreePanel(root, g, close) {
  const p = g.player;
  const rerender = () => { hideTip(); renderTreePanel(root, g, close); };
  const tab = (id, label, badge) => h('button', { class: `tab ${ui.tab === id ? 'on' : ''}`, onclick: () => { ui.tab = id; sfx('ui'); rerender(); } },
    label, badge > 0 && h('em', {}, String(badge)));
  const tabs = h('div', { class: 'tabs' }, tab('tree', t('Passives'), passivePointsLeft(p)), tab('asc', t('Ascendancy'), ascPointsLeft(p)));
  if (ui.tab === 'asc') {
    const refresh = () => { recompute(p); g.dirty = true; rerender(); };
    root.replaceChildren(h('button', { class: 'close', onclick: close }, '×'), h('h2', {}, t('ASCENDANCY'), h('small', {}, ascSummary(p))), tabs, ...renderAscend(g, refresh));
    return;
  }
  root.replaceChildren(...treeTab(p, g, close, tabs, rerender));
}

/** Everything a paint needs, derived from the player and the panel state. */
function paintState(p, hoverPath, match) {
  const startId = startOf(p.classId);
  const on = new Set(p.passives.filter(id => PASSIVES[id]));
  const reach = connectedFrom(p.classId, p.passives);
  const avail = new Set();
  if (passivePointsLeft(p) > 0) {
    for (const id of reach) for (const l of PASSIVES[id].links) if (!on.has(l) && PASSIVES[l].kind !== 'start') avail.add(l);
  }
  const mastery = {};
  for (const c of Object.values(CLUSTERS)) mastery[c.id] = chosenMastery(c.id, p.passives) ? 'chosen' : masteryUnlocked(c.id, p.passives) ? 'open' : 'locked';
  return { startId, on, avail, path: new Set(hoverPath || []), match: match && match.nodes, matchClusters: match && match.clusters, mastery };
}

function searchMatches(query) {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  const nodes = new Set(Object.values(PASSIVES).filter(n => nodeSearchText(n).includes(q)).map(n => n.id));
  const clusters = new Set(Object.values(CLUSTERS).filter(c => masterySearchText(c).includes(q) || t(c.name).toLowerCase().includes(q)).map(c => c.id));
  return { nodes, clusters };
}

/** Apply a new allocation after paying for `refunds` points; false (and a deny sound) if unaffordable. */
function commit(p, next, refunds) {
  if (!next) { sfx('deny'); return false; }
  const wallet = refunds > 0 ? payRespec(p.currency, refunds, p.level) : p.currency;
  if (!wallet) { sfx('deny'); return false; }
  p.currency = wallet;
  p.passives = next;
  sfx(refunds > 0 ? 'ui' : 'rare');
  return true;
}

function clickNode(p, id) {
  if (PASSIVES[id].kind === 'start') return false;
  if (p.passives.includes(id)) {
    return !refundBlocker(id, p.passives, p.classId) && commit(p, p.passives.filter(n => n !== id), 1);
  }
  const path = pathTo(id, p.passives, p.classId);
  if (!path || path.length === 0 || path.length > passivePointsLeft(p)) { sfx('deny'); return false; }
  return commit(p, [...p.passives, ...path], 0);
}

function treeTab(p, g, close, tabs, rerender) {
  const changed = () => { recompute(p); g.dirty = true; rerender(); };
  let hoverPath = null;
  let match = searchMatches(ui.query);
  const handlers = {
    bind: (el, id) => {
      withTip(el, () => nodeTip(PASSIVES[id], tipState(p, id)));
      el.addEventListener('mouseenter', () => { hoverPath = p.passives.includes(id) ? null : pathTo(id, p.passives, p.classId); repaint(); });
      el.addEventListener('mouseleave', () => { hoverPath = null; repaint(); });
    },
    bindMastery: (el, cid) => withTip(el, () => masteryTip(CLUSTERS[cid], paintState(p, null, null).mastery[cid])),
    click: id => { if (clickNode(p, id)) changed(); },
    clickMastery: cid => {
      if (!masteryUnlocked(cid, p.passives)) { sfx('deny'); return; }
      ui.dialog = cid; sfx('ui'); rerender();
    },
  };
  const start = PASSIVES[startOf(p.classId)];
  centreOn(p.classId, start.x, start.y);
  const tree = buildTreeView(handlers);
  const repaint = () => tree.paint(paintState(p, hoverPath, match));
  repaint();

  const count = h('span', { class: 'base tree-count' }, match ? t('{n} matches', { n: match.nodes.size }) : '');
  const search = h('input', {
    type: 'search', value: ui.query, placeholder: t('Search the tree…'), 'aria-label': t('Search the tree…'),
    class: 'tree-search',
    oninput: ev => {
      ui.query = ev.target.value;
      match = searchMatches(ui.query);
      count.textContent = match ? t('{n} matches', { n: match.nodes.size }) : '';
      repaint();
    },
  });
  const zoomBtn = (label, factor) => h('button', { class: 'btn', onclick: () => {
    const r = tree.el.getBoundingClientRect();
    zoomAt(tree.el, tree.el.firstChild, r.left + r.width / 2, r.top + r.height / 2, factor);
  } }, label);
  const toolbar = h('div', { class: 'tree-toolbar' },
    search, count, zoomBtn('+', 1.3), zoomBtn('−', 1 / 1.3));

  const left = passivePointsLeft(p);
  return [
    h('button', { class: 'close', onclick: close }, '×'),
    h('h2', {}, t('PASSIVE TREE'), h('small', {}, t(left === 1 ? '{n} point available' : '{n} points available', { n: left }))),
    tabs, toolbar, tree.el,
    footer(p, changed),
    ui.dialog && CLUSTERS[ui.dialog] && dialogFor(p, ui.dialog, changed, rerender),
  ].filter(Boolean);
}

function tipState(p, id) {
  const on = p.passives.includes(id);
  const charged = respecCharged();
  return {
    on,
    blocker: on ? refundBlocker(id, p.passives, p.classId) : null,
    path: on ? [] : pathTo(id, p.passives, p.classId),
    left: passivePointsLeft(p),
    cost: charged ? respecCost(1, p.level) : 0,
    currency: currencyName(),
  };
}

function dialogFor(p, cid, changed, rerender) {
  const closeDialog = () => { ui.dialog = null; rerender(); };
  const chosen = chosenMastery(cid, p.passives);
  const left = passivePointsLeft(p);
  const canPick = masteryUnlocked(cid, p.passives) && (chosen || left > 0);
  const refundCost = respecCost(1, p.level);
  const note = !canPick ? t('No passive points left.')
    : chosen && refundCost > 0 ? t('Changing or clearing costs {n} {currency}.', { n: refundCost, currency: currencyName() }) : null;
  return masteryDialog({
    cluster: CLUSTERS[cid], chosen, canPick, note,
    onPick: mid => { if (commit(p, chooseMastery(p.passives, mid, left), chosen ? 1 : 0)) { ui.dialog = null; changed(); } },
    onClear: () => { if (commit(p, clearMastery(p.passives, cid), 1)) { ui.dialog = null; changed(); } },
    onClose: closeDialog,
  });
}

function footer(p, changed) {
  const spent = pointsSpent(p.passives);
  const cost = respecCost(spent, p.level);
  const charged = respecCharged();
  const have = (p.currency && p.currency[RESPEC_CURRENCY]) || 0;
  const hint = !charged || respecCost(1, p.level) === 0
    ? t('Drag to pan, wheel to zoom. Refunds are free for now.')
    : t('Drag to pan, wheel to zoom. Each refund costs 1 {currency} (you have {n}).', { currency: currencyName(), n: have });
  return h('div', { class: 'tree-foot' },
    h('span', {}, hint),
    h('button', {
      disabled: spent === 0,
      onclick: () => { if (commit(p, [], spent)) changed(); },
    }, cost > 0 ? t('Reset all ({n} {currency})', { n: cost, currency: currencyName() }) : t('Reset all')));
}

