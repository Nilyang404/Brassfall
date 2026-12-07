# Skills — authoring guide

Skills are data. A skill names an executor (`type`) and gives it parameters. Supports are
modifier sources plus a few behaviour fields. The engine in `src/game/skills/` runs any skill
from any caster: the player, a totem, a mine, a trap, a minion or a trigger. Combat rules
(hits, ailments, defences, events) are in `docs/COMBAT.md`. Items and unique flags are in
`docs/ITEMS.md`.

## Where things live
| File | What |
|---|---|
| `src/data/skills/active/*.js` | active skills: melee, ranged, spells, minions + placed, utility (warcries, vows, curses) |
| `src/data/skills/supports/generic.js` | supports that only change numbers (plus `grants`) |
| `src/data/skills/supports/form.js` | form-changing, trigger and repeat supports |
| `src/data/skills/supports/combat.js` | v0.4 number supports: damage types, crits, charges, ailments, minions, totems |
| `src/data/skills/supports/behaviour.js` | v0.4 behaviour supports (`grants` read by the engine; the table is in the file header) |
| `src/game/skills/supportHits.js` | per-hit support rules: point blank, close grip, Inspiration, third cut, Stoke, Ichor, Cyclopean, Briareos targets |
| `src/game/skills/supportEvents.js` | event-driven support rules: Surge, Fortify, Fury, Maenad, Restless Shades, ally regeneration |
| `src/render3d/vfxSkills/supports.js` | comic tells: trigger procs, mine / trap arming, mine chains, shades |
| `src/data/skills/reservations.js` | heralds and auras |
| `src/data/skills/schema.js` | constants: kinds, slots, socket levels, forms, trigger events |
| `src/systems/loadout.js` | rules: what may be known, socketed or linked; `buildLoadout`; reservation cost; save sanitisers |
| `src/game/skillState.js` | player skill fields, per-skill sheets, save / load |
| `src/game/skills/index.js` | public API (`updateCasting`, `updateProjectiles`, `updateSentries`, …) |
| `src/game/skills/cast.js` | player input, cost (mana, life or Aegis), cast time, cooldowns, channelling, seals, Detonate |
| `src/game/skills/use.js` | `execute` (an executor plus its repeats) and `useSkill` (forms) |
| `src/game/skills/casters.js` | the caster object, `weaponOf`, `offhandOf`, which sheet a caster uses |
| `src/game/skills/hits.js` | `skillHit` / `strike` / `strikeOne` (splash) / `blast`, targeting helpers |
| `src/game/skills/executors/*.js` | executors by family: projectile, melee (+ meleeExtra / meleeMove / meleeCry), area, channel, buffs, allies, ranged, spells; lingering state in `projectileZones.js` and `spellWorld.js` |
| `src/game/skills/projectiles.js` | flying shafts, discs and orbs |
| `src/game/skills/placed.js` | totems, mines, traps (`g.mines`) |
| `src/game/skills/minions.js` | minions (`g.sentries`; `g.minions` is the same array) |
| `src/game/skills/triggers.js` | trigger supports: crit / kill / channel / hurt / death |
| `src/game/skills/curses.js` | curses, built on combat's `applyDebuff` |
| `src/game/skills/reservations.js` | aura range, mana cap, toggling |
| `src/game/skills/flags.js` | unique and keystone flags the engine honours |
| `src/game/skills/bridge.js` | crit and kill events for hits that combat did not report |
| `src/game/skills/pose.js` | hero animation fields (`castSkill`, `castFamily`, `castAnim`, `castRapid`, …), `MIN_ANIM_TIME` |
| `src/render3d/anim/` | hero skeleton, keyframed clips, animator, skill → clip map (`skillAnims.js`) |
| `src/render3d/placedActors.js`, `casterIds.js` | totem, mine, trap, minion, aura and curse models |
| `src/ui/skillsPanel.js`, `skillBook.js` | skill window: slots, sockets, links, books, reservations |

