// SVG drawing of the passive tree with pan (drag), zoom (wheel, about the cursor) and live
// highlighting (search matches, hover path preview) that never rebuilds the DOM.
import { CLUSTERS, PASSIVES, TREE_EXTENT, TREE_LABELS } from '../data/passives.js';
import { t } from '../core/i18n.js';
import { svg } from './dom.js';

export const NODE_RADIUS = Object.freeze({ start: 22, small: 11, notable: 18, keystone: 26 });
const ZOOM = { min: 0.45, max: 4, step: 1.15, start: 1.8 };
const DRAG_PX = 5;
const COLORS = { link: '#33354a', linkOn: '#e6c47a', path: '#7fe0ff', match: '#ffe169', avail: '#ffffff', idle: '#4a4c5a', dark: '#14151b' };

/** Pan/zoom state; survives re-renders and reopening the panel, never saved. */
export const view = { scale: ZOOM.start, tx: 0, ty: 0, centredOn: null };

/** Inline style wins over the stylesheet's .node rules (presentation attributes would not). */
const css = (el, prop, v) => { el.style[prop.replace(/-([a-z])/g, (m, c) => c.toUpperCase())] = String(v); };
const setView = (g, v) => g.setAttribute('transform', `translate(${v.tx} ${v.ty}) scale(${v.scale})`);

/** Centre the view on a point once per class (first open, or after switching character). */
export function centreOn(key, x, y) {
  if (view.centredOn === key) return;
  view.centredOn = key;
  view.scale = ZOOM.start;
  view.tx = -x * view.scale;
  view.ty = -y * view.scale;
}

function linkEls() {
  const out = {};
  for (const n of Object.values(PASSIVES)) {
    for (const l of n.links) {
      if (l < n.id) continue;
      const o = PASSIVES[l];
      out[`${n.id}|${l}`] = svg('line', { x1: n.x, y1: n.y, x2: o.x, y2: o.y, stroke: COLORS.link, 'stroke-width': 3 });
    }
  }
  return out;
}

function nodeEl(n, handlers) {
  const r = NODE_RADIUS[n.kind];
  const halo = svg('circle', { cx: n.x, cy: n.y, r: r + 6, style: `fill:none;stroke:${COLORS.match};stroke-width:3`, display: 'none' });
  const body = svg('circle', { cx: n.x, cy: n.y, r, 'stroke-width': 2 });
  const inner = n.kind === 'keystone' ? svg('circle', { cx: n.x, cy: n.y, r: r - 8, style: 'fill:none;stroke-width:2' })
    : n.kind === 'notable' ? svg('circle', { cx: n.x, cy: n.y, r: 4, style: 'stroke:none' })
      : n.kind === 'start' ? svg('circle', { cx: n.x, cy: n.y, r: r - 7, style: 'fill:none;stroke-width:2' }) : null;
  const g = svg('g', { class: 'node', 'data-id': n.id }, halo, body, inner);
  handlers.bind(g, n.id);
  return { g, halo, body, inner };
}

/** Mastery marker at a cluster centre: a small diamond. */
function masteryEl(c, handlers) {
  const s = 9;
  const shape = svg('polygon', { points: `${c.x},${c.y - s} ${c.x + s},${c.y} ${c.x},${c.y + s} ${c.x - s},${c.y}`, 'stroke-width': 2 });
  const g = svg('g', { class: 'node', 'data-mastery': c.id }, shape);
  handlers.bindMastery(g, c.id);
  return { g, shape };
}

/**
 * Build the SVG. `handlers` = { bind(el, nodeId), bindMastery(el, clusterId), click(nodeId), clickMastery(clusterId) }.
 * Returns { el, paint(state) } where state = { on, avail, path, match, mastery: { clusterId: 'locked'|'open'|'chosen' }, startId }.
 */
export function buildTreeView(handlers) {
  const links = linkEls();
  const nodes = {};
  for (const n of Object.values(PASSIVES)) nodes[n.id] = nodeEl(n, handlers);
  const masteries = {};
  for (const c of Object.values(CLUSTERS)) masteries[c.id] = masteryEl(c, handlers);
  const labels = TREE_LABELS.map(l => svg('text', { x: l.x, y: l.y + 14, fill: l.color, 'font-size': 11, 'text-anchor': 'middle', opacity: 0.8, 'pointer-events': 'none' }, t(l.name)));
  const layer = svg('g', {}, Object.values(links), Object.values(masteries).map(m => m.g), Object.values(nodes).map(n => n.g), labels);
  setView(layer, view);
  const el = svg('svg', { viewBox: `${-TREE_EXTENT} ${-TREE_EXTENT} ${TREE_EXTENT * 2} ${TREE_EXTENT * 2}`, style: 'cursor:grab;touch-action:none' }, layer);
  attachPanZoom(el, layer, handlers);
  return { el, labels, paint: state => paintAll(state, { links, nodes, masteries }) };
}

