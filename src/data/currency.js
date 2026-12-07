// Currency definitions. Ids are a stable contract used by drops, saves, leagues and the renderer.
// Each entry needs { name, color, desc, kind }. kind: 'basic' (plain crafting orbs), 'essence'
// (a guaranteed affix), 'meta' (seals and the Styx dip), 'respec' (passive tree), 'league'.
// Monster-dropped kinds carry `w` (relative drop weight) and `minLevel` (first zone level).
// Essences name the affix families they guarantee, best first: the first one that can roll on
// the item is used.
const basic = (name, color, w, minLevel, desc) => ({ name, color, w, minLevel, desc, kind: 'basic' });
const essence = (name, color, families, desc) => ({ name, color, w: 2, minLevel: 8, families, desc, kind: 'essence' });

export const CURRENCY = {
  castalia: basic('Castalian Spring Water', '#9db4ff', 30, 1, 'Tempers a normal item into a magic one with one or two modifiers.'),
  laurel: basic('Golden Laurel', '#ffe169', 12, 1, 'Crowns a magic item as rare, keeping its modifiers and adding one more.'),
  knucklebone: basic("Tyche's Knucklebone", '#ff9a5a', 16, 3, 'Rerolls every modifier on a magic or rare item.'),
  ambrosia: basic('Ambrosia', '#ffd58a', 8, 3, 'Adds a random modifier to a magic or rare item with an open slot.'),
  lethe: basic('Draught of Lethe', '#c8c8c8', 12, 1, 'Strips every modifier, returning the item to normal.'),
  themis: basic('Scale of Themis', '#7fe9ff', 22, 1, 'Weighs anew the values of every modifier within its tier.'),
  promethean: basic('Promethean Ember', '#ff7a3c', 6, 6, 'Kindles a normal item straight into a rare one.'),

  tearAsclepius: essence('Tear of Asclepius', '#e05a5a', ['life'], 'Remakes a normal or rare item as rare, with a strong maximum Life modifier guaranteed.'),
  tearHephaestus: essence('Tear of Hephaestus', '#ff8a3c', ['fireRes'], 'Remakes a normal or rare item as rare, with a strong Fire Resistance modifier guaranteed.'),
  tearBoreas: essence('Tear of Boreas', '#8fd3ff', ['coldRes'], 'Remakes a normal or rare item as rare, with a strong Cold Resistance modifier guaranteed.'),
  tearZeus: essence('Tear of Zeus', '#fff07a', ['lightningRes'], 'Remakes a normal or rare item as rare, with a strong Lightning Resistance modifier guaranteed.'),
  tearAres: essence('Tear of Ares', '#c0392b', ['localIncPhys', 'addPhysToAttacks', 'incPhys'], 'Remakes a normal or rare item as rare, with a strong Physical Damage modifier guaranteed.'),
  tearHermes: essence('Tear of Hermes', '#7fffd4', ['moveSpeed', 'localAttackSpeed', 'incAttackSpeed', 'incCastSpeed'], 'Remakes a normal or rare item as rare, with a strong speed modifier guaranteed.'),
  tearHecate: essence('Tear of Hecate', '#b07aff', ['incSpellDamage', 'incSpellDamage2h', 'addFireToSpells', 'incElemental'], 'Remakes a normal or rare item as rare, with a strong spell modifier guaranteed.'),
  tearAthena: essence('Tear of Athena', '#e0e0ff', ['localAegis', 'localArmour', 'localEvasion', 'aegisJewel'], 'Remakes a normal or rare item as rare, with a strong defence modifier guaranteed.'),

  sealArchon: { name: "Archon's Seal", color: '#d4b26a', w: 1, minLevel: 20, kind: 'meta', seal: 'prefix', desc: 'Seals the prefixes of a rare item: they survive every reroll and strip. Takes a suffix slot, and is spent by the next craft that rerolls or strips.' },
  sealEphor: { name: "Ephor's Seal", color: '#a6b4d4', w: 1, minLevel: 20, kind: 'meta', seal: 'suffix', desc: 'Seals the suffixes of a rare item: they survive every reroll and strip. Takes a prefix slot, and is spent by the next craft that rerolls or strips.' },
  styxPhial: { name: 'Phial of the Styx', color: '#3e5a6e', w: 3, minLevel: 12, kind: 'meta', desc: 'Dips an item in the Styx. Something powerful may happen, or it may be ruined. Either way, it can never be changed again.' },

  asphodel: { name: 'Asphodel Seed', color: '#e8e0c8', w: 4, minLevel: 3, kind: 'respec', desc: 'Unlearns one allocated passive skill point.' },

  // league-exclusive
  rite: { name: 'Rite Tithe', color: '#ff5a6a', league: 'rite', kind: 'league', desc: 'Sacrifices one random modifier. Every modifier that remains is raised to the top of its tier.' },
  stasis: { name: 'Sand of Kronos', color: '#c9b8ff', league: 'stasis', kind: 'league', desc: 'Freezes one random modifier. A frozen modifier survives every later craft. One per item.' },
  rift: { name: 'Rift Sliver', color: '#c06bff', league: 'rift', kind: 'league', desc: 'Tears out one random modifier and pulls a different one of the same kind through in its place.' },
  undercroft: { name: 'Chthonic Ichor', color: '#5fd0a0', league: 'undercroft', kind: 'league', desc: 'Raises the weakest modifier by one tier, even beyond what the item level allows.' },
  gauntlet: { name: "Victor's Obol", color: '#ff8a3c', league: 'gauntlet', kind: 'league', desc: 'Adds a modifier of the best tier the item level allows to an open slot.' },
  demolition: { name: 'Relic Dust', color: '#e0c890', league: 'demolition', kind: 'league', desc: 'Unearths a normal item as a rare with at least four modifiers.' },
  contagion: { name: 'Spore Oil', color: '#a6ff6e', league: 'contagion', kind: 'league', desc: 'Overgrows the suffixes: every suffix is rerolled while prefixes are left untouched.' },
};