## Active skill schema
```js
stolenSpark: {
  name: 'Stolen Spark',            // English; zh in src/locales/zh-CN/skills.js
  kind: 'spell',                   // attack | spell | minion | curse | warcry | movement | guard | placed (| aura)
  type: 'projectile',              // executor (see below)
  tags: ['spell', 'projectile', 'lightning'], // gate supports and scoped modifiers (SKILL_TAGS in systems/stats.js)
  reqLevel: 1,                     // character level needed to learn it
  cost: 3, castTime: 0.4,          // mana per use; seconds per use at 100% speed
  cd: 0,                           // optional cooldown (s)
  base: { lightning: 16 },         // damage at level 1, ×1.12 per level
  eff: 1.2,                        // added-damage effectiveness (flat adds and weapon damage)
  baseCrit: 5,                     // % (DEFAULT_CRIT when absent)
  ail: { shock: 20 },              // optional extra ailment chances passed to hitEnemy (o.ail)
  channel: true,                   // optional: held, runs every cast time (spin, jet)
  family: 'strike',                // optional hero-animation family (overrides the default)
  model: 'totem_idol',             // optional CASTER_MODELS id for a native form or a minion
  weapon: ['bow'],                 // optional: the weapon it is meant for (shown, not enforced)
  desc: '…',
  // …plus the executor's own parameters
}
```
- **Attacks** use the caster's weapon. A hit is the skill's level-scaled `base` plus
  `(added + weapon damage) × eff` (docs/COMBAT.md → Roll). Attack time is scaled by
  `REFERENCE_ATTACK_SPEED (1.3) / weapon attackSpeed`. The weapon crit replaces `baseCrit`. The
  weapon bundle is `equippedWeaponStats(p.equip)` (`systems/itemStats.js`). Without a weapon the
  attack uses the unarmed bundle. Minions never use the player's weapon.
- **Spells** use `base` and `eff` only.
- Any class may learn any skill once `reqLevel` is reached. The class's slotted skills are always
  known.

