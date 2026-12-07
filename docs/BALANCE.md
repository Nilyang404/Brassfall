# Balance pass (v0.4 skill rework)

How the numbers were measured, what was out of line, what changed and why. Tools:
`tools/balance.mjs` (CLI) and `tools/balance/*.mjs` (kit, arenas, matrix, setups, campaign bot,
report). Everything is headless and seeded, so a run repeats exactly while the code is unchanged.

```
node tools/balance.mjs skills [--json out.json]   # the skill matrix below (~7 min)
node tools/balance.mjs setups                     # forms, triggers, minion builds (~2 min)
node tools/balance.mjs utility                    # curses, warcries, marks, guards
node tools/balance.mjs run [class|all] [act]      # the campaign bot, 3 seeds per class
node tools/balance.mjs md out.json [dummy]        # Markdown tables of a saved run
node tools/balance.mjs diff before.json after.json id,id…
```

## Method

**The kit** (`tools/balance/kit.mjs`) is deliberately neutral so skills compare on their own numbers:
class Agonist, no passives, no supports, no heralds or auras; a white weapon of the best tier
that drops at the level, of the class the skill is meant for (`weapon[0]`; unarmed for
Pankration; sword for other attacks, wand for spells); a shield for one-handed attacks, a quiver
for bows, a focus for casters; Armour pieces, belt and jewellery with fixed defensive affixes at
the middle of the best open tier (none below level 8; Life and every other piece a resistance
from 8; every piece a resistance plus increased Armour from 18). Resulting defence:

| level | life | armour | fire / cold / lightning res |
|---|---|---|---|
| 1 | 126 | 87 | 0 / 0 / 0 |
| 10 | 530 | 87 | 58 / 14 / 14 |
| 20 | 892 | 513 | 75 / 75 / 50 |
| 30 | 1152 | 864 | 75 / 75 / 75 (over-capped) |
| 40 | 1332 | 1251 | 75 / 75 / 75 |

**Measures** (`tools/balance/matrix.mjs`, `arena.mjs`), at levels 1 / 10 / 20 / 30 / 40 and at every
reqLevel in the roster (so a skill is compared at its own reqLevel with everything a character of
that level could use):
- *dps 1* — damage per second on one held-in-place satyr dummy (no resistances or armour), 12 s,
  mana free, the better of standing 60 or 230 away (the player picks the range that suits the
  skill). Damage over time and minion damage count; it is life actually removed.
- *dps 8* — the same against a pack of 8 dummies (one in the middle, seven 70 away).
- *sustain* — share of the pack output kept with real mana and regeneration.
- *live* — seconds to kill the level's zone pack (the first template of the zone at full size:
  satyrs, harpies, hellhounds, golden guards, Threadless at 40) and the end fight (the First Sown
  guardian at 1, Aetos at 10, Hades at 20, Zeus at 30, Khaos at 40), monster AI running, two
  seeds. The bot keeps range (close for melee and self-centred skills, 210 otherwise), steps out of
  telegraphs, drinks flasks, hops beside its target when walled off. Deaths revive in place and
  are counted (☠); `!` = not finished in 60 s (pack) / 180 s (boss, 240 s at 40), the time then
  extrapolated from the boss's remaining life.
- Groups: melee attacks, ranged attacks (bows, thrown, wands, native traps/totems), spells
  (native spell totems and mines included), minions, movement. **Outlier rule**: outside 0.5×–2×
  of the group median at the same level on single-target or pack dps. Area skills are expected to
  sit above the median on pack dps; up to ~2.5× there is accepted.

**Bot notes.** Holding the left button starves the other slots (`useSlot` tries them in order and
the main skill re-locks first), so builds with skills in Q / E / R let go of the main skill for
0.5 s every 2.5 s. Totems are placed one short step toward the target and only when one is
missing (re-placing every cast kept them from ever shooting). Philoctetes' Brand is fired in
bursts (2.1 s on, 1.6 s off) because its fuse only goes off 1.5 s after the last arrow. Mines are
detonated every 0.9 s. (The engine has since fixed all three for real players: a fresh press
outranks a held skill, a held totem key no longer re-places next to a standing totem, and a pile at
20 fuses keeps counting down; see SKILLS.md "Player input". The bot patterns are kept so the
matrix stays comparable with earlier runs.)

**What the matrix cannot say.** Late live numbers (L30–40 bosses: many ☠ and `!`) reflect a kit
with no passives and no supports facing Zeus and Khaos; they compare skills with each other, not
the curve. The campaign bot (random passives, best drops worn, supports linked) is the curve check.

## Changes (old → new, why)

All skill numbers are mirrored in `docs/roster.json` (the content tests compare data with it).

