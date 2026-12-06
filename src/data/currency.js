// Currency definitions. Ids are a stable contract used by drops, saves, leagues and the renderer.
// Each entry needs at least { name, color }. League-exclusive currencies carry `league`;
// basic currencies carry `w`, their relative weight when a monster drops one.
export const CURRENCY = {
  flux: { name: 'Stygian Water', color: '#9db4ff', w: 30, desc: 'Tempers a normal item into a magic one with one or two modifiers.' },
  gilding: { name: 'Golden Laurel', color: '#ffe169', w: 12, desc: 'Crowns a magic item as rare, keeping its modifiers and adding one more.' },
  catalyst: { name: "Tyche's Knucklebone", color: '#ff9a5a', w: 16, desc: 'Rerolls every modifier on a magic or rare item.' },
  rivet: { name: 'Ambrosia', color: '#ffd58a', w: 8, desc: 'Adds a random modifier to a magic or rare item with an open slot.' },
  solvent: { name: 'Draught of Lethe', color: '#c8c8c8', w: 12, desc: 'Strips every modifier, returning the item to normal.' },
  prism: { name: 'Scale of Themis', color: '#7fe9ff', w: 22, desc: 'Weighs anew the values of every modifier within its tier.' },
  // league-exclusive
  rite: { name: 'Rite Tithe', color: '#ff5a6a', league: 'rite', desc: 'Sacrifices one random modifier. Every modifier that remains is raised to the top of its tier.' },
  stasis: { name: 'Sand of Kronos', color: '#c9b8ff', league: 'stasis', desc: 'Freezes one random modifier. A frozen modifier survives every later craft. One per item.' },
  rift: { name: 'Rift Sliver', color: '#c06bff', league: 'rift', desc: 'Tears out one random modifier and pulls a different one of the same kind through in its place.' },
  undercroft: { name: 'Chthonic Ichor', color: '#5fd0a0', league: 'undercroft', desc: 'Raises the weakest modifier by one tier, even beyond what the item level allows.' },
  gauntlet: { name: "Victor's Obol", color: '#ff8a3c', league: 'gauntlet', desc: 'Adds a modifier of the best tier the item level allows to an open slot.' },
  demolition: { name: 'Relic Dust', color: '#e0c890', league: 'demolition', desc: 'Unearths a normal item as a rare with at least four modifiers.' },
  contagion: { name: 'Spore Oil', color: '#a6ff6e', league: 'contagion', desc: 'Overgrows the suffixes: every suffix is rerolled while prefixes are left untouched.' },
};

export const CURRENCY_IDS = Object.keys(CURRENCY);
/** True only for real currency ids (never inherited keys such as "constructor"). */
export const isCurrency = id => typeof id === 'string' && Object.hasOwn(CURRENCY, id);
export const LEAGUE_IDS = ['rite', 'stasis', 'rift', 'undercroft', 'gauntlet', 'demolition', 'contagion'];
export const BASIC_IDS = CURRENCY_IDS.filter(id => !CURRENCY[id].league);
export const MAX_CURRENCY = 999999;

/** Pick a basic currency id by drop weight. */
export function rollBasicCurrency(rng = Math.random) {
  let total = 0;
  for (const id of BASIC_IDS) total += CURRENCY[id].w;
  let roll = rng() * total;
  for (const id of BASIC_IDS) {
    roll -= CURRENCY[id].w;
    if (roll <= 0) return id;
  }
  return BASIC_IDS[BASIC_IDS.length - 1];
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
