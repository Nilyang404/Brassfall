// In-game HUD (DOM). Only touches the DOM when a displayed value changes.
import { TAU, clamp } from '../core/util.js';
import { SKILLS, SLOT_KEYS, SLOT_LABEL } from '../data/skills.js';
import { xpToNext } from '../systems/damage.js';
import { ACT_NAMES } from '../data/zones.js';
import { pointsLeft } from '../game/state.js';
import { TILE } from '../game/world.js';
import { getLocale, onLocaleChange, t } from '../core/i18n.js';
import { enemyDisplayName } from '../systems/names.js';
import { flaskIconUrl, skillIconUrl, whenIconMissing } from './icons.js';
import { createCombatHud, lifeText } from './hudCombat.js';

const $ = id => document.getElementById(id);
// Fallback glyphs by skill type, shown under the painted icon while it loads.
export const GLYPH = { projectile: '➶', boomerang: '✹', arc: 'ϟ', lob: '☄', spin: '⟳', sentry: '♜', dash: '➤', slam: '⚒', lunge: '⤞', jet: '♨', rain: '☔', nova: '✺', orb: '◉', mine: '✸', buff: '✦' };
const DASH_CD = 1.6;

function setText(el, v) { if (el.textContent !== v) el.textContent = v; }
function setStyle(el, prop, v) { if (el.style[prop] !== v) el.style[prop] = v; }

const LEAGUE_STATE = { idle: 'Undiscovered', active: 'In progress', done: 'Completed', failed: 'Failed' };
// The slot is narrow: English shows a skill's first word, a translated name is shown whole.
const shortName = name => { const local = t(name); return local === name ? name.split(' ')[0] : local; };

