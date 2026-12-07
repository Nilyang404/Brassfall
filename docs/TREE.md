# Passive tree

The passive tree is ≈ 350 nodes in 36 clusters around six class starts, generated in code from
cluster definitions. Data: `src/data/tree/*.js` (re-exported by `src/data/passives.js`). Rules:
`src/systems/passives.js` (pure). Panel: `src/ui/treePanel.js`, `treeView.js`, `treeTips.js`.
Tests: `tests/tree.test.js` (graph, rules, saves) and `tests/treeBuilds.test.js` (archetype
routes against the roster, dead stat keys).

| | Count |
|---|---|
| Nodes | 347 (240 small, 72 notable, 29 keystone, 6 class starts) |
| Clusters | 36 (three rings of 12), each with 2 notables, 4 small nodes and 3–4 mastery choices |
| Budget | `level − 1` + 1 per campaign boss killed (12) → 110 at level 99 |

## Layout model

Positions are computed, never hand-placed (`src/data/tree/layout.js`). Angles are on-screen
degrees (0 = east, −90 = north).

```
centre ── start ring  r=200   six class starts at −90° + 60°·k, joined by a 3-node ring road
       ── ring A      r=420   12 clusters at −90° + 30°·k  (k even: straight out from a start;
                              k odd: between two starts, reached from the middle road node);
                              five carry a keystone (strike, slam, warcry, aura, curse)
       ── ring B      r=700   12 clusters at −75° + 30°·k  (between two A clusters), keystone outward
       ── ring C      r=980   12 clusters at −90° + 30°·k  (between two B clusters), keystone on the rim
```

A cluster is an orbit of six nodes (radius 70) around its centre, where the mastery marker sits.
Slot 0 faces the tree centre and slots run clockwise 60° apart; slots 2 and 4 hold the notables,
slot 3 (facing outward) carries the keystone. Orbit nodes link in a ring, so a cluster can be
entered from either side and either notable is three steps from the entry.

Bridges (`build.js`): start → own A cluster (2 travel nodes); middle ring-road node → the shared A
cluster (1); every B cluster to the two A clusters beside it, to its B neighbours, and every C
cluster to the two B clusters beside it (1 node each). A bridge always ends on the orbit node of
each cluster nearest the other cluster's centre. Travel nodes take their name and bonus from a
small pool per ring (`travel.js`): life, damage, resistances, speed, mana.

Resulting distances (tested): a start reaches the notables of its own and its two neighbouring
inner clusters in 5–6 points, the opposite class's inner cluster in 26, and any node in ≤ 31.
Other classes' starts are walls: a path never passes through them.

## Node schema

`PASSIVES[id]` (frozen):

| Field | Meaning |
|---|---|
| `id` | save-stable id (below) |
| `name` | English name, translated through `t()` (zh in `src/locales/zh-CN/passives.js`) |
| `kind` | `start`, `small`, `notable` or `keystone` |
| `mods` | any source shape of `systems/stats.js` (plain, `tag`/`cond`/`per` scoped, nested arrays) |
| `x`, `y` | position in tree units; the panel draws a square of half-width `TREE_EXTENT` |
| `links` | neighbour ids (symmetric) |
| `cluster`, `ring`, `theme`, `color` | owning cluster (null for travel nodes); `theme` is the cluster name, `Travel` or `Class start` |
| `classId` | starts only |

Ids: `start.<classId>`, `road.<classId>.<j>` (road after that start), `<cluster>.<slot>`,
`ks.<keystoneId>`, `br.<fromId>.<toId>[.<j>]`. Mastery choices are `<cluster>.m<k>`; they are not
graph nodes but live in `MASTERIES` and are stored in the same `player.passives` array.

`CLUSTERS[id]` = `{ id, name, color, ring, at, archetypes, x, y, nodes, notables, keystone, mastery: [{ id, cluster, index, mods }] }`.
`CLASS_CLUSTERS[classId]` = the three inner clusters a class is built to reach first.

## Clusters

