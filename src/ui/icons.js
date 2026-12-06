// Painted icons generated offline (see tools/texture-prompts.md). Every helper returns an
// <img>; layout and rarity framing are done in CSS (style-art.css).
import { h } from './dom.js';

const img = (src, cls) => h('img', { class: cls, src, alt: '', draggable: 'false', loading: 'lazy' });

export const skillIconUrl = id => `assets/icons/skills/${id}.jpg`;
export const flaskIconUrl = kind => `assets/icons/misc/flask_${kind}.jpg`;
export const skillIcon = id => img(skillIconUrl(id), 'ico skill-ico');
export const heraldIcon = id => img(skillIconUrl(`herald_${id}`), 'ico skill-ico');
export const itemIcon = slot => img(`assets/icons/items/${slot}.jpg`, 'ico item-ico');
export const currencyIcon = id => img(`assets/icons/currency/${id}.jpg`, 'ico cur-ico');
export const portrait = classId => img(`assets/portraits/${classId}.jpg`, 'portrait');
