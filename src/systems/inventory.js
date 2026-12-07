// Pure bag, stash and bench operations. Each takes the player and returns a `patch` of
// replaced fields ({ inv, equip, stash, currency }) for the caller to assign; nothing is mutated.
import { CURRENCY, addCurrency, isCurrency } from '../data/currency.js';
import { t } from '../core/i18n.js';
import { applyCurrency, craftBlocker, scrapYield } from './crafting.js';
import { EQUIP_SLOTS, ITEM_SLOTS, RARITIES, itemScore } from './loot.js';
import { offhandAllowed, settleOffhand } from './equipRules.js';

export { canEquipInto, offhandAllowed, sanitizeEquip } from './equipRules.js';

export const STASH_TABS = 4;
export const STASH_SIZE = 48;
export const STASH_TAB_NAMES = ['I', 'II', 'III', 'IV'];

export const emptyStash = () => Array.from({ length: STASH_TABS }, () => new Array(STASH_SIZE).fill(null));

const setAt = (list, idx, item) => list.map((it, i) => (i === idx ? item : it));
const validTab = tab => Number.isInteger(tab) && tab >= 0 && tab < STASH_TABS;
/** `reason` is shown to the player: pass it already translated. */
const fail = reason => ({ ok: false, reason, patch: {} });
const done = (patch, extra = {}) => ({ ok: true, reason: null, patch, ...extra });

/** Item at a location: { area: 'inv', idx } | { area: 'equip', slot } | { area: 'stash', tab, idx }. */
export function itemAt(p, loc) {
  if (!loc) return null;
  if (loc.area === 'inv') return p.inv[loc.idx] || null;
  if (loc.area === 'equip') return (EQUIP_SLOTS.includes(loc.slot) && p.equip[loc.slot]) || null;
  if (loc.area === 'stash') return (validTab(loc.tab) && p.stash[loc.tab][loc.idx]) || null;
  return null;
}

function patchAt(p, loc, item) {
  if (loc.area === 'inv') return { inv: setAt(p.inv, loc.idx, item) };
  if (loc.area === 'equip') return { equip: { ...p.equip, [loc.slot]: item } };
  return { stash: p.stash.map((tab, t) => (t === loc.tab ? setAt(tab, loc.idx, item) : tab)) };
}

/** Which equipment slot an item would go into: an empty one first, otherwise the weaker ring. */
export function equipTarget(p, item) {
  if (item.slot !== 'ring') return item.slot;
  if (!p.equip.ring1) return 'ring1';
  if (!p.equip.ring2) return 'ring2';
  return itemScore(p.equip.ring2) < itemScore(p.equip.ring1) ? 'ring2' : 'ring1';
}

export function equipFromBag(p, idx) {
  const item = p.inv[idx];
  if (!item) return fail(t('Nothing there.'));
  const slot = equipTarget(p, item);
  if (slot === 'offhand' && !offhandAllowed(p.equip.weapon, item)) return fail(t('That cannot be held alongside your weapon.'));
  const placed = { inv: setAt(p.inv, idx, p.equip[slot]), equip: { ...p.equip, [slot]: item } };
  const settled = settleOffhand(placed);
  if (!settled) return fail(t('Your bag has no room for the offhand this weapon displaces.'));
  return done(settled, { slot });
}

export function unequipToBag(p, slot) {
  const item = p.equip[slot];
  if (!item) return fail(t('Nothing there.'));
  const idx = p.inv.indexOf(null);
  if (idx < 0) return fail(t('Your bag is full.'));
  return done({ inv: setAt(p.inv, idx, item), equip: { ...p.equip, [slot]: null } });
}

export function bagToStash(p, idx, tab) {
  const item = p.inv[idx];
  if (!item) return fail(t('Nothing there.'));
  if (!validTab(tab)) return fail(t('No such stash tab.'));
  const free = p.stash[tab].indexOf(null);
  if (free < 0) return fail(t('Stash tab {tab} is full.', { tab: STASH_TAB_NAMES[tab] }));
  return done({ inv: setAt(p.inv, idx, null), ...patchAt(p, { area: 'stash', tab, idx: free }, item) });
}

export function stashToBag(p, tab, idx) {
  const item = itemAt(p, { area: 'stash', tab, idx });
  if (!item) return fail(t('Nothing there.'));
  const free = p.inv.indexOf(null);
  if (free < 0) return fail(t('Your bag is full.'));
  return done({ inv: setAt(p.inv, free, item), ...patchAt(p, { area: 'stash', tab, idx }, null) });
}