| Ring | At | Cluster (id) | Archetypes | Keystone |
|---|---|---|---|---|
| A | 0 | Hoplon Wall (hoplon) | block, shield, oneHandShield | — |
| A | 1 | Shaken Earth (shakenEarth) | slam, melee | Tread of the Titans |
| A | 2 | Silver Bow (silverBow) | bow, projectile | — |
| A | 3 | Augury (augury) | crit | — |
| A | 4 | Stolen Fire (stolenFire) | fire, spell | — |
| A | 5 | Harmonia's Weave (harmonia) | elemental, attack, spell | — |
| A | 6 | Spearpoint (spearpoint) | strike, melee, unarmed | Monomachia |
| A | 7 | Victor's Laurels (laurels) | charges, warcry | Paean of Victory |
| A | 8 | Choral Rites (chorus) | aura, reservation, herald | Many Voices, One Song |
| A | 9 | Crossroads Hexes (crossroads) | curse | Hekate's Threefold Crown |
| A | 10 | Oath of Styx (styxOath) | styx | — |
| A | 11 | Herakles' Vigour (heracles) | life | — |
| B | 0 | Volley (volley) | projectile, bow | Arrow at the Throat |
| B | 1 | Hunter's Snares (snares) | trap | Hephaestus' Net |
| B | 2 | Wind-Footed (windFooted) | evasion | Dance of Daphne |
| B | 3 | Twin Blades (twinBlades) | dualWield, attack | Twin Fates |
| B | 4 | Stolen Thunder (stolenThunder) | lightning, spell | Thunder's Tithe |
| B | 5 | Answered Prayers (answered) | trigger | Overcharged Heavens |
| B | 6 | Boreal Wind (boreas) | cold, spell | Winter of Demeter |
| B | 7 | Maenad Trance (maenad) | channel, spin | Unbroken Hymn |
| B | 8 | Host of Shades (shades) | minion | Shepherd of Shades |
| B | 9 | Herms of the Road (herms) | totem | Herm-Bound |
| B | 10 | Burning Censer (censer) | ignite, dot, fire | Pyre of Oeta |
| B | 11 | Bronze Cuirass (cuirass) | armour | Skin of Bronze |
| C | 0 | Labrys Grip (labrys) | twoHanded, attack | Fated Blow |
| C | 1 | Flaying Knife (flaying) | bleed, dot, physical | Marsyas' Flaying |
| C | 2 | Sown Field (sownField) | mine | Kadmos' Sowing |
| C | 3 | Hydra's Venom (hydraVenom) | poison, dot, styx | Blood of the Hydra |
| C | 4 | Woven Aegis (wovenAegis) | aegis | Hollow Shade |
| C | 5 | Well of Mnemosyne (mnemosyne) | mana | Ichor Price |
| C | 6 | Widening Rings (wideningRings) | area | Poseidon's Reach |
| C | 7 | Red Thirst (redThirst) | leech, recovery | Thirst of the Erinyes |
| C | 8 | Nectar Cup (nectarCup) | flask | Drunk on Nectar |
| C | 9 | Winged Stride (wingedStride) | movement | Never Still |
| C | 10 | Lament (lament) | wither, dot, styx | Eurydice's Lament |
| C | 11 | Temple Wards (templeWards) | resistance | Mantle of Athena |

Coverage: bow, strike, slam, channel/spin, fire/cold/lightning/styx spells, bleed/poison/ignite/
wither, minions, totems, traps, mines, triggers, auras/reservation/heralds, curses, charges, block,
aegis, evasion, armour, life, mana, flasks, movement, crit, area, projectiles, two-handed, dual
wield, one hand + shield, leech, resistances. Weapon-style clusters use the conditions
`holdingShield`, `dualWielding`, `twoHanded` and `unarmed` (added to `CONDITIONS`; the game sets them in
`game/conditions.js` from the equipped weapon and offhand).

Per-node magnitudes (ProductDoc2 medians rescaled to our sheet): small 10–12% damage, 15% crit
chance, 5% life or +12 life, 6–10% defence, +2 block, +5 resistances, 3% move speed, 12% minion
damage; notables roughly 2–2.5× a small node, often with a second line; keystones are 25–60% "more"
with a matching cost.

## Keystones

Every keystone pairs a gain with a cost; `tests/tree.test.js` checks each has a drawback line and
spot-checks the rule on the sheet.

