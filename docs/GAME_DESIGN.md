# THEOMACHIA 冥河之誓 — Game Design

A browser ARPG set in a dark retelling of Greek myth. The gods let Kadmeia burn; you swore on the Styx to climb from its ruins, through Hades, to the Thunder Throne — and learned what the throne was holding shut. Genre-classic structure: kill packs, loot gear, stack modifiers until the screen detonates.

The narrative, zone, monster and boss briefs live in `DesignDoc/` (not in the repository); `DesignDoc/data/*.mjs` is the source of truth this document summarises.

## Pillars

1. **Every kill is an event.** Hit-stop, screen shake, knockback, debris, persistent scorch marks. Kills chain into more kills.
2. **Builds are assembled, not chosen.** A class sets your start, not your limits. Any skill, any supports, any heralds, any passives, any gear.
3. **A climb, then a loom.** Seventeen authored zones in three acts end at Zeus; after him the Loom reopens the world as rollable threads leading to five pinnacle fights.

## Core loop

`Enter zone → clear packs and optional encounters → kill the boss or guardian → take the portal → next zone`

A zone takes 3–6 minutes. Death respawns you at the zone entrance; nothing is lost. Any cleared zone can be revisited from the world map (L). Progress auto-saves to localStorage.

## Controls

| Input | Action |
|---|---|
| WASD | Move |
| Mouse | Aim |
| LMB / RMB / Q / E / R | Skill slots (hold to repeat) |
| Space | Dash (i-frames) |
| 1 / 2 | Life / Mana flask (recharge on kills) |
| T | Detonate armed mines |
| F | Interact (encounters, the Loom) |
| C, P, G, L | Character & inventory, Passive tree, Skills & skins, World map & Loom |
| K, O | Ladder, Settings (language, ladder name, sound) |
| M | Mute |

## Character model

All power comes from **modifiers** — flat, increased (additive %) and more (multiplicative %). Passives, items, supports and heralds are bundles of modifiers summed by one pure function (`src/systems/stats.js`), so anything can interact with anything.

Hits, defences, charges, conditions and the full stat list are in `docs/COMBAT.md`. Weapons carry their own stats and skills scale from them. Damage types and their ailments:

| Type | Ailment |
|---|---|
| Physical | — (mitigated by armour) |
| Fire | **Ignite**: burning damage over time |
| Lightning | **Shock**: +25% damage taken |
| Cold | **Chill**: enemies move 30% slower (bosses 15%) and attack slower; a chilled player moves 25% slower for 2s |
| Styx | **Wither**: 30% of the hit per second for 4s, and +10% damage taken |

`divine` enemies (the Olympians and their courts) resist every type except Styx by 25% — the oath is the one weapon the gods did not make.

Defence: life, armour, elemental resistance (cap 75%), dash i-frames, leech, life on kill.

## Classes

Six classes (`src/data/classes.js`), each with an innate bundle, a starting loadout and three ascendancies of six nodes:

| Class | Fantasy | Ascendancies |
|---|---|---|
| Hoplite | Shield, spear, raised dead | Spartiate, Myrmidon, Titanblood |
| Huntress | Bow, snares, hounds | Arcadian Stalker, Amazon, Sunpiercer |
| Mystes | Stolen fire, moon and crossroads magic | Hekatean, Pyrphoros, Pythia |
| Agonist | Fists, discus, leaps | Pankratiast, Laureate, Argonaut |
| Rhapsode | Songs, dirges, shade choirs | Orphic, Sirenvoice, Bacchant |
| Hierophant | Sacrifice, censer, Stygian vows | Stygian Oathkeeper, Hand of Nemesis, Hecatomb |

Ascendancy points come from the first kill of the trial bosses at levels 5, 10, 15, 19, 26 and 30.

