// Tiny DOM helpers. Text always goes through textContent, never innerHTML.
export const $ = id => document.getElementById(id);

export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const k of Object.keys(props)) {
    const v = props[k];
    if (k === 'class') el.className = v;
    else if (k === 'style') el.style.cssText = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return el;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
export function svg(tag, attrs = {}, ...children) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const k of Object.keys(attrs)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), attrs[k]);
    else el.setAttribute(k, attrs[k]);
  }
  for (const c of children.flat()) {
    if (c == null) continue;
    el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return el;
}

const tip = () => $('tooltip');

export function showTip(ev, nodes) {
  const t = tip();
  t.replaceChildren(...nodes);
  t.classList.remove('hidden');
  moveTip(ev);
}

export function moveTip(ev) {
  const t = tip();
  if (t.classList.contains('hidden')) return;
  const r = t.getBoundingClientRect();
  let x = ev.clientX + 18, y = ev.clientY + 14;
  if (x + r.width > window.innerWidth - 8) x = ev.clientX - r.width - 18;
  if (y + r.height > window.innerHeight - 8) y = window.innerHeight - r.height - 8;
  t.style.left = `${Math.max(8, x)}px`;
  t.style.top = `${Math.max(8, y)}px`;
}

export const hideTip = () => tip().classList.add('hidden');

/** Attach hover-tooltip behaviour; `build` returns an array of nodes. */
export function withTip(el, build) {
  el.addEventListener('mouseenter', ev => showTip(ev, build()));
  el.addEventListener('mousemove', moveTip);
  el.addEventListener('mouseleave', hideTip);
  return el;
}
