# BRASSFALL — Game Design

A browser ARPG about descending through the corpse of a clockwork god. Original setting, genre-classic structure: kill packs, loot gear, stack modifiers until the screen detonates.

## Pillars

1. **Every kill is an event.** Hit-stop, screen shake, knockback, debris, persistent scorch marks. Kills chain into more kills.
2. **Builds are assembled, not chosen.** A class sets your start, not your limits. Any skill, any supports, any heralds, any passives, any gear.
3. **Spectacle is a system.** Skill skins re-theme every effect in the game; the flagship *Automaton* skin turns each explosion into an unfolding brass mechanism.

## Core loop

`Enter depth → clear packs → kill the Warden → take the portal → deeper (monster level +1)`

A depth takes 3–5 minutes. Death respawns you at the depth entrance; nothing is lost. Progress auto-saves to localStorage.

## Controls

| Input | Action |
|---|---|
| WASD | Move |
| Mouse | Aim |
| LMB / RMB / Q / E / R | Skill slots (hold to repeat) |
| Space | Piston Dash (i-frames) |
| 1 / 2 | Life / Mana flask (recharge on kills) |
| C, P, G | Character & inventory, Passive tree, Skills & skins |
| M | Mute |

## Character model

All power comes from **modifiers** — flat (`+12 life`), increased (additive %), and more (multiplicative %). Passives, items, supports and heralds are all just bundles of modifiers summed by one pure function (`src/systems/stats.js`), so anything can interact with anything.

Damage types: **physical**, **fire** (can Ignite: burning DoT), **lightning** (can Shock: +25% damage taken). Conversion-style stats ("gain X% of physical as extra fire") let one skill scale several ways.

Defence: life, armour (vs physical, stronger against small hits), elemental resistance (cap 75%), dash i-frames, leech, life on kill.

## Skills

| Skill | Tags | Identity |
|---|---|---|
| Rivet Volley | projectile, physical | Fast bolts. Scales with projectiles/pierce/chain. |
| Sawblade | projectile, physical | Piercing blade that ricochets off walls and returns. |
| Tesla Arc | lightning, chain | Instant arc that jumps between enemies. |
| Slag Mortar | area, fire | Lobbed shell, big delayed blast. |
| Flywheel | area, physical, channel | Spin-to-win around the player while moving. |
| Clockwork Sentry | construct, projectile | Deployable turrets that inherit your supports. |
| Piston Dash | movement | Fixed on Space. |

**Supports** socket into a skill (2 sockets, 3 at level 8, 4 at level 16) and each copy can serve one skill: Multishot, Chain, Pierce, Magnify, Swift, Overpressure, Echo, Combustion, Galvanize, Siphon.

**Heralds** reserve 25% mana each and trigger on kill:

- **Herald of the Mainspring** — the corpse detonates for a share of its max life. Explosions kill, kills explode.
- **Herald of Storms** — lightning strikes nearby enemies.
- **Herald of Cinders** — a fire wave ignites the pack; burning deaths re-trigger heralds.

## Skill skins

A skin is a palette + debris shape + shockwave geometry + sound, applied to every skill and herald.

- **Automaton** — brass cog shockwaves counter-rotating, eight pistons punching outward, cyan arc-light core, gear shrapnel, a cog burned into the floor.
- **Voidforged** — jagged violet rings and glass shards.
- **Celestial** — star-pointed rings and glowing star debris.
- **Verdigris** — toxic green pressure waves.

## Passive tree

Six spokes from the centre — Brutality, Cinder, Storm, Precision, Bulwark, Herald — each ending in a keystone that bends the rules (Glass Engine, Conflagration, Overload, Clockwork Tempo, Iron Constitution, Chain Reaction). Connector nodes link neighbouring spokes. One point per level, free respec.

## Items

Eight slots (weapon, helm, body, gloves, boots, 2 rings, amulet). Rarities: normal, magic (1–2 affixes), rare (3–5), unique (fixed, build-defining). Affix values scale with item level = monster level. Seven uniques in the demo, e.g. *Mainspring Heart* (50% more herald damage), *Twinbarrel Grips* (+2 projectiles), *Cinderplate* (35% physical as extra fire).

## Enemies

| Enemy | Behaviour |
|---|---|
| Scrap Crawler | Melee swarm |
| Rivet Gunner | Kites and shoots |
| Piston Brute | Telegraphed charge |
| Furnace Wisp | Suicide bomber |
| Arc Conduit | Telegraphed ground strikes |
| Mainspring Warden (boss) | Spiral barrage, triple slam, summons, charge; enrages at 35% |

Magic and rare monsters roll modifiers: Fast, Tough, Deadly, Volatile.

## Scaling

Per monster level: life ×1.15, damage ×1.10. Skill base damage ×1.12 per character level. Gear and passives are meant to outrun the curve — this is a power fantasy.

## Tech

Vanilla ES modules with no build step. Rendering is Three.js (the only dependency, loaded through an import map): a tilted top-down perspective camera, shadow-casting key light, a torch on the player, pooled dynamic lights for effects, bloom, and a 2D overlay canvas for labels. Models, textures, VFX, sound and music are all procedural — there are no asset files. Game logic never touches the DOM, so the whole loop runs headlessly in `node --test` (see `tests/helpers/sim.js`).

