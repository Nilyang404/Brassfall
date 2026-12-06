## THEOMACHIA 冥河之誓 — playable demo v0.3.0

A browser action RPG in a dark retelling of Greek myth: from the ruins of Kadmeia, down through Hades, up to the Thunder Throne. Formerly *Brassfall* — this release replaces the setting, the cast and the structure of the game. This is an early demo: everything works end to end, but balance is a first pass.

### New in v0.3.0

- **New name and setting**: every class, skill, item, currency and encounter has been renamed and re-themed
- **A campaign**: 17 authored zones in three acts (Hellas, Hades, Olympus), each with its own layout, painted textures and monster packs, and a world map (L) to travel between them
- **17 bosses** with phased, scripted fights — the Hydra, the Minotaur, Medusa, Charon, Cerberus, Hades, Hermes, Ares, Apollo & Artemis, Zeus and more
- **Endgame**: the Loom of the Moirai — rollable threads in ten tiers that reopen zones with modifiers, weaving, shards, four pinnacle bosses (Typhon, Kronos, the Moirai, Nyx) and Khaos behind them
- **6 classes, 18 ascendancies, 24 skills**: Hoplite, Huntress, Mystes, Agonist, Rhapsode, Hierophant
- **52 new models**: 6 heroes and 46 monsters and bosses, rebuilt in code with jointed limbs, layered materials and per-state animation
- **Two new damage types**: cold (Chill) and Styx (Wither); the gods resist everything but the oath
- **8 monster behaviours**, including casters, boulder-throwing brutes and vanishing assassins
- **简体中文**: the whole game is playable in English or Simplified Chinese; it follows your browser language and can be switched any time under Settings (title screen, or O in play)
- **Ladder** (K): three boards — Ascent, Unbroken (never died) and Swiftest Oath (time to Zeus) — filterable by class. It is kept in your browser and ranks every character you have played there; set your ladder name under Settings

**Saves from earlier versions are not carried over.**

### How to play

- **In the browser:** open the GitHub Pages link for this repository (if Pages is enabled).
- **Offline:** download the zip below, unzip it, then double-click `play.bat` on Windows (needs Node.js 18+) or run `node server.js` and open `http://localhost:5173`. Opening `index.html` straight from disk will not work.

Controls: WASD move · mouse aim · LMB/RMB/Q/E/R skills · Space dash · 1/2 flasks · F interact · C character, stash and crafting · P passives and ascendancy · G skills, skins and textures · L world map and the Loom · K ladder · O settings · M mute.

### Known limitations

- Boss signature mechanics are built from a shared pattern library, not bespoke scripts
- Ascendancies use existing stats and have no models of their own; summoned allies reuse monster bodies
- Balance past Act II has only been checked by a simple bot
- Models are assembled from primitives in code and have no skinned animation
- Textures, icons and portraits were generated with a local image model
- Sound and music are synthesised and have not been mixed by ear
- The ladder is local to each browser; there is no shared online board yet
- Desktop browsers with a mouse and keyboard only