| Keystone | Cluster | Lines |
|---|---|---|
| Tread of the Titans | Shaken Earth | 25% more Skill Damage and 25% more Area of Effect with Slam skills; 12% less Skill Speed |
| Monomachia | Spearpoint | 30% more Skill Damage and 30% increased Critical Strike Chance with Strike skills; 30% less Area of Effect |
| Paean of Victory | Victor's Laurels | Warcries: 40% increased Cooldown Recovery, 30% increased Duration; +2 maximum Fury Charges; 50% reduced Charge Duration |
| Many Voices, One Song | Choral Rites | 30% increased Reservation Efficiency; 25% more Herald Damage; 8% less maximum Life |
| Hekate's Threefold Crown | Crossroads Hexes | +1 Curse; 15% increased Curse Effect; 10% less Skill Damage |
| Arrow at the Throat | Volley | 30% more Skill Damage with Projectile skills; 40% reduced Projectile Speed |
| Hephaestus' Net | Hunter's Snares | +3 to maximum Traps; 30% more Trap Damage; 30% reduced Trap and Mine Throwing Speed |
| Dance of Daphne | Wind-Footed | +25% chance to Dodge Hits; 60% reduced Armour; 10% reduced maximum Life |
| Winter of Demeter | Boreal Wind | 40% increased Effect of Chill; +15% chance to Freeze; 40% increased Freeze Duration; -30% to Fire Resistance |
| Thunder's Tithe | Stolen Thunder | 50% increased Effect of Shock; +20% chance to Shock; 40% more Mana Cost of Skills |
| Overcharged Heavens | Answered Prayers | -50% to Critical Strike Multiplier; 40% more Skill Damage with Fire or cold or Lightning skills if you have dealt a Critical Strike Recently |
| Twin Fates | Twin Blades | 20% more Skill Speed while Dual Wielding; 10% more Skill Damage while Dual Wielding; 10% less maximum Life |
| Unbroken Hymn | Maenad Trance | 40% more Skill Damage with Channelled skills; 15% more Damage taken while Channelling |
| Shepherd of Shades | Host of Shades | 35% more Minion Damage; +1 to maximum Minions; 15% less maximum Life |
| Herm-Bound | Herms of the Road | +1 to maximum Totems; 60% more Skill Damage with totem skills; 40% less Skill Damage |
| Pyre of Oeta | Burning Censer | 50% more Ignite Damage; +25% chance to Ignite; -30% to Fire Resistance |
| Skin of Bronze | Bronze Cuirass | 60% increased Armour; +5% additional Physical Damage Reduction; 8% reduced Movement Speed |
| Fated Blow | Labrys Grip | -100% to Critical Strike Chance; 30% more Skill Damage |
| Marsyas' Flaying | Flaying Knife | 50% more Bleeding Damage; +25% chance to cause Bleeding; 10% reduced Skill Speed |
| Kadmos' Sowing | Sown Field | +4 to maximum Mines; 25% more Mine Damage; 30% reduced Trap and Mine Throwing Speed |
| Never Still | Winged Stride | 15% increased Movement Speed; 10% more Skill Damage while moving; 20% more Damage taken while stationary |
| Hollow Shade | Woven Aegis | 99% less maximum Life; +100% to Styx Resistance; +15% to maximum Styx Resistance; 30% more maximum Aegis; Styx Damage does not bypass Aegis |
| Ichor Price | Well of Mnemosyne | Skills cost Life instead of Mana; 15% more maximum Life |
| Poseidon's Reach | Widening Rings | 40% more Area of Effect; 15% less Skill Damage |
| Thirst of the Erinyes | Red Thirst | 2% of Damage Leeched as Life; +5 Life gained on Hit; 15% less maximum Life |
| Drunk on Nectar | Nectar Cup | 50% increased Flask Effect; 40% reduced Flask Charges gained |
| Blood of the Hydra | Hydra's Venom | 50% more Poison Damage; +25% chance to Poison; -40% to Critical Strike Multiplier |
| Eurydice's Lament | Lament | 40% increased Effect of Wither; +5 to maximum Wither stacks; 10% reduced Movement Speed |
| Mantle of Athena | Temple Wards | +5% to all maximum Resistances; -40% to Styx Resistance |

## Build paths

