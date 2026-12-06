## Brassfall — playable demo v0.2.0

A browser action RPG about descending through the corpse of a clockwork god. This is an early demo: everything works end to end, but balance is a first pass.

### New in v0.2.0

- **Painted world**: four hand-painted texture packs (Brass Foundry, Emberforge, Verdigris Sanctum, Arcane Vault) that rotate by depth, switchable under G → World textures
- **New character models**: the hero, all five monsters and the boss were rebuilt with jointed limbs, painted materials and even ink outlines
- **Painted interface**: icons for every skill, herald, item slot, currency and flask; class portraits; a title backdrop; brass-and-iron panel chrome
- **Balance and feel**: monster and boss scaling retuned from simulation, area skills no longer outclass single-target ones, input buffering, dash cancels recovery, flasks heal a burst instantly

### How to play

- **In the browser:** open the GitHub Pages link for this repository (if Pages is enabled).
- **Offline:** download the zip below, unzip it, then double-click `play.bat` on Windows (needs Node.js 18+) or run `node server.js` and open `http://localhost:5173`. Opening `index.html` straight from disk will not work.

Controls: WASD move · mouse aim · LMB/RMB/Q/E/R skills · Space dash · 1/2 flasks · F interact · C character, stash and crafting · P passives and ascendancy · G skills, skins and textures · M mute.

### What is in the demo

- 4 classes (Gearwright, Galvanist, Slagborn, Springheel), each with 2 ascendancies
- 14 skills, 26 support gems, 3 on-kill heralds, 4 skill skins
- A 103-node passive tree with 13 keystones
- Item affixes with tiers, 13 crafting currencies, a 4-tab stash, 27 uniques plus 7 league-exclusive ones
- 7 optional league encounters, 2–5 rolled per depth
- Endless depths with a boss on each; progress saves in the browser

### Known limitations

- Character models are assembled from primitives rather than sculpted, and have no skinned animation
- Textures, icons and portraits were generated with a local image model; item icons are per slot, not per item
- Balance has only been tuned by simulation up to depth 6
- Sound and music are synthesised and have not been mixed by ear
- Desktop browsers with a mouse and keyboard only