### Skills
| skill | change | why |
|---|---|---|
| Earthshaker | base phys 42 → 28, eff/weaponPct 1.5 → 1.0 (150 → 100), aftershock ×1.5 → ×1.25 | 2.2–2.5× single, 3.8–4.7× pack at every level: the best skill in the melee group by far. Now 1.3–1.5× / ~2.1×: still the big slam |
| Strike of the Keraunos | dart damage 70% → 35%, fan 0.7 → 1.2 rad | all four darts struck the target in front (each stops at the first enemy), so single target was 4.1×. Wider fan lets the outer darts fly past a lone target into the crowd: 1.9× single |
| Hermes' Feint | base 24 → 40, eff 1.5 → 2.5 (weaponPct 250), recharge 2 → 1.5 s | 0.3× single, packs took 25–90 s: limited by its three uses. Now 0.7× single; still a movement strike |
| Pankration | base 9 → 11, eff 0.85 → 1.05 | Agonist starter at 0.7× single / 0.5× pack |
| Dance of the Kouretes | base 7 → 9, eff 0.55 → 0.7 | 0.6× single; now 0.8× |
| Sacrificial Cut | base 14 phys + 6 fire → 12 + 5, eff 1.1 → 1.0 | free starter at 2.3–2.5× pack; now 1.7–2.0× |
| Split Shot | base 11 → 9, eff 1.0 → 0.85 | three arrows shotgun a single target up close (1.8× ranged median, ~3.4× Stolen Spark at 10): Huntress killed the Act I boss in ~10 s, Mystes in 60–290 s |
| Volley of Artemis | base 4 → 7, eff 0.75 → 1.2, impact radius 30 → 40, cost 8 → 6 | 0.2× single, 0.5–0.9× pack, ran out of mana. Now 0.5–0.7× / 1.0–1.8× |
| Apollo's Pestilence | base 9 → 5, eff 0.3 → 0.2, stake tick 0.5 → 0.6 s, max stakes 16 → 12 | 2.2–2.7× single, 4.7–6.8× pack, bosses melted (31 s at 30). Now 1.2–1.3× / 1.8–2.3× |
| Arrow of the Kyklopes | base 6 → 9, eff 0.95 → 1.4, chain 60% → 75%, cost 7 → 5 | 0.3–0.4× and mana-starved (54–80% sustain). Now 0.5–0.7× single (it is the clear skill) |
| Kerykeion Bolt | base 6 → 10, eff 1.0 → 1.6, burst radius 45 → 60 | 0.3–0.4× single / 0.3–0.6× pack; now 0.5–0.7× / 0.7–1.1× |
| Oxybeles | base 8 → 11, eff 0.7 → 1.0, interval 0.4 → 0.35 s | 0.5–0.6× even with the totem left to shoot; now ~1.0× single |
| Hydra's Venom | base 16 → 8, pool 30% → 20% | 1.8–2.2× single, 5–9× pack at cost 8 |
| Bronze Snare | base 30 → 24 | 3.7–5× pack (sustain-limited, still the strongest trap) |
| Stymphalian Feathers | orbit radius 90 → 60 | live packs never died (120 s): the ring passed outside monsters standing in melee. Packs now die in 5–21 s |
| Stolen Spark | base 16 → 21 | Mystes starter; with Split Shot trimmed, the spell starter had to carry the Act I boss |
| Triple Moon | base 14 → 6 | three returning blades all hit a lone target twice: 4.0–4.4× single. Now 1.5–1.8× |
| Kiss of Thanatos | base 30 → 36 | 0.8× single (pack 0.2× is its nature) |
| Burnt Offering | base 14 → 24 | 0.35–0.4× single / 0.6–0.7× pack |
| Ritual Miasma | base 10 → 20 | 0.25–0.3× / 0.5× (spreading on kill is not seen on dummies) |
| Crossroads | base 12 → 18 | 0.4× / 0.8× |
| Wall of Phlegethon | base 12 → 24 | 0.3× / 0.25–0.4× (its fire feed for projectiles is not measured) |
| Hyperborean Mist | base 14 → 22 | 0.36–0.4× / 0.7× |
| Fulfilment | base 70 → 40, eff 2.6 → 1.5 | 2.3–2.6× single, 4.8–5× pack |
| Dissonance | base 5.5 → 7 | Rhapsode starter; Rhapsode was the only class failing Act I (a regenerating guardian and Aetos) |
| Dirge | base 20 → 17 | 2.0–2.7× pack at 14 mana |
| Apple of Eris | base 32 → 13, eff 1.4 → 0.6 | 3.2–3.4× single, 6.2–6.5× pack |
| Chorus of Shades | base 8 → 11 | 0.6× single minion |

### Supports
| support | change | why |
|---|---|---|
| Wayside Herm | 35% less → 20% less damage | one herm dealt 0.5× of casting by hand (35% less damage and 20% less speed multiply). Now 0.6–0.7×, the price of your hands being free |
| Gastraphetes | 30% less → 15% less damage | the same: 0.5× → 0.6× |

### Monsters
| what | change | why |
|---|---|---|
| Hydra-blooded (`regenerating`) | 3% → 1.5% life per second | a Hydra-blooded rare guardian (rare ×6, guardian ×2.2) out-healed a level-5 character's whole damage (Rhapsode stuck at Brontes at 100% for 10 minutes) |
| Aetos Kaukasios | base life 2600 → 2200 | the Act I wall: 2.5–5× longer than any other Act I boss for spell starters; casters died repeatedly |
| Aetos Kaukasios | lightning resistance 50 → 25 | halved the Mystes starter at the act's last fight |

Monster life growth (1.14 per level) was left alone: with supports linked, the campaign bot clears
Acts I–II with no deaths and reaches Act III bosses at the expected level (below).

## Results

### Campaign: fresh characters, Act I (`run all 1`, 3 seeds each)
Before the pass Mystes failed Aetos in 2 of 3 seeds and Rhapsode was stuck at the regenerating
Brontes or at Aetos in 2 of 3. After: all 18 runs clear Act I.

| class | time (3 seeds) | deaths | Aetos fight |
|---|---|---|---|
| Hoplite | 161 / 181 / 157 s | 0 / 0 / 0 | 15 / 16 / 20 s |
| Huntress | 145 / 121 / 107 s | 0 / 1 / 0 | 13 / 12 / 7 s |
| Mystes | 170 / 237 / 164 s | 2 / 1 / 1 | 23 / 32 / 49 s |
| Agonist | 161 / 122 / 109 s | 0 / 0 / 0 | 12 / 14 / 8 s |
| Rhapsode | 442 / 229 / 230 s | 9 / 1 / 1 | 300 / 72 / 37 s |
| Hierophant | 153 / 116 / 133 s | 0 / 0 / 0 | 14 / 8 / 21 s |