Each mainstream archetype of the roster (`docs/roster.json` → `builds`) has a route: a cluster's
two notables plus a keystone, with the stats its skills actually scale with. "Pts" is the cost of
the whole route (notables and keystone, travel included) from the listed class starts; a level-40
character has 39 points before campaign bonuses. `tests/treeBuilds.test.js` checks every route
on the sheet of its skills, its cost from its home classes, that every class has at least two
full routes within 20 points and three within 39, that each class can pair two of its routes
inside 39, and that every stat key the tree uses changes a sheet field the game reads.

| Archetype | Skills + supports | Tree route | Keystone | Pts (class) |
|---|---|---|---|---|
| Strike | pankration, boltStrike, spearThrust, harpeCut + briareos, atropos, pyrrhicStep | Spearpoint → Laurels (Fury) → Augury | Monomachia | 8 agonist, 13 mystes/rhapsode |
| Unarmed (fist fighter) | pankration (no weapon) + briareos, atropos, antaeus, pyrrhicStep | Spearpoint's Unarmed nodes (Bare Knuckles, Hand Wraps, Pankratiast's Grip) + mastery "+2 added Physical to Attacks per 5 levels while Unarmed" → Laurels (Fury) | Monomachia | 9 agonist |
| Shield strike | shieldBash + ramrod, heavySwing | Hoplon Wall (shield-strike mastery) → Bronze Cuirass → Herakles | Skin of Bronze | 13 hoplite |
| Slam / warcry | earthshaker, tremor, leap + echo, cyclopeanForce; stentorCry | Shaken Earth → Hoplon / Cuirass; Widening Rings for area | Tread of the Titans | 9 hoplite, 9 hunter |
| Bow projectile | splitShot, piercingArrow, thunderArrow + multishot, hydraFork, pierce | Silver Bow → Volley → Augury / Wind-Footed | Arrow at the Throat | 18 hunter |
| Trap | snare, erisApple + hairTrigger, scatterSeed, deadfall | Hunter's Snares → Silver Bow | Hephaestus' Net | 12 hunter, 13 hoplite |
| Mine | erisApple, hyperboreanMist + dragonsTeeth, scatterSeed | Sown Field → Snares | Kadmos' Sowing | 15 hunter, 16 hoplite, 18 mystes |
| Crit trigger | kerykeionBolt / boltStrike casting stolenSpark, thunderOmen via kairos | Augury → Answered Prayers → Stolen Thunder | Overcharged Heavens | 21 mystes, 21 hunter, 23 agonist |
| Lightning shock | stolenSpark, thunderOmen + chain, keraunosShard, discharge | Stolen Thunder → Harmonia | Thunder's Tithe | 12 mystes, 13 agonist |
| Cold / freeze | khioneNeedle, dissonance, demeterGrief + frostbite, boreasBreath | Boreal Wind → Maenad (channel) or Stolen Thunder | Winter of Demeter | 12 agonist, 13 rhapsode, 15 mystes |
| Ignite | prometheanFire, censer, funeralPyre, fuseArrow + emberOffering, stoke | Burning Censer (corpse mastery) → Stolen Fire / Herms | Pyre of Oeta | 12 hierophant, 13 hoplite, 15 rhapsode |
| Poison | hydraVenom, plagueArrows + nessosBlood, aconite, tantalos | Hydra's Venom → Silver Bow or Augury | Blood of the Hydra | 15 hunter, 16 mystes |
| Bleed | harpeCut, snare + barbedBronze, nessosBlood | Flaying Knife → Shaken Earth / Hoplon | Marsyas' Flaying | 15 hoplite, 16 hunter |
| Styx wither DoT | thanatosKiss, miasma, crossroads, dirge + slowBurn, flashCycle | Oath of Styx → Lament (DoT multi, also feeds poison) | Eurydice's Lament | 17 hierophant, 20 rhapsode |
| Channelled spin | kouretes, censer, dissonance + pressureFeed, siphon, strophe | Maenad Trance → Laurels or Boreas | Unbroken Hymn | 12 rhapsode, 13 agonist, 17 hierophant |
| Warcry / charges | warPaean, stentorCry, frenzySong + chargeCoupling | Victor's Laurels → Spearpoint | Paean of Victory | 9 agonist, 9 rhapsode |
| Minion army | shadeChorus, spartoi, houndCall, gegenes + nekyia, furiesLash, maenadFrenzy | Host of Shades → Choral Rites | Shepherd of Shades | 12 rhapsode, 13 hierophant |
| Totem | hearthHerm, oxybeles, any spell + waysideHerm, fieldOfHerms | Herms of the Road → Censer (fire) | Herm-Bound | 12 hierophant, 13 rhapsode |
| Aura / herald | aresBanner, thunderAura, heralds + overstock | Choral Rites → Shades or Crossroads | Many Voices, One Song | 8 rhapsode, 13 agonist/hierophant |
| Curse | evilEye, niobeCurse, persephoneWinter, stygianVow | Crossroads Hexes → Oath of Styx | Hekate's Threefold Crown | 9 rhapsode, 9 hierophant |

