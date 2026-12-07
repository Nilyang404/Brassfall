// Painted icons generated offline (see tools/texture-prompts.md). Every helper returns an
// <img>; layout and rarity framing are done in CSS (style-art.css). An icon that has not been
// painted yet (a 404) swaps to an inked letter badge, so a new skill never shows a broken image.
import { h } from './dom.js';
import { WEAPON_FAMILY } from '../data/items/weapons.js';

// badge colours per icon kind: ink, fill, letter (dark slate with a bronze, teal or bone letter)
const BADGE = {
  skill: ['#0d0f12', '#23272e', '#d8a24a'],
  support: ['#0d0f12', '#1f2a33', '#9fd4c8'],
  item: ['#0d0f12', '#26231f', '#cbbf9e'],
  currency: ['#0d0f12', '#2a2420', '#e0b060'],
  misc: ['#0d0f12', '#23272e', '#cbbf9e'],
};

/** First letter of an id (camelCase and prefixes such as herald_ are skipped), upper-cased. */
export function badgeLetter(id) {
  const s = String(id || '').replace(/^(herald|flask)_/, '');
  const m = s.match(/[a-z0-9]/i);
  return m ? m[0].toUpperCase() : '?';
}

/** A data: URL of an inked letter badge, used in place of an icon that is missing. */
export function badgeUrl(id, kind = 'misc') {
  const [ink, fill, letter] = BADGE[kind] || BADGE.misc;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">`
    + `<rect x="3" y="3" width="58" height="58" rx="9" fill="${fill}" stroke="${ink}" stroke-width="5"/>`
    + `<text x="32" y="44" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="34" `
    + `fill="${letter}" stroke="${ink}" stroke-width="2.5" paint-order="stroke">${badgeLetter(id)}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function img(src, cls, id, kind) {
  const el = h('img', { class: cls, src, alt: '', draggable: 'false', loading: 'lazy' });
  el.addEventListener('error', () => {
    el.setAttribute('src', badgeUrl(id, kind));
    el.classList.add('ico-missing');
  }, { once: true });
  return el;
}

/**
 * Calls `onMissing` if the image at `url` fails to load; for icons drawn as CSS backgrounds
 * (the skill bar), which have no error event of their own. A no-op without the DOM Image.
 */
export function whenIconMissing(url, onMissing) {
  if (!url || typeof Image !== 'function') return;
  const probe = new Image();
  probe.onerror = () => onMissing(url);
  probe.src = url;
}

/** Icon key for an item slot or weapon class: two-handed variants use their family's icon. */
export const slotIconKey = key => (Object.hasOwn(WEAPON_FAMILY, key) ? WEAPON_FAMILY[key] : key);

export const skillIconUrl = id => `assets/icons/skills/${id}.jpg`;
export const supportIconUrl = id => `assets/icons/supports/${id}.jpg`;
export const flaskIconUrl = kind => `assets/icons/misc/flask_${kind}.jpg`;
export const skillIcon = id => img(skillIconUrl(id), 'ico skill-ico', id, 'skill');
export const supportIconImg = id => img(supportIconUrl(id), 'ico skill-ico', id, 'support');
export const heraldIcon = id => img(skillIconUrl(`herald_${id}`), 'ico skill-ico', id, 'skill');
export const itemIcon = key => img(`assets/icons/items/${slotIconKey(key)}.jpg`, 'ico item-ico', slotIconKey(key), 'item');
export const currencyIcon = id => img(`assets/icons/currency/${id}.jpg`, 'ico cur-ico', id, 'currency');
export const portrait = classId => img(`assets/portraits/${classId}.jpg`, 'portrait', classId, 'misc');
