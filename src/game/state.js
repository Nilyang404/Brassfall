// Player state, derived stats, and persistence.
import { computeSheet } from '../systems/stats.js';
import { EQUIP_SLOTS, INV_SIZE, itemMods, rollItem, sanitizeItem } from '../systems/loot.js';
import { STASH_SIZE, STASH_TABS, emptyStash } from '../systems/inventory.js';
import { CURRENCY_IDS, MAX_CURRENCY } from '../data/currency.js';
import { PASSIVES } from '../data/passives.js';
import { HERALDS, HERALD_RESERVE, SKILLS, SKILL_IDS, SLOT_KEYS, SUPPORTS, socketCount, supportFits } from '../data/skills.js';
import { SKINS } from '../data/skins.js';
import { sanitizeFilter } from '../systems/lootFilter.js';
import { CLASSES, DEFAULT_CLASS, classSources } from '../data/classes.js';
import { sanitizeAscension } from '../systems/ascend.js';
import { emptyLoom, sanitizeLoom } from '../systems/loom.js';
import { newRun, sanitizeRun } from '../systems/ladder.js';
import { CAMPAIGN, HUB } from '../data/zones.js';

const SAVE_KEY = 'theomachia-save-v1';
const LEGACY_KEYS = []; // saves from before the retelling used other classes and skills and are not read
const SAVE_VERSION = 3;

export const newStory = () => ({ reached: 0, cleared: 0, at: CAMPAIGN[0].id });

/** A fresh level-1 character of the given class (unknown or missing ids fall back to the default). */
export function newPlayer(classId = DEFAULT_CLASS) {
  const cls = CLASSES[typeof classId === 'string' && Object.hasOwn(CLASSES, classId) ? classId : DEFAULT_CLASS];
  const equip = Object.fromEntries(EQUIP_SLOTS.map(s => [s, null]));
  equip.weapon = rollItem(1, { rarity: 'normal', slot: 'weapon' });
  const p = {
    x: 0, y: 0, r: 14, ang: 0, level: 1, xp: 0, life: 1, mana: 1,
    slots: Object.fromEntries(SLOT_KEYS.map(k => [k, cls.slots[k] ?? null])),
    supports: Object.fromEntries(SKILL_IDS.map(id => [id, []])),
    heralds: Object.fromEntries(Object.keys(HERALDS).map(h => [h, cls.heralds.includes(h)])),
    skin: 'automaton',
    equip, inv: new Array(INV_SIZE).fill(null), passives: [],
    // transient
    lockT: 0, castAnim: 0, dashCd: 0, dash: null, iframes: 0, channel: false, spin: 0, tickT: 0,
    walk: 0, moving: false, healT: 0, manaT: 0, noManaT: 0,
    flasks: { life: 3, mana: 3, prog: 0 },
    currency: {}, stash: emptyStash(),
    filter: sanitizeFilter(null), filterSeq: 0, sheetSeq: 0,
    classId: cls.id, ascendancy: null, ascNodes: [], ascPoints: 0, ascDepths: [],
    story: newStory(), loom: emptyLoom(), run: newRun(), chillT: 0, castType: null,
    // context for conditional modifiers (see game/conditions.js)
    conds: {}, counts: {}, ctxKey: '', ctxT: 0, killTimes: [], lastHurt: -99, buffs: [], cds: {},
    dead: false, sheet: null, skillSheets: {}, manaCap: 1,
  };
  recompute(p);
  p.life = p.sheet.maxLife;
  p.mana = p.manaCap;
  return p;
}

export const equipSlotOf = slot => (slot === 'ring1' || slot === 'ring2' ? 'ring' : slot);
export const pointsLeft = p => p.level - p.passives.length;
export const activeSupports = (p, skillId) =>
  (p.supports[skillId] || []).slice(0, socketCount(p.level)).filter(s => s && supportFits(s, skillId));

/** Every mod source feeding the base sheet; pass `equip` to preview different gear. */
export function sheetSources(p, equip = p.equip) {
  return [
    ...p.passives.map(id => PASSIVES[id] && PASSIVES[id].mods),
    ...EQUIP_SLOTS.flatMap(s => itemMods(equip[s])),
    ...Object.keys(HERALDS).filter(h => p.heralds[h]).map(h => HERALDS[h].mods),
    classSources(p),
    ...(p.buffs || []).map(b => b.mods),
  ];
}

/** Rebuild every derived stat from passives, gear, heralds and supports. */
export function recompute(p) {
  p.sheetSeq = (p.sheetSeq || 0) + 1;
  const sources = sheetSources(p);
  const ctx = { conds: p.conds || {}, counts: p.counts || {} };
  p.sheet = computeSheet(sources, p.level, ctx);
  p.skillSheets = Object.fromEntries(SKILL_IDS.map(id =>
    [id, computeSheet([...sources, ...activeSupports(p, id).map(s => SUPPORTS[s].mods)], p.level, { ...ctx, tags: SKILLS[id].tags })]));
  const reserved = Math.min(0.95, Object.keys(HERALDS).filter(h => p.heralds[h]).length * HERALD_RESERVE * p.sheet.reserveMult);
  p.manaCap = Math.max(1, Math.round(p.sheet.maxMana * (1 - reserved)));
  p.life = Math.min(p.life, p.sheet.maxLife);
  p.mana = Math.min(p.mana, p.manaCap);
}

