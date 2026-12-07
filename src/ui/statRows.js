// The character panel's attribute list, grouped into defence, offence and charges. Labels are
// English source strings for t(); values are already formatted.
import { DAMAGE_TYPES } from '../systems/combatConst.js';
import { evadeChance, monsterAccuracy, playerRes, resPenalty } from '../systems/damage.js';

const pct = v => `${Math.round(v)}%`;
const RES_ROWS = [['fire', 'Fire resistance'], ['cold', 'Cold resistance'], ['lightning', 'Lightning resistance'], ['styx', 'Styx resistance']];
const DMG_ROWS = { phys: 'Physical damage', fire: 'Fire damage', lightning: 'Lightning damage', cold: 'Cold damage', styx: 'Styx damage' };

function defenceRows(g, p) {
  const s = p.sheet, pen = resPenalty(g.zone), level = g.depth || p.level;
  const rows = [
    ['Life', s.maxLife], ['Mana', `${p.manaCap} / ${s.maxMana}`],
    ['Life regen', `${s.lifeRegen.toFixed(1)}/s`], ['Mana regen', `${s.manaRegen.toFixed(1)}/s`],
  ];
  if (s.maxAegis > 0) rows.push(['Aegis', `${s.maxAegis} (${s.aegisDelay.toFixed(1)}s)`]);
  rows.push(['Armour', Math.round(s.armour)]);
  if (s.physReduction > 0) rows.push(['Physical damage reduction', pct(s.physReduction)]);
  rows.push(['Evasion', `${Math.round(s.evasion)} (${pct(evadeChance(s.evasion, monsterAccuracy(level)) * 100)})`]);
  if (s.block > 0) rows.push(['Block chance', pct(s.block)]);
  if (s.dodge > 0) rows.push(['Dodge chance', pct(s.dodge)]);
  for (const [type, label] of RES_ROWS) rows.push([label, `${pct(playerRes(s, type, pen))} / ${pct(s.maxRes[type])}`]);
  rows.push(['Movement speed', Math.round(s.moveSpeed)]);
  return rows;
}

function offenceRows(p) {
  const s = p.sheet;
  const rows = [
    ['Skill speed', pct(s.speed * 100)],
    ['Crit chance', `${s.critChance.toFixed(1)}%`], ['Crit multiplier', pct(s.critMulti * 100)],
    ['Skill damage (more)', pct(s.damageMore * 100)],
  ];
  for (const type of DAMAGE_TYPES) rows.push([DMG_ROWS[type], `+${pct(s.inc[type])}`]);
  rows.push(
    ['Damage over time', `×${s.ail.ignite.mult.toFixed(2)} / ×${s.ail.bleed.mult.toFixed(2)} / ×${s.ail.poison.mult.toFixed(2)}`],
    ['Extra projectiles', `+${s.projectiles}`], ['Extra chains', `+${s.chain}`], ['Area of effect', pct(s.area * 100)],
    ['Herald damage', `+${pct(s.heraldInc)} × ${s.heraldMore.toFixed(2)}`], ['Item rarity', `+${pct(s.rarity)}`],
  );
  return rows;
}

function chargeRows(p) {
  const s = p.sheet, c = p.charges || {};
  return [['Fury', 'fury'], ['Insight', 'insight'], ['Resolve', 'resolve']]
    .map(([label, k]) => [label, `${c[k] || 0} / ${s.charges.max[k]}`]);
}

/** [[group label, [[row label, value], …]], …] */
export function statGroups(g) {
  const p = g.player;
  return [['Defence', defenceRows(g, p)], ['Offence', offenceRows(p)], ['Charges', chargeRows(p)]];
}