/** Slot, then best rarity, then highest level, then name. Empty cells go last; length is kept. */
export function sortItems(list) {
  const rank = it => [ITEM_SLOTS.indexOf(it.slot), -RARITIES.indexOf(it.rarity), -it.ilvl];
  const items = list.filter(Boolean).sort((a, b) => {
    const ra = rank(a), rb = rank(b);
    for (let i = 0; i < ra.length; i++) if (ra[i] !== rb[i]) return ra[i] - rb[i];
    return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
  });
  return [...items, ...new Array(list.length - items.length).fill(null)];
}

export const sortBag = p => done({ inv: sortItems(p.inv) });
export const sortStashTab = (p, tab) => (validTab(tab)
  ? done({ stash: p.stash.map((list, t) => (t === tab ? sortItems(list) : list)) }) : fail(t('No such stash tab.')));

/** Use one unit of a currency on the item at a location. */
export function craftAt(p, loc, currencyId, rng = Math.random) {
  if (!isCurrency(currencyId)) return fail(t('That is not a crafting currency.'));
  if (!((p.currency[currencyId] || 0) >= 1)) return fail(t('You have no {name}.', { name: t(CURRENCY[currencyId].name) }));
  const item = itemAt(p, loc);
  if (!item) return fail(t('There is no item to work on.'));
  const res = applyCurrency(item, currencyId, rng);
  if (!res.ok) return fail(res.reason);
  return done({ ...patchAt(p, loc, res.item), currency: addCurrency(p.currency, { [currencyId]: -1 }) },
    { item: res.item, note: res.note });
}

/** Reason the held currency cannot be used on the item at a location, or null. */
export function craftBlockerAt(p, loc, currencyId) {
  if (!((p.currency[currencyId] || 0) >= 1)) return t('You have no {name}.', { name: isCurrency(currencyId) ? t(CURRENCY[currencyId].name) : t('such currency') });
  return craftBlocker(itemAt(p, loc), currencyId);
}

/** Scrap every bag item matching `match`, rolling salvage for each. */
export function scrapBag(p, match, rng = Math.random) {
  let gained = {}, count = 0;
  const inv = p.inv.map(it => {
    if (!it || !match(it)) return it;
    count++;
    gained = addCurrency(gained, scrapYield(it, rng));
    return null;
  });
  if (!count) return { ...fail(t('Nothing to scrap.')), count: 0, gained: {} };
  return done({ inv, currency: addCurrency(p.currency, gained) }, { count, gained });
}

export const scrapOne = (p, idx, rng = Math.random) => scrapBag(p, it => it === p.inv[idx], rng);

/** "+2 Castalian Spring Water, +1 Draught of Lethe" */
export function describeGains(gained) {
  return Object.keys(gained).filter(isCurrency).map(id => `+${gained[id]} ${t(CURRENCY[id].name)}`).join(t(', '));
}

const equipKind = slot => (slot === 'ring1' || slot === 'ring2' ? 'ring' : slot);

/** Whether a location exists and could hold this item (equipment slots only take their own kind). */
function accepts(p, loc, item) {
  if (!loc) return false;
  if (loc.area === 'inv') return Number.isInteger(loc.idx) && loc.idx >= 0 && loc.idx < p.inv.length;
  if (loc.area === 'equip') return EQUIP_SLOTS.includes(loc.slot) && (!item || equipKind(loc.slot) === item.slot);
  if (loc.area === 'stash') return validTab(loc.tab) && Number.isInteger(loc.idx) && loc.idx >= 0 && loc.idx < STASH_SIZE;
  return false;
}

const sameLoc = (a, b) => a.area === b.area && a.idx === b.idx && a.slot === b.slot && a.tab === b.tab;

/** Drag-and-drop move: put the item at `from` into `to`, swapping with whatever is there. */
export function moveItem(p, from, to) {
  const item = itemAt(p, from);
  if (!item) return fail(t('Nothing there.'));
  if (!accepts(p, to, item)) return fail(to && to.area === 'equip' ? t('That is not a {slot}.', { slot: t(equipKind(to.slot)) }) : t('It cannot go there.'));
  if (sameLoc(from, to)) return done({});
  const other = itemAt(p, to);
  if (other && !accepts(p, from, other)) return fail(t('Those two cannot swap places.'));
  const mid = { ...p, ...patchAt(p, from, other) };
  const end = { ...mid, ...patchAt(mid, to, item) };
  if (!offhandAllowed(end.equip.weapon, end.equip.offhand) && end.equip.weapon === p.equip.weapon) {
    return fail(t('That cannot be held alongside your weapon.'));
  }
  const settled = settleOffhand({ inv: end.inv, equip: end.equip });
  if (!settled) return fail(t('Your bag has no room for the offhand this weapon displaces.'));
  return done({ ...settled, stash: end.stash });
}

/** Remove the item at a location (to drop it on the ground). The item is returned as `item`. */
export function takeItem(p, loc) {
  const item = itemAt(p, loc);
  if (!item) return fail(t('Nothing there.'));
  return done(patchAt(p, loc, null), { item });
}
