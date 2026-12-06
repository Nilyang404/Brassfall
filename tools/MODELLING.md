# Modelling brief — THEOMACHIA characters and monsters

The game is a browser ARPG (Three.js, no build step) seen from a tilted top-down camera. Every
character is modelled **in code** from primitives with the kit in `src/render3d/modelkit.js`.
There are no imported meshes. Read the kit first: it documents every helper
(`part`, `group`, `limb`, `lathe`, `sweep`, `drape`, `chain`, `fan`, `eyes`, `paint`, `lit`,
`ghost`, `glass`, `finish`, and the shared geometries in `G`).

`src/render3d/models/monsters.js` and `hero.js` are the *old* steampunk models. They show the
code style and the animation contract, and they are the quality floor: the new models must be
clearly finer (more parts, better silhouettes, real anatomy, layered materials). They will be
deleted when the new set is complete.

## Art direction
- Torchlight-style painted comic look: chunky, slightly exaggerated proportions (big head and
  hands, thick limbs, oversized weapons), bold readable silhouette. A human-sized character
  is only ~70 px tall on screen, so silhouette and 3–4 strong colours matter more than tiny
  detail; but add secondary detail (straps, trims, rivets, jewellery, scars, teeth, claws).
- Palette: each design entry has a `mat` line with hex colours. Use them. Painted swatches are
  multiplied by the tint, so pass the hex to `paint(kind, 0xRRGGBB)`.
- `lit()` (unlit glow) only for eyes and the specific emissive accents the design lists
  ("自发光"). Do not make whole bodies glow. Spirits use `ghost()`.
- Source of truth per character: the `look`, `mat` and `rig` fields in
  `DesignDoc/data/*.mjs` (Chinese; `p` is an English description of the same thing), and the
  concept painting `DesignDoc/artbook/img/mon_<id>.jpg`, `boss_<id>.jpg` or `cls_<id>.jpg`
  (open it with the Read tool before modelling).

## Conventions
- Model faces **+X**, Y is up, stands on y = 0, Z is its left/right.
- Units are world units. A monster is built at native size for its collision radius `r`
  (`src/data/enemies.js`): human-sized `r` 13–14 is 40–48 tall. Guide: humanoid height about
  r × 3.2; big brutes r × 2.6; bosses r × 2.2–2.8 but never above ~260. Keep the footprint
  (half-width) under about r × 2 (wings and tails may reach r × 3).
- Budget: roughly 60–160 `part()` calls for a monster, up to ~320 for a boss (each toon part
  also draws an ink hull; the smoke test fails above 700 meshes).
- The per-frame `anim` function must not allocate: only set positions / rotations / scales /
  colours on objects created at build time.
- Files stay under 800 lines; split a chapter into several files and merge them in the
  chapter's `MODELS` export if needed. No `console.log`. Short comments only.

## Monster contract
```js
export const MODELS = {
  satyr() {
    const root = newRoot(), body = group(root);
    ...
    return finish(root, [mainBodyMaterials], (e, rig) => { /* animate */ });
  },
};
```
`mats` passed to `finish` are the main body toon materials (they flash white when hit and
tint when chilled/burning). `anim(e, rig)` receives:
- `e.anim` seconds alive (drive all cycles from it), `rig.move` 0..1 walking speed,
- `e.state` and `e.st` (seconds left in the state), `e.life / e.maxLife`,
- `e.phase` (bosses: 0, 1, 2 …) and `e.enraged`, `e.ang` (facing; the engine already rotates
  the root by it — only needed to cancel it, e.g. `spin.rotation.y = e.ang`).

Every model needs an idle (breathing / sway), a gait keyed to `rig.move`, and a clear pose
for each state its AI uses (unknown states = idle):

| ai | states to pose |
|---|---|
| melee | `windup` (0.28 s wind back before the hit lands) |
| ranged | `aim` (0.4 s) |
| charger | `windup`, `wind` (0.65 s telegraph, rear up / lower head), `charge` (dash), `rest` (stunned) |
| swooper | flying: idle = airborne circling (hover the body ~40–50 up), `wind` = hang before the dive, `charge` = dive at ground level, `rest` = on the ground |
| caster | `cast` (0.6–0.9 s, arms / staff raised) |
| brute | `aim` (hoist a boulder / spear overhead, then throw), `windup` (two-handed smash) |
| bomber | `fuse` (0.5 s swelling, flashing before it bursts) |
| assassin | `windup`, `vanish` (collapse into a wisp: shrink the body, leave a trace) |
| boss | `chase`, `volley`, `spiral`, `slam`, `nova`, `cone`, `beam`, `rain`, `summon`, `blink`, `cast`, plus `wind` / `charge` / `rest`; get visibly angrier as `e.phase` rises |

Bosses with speed 0 (hydra, typhon, moirai, khaos) never move; the engine still turns the
root toward the player, so keep the bulk fixed with `fixed.rotation.y = e.ang` and let heads
/ arms track.

## Hero contract
```js
export const MODELS = {
  hoplite() { ...; return { root, metal, accent, anim(p, time) { ... } }; },
};
```
- `metal`: one dedicated toon material used for weapon and armour trim (cosmetic skins recolour
  it). `accent`: one `lit()` material for a small glowing accent (also recoloured).
- `p`: `moving`, `walk` (gait phase, radians), `dash` (object while dashing, else null),
  `castAnim` (0..0.12, 0.12 at the moment of release), `castType` (may be undefined; one of
  `projectile slam nova arc lob rain sentry mine boomerang lunge buff jet spin orb`),
  `channel` + `spin` (radians) while channelling a spin skill.
- Heroes are about 58–64 tall (see `body.scale` in the old hero). Weapons must read clearly.
  Animate: idle, run, dash stretch, and a cast/attack that suits the class (thrust, draw and
  loose, staff raise, punch, strum, censer swing), varied by `castType` where it is cheap.

## Checking your work
1. `node tools/model-smoke.mjs <set>` (sets: `heroes ch1 ch2 ch3 end`) must print `ok`.
2. Look at it. A dev server is already running. Open **your own** browser tab
   (`mcp__Claude_Browser__tabs_create`, then pass that `tabId` to every browser call) at
   `http://localhost:5173/viewer.html?set=<set>&spin=0&a=0.6` or `?m=<id>&state=<state>&walk=1`
   (see the header of `src/render3d/viewer.js`), take screenshots, and iterate on proportions,
   colours and poses until each one is recognisable against its concept art. Never touch tabs
   you did not create; close yours when done. If the browser is unusable, say so in the report.
   Some material swatches are still being painted and may render black for now — that is not
   your bug.
3. Only edit your own model files. Do not edit the kit, the registry, data files or tests, and
   do not commit. If you badly need a new shared helper, define it locally and mention it.
