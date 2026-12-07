// Which CASTER_MODELS entry (render3d/models/casters, contract in tools/MODELLING.md) stands for
// a placed caster, a minion, an aura or a curse. A skill may name its own with `skill.model`.
//   totem  spell → totem_herm, melee attack → totem_idol, other attack → totem_ballista
//   mine   mine_tooth, tinted by the skill's main damage type
//   trap   spell → trap_seal, otherwise trap_jaw
//   minion by skill (MINION_BY_SKILL), else by mode
//   aura   mark_laurel / mark_meander;  curse  mark_eye / mark_chain
import { SKILLS } from '../data/skills/index.js';

export const MINE_ELEMENT_KEYS = ['phys', 'fire', 'cold', 'lightning', 'styx'];
const MINION_BY_SKILL = { phalanx: 'minion_aspis', spartoi: 'minion_spartoi', gegenes: 'minion_golem', houndCall: 'minion_hound', shadeChorus: 'minion_shade' };
const MINION_BY_MODE = { chase: 'minion_hound', follow: 'minion_shade', post: 'minion_spartoi' };
const AURA_BY_ID = { aresBanner: 'mark_laurel', aegisHymn: 'mark_meander' };
const CURSE_BY_ID = { evilEye: 'mark_eye', stygianVow: 'mark_chain' };

/** The damage type a skill mostly deals: its largest base damage, else its first element tag. */
export function elementOf(skill) {
  const base = (skill && skill.base) || {};
  let best = null;
  for (const t of MINE_ELEMENT_KEYS) if ((base[t] || 0) > 0 && (!best || base[t] > base[best])) best = t;
  if (best) return best;
  const tags = (skill && skill.tags) || [];
  return MINE_ELEMENT_KEYS.find(t => tags.includes(t === 'phys' ? 'physical' : t)) || 'phys';
}

/** Model id for a placed caster record ({ kind, skill }). */
export function placedModelId(s) {
  const skill = SKILLS[s.skill] || {};
  if (skill.model && s.kind === skill.form) return skill.model;
  if (s.kind === 'mine') return 'mine_tooth';
  if (s.kind === 'trap') return skill.kind === 'spell' ? 'trap_seal' : 'trap_jaw';
  if (skill.kind === 'attack') return (skill.tags || []).includes('melee') ? 'totem_idol' : 'totem_ballista';
  return 'totem_herm';
}

/** Model id for a minion record ({ skill, mode }). */
export function minionModelId(s) {
  const skill = SKILLS[s.skill] || {};
  return skill.model || MINION_BY_SKILL[s.skill] || MINION_BY_MODE[s.mode] || 'minion_spartoi';
}

/** Model id for a reserved aura; alternates the two glyphs for auras without one. */
export const auraModelId = (id, i = 0) => AURA_BY_ID[id] || (i % 2 ? 'mark_meander' : 'mark_laurel');
export const curseModelId = id => CURSE_BY_ID[id] || 'mark_chain';