/** Old (pre-v0.4) currency ids and the ids that replaced them. */
export const CURRENCY_RENAMES = Object.freeze({
  flux: 'castalia', gilding: 'laurel', catalyst: 'knucklebone', rivet: 'ambrosia', solvent: 'lethe', prism: 'themis',
});

/** The currency the passive tree spends to unlearn a point. */
export const RESPEC_CURRENCY = 'asphodel';

export const CURRENCY_IDS = Object.keys(CURRENCY);
/** True only for real currency ids (never inherited keys such as "constructor"). */
export const isCurrency = id => typeof id === 'string' && Object.hasOwn(CURRENCY, id);
export const LEAGUE_IDS = ['rite', 'stasis', 'rift', 'undercroft', 'gauntlet', 'demolition', 'contagion'];
export const BASIC_IDS = CURRENCY_IDS.filter(id => CURRENCY[id].kind === 'basic');
export const ESSENCE_IDS = CURRENCY_IDS.filter(id => CURRENCY[id].kind === 'essence');
export const META_IDS = CURRENCY_IDS.filter(id => CURRENCY[id].kind === 'meta');
/** Every currency a monster can drop (all but league currency). */
export const DROP_IDS = CURRENCY_IDS.filter(id => CURRENCY[id].w > 0 && !CURRENCY[id].league);
export const MAX_CURRENCY = 999999;

/** Pick a monster-dropped currency id by weight, among those unlocked at this zone level. */
export function rollBasicCurrency(rng = Math.random, level = 1) {
  const lvl = Number.isFinite(level) ? level : 1;
  const open = DROP_IDS.filter(id => CURRENCY[id].minLevel <= lvl);
  let total = 0;
  for (const id of open) total += CURRENCY[id].w;
  let roll = rng() * total;
  for (const id of open) {
    roll -= CURRENCY[id].w;
    if (roll <= 0) return id;
  }
  return open[open.length - 1];
}

/** Add counts to a currency map, returning a new map. Unknown ids and junk counts are ignored. */
export function addCurrency(wallet, gains) {
  const out = { ...wallet };
  for (const id of Object.keys(gains || {})) {
    const n = Math.floor(gains[id]);
    if (!isCurrency(id) || !Number.isFinite(n) || n === 0) continue;
    out[id] = Math.min(MAX_CURRENCY, Math.max(0, (out[id] || 0) + n));
  }
  return out;
}
