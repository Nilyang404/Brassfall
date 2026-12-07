// Model registry for the renderer. Every model faces +X and stands on y = 0.
// A model is { root, mats, anim(entity, rig) }; `mats` are the body materials that
// flash / tint / petrify with the entity's state. `rig.move` (0..1) is how fast it is walking.
import { HEROES, MONSTER_MODELS } from './models/index.js';

/** The model for an enemy shape; an unknown shape falls back to the plainest monster. */
export const enemyModel = shape => (MONSTER_MODELS[shape] || MONSTER_MODELS.satyr)();
/** The hero model for a class id: { root, metal, accent, anim(player, time) }. */
export const heroModel = classId => (HEROES[classId] || HEROES.hoplite)();

const AURA = { magic: 0x4f8cff, rare: 0xffc22a, boss: 0xff4a2a };

/** Apply flash / tint / frozen / rarity state to a model (cheap when unchanged). */
export function setEnemyState(model, e, forceFlash = false) {
  const flash = forceFlash || e.flash > 0;
  const key = `${flash ? 1 : 0}${e.frozen ? 1 : 0}${e.tint || ''}${e.rarity}${forceFlash ? 'd' : ''}`;
  if (key === model.stateKey) return;
  model.stateKey = key;
  for (const m of model.mats) {
    const u = m.userData;
    if (e.frozen) m.color.setHex(0x9aa0aa); else m.color.copy(u.c0);
    if (flash) { m.emissive.setRGB(1, 1, 1); m.emissiveIntensity = 1; }
    else if (e.tint && !e.frozen) { m.emissive.set(e.tint); m.emissiveIntensity = 0.45; }
    else { m.emissive.copy(u.e0); m.emissiveIntensity = u.i0; }
  }
  const a = AURA[e.rarity];
  model.aura.visible = !!a && !forceFlash;
  if (a) { model.aura.material.color.setHex(a); model.aura.scale.setScalar(e.def.r * 1.45); }
}

// Summoned allies wear a monster's body at a smaller size (see actors.syncSentries).
const ALLY = { post: ['spartoi', 0.95], chase: ['hellhound', 0.8], follow: ['shade', 0.9] };
export function allyModel(mode) {
  const [shape, size] = ALLY[mode] || ALLY.post;
  const m = enemyModel(shape);
  m.aura.visible = false;
  return { root: m.root, anim: m.anim, size };
}

// Encounter props and the portal live in props.js; re-exported here for the renderer.
export { portalModel, propModel } from './props.js';