**Skills** are data (`src/data/skills/`): a `type` picks an executor and tags decide which supports and scoped modifiers apply. The roster is 57 active skills, 79 supports and 11 reservations (auras and heralds); the full list is in `docs/ROSTER.md` and `docs/roster.json`. Supports are linked to a skill and each one costs something. Some change its form: a skill can become a totem, mine or trap, repeat, or fire as a trigger from an event. Triggers have an internal cooldown per support and share one global cap of 8 per second. Mines are set off with Detonate (T). Authoring rules and executor contracts are in `docs/SKILLS.md`.

**Passive tree**: a rebuilt tree of clusters around the six class starts, with notables, mastery choices and keystones that pair a gain with a cost; see `docs/TREE.md`. **Items**: bases, affixes, uniques and crafting currency, plus a four-tab stash; see `docs/ITEMS.md`. Old saves are not carried over.

## World

Zones are data (`src/data/zones.js`): `{ id, name, act, level, layout, pack, packs, boss | guardian, intro, ascend?, finale? }`. A `layout` names a generator profile (ruins, open, marsh, maze, ledge, halls, arena, pit, hub) and a `pack` names the painted floor/wall textures in `assets/packs/<id>/`.

| Act | Zones (level) |
|---|---|
| I — Hellas | Ruins of Kadmeia (1), Wilds of Arcadia (3), Marsh of Lerna (5 · Hydra), Labyrinth of Knossos (7 · Minotaur), The Gorgon's Fane (8 · Medusa), Caucasus Crag (10 · the Eagle) |
| II — Hades | Shore of Acheron (12 · Charon), Asphodel Meadows (13), Fields of Punishment (15 · Cerberus), Court of Erebos (17 · the Erinyes), Throne of the Unseen (19 · Hades), Gates of Tartarus (20) |
| III — Olympus | Gate of Clouds (22 · Hermes), Forge of Hephaestus (24), Field of Trophies (26 · Ares), Court of Sun and Moon (28 · Apollo & Artemis), The Thunder Throne (30 · Zeus) |

Zones without a boss end on a named guardian (a rare with 2.2× life).

## Enemies

Twenty-nine monsters across the three acts plus two encounter-only ones, driven by eight behaviours (`src/game/ai.js`): melee, ranged (volleys), charger, swooper, bomber, caster (telegraphed ground strikes), brute (boulder throw and heavy slam) and assassin (vanish and ambush). Each monster has a profile (defences, resistances, behaviour weights), and magic and rare monsters roll from a pool of 21 elite modifiers (auras, extra elements, shields, splitting, regeneration and more); see `docs/COMBAT.md`.

Seventeen bosses are scripted as data (`src/data/bosses.js`): life thresholds split a fight into phases, and each phase is a list of moves drawn from one pattern library (`src/game/bosses.js`) — chase, volley, spiral, nova, slam, rain, beam, charge, summon, blink. Bosses enrage in their last phase. Signature mechanics from the design briefs are approximated with these patterns rather than bespoke code.

## Endgame — the Loom of the Moirai

Killing Zeus opens the Loom (`src/data/loom.js`, `src/systems/loom.js`, `src/game/progress.js`):

- A **thread** is a rollable map item `{ tier 1–10, zone, 0–3 modifiers }`. Walking it reopens that campaign zone at level 30 + tier with the modifiers applied; each modifier adds item rarity.
- Finishing a thread returns one of the same tier (40% chance of one higher); monsters in level 30+ zones also drop them. Three threads of a tier **weave** into one of the next.
- Threads of the right tiers drop **shards**; four shards open a pinnacle boss: Typhon (tiers 3–5), Kronos (5–7), the Moirai (6–8), Nyx (7–10).
- Each first pinnacle kill gives a token. All four tokens open **Khaos** (level 40).

## Encounters

Every zone rolls 2–5 optional encounters from seven, chosen deterministically from the level seed: Ember Rite, The Hour of Kronos, The Unseaming, The Crawling Seam, The Proving Spire, The Pyre Line, Miasma Vigil. Each pays its own currency plus items and has a small chance at its own unique. Their monster pools are role tokens (`@swarm`, `@ranged`, `@brute`, `@flyer`, `@caster`) resolved to the current act's monsters. Code: `src/game/leagues/`, tuning in `src/data/leagues.js`.

