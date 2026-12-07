// The Spells area as a vfx layer: its own pooled meshes (spells.js) drawn every frame for the
// spell world, plus the fx-record entries the shared SKILL_VFX table dispatches to it.
import { SPELL_FX_KINDS, createSpellVfx } from './spells.js';

/** make(scene, kit) for SKILL_VFX_LAYERS; it leaves its fx drawers on the kit for SPELLS_VFX. */
export function spellsLayer(scene, kit) {
  const layer = createSpellVfx(scene, kit);
  kit.spellFx = layer.fx;
  return layer;
}

/** fx kind → draw(kit, f, k): forwards to the layer built for this renderer (no-op without one). */
export const SPELLS_VFX = Object.freeze(Object.fromEntries(SPELL_FX_KINDS.map(kind => [kind, (kit, f, k) => {
  if (kit && kit.spellFx) kit.spellFx[kind](f, k);
}])));
