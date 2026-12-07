// Armour pieces and offhands. A base's defence family decides which defences it carries:
// ar (Armour), ev (Evasion), ae (Aegis) or one of the three hybrids. Base names are a tier
// qualifier (material) followed by the piece's noun for its slot and family.

/** Defence families and the defences each one carries. */
export const DEFENCE_FAMILIES = {
  ar: ['armour'], ev: ['evasion'], ae: ['aegis'],
  ar_ev: ['armour', 'evasion'], ar_ae: ['armour', 'aegis'], ev_ae: ['evasion', 'aegis'],
};
export const FAMILY_IDS = Object.keys(DEFENCE_FAMILIES);
const DEF_TAG = { armour: 'ar', evasion: 'ev', aegis: 'ae' };

/** Drop levels per tier: pure families have four bases, hybrids three. */
const PURE_DROPS = [1, 11, 22, 33];
const HYBRID_DROPS = [6, 18, 30];

const QUALIFIERS = {
  ar: ['Bronze', 'Iron', 'Orichalcum', 'Adamantine'],
  ev: ['Goatskin', 'Deerhide', 'Lionhide', 'Nemean'],
  ae: ['Linen', 'Byssus', 'Silvered', 'Starwoven'],
  ar_ev: ['Hoplite', 'Phalanx', 'Myrmidon'],
  ar_ae: ['Votive', 'Temple', 'Oracle'],
  ev_ae: ['Dusk', 'Moonlit', 'Nyx-woven'],
};

const NOUNS = {
  helm: { ar: 'Corinthian Helm', ev: 'Pilos', ae: 'Circlet', ar_ev: 'Thracian Helm', ar_ae: 'Crested Helm', ev_ae: 'Hood' },
  body: { ar: 'Cuirass', ev: 'Exomis', ae: 'Chiton', ar_ev: 'Linothorax', ar_ae: 'Panoply', ev_ae: 'Himation' },
  gloves: { ar: 'Gauntlets', ev: 'Hand Wraps', ae: 'Mitts', ar_ev: 'Bracers', ar_ae: 'Vambraces', ev_ae: 'Gloves' },
  boots: { ar: 'Greaves', ev: 'Endromides', ae: 'Sandals', ar_ev: 'Knemides', ar_ae: 'Sabatons', ev_ae: 'Krepides' },
};

/** Share of a body armour's defence each slot carries. */
const SLOT_SCALE = { body: 1, helm: 0.55, gloves: 0.4, boots: 0.4, offhand: 0.75 };

const pureArmour = drop => 22 + 6.2 * drop;   // armour and evasion share one curve
const pureAegis = drop => 10 + 2.4 * drop;

/** Defence values of a base of this family, slot and drop level. Hybrids get 60% of each. */
export function defenceFor(fam, slot, drop) {
  const kinds = DEFENCE_FAMILIES[fam];
  const share = kinds.length > 1 ? 0.6 : 1;
  const out = {};
  for (const k of kinds) {
    const raw = k === 'aegis' ? pureAegis(drop) : pureArmour(drop);
    out[k] = Math.max(1, Math.round(raw * share * SLOT_SCALE[slot]));
  }
  return out;
}

const famTags = fam => [fam, ...DEFENCE_FAMILIES[fam].map(k => DEF_TAG[k])];

// Running boots of the evasion line carry a little movement speed.
const IMPLICIT = { boots: { ev: { moveSpeed: 4 } } };

function piece(slot, fam, i) {
  const drops = fam.includes('_') ? HYBRID_DROPS : PURE_DROPS;
  const imp = (IMPLICIT[slot] && IMPLICIT[slot][fam]) || {};
  return {
    name: `${QUALIFIERS[fam][i]} ${NOUNS[slot][fam]}`, slot, fam, drop: drops[i],
    tags: [slot, 'armourPiece', ...famTags(fam)], def: defenceFor(fam, slot, drops[i]), imp,
  };
}

export const ARMOUR_BASES = Object.keys(NOUNS).flatMap(slot => FAMILY_IDS.flatMap(fam =>
  QUALIFIERS[fam].map((_, i) => piece(slot, fam, i))));

// ── offhands ──
// [name, family, drop, block, implicit]
const SHIELDS = [
  ['Bronze Hoplon', 'ar', 1, 24, {}], ['Iron Hoplon', 'ar', 15, 25, {}], ['Adamantine Hoplon', 'ar', 30, 26, { allRes: 6 }],
  ['Wicker Pelte', 'ev', 1, 26, {}], ['Hide Pelte', 'ev', 15, 27, {}], ['Lionhide Pelte', 'ev', 30, 28, { allRes: 6 }],
  ['Votive Disc', 'ae', 1, 20, {}], ['Oracle Disc', 'ae', 15, 21, {}], ['Moon Disc', 'ae', 30, 22, { allRes: 6 }],
  ['Boeotian Shield', 'ar_ev', 10, 25, {}], ['Dipylon Shield', 'ar_ev', 28, 26, { allRes: 4 }],
  ['Temple Aspis', 'ar_ae', 10, 23, {}], ['Sacred Aspis', 'ar_ae', 28, 24, { allRes: 4 }],
  ['Dusk Pelte', 'ev_ae', 10, 24, {}], ['Nyx Pelte', 'ev_ae', 28, 25, { allRes: 4 }],
];

const QUIVERS = [
  ['Hide Quiver', 1, { addPhysToAttacks: 3 }], ['Cretan Quiver', 10, { incProjSpeed: 15 }],
  ['Scythian Gorytos', 20, { critChance: 25 }], ['Amazon Gorytos', 30, { life: 40 }],
];

const FOCI = [
  ['Clay Lamp', 1, 8, { incSpell: 6 }], ['Bronze Mirror', 10, 20, { incSpell: 10 }],
  ["Oracle's Bowl", 20, 35, { incSpell: 14 }], ['Orphic Tablet', 30, 50, { incSpell: 18 }],
];

export const OFFHAND_BASES = [
  ...SHIELDS.map(([name, fam, drop, block, imp]) => ({
    name, slot: 'offhand', cls: 'shield', fam, drop, imp,
    tags: ['offhand', 'shield', 'armourPiece', ...famTags(fam)], def: { ...defenceFor(fam, 'offhand', drop), block },
  })),
  ...QUIVERS.map(([name, drop, imp]) => ({ name, slot: 'offhand', cls: 'quiver', drop, imp, tags: ['offhand', 'quiver'] })),
  ...FOCI.map(([name, drop, aegis, imp]) => ({
    name, slot: 'offhand', cls: 'focus', fam: 'ae', drop, imp, tags: ['offhand', 'focus', 'caster', 'ae'], def: { aegis },
  })),
];
