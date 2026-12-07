## THEOMACHIA 冥河之誓 — playable demo v0.4.0

A browser action RPG in a dark retelling of Greek myth: from the ruins of Kadmeia, down through Hades, up to the Thunder Throne. This release reworks how the game plays: combat, skills, items, the passive tree and the look of the world. It is still an early demo: everything works end to end, but balance is a first pass.

### New in v0.4.0

- **New combat model**: weapons carry real stats, hits roll against defences, and damage types, ailments, charges and conditions are built on one modifier grammar (`docs/COMBAT.md`)
- **Skill engine**: 57 active skills, 79 supports and 11 reservations (auras and heralds). Skills can be cast by you, a totem, a mine, a trap, a minion or a trigger (`docs/SKILLS.md`, `docs/ROSTER.md`)
- **Supports that change a skill's form**: turn an attack or spell into a totem, mine, trap, repeating cast or triggered cast. Triggers have their own internal cooldowns, and the whole game caps triggered casts at 8 per second
- **Detonate (T)**: sets off your armed mines; some supports make them blast in a chain
- **Items**: new bases, affixes, uniques and crafting currency (`docs/ITEMS.md`)
- **A new passive tree**: reset and rebuilt around six class starts, with clusters, notables, masteries and keystones that trade a gain for a cost (`docs/TREE.md`)
- **Monsters**: per-monster profiles and 21 elite modifiers for magic and rare packs
- **Art pass**: the old mechanical look is gone. Skins, icons, UI and skill effects now follow a stylised comic style with bronze and marble panels
- **Hero animation (in progress)**: heroes get a jointed skeleton with a motion clip per skill family; clips speed up with attack and cast speed, and are skipped above a speed threshold so fast builds stay responsive

**Saves from v0.3 and earlier are not carried over.** The save version was bumped; start a new oath.

### How to play

- **In the browser:** open the GitHub Pages link for this repository (if Pages is enabled).
- **Offline:** download the zip below, unzip it, then double-click `play.bat` on Windows (needs Node.js 18+) or run `node server.js` and open `http://localhost:5173`. Opening `index.html` straight from disk will not work.

Controls: WASD move · mouse aim · LMB/RMB/Q/E/R skills · Space dash · 1/2 flasks · T detonate mines · F interact · C character, stash and crafting · P passives and ascendancy · G skills, skins and textures · L world map and the Loom · K ladder · O settings · M mute.

### Known limitations

- Balance is a first pass. The new skills, supports, tree and monster modifiers have been checked by tests and a simple bot, not by long human play; expect outliers in both directions
- Hero animation clips are still being tuned; some skill families may share a clip
- Boss signature mechanics are built from a shared pattern library, not bespoke scripts
- Ascendancies use existing stats and have no models of their own; summoned allies reuse monster bodies
- Textures, icons and portraits were generated with a local image model
- Sound and music are synthesised and have not been mixed by ear
- The ladder is local to each browser; there is no online board yet
- Desktop browsers with a mouse and keyboard only