function paintNode(n, parts, s) {
  const on = s.on.has(n.id) || n.id === s.startId;
  const inPath = s.path.has(n.id);
  const dim = s.match && !s.match.has(n.id);
  const ring = inPath ? COLORS.path : on ? '#ffffff' : s.avail.has(n.id) ? COLORS.avail : n.kind === 'start' ? '#6a6c7a' : n.color;
  css(parts.body, 'fill', on ? n.color : COLORS.dark);
  css(parts.body, 'stroke', ring);
  css(parts.body, 'stroke-dasharray', s.avail.has(n.id) && !inPath ? '4 3' : 'none');
  css(parts.body, 'stroke-width', inPath || on ? 3 : 2);
  if (parts.inner) {
    css(parts.inner, n.kind === 'notable' ? 'fill' : 'stroke', on ? COLORS.dark : n.color);
  }
  parts.halo.setAttribute('display', s.match && s.match.has(n.id) ? 'inline' : 'none');
  css(parts.g, 'opacity', dim ? 0.3 : n.kind === 'start' && !on ? 0.55 : 1);
}

function paintAll(s, els) {
  for (const id of Object.keys(els.nodes)) paintNode(PASSIVES[id], els.nodes[id], s);
  const lit = id => s.on.has(id) || id === s.startId;
  for (const key of Object.keys(els.links)) {
    const [a, b] = key.split('|');
    const path = (s.path.has(a) || s.path.has(b)) && (s.path.has(a) || lit(a)) && (s.path.has(b) || lit(b));
    const on = lit(a) && lit(b);
    css(els.links[key], 'stroke', path ? COLORS.path : on ? COLORS.linkOn : COLORS.link);
    css(els.links[key], 'stroke-width', path || on ? 4 : 3);
    css(els.links[key], 'opacity', s.match ? 0.4 : 1);
  }
  for (const id of Object.keys(els.masteries)) {
    const st = s.mastery[id] || 'locked';
    const { shape } = els.masteries[id];
    css(shape, 'fill', st === 'chosen' ? CLUSTERS[id].color : COLORS.dark);
    css(shape, 'stroke', st === 'locked' ? COLORS.idle : st === 'open' ? '#ffffff' : CLUSTERS[id].color);
    css(shape, 'opacity', s.match && !(s.matchClusters && s.matchClusters.has(id)) ? 0.3 : 1);
  }
}

/** Client pixels → viewBox units, using the drawn size of the svg. */
function unitsPerPx(el) {
  const r = el.getBoundingClientRect();
  return r.width > 0 ? (TREE_EXTENT * 2) / r.width : 1;
}

function attachPanZoom(el, layer, handlers) {
  let drag = null;
  el.addEventListener('pointerdown', ev => {
    if (ev.button !== 0) return;
    drag = { x: ev.clientX, y: ev.clientY, tx: view.tx, ty: view.ty, moved: false, target: ev.target };
  });
  el.addEventListener('pointermove', ev => {
    if (!drag) return;
    const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < DRAG_PX) return;
    if (!drag.moved) { drag.moved = true; el.setPointerCapture(ev.pointerId); el.style.cursor = 'grabbing'; }
    const k = unitsPerPx(el);
    view.tx = drag.tx + dx * k;
    view.ty = drag.ty + dy * k;
    setView(layer, view);
  });
  const end = ev => {
    if (!drag) return;
    const wasDrag = drag.moved;
    const target = drag.target;
    drag = null;
    el.style.cursor = 'grab';
    if (wasDrag) { try { el.releasePointerCapture(ev.pointerId); } catch (err) { /* capture already gone */ } return; }
    clickTarget(target, handlers);
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', () => { drag = null; el.style.cursor = 'grab'; });
  el.addEventListener('wheel', ev => {
    ev.preventDefault();
    zoomAt(el, layer, ev.clientX, ev.clientY, ev.deltaY < 0 ? ZOOM.step : 1 / ZOOM.step);
  }, { passive: false });
}

/** Clicks are dispatched here rather than per element, so a drag never counts as a click. */
function clickTarget(target, handlers) {
  const g = target && target.closest ? target.closest('g.node') : null;
  if (!g) return;
  if (g.dataset.id) handlers.click(g.dataset.id);
  else if (g.dataset.mastery) handlers.clickMastery(g.dataset.mastery);
}

/** Zoom by `factor` keeping the tree point under (clientX, clientY) fixed. */
export function zoomAt(el, layer, clientX, clientY, factor) {
  const r = el.getBoundingClientRect();
  const k = unitsPerPx(el);
  const px = (clientX - r.left) * k - TREE_EXTENT, py = (clientY - r.top) * k - TREE_EXTENT;
  const next = Math.min(ZOOM.max, Math.max(ZOOM.min, view.scale * factor));
  const wx = (px - view.tx) / view.scale, wy = (py - view.ty) / view.scale;
  view.scale = next;
  view.tx = px - wx * next;
  view.ty = py - wy * next;
  setView(layer, view);
}