Per class (cheapest routes first): **hoplite** slam, shield strike, trap, ignite, bleed, mine;
**hunter** slam, trap, mine, poison, bleed, bow, lightning; **mystes** lightning, strike, cold,
poison, mine, crit trigger; **agonist** unarmed, strike, warcry, cold, lightning, channel, aura;
**rhapsode** aura, warcry, curse, channel, minion, totem, cold; **hierophant** curse, ignite,
totem, minion, aura, styx DoT, channel. Unarmed nodes use the `unarmed` condition (no weapon
equipped, set by `game/conditions.js`).

## Masteries

After allocating either notable of a cluster, its mastery (the diamond at the cluster centre)
opens a picker with 3–4 bonuses. One choice per cluster; it costs one point. Changing it replaces
the old choice and counts as one refund; clearing it is one refund. A notable cannot be refunded
while it is the cluster's last allocated notable and a mastery is chosen (clear the mastery first).

## Rules (`src/systems/passives.js`)

- `canAllocate(id, allocated, classId)`: free, not a start, linked to the start or an allocated node.
- `refundBlocker(id, allocated, classId)` → `null | 'notAllocated' | 'orphans' | 'mastery'`; `canRefund`.
- `allocate`, `refund`, `chooseMastery`, `clearMastery` return a new array or `null`; never mutate.
- `pathTo(id, allocated, classId)`: shortest unallocated path to a node (target last); the panel
  allocates the whole path on click and previews it on hover.
- `passiveBudget(level, story)` = `level − 1 + campaignBonus(story)`; `campaignBonus` counts
  cleared campaign zones that have a `boss` (12). `passivePointsLeft(p)`; masteries cost a point.
- Respec: allocation is free; each refunded point costs one `RESPEC_CURRENCY` from level
  `FREE_RESPEC_LEVEL` (12). The currency is `RESPEC_CURRENCY` exported by `data/currency.js`
  (Asphodel Seed, `asphodel`); without one, refunds are free (`respecCharged()` is false).
- `sanitizePassives(raw, classId, budget)`: for saves. Accepts the array or the save object;
  drops non-strings, unknown/old ids, starts, duplicates and anything not connected to the class
  start; keeps at most one mastery per unlocked cluster; trims to budget keeping nodes in
  breadth-first order from the start, so the kept set stays connected. Never throws.
- `passiveSources(allocated)`: modifier sources of nodes and masteries, for the stat sheet.

## Adding a cluster

1. Pick a free ring slot or add a ring (rings need 12 clusters each — `build.js` checks).
   To add a ring, add it to `LAYOUT.rings` and join it to its neighbours in `buildGraph`.
2. Add `{ id, name, color, ring, at, archetypes, small: [[name, mods] ×2], notables: [[name, mods] ×2],
   mastery: [mods ×3–5], keystone? }` to the ring's file; add a keystone to `keystones.js` if named.
3. Use only stat keys the sheet reads and that have text (`data/text.js`), tags from `SKILL_TAGS`,
   conditions from `CONDITIONS`, counters from `COUNTERS`.
4. Add zh names to `src/locales/zh-CN/passives.js`.
5. `npm test`: tree.test.js checks overlap, reachability, distances, text, sheet effect and keystones.
   Changing a ring slot moves ids' positions only; ids stay stable unless the cluster id changes.