export function createHud() {
  const el = {
    hud: $('hud'), life: $('globe-life'), mana: $('globe-mana'), bar: $('skillbar'), xp: $('xpbar'),
    top: $('topinfo'), boss: $('bossbar'), mini: $('minimap'), toasts: $('toasts'), leagues: $('leagues'), hurt: $('hurt'), badge: $('points-badge'),
  };
  const mctx = el.mini.getContext('2d');
  const combat = createCombatHud(el.life, el.bar.parentElement);
  let slotEls = {}, barKey = '';

  function buildBar(p) {
    el.bar.replaceChildren();
    slotEls = {};
    const make = (key, label, glyph, name, cls = '', iconUrl = '') => {
      const d = document.createElement('div');
      d.className = `slot ${cls}${iconUrl ? ' has-icon' : ''}`;
      if (iconUrl) {
        d.style.backgroundImage = `url(${iconUrl})`;
        // not painted yet: drop the background so the slot shows its glyph instead of a blank tile
        whenIconMissing(iconUrl, () => { d.classList.remove('has-icon'); d.style.backgroundImage = ''; });
      }
      for (const [c, text] of [['key', label], ['glyph', glyph], ['nm', name], ['cd', '']]) {
        const s = document.createElement('div');
        s.className = c; s.textContent = text;
        d.appendChild(s);
      }
      el.bar.appendChild(d);
      slotEls[key] = d;
    };
    make('f1', '1', '3', t('Life'), 'small flask life', flaskIconUrl('life'));
    make('f2', '2', '3', t('Mana'), 'small flask mana', flaskIconUrl('mana'));
    const sep = document.createElement('div'); sep.className = 'sep'; el.bar.appendChild(sep);
    for (const k of SLOT_KEYS) {
      const id = p.slots[k];
      make(k, SLOT_LABEL[k], id ? GLYPH[SKILLS[id].type] || '' : '', id ? shortName(SKILLS[id].name) : '—', '', id ? skillIconUrl(id) : '');
    }
    const sep2 = document.createElement('div'); sep2.className = 'sep'; el.bar.appendChild(sep2);
    make('dash', 'SPC', GLYPH.dash, t('Dash'), 'small', skillIconUrl('dash'));
  }

  function update(g) {
    const p = g.player, s = p.sheet;
    const key = `${getLocale()}:${SLOT_KEYS.map(k => p.slots[k]).join()}`;
    if (key !== barKey) { barKey = key; buildBar(p); }

    setStyle(el.life.children[0], 'height', `${clamp(p.life / s.maxLife, 0, 1) * 100}%`);
    setText(el.life.lastElementChild, lifeText(p));
    combat.update(g);
    setStyle(el.mana.children[0], 'height', `${clamp(p.mana / s.maxMana, 0, 1) * 100}%`);
    setStyle(el.mana.children[1], 'height', `${(1 - p.manaCap / s.maxMana) * 100}%`);
    setText(el.mana.lastElementChild, `${Math.floor(p.mana)} / ${p.manaCap}`);

    for (const k of SLOT_KEYS) {
      const id = p.slots[k];
      const cost = id ? Math.round(SKILLS[id].cost * p.skillSheets[id].costMult) : 0;
      slotEls[k].classList.toggle('dim', !id || (id && p.skillSheets[id].bloodCost ? p.life <= cost : p.mana < cost));
      const cd = id && SKILLS[id].cd ? clamp((p.cds[id] || 0) / (SKILLS[id].cd / s.cdr), 0, 1) : 0;
      setStyle(slotEls[k].lastElementChild, 'height', `${cd * 100}%`);
    }
    setStyle(slotEls.dash.lastElementChild, 'height', `${clamp(p.dashCd / (DASH_CD / s.cdr), 0, 1) * 100}%`);
    setText(slotEls.f1.children[1], String(p.flasks.life));
    setText(slotEls.f2.children[1], String(p.flasks.mana));
    slotEls.f1.classList.toggle('dim', p.flasks.life === 0);
    slotEls.f2.classList.toggle('dim', p.flasks.mana === 0);

    setStyle(el.xp.children[0], 'width', `${clamp(p.xp / xpToNext(p.level), 0, 1) * 100}%`);
    setText(el.xp.children[1], t('Level {n}', { n: p.level }));

    const left = g.enemies.length;
    const zone = g.zone;
    const where = { act: t(ACT_NAMES[zone.act]), n: g.depth, left, kills: g.kills };
    const sub = zone.hub ? t('{act} · monster level {n}', where) : t('{act} · monster level {n} · {left} remaining · {kills} slain', where);
    const topHtml = `${t(zone.name)}|${sub}`;
    if (el.top.dataset.v !== topHtml) {
      el.top.dataset.v = topHtml;
      const [a, b] = topHtml.split('|');
      el.top.replaceChildren(document.createTextNode(a), Object.assign(document.createElement('small'), { textContent: b }));
    }

    const boss = g.boss && g.boss.awake && !g.boss.dead ? g.boss : null;
    el.boss.classList.toggle('hidden', !boss);
    if (boss) {
      const name = enemyDisplayName(boss).toUpperCase();
      setText(el.boss.children[0], boss.def.title ? t('{name} — {title}', { name, title: t(boss.def.title) }) : name);
      setStyle(el.boss.querySelector('i'), 'width', `${clamp(boss.life / boss.maxLife, 0, 1) * 100}%`);
    }

    const pts = pointsLeft(p);
    el.badge.classList.toggle('hidden', pts <= 0);
    setText(el.badge, String(pts));

    const low = p.life / s.maxLife < 0.3 && !p.dead ? 0.25 + Math.sin(g.time * 7) * 0.12 : 0;
    setStyle(el.hurt, 'opacity', String(Math.max(g.hurtFlash * 0.6, low).toFixed(2)));

    while (g.toasts.length) {
      const toast = document.createElement('div');
      toast.className = 'toast'; toast.textContent = g.toasts.shift();
      el.toasts.appendChild(toast);
      setTimeout(() => toast.remove(), 3200);
      while (el.toasts.children.length > 4) el.toasts.firstElementChild.remove();
    }

    drawLeagues(g);
    drawMinimap(g);
  }

  let leagueKey = '';
  function drawLeagues(g) {
    const key = `${getLocale()}|${g.leagues.map(l => `${l.id}:${l.state}:${l.hint || ''}:${Math.round((l.progress || 0) * 50)}`).join('|')}`;
    if (key === leagueKey) return;
    leagueKey = key;
    el.leagues.replaceChildren(...g.leagues.map(l => {
      const d = document.createElement('div');
      d.className = `league ${l.state}`;
      d.style.setProperty('--c', l.color || '#c9963c');
      d.append(t(l.name));
      const s = document.createElement('small');
      s.textContent = l.hint || t(LEAGUE_STATE[l.state] || '');
      d.append(s);
      if (l.state === 'active') { const bar = document.createElement('i'); bar.style.transform = `scaleX(${Math.min(1, Math.max(0, l.progress || 0))})`; d.append(bar); }
      return d;
    }));
  }

  function drawMinimap(g) {
    const L = g.level, c = mctx, k = 2 / TILE;
    c.clearRect(0, 0, 152, 152);
    c.drawImage(L.mini, 0, 0);
    const dot = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x * k, y * k, r, 0, TAU); c.fill(); };
    for (const e of g.enemies) if (e.awake && e.rarity !== 'normal' && e.rarity !== 'boss') dot(e.x, e.y, 1.6, e.rarity === 'rare' ? '#ffd24a' : '#5b8cff');
    if (g.boss && !g.boss.dead) dot(g.boss.x, g.boss.y, 3.5, '#ff4a3a');
    if (g.portal) dot(g.portal.x, g.portal.y, 4, '#9fe8ff');
    for (const pr of g.props) if (!pr.dead && pr.r > 0) dot(pr.x, pr.y, 2.4, pr.color || '#ffffff');
    dot(g.player.x, g.player.y, 2.6, '#ffffff');
  }

  /** Forget the cached labels so the next update() rebuilds them in the current locale. */
  function refresh() { barKey = ''; leagueKey = ''; combat.refresh(); }
  const stopListening = onLocaleChange(refresh);

  return { update, refresh, dispose: stopListening, show: on => el.hud.classList.toggle('hidden', !on) };
}
