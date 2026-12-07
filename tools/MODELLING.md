# Modelling brief — THEOMACHIA characters and monsters

The game is a browser ARPG (Three.js, no build step) seen from a tilted top-down camera. Every
character is modelled **in code** from primitives with the kit in `src/render3d/modelkit.js`.
There are no imported meshes. Read the kit first: it documents every helper
(`part`, `group`, `limb`, `lathe`, `sweep`, `drape`, `chain`, `fan`, `eyes`, `paint`, `lit`,
`ghost`, `glass`, `finish`, and the shared geometries in `G`).

The model set lives in `src/render3d/models/`: `ch1/`, `ch2/`, `ch3/` and `endgame/` hold the
monsters and bosses of each chapter (each folder merged by the matching `ch1.js` … `endgame.js`
`MODELS` export), `heroes/` the six player classes with their weapons and cast poses (merged by
`heroes.js`), and `casters/` the placed totems, traps, mines, minions and markers;
`models/index.js` joins them all. The old pre-retelling models have been removed. Read a finished
model in the same folder for the code style and the animation contract before starting a new one.

## Art direction
- American-comic toon look (bold ink outlines, flat cel-shaded colour blocks): chunky, slightly exaggerated proportions (big head and
  hands, thick limbs, oversized weapons), bold readable silhouette. A human-sized character
  is only ~70 px tall on screen, so silhouette and 3–4 strong colours matter more than tiny
  detail; but add secondary detail (straps, trims, studs, jewellery, scars, teeth, claws).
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
  hoplite() { ...; return { root, metal, accent, rig, anim(p, time) { rig.update(p, time); ... } }; },
};
```
- Build the body with `figure()` (`heroes/common.js`): it is a real skeleton of `THREE.Bone`s
  (`render3d/anim/skeleton.js` `BONE_NAMES`: root, hips, spine, chest, neck, head, shoulder /
  upperArm / lowerArm / hand / socket .L/.R, thigh / shin / foot .L/.R). Attach parts to the bones
  (`f.torso` = hips, `f.chest`, `f.head`, `f.arms[i].root/joint/end/socket`, `f.legs[i].root/joint/end`);
  parts are rigid, and their ink hulls follow the bones. Hand-held weapons go on the hand
  `socket` (`grip(arm)`), which the animator aims.
- `rig = heroRig(f, metal, native, { stance, flutter })` (`heroes/rig.js`): `native` describes the
  class's own kit for weapon switching; `stance.hold` is the class's carry pose (absolute bone
  rotations, blended in while idle and by `stance.run` while running), `stance.idle` additive idle
  offsets (feet stagger, crouch via `drop`), `stance.bowTilt`. `rig.update(p, time)` plays every
  clip and returns `{ walk, dash, idle, sw, cw, cast, ease, clip, t, held }` for cloth and props.
  Do not pose bones by hand; add or tune clips in `render3d/anim/clips/`.
- `metal`: one dedicated toon material used for weapon and armour trim (cosmetic skins recolour
  it). `accent`: one `lit()` material for a small glowing accent (also recoloured).
- Heroes are about 58–64 tall. Weapons must read clearly.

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

## Placed casters, minions and markers
Registry: `CASTER_MODELS` in `src/render3d/models/index.js` (re-exported from
`src/render3d/models/casters/index.js`, which also exports `CASTER_SETS`, `CASTER_STATES`,
`MINE_ELEMENTS` and `casterModel(id, opts)` with a herm fallback). Every builder is
`CASTER_MODELS[id](opts) → { root, mats, anim(e, rig), aura }`, built with `finish()` like a monster:
faces +X, stands on y = 0, the renderer sets `root.position` and `root.rotation.y = -e.ang`.

| id | what | states it poses |
|---|---|---|
| `totem_herm` | spell totem: herm pillar, bronze head turns to `e.aim`, eyes / mouth flare on cast | `idle` `cast` `die` |
| `totem_ballista` | attack totem: scorpion bow, turret turns to `e.aim`, recoils and reloads per shot | `idle` `cast` `die` |
| `totem_idol` | melee totem: wooden xoanon, spear thrust | `idle` `cast` `die` |
| `mine_tooth` | mine: bronze dragon's tooth, rune pulses, cracks and bursts | `arming` `armed` `trigger` `die` |
| `trap_jaw` | trap: iron jaws open while arming, snap shut | `arming` `armed` `trigger` `die` |
| `trap_seal` | trap: stone seal whose lid flips open over a rune | `arming` `armed` `trigger` `die` |
| `minion_spartoi` `minion_shade` `minion_hound` `minion_golem` `minion_aspis` | minions | `idle` `attack` (`windup` / `cast` also play the attack) `die`, gait from `rig.move` |
| `mark_laurel` `mark_meander` | aura ground glyphs (built at radius 20) | `idle` `die` |
| `mark_chain` `mark_eye` | curse ground glyphs (built at radius 20) | `idle` `die` |

Entity fields read (all optional except `t`):
- `t` — age in seconds; drives every cycle and the spawn (totems / minions rise out of the ground
  over ≈ 0.5 s, mines / traps / markers pop in). If `t` goes backwards the model treats itself as
  reused for a new entity and restarts.
- `state` — one of `idle cast arming armed trigger attack die` (unknown = idle). The model notices
  state changes itself; `e.stateT` (seconds in state) overrides that if the renderer has it.
- `shot` — a counter: each change replays the one-shot (`cast` for totems, `attack` for minions)
  without leaving the state, so a firing totem can stay in `cast`. Entering `cast` / `attack` /
  `trigger` also plays it once.
- `aim` — world angle to the target (totem heads and the ballista turret turn to it; also pass
  `ang`). `armT` — arming time in seconds for mines / traps (default 0.5–0.6).
- `die` plays a crumble / collapse over 0.5–0.9 s and then holds; keep the model in the scene for
  that long before removing it (it ends sunk or shrunk).
- Build options: `{ element }` for `mine_tooth` (`phys fire cold lightning styx` — rune and tooth
  tint), `{ color }` hex for the herm flare, the seal rune and marker tints.
- Mines, traps and markers share their materials between instances and pass no `mats` to
  `finish` — do not call `setEnemyState` on them. Totems and minions have their own materials
  and may flash. Budgets (smoke-checked): mines / traps / markers ≤ 40 meshes, totems ≤ 140,
  minions ≤ 200.

Renderer wiring (`actors.js`): create once per entity with
`const m = CASTER_MODELS[id](opts); m.aura.visible = false; scene.add(m.root);`, then every frame
`m.root.position.set(c.x, 0, c.y); m.root.rotation.y = -c.ang; m.anim(c, { move });` where `c`
carries the fields above. Markers: `m.root.position.set(x, 0, y); m.root.scale.setScalar(r / 20)`.

## Hero rig and animation clips
All six heroes share one skeleton and one keyframed clip library (`src/render3d/anim/`):
- `skeleton.js` bones and conventions (hero faces +X; arm z swings forward, right-arm −x spreads
  out; shin z < 0 bends the knee; spine z < 0 bends forward; head z > 0 looks up).
- `clip.js` a small keyframe player: `defineClip(name, opts, [[t, pose, ease], …])` over t 0..1;
  channels are bone rotations plus `drop` (crouch / lift; the knees bend and the feet are planted
  automatically), `fwd`, `wpn` (right weapon world pitch), `draw` (bow). Eases: `in` (wind-up),
  `snap` (smear), `out`, `back` (overshoot), `smooth`, `lin`, `step`. Options: `len` (seconds at
  1×), `impact`, `full` (drives the legs while moving), `gesture` (mirrors to the left hand),
  `hold` (channel loop range), `spin`, `shake`, `loop`.
- `clips/` body (idle, run, dash, hurt, die), melee (thrust, slashA/B, cleave, reap, jab, uppercut,
  bash, slam, spin, leap, charge, guard, blink), ranged (bowQuick, bowShot, heavyShot, volley, bowArc,
  throw, lob, discus, place), magic (castBolt, castStaff, castArea, sweep, skyCall, push, nova,
  channel, summon, warcry, curse, point, aura). Comic timing: wind-up → smear → held impact frame →
  overshooting recovery.
- `animator.js` layers: locomotion (idle / run by `p.walk` / dash, cross-faded) → class stance →
  skill clip (upper body only while moving unless `full`) → additive hurt flinch → death clip
  (`p.dead`, or `p.dieAnim` 0..1). It reads `castSkill castForm castFamily castKind castAnim
  castRapid channel spin hurtAnim weaponClass offhandClass` (docs/SKILLS.md → Hero animation).
- `skillAnims.js` maps skills to clips (`BY_ID`, `BY_FAMILY`, `BY_KIND`, `BY_FORM`) with weapon-aware
  variants; `weaponClass` — `spear sword axe mace dagger bow staff wand sceptre` (built weapons in
  `heroes/weapons.js` replace the class's own); `offhandClass` — `shield quiver focus` (two-handed
  staff / bow hide the off-hand, a bow keeps a quiver).

Viewer: `viewer.html?sheet=anim&clip=slam&prog=0.5` shows every hero in one clip (panel: clip,
skill, family, weapon, off-hand, progress, mirror, rapid, channel, hurt, walk, die; `[` / `]` step
clips; `&bones=1` overlays the skeleton). Casters: `?sheet=casters|minions|markers&state=…`.
`node tools/model-smoke.mjs cast` binds every hero and runs every clip (both hands), family, skill,
weapon, channel, rapid loop and death checking for NaNs and sinking.