/** Plain-data snapshot of everything worth persisting. */
export function serializeGame(g) {
  const p = g.player;
  return {
    v: SAVE_VERSION, story: p.story, loom: p.loom, run: p.run, level: p.level, xp: p.xp, slots: p.slots, supports: p.supports,
    heralds: p.heralds, skin: p.skin, equip: p.equip, inv: p.inv, passives: p.passives,
    currency: p.currency, stash: p.stash, filter: p.filter,
    classId: p.classId, ascendancy: p.ascendancy, ascNodes: p.ascNodes, ascDepths: p.ascDepths,
  };
}

export function saveGame(g) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(serializeGame(g)));
    return true;
  } catch (err) {
    return false; // storage unavailable or full: play continues unsaved
  }
}

function readKey(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch (err) { return null; }
}

export function hasSave() {
  return [SAVE_KEY, ...LEGACY_KEYS].some(k => {
    try { return !!localStorage.getItem(k); } catch (err) { return false; }
  });
}

export function clearSave() {
  for (const k of [SAVE_KEY, ...LEGACY_KEYS]) {
    try { localStorage.removeItem(k); } catch (err) { /* nothing to clear */ }
  }
}

const int = (v, lo, hi, dflt) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.floor(v))) : dflt);
const known = (table, id) => typeof id === 'string' && Object.hasOwn(table, id);
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);

function migrate(d) {
  return isObj(d) && d.v === SAVE_VERSION ? d : null;
}

/** Campaign progress from untrusted data. A thread or arena is never resumed: you wake at the Loom. */
function loadStory(raw, loomOpened) {
  const out = newStory();
  if (!isObj(raw)) return out;
  out.cleared = int(raw.cleared, 0, CAMPAIGN.length, 0);
  out.reached = int(raw.reached, 0, CAMPAIGN.length - 1, 0);
  const open = Math.min(CAMPAIGN.length - 1, Math.max(out.reached, out.cleared));
  const i = CAMPAIGN.findIndex(z => z.id === raw.at);
  if (raw.at === HUB.id && loomOpened) out.at = HUB.id;
  else out.at = CAMPAIGN[i >= 0 && i <= open ? i : open].id;
  return out;
}

function loadCurrency(raw) {
  const out = {};
  if (!isObj(raw)) return out;
  for (const id of CURRENCY_IDS) {
    const n = Object.hasOwn(raw, id) ? int(raw[id], 0, MAX_CURRENCY, 0) : 0;
    if (n > 0) out[id] = n;
  }
  return out;
}

function loadStash(raw) {
  const tabs = Array.isArray(raw) ? raw : [];
  return Array.from({ length: STASH_TABS }, (_, t) => {
    const list = Array.isArray(tabs[t]) ? tabs[t] : [];
    return Array.from({ length: STASH_SIZE }, (_, i) => sanitizeItem(list[i]));
  });
}

/** Build a player from untrusted save data, validating every field. Returns { player, zone } or null. */
export function parseSave(raw) {
  const d = migrate(raw);
  if (!d) return null;
  const p = newPlayer(known(CLASSES, d.classId) ? d.classId : DEFAULT_CLASS);
  Object.assign(p, sanitizeAscension(p.classId, d));
  p.level = int(d.level, 1, 200, 1);
  p.xp = int(d.xp, 0, 1e12, 0);
  if (isObj(d.slots)) {
    const used = new Set();
    for (const k of SLOT_KEYS) {
      const id = d.slots[k];
      p.slots[k] = known(SKILLS, id) && !used.has(id) ? id : null;
      if (p.slots[k]) used.add(id);
    }
  }
  if (isObj(d.supports)) {
    const used = new Set();
    for (const id of SKILL_IDS) {
      const list = Array.isArray(d.supports[id]) ? d.supports[id].slice(0, 4) : [];
      p.supports[id] = list.map(s => (known(SUPPORTS, s) && !used.has(s) && used.add(s) ? s : null));
    }
  }
  if (isObj(d.heralds)) for (const h of Object.keys(HERALDS)) p.heralds[h] = !!d.heralds[h];
  if (known(SKINS, d.skin)) p.skin = d.skin;
  if (isObj(d.equip)) {
    for (const s of EQUIP_SLOTS) {
      const it = sanitizeItem(d.equip[s]);
      p.equip[s] = it && it.slot === equipSlotOf(s) ? it : null;
    }
  }
  if (Array.isArray(d.inv)) p.inv = p.inv.map((_, i) => sanitizeItem(d.inv[i]));
  p.stash = loadStash(d.stash);
  p.filter = sanitizeFilter(d.filter);
  p.currency = loadCurrency(d.currency);
  if (Array.isArray(d.passives)) {
    const unique = [...new Set(d.passives.filter(id => known(PASSIVES, id) && id !== 'start'))];
    p.passives = unique.slice(0, p.level);
  }
  recompute(p);
  p.life = p.sheet.maxLife;
  p.mana = p.manaCap;
  p.loom = sanitizeLoom(d.loom);
  if (p.loom.opened && int(isObj(d.story) ? d.story.cleared : 0, 0, 99, 0) < CAMPAIGN.length) p.loom = { ...p.loom, opened: false };
  p.story = loadStory(d.story, p.loom.opened);
  p.run = sanitizeRun(d.run);
  return { player: p, zone: p.story.at };
}

/** Load the saved game, if there is a readable one. */
export function loadGame() {
  for (const key of [SAVE_KEY, ...LEGACY_KEYS]) {
    const save = parseSave(readKey(key));
    if (save) return save;
  }
  return null;
}
