# Combat reference

Code: `src/systems/stats.js` (+ `src/systems/sheet/{defence,offence}.js`), `src/systems/damage.js`
(pure maths), `src/systems/combatConst.js` (every constant below), `src/game/combat.js` (re-exports
`src/game/combat/*.js`), `src/game/conditions.js`, `src/game/spawn.js`,
`src/data/{monsterProfiles,monsterMods}.js`. Stat lines: `src/data/textCombat.js` (merged into
`STAT_TEXT`), Chinese in `src/locales/zh-CN/stats.js`. Tests: `tests/combatMath.test.js`,
`tests/combatGame.test.js`, `tests/monsterMods.test.js`, `tests/monsters.test.js`.

## Modifier grammar (unchanged)

A source is `{ statKey: value }`, or scoped `{ mods: { statKey: value }, tag, cond, not, per, max }`,
or an array of either. Keys starting with `more` multiply: one source gives `1 + v·n/100` where `n`
is its weight (1, or the counter value for `per`), and separate sources multiply together. Every
other key adds. "inc" below means an additive percentage, "flat" an added amount.

## Stat keys

Keys that existed before v0.4 keep their meaning unless marked **changed**.

### Life, mana, recovery
| Key | Kind | Meaning |
|---|---|---|
| `life`, `mana` | flat | maximum Life / Mana |
| `incLife`, `incMana`, `moreLife` | inc / more | maximum Life / Mana |
| `lifeRegen`, `manaRegen` | flat per second | regeneration |
| `lifeRegenPct` | % of max Life per second | regeneration |
| `incManaRegen` | inc | mana regeneration |
| `leech` | % of hit damage | life leeched instantly; one hit leeches at most 10% of maximum Life (**changed**: the cap) |
| `manaLeech` | % of hit damage | mana leeched (same cap, of maximum Mana) |
| `lifeOnHit`, `manaOnHit`, `lifeOnKill`, `manaOnKill` | flat | recovery per hit / kill |
| `lifeOnBlock` | flat | life gained when you block |
| `recoup` | % (0–100) | share of damage taken that returns as Life over 4 s |
| `flaskEffect` | inc | Life / Mana a flask restores |
| `flaskCharges` | inc | flask charge gain from kills |
| `maxFlasks` | flat | maximum flask charges (base 3) |

### Defence
| Key | Kind | Meaning |
|---|---|---|
| `armour`, `incArmour` | flat / inc | Armour (physical hits) |
| `physReduction` | % additive | extra physical damage reduction, added to the armour result (cap 90% together) |
| `evasion`, `incEvasion` | flat / inc | Evasion (attacks only) |
| `dodge` | % (cap 60) | flat chance to avoid any hit (kept from v0.3) |
| `block`, `maxBlock` | % / flat | chance to block a hit (cap 75, `maxBlock` raises the cap to at most 90) |
| `aegis`, `incAegis`, `moreAegis` | flat / inc / more | maximum Aegis |
| `aegisRecharge` | inc | Aegis recharge rate (base 33.3% of maximum per second) |
| `aegisStart` | inc ("faster start") | recharge delay = 4 s ÷ (1 + v/100) |
| `aegisStopsStyx` | flag (>0) | Styx damage no longer bypasses Aegis |
| `fireRes`, `coldRes`, `lightningRes`, `styxRes` | % | one resistance |
| `allRes` | % | fire, cold and lightning resistance (not Styx) |
| `maxFireRes`, `maxColdRes`, `maxLightningRes`, `maxStyxRes`, `maxAllRes` | flat | raise a cap (base 75, hard cap 90) |
| `ailmentAvoid` | % | chance to avoid ailments from monster hits |
| `moreTaken` | more | damage taken |
| `moveSpeed` | inc | movement speed |