### Executors (`type`)
| type | family | parameters (defaults) |
|---|---|---|
| `projectile` | projectile | `proj = 1` extra shafts in a fan, `pierce`, `projLife = 0.85`, `speed = 920` |
| `boomerang` | projectile | `proj = 1`, `speed = 620`: flies out, rebounds from walls, returns to its thrower |
| `orb` | projectile | `speed = 230`, `zap = 130`: drifts and zaps up to 3 enemies near it |
| `arc` | projectile | `range = 580`, `jumps = 3`: leaps from target to target |
| `slam` | melee | `range`, `arc` (half-angle), `light`: every enemy in a cone |
| `strike` | melee | `range = 90`: the nearest enemy in front; splashes with the splash grant |
| `nova` | melee | `radius = 210`: everything around the caster |
| `lunge` | melee | `range`, `radius = 100`, `stun`: the player leaps (untouchable) and lands with a blast that stuns |
| `thrust` | melee | `range = 220`, `width = 40`, `every = 3`, `knock = 60`: every enemy in a line; every third thrust knocks back |
| `bash` | melee | `range`, `arc`, `stun`, `knock`, `shieldArmour` (% of the shield's Armour added as physical) |
| `cut` | melee | `range`, `arc`, `gain`, `offering: { life, more, dur }`: a cone; kills become Offerings |
| `flurry` | melee | `range = 92`, `extra = 2`, `splash = 90`, `every = 5`, `upper = 1.5`, `lift = 0.4`: multi-target strike with an uppercut |
| `reap` | melee | `range = 100`, `deepen = 25`, `deepMax = 3`: single target; reopened bleeds grow |
| `tremor` | melee | `range = 360`, `arc`, `stun`, `time = 0.25`: a cone fissure rippling outward |
| `quake` | melee | `radius = 140`, `after: { radius, delay, mult }`: a ring, then a wider, harder aftershock |
| `thunderStrike` | melee | `range`, `convert`, `bolts = 4`, `fan`, `boltRange = 400`, `boltMult = 0.7`: a blow, then instant lightning darts |
| `feint` | melee | `range = 450`, `near = 140`, `uses = 3`, `recharge = 2`: teleport behind the enemy at the cursor and strike |
| `charge` | melee | `range = 420`, `speed = 900`, `radius = 80`, `distBonus = 1`: run, shove aside, crash harder the longer the run |
| `whirl` | channel | `radius = 110`, `whirl: 'kouretes' \| 'censer'` (`channel: true`) |
| `discus` | projectile | `bounces = 4`: the boomerang disc; catching it refunds the cost |
| `warcry` | buffs | `radius`, `taunt`, `buff`, `duration`, `perEnemy`, `perMax`, `debuff: { taken, perEnemy, max, dur }`, `empower: { count, more, stun, dur }` |
| `hide` | buffs | `prevent`, `pool`, `poolPerLevel`, `duration`, `cleanse`: prevents a share of hit damage up to a pool; guard skills share a cooldown |
| `lob` | area | `range = 620`, `radius = 105`, `delay = 0.42`: a shell bursts at the aim point |
| `rain` | area | `range = 620`, `count = 7`, `spread = 150`, `radius = 62`: blasts fall over the duration |
| `blast` | area | `radius = 115`, `force = 280`: bursts where the caster stands (traps, mines) |
| `ground` | area | `range = 600`, `radius = 90`, `ticks = 6`, `every = 0.5`, `delay = 0.3`: a patch that strikes repeatedly |
| `meteor` | area | `range = 620`, `radius = 180`, `delay = 1.2`, `burn = 0.25`, `burnTime = 3`: a falling star, then burning ground (spell world) |
| `dotZone` | area | `range = 600`, `zone: { radius, duration, max, style, wither, heal }`: a patch dealing the damage per second |
| `omen` | area | `range = 620`, `radius = 90`, `max = 3`, `prime = 0.5`, `fuse = 1.6`: a storm sigil; recasting sets primed ones off |
| `flameWall` | area | `range = 600`, `length = 280`, `duration = 4`, `max = 3`, `feed = 0.3`: a fire wall; shafts crossing it gain fire |
| `mist` | area | `range = 600`, `radius = 100`, `travel = 3`, `max = 3`, `chill = 0.25`, `burstMult = 3`: a creeping cloud that bursts |
| `spin` | channel | `radius = 88`: strikes all around the caster (`channel: true`) |
| `jet` | channel | `range`, `arc`: a cone in front (`channel: true`) |
| `buff` | buffs | `buff: mods`, `duration`: a timed modifier bundle on the player (warcries, vows) |
| `curse` | buffs | `debuff: { moreTaken, slow }`, `radius`, `range`, `duration` |
| `blink` | buffs | `range = 320`: the player steps to the aim point |
| `summon` | minions | `minion: { mode, attack, interval, range, speed, reach, life, limit, count, leash, formation, blocks, prey, permanent, ward, armourShare }` (below) |
| `hearthBreath` | allies | `range = 260`, `arc = 0.27`, `flames = 3`, `flameGap = 0.2`: tongues of flame in a cone (a totem's breath) |
| `appleBurst` | allies | `radius = 90`, `chainStep = 0.08`, `chainMax = 0.8`: a burst at the caster; bursts within 0.35 s form a chain, each stronger |
| `mark` | allies | `debuff`, `range = 620`, `pick = 140`, `onDeath: { reset, heal }`: one marked enemy at a time (`g.mark`) |
| `shadowStep` | allies | `range = 320`, `unseen = 1.5`: blink; monsters not hit since lose track of you (`p.unseen`) |
| `arrow` | ranged | like `projectile`, plus `convert`, `noWeapon` and shaft hooks (`fan`, `hook`, `noHit`, `distMore`; see `fireShafts`). Hook `fuse` (Philoctetes' Brand, `fuse: { delay, radius, per, areaMax, max }`): each shaft adds to a pile and restarts its `delay` countdown, except at `max` — a full pile keeps counting down, so holding fire still sets it off |
| `volley` | ranged | `range = 620`, `count = 6`, `spread = 110`, `radius = 30`, `delay = 0.35`: one shaft up, `count` come down around the aim |
| `plague` | ranged | `range = 620`, `count = 4`, `spread = 90`, `radius = 70`, `duration = 4`, `every`, `slow`, `maxStakes`: stakes that strike and slow |
| `feathers` | ranged | `radius = 90`, `duration = 5`, `maxFeathers = 10`, `rehit = 0.3`: feathers circle the caster |
| `venomJar` | ranged | `range = 500`, `radius = 80`, `delay = 0.45`, `pool = 3`, `poolEvery`, `poolMult`: a lobbed jar and a venom pool |
| `snareJaw` | ranged | `radius = 115`, `force`, `pin = 2`, `grab = 60`: a sprung trap pins and bleeds, strikes around it |
| `fireball` | spells | `speed = 700`, `projLife = 1.1`, `radius = 50`, `radiusMax = 90`, `grow = 520`: bursts on contact; bigger the farther it flew |
| `needle` | spells | `speed = 260`, `projLife = 2.5`: a slow piercing shard; live needles anchor `anchorNova` |
| `kiss` | spells | `speed = 380`, `projLife = 1.6`, `touch = 0.25`, `dotTime = 3.8`, `heal = 0.005`: a small hit plus Styx over time; heals per afflicted enemy |
| `anchorNova` | spells | `radius = 160`, `anchors = 6`, `freezeAt = 0.15`: frost bursts around you or every live needle |
| `pyre` | spells | `range = 600`, `reach = 120`, `radius = 110`, `lifeShare = 0.06`: a corpse (or minion) near the aim bursts |
| `miasma` | spells | `range = 600`, `radius = 140`, `duration = 4`, `spread = 140`: Styx per second; it spreads when a victim dies |
| `lament` | spells | `radius = 260`, `roll = 0.35`, `slow = 0.2`, `slowTime = 4`, `wither = 1`: a rolling ring that hits, slows and Withers |

Each executor reads position, facing, stats and level from the caster only, never from
`g.player`. It hits through `strike` / `blast` (hits.js) so every hit names its source and skill.

### Minions (`kind: 'minion'`, `type: 'summon'`)
`minion = { mode: 'post' | 'follow' | 'chase', attack: <executor type>, interval, range, speed, reach, life, limit }`.
- A minion is a caster of its skill's `attack` executor and uses the skill's sheet. Supports
  socketed into the summon reach its minions.
- `minion*` stats scale it (`sheet.minion { damage, life, speed, moveSpeed, extra }`).
- `limit` (or `sheet.maxSentries`) plus `minion.extra` minions may stand at once. The oldest falls
  past the limit.
- `count` minions rise per cast (`formation: 'wall'` lines them up across the aim). `permanent`
  minions stay until they die; a `ward` is a modifier bundle the player has while one stands.
- Monsters target allies (`game/allyAggro.js`): a taunt (`e.taunt`) sends them at the taunter;
  otherwise a monster with a minion or totem closer than the player turns on it 45% of the time
  (re-thought every ~1 s, held 3 s). Bosses ignore allies. Allies catch enemy projectiles (`blocks`:
  unharmed); `armourShare` lets physical blows be softened by that share of your Armour. A minion
  falls when its life or its `duration` runs out.

### Native placed skills (`kind: 'placed'`)
`form: 'trap' | 'mine' | 'totem'`, `placed: { limit = 5, arm, life, expire: 'cast', multi }`.
- `multi` throws `1 + projectiles` at once.
- `expire: 'cast'` uses the skill when the caster is pushed out by the limit or times out.

## Supports
```js
pierce: { name, reqLevel, tags: ['projectile'], notTags, kinds, mods: { pierce: 3, moreDamage: 8, moreCost: 10 } }
```
- **Fit** (`supportFits`):
  - `kinds` must include the skill's kind;
  - `notTags` must not appear among the skill's tags;
  - `tags` (any of) must appear, or be `null` for any skill;
  - a form support never fits a skill that already has a native form;
  - `supportFits(id, skill, sockets)`: the tags a form support among the other sockets adds
    (`mine`, `totem`, `trap`) count as the skill's own, so a mined spell takes Broadcast Sowing and
    loses Antiphon. `activeEntries`, the save sanitiser and the socket picker all pass the sockets.
- **Every support costs.** `moreCost > 0` is required, except free death triggers. Each support
  also gives something up (less damage, speed, or similar).
- **`mods`** is a modifier source (systems/stats.js). It may be a list with
  `{ mods, per, max }` scaling.
- **`grants`** are behaviour numbers, summed over the skill's supports:
  - `fork` — shafts split in two behind the first enemy;
  - `splash` — share of the damage dealt beside the victim by single-target melee;
  - `escalate` — extra damage per repeat;
  - `repeatLock` — share of the cast the player is rooted through repeats;
  - `seals`, `sealTime`, `sealMult` — Sealed Pithos;
  - the v0.4 grants (`parallel`, `pointBlank`, `returning`, `extraTargets`, `aftershock`, `inspire`,
    `surge`, `thirdCut`, `closeGrip`, `frenzy`, `shades`, `placeCount`, `fortify`, `stokeRes`,
    `triggerRadius`, `elementalMore`, `physOnly`, `furyOnKill`, `furyOnEliteHit`, `allyRegen`) are
    listed with where they are read in `supports/behaviour.js` and `supports/combat.js`.
- **`trade`** names what the support gives up (shown in its tooltip with what it fits and its cost
  multiplier). Breath of the Muses is the one support that makes a skill cheaper (cost ×0.75).
- **`addTags`** — tags the cast gains. Sheets are computed with the cast's tags, so a mined spell
  counts as a `mine` skill for scoped modifiers.
- **Sockets.** 2 at level 1, then one more at 8, 18, 30 and 45 (`SOCKET_LEVELS`). Sockets beyond
  the level are kept but ignored. Supports must be learned (`knownSupports`). The same support may
  sit in several skills.

### Application order
For a skill the engine builds:
1. The character's sources: class, passives, items, buffs, reservation modifiers (auras),
   heralds' mods.
2. The skill's own supports' `mods`, in socket order.
3. The `linkMods` of every trigger support that links to this skill.

The result is computed with the cast's tags: the skill tags plus `addTags` plus `trigger` when it
is triggered. `p.skillSheets[id]` holds it.

Totems and minions outside every aura's radius use `p.allySheets[id]` (the same, without auras).
The caster then multiplies its damage by:
- `caster.mult` (repeats, seals);
- the form family's damage (`sheet.totem.damage` / `mine` / `trap` / `minion`).

Everything else — `vs` multipliers, curses and shock taken, mitigation — is applied by combat's
`hitEnemy`. Callers never apply `sheet.vs`.

### Form-changing supports (`form`)
| support | form | rule |
|---|---|---|
| Dragon's Teeth | mine | Up to 15 mines (`FORM_CAP`, plus `maxMines` beyond 5). **Detonate (T)** sets the armed ones off one after another (0.1 s apart). Each uses the skill at the enemy nearest it. A mine ticks when it arms (`supArm`). |
| Wayside Herm | totem (spells) | 1 totem by default (`maxTotems` adds). It casts at the nearest awake enemy it can see, within `totemRange` (520), and has life and a duration. |
| Gastraphetes | totem (projectile attacks) | as above, using the player's weapon |
| Hunter's Deadfall | trap | Up to 15, 8 s. Arms, then springs on the first enemy within 60 (a native trap's `placed.trigger`; Vigilance +20%). |

Native placed skills honour `placed.limit` (totems too, plus `maxTotems`), `placed.interval` (a
totem's time between uses, divided by speed) and `placed.trigger` (a trap's radius). Broadcast
Sowing throws `grants.placeCount` traps or mines in a spread of 80. The cast event carries
`form: 'totem' | 'mine' | 'trap' | null` so the hero rig can play the placing clip.

A formed skill is not used by hand. The player throws or places the caster instead (`castFamily`
throw or totem).

**Holding a totem skill does not churn totems** (`heldTotemRefused`, placed.js). A fresh press (or
a buffered one) always places, replacing the oldest totem at the limit. While the key is only
held and the limit is full, a new totem goes down only if no standing totem of that skill (or, for
form totems, any form totem) is within `HOLD_REPLACE_DIST` (300) of the new spot. So a held key
lets the totem you set up shoot, yet the totems follow you as you advance. Native totems (Herm of
Hestia, Oxybeles) follow the same rule against their own `placed.limit`.

### Player input (`cast.js`)
Slots are tried in `SLOT_KEYS` order (lmb, rmb, q, e, r). A slot pressed this frame goes into the
**input buffer** (`p.buffer`, 0.22 s). The buffer's time runs only while the player is free to act
(no lock, no dodge), so a key pressed during another use's recovery casts when it ends. A buffered
slot outranks every slot that is only held: the held skill waits (and a channel stops) until the
pressed skill has been used, then resumes once that use's lock is over. A buffered skill that will
not come off cooldown within the window is dropped at once; a triggered skill's press is denied.
Dodging clears the buffer.

### Triggers (`trigger`)
`trigger = { on, icd, link?, linkKinds?, interval?, threshold?, thresholdPerLevel?, levelCap?, free? }`.
`icd` is the support's internal cooldown in seconds (Kairos 0.15, Keres 0.25, Strophe 0.35,
Nemesis' Due 0.25, Last Libation 1; `DEFAULT_ICD` 0.25 when absent; `cd` is read as an old name).
- **Linked triggers** (`link: true`: Kairos on crit, Keres on kill, Strophe on channel) sit on a
  host skill and name a target. The socket entry is `{ id, link: targetId }`.
  - The target must be known, castable, of a `linkKinds` kind, and not reserved, formed or
    channelled.
  - It cannot be the host itself, and a host is never a target. Links are one level deep: no
    chains and no cycles.
  - The target is no longer cast by hand. It takes the host support's `linkMods`.
- **Self triggers** (`hurt`: Nemesis' Due; `death`: Last Libation) fire the very skill they sit
  on.
  - `hurt` accumulates damage taken until `threshold + thresholdPerLevel·(level−1)`.
  - `levelCap` uses the skill at that share of the player's level.
- **Shared rules for triggered casts:**
  - they are free;
  - they use the target's own supports;
  - they emit `cast { triggered: true, source: 'trigger' }` and play no hero animation;
  - they respect their support's `icd` (per host → target link);
  - at most `MAX_TRIGGERS_PER_SEC` (8) run in any one second across every trigger (a sliding
    window, `takeTriggerSlot`; totems casting linked spells share it);
  - at most `MAX_TRIGGERS_PER_FRAME` (6) run per frame;
  - a crit fires an ink flash (`supInkFlash`), a kill a small one, a hurt trigger a jagged outline
    around the hero (`supJagged`);
  - hits from triggered skills (`source: 'trigger'`) trigger nothing more.
- **Save loading.** The sanitiser (`sanitizeSupports`) cuts any unsound link and keeps the
  support.

### Repeats
- Echo (slams) is no repeat: `grants.aftershock` reruns the executor where it was used 0.4 s later
  at 60% (use.js `execute`).
- `mods.repeat` repeats the executor. Antiphon also adds `repeatLock`; Hundred Hands adds
  `escalate`.
- A repeat runs as the same caster with `repeat: i` (buffs and curses do not stack).
- Sealed Pithos gathers `seals` while unused. Casting breaks them; each seal repeats at `sealMult`.

## Reservations, auras and curses
- **Heralds and auras** (`reservations.js`):
  `{ kind: 'herald' | 'aura', name, reserve (% of mana), color, desc, mods, radius, reqLevel }`.
  - Reserving lowers the mana cap: `manaCap = maxMana × (1 − reserved)`.
  - Efficiency comes from `reserveMult`. The total is capped at 95%.
  - An aura's `mods` join the character's sources. Totems and minions get them only within
    `radius` of the player.
  - The heralds' kill effects live in combat.
- **Curses** (`kind: 'curse'`, `type: 'curse'`, `debuff: { moreTaken, slow }`) call combat's
  `applyDebuff(e, { id: 'curse:<skill>', dur, curse: true, taken, slow }, curseEffect, maxCurses)`.
  - The same curse refreshes. Beyond `maxCurses` the oldest is pushed out. Bosses feel 60%.
  - Damage taken and slow are applied by combat and monster movement (`e.takenUp`, `e.slowed`).
  - The curse zone is recorded in `g.curseZones` for the ground glyph.

## Casters
```
caster = { kind, x, y, ang, sheet, ownerSkill, level, weapon, grants, mult, repeat, entity }
```
- `kind` is one of `player | totem | mine | trap | minion | trigger`, and becomes `o.source` of
  every hit.
- `makeCaster(g, kind, skillId, at)` builds one. `execute(g, caster, skill, aim)` runs the executor
  and its repeats. `useSkill` also handles forms.
- An executor must not mutate the caster. Repeats copy it.

## Unique flags the engine honours (`sheet.flags`)
| flag | where |
|---|---|
| `flagAegisCost` | cast.js: a cost is paid from Aegis when there is enough of it |
| `flagCurseOnHit` | hits.js → flags.js: hits lay your first curse skill (slotted first) unless it is fresher than half its duration |
| `flagMinionsLeech` | hits.js: a minion's hit leeches to you at the minion sheet's `leech` (10% max-life cap per hit) |
| `flagMinionsExplode` | minions.js: a dying minion deals 15% of its max life as fire within 110 |
| `flagTotemsCastLinked` | placed.js: a totem also casts the first spell its skill links to (uses the trigger budget) |
| `flagTotemsTaunt` | placed.js: each totem shot sets `e.taunt = { x, y, until, by }` on non-boss enemies within 260 — **monster AI must read it** |
| `flagMinesChain` | placed.js: Detonate sets the mines off as a chain by distance: nearest the player first, then the nearest mine not yet reached, each after the blast travels to it (`CHAIN_SPEED` 1400, at least `CHAIN_MIN` 0.03 s apart; `chainOrder`) |
| `flagTrapsCluster` | placed.js: traps are thrown three at a time |
| `flagProjectilesReturn` | projectiles.js: a spent shaft flies back to its thrower once, piercing, hitting again |
| `flagArrowsFork` | projectile executor: bow shafts fork (as Hydra's Fork) |
| `flagMeleeSplash` | hits.js: single-target melee splashes at 60% (as Scything Sweep) |

## Counters for combat
`g.minions` is the minion array. `g.totems` is rebuilt every frame from `g.mines`. Both feed the
`per: minions / totems` counters. `g.sentries` and `g.mines` remain the lists that game.js resets.

## Hero animation (`pose.js` → `render3d/anim`)
The engine only fills fields on the player; the hero rig turns them into a keyframed clip.
| field | value |
|---|---|
| `castSkill` | the skill id (looked up in `render3d/anim/skillAnims.js` `BY_ID`) |
| `castForm` | `totem` / `mine` / `trap` when a support made the skill a placed form, else null |
| `castFamily` | `skill.family` or a default (below); `CAST_FAMILIES` lists the standard names |
| `castKind` | the skill's kind |
| `castAnim` | progress 0..1 over `castTime`; 0 when idle |
| `castTime` | the engine's per-use time for this cast (attack speed for attacks, cast speed for spells, throw / placement speed for forms) |
| `castRapid` | > 0 while uses come faster than `MIN_ANIM_TIME` (the rig loops a rapid pose) |
| `weaponClass` | the weapon family, or null when unarmed |
| `offhandClass` | `shield`, `quiver`, `focus` or null |
| `hurtAnim` | `max(0, 1 − (time − lastHurt)/0.3)` |

Speed and rules (constants in `src/game/skills/pose.js`):
- **Rate.** The clip spans the use time, so it plays at `clip.len / useTime` (`playbackRate` in
  `skillAnims.js`; `clip.len` is the clip's authored length at 1×). Faster attack / cast / throw
  speed means a faster action.
- **`MIN_ANIM_TIME` = 0.13 s.** A use shorter than this (≈ 7.7+ uses per second) does not restart
  the clip: `startPose` returns `'rapid'`, leaves `castAnim` at 0 and sets
  `castRapid = RAPID_HOLD` (0.25 s, counted down by `updatePose`). The rig loops the clip between
  its wind-up and impact frames at a fixed rate (`RAPID_HZ` = 5/s in `anim/animator.js`) while
  `castRapid > 0`, so very fast skills hold a steady flurry instead of stuttering.
- **Triggered casts never animate.** They do not call `startPose`; `startPose(p, skill, form, time,
  { source: 'trigger' })` is a no-op returning null.
- Channels hold their clip's loop range while `p.channel`; `spin` / `whirl` turn the hero by `p.spin`.

Which clip: form (`totem` → place, `mine` / `trap` → throw) → `BY_ID[skillId]` (null = no action,
e.g. auras and heralds) → `BY_FAMILY[castFamily]` → `BY_KIND[castKind]`. Actions are weapon-aware
(strike: spear / dagger thrust, staff cleave, blades slash fore- / backhand alternately, fists jab
alternately; bow shots fall back to a throw / lob without a bow; spell bolts level a staff, wand or
sceptre; one-hand gestures mirror to the free left hand when the right holds a weapon). To animate a
new skill add one line to `BY_ID` (action names: the clip names in `render3d/anim/clips/*.js` plus
`strike slash combo`); nothing else is needed.

The family defaults are:
- form first: mines and traps → `throw`, totems → `totem`;
- then `skill.family`;
- `bow` tag → `bow`;
- channel types → `spin` / `channel` (`whirl` → `spin`);
- attacks by executor (`slam`, `strike`, …);
- otherwise by kind: spell → `cast`, guard → `guard`, minion → `summon`, …

## Models (`render3d/casterIds.js`)
| entity | model |
|---|---|
| spell totem | `totem_herm` |
| melee attack totem | `totem_idol` |
| other attack totem | `totem_ballista` |
| mine | `mine_tooth` with the skill's main damage type as `element` |
| trap | spell → `trap_seal`, otherwise `trap_jaw` |
| minion | by skill: spartoi → `minion_spartoi`, phalanx → `minion_aspis`, gegenes → `minion_golem`, houndCall → `minion_hound`, shadeChorus → `minion_shade`; else by mode |
| aura | aresBanner → `mark_laurel`, aegisHymn → `mark_meander` |
| curse zone | evilEye → `mark_eye`, others → `mark_chain` |

`skill.model` overrides any of these. Departed entities stay 0.9 s in state `die` (`trigger`
first for mines and traps that went off).

## Adding things
- **A skill.**
  1. Add the entry to the right `active/*.js` table and pick an executor.
  2. Add zh `name` and `desc` in `src/locales/zh-CN/skills.js`.
  3. Add an icon if presentation provides one.
  4. Run `npm test`. `skillMatrix.test.js` runs it with every fitting support.
- **A support.**
  1. Add the entry to `generic.js` (numbers) or `form.js` (behaviour).
  2. Give it `moreCost` and a trade-off.
  3. Add the zh name and description.
  4. For a new tag, add it to `SKILL_TAGS` (systems/stats.js), `TAG_LABEL` (data/text.js) and
     zh `stats.js`.
- **An executor.**
  1. Write `(g, caster, skill, aim)` in the matching `executors/*.js` family. Document its
     parameters in the file header and in the table above.
  2. Hit only through `strike` / `blast`. Spawn projectiles with the caster attached.
  3. Register it in `executors/index.js`. A channelled one also goes in `CHANNEL_TYPES`.
  4. Add the skill id to `BY_ID` in `src/render3d/anim/skillAnims.js` to pick its hero action.
- **A trigger event.**
  1. Add it to `TRIGGER_EVENTS`.
  2. Listen in `triggers.js` and respect `fireTrigger`'s budget and cooldown.
  3. Ignore `source: 'trigger'` events.
- **Tests to add:**
  - a behaviour test in `tests/skillForms.test.js` (simulated fight, `tests/helpers/sim.js`:
    `skillArena`, `equipSkill`, `play`, `damageTaken`);
  - a rule test in `tests/skillLoadout.test.js` if the support is gated or linked.

## Renamed ids and names owned elsewhere
- **Renamed in this module:**
  - executor-side projectile kinds `rivet` → `shaft`, `saw` → `disc`;
  - `fireRivets` → `fireShafts`;
  - the `construct` tag was removed;
  - support "Blood Libation" → "Ichor Tithe" (its id `bloodLibation` is kept for saves);
  - the herald id `gear` → `bronze` (classes, combat, saves; icon `herald_bronze.jpg`).
  - the support id `galvanize` → `stormcall` (name Stormcall; saves before version 4 are not read).
- **Still old, owned by other modules:**
  - the sound id `'saw'` (core/audio);
  - the gfx `bandGeo('cog')` style name, still used by `render3d/actors.js` (gfx aliases it to `rosette`);
  - the list names `g.sentries` and `g.mines` (game.js, conditions.js).