## Ladder

Every character carries a run record (`p.run`: id, time played, deaths, best thread tier, time of the Zeus kill) that is saved with it. While playing, the shell submits the character's entry whenever something the ladder shows has changed (`src/ui/shell.js`). Three boards (`src/data/ladder.js`, rules in `src/systems/ladder.js`), each filterable by class:

| Board | Ranks by |
|---|---|
| Ascent | Khaos, pinnacle kills, best thread tier, zones cleared, level; ties to the faster run |
| Unbroken | The same order, counting only characters that have never died |
| Swiftest Oath | Time from the first step to the fall of Zeus |

Storage sits behind one interface (`src/core/ladderStore.js`): `list()` and `submit(entry)`. `localLadder` keeps up to 200 entries in this browser; `remoteLadder` talks to an https endpoint that answers `{ success, data, error }`. Setting `LADDER_URL` in `src/data/ladder.js` switches the game to the remote store — no server ships with the game, and entries are client-reported, so an online ladder would need server-side validation to resist cheating. Every entry read from either store is validated field by field.

## Localisation

English is the source language and stays in the code and data. `t(source, params)` (`src/core/i18n.js`) looks the English string up in the current locale's catalog and falls back to English; catalogs are plain objects keyed by the English source, one file per area under `src/locales/<locale>/`. Shipped locales: English and 简体中文. The first visit follows the browser language; the choice in Settings (title screen or O in play) is remembered.

- Static page text carries `data-i18n="English source"` and is filled by `applyStaticText`.
- Data strings are translated where they are shown: `t(zone.name)`.
- Modifier lines and generated item and monster names are composed per locale; saved items keep their English name and are translated for display.
- `tests/i18n*.test.js` fail when a `t()` literal, a `data-i18n` attribute or a displayable data string has no Chinese entry.

To add a locale: add it to `LOCALES`, create `src/locales/<id>/` and register it in `src/locales/index.js`.

## Scaling

Per monster level: life ×1.15, damage ×1.075 (the design brief says 1.10; it was lowered after simulated playthroughs). Skill base damage ×1.12 per character level. `xpToNext = 48 · level · 1.13^(level−1)`, tuned to arrive at Zeus near level 30.

## Tech

Vanilla ES modules with no build step. Rendering is Three.js (vendored): a tilted top-down perspective camera, toon shading with ink hulls, a torch on the player, pooled dynamic lights, and a 2D overlay canvas for labels. Every model is built in code from `src/render3d/modelkit.js` — 6 heroes and 46 monsters and bosses under `src/render3d/models/` (see `tools/MODELLING.md`). Heroes use a jointed skeleton with a clip per skill family; clips scale with attack and cast speed and are skipped above a speed threshold (hero animation fields: `docs/SKILLS.md`). The look is a stylised comic: toon shading and ink lines, bronze and marble UI, comic-style skill effects. Textures, portraits and icons are painted images generated locally (`tools/texture-prompts.md`). Game logic never touches the DOM, so the whole loop runs headlessly in `node --test`.

Checks: `npm test`, `node tools/zone-smoke.mjs` (every zone generates and its end fight can be won), `node tools/model-smoke.mjs` (every model builds and animates in every state), `node tools/balance.mjs run <classId>` (a bot plays the campaign).

## Known gaps

- Ascendancy ★ mechanics from the design brief are expressed with existing stats, not new combat hooks; ascendancies have no models of their own.
- Summoned allies reuse monster bodies (spartoi, hellhound, shade).
- Balance of the reworked skills, supports, tree and monster modifiers is a first pass, checked by tests and a simple bot only; it needs human play.
- Hero animation clips are still being tuned.
- Saves from v0.3 and earlier are not loaded.
- Encounter props still use the older mechanism-style visuals.
