// HUD pieces for the v0.4 combat layer: the Aegis layer over the life globe and a strip of the
// player's charges and ailments above the skill bar. Elements are created once and only touched
// when a shown value changes. Class names (aegis-fill, status-strip, pip) are styling hooks.
import { clamp } from '../core/util.js';
import { t } from '../core/i18n.js';

const PIPS = [
  ['fury', 'Fury', '#ff7a3a'], ['insight', 'Insight', '#8fd0ff'], ['resolve', 'Resolve', '#e6c46a'],
];
const AILS = [
  ['ignite', 'Ignited', '#ff8a3a'], ['chill', 'Chilled', '#9fd8ff'], ['shock', 'Shocked', '#d8ecff'],
  ['bleed', 'Bleeding', '#d84040'], ['poison', 'Poisoned', '#9adf4a'],
];

function makeAegisFill(globe) {
  const d = document.createElement('div');
  d.className = 'aegis-fill';
  d.style.height = '0%';
  globe.insertBefore(d, globe.children[1] || null);
  return d;
}

function makeStrip(center) {
  const d = document.createElement('div');
  d.className = 'status-strip';
  center.insertBefore(d, center.firstChild);
  return d;
}

/** One pip; its colour rides along as --c and the look lives in style-ui.css. */
function pip(label, color, kind) {
  const s = document.createElement('span');
  s.className = `pip ${kind}`;
  s.textContent = label;
  s.style.setProperty('--c', color);
  return s;
}

/** What the strip shows, as [label, colour, kind] (charges with their count, then ailments). */
function statusList(p) {
  const out = [];
  const c = p.charges;
  if (c) for (const [k, label, color] of PIPS) if (c[k] > 0) out.push([`${t(label)} ×${c[k]}`, color, 'charge']);
  const a = p.ail;
  if (!a) return out;
  const on = { ignite: a.ignite.t > 0, chill: p.chillT > 0, shock: a.shock.t > 0, bleed: a.bleed.t > 0, poison: a.poison.t > 0 };
  for (const [k, label, color] of AILS) {
    if (!on[k]) continue;
    out.push([k === 'poison' && a.poison.n > 1 ? `${t(label)} ×${a.poison.n}` : t(label), color, 'ail']);
  }
  return out;
}

export function createCombatHud(globe, center) {
  if (!globe || !center || typeof document === 'undefined') return { update() {}, refresh() {} };
  const fill = makeAegisFill(globe), strip = makeStrip(center);
  let key = '', height = '';
  function update(g) {
    const p = g.player, max = p.sheet.maxAegis || 0;
    const h = max > 0 ? `${(clamp((p.aegis || 0) / max, 0, 1) * 100).toFixed(1)}%` : '0%';
    if (h !== height) { height = h; fill.style.height = h; }
    const list = statusList(p);
    const k = list.map(x => x[0]).join('|');
    if (k === key) return;
    key = k;
    strip.replaceChildren(...list.map(([label, color, kind]) => pip(label, color, kind)));
  }
  return { update, refresh: () => { key = ''; } };
}

/** The life globe's text: Life, and the Aegis on top of it when there is any. */
export function lifeText(p) {
  const s = p.sheet, life = `${Math.ceil(p.life)} / ${s.maxLife}`;
  return s.maxAegis > 0 ? `${life} ◈ ${Math.ceil(p.aegis || 0)}` : life;
}
