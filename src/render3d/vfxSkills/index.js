// Per-skill comic effects, keyed by fx kind (the `kind` of a record added with fx/effects.js addFx).
// Each area module exports a table of draw(kit, f, k, g) functions; render3d/vfx.js calls the one
// whose key matches a record it does not draw itself. `kit` is the shared pooled toolset:
// { beams, ghostBeams, dots, halo, puffs, crowns, debris, disc, star }.
import { ALLIES_VFX } from './allies.js';
import { SUPPORTS_VFX } from './supports.js';
import { MELEE_VFX } from './melee.js';
import { SPELLS_VFX, spellsLayer } from './spellsLayer.js';
import { RANGED_VFX, rangedLayer } from './ranged.js';

export const SKILL_VFX = Object.freeze({ ...ALLIES_VFX, ...MELEE_VFX, ...SUPPORTS_VFX, ...SPELLS_VFX, ...RANGED_VFX });

/**
 * Layers that need their own pooled meshes or draw every frame (not only per fx record):
 * make(scene, kit) → { begin(), draw(g), end() }, called by render3d/vfx.js around its own pass.
 */
export const SKILL_VFX_LAYERS = Object.freeze([spellsLayer, rangedLayer]);