Rhapsode is still the weakest Act I class (a low-life caster that stands still to channel, and
its supports drain Dissonance's mana); seed 1 rolls poor passives and needs several tries at
Aetos. The bot only plays the starting loadout.

### Campaign: whole run, seed 1, supports linked by the bot
Hoplite, Huntress, Mystes, Agonist and Hierophant clear Acts I and II without dying at bosses
(Hades 33–50 s). Rhapsode (3 seeds) beats Hades in 2 of 3 (61 s, 81 s; the third is stuck at
Hades at 77%) and stops at the Twins. Act III is where a bot
with random passives, plain damage supports and the starting loadout runs out: Ares, the Twins or
Zeus stop each class at level 24–28 (zone levels 26–30). That is a ceiling of the bot (no
ascendancy, no gear crafting, no skill swaps), not yet evidence that the late curve is wrong;
re-check with a smarter bot before touching Act III monster numbers.

### Forms, triggers and minions (`setups`), after
"vs hand" is dps relative to the same skill used by hand (single / pack).

| setup | L20 vs hand | L40 vs hand | L20 pack kill / boss |
|---|---|---|---|
| Spark mines (Dragon's Teeth) | 1.2 / 1.2 | 1.1 / 1.2 | 2.8 s / 58 s |
| Fireball mines | 1.2 / 1.8 | 1.3 / 1.3 | 4.5 s / 82 s |
| Spark herm (Wayside Herm) | 0.6 / 0.6 | 0.6 / 0.6 | 2.2 s / 118 s |
| Omen herm | 0.7 / 0.7 | 0.6 / 0.7 | 4.4 s / 180 s! |
| Split Shot ballista (Gastraphetes) | 0.6 / 0.6 | 0.6 / 0.6 | 7 s / 180 s! |
| Fireball traps (Deadfall) | 1.1 / 1.6 | 1.2 / 1.2 | 3.8 s / 85 s |
| Fulfilment traps | 1.2 / 1.2 | 1.2 / 1.2 | 4.4 s / 154 s |
| Pankration + Kairos → Spark | 1.1 / 1.6 | 1.2 / 1.4 | 1.9 s / 145 s |
| Split Shot + Kairos → Fireball | 1.3 / 1.6 | 1.3 / 1.9 | 3 s / 76 s |
| Censer + Strophe → Spark (L30) | 1.9 / 1.5 | 1.9 / 1.5 | 2.4 s (L30) |
| Split Shot + Keres → Miasma | 1 / 1 | 1 / 1 | dummies never die, so Keres never fires |
| Sown Men + Nekyia + Lash | 1.9 / 1.9 | 1.9 / 2.0 | 2.6 s / 45 s |
| Call the Pack + Nekyia + Lash | 1.6 / 1.5 | 1.6 / 1.6 | 4.3 s / 28 s |
| Chorus of Shades + Nekyia | 1.3 / 1.3 | 1.3 / 1.3 | 3.2 s / 180 s! |
| Earthborn Guardian + Vigour | 1 / 1 | 1 / 1 | 1.6 s / 180 s! |
| Dory Thrust + Omen on hurt (Nemesis' Due) | ~1 | ~1 | the kit takes too little damage in a pack to fire it often |

Mines and traps are a modest gain (+10–30%, more on packs) for their delay; herms and ballistas
are now 0.6–0.7× of the hand-cast skill (one totem; Field of Herms adds another); Kairos and
Strophe add 10–90%. Nemesis' Due could not be judged with this kit.

### Utility skills (`utility`): more single-target dps for a reference skill, after
Evil Eye +2–19%, Curse of Niobe +11–30%, Persephone's Winter +6–25%, Stygian Vow +19–37%,
War Paean +8–10%, Stentor's Cry +9–15%, Dithyramb +12–25%. Every one helps at its reqLevel.
The guard (Skin of the Nemean Lion) measure is noise: the kit takes almost no damage from a single
zone pack, so its "% less damage taken" divides tiny numbers; it was not tuned.

### Skill matrix: before → after (ratio to the group median, single / pack)

| skill | at req (before → after) | L10 (before → after) | L20 (before → after) | L40 (before → after) |
|---|---|---|---|---|
| Earthshaker | 2.2 / 3.8 → 1.3 / 2 | - → - | 2.2 / 4.4 → 1.3 / 2.1 | 2.5 / 4.7 → 1.5 / 2.2 |
| Pankration | 0.7 / 0.5 → 0.8 / 0.6 | 0.8 / 0.5 → 0.9 / 0.6 | 0.7 / 0.5 → 0.9 / 0.5 | 0.8 / 0.6 → 1 / 0.5 |
| Sacrificial Cut | 1.2 / 2.3 → 1.1 / 2 | 1.3 / 2.2 → 1.1 / 1.9 | 1.3 / 2.4 → 1.1 / 1.7 | 1.4 / 2.5 → 1.2 / 1.7 |
| Strike of the Keraunos | 4.1 / 0.9 → 1.9 / 0.6 | 4.1 / 0.9 → 1.9 / 0.6 | 4.1 / 1 → 1.8 / 0.5 | 4.2 / 1 → 1.9 / 0.5 |
| Hermes' Feint | 0.3 / 0.1 → 0.7 / 0.1 | - → - | 0.3 / 0.1 → 0.7 / 0.1 | 0.3 / 0.1 → 0.7 / 0.1 |
| Dance of the Kouretes | 0.6 / 0.9 → 0.8 / 1 | - → - | 0.6 / 1 → 0.7 / 1 | 0.6 / 1 → 0.8 / 1 |
| Split Shot | 1 / 1 → 1 / 1 | 1.8 / 1 → 1.5 / 0.4 | 1.8 / 0.5 → 1.7 / 0.4 | 1.5 / 0.8 → 1.4 / 0.5 |
| Volley of Artemis | 0.2 / 1 → 0.6 / 1.8 | 0.2 / 0.9 → 0.5 / 1.2 | 0.2 / 0.5 → 0.7 / 1 | 0.2 / 0.6 → 0.5 / 1.3 |
| Apollo's Pestilence | 2.2 / 6.6 → 1.2 / 2.1 | - → - | 2.7 / 4.7 → 1.3 / 1.8 | 2.4 / 6.8 → 1.3 / 2.3 |
| Arrow of the Kyklopes | 0.4 / 0.6 → 0.6 / 0.6 | 0.4 / 0.6 → 0.6 / 0.6 | 0.4 / 0.3 → 0.7 / 0.5 | 0.3 / 0.4 → 0.5 / 0.6 |
| Kerykeion Bolt | 0.4 / 0.5 → 0.7 / 1.1 | 0.4 / 0.6 → 0.6 / 0.8 | 0.3 / 0.3 → 0.6 / 0.7 | 0.3 / 0.4 → 0.5 / 1 |
| Oxybeles | 0.6 / 0.6 → 1.1 / 0.8 | - → - | 0.6 / 0.3 → 1 / 0.4 | 0.5 / 0.5 → 0.9 / 0.6 |
| Hydra's Venom | 1.8 / 5.4 → 0.9 / 1.6 | - → - | 2.2 / 5 → 1 / 1.8 | 2.2 / 9 → 1 / 3 |
| Bronze Snare | 1.1 / 3.7 → 1 / 2.2 | 1.3 / 5.1 → 1 / 2.2 | 1.4 / 2.8 → 1.2 / 2 | 1.3 / 5 → 1.2 / 3.3 |
| Stymphalian Feathers | 1 / 1.3 → 1.3 / 1.1 | 1 / 1.3 → 1.3 / 1.1 | 1.1 / 1.3 → 1.4 / 1.1 | 1.1 / 1.3 → 1.4 / 1.2 |
| Stolen Spark | 1 / 1 → 1 / 1 | 1 / 1 → 1.3 / 1.1 | 1 / 1 → 1.3 / 1.1 | 1.1 / 1 → 1.3 / 1.1 |
| Triple Moon | 4.1 / 1.7 → 1.5 / 0.7 | 4 / 2.3 → 1.6 / 0.8 | 4.2 / 2.3 → 1.8 / 0.8 | 4.2 / 2 → 1.7 / 0.7 |
| Kiss of Thanatos | 0.8 / 0.2 → 0.8 / 0.3 | 0.8 / 0.2 → 0.9 / 0.2 | 0.8 / 0.2 → 0.9 / 0.2 | 0.8 / 0.2 → 0.9 / 0.2 |
| Burnt Offering | 0.4 / 0.6 → 0.5 / 1 | 0.4 / 0.7 → 0.6 / 1 | 0.4 / 0.7 → 0.6 / 1 | 0.4 / 0.7 → 0.6 / 1 |
| Ritual Miasma | 0.3 / 0.5 → 0.5 / 0.8 | 0.3 / 0.5 → 0.5 / 0.8 | 0.3 / 0.5 → 0.5 / 0.8 | 0.3 / 0.5 → 0.5 / 0.8 |
| Crossroads | 0.4 / 0.8 → 0.6 / 1 | 0.4 / 0.8 → 0.6 / 1 | 0.4 / 0.8 → 0.6 / 1 | 0.4 / 0.8 → 0.6 / 1 |
| Wall of Phlegethon | 0.3 / 0.3 → 0.6 / 0.4 | - → - | 0.3 / 0.4 → 0.6 / 0.6 | 0.3 / 0.2 → 0.6 / 0.4 |
| Hyperborean Mist | 0.4 / 0.7 → 0.5 / 0.9 | - → - | 0.4 / 0.7 → 0.6 / 0.9 | 0.4 / 0.7 → 0.6 / 0.9 |
| Fulfilment | 2.5 / 4.9 → 1.4 / 2.3 | - → - | 2.3 / 5 → 1.3 / 2.4 | 2.6 / 4.9 → 1.4 / 2.3 |
| Dissonance | 1 / 1.4 → 1 / 1.4 | 1 / 1.9 → 1.2 / 2 | 1 / 1.9 → 1.3 / 2 | 1 / 1.2 → 1.2 / 1.3 |
| Dirge | 1.3 / 2 → 1 / 2.1 | 1.4 / 2.7 → 1.2 / 1.9 | 1.3 / 2.7 → 1.1 / 1.9 | 1.4 / 2.7 → 1.1 / 1.8 |
| Apple of Eris | 3.4 / 6.5 → 1.3 / 2.1 | - → - | 3.2 / 6.3 → 1.3 / 2.1 | 3.4 / 6.5 → 1.3 / 2.2 |
| Chorus of Shades | 0.6 / 1 → 0.8 / 1.1 | - → - | 0.6 / 1 → 0.9 / 1.4 | 0.6 / 0.8 → 0.8 / 1 |

Before the pass, 321 of 630 matrix rows were outside 0.5×–2× on single or pack dps; after, 191, almost all of them area skills above 2× on pack (accepted, see Method) or single-target skills (Harpe Reap, Kiss of Thanatos, Hermes' Feint, minions) below 0.5× on pack by design. Still low on single target but kept for their role: Long Jump (0.4×, movement), Pyre of Patroklos (0.5×, needs corpses), Tremor (0.7×).

### Skill matrix after the pass

dps 1 / 8 per level; the last column is the ratio to the group median at the skill's own reqLevel.

#### melee

| skill | req | L1 dps 1 / 8 | L10 dps 1 / 8 | L20 dps 1 / 8 | L30 dps 1 / 8 | L40 dps 1 / 8 | req-level ratio |
|---|---|---|---|---|---|---|---|
| Dory Thrust | 1 | 86 / 340 | 167 / 701 | 532 / 2090 | 1465 / 6196 | 4979 / 20414 | 1 / 1 |
| Aspis Bash | 2 |  | 176 / 1401 | 549 / 4097 | 1565 / 11997 | 4991 / 41014 | 1 / 1.3 |
| Earthshaker | 12 |  |  | 701 / 5805 | 2164 / 17612 | 7426 / 59936 | 1.3 / 2 |
| Pankration | 1 | 72 / 212 | 163 / 486 | 462 / 1386 | 1436 / 4302 | 4749 / 14257 | 0.8 / 0.6 |
| Sacrificial Cut | 1 | 93 / 675 | 187 / 1502 | 580 / 4540 | 1686 / 13276 | 5883 / 44839 | 1.1 / 2 |
| Swinging Censer | 4 |  | 147 / 1232 | 448 / 3776 | 1365 / 10835 | 4837 / 36638 | 0.8 / 1.3 |
| Harpe Reap | 4 |  | 180 / 179 | 541 / 540 | 1556 / 1505 | 5513 / 5494 | 1 / 0.2 |
| Tremor of Enkelados | 4 |  | 113 / 916 | 367 / 2778 | 1009 / 7951 | 3570 / 26981 | 0.6 / 1 |
| Strike of the Keraunos | 10 |  | 317 / 456 | 933 / 1321 | 2835 / 3937 | 9665 / 13487 | 1.9 / 0.6 |
| Hermes' Feint | 14 |  |  | 359 / 350 | 1068 / 1050 | 3392 / 3691 | 0.7 / 0.1 |
| Dance of the Kouretes | 12 |  |  | 386 / 2736 | 1131 / 8001 | 3769 / 26872 | 0.8 / 1 |

Live (melee): seconds to kill the level's zone pack / the end fight (`!` = not finished, ☠ = deaths per fight)

| skill | L1 | L10 | L20 | L30 | L40 |
|---|---|---|---|---|---|
| Dory Thrust | 1.1 / 142 ☠1.5 | 2.9 / 48 | 2.2 / 124 ☠0.5 | 5.1 / 398! ☠1.5 | 4.8 / 726! ☠6 |
| Aspis Bash |  | 2.1 / 104 ☠0.5 | 2.1 / 206! ☠2 | 4.4 / 488! | 5.4 / 1002! ☠6 |
| Earthshaker |  |  | 2.1 / 103 ☠1.5 | 3.7 / 321! ☠1.5 | 3.2 / 473! ☠5 |
| Pankration | 1.5 / 152 ☠0.5 | 2.4 / 72 | 3.4 / 233! ☠1 | 6.9 / 439! | 6 / 841! ☠6.5 |
| Sacrificial Cut | 1.3 / 117 | 1.9 / 49 | 3 / 127 ☠0.5 | 5 / 413! ☠2 | 4.1 / 745! ☠5 |
| Swinging Censer |  | 2 / 121 | 4.3 / 224! ☠1.5 | 5.3 / 523! | 5.4 / 1662! ☠4 |
| Harpe Reap |  | 4.1 / 71 | 6.5 / 237! | 12.1 / 437! ☠1 | 12 / 927! ☠5.5 |
| Tremor of Enkelados |  | 0.6 / 63 | 1.2 / 148 ☠2 | 2.4 / 291! | 2.7 / 875! ☠7 |
| Strike of the Keraunos |  | 3.3 / 50 | 3.2 / 144 ☠1.5 | 6.5 / 525! | 7.7 / 688! ☠5.5 |
| Hermes' Feint |  |  | 8.3 / 2190! | 16.5 / 434! | 28.5 / 954! ☠6.5 |
| Dance of the Kouretes |  |  | 2.7 / 259! | 7.8 / 561! | 5.7 / 1072! ☠2 |

#### movement

| skill | req | L1 dps 1 / 8 | L10 dps 1 / 8 | L20 dps 1 / 8 | L30 dps 1 / 8 | L40 dps 1 / 8 | req-level ratio |
|---|---|---|---|---|---|---|---|
| Long Jump | 8 |  | 42 / 323 | 123 / 1059 | 392 / 3136 | 1417 / 11083 | 0.3 / 0.4 |
| Marathon Charge | 6 |  | 187 / 1285 | 602 / 4062 | 1820 / 12606 | 6584 / 39641 | 1 / 1 |

Live (movement): seconds to kill the level's zone pack / the end fight (`!` = not finished, ☠ = deaths per fight)

| skill | L1 | L10 | L20 | L30 | L40 |
|---|---|---|---|---|---|
| Long Jump |  | 6.4 / 194! | 5.1 / 408! | 8.9 / 788! | 6.3 / 2259! |
| Marathon Charge |  | 2.4 / 48 | 1.2 / 90 ☠1 | 2.6 / 216! ☠2.5 | 2.9 / 517! ☠9 |

#### ranged

| skill | req | L1 dps 1 / 8 | L10 dps 1 / 8 | L20 dps 1 / 8 | L30 dps 1 / 8 | L40 dps 1 / 8 | req-level ratio |
|---|---|---|---|---|---|---|---|
| Split Shot | 1 | 223 / 233 | 372 / 374 | 1104 / 1100 | 3047 / 3096 | 10054 / 10242 | 1 / 1 |
| Starpiercer | 4 |  | 252 / 951 | 736 / 2950 | 2204 / 8402 | 8176 / 15384 | 0.9 / 1 |
| Discus | 3 |  | 295 / 859 | 859 / 2585 | 2549 / 7527 | 8654 / 16854 | 0.8 / 1.1 |
| Volley of Artemis | 6 |  | 117 / 1046 | 486 / 3029 | 1056 / 7610 | 3531 / 24168 | 0.6 / 1.8 |
| Apollo's Pestilence | 14 |  |  | 874 / 5279 | 2438 / 15584 | 9302 / 42831 | 1.2 / 2.1 |
| Arrow of the Kyklopes | 10 |  | 151 / 501 | 437 / 1406 | 1163 / 3730 | 3718 / 11835 | 0.6 / 0.6 |
| Philoctetes' Brand | 16 |  |  | 475 / 4848 | 2285 / 11268 | 7008 / 46950 | 0.6 / 2 |
| Oxybeles | 12 |  |  | 648 / 1312 | 1873 / 3660 | 6136 / 12065 | 1.1 / 0.8 |
| Kerykeion Bolt | 6 |  | 147 / 721 | 413 / 2069 | 1142 / 5775 | 3764 / 18988 | 0.7 / 1.1 |
| Hydra's Venom | 11 |  |  | 653 / 5286 | 2026 / 16229 | 7139 / 57240 | 0.9 / 1.6 |
| Bronze Snare | 6 |  | 259 / 1853 | 808 / 5777 | 2481 / 17897 | 8527 / 62008 | 1 / 2.2 |

Live (ranged): seconds to kill the level's zone pack / the end fight (`!` = not finished, ☠ = deaths per fight)

| skill | L1 | L10 | L20 | L30 | L40 |
|---|---|---|---|---|---|
| Split Shot | 2.2 / 6 | 3.7 / 25 | 4.2 / 116 ☠1 | 11.2 / 214! ☠7 | 15.8 / 593! ☠11 |
| Starpiercer |  | 6.6 / 30 | 1.9 / 72 | 4.7 / 149 ☠4.5 | 4 / 413! ☠6.5 |
| Discus |  | 3.8 / 26 | 2.1 / 87 | 5.6 / 141 ☠1 | 4.6 / 401! ☠1.5 |
| Volley of Artemis |  | 1.4 / 23 | 2.6 / 122 ☠2 | 7.3 / 275! ☠5 | 6.9 / 552! ☠10 |
| Apollo's Pestilence |  |  | 3.8 / 169 ☠2 | 3.7 / 76 ☠2 | 6 / 424! ☠6.5 |
| Arrow of the Kyklopes |  | 2 / 116 ☠1.5 | 2.5 / 184! ☠2.5 | 8.4 / 896! ☠5 | 8.8 / 1908! ☠10.5 |
| Philoctetes' Brand |  |  | 7.2 / 123 ☠2.5 | 9.1 / 248! ☠4 | 7.1 / 1053! ☠8 |
| Oxybeles |  |  | 7.8 / 98 | 11.2 / 207! ☠3.5 | 11.9 / 650! ☠9.5 |
| Kerykeion Bolt |  | 5 / 112 ☠0.5 | 4.7 / 407! | 64.1! / 635! ☠2.5 | 63.4! / 1462! ☠7.5 |
| Hydra's Venom |  |  | 5.7 / 285! | 5.4 / 152 ☠0.5 | 8.1 / 633! ☠0.5 |
| Bronze Snare |  | 0.9 / 77 | 3.9 / 172 ☠1.5 | 4.7 / 289! ☠1 | 4.9 / 819! ☠6.5 |

#### spell

| skill | req | L1 dps 1 / 8 | L10 dps 1 / 8 | L20 dps 1 / 8 | L30 dps 1 / 8 | L40 dps 1 / 8 | req-level ratio |
|---|---|---|---|---|---|---|---|
| Stymphalian Feathers | 10 |  | 178 / 727 | 585 / 2419 | 1975 / 8092 | 6802 / 27861 | 1.3 / 1.1 |
| Stolen Spark | 1 | 57 / 239 | 173 / 677 | 558 / 2295 | 1775 / 7609 | 6769 / 25996 | 1 / 1 |
| Triple Moon | 4 |  | 224 / 502 | 763 / 1701 | 2545 / 5562 | 8773 / 17169 | 1.5 / 0.7 |
| Promethean Fire | 1 | 56 / 161 | 156 / 465 | 463 / 1430 | 1752 / 5045 | 5730 / 22120 | 1 / 0.7 |
| Khione's Needle | 4 |  | 129 / 463 | 430 / 1569 | 1337 / 5144 | 4817 / 9528 | 0.8 / 0.4 |
| Kiss of Thanatos | 6 |  | 119 / 124 | 410 / 392 | 1286 / 1290 | 4488 / 4521 | 0.8 / 0.3 |
| Demeter's Grief | 8 |  | 136 / 1112 | 493 / 3725 | 1444 / 12410 | 5137 / 43148 | 1 / 1.7 |
| Burnt Offering | 8 |  | 80 / 638 | 264 / 2114 | 872 / 6975 | 3027 / 24213 | 0.5 / 1 |
| Ritual Miasma | 9 |  | 66 / 532 | 220 / 1761 | 727 / 5813 | 2522 / 20177 | 0.5 / 0.8 |
| Crossroads | 10 |  | 80 / 639 | 265 / 2118 | 874 / 6991 | 3033 / 24267 | 0.6 / 1 |
| Wall of Phlegethon | 12 |  |  | 264 / 1321 | 872 / 4360 | 3027 / 9080 | 0.6 / 0.4 |
| Pyre of Patroklos | 13 |  |  | 226 / 1732 | 717 / 5506 | 2430 / 18756 | 0.4 / 0.8 |
| Omen of the Thunderer | 14 |  |  | 411 / 3066 | 1336 / 10191 | 4472 / 35657 | 1 / 1.5 |
| Hyperborean Mist | 18 |  |  | 242 / 1911 | 799 / 6306 | 2774 / 21890 | 0.5 / 0.9 |
| Fulfilment | 18 |  |  | 565 / 4976 | 1793 / 16024 | 7136 / 55853 | 1.4 / 2.3 |
| Dissonance | 1 | 56 / 332 | 161 / 1269 | 542 / 4233 | 1758 / 13756 | 5930 / 30398 | 1 / 1.4 |
| Dirge | 5 |  | 158 / 1189 | 488 / 4027 | 1612 / 12673 | 5781 / 44687 | 1 / 2.1 |
| Herm of Hestia | 7 |  | 134 / 527 | 433 / 1757 | 1482 / 5846 | 5034 / 15345 | 0.9 / 1.4 |
| Apple of Eris | 15 |  |  | 551 / 4461 | 1832 / 14672 | 6572 / 52370 | 1.3 / 2.1 |

Live (spell): seconds to kill the level's zone pack / the end fight (`!` = not finished, ☠ = deaths per fight)

| skill | L1 | L10 | L20 | L30 | L40 |
|---|---|---|---|---|---|
| Stymphalian Feathers |  | 4.9 / 41 | 9.5 / 126 ☠1.5 | 15.2 / 417! ☠3.5 | 21.3 / 798! ☠16 |
| Stolen Spark | 1.1 / 84 | 0.7 / 54 | 1.6 / 75 | 3.3 / 544! ☠5.5 | 4 / 689! ☠8.5 |
| Triple Moon |  | 3.7 / 48 | 4.7 / 251! | 10.3 / 232! ☠6 | 11.3 / 478! ☠8 |
| Promethean Fire | 2 / 17 | 3.6 / 46 | 6 / 109 ☠0.5 | 5.7 / 178! ☠6 | 7.3 / 853! ☠9.5 |
| Khione's Needle |  | 4.6 / 67 | 2.5 / 263! | 5.6 / 249! ☠5 | 6.1 / 992! ☠10 |
| Kiss of Thanatos |  | 10.1 / 69 | 11.2 / 2468! | 15.7 / 302! ☠4 | 21.7 / 941! ☠11 |
| Demeter's Grief |  | 1.3 / 119 ☠1.5 | 1.6 / 241! | 3.9 / 400! ☠0.5 | 4.2 / 1358! ☠9.5 |
| Burnt Offering |  | 0.7 / 95 ☠1 | 5.9 / 171 ☠1.5 | 3.1 / 298! ☠4 | 4.5 / 1458! ☠10.5 |
| Ritual Miasma |  | 0.8 / 108 ☠1.5 | 1.7 / 390! | 2.7 / 265! ☠4.5 | 4.2 / 1312! ☠11 |
| Crossroads |  | 0.9 / 85 ☠0.5 | 1.8 / 339! | 3.3 / 206! ☠6.5 | 5.5 / 977! ☠10 |
| Wall of Phlegethon |  |  | 8.1 / 175 ☠2 | 5.4 / 300! ☠4.5 | 6 / 1458! ☠11 |
| Pyre of Patroklos |  |  | 10.7 / 579! | 9.8 / 886! ☠4.5 | 12.8 / 4119! ☠10 |
| Omen of the Thunderer |  |  | 5.8 / 263! | 6.8 / 1408! ☠4 | 10.5 / 1659! ☠10.5 |
| Hyperborean Mist |  |  | 5.5 / 154 ☠1 | 7.6 / 175 ☠5 | 6.9 / 755! ☠8.5 |
| Fulfilment |  |  | 5 / 136 ☠1 | 2.5 / 215! ☠3.5 | 5.8 / 993! ☠10 |
| Dissonance | 1 / 49 ☠1 | 1.4 / 47 | 1.3 / 148 ☠1.5 | 2.9 / 177 ☠6.5 | 5.2 / 818! ☠8.5 |
| Dirge |  | 1.1 / 124 ☠1.5 | 1.8 / 339! | 2.3 / 331! ☠3 | 4 / 1203! ☠8.5 |
| Herm of Hestia |  | 1.5 / 78 | 18.2 / 151 ☠1 | 6.5 / 277! ☠4 | 16.1 / 920! ☠10.5 |
| Apple of Eris |  |  | 7.3 / 242! | 6.5 / 357! ☠4 | 8.2 / 1617! ☠10 |

#### minion

| skill | req | L1 dps 1 / 8 | L10 dps 1 / 8 | L20 dps 1 / 8 | L30 dps 1 / 8 | L40 dps 1 / 8 | req-level ratio |
|---|---|---|---|---|---|---|---|
| Sown Men of Kadmos | 4 |  | 233 / 230 | 710 / 714 | 2212 / 2196 | 7849 / 7577 | 1 / 1 |
| Earthborn Guardian | 16 |  |  | 282 / 2344 | 873 / 7272 | 3177 / 25078 | 0.5 / 3.2 |
| Phalanx of the Fallen | 10 |  | 177 / 175 | 561 / 555 | 1766 / 1750 | 6180 / 5964 | 0.8 / 0.8 |
| Call the Pack | 8 |  | 307 / 322 | 973 / 1017 | 3057 / 3149 | 10490 / 10490 | 1.1 / 1.1 |
| Chorus of Shades | 12 |  |  | 489 / 1383 | 1577 / 4468 | 5224 / 8056 | 0.8 / 1.1 |

Live (minion): seconds to kill the level's zone pack / the end fight (`!` = not finished, ☠ = deaths per fight)

| skill | L1 | L10 | L20 | L30 | L40 |
|---|---|---|---|---|---|
| Sown Men of Kadmos |  | 3.2 / 37 | 4.3 / 90 ☠0.5 | 9.5 / 182! ☠5 | 10.1 / 602! ☠8.5 |
| Earthborn Guardian |  |  | 4 / 179! ☠2.5 | 6.6 / 348! ☠1 | 5.3 / 924! ☠8 |
| Phalanx of the Fallen |  | 2.9 / 49 | 5.5 / 130 ☠1 | 12.5 / 368! ☠2.5 | 13.4 / 749! ☠10 |
| Call the Pack |  | 4.2 / 25 | 5.7 / 48 | 8.6 / 182! ☠6 | 9.2 / 525! ☠15.5 |
| Chorus of Shades |  |  | 4.9 / 298! | 7.1 / 126 ☠1.5 | 11.4 / 584! ☠6 |

### Skill matrix before the pass (dummy dps only)

The live columns of the first run were spoiled by a harness bug (the bot hopped behind walls and stalled), so only the dummy numbers are kept.

#### melee

| skill | req | L1 dps 1 / 8 | L10 dps 1 / 8 | L20 dps 1 / 8 | L30 dps 1 / 8 | L40 dps 1 / 8 | req-level ratio |
|---|---|---|---|---|---|---|---|
| Dory Thrust | 1 | 86 / 340 | 167 / 701 | 532 / 2090 | 1465 / 6196 | 4979 / 20414 | 1 / 1 |
| Aspis Bash | 2 |  | 176 / 1401 | 549 / 4097 | 1565 / 11997 | 4991 / 41014 | 1 / 1.3 |
| Earthshaker | 12 |  |  | 1162 / 9657 | 3590 / 29286 | 12273 / 99721 | 2.2 / 3.8 |
| Pankration | 1 | 59 / 173 | 133 / 397 | 378 / 1134 | 1175 / 3519 | 3885 / 11665 | 0.7 / 0.5 |
| Sacrificial Cut | 1 | 107 / 777 | 218 / 1749 | 678 / 5303 | 1975 / 15551 | 6903 / 52607 | 1.2 / 2.3 |
| Swinging Censer | 4 |  | 147 / 1232 | 448 / 3776 | 1365 / 10835 | 4837 / 36638 | 0.8 / 1.3 |
| Harpe Reap | 4 |  | 180 / 179 | 541 / 540 | 1556 / 1505 | 5513 / 5494 | 1 / 0.2 |
| Tremor of Enkelados | 4 |  | 113 / 916 | 367 / 2778 | 1009 / 7951 | 3570 / 26981 | 0.6 / 1 |
| Strike of the Keraunos | 10 |  | 710 / 701 | 2176 / 2194 | 6169 / 6198 | 20673 / 21094 | 4.1 / 0.9 |
| Hermes' Feint | 14 |  |  | 172 / 173 | 527 / 496 | 1708 / 1849 | 0.3 / 0.1 |
| Dance of the Kouretes | 12 |  |  | 301 / 2131 | 881 / 6227 | 2933 / 20907 | 0.6 / 0.9 |

#### movement

| skill | req | L1 dps 1 / 8 | L10 dps 1 / 8 | L20 dps 1 / 8 | L30 dps 1 / 8 | L40 dps 1 / 8 | req-level ratio |
|---|---|---|---|---|---|---|---|
| Long Jump | 8 |  | 42 / 323 | 123 / 1059 | 392 / 3136 | 1417 / 11083 | 0.3 / 0.4 |
| Marathon Charge | 6 |  | 187 / 1285 | 602 / 4062 | 1820 / 12606 | 6584 / 39641 | 1 / 1 |

#### ranged

| skill | req | L1 dps 1 / 8 | L10 dps 1 / 8 | L20 dps 1 / 8 | L30 dps 1 / 8 | L40 dps 1 / 8 | req-level ratio |
|---|---|---|---|---|---|---|---|
| Split Shot | 1 | 268 / 279 | 451 / 453 | 1340 / 1335 | 3709 / 3770 | 12265 / 12494 | 1 / 1 |
| Starpiercer | 4 |  | 252 / 951 | 736 / 2950 | 2204 / 8402 | 8176 / 15384 | 0.9 / 0.9 |
| Discus | 3 |  | 295 / 859 | 859 / 2585 | 2549 / 7527 | 8654 / 16854 | 0.7 / 1 |
| Volley of Artemis | 6 |  | 58 / 402 | 145 / 1378 | 403 / 3157 | 1374 / 9740 | 0.2 / 1 |
| Apollo's Pestilence | 14 |  |  | 2006 / 12228 | 5737 / 37132 | 19619 / 104436 | 2.2 / 6.6 |
| Arrow of the Kyklopes | 10 |  | 102 / 289 | 293 / 812 | 778 / 2150 | 2482 / 6795 | 0.4 / 0.6 |
| Philoctetes' Brand | 16 |  |  | 475 / 4848 | 2285 / 11268 | 7008 / 46950 | 0.6 / 2.5 |
| Oxybeles | 12 |  |  | 413 / 831 | 1195 / 2317 | 3938 / 7663 | 0.6 / 0.6 |
| Kerykeion Bolt | 6 |  | 89 / 266 | 250 / 736 | 688 / 2067 | 2263 / 6781 | 0.4 / 0.5 |
| Hydra's Venom | 11 |  |  | 1645 / 12989 | 5087 / 40062 | 17833 / 139157 | 1.8 / 5.4 |
| Bronze Snare | 6 |  | 323 / 2317 | 1010 / 7221 | 3101 / 22371 | 10659 / 77510 | 1.1 / 3.7 |

#### spell

| skill | req | L1 dps 1 / 8 | L10 dps 1 / 8 | L20 dps 1 / 8 | L30 dps 1 / 8 | L40 dps 1 / 8 | req-level ratio |
|---|---|---|---|---|---|---|---|
| Stymphalian Feathers | 10 |  | 135 / 685 | 462 / 2278 | 1435 / 7662 | 5248 / 26176 | 1 / 1.3 |
| Stolen Spark | 1 | 44 / 182 | 132 / 516 | 425 / 1748 | 1352 / 5797 | 5158 / 19807 | 1 / 1 |
| Triple Moon | 4 |  | 524 / 1172 | 1781 / 3970 | 5938 / 12978 | 20471 / 40060 | 4.1 / 1.7 |
| Promethean Fire | 1 | 56 / 161 | 156 / 465 | 463 / 1430 | 1752 / 5045 | 5730 / 22120 | 1.3 / 0.9 |
| Khione's Needle | 4 |  | 129 / 463 | 430 / 1569 | 1337 / 5144 | 4817 / 9528 | 0.9 / 0.4 |
| Kiss of Thanatos | 6 |  | 99 / 103 | 341 / 327 | 1071 / 1075 | 3740 / 3767 | 0.8 / 0.2 |
| Demeter's Grief | 8 |  | 136 / 1112 | 493 / 3725 | 1444 / 12410 | 5137 / 43148 | 1.1 / 1.8 |
| Burnt Offering | 8 |  | 47 / 372 | 154 / 1233 | 509 / 4069 | 1766 / 14124 | 0.4 / 0.6 |
| Ritual Miasma | 9 |  | 33 / 266 | 110 / 881 | 363 / 2906 | 1261 / 10089 | 0.3 / 0.5 |
| Crossroads | 10 |  | 53 / 426 | 177 / 1412 | 583 / 4661 | 2022 / 16178 | 0.4 / 0.8 |
| Wall of Phlegethon | 12 |  |  | 132 / 661 | 436 / 2180 | 1513 / 4540 | 0.3 / 0.3 |
| Pyre of Patroklos | 13 |  |  | 226 / 1732 | 717 / 5506 | 2430 / 18756 | 0.5 / 1 |
| Omen of the Thunderer | 14 |  |  | 411 / 3066 | 1336 / 10191 | 4472 / 35657 | 1 / 1.9 |
| Hyperborean Mist | 18 |  |  | 154 / 1216 | 509 / 4013 | 1766 / 13930 | 0.4 / 0.7 |
| Fulfilment | 18 |  |  | 988 / 8708 | 3138 / 28042 | 12488 / 97743 | 2.5 / 4.9 |
| Dissonance | 1 | 44 / 261 | 127 / 997 | 426 / 3326 | 1381 / 10808 | 4659 / 23884 | 1 / 1.4 |
| Dirge | 5 |  | 185 / 1399 | 574 / 4737 | 1896 / 14910 | 6801 / 52573 | 1.3 / 2 |
| Herm of Hestia | 7 |  | 134 / 527 | 433 / 1757 | 1482 / 5846 | 5034 / 15345 | 1 / 1.3 |
| Apple of Eris | 15 |  |  | 1357 / 10982 | 4510 / 36117 | 16178 / 128910 | 3.4 / 6.5 |

#### minion

| skill | req | L1 dps 1 / 8 | L10 dps 1 / 8 | L20 dps 1 / 8 | L30 dps 1 / 8 | L40 dps 1 / 8 | req-level ratio |
|---|---|---|---|---|---|---|---|
| Sown Men of Kadmos | 4 |  | 233 / 230 | 710 / 714 | 2212 / 2196 | 7849 / 7577 | 1 / 1 |
| Earthborn Guardian | 16 |  |  | 282 / 2344 | 873 / 7272 | 3177 / 25078 | 0.5 / 3.2 |
| Phalanx of the Fallen | 10 |  | 177 / 175 | 561 / 555 | 1766 / 1750 | 6180 / 5964 | 0.8 / 0.8 |
| Call the Pack | 8 |  | 307 / 322 | 973 / 1017 | 3057 / 3149 | 10490 / 10490 | 1.1 / 1.1 |
| Chorus of Shades | 12 |  |  | 355 / 1005 | 1147 / 3249 | 3799 / 5859 | 0.6 / 1 |
