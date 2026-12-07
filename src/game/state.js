// Player state, derived stats, and persistence.
import { computeSheet } from '../systems/stats.js';
import { EQUIP_SLOTS, INV_SIZE, itemMods, rollItem, sanitizeItem } from '../systems/loot.js';
import { STASH_SIZE, STASH_TABS, emptyStash } from '../systems/inventory.js';
import { CURRENCY_IDS, MAX_CURRENCY } from '../data/currency.js';
import { sanitizeEquip } from '../systems/equipRules.js';
import { passiveBudget, passivePointsLeft, passiveSources, sanitizePassives } from '../systems/passives.js';
import { RESERVATIONS } from '../data/skills/index.js';
import { activeEntries, activeReservations, starterSkills } from '../systems/loadout.js';
import { fixReserved, loadSkills, newSkillState, recomputeSkills, serializeSkills } from './skillState.js';
import { DEFAULT_SKIN, resolveSkinId } from '../data/skins.js';
import { sanitizeFilter } from '../systems/lootFilter.js';
import { CLASSES, DEFAULT_CLASS, classSources } from '../data/classes.js';
import { sanitizeAscension } from '../systems/ascend.js';
import { emptyLoom, sanitizeLoom } from '../systems/loom.js';
import { newRun, sanitizeRun } from '../systems/ladder.js';
import { CAMPAIGN, HUB } from '../data/zones.js';

const SAVE_KEY = 'theomachia-save-v1';
const LEGACY_KEYS = []; // saves from before the retelling used other classes and skills and are not read
// 4: the Greek-myth skill, support and skin rework. Older versions are not migrated (see parseSave).
const SAVE_VERSION = 4;

export const newStory = () => ({ reached: 0, cleared: 0, at: CAMPAIGN[0].id });

/** A fresh level-1 character of the given class (unknown or missing ids fall back to the default). */
export function newPlayer(classId = DEFAULT_CLASS) {
  const cls = CLASSES[typeof classId === 'string' && Object.hasOwn(CLASSES, classId) ? classId : DEFAULT_CLASS];
  const equip = Object.fromEntries(EQUIP_SLOTS.map(s => [s, null]));
  equip.weapon = rollItem(1, { rarity: 'normal', slot: 'weapon' });
  const p = {
    x: 0, y: 0, r: 14, ang: 0, level: 1, xp: 0, life: 1, mana: 1,
    ...newSkillState(cls),
    skin: DEFAULT_SKIN,
    equip, inv: new Array(INV_SIZE).fill(null), passives: [],
    // transient
    lockT: 0, castAnim: 0, dashCd: 0, dash: null, iframes: 0, channel: false, spin: 0, tickT: 0,
    walk: 0, moving: false, healT: 0, manaT: 0, noManaT: 0,
    flasks: { life: 3, mana: 3, prog: 0 },
    currency: {}, stash: emptyStash(),
    filter: sanitizeFilter(null), filterSeq: 0, sheetSeq: 0,
    classId: cls.id, ascendancy: null, ascNodes: [], ascPoints: 0, ascDepths: [],
    story: newStory(), loom: emptyLoom(), run: newRun(), chillT: 0, castType: null,
    castKind: null, castFamily: null, castLeft: 0, castTime: 0, weaponClass: null,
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
export const pointsLeft = p => passivePointsLeft(p);
/** Ids of the supports in effect on a skill (socket order). */
export const activeSupports = (p, skillId) => activeEntries(p, skillId).map(e => e.id);

/**
 * Every mod source feeding the base sheet; pass `equip` to preview different gear.
 * `auras: false` leaves out aura bundles (the sheet of a totem or minion outside their reach).
 */
export function sheetSources(p, equip = p.equip, { auras = true } = {}) {
  const reserved = activeReservations(p).filter(id => auras || RESERVATIONS[id].kind !== 'aura');
  return [
    ...passiveSources(p.passives),
    ...EQUIP_SLOTS.flatMap(s => itemMods(equip[s])),
    ...reserved.map(id => RESERVATIONS[id].mods),
    classSources(p),
    ...(p.buffs || []).map(b => b.mods),
  ];
}

/** Rebuild every derived stat from passives, gear, reservations, supports and links. */
export function recompute(p) {
  p.sheetSeq = (p.sheetSeq || 0) + 1;
  const sources = sheetSources(p);
  const ctx = { conds: p.conds || {}, counts: p.counts || {} };
  p.sheet = computeSheet(sources, p.level, ctx);
  const allySources = (p.reserved || []).length ? sheetSources(p, p.equip, { auras: false }) : sources;
  recomputeSkills(p, sources, allySources, ctx);
  p.life = Math.min(p.life, p.sheet.maxLife);
  p.mana = Math.min(p.mana, p.manaCap);
}

/** Plain-data snapshot of everything worth persisting. */
export function serializeGame(g) {
  const p = g.player;
  return {
    v: SAVE_VERSION, story: p.story, loom: p.loom, run: p.run, level: p.level, xp: p.xp, ...serializeSkills(p),
    skin: p.skin, equip: p.equip, inv: p.inv, passives: p.passives,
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

/** True when there is a save this version can read: an old, future or corrupt one is not offered. */
export function hasSave() {
  return loadGame() !== null;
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
  loadSkills(p, d, starterSkills(CLASSES[p.classId]));
  p.skin = resolveSkinId(d.skin);
  if (isObj(d.equip)) {
    for (const s of EQUIP_SLOTS) {
      const it = sanitizeItem(d.equip[s]);
      p.equip[s] = it && it.slot === equipSlotOf(s) ? it : null;
    }
    p.equip = sanitizeEquip(p.equip); // an offhand the weapon does not allow is dropped
  }
  if (Array.isArray(d.inv)) p.inv = p.inv.map((_, i) => sanitizeItem(d.inv[i]));
  p.stash = loadStash(d.stash);
  p.filter = sanitizeFilter(d.filter);
  p.currency = loadCurrency(d.currency);
  p.loom = sanitizeLoom(d.loom);
  if (p.loom.opened && int(isObj(d.story) ? d.story.cleared : 0, 0, 99, 0) < CAMPAIGN.length) p.loom = { ...p.loom, opened: false };
  p.story = loadStory(d.story, p.loom.opened);
  p.run = sanitizeRun(d.run);
  p.passives = sanitizePassives(d.passives, p.classId, passiveBudget(p.level, p.story)); // the budget needs the story
  recompute(p);
  fixReserved(p, d.reserved);
  recompute(p);
  p.life = p.sheet.maxLife;
  p.mana = p.manaCap;
  return { player: p, zone: p.story.at };
}

/** Load the saved game, if there is a readable one. */
export function loadGame() {
  for (const key of [SAVE_KEY, ...LEGACY_KEYS]) {
    let save = null;
    try { save = parseSave(readKey(key)); } catch (err) { save = null; } // unreadable data never stops the title screen
    if (save) return save;
  }
  return null;
}