### Damage
| Key | Kind | Meaning |
|---|---|---|
| `incDamage`, `moreDamage` | inc / more | all damage |
| `incPhys`, `incFire`, `incCold`, `incLightning`, `incStyx` | inc | one damage type |
| `incElemental` | inc | fire, cold and lightning |
| `incAttack`, `incSpell` | inc | damage of attacks / spells (sheet built with `ctx.kind` or an `attack` / `spell` tag) |
| `addPhys`, `addFire`, `addCold`, `addLightning`, `addStyx` | flat | added damage for every skill (× the skill's effectiveness) |
| `addPhysToAttacks` … `addStyxToAttacks` | flat | added damage for attacks only |
| `addPhysToSpells` … `addStyxToSpells` | flat | added damage for spells only |
| `physAsFire`, `physAsCold`, `physAsLightning`, `physAsStyx` | % | physical damage gained as extra damage of a type |
| `critChance` | inc | critical strike chance (of the skill's base chance) |
| `critFlat` | flat % | added to the final chance |
| `critMulti` | flat % | added to the 150% critical multiplier |
| `penFire`, `penCold`, `penLightning`, `penStyx`, `penElemental` | % | hits ignore this much of the target's resistance |
| `armourPen` | % (0–100) | hits ignore this share of the target's Armour |
| `fireExposure`, `coldExposure`, `lightningExposure` | % chance | hits of that type apply Exposure (−15% resistance, 4 s) |
| `moreVsBurning`, `moreVsShocked`, `moreVsChilled`, `moreVsBleeding`, `moreVsPoisoned`, `moreVsWithered` | more | damage against enemies with that ailment |
| `moreVsElite`, `moreVsFullLife`, `moreVsLowLife` | more | damage against rare/boss, full-life, low-life enemies |
| `cullThreshold` | % (cap 40) | hits kill non-boss enemies below this life |
| `incSpeed`, `moreSpeed` | inc / more | skill speed |
| `incAttackSpeed`, `incCastSpeed` | inc | speed of attacks / spells only |
| `skillLevel` | flat | level of all skills |
| `levelFire`, `levelCold`, `levelLightning`, `levelPhysical`, `levelStyx`, `levelMelee`, `levelProjectile`, `levelSpell`, `levelMinion`, `levelArea` | flat | level of skills with that tag (folded into `sheet.skillLevel` of the skill's sheet) |

### Ailments and damage over time
| Key | Kind | Meaning |
|---|---|---|
| `igniteChance`, `shockChance`, `freezeChance`, `bleedChance`, `poisonChance` | % | chance on hit |
| `incDot`, `moreDot` | inc / more | all damage over time |
| `dotMulti` | flat % | damage over time multiplier (adds to the per-type ones) |
| `fireDotMulti`, `physDotMulti`, `styxDotMulti` | flat % | multiplier for Ignite / Bleed / Poison |
| `incIgnite`, `moreIgnite`, `incBleed`, `moreBleed`, `incPoison`, `morePoison` | inc / more | damage of one ailment |
| `incIgniteDuration`, `incBleedDuration`, `incPoisonDuration`, `incShockDuration`, `incChillDuration`, `incFreezeDuration`, `incAilmentDuration` | inc | duration |
| `shockEffect`, `chillEffect`, `witherEffect` | inc | strength (**changed**: `shockEffect` now scales the hit-sized Shock instead of adding to a flat 25%) |
| `maxWither` | flat | maximum Wither stacks you can apply (base 10) |
| `igniteSpread` | flag | Ignites spread when a burning enemy dies |
| `corpseExplode` | % | chance for kills to explode |

### Charges
| Key | Kind | Meaning |
|---|---|---|
| `maxFury`, `maxInsight`, `maxResolve` | flat | maximum charges (base 3) |
| `incChargeDuration` | inc | charge duration (base 10 s) |
| `furyOnKill`, `insightOnCrit`, `resolveOnHurt`, `resolveOnBlock` | % chance | gain a charge on that event |

### Skill shape and families
| Key | Kind | Meaning |
|---|---|---|
| `projectiles`, `pierce`, `chain`, `repeat` | flat | as before |
| `incArea`, `moreArea`, `incProjSpeed`, `incDuration`, `incKnockback`, `incCdr` | inc / more | as before |
| `moreCost`, `bloodCost` | more / flag | as before |
| `moreReserve` | more | mana reserved |
| `reserveEff` | inc | reservation efficiency: reserved mana ÷ (1 + v/100) |
| `incHerald`, `moreHerald`, `heraldArea` | inc / more | heralds |
| `minionDamage`, `moreMinionDamage`, `minionLife`, `minionSpeed`, `minionMoveSpeed` | inc / more | minions |
| `maxMinions` | flat | extra minions (added to a skill's own limit) |
| `totemDamage`, `moreTotemDamage`, `totemLife`, `totemPlaceSpeed` | inc / more | totems |
| `maxTotems` | flat | maximum totems (base 1) |
| `trapDamage`, `moreTrapDamage`, `mineDamage`, `moreMineDamage` | inc / more | traps / mines |
| `throwSpeed` | inc | trap and mine throwing speed |
| `maxTraps`, `maxMines`, `maxSentries` | flat | limits (bases 5, 5, 3) |
| `curseEffect` | inc | strength of curses you apply |
| `maxCurses` | flat | curses one enemy can carry (base 1) |
| `incRarity` | inc | item rarity |

### Conditions (`cond`)
`lowLife`, `fullLife`, `lowMana`, `recentKill`, `recentHit`, `channeling`, `moving`, `still`, `buffed`,
`hasAegis`, `fullAegis`, `recentBlock`, `recentEvade`, `recentCrit`, `maxFury`, `maxInsight`,
`maxResolve`, `ignited`, `chilled`, `shocked`, `bleeding`, `poisoned` (these five describe the player),
`holdingShield` (offhand base of class shield), `twoHanded` (weapon base or its class has `hands: 2`),
`dualWielding` (the offhand holds a weapon base) — gear conditions from `gearConds(p.equip)` in
`game/conditions.js`; unknown bases count as none of them.

### Counters (`per`)
`recentKills`, `heralds`, `sentries`, `mines`, `missingLife`, `levels`, `fury`, `insight`, `resolve`,
`totems`, `minions`. `totems` and `minions` count `g.totems` / `g.minions` (arrays the skill engine
owns; 0 while absent). "Recently" is 4 s (`RECENT`). Conditions are re-read every 0.1 s
(`game/conditions.js`) and the sheet is rebuilt only when one changes; gaining or spending a charge
forces the next check.

"Against … enemies" is a hit-time condition and is expressed with the `moreVs*` keys above.

### Unique rule flags the combat code honours
`sheet.flags` (collected by `src/data/items/flags.js`): `flagCritsShock`, `flagCritsPoison`,
`flagChillAlways` (ailments.js), `flagLeechToAegis` (hit.js), `flagEvadeSpells`,
`flagBlockRechargesAegis` (defence.js), `flagChargesLinger` (charges.js), `flagBleedExplode`
(kill.js: a bleeding enemy you kill bursts for 10% of its maximum Life as physical damage, radius
110). The other flags belong to the skill engine.

## Sheet fields worth knowing
`sheet.res[t]` (uncapped) and `sheet.maxRes[t]` for `t` in fire/cold/lightning/styx; `allRes`
(clamped, legacy display only); `evasion`, `block`, `blockCap`, `physReduction`, `maxAegis`,
`aegisRate` (share of max per second), `aegisDelay` (s), `aegisStopsStyx`, `ailmentAvoid`, `recoup`,
`charges { max { fury, insight, resolve }, duration, furyOnKill, insightOnCrit, resolveOnHurt,
resolveOnBlock }`, `flask { effect, charges, max }`. Offence: `kind` ('attack' | 'spell' | null),
`critInc`, `critFlat`, `critChance` (with the 5% default base), `critMulti` (1.5 = 150%), `inc[t]`
(already includes `incDamage`, `incElemental` and `incAttack`/`incSpell` for the sheet's kind),
`add[t]`, `addAttack[t]`, `addSpell[t]`, `physAsFire/Cold/Lightning/Styx`, `pen[t]`, `armourPen`,
`exposure { fire, cold, lightning }`, `vs { burning, shocked, chilled, bleeding, poisoned, withered,
elite, fullLife, lowLife }`, `ail { ignite, bleed, poison: { chance, dur, mult }, shock { chance,
dur, effect }, chill { dur, effect }, freeze { chance, dur }, wither { effect, max } }`, `cull`,
`leech`, `manaLeech`, `lifeOnHit`, `manaOnHit`, `curseEffect`, `maxCurses`, `minion { damage, life,
speed, moveSpeed, extra }`, `totem { damage, life, max, placeSpeed }`, `trap { damage, max,
throwSpeed }`, `mine { damage, max, throwSpeed }`, `reserveMult`, `byKind` and `tagLevel` (the
attack/spell and +level modifiers as written, for display). Legacy names kept: `igniteChance`,
`shockChance`, `igniteMult`, `shockEffect`.

## Formulas

### Player side
| Rule | Formula / value |
|---|---|
| Armour | `DR = A / (A + 5·D)` per physical hit of `D`; `DR + physReduction/100` capped at 90% |
| Evasion (attacks only) | `evade = clamp(1 − 1.25·acc / (acc + (eva/5)^0.9), 0, 0.95)`; monster `acc = 20 + 8·level` |
| Entropy | `p.entropy` (0–100, random start) gains `(1 − evade)·100` per attack; the attack lands when it reaches 100 (then −100). No streaks. |
| Dodge (legacy) | flat chance (cap 60%) to avoid any hit, rolled first |
| Block | chance (cap 75%, `maxBlock` up to 90%) to negate an attack or spell hit; not damage over time |
| Resistances | `res = clamp(sheet.res[t] − penalty, −100, maxRes[t])`; Styx never takes the penalty |
| Act penalty | Act I 0, Act II −15, Act III / threads / pinnacles / the Loom −30 (`resPenalty(zone)`) |
| Damage taken | `Σ mitigated parts × takenMore × (1 + Shock)` |
| Aegis | takes everything but Styx first (`aegisStopsStyx` lets it take Styx too); any damage resets the delay; after `aegisDelay` (4 s) it refills at `aegisRate·maxAegis` per second (33.3%/s) |
| Recoup | `recoup%` of damage that reached Life returns over 4 s |
| Leech | per hit `min(dmg·leech/100, 10% max Life)`; mana leech likewise; only `source` 'player' or 'trigger' |

### Hits on monsters
| Rule | Formula / value |
|---|---|
| Roll (`rollHit`) | `raw[t] = base[t]·1.12^(level−1) + (add[t] + addAttack/addSpell[t] + weapon[t])·eff`; phys→X conversions add on top; `hit[t] = raw[t]·(1 + inc[t]/100)·damageMore·mult·variance(0.85–1.15)·(crit ? critMulti : 1)` |
| Crit chance | `clamp(baseCrit·(1 + critInc/100) + critFlat, 0, 95)`; without `baseCrit` the sheet's 5%-based chance |
| Monster resistance | `clamp(min(75, res[t] + resUp + resDown[t]) − pen[t], −100, 75)` |
| Monster armour | `tier × 10 × 1.12^(level−1)`; DR as for the player (`armourPen` ignores a share), cap 90% |
| Divine | ×0.75 to everything except Styx |
| Taken multipliers | `(1 + shockAmt)·takenUp` (curses/marks) `· vsMult · modTaken`; the Styx part also `× (1 + Wither)` |
| Culling | non-boss below `cull%` of Life dies |

### Ailments on monsters (fields on the monster; `combat/ailments.js`)
| Ailment | Rule |
|---|---|
| Ignite | fire hit, `ignite.chance` or any crit; `dps = fire dealt / critMult × 0.4 × ignite.mult`, 4 s × `ignite.dur`; strongest only, a weaker one extends to half its duration |
| Bleed | physical hit, `bleed.chance`; `dps = phys / critMult × 0.35 × bleed.mult`, 5 s; ×2 while the monster moved last frame |
| Poison | phys or Styx hit, `poison.chance`; `dps = (phys+styx) / critMult × 0.2 × poison.mult`, 2 s; **stacks**: rates add, the pool keeps the total damage still owed (`e.poison.n` counts applications) |
| Wither | every Styx hit adds a stack (max 10 + `maxWither`), 4 s, refreshed together; each stack is +5%·`witherEffect` Styx **and** damage-over-time damage taken; no damage of its own |
| Chill | every cold hit; slow = `clamp(0.5·(cold/maxLife)^0.4·effect, 5%, 30%)`, 3 s; bosses feel half |
| Freeze | cold hit that crits or rolls `freeze.chance`: `0.06 s per 1% of max Life`, at least 0.3 s or nothing, at most 3 s; never bosses |
| Shock | lightning hit, `shock.chance` or a crit: `clamp(0.5·(lightning/maxLife)^0.4·effect, 5%, 50%)` more damage taken from hits, 4 s; sheetless shocks are 15% |
| Exposure | `fireExposure` etc.: −15% resistance for 4 s (a debuff) |
| Debuffs | `applyDebuff(e, { id, dur, res, allRes, taken, slow, curse }, curseEffect, maxCurses)`: same id refreshes, curses beyond `maxCurses` push out the oldest, bosses feel curses at 60% |
| DoT damage | `(burn + bleed + poison)·(1 + shockAmt)·takenUp·(1 + Wither)` per second |

### Ailments on the player (from monster hits; `combat/defence.js`, `combat/vitals.js`)
Fire hits ignite 25% of the time (20% of the fire dealt per second, 3 s), lightning hits shock 25%
(scaled as above, 3 s), cold hits chill (movement ×0.75, 2 s). Monster modifiers add Bleeding
(25% of the monster's damage per second, 4 s, ×2 while you move) and Poison (15%/s, stacking,
3 s). `ailmentAvoid` rolls once per hit. Player DoT is resisted (fire/Styx, with the act penalty),
not armoured, and drains Aegis first (except Styx).

### Charges
Fury: +4% skill speed and 4% more damage each. Insight: +50% increased crit chance each. Resolve: +4%
physical damage reduction and +4% elemental resistances each. Max 3 each (+`maxFury` …), 10 s
(`incChargeDuration`); gaining one refreshes every charge of its kind; they expire together.
Sources: `furyOnKill`, `insightOnCrit`, `resolveOnHurt`, `resolveOnBlock`, and skills
(`gainCharge(g, kind, n)`, `spendCharges(g, kind)` from `game/combat.js`).

## Contracts

### The hit object
`{ phys, fire, lightning, cold, styx, total, crit, critMult, kind }` — damage per type before the
target's defences (`rollHit` output; hand-built hits need the five types and `total`; `crit` and
`critMult` default to false / 1).

### `hitEnemy(g, e, hit, o = {})` → damage dealt
`o = { sheet, source = 'player', skillId = null, kx, ky, quiet, ail: { ignite, shock, freeze, bleed,
poison } }`. `source` ∈ `'player' | 'totem' | 'mine' | 'trap' | 'minion' | 'trigger' | 'herald'`.
`sheet` (the skill's sheet) enables penetration, ailments, `vs` multipliers, leech, culling and
Insight-on-crit; `o.ail` adds per-skill ailment chances. **hitEnemy applies every `sheet.vs`
multiplier itself — callers must not** (export `vsMult(sheet, e)` if a preview is needed).
Order: taken multipliers → mitigation → life → ailments → leech (player/trigger only) → knockback →
float text → monster-modifier reaction → events → cull/kill. Dead or invulnerable targets and
empty hits return 0.

### `hurtPlayer(g, amount, type = 'phys', kind = 'attack', attacker = null)` → damage to Aegis + Life
`type` is a damage type or a mix `{ phys: share, fire: share, … }` (shares are normalised; a
monster's `e.mix`). `kind`: `'attack'` (dodge, evasion, block), `'spell'` (dodge, block),
`'dot'` (no avoidance, no armour, no iframes, no hit reactions). `attacker` is the monster (for
its level's accuracy and its on-hit modifiers) or null (accuracy from `g.depth`). Ignored while
`p.iframes > 0` (except DoT); a landed hit grants 0.12 s of iframes, an avoided one 0.1 s.
Death: `killPlayer(g)` (state 'dead', run death recorded, player ailments cleared).

### Events (`src/game/events.js`)
| Event | Payload | Emitted by |
|---|---|---|
| `hit` | `{ source, target, skillId, hit }` | hitEnemy, every damaging hit |
| `crit` | same | hitEnemy, when `hit.crit` |
| `kill` | `{ source, target, skillId }` (the last hit's source/skill, also for DoT kills) | killEnemy |
| `hurt` | `{ amount, type, kind, attacker }` (`amount` after mitigation; `type` may be a mix) | hurtPlayer, landed hits and DoT ticks |
| `block` | `{ amount, type, attacker }` | hurtPlayer |
| `evade` | `{ attacker, how }` (`how` = 'evade' or 'dodge') | hurtPlayer |

Payloads are built only when someone listens.

### Per-frame entry points
`updateVitals(g, dt)` (from `updatePlayer`): Aegis, player ailments, recoup, charges; resets the
transient combat state on entering a new level. `updateMonsterMods(g, dt)` and `tickAilments(g, e,
dt)` (from `updateEnemies`). Monsters with `e.freeze > 0` are statues until it runs out.

## Monsters

### Profile (`src/data/monsterProfiles.js`)
`PROFILES[id] = { res: { fire, cold, lightning, styx }, armour: tiers, mix: { type: share } }` for
every monster and boss. On spawn a monster gets `e.res` (its own copy, plus modifiers), `e.armour`
(`monsterArmour(tiers, level)`), `e.mix` (melee and charge hits), `e.level` (accuracy). Ranged
shots use `def.element`; boss scripts keep `script.el`; divine bosses keep their 25% rule.

### Monster fields used by combat
`burn`, `bleed`, `poison` (`{ dps, t[, n] }` or null), `wither` (`{ n, t, per }` or null), `chill`,
`chillAmt`, `shock`, `shockAmt`, `freeze`, `debuffs`, `resUp`, `resDown`, `takenUp`, `slowed`,
`soul`, `auraDmg`, `auraSpeed`, `auraRes`, `lastSource`, `lastSkill`, `mv` (moved last frame).

### Modifier pool (`src/data/monsterMods.js`)
Schema: `{ name, desc, tint?, life?, dmg?, speed?, atk?, res?, armour?, add?, regen?, aura?: { dmg,
speed, res }, onHit?: 'bleed'|'poison', leech?, manaBurn?, shield?, soul?, elusive?, onDeath?:
'blast'|'split' }`. Magic monsters roll 1, rares 2 (`RARITY`); `spawnEnemy(g, type, x, y, rarity,
forcedMods)` can force them. Rules in `MOD_RULES` (aura radius 320, shield range 170 and 30% taken,
soul radius 420 and +10% per stack up to 10, …). Each modifier shows a mote in its `tint`; aura
and shield bearers also pulse a ring. Pool: Fast, Tough, Deadly, Volatile (kept), Pyre-touched,
Rime-touched, Thunder-touched, Styx-steeped (extra element + resistance), Hydra-blooded (3%/s
regeneration), War-banner / Wind-crier / Bronze Ward (auras), Soul-drinker, Lacerating, Venomous,
Hoplon-bearer, Sown (splits in two), Bloodthirsty, Bronze-plated, Skittish (darts away),
Lethe-touched (mana burn).

### Curves
Life ×1.14 per level (was 1.15: monsters now mitigate), damage ×1.075, experience ×1.13.