## Items and crafting (current rules)

Affixes are prefixes or suffixes with item-level-gated tiers (magic up to 1+1, rare 3–6). Thirteen currencies craft at the bench in the character panel: six basic ones dropped by monsters and one per league mechanic with a distinctive effect. A four-tab stash and a currency ledger persist with the save. Each league also has an exclusive unique.

## Roadmap

Per-skill skin slots, map modifiers, ascendancy-style specialisations, more bosses and tilesets, authored character models and animation, balance passes for leagues and crafting.

## League mechanics

Every depth rolls **2–5 optional encounters** from seven, chosen deterministically from the level seed. Each sits in its own room (never the entrance or the Warden's hall), is listed on the HUD, and pays out its own league currency plus items, scaled by depth and by how well you did. A strong result has a small chance at that league's unique. Dying or walking far away fails an active encounter; nothing else is lost. At most ~70 league monsters are alive at once.

| Id | Name | Loop | Reward scales with |
|---|---|---|---|
| `rite` | **Ember Rite** | Kindle the altar [F]: a ring seals you in with a first wave. Everything slain inside (drag other packs in!) is banked as ash, then every ash rises again tougher for a final wave. | Ash banked (Rite Tithe) |
| `stasis` | **The Stillhour** | Stop the great clock [F]: the room freezes for 9s and an army in stone appears. Crack shells (30% of a statue's life) to free them; when time resumes the unfreed crumble and the freed attack. | Statues slain / total (Stasis Splinters) |
| `rift` | **The Unseaming** | Touch the tear: a circle widens across the floor, spilling monsters from its edge. It closes after 7s — each kill winds the timer back up (hard cap 28s). | Kills before it snaps shut (Rift Slivers) |
| `undercroft` | **The Crawling Seam** | Pry the seam [F]: a fissure crawls toward a buried pit, disgorging monsters. It only advances while you keep up and its swarm is thin; fall behind for 7s and it seals. Kill the pit wardens, open the coffer. | Share of the seam's spawn you killed (Undercroft Ichor) |
| `gauntlet` | **The Proving Spire** | Hold the circle through up to five escalating timed waves. After each wave: [F] stakes the pot on the next, walking out claims it. Leaving mid-wave (2.5s grace), running out of time or dying forfeits everything. | Waves cleared (Gauntlet Marks) |
| `demolition` | **The Long Fuse** | Light the fuse [F]: telegraphed blasts walk down a line of charges, hurting anything nearby and unearthing monsters and buried caches. Caches crumble 30s after the last blast. | Caches pried open (Relic Dust) |
| `contagion` | **Sporewatch** | Prime the siphon [F] and defend it for 40s from rot that walks in along up to three lanes and gnaws on it. Kills give oil; spend oil on pads [F] to raise arc coils that zap walkers. | Siphon integrity and kills (Spore Oil) |

Code: `src/game/leagues/` (one file per mechanic, `common.js` for shared helpers, `index.js` for selection and dispatch), tuning in `src/data/leagues.js`. Mechanics only maintain data — `g.leagues` for the HUD and `g.props` for the renderer — and tag their monsters with `league`, `tint`, and optionally `frozen`, `invuln` or `march` (a scripted walk target honoured by `enemies.js`).

## Build system (batch 1)

The build model borrows its engineering from open-source build planners — one modifier database fed by class, ascendancy, passive tree, items, supports and buffs — while every name and number is original to Brassfall.

**Modifier engine** (`src/systems/stats.js`). A source is a plain `{stat: value}` bundle or a scoped one: `tag` (applies only to skills with that tag), `cond` (only while a condition such as low life or "killed recently" holds) and `per` (scales with a counter such as recent kills, active heralds, sentries or armed mines, with a cap). Conditions are tracked live in `src/game/conditions.js` and the sheet is rebuilt only when one changes.

**Skills** are data (`src/data/skills.js`): a `type` picks an executor and tags decide which supports and scoped modifiers apply. Fourteen skills: Rivet Volley, Sawblade, Tesla Arc, Slag Mortar, Flywheel, Clockwork Sentry, Hammerfall, Piston Lunge, Flame Jet, Cinder Rain, Storm Coil, Arc Sphere, Shrapnel Mine, Overclock. Twenty-six supports.

**Classes** (`src/data/classes.js`): Gearwright (constructs), Galvanist (lightning and crit), Slagborn (fire and area), Springheel (melee and movement). Each has an innate bundle, a starting loadout and two ascendancies of six nodes with two mutually exclusive capstones. Ascendancy points come from first-time boss kills at depths 2, 4, 6, 8, 10 and 12.

**Passive tree**: 103 nodes, 13 keystones, twelve themed regions. **Uniques**: 27 plus 7 league-exclusive. **Affixes**: 50 families, including tag-scoped damage.

Next batches: more skills per archetype, class-specific tree starts, a second tier of ascendancy nodes, unique-only mechanics that need new combat hooks, and balance.
