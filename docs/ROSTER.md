# THEOMACHIA v0.4 — skill and support roster

Design source for the play-system rework (spec §2). Machine-readable twin: `docs/roster.json` (same data; implementation agents should read that). Generated from one data source, so the two never disagree.

- **Numbers are starting points for balancing.** `base` = level-1 damage of spells and non-weapon skills (scales ×1.12 per character level as now). Attacks list `weaponPct` (% of weapon damage; damage effectiveness `eff` = weaponPct/100 unless stated); their old `base` is kept as the unarmed/fallback value so nothing breaks before weapons carry real stats.
- `time` is cast/attack time in seconds (`weapon` = the weapon's attack time). `cd` is cooldown. `baseCrit` is % (`weapon` = use the weapon's crit).
- Status: **keep** (as shipped), **refine** (same id, mechanic or numbers change — see *Change*), **new**.
- Tags use the spec vocabulary plus `chain` (chaining arcs), `song` (Rhapsode flavour, scoped by her passives) and `herald`. The legacy tag `construct` is retired: everything that had it is now `minion`, `totem`, `trap` or `mine`.
- Icons: `assets/icons/skills/<id>.jpg` (heralds `herald_<id>.jpg`), `assets/icons/supports/<id>.jpg`; manifests next to them. Prompts in `tools/texture-prompts.md`.

**Counts:** 57 active skills (25 existing, 32 new) · 11 reservations (6 auras, 5 heralds) · 79 supports (51 existing, 28 new).

## 1. Active skills — index

| id | Name | 中文 | Kind | Tags | Lv | Weapon | Class | Status |
|---|---|---|---|---|---|---|---|---|
| `spearThrust` | Dory Thrust | 破阵刺 | attack | attack, melee, strike, physical | 1 | spear, sword, dagger, unarmed | Hoplite | refine |
| `shieldBash` | Aspis Bash | 盾击 | attack | attack, melee, strike, area, physical | 2 | shield | Hoplite | refine |
| `phalanx` | Phalanx of the Fallen | 亡者方阵 | minion | minion, physical, duration | 10 | — | Hoplite | refine |
| `earthshaker` | Earthshaker | 撼地 | attack | attack, melee, slam, area, duration, physical | 12 | mace, staff, spear, axe, unarmed | Hoplite | refine |
| `splitShot` | Split Shot | 分矢 | attack | attack, bow, projectile, physical | 1 | bow | Huntress | keep |
| `piercingArrow` | Starpiercer | 贯星箭 | attack | attack, bow, projectile, physical | 4 | bow | Huntress | refine |
| `snare` | Bronze Snare | 青铜兽夹 | attack | attack, trap, area, duration, physical | 6 | — | Huntress | refine |
| `houndCall` | Call the Pack | 唤犬 | minion | minion, physical, duration | 8 | — | Huntress | refine |
| `stolenSpark` | Stolen Spark | 窃火 | spell | spell, lightning, chain | 1 | — | Mystes | keep |
| `moonBlade` | Triple Moon | 三相月刃 | spell | spell, projectile, cold | 4 | — | Mystes | keep |
| `crossroads` | Crossroads | 三岔路口 | spell | spell, area, duration, styx | 10 | — | Mystes | refine |
| `prophecy` | Fulfilment | 应验 | spell | spell, area, fire | 18 | — | Mystes | refine |
| `pankration` | Pankration | 连环拳 | attack | attack, melee, strike, physical | 1 | unarmed, dagger, sword, spear | Agonist | refine |
| `discus` | Discus | 铁饼 | attack | attack, projectile, physical | 3 | — | Agonist | keep |
| `leap` | Long Jump | 跃击 | movement | attack, melee, slam, area, movement, physical | 8 | — | Agonist | refine |
| `warPaean` | War Paean | 凯歌 | warcry | warcry, area, duration | 10 | — | Agonist | refine |
| `dissonance` | Dissonance | 裂音 | spell | spell, channel, area, cold, song | 1 | — | Rhapsode | keep |
| `dirge` | Dirge | 挽歌 | spell | spell, area, styx, song | 5 | — | Rhapsode | keep |
| `shadeChorus` | Chorus of Shades | 亡魂合唱 | minion | minion, projectile, styx, song, duration | 12 | — | Rhapsode | refine |
| `frenzySong` | Dithyramb | 酒神颂 | warcry | warcry, duration, song | 20 | — | Rhapsode | refine |
| `sacrificialBlade` | Sacrificial Cut | 祭刀 | attack | attack, melee, strike, area, physical, fire | 1 | dagger, sword, axe, unarmed | Hierophant | refine |
| `censer` | Swinging Censer | 香炉回旋 | attack | attack, melee, channel, area, fire | 4 | — | Hierophant | keep |
| `burntOffering` | Burnt Offering | 燔祭 | spell | spell, area, duration, fire | 8 | — | Hierophant | refine |
| `stygianVow` | Stygian Vow | 冥河誓词 | curse | curse, spell, duration, styx | 16 | — | Hierophant | refine |
| `evilEye` | Evil Eye | 邪眼 | curse | curse, spell, area, duration | 6 | — | Hierophant | keep |
| `arrowRain` | Volley of Artemis | 阿尔忒弥斯箭雨 | attack | attack, bow, projectile, area, physical | 6 | bow | Huntress | new |
| `plagueArrows` | Apollo's Pestilence | 阿波罗瘟矢 | attack | attack, bow, projectile, area, duration, styx | 14 | bow | Huntress | new |
| `thunderArrow` | Arrow of the Kyklopes | 独眼巨人雷矢 | attack | attack, bow, projectile, chain, lightning | 10 | bow | Huntress | new |
| `fuseArrow` | Philoctetes' Brand | 菲罗克忒忒斯火矢 | attack | attack, bow, projectile, area, duration, fire | 16 | bow | Huntress | new |
| `oxybeles` | Oxybeles | 尖矢弩炮 | attack | attack, totem, projectile, physical | 12 | bow | Huntress | new |
| `harpeCut` | Harpe Reap | 镰剑割裂 | attack | attack, melee, strike, duration, physical | 4 | sword, axe, dagger, spear | Hoplite | new |
| `boltStrike` | Strike of the Keraunos | 霹雳击 | attack | attack, melee, strike, projectile, lightning | 10 | spear, sword, mace, staff, unarmed | Agonist | new |
| `feint` | Hermes' Feint | 赫尔墨斯虚步 | attack | attack, melee, strike, movement, physical | 14 | dagger, sword, spear, unarmed | Agonist | new |
| `tremor` | Tremor of Enkelados | 恩刻拉多斯震击 | attack | attack, melee, slam, area, physical | 4 | mace, staff, axe, spear, unarmed | Hoplite | new |
| `kouretes` | Dance of the Kouretes | 库瑞忒斯战舞 | attack | attack, melee, channel, area, physical | 12 | any melee | Agonist | new |
| `prometheanFire` | Promethean Fire | 普罗米修斯之火 | spell | spell, projectile, area, fire | 1 | — | Mystes | new |
| `khioneNeedle` | Khione's Needle | 喀俄涅冰针 | spell | spell, projectile, duration, cold | 4 | — | Mystes | new |
| `demeterGrief` | Demeter's Grief | 德墨忒尔之哀恸 | spell | spell, area, cold | 8 | — | Mystes | new |
| `thunderOmen` | Omen of the Thunderer | 雷霆神谕 | spell | spell, area, duration, lightning | 14 | — | Mystes | new |
| `kerykeionBolt` | Kerykeion Bolt | 双蛇杖弹 | attack | attack, projectile, physical | 6 | wand, sceptre, staff | Mystes | new |
| `phlegethonWall` | Wall of Phlegethon | 火河之墙 | spell | spell, area, duration, fire | 12 | — | Hierophant | new |
| `stymphalianFeathers` | Stymphalian Feathers | 斯廷法利斯铜羽 | spell | spell, area, duration, physical | 10 | — | Agonist | new |
| `hyperboreanMist` | Hyperborean Mist | 极北寒雾 | spell | spell, area, duration, cold | 18 | — | Rhapsode | new |
| `thanatosKiss` | Kiss of Thanatos | 塔纳托斯之吻 | spell | spell, projectile, duration, styx | 6 | — | Rhapsode | new |
| `miasma` | Ritual Miasma | 污秽瘴疠 | spell | spell, area, duration, styx | 9 | — | Hierophant | new |
| `hydraVenom` | Hydra's Venom | 九头蛇毒罐 | attack | attack, projectile, area, duration, styx | 11 | — | Hierophant | new |
| `spartoi` | Sown Men of Kadmos | 卡德摩斯地生人 | minion | minion, duration, physical | 4 | — | Hoplite | new |
| `gegenes` | Earthborn Guardian | 地生巨像 | minion | minion, physical | 16 | — | Hoplite | new |
| `funeralPyre` | Pyre of Patroklos | 帕特洛克罗斯火葬堆 | spell | spell, area, fire | 13 | — | Hierophant | new |
| `hearthHerm` | Herm of Hestia | 赫斯提亚界碑 | spell | spell, totem, projectile, duration, fire | 7 | — | Hierophant | new |
| `erisApple` | Apple of Eris | 厄里斯金苹果 | spell | spell, mine, area, duration, fire | 15 | — | Huntress | new |
| `helmOfHades` | Cap of Darkness | 隐身之盔 | movement | spell, movement, duration | 9 | — | Mystes | new |
| `marathonCharge` | Marathon Charge | 马拉松冲锋 | movement | attack, melee, movement, area, physical | 6 | shield | Hoplite | new |
| `lionSkin` | Skin of the Nemean Lion | 涅墨亚狮皮 | guard | spell, duration, physical | 7 | — | Hoplite | new |
| `stentorCry` | Stentor's Cry | 斯滕托尔之吼 | warcry | warcry, area, duration | 15 | — | Hoplite | new |
| `niobeCurse` | Curse of Niobe | 尼俄柏之咒 | curse | curse, spell, area, duration | 13 | — | Mystes | new |
| `persephoneWinter` | Persephone's Winter | 珀耳塞福涅之冬 | curse | curse, spell, area, duration, cold | 17 | — | Rhapsode | new |

### Coverage by archetype

| Archetype | Skills |
|---|---|
| Bow | splitShot (split), piercingArrow (pierce), arrowRain (rain), thunderArrow (chain-lightning arrow), fuseArrow (explosive), plagueArrows (DoT rain), oxybeles (ballista totem) |
| Melee strike | pankration (multi-target), harpeCut (bleed), boltStrike (lightning + projectiles), feint (teleport strike), spearThrust (line), sacrificialBlade, shieldBash (shield) |
| Slam | tremor (ground slam cone), earthshaker (earthquake + aftershock), leap (leap slam) |
| Spin channel | kouretes (weapon), censer (fire) |
| Spell projectile | prometheanFire (fireball), khioneNeedle + demeterGrief (frost bolt + nova combo), stolenSpark (chain lightning), thunderOmen (delayed storm strikes), kerykeionBolt (kinetic wand bolt), moonBlade (returning) |
| Spell area | phlegethonWall (flame wall), prophecy (meteor), stymphalianFeathers (orbiting blades), hyperboreanMist (creeping frost), dissonance (cold channel cone), dirge (nova) |
| DoT | thanatosKiss (drain), miasma (contagion spread), hydraVenom (poison flask), burntOffering (burning ground), crossroads (styx ground), plagueArrows |
| Minion | spartoi (melee skeletons), shadeChorus (ranged shades), houndCall (hound pack), gegenes (golem-like guardian), phalanx (animated shield wall), funeralPyre (corpse explosion) |
| Totem / trap / mine (native) | oxybeles (ballista), hearthHerm (flame totem), snare (bear trap), erisApple (remote mine) |
| Warcry | warPaean (taunt + attack speed), stentorCry (taunt + damage taken + empowered hits), frenzySong (speed + Fury) |
| Guard | lionSkin |
| Movement | leap, feint, marathonCharge (shield charge), helmOfHades (blink); Space dash stays built-in |
| Curse / mark | evilEye (vulnerability), niobeCurse (elemental weakness), persephoneWinter (frostbite), stygianVow (mark for death) |
| Aura | aresBanner (damage), aegisHymn (defence), talaria (speed), hestiaHearth (resist), kastalia (clarity), thunderAura (added lightning) |
| Herald | bronze, storm, cinder, rime (new, cold), ferryman (new, styx) |

## 2. Active skills — detail

### `spearThrust` — Dory Thrust · 破阵刺

*attack* · attack, melee, strike, physical · req. level 1 · weapon: spear, sword, dagger, unarmed · class start: Hoplite · **refine**

- **Numbers:** cost 0 · time 0.38 · cd 0 · damage 120% weapon (unarmed/fallback 16 phys) · eff 1.2 · crit weapon
- **Mechanic:** Thrust in a line 220 long and 40 wide; hits every enemy in the line (pierce all). Every third consecutive thrust knocks back 60.
- **Executor:** melee (line)
- **Tooltip:** Drive the spear through everything in a short line ahead of you. Every third thrust hurls them back. Costs nothing.
- **提示:** 向前刺出长矛，贯穿前方直线上的所有敌人。每第三次连刺附带击退。不消耗法力。
- **VFX:** Bronze straight smear 220 long, 60 ms; bone-white chip debris at each hit; third thrust adds a short ring of dust.
- **Change:** Drop the `projectile` tag (it made projectile supports fit a melee thrust); execute as a melee line, add strike tag and the 3rd-hit knockback.

### `shieldBash` — Aspis Bash · 盾击

*attack* · attack, melee, strike, area, physical · req. level 2 · weapon: shield · class start: Hoplite · **refine**

- **Numbers:** cost 8 · time 0.5 · cd 0 · damage 140% weapon (unarmed/fallback 21 phys) · eff 1.4 · crit weapon
- **Mechanic:** Sweep a 120° arc of radius 135; knocks back 120 and stuns 0.5 s. Adds 2% of your shield Armour as physical damage.
- **Executor:** melee (arc)
- **Tooltip:** Sweep the shield across a wide arc, stunning and hurling back everything in front of you. Hits harder with a heavier shield.
- **提示:** 以盾面横扫前方扇形，击退并眩晕敌人。盾牌护甲越高伤害越高。
- **VFX:** Fan of dust and broken pottery, a single gold meander ring flashing once on the shield face (80 ms), stun stars as small bronze sparks.
- **Change:** Require a shield, add stun and the shield-armour scaling so the shield archetype has a reason to exist.

### `phalanx` — Phalanx of the Fallen · 亡者方阵

*minion* · minion, physical, duration · req. level 10 · weapon: any · class start: Hoplite · **refine**

- **Numbers:** cost 20 · time 0.5 · cd 0 · damage 10 phys · eff 0.7 · crit 5
- **Mechanic:** Summons 3 shade hoplites as a shield wall facing the cursor for 12 s (max 2 walls). They block enemy projectiles and thrust spears at enemies within 90; they do not move.
- **Executor:** minion (post)
- **Tooltip:** Raise three fallen comrades as a shield wall. They stop arrows and spear whatever comes close.
- **提示:** 唤起三名战死同袍的亡影列成盾墙，阻挡投射物，并用长矛刺击靠近的敌人。
- **VFX:** Shades rise from the ground in 0.3 s as teal-grey silhouettes with bronze shields; blocked arrows bounce off with a bronze spark; no persistent glow.
- **Change:** Make it the "animated shields" archetype (projectile-blocking wall) instead of a second ranged shade, which overlapped Chorus of Shades.

### `earthshaker` — Earthshaker · 撼地

*attack* · attack, melee, slam, area, duration, physical · req. level 12 · weapon: mace, staff, spear, axe, unarmed · class start: Hoplite · **refine**

- **Numbers:** cost 14 · time 0.85 · cd 0 · damage 150% weapon (unarmed/fallback 42 phys) · eff 1.5 · crit weapon
- **Mechanic:** Slam for radius 140 around you, leaving a cracked zone; 0.9 s later an aftershock in radius 200 deals 150% of the initial hit. One aftershock zone at a time per cast.
- **Executor:** area (self, delayed second hit)
- **Tooltip:** Crack the earth around you. A moment later it heaves again, harder and wider.
- **提示:** 将矛尾砸入大地使其龟裂；片刻后余震爆发，范围更大、伤害更高。
- **VFX:** Radial cracks drawn as dark ink lines, rocks jut up on the aftershock with heavy screen shake (0.25) and dust; no glow, warm ochre dust only.
- **Change:** Becomes the earthquake archetype: remove the 4 s cooldown, add the delayed 150% aftershock.

### `splitShot` — Split Shot · 分矢

*attack* · attack, bow, projectile, physical · req. level 1 · weapon: bow · class start: Huntress · **keep**

- **Numbers:** cost 2 · time weapon · cd 0 · damage 100% weapon (unarmed/fallback 11 phys) · eff 1 · crit weapon
- **Mechanic:** Fires 3 arrows in a 30° fan (+ extra projectiles add arrows to the fan).
- **Executor:** projectile
- **Tooltip:** Loose three arrows in a fan. Extra projectiles add arrows.
- **提示:** 扇形射出三支箭。额外投射物会增加箭数。
- **VFX:** Three thin bronze streaks with feather flecks; small bone-white puff on hit.

### `piercingArrow` — Starpiercer · 贯星箭

*attack* · attack, bow, projectile, physical · req. level 4 · weapon: bow · class start: Huntress · **refine**

- **Numbers:** cost 10 · time 0.8 · cd 0 · damage 190% weapon (unarmed/fallback 46 phys) · eff 1.9 · crit weapon
- **Mechanic:** One heavy arrow that pierces every enemy; deals up to 50% more damage the further it has travelled (linear over 600).
- **Executor:** projectile
- **Tooltip:** A drawn-out shot that passes through every enemy in its path, hitting harder the further it flies.
- **提示:** 蓄力射出一支穿透一切的重箭，飞得越远伤害越高。
- **VFX:** Long white-gold streak with a star-shaped bronze head; each pierce throws a small cross-shaped spark.
- **Change:** Add the distance scaling from the design brief so it is the long-range sniper, distinct from Split Shot.

### `snare` — Bronze Snare · 青铜兽夹

*attack* · attack, trap, area, duration, physical · req. level 6 · weapon: any · class start: Huntress · **refine**

- **Numbers:** cost 10 · time 0.35 · cd 0 · damage 30 phys · eff 1.4 · crit 6
- **Mechanic:** Throws a trap (limit 5, arms 0.5 s, lasts 9 s). An enemy that steps within 60 springs it: the victim is immobilised 2 s and bleeds (100% chance), enemies within 115 take the hit.
- **Executor:** placed (trap)
- **Tooltip:** Set a toothed bronze trap. It springs on the first enemy close by, pinning and bleeding it.
- **提示:** 布置一个带齿的青铜兽夹。敌人靠近时触发，将其定身并造成流血。
- **VFX:** Jaws snap shut with a 3-frame squash, two bronze chips fly, red bleed drips as flat drops; no glow.
- **Change:** Kind is an attack-like native trap (not weapon-scaled, uses base). Add immobilise and guaranteed bleed so it is the bear-trap archetype. Drop the legacy `construct` tag.

### `houndCall` — Call the Pack · 唤犬

*minion* · minion, physical, duration · req. level 8 · weapon: any · class start: Huntress · **refine**

- **Numbers:** cost 22 · time 0.5 · cd 4 · damage 14 phys · eff 0.8 · crit 5
- **Mechanic:** Summons 2 Laconian hounds for 20 s (max 6). Hounds run down enemies; bites cause bleed (25% chance) and they prefer the enemy you last hit.
- **Executor:** minion (chase)
- **Tooltip:** Whistle up two Laconian hounds that run down and savage your quarry.
- **提示:** 吹响骨哨，召唤两只拉科尼亚猎犬追猎并撕咬你的猎物。
- **VFX:** Hounds lope in on a puff of dust; bite = quick snap frame and small red arc.
- **Change:** Two hounds per cast, a cap of 6 and a shorter cooldown, so it is the hound-pack archetype.

### `stolenSpark` — Stolen Spark · 窃火

*spell* · spell, lightning, chain · req. level 1 · weapon: any · class start: Mystes · **keep**

- **Numbers:** cost 4 · time 0.45 · cd 0 · damage 16 lightning · eff 1.2 · crit 6
- **Mechanic:** Instant arc to the nearest enemy near the cursor that chains to 3 more (chain +supports); extra projectiles add arcs.
- **Executor:** projectile (chain arc)
- **Tooltip:** Fling a spark from the brazier that leaps between enemies.
- **提示:** 从火盆中甩出一道火花，在敌人之间跳跃。
- **VFX:** Jagged white-violet zigzag drawn for 80 ms with an ink outline; a single star burst at each link.

### `moonBlade` — Triple Moon · 三相月刃

*spell* · spell, projectile, cold · req. level 4 · weapon: any · class start: Mystes · **keep**

- **Numbers:** cost 11 · time 0.55 · cd 0 · damage 14 cold · eff 0.8 · crit 6 · projectiles 3
- **Mechanic:** Throws 3 crescent blades (waxing, full, waning) that fly 380, then return; each pass hits and chills.
- **Executor:** projectile (returning)
- **Tooltip:** Cast three moon-blades that slice outward and return, Chilling what they cut.
- **提示:** 掷出三枚月刃，飞出后回旋返回，切割并冰缓敌人。
- **VFX:** Three pale-blue crescents with ink rims spinning; frost chips on hit.

### `crossroads` — Crossroads · 三岔路口

*spell* · spell, area, duration, styx · req. level 10 · weapon: any · class start: Mystes · **refine**

- **Numbers:** cost 18 · time 0.7 · cd 0 · damage 12 styx · eff 0.6 · crit 5
- **Mechanic:** Draws a three-way sigil (radius 150) at the cursor for 5 s; enemies inside take styx damage over time (base per second) and gain a Wither stack every second. Max 3 sigils.
- **Executor:** area (ground DoT)
- **Tooltip:** Mark Hecate's crossing at the cursor. Those who stand in it rot and Wither.
- **提示:** 在目标处画下赫卡忒的三岔路口，站在其中的敌人持续腐蚀并凋零。
- **VFX:** Three ink-black roads crossing on the floor, teal flames as flat flickers at the ends; dark smoke wisps, no bloom.
- **Change:** Become a pure styx ground-DoT (wither stacker) rather than a falling-fire rain; removes overlap with Burnt Offering.

### `prophecy` — Fulfilment · 应验

*spell* · spell, area, fire · req. level 18 · weapon: any · class start: Mystes · **refine**

- **Numbers:** cost 24 · time 0.9 · cd 0 · damage 70 fire · eff 2.6 · crit 6
- **Mechanic:** Marks the cursor; 1.2 s later a falling star hits radius 180 and leaves burning ground 3 s (25% of hit per second).
- **Executor:** area (delayed impact)
- **Tooltip:** Speak a doom. A moment later a falling star makes it true and the ground burns.
- **提示:** 说出一句预言，片刻后一颗陨火坠落应验，大地燃烧。
- **VFX:** Countdown rune circle drawn in ink; star streak in 150 ms; big debris, screen shake 0.35, scorch decal.
- **Change:** Meteor archetype: no cooldown, longer cast, bigger hit and a burning-ground tail.

### `pankration` — Pankration · 连环拳

*attack* · attack, melee, strike, physical · req. level 1 · weapon: unarmed, dagger, sword, spear · class start: Agonist · **refine**

- **Numbers:** cost 0 · time 0.22 · cd 0 · damage 85% weapon (unarmed/fallback 9 phys) · eff 0.85 · crit weapon
- **Mechanic:** Fast strike that hits the target and up to 2 more enemies within 90 of it. Every 5th hit is an uppercut: 150% damage and knock-up 0.4 s.
- **Executor:** melee (multi-target)
- **Tooltip:** A flurry of fists that catches the man beside him too. Every fifth blow is an uppercut. Free.
- **提示:** 极快的连击，可同时打中身边两名敌人；每第五击为上勾拳。不消耗法力。
- **VFX:** Short arcs of motion lines, impact stars, the uppercut adds a vertical streak and dust puff.
- **Change:** Multi-target strike archetype: hits 2 extra targets and gets the 5th-hit uppercut.

### `discus` — Discus · 铁饼

*attack* · attack, projectile, physical · req. level 3 · weapon: any · class start: Agonist · **keep**

- **Numbers:** cost 8 · time 0.5 · cd 0 · damage 110% weapon (unarmed/fallback 19 phys) · eff 1.1 · crit weapon
- **Mechanic:** Throws a discus that pierces all, ricochets off walls up to 4 times and returns; catching it refunds the cost.
- **Executor:** projectile (returning)
- **Tooltip:** Hurl a bronze discus that pierces everything, ricochets off walls and returns to your hand.
- **提示:** 掷出青铜铁饼，贯穿敌人、在墙壁间弹射并飞回手中。
- **VFX:** Spinning bronze disc with two speed lines, sparks on wall ricochet.

### `leap` — Long Jump · 跃击

*movement* · attack, melee, slam, area, movement, physical · req. level 8 · weapon: any · class start: Agonist · **refine**

- **Numbers:** cost 10 · time 0.45 · cd 2.5 · damage 160% weapon (unarmed/fallback 34 phys) · eff 1.6 · crit weapon
- **Mechanic:** Leap to the cursor (max 340), untargetable in the air; landing slams radius 110 and stuns 0.6 s.
- **Executor:** movement (leap) + area
- **Tooltip:** Leap to the cursor, untouchable in the air, and land with a shockwave.
- **提示:** 跃向目标位置，空中无敌，落地造成冲击波并眩晕。
- **VFX:** Arc trail of dust; landing ring of cracks and debris, shake 0.2.
- **Change:** Add the `attack`/`slam` tags (it is a weapon hit) so slam supports fit.

### `warPaean` — War Paean · 凯歌

*warcry* · warcry, area, duration · req. level 10 · weapon: any · class start: Agonist · **refine**

- **Numbers:** cost 14 · time 0.3 · cd 8 · duration 6 · damage — · eff 0 · crit 0
- **Mechanic:** Taunts enemies within 350 for 3 s. For 6 s (+0.3 s per enemy taunted, max +4 s) you gain 20% increased attack speed and 3 life per hit.
- **Executor:** buff (warcry)
- **Tooltip:** Roar the victory hymn: nearby enemies turn on you, and for 6 seconds you attack faster and heal on every hit.
- **提示:** 高唱凯歌：附近敌人被嘲讽，6 秒内攻击速度提高并在击中时回复生命。
- **VFX:** Two ink-outlined sound rings and a laurel flash over the head; enemy heads get a small red "!" mark (shape, not text).
- **Change:** Warcry gains its taunt and per-enemy duration, so warcries are a defensive tool not only a buff.

### `dissonance` — Dissonance · 裂音

*spell* · spell, channel, area, cold, song · req. level 1 · weapon: any · class start: Rhapsode · **keep**

- **Numbers:** cost 1 · time 0.15 · cd 0 · damage 5.5 cold · eff 0.3 · crit 5
- **Mechanic:** Channel: every 0.15 s hit a 250-long 50° cone for cold damage; each tick adds 6% chill (max 30%).
- **Executor:** channel (cone)
- **Tooltip:** Hold to rake the strings, pouring a cone of jagged sound that Chills.
- **提示:** 持续拨弦，向前方倾泻锥形的不谐音波并冰缓敌人。
- **VFX:** Stacked pale blue chevrons sweeping out of the lyre, cracked-ice texture on the ground under the cone.

### `dirge` — Dirge · 挽歌

*spell* · spell, area, styx, song · req. level 5 · weapon: any · class start: Rhapsode · **keep**

- **Numbers:** cost 14 · time 0.6 · cd 0 · damage 20 styx · eff 1.1 · crit 5
- **Mechanic:** A ring expands from you to radius 260; enemies hit take styx damage and gain 2 Wither stacks and 20% slow for 4 s.
- **Executor:** area (nova)
- **Tooltip:** Sing one line of lament. A ring of grief rolls outward and Withers everything it passes.
- **提示:** 唱出一句挽歌，哀伤的音环向外扩散，凋零途经的一切。
- **VFX:** Teal-black ring with ink edge rolling outward in 0.35 s; ash petals.

### `shadeChorus` — Chorus of Shades · 亡魂合唱

*minion* · minion, projectile, styx, song, duration · req. level 12 · weapon: any · class start: Rhapsode · **refine**

- **Numbers:** cost 24 · time 0.6 · cd 0 · damage 8 styx · eff 0.6 · crit 5
- **Mechanic:** Summons 2 floating shade singers for 20 s (max 4). They follow you and every 1.0 s fire a piercing blade of sound at the nearest enemy.
- **Executor:** minion (follow, ranged)
- **Tooltip:** Call up dead singers who drift after you and cast blades of sound at your enemies.
- **提示:** 唤起亡魂歌者跟随你，并向敌人唱出音刃。
- **VFX:** Shades as translucent teal silhouettes with dark ink outline; sound blade = flat teal crescent.
- **Change:** Two per cast and cap 4 — this is the ranged "shades" minion archetype.

### `frenzySong` — Dithyramb · 酒神颂

*warcry* · warcry, duration, song · req. level 20 · weapon: any · class start: Rhapsode · **refine**

- **Numbers:** cost 16 · time 0.3 · cd 12 · duration 8 · damage — · eff 0 · crit 0
- **Mechanic:** For 8 s gain 25% increased attack and cast speed and 15% movement speed; each kill extends it 0.5 s and grants a Fury charge (max 1 per second).
- **Executor:** buff (warcry)
- **Tooltip:** A hymn to the mad god: for 8 seconds you act faster and move quicker, and kills stretch the frenzy and grant Fury.
- **提示:** 献给狂神的颂歌：8 秒内动作与移动更快，击杀延长持续时间并获得狂怒球。
- **VFX:** Vine-and-ivy ring flourishes around the hero once, purple wine splash particles.
- **Change:** Tie into Fury charges so it feeds the charge system.

### `sacrificialBlade` — Sacrificial Cut · 祭刀

*attack* · attack, melee, strike, area, physical, fire · req. level 1 · weapon: dagger, sword, axe, unarmed · class start: Hierophant · **refine**

- **Numbers:** cost 0 · time 0.45 · cd 0 · damage 110% weapon (unarmed/fallback 14 phys + 6 fire) · eff 1.1 · crit weapon
- **Mechanic:** Cuts a 110° arc of radius 125; 30% of physical gained as fire. Enemies killed become Offerings: you recover 2% life and your next skill within 3 s deals 20% more damage.
- **Executor:** melee (arc)
- **Tooltip:** A broad cut with the altar knife. What falls becomes an offering that feeds your next blow. Free.
- **提示:** 以祭刀横斩。倒下的敌人成为祭品，强化你的下一次技能。不消耗法力。
- **VFX:** A curved ember-edged smear, small smoke puff from slain enemies.
- **Change:** Add the Offering on kill from the design brief so it plays differently from Aspis Bash.

### `censer` — Swinging Censer · 香炉回旋

*attack* · attack, melee, channel, area, fire · req. level 4 · weapon: any · class start: Hierophant · **keep**

- **Numbers:** cost 4 · time 0.2 · cd 0 · damage 60% weapon (unarmed/fallback 9 fire) · eff 0.6 · crit weapon
- **Mechanic:** Channel: whirl the censer around you (radius 120) hitting every 0.2 s while you move at 70% speed; leaves smoke that blinds (enemies 15% less accuracy) for 2 s.
- **Executor:** channel (spin)
- **Tooltip:** Hold to whirl the burning censer on its chain, scorching everything around you while you walk.
- **提示:** 持续甩动链上燃烧的香炉，边走边灼烧周围的敌人。
- **VFX:** Circular smear of smoke with ember flecks; dark grey smoke puffs left behind.

### `burntOffering` — Burnt Offering · 燔祭

*spell* · spell, area, duration, fire · req. level 8 · weapon: any · class start: Hierophant · **refine**

- **Numbers:** cost 16 · time 0.7 · cd 0 · damage 14 fire · eff 0.6 · crit 5
- **Mechanic:** Kindles an altar fire (radius 120) at the cursor for 6 s dealing fire per second and igniting; max 2 altars; you recover 1% life when an enemy dies in it.
- **Executor:** area (ground DoT)
- **Tooltip:** Kindle an altar fire at the cursor. Enemies standing in it burn; those that die there feed you.
- **提示:** 在目标处点燃祭坛之火，站在火中的敌人持续燃烧，死于火中的敌人为你回复生命。
- **VFX:** Stone altar pops up, flat cartoon flames on it and on the ground disc; heat shimmer as wavy ink lines, not glow.
- **Change:** Damage per second on the ground instead of repeated falling hits (burning-ground archetype); remove the 2 s cooldown.

### `stygianVow` — Stygian Vow · 冥河誓词

*curse* · curse, spell, duration, styx · req. level 16 · weapon: any · class start: Hierophant · **refine**

- **Numbers:** cost 20 · time 0.4 · cd 6 · duration 10 · damage — · eff 0 · crit 0
- **Mechanic:** Mark (single target, one mark at a time): for 10 s the marked enemy takes 25% more damage, cannot regenerate and 30% of your physical damage against it is gained as styx. If it dies, the cooldown resets and you recover 10% life.
- **Executor:** curse (mark)
- **Tooltip:** Swear by the river against one enemy: it takes more damage and cannot heal. If it dies before the oath runs out, swear again.
- **提示:** 对一个敌人以冥河立誓：它受到更多伤害且无法回复。若它在誓言期间死去，冷却立即重置。
- **VFX:** A teal-black oath ring shape above the victim (a sigil, no glow), on death it snaps and drops like a chain.
- **Change:** Becomes the mark-for-death mark from the design brief. The old self buff (25% more damage, take 10% more) is retired; that trade-off already lives in the Hubris support and the keystones. Kind changes guard → curse; Lion Skin is the new guard skill.

### `evilEye` — Evil Eye · 邪眼

*curse* · curse, spell, area, duration · req. level 6 · weapon: any · class start: Hierophant · **keep**

- **Numbers:** cost 16 · time 0.5 · cd 0 · duration 8 · damage — · eff 0 · crit 0
- **Mechanic:** Curses enemies in radius 170 at the cursor for 8 s: 14% more damage taken (physical and DoT 20%), 15% slower movement.
- **Executor:** curse (area)
- **Tooltip:** Fix the baleful gaze on a patch of ground: enemies there take more damage and move slower.
- **提示:** 以邪恶的凝视笼罩一片区域：其中的敌人受到更多伤害并减速。
- **VFX:** Painted blue-and-white apotropaic eye shape opens over the area for 0.4 s, then a faint ink ring on each victim.

### `arrowRain` — Volley of Artemis · 阿尔忒弥斯箭雨

*attack* · attack, bow, projectile, area, physical · req. level 6 · weapon: bow · class start: Huntress · **new**

- **Numbers:** cost 8 · time weapon · cd 0 · damage 75% weapon · eff 0.75 · crit weapon
- **Mechanic:** Loose an arrow skyward; 0.35 s later 6 arrows (+1 per extra projectile) land at random points within radius 110 of the cursor, each hitting radius 30. Overlaps can hit the same enemy.
- **Executor:** area (delayed rain)
- **Tooltip:** Loose a shaft into the sky. The goddess returns it as a hail of arrows at the cursor.
- **提示:** 向天空射出一箭，女神将它化作一阵箭雨落在目标处。
- **VFX:** Arrows drop as straight bronze streaks in 2 frames, stick in the ground for 0.5 s with dust puffs.

### `plagueArrows` — Apollo's Pestilence · 阿波罗瘟矢

*attack* · attack, bow, projectile, area, duration, styx · req. level 14 · weapon: bow · class start: Huntress · **new**

- **Numbers:** cost 14 · time 0.7 · cd 0 · damage 30% weapon (unarmed/fallback 9 styx) · eff 0.3 · crit weapon
- **Mechanic:** Fires 4 arrows (+ projectiles) that land around the cursor and plant plague stakes for 4 s (max 16). Each stake deals styx damage over time in radius 70 and slows 15%. The bow hit is weak; the damage is the DoT.
- **Executor:** placed (ground DoT pods)
- **Tooltip:** The god of plague taught you his arrows. They plant stakes of pestilence that rot everything nearby.
- **提示:** 瘟疫之神教会你他的箭。箭落之处插下瘟柱，腐蚀周围的一切。
- **VFX:** Black stakes with sickly teal ribbons; ground puffs of green-teal miasma as flat cartoon clouds.

### `thunderArrow` — Arrow of the Kyklopes · 独眼巨人雷矢

*attack* · attack, bow, projectile, chain, lightning · req. level 10 · weapon: bow · class start: Huntress · **new**

- **Numbers:** cost 7 · time weapon · cd 0 · damage 95% weapon · eff 0.95 · crit weapon
- **Mechanic:** Fires an arrow with 50% physical converted to lightning. On hit it releases an arc that chains to 3 enemies within 200 for 60% damage; 15% chance to shock.
- **Executor:** projectile + chain arc
- **Tooltip:** An arrow fletched by the thunder-smiths. It strikes, then leaps from foe to foe.
- **提示:** 雷霆铸造者为之装羽的箭。命中后在敌人之间跳跃。
- **VFX:** Arrow trails a thin white-violet zigzag; arcs drawn as 3-segment ink lightning for 60 ms.

### `fuseArrow` — Philoctetes' Brand · 菲罗克忒忒斯火矢

*attack* · attack, bow, projectile, area, duration, fire · req. level 16 · weapon: bow · class start: Huntress · **new**

- **Numbers:** cost 10 · time weapon · cd 0 · damage 26 fire · eff 1 · crit 6
- **Mechanic:** The arrow sticks in an enemy (or the ground) as a fuse. 1.5 s after the last fuse is added, all fuses on it explode in radius 70 +8 per fuse (max 5 fuses add area; more add damage). Fire base damage, 25% chance to ignite.
- **Executor:** projectile (sticky) + area
- **Tooltip:** The archer who lit the hero-pyre. Pile burning arrows into a foe and watch it go up.
- **提示:** 点燃英雄柴堆的射手之箭。把燃烧的箭钉满敌人，看它轰然爆燃。
- **VFX:** Stuck arrows smoke with tiny ember sparks; explosion = chunky orange-red cartoon burst with black smoke rings and debris.

### `oxybeles` — Oxybeles · 尖矢弩炮

*attack* · attack, totem, projectile, physical · req. level 12 · weapon: bow · class start: Huntress · **new**

- **Numbers:** cost 18 · time 0.6 · cd 0 · damage 70% weapon · eff 0.7 · crit weapon
- **Mechanic:** Places a bolt-thrower totem (max 2, life scales with level, 12 s) that fires a bow bolt at the nearest enemy every 0.4 s using your bow damage. Bolts pierce 1.
- **Executor:** placed (totem) + projectile
- **Tooltip:** Set up a Syracusan bolt-thrower that looses heavy bolts at anything in range.
- **提示:** 架起一座叙拉古式弩炮，向射程内的敌人射出重矢。
- **VFX:** Wooden frame on a tripod with bronze fittings (no gears); recoil kick on each shot, bolt as thick streak.

### `harpeCut` — Harpe Reap · 镰剑割裂

*attack* · attack, melee, strike, duration, physical · req. level 4 · weapon: sword, axe, dagger, spear · class start: Hoplite · **new**

- **Numbers:** cost 6 · time 0.5 · cd 0 · damage 115% weapon · eff 1.15 · crit weapon
- **Mechanic:** Single-target hooked strike: 100% chance to bleed; bleeding enemies hit again have their bleed refreshed and take 25% more bleed damage (stacks to 3).
- **Executor:** melee (single)
- **Tooltip:** Perseus' hooked blade. Every cut opens a wound, and every wound opened again runs deeper.
- **提示:** 珀尔修斯的钩刃。每一刀都留下伤口，反复切开的伤口更深。
- **VFX:** Hooked crescent smear in bronze, red flat blood splats; no glow.

### `boltStrike` — Strike of the Keraunos · 霹雳击

*attack* · attack, melee, strike, projectile, lightning · req. level 10 · weapon: spear, sword, mace, staff, unarmed · class start: Agonist · **new**

- **Numbers:** cost 7 · time 0.4 · cd 0 · damage 110% weapon · eff 1.1 · crit weapon
- **Mechanic:** Melee hit with 50% phys converted to lightning, then fires 4 lightning bolts (+ projectiles) forward in a 40° fan for 70% damage, range 400. Melee hit and bolts can both hit the same target.
- **Executor:** melee + projectile
- **Tooltip:** Strike with borrowed thunder. The blow lands, and the bolt goes on through the crowd.
- **提示:** 借雷霆一击。拳刃落下，雷光继续向前贯穿敌群。
- **VFX:** Impact star + four short white-violet zigzag darts, ink-outlined, 200 ms.

### `feint` — Hermes' Feint · 赫尔墨斯虚步

*attack* · attack, melee, strike, movement, physical · req. level 14 · weapon: dagger, sword, spear, unarmed · class start: Agonist · **new**

- **Numbers:** cost 9 · time 0.35 · cd 2 · damage 150% weapon · eff 1.5 · crit weapon
- **Mechanic:** Teleport behind an enemy near the cursor (range 450) and strike it; 3 uses, each recharges in 2 s. Grants a Fury charge on use if the target is rare or unique.
- **Executor:** movement (teleport) + melee
- **Tooltip:** Step as the messenger steps: you are already behind them when they see you. Three uses that recharge.
- **提示:** 如信使般迈步：敌人看到你时你已在其背后。三次充能。
- **VFX:** A winged sandal afterimage at the start point (flat grey), a short white crescent slash at the target.

### `tremor` — Tremor of Enkelados · 恩刻拉多斯震击

*attack* · attack, melee, slam, area, physical · req. level 4 · weapon: mace, staff, axe, spear, unarmed · class start: Hoplite · **new**

- **Numbers:** cost 8 · time 0.8 · cd 0 · damage 130% weapon · eff 1.3 · crit weapon
- **Mechanic:** Slam sends a 50° cone fissure 360 forward; enemies hit are stunned 0.4 s. Area increases widen and lengthen the cone.
- **Executor:** area (cone wave)
- **Tooltip:** Strike the ground as the giant under Etna does when he turns in his sleep. The earth splits ahead of you.
- **提示:** 如压在埃特纳火山下的巨人翻身般重击大地，前方的大地随之裂开。
- **VFX:** A wedge of cracked ground erupts with chunky rocks in a 0.25 s ripple; dust; shake 0.2.

### `kouretes` — Dance of the Kouretes · 库瑞忒斯战舞

*attack* · attack, melee, channel, area, physical · req. level 12 · weapon: any melee · class start: Agonist · **new**

- **Numbers:** cost 3 · time 0.25 · cd 0 · damage 55% weapon · eff 0.55 · crit weapon
- **Mechanic:** Channel: spin with your weapon, hitting all within radius 110 every 0.25 s (scales with attack speed); you move at 80% speed and steer toward the cursor.
- **Executor:** channel (spin)
- **Tooltip:** The war-dance that hid the infant Zeus: a whirl of clashing bronze that no one can hear past and no one can step through.
- **提示:** 掩护婴孩宙斯的战舞：旋转的青铜铿锵作响，无人能穿过。
- **VFX:** Full circular bronze smear with ink motion lines, clanging spark stars on hit; dust kick.

### `prometheanFire` — Promethean Fire · 普罗米修斯之火

*spell* · spell, projectile, area, fire · req. level 1 · weapon: any · class start: Mystes · **new**

- **Numbers:** cost 6 · time 0.65 · cd 0 · damage 22 fire · eff 1.6 · crit 6
- **Mechanic:** Fires a ball of fire (speed 700) that explodes on the first hit in radius 50 (radius grows to 90 with distance travelled); 25% chance to ignite.
- **Executor:** projectile + area
- **Tooltip:** The fire carried down in a fennel stalk, thrown back at those who chained the thief.
- **提示:** 藏在茴香杆中盗来的火，掷回那些锁住盗火者的人。
- **VFX:** Round toon fireball with a 3-blob ember tail, explosion = orange star burst with black smoke ring, scorch decal.

### `khioneNeedle` — Khione's Needle · 喀俄涅冰针

*spell* · spell, projectile, duration, cold · req. level 4 · weapon: any · class start: Mystes · **new**

- **Numbers:** cost 7 · time 0.6 · cd 0 · damage 20 cold · eff 1.3 · crit 7
- **Mechanic:** A slow (speed 260) piercing shard of ice that lasts 2.5 s and chills. Shards that are alive count as nova anchors for Demeter's Grief.
- **Executor:** projectile (slow, pierce)
- **Tooltip:** A sliver of the snow-nymph's winter, slow and patient, piercing all it passes.
- **提示:** 雪之宁芙的一片冬日冰针，缓慢而执着，贯穿一切。
- **VFX:** Long pale-blue crystal with a dark navy ink outline, frost-dust trail; small shatter chips on hit.

### `demeterGrief` — Demeter's Grief · 德墨忒尔之哀恸

*spell* · spell, area, cold · req. level 8 · weapon: any · class start: Mystes · **new**

- **Numbers:** cost 12 · time 0.7 · cd 0 · damage 26 cold · eff 1.2 · crit 6
- **Mechanic:** A ring of frost bursts around you (radius 160). If you have live Khione's Needles, the nova instead bursts around each of them (max 6 anchors). Chills; freezes on hits over 15% of the target's life.
- **Executor:** area (nova, anchored)
- **Tooltip:** The mother's grief turns the year to winter. Frost bursts from you, or from every needle of ice you have cast.
- **提示:** 母亲的哀伤让四季化作寒冬。冰霜从你或你射出的每一根冰针处迸发。
- **VFX:** Ring of ice spikes erupting outward, flat pale-blue with navy shadows; frozen enemies get a flat ice block overlay.

### `thunderOmen` — Omen of the Thunderer · 雷霆神谕

*spell* · spell, area, duration, lightning · req. level 14 · weapon: any · class start: Mystes · **new**

- **Numbers:** cost 10 · time 0.5 · cd 0 · damage 34 lightning · eff 1.6 · crit 6
- **Mechanic:** Places a storm sigil (radius 90) at the cursor (max 3). After 1.6 s each sigil strikes; recasting while sigils are primed (after 0.5 s) detonates them all at once instead.
- **Executor:** area (delayed, manual detonate)
- **Tooltip:** Mark the ground with the god's omen. When it ripens, or when you speak again, the sky answers.
- **提示:** 以神之征兆标记大地。征兆成熟或你再次开口时，天空便会回应。
- **VFX:** Ink sigil with a small storm cloud forming above; strike = thick white-violet bolt, ink outlined, with flat dust burst.

### `kerykeionBolt` — Kerykeion Bolt · 双蛇杖弹

*attack* · attack, projectile, physical · req. level 6 · weapon: wand, sceptre, staff · class start: Mystes · **new**

- **Numbers:** cost 5 · time weapon · cd 0 · damage 100% weapon · eff 1 · crit weapon
- **Mechanic:** A wand attack: the bolt zigzags (2 turns) to range 600 and bursts at its end in radius 45 for full damage.
- **Executor:** projectile (zigzag) + area
- **Tooltip:** A bolt from the herald's staff that weaves like its two serpents before it bursts.
- **提示:** 从信使之杖射出的魔弹，像杖上的双蛇般蜿蜒前进后爆裂。
- **VFX:** Two intertwined white-gold ribbons forming the bolt path; small white starburst at the end.

### `phlegethonWall` — Wall of Phlegethon · 火河之墙

*spell* · spell, area, duration, fire · req. level 12 · weapon: any · class start: Hierophant · **new**

- **Numbers:** cost 14 · time 0.6 · cd 0 · damage 12 fire · eff 0.6 · crit 5
- **Mechanic:** Raises a wall of fire 280 long across the cursor for 4 s (max 3), dealing fire per second to enemies in it and igniting. Your projectiles that pass through it gain added fire equal to 30% of the wall's base damage.
- **Executor:** area (wall DoT)
- **Tooltip:** Draw up the burning river of the underworld in a line. Anything you throw through it comes out burning.
- **提示:** 在地面拉起一道冥界火河。穿过它的投射物会燃起火焰。
- **VFX:** A row of flat toon flame tongues on a dark crack, black smoke at the tips; projectiles crossing gain a red edge.

### `stymphalianFeathers` — Stymphalian Feathers · 斯廷法利斯铜羽

*spell* · spell, area, duration, physical · req. level 10 · weapon: any · class start: Agonist · **new**

- **Numbers:** cost 7 · time 0.5 · cd 0 · damage 9 phys · eff 0.5 · crit 6
- **Mechanic:** Adds a bronze feather orbiting you (radius 90) for 5 s, up to 10; each cast refreshes all. Every feather hits enemies it passes once per 0.3 s.
- **Executor:** area (orbit, stacking)
- **Tooltip:** Pluck the bronze feathers of the man-eating birds and set them circling you. The more you call, the deadlier the storm.
- **提示:** 拔下食人怪鸟的青铜羽毛，让它们环绕你飞旋。召唤越多，风暴越致命。
- **VFX:** Bronze blade-feathers rotating with flat motion arcs; metallic chip sparks on hit.

### `hyperboreanMist` — Hyperborean Mist · 极北寒雾

*spell* · spell, area, duration, cold · req. level 18 · weapon: any · class start: Rhapsode · **new**

- **Numbers:** cost 16 · time 0.75 · cd 0 · damage 14 cold · eff 0.6 · crit 6
- **Mechanic:** Sends a slow cloud of freezing mist (radius 100) creeping toward the cursor over 3 s, dealing cold per second and chilling 25%; when it stops it bursts for 3x its per-second damage. Max 3 clouds.
- **Executor:** area (moving DoT + burst)
- **Tooltip:** Breathe out the wind from beyond the north. It creeps toward your enemies, freezing them, and shatters when it stops.
- **提示:** 吐出来自北风之外的寒雾，缓缓爬向敌人，冻结它们，停下时碎裂爆发。
- **VFX:** Rolling pale-blue cartoon cloud with navy undersides and floating ice flakes; burst = ring of ice shards.

### `thanatosKiss` — Kiss of Thanatos · 塔纳托斯之吻

*spell* · spell, projectile, duration, styx · req. level 6 · weapon: any · class start: Rhapsode · **new**

- **Numbers:** cost 9 · time 0.6 · cd 0 · damage 30 styx · eff 0.9 · crit 5
- **Mechanic:** Fires a slow projectile that deals a small styx hit and applies a styx DoT dealing the base over 3.8 s (refreshes, does not stack). You recover 0.5% life per second for each enemy afflicted.
- **Executor:** projectile + DoT
- **Tooltip:** The kindly god of death bends close. What he kisses wastes away, and you drink the warmth it loses.
- **提示:** 温柔的死神俯身亲吻。被吻者渐渐枯萎，你吸取它流失的温度。
- **VFX:** Dark teal wisp with a pale moth-like shape; afflicted enemies drip flat teal drops; no glow.

### `miasma` — Ritual Miasma · 污秽瘴疠

*spell* · spell, area, duration, styx · req. level 9 · weapon: any · class start: Hierophant · **new**

- **Numbers:** cost 10 · time 0.5 · cd 0 · damage 10 styx · eff 0.5 · crit 5
- **Mechanic:** Afflicts enemies in radius 140 with pollution: styx DoT for 4 s. When an afflicted enemy dies, its miasma and every other styx DoT on it spread to enemies within 140 with full remaining duration.
- **Executor:** area (DoT + spread on death)
- **Tooltip:** Spill blood on the threshold. The pollution clings, and when it kills, it moves on to the next.
- **提示:** 在门槛上溅血。污秽附着于敌人，杀死宿主后转移到下一个。
- **VFX:** Sickly teal-green cartoon smoke puff, then dark drips; spread = smoke tendrils jumping between enemies.

### `hydraVenom` — Hydra's Venom · 九头蛇毒罐

*attack* · attack, projectile, area, duration, styx · req. level 11 · weapon: any · class start: Hierophant · **new**

- **Numbers:** cost 8 · time 0.55 · cd 0 · damage 16 styx · eff 1 · crit 8
- **Mechanic:** Lob a jar (range 500) that shatters in radius 80: 100% chance to poison (poison stacks) and leaves a venom pool for 3 s that poisons enemies entering it. Not weapon-scaled: uses its own base, but counts as an attack for supports and attack speed.
- **Executor:** projectile (lobbed) + area
- **Tooltip:** A jar of the Lernaean venom Herakles dipped his arrows in. Throw it and let the bile do the work.
- **提示:** 一罐赫拉克勒斯用来浸箭的勒拿毒液。掷出它，让毒胆汁去做剩下的事。
- **VFX:** Clay jar arcs and shatters into flat green-black splash shapes; pool bubbles.

### `spartoi` — Sown Men of Kadmos · 卡德摩斯地生人

*minion* · minion, duration, physical · req. level 4 · weapon: any · class start: Hoplite · **new**

- **Numbers:** cost 14 · time 0.6 · cd 0 · damage 12 phys · eff 0.8 · crit 5
- **Mechanic:** Raises 2 Spartoi warriors for 25 s (max 6; oldest replaced). Melee minions with spear and shield; they inherit 50% of your armour.
- **Executor:** minion (chase, melee)
- **Tooltip:** Sow the dragon's teeth in the furrow. Armed men spring up and fight for you.
- **提示:** 将龙牙播入垄沟，全副武装的战士破土而出为你而战。
- **VFX:** Earth bursts as a spiky dirt fountain, skeletal warriors climb out in 0.4 s; bone-white with bronze shields.

### `gegenes` — Earthborn Guardian · 地生巨像

*minion* · minion, physical · req. level 16 · weapon: any · class start: Hoplite · **new**

- **Numbers:** cost 30 · time 1 · cd 6 · damage 40 phys · eff 1.2 · crit 5
- **Mechanic:** Summons one permanent six-armed earthborn giant (max 1). It slams (radius 110) every 1.4 s and grants you 10% more armour and 1% life regeneration per second while alive. Re-summon after death costs the cooldown.
- **Executor:** minion (follow, melee area)
- **Tooltip:** Wake one of the six-armed giants born of the earth. It guards you, and its stony calm settles into your skin.
- **提示:** 唤醒一名大地所生的六臂巨人。它守护着你，其岩石般的沉稳也渗入你的肌肤。
- **VFX:** Hulking rock-skinned giant with six arms, chunky silhouette, dust on each slam, no glowing cracks.

### `funeralPyre` — Pyre of Patroklos · 帕特洛克罗斯火葬堆

*spell* · spell, area, fire · req. level 13 · weapon: any · class start: Hierophant · **new**

- **Numbers:** cost 12 · time 0.5 · cd 0 · damage 8 fire · eff 0.4 · crit 5
- **Mechanic:** Detonates the corpse nearest the cursor (within 120): fire damage equal to base plus 6% of the corpse's maximum life in radius 110. Minion-friendly: also detonates one of your own dying minions if no corpse is near.
- **Executor:** area (corpse)
- **Tooltip:** Give the fallen the funeral the hero had. The flames reach everyone standing too close.
- **提示:** 给倒下者英雄般的葬礼，火焰会吞没靠得太近的每一个人。
- **VFX:** A corpse briefly becomes a stack of logs, then a chunky orange burst with black smoke ring and flying embers; scorch decal.

### `hearthHerm` — Herm of Hestia · 赫斯提亚界碑

*spell* · spell, totem, projectile, duration, fire · req. level 7 · weapon: any · class start: Hierophant · **new**

- **Numbers:** cost 16 · time 0.6 · cd 0 · damage 7 fire · eff 0.3 · crit 5
- **Mechanic:** Places a hearth herm totem (max 1 + totem limit, 10 s) that breathes a fire cone (range 260, 30°) at the nearest enemy every 0.2 s; each flame is a short projectile that ignites (20%).
- **Executor:** placed (totem) + channel cone
- **Tooltip:** Set up a herm crowned with the hearth-fire. It breathes flame at whatever comes near.
- **提示:** 立起一座顶着炉火的界碑，向靠近的敌人喷吐火焰。
- **VFX:** A square stone pillar with a carved face and a bronze brazier on top; flame cone as layered flat tongues.

### `erisApple` — Apple of Eris · 厄里斯金苹果

*spell* · spell, mine, area, duration, fire · req. level 15 · weapon: any · class start: Huntress · **new**

- **Numbers:** cost 8 · time 0.3 · cd 0 · damage 32 fire · eff 1.4 · crit 6
- **Mechanic:** Throws a golden apple mine (limit 15, 20 s). Detonate (T) sets mines off in sequence 0.1 s apart; each explodes in radius 90, and each mine in a sequence deals 8% more than the one before (max 80%).
- **Executor:** placed (mine) + area
- **Tooltip:** Roll the golden apple of strife among them. When you call, it bursts into ruinous fire, each louder than the last.
- **提示:** 把纷争的金苹果滚入敌群。你一声令下，它们便接连爆发毁灭之火，一次比一次猛烈。
- **VFX:** Golden apple with a small dark leaf on the ground, ticking with a flat red pulse ring (shape); burst = red-orange star burst with golden peel shards.

### `helmOfHades` — Cap of Darkness · 隐身之盔

*movement* · spell, movement, duration · req. level 9 · weapon: any · class start: Mystes · **new**

- **Numbers:** cost 10 · time 0.2 · cd 3 · damage — · eff 0 · crit 0
- **Mechanic:** Teleport to the cursor (max 320); for 1.5 s after, enemies lose track of you (no new targeting) unless you hit them.
- **Executor:** movement (teleport)
- **Tooltip:** Don the helm of the unseen king. You step through the dark and are gone before they look.
- **提示:** 戴上冥王的隐身盔，穿过黑暗消失，在敌人察觉前已离开。
- **VFX:** Hero dissolves into flat black ink smoke and reappears from a smoke puff; no flash.

### `marathonCharge` — Marathon Charge · 马拉松冲锋

*movement* · attack, melee, movement, area, physical · req. level 6 · weapon: shield · class start: Hoplite · **new**

- **Numbers:** cost 8 · time 0.6 · cd 0 · damage 70% weapon · eff 0.7 · crit weapon
- **Mechanic:** Charge toward the cursor (max 420, 900/s) behind your shield; enemies in the path are hit and knocked aside; the final impact hits radius 80 for up to +100% damage scaling with distance.
- **Executor:** movement (charge) + area
- **Tooltip:** Run at them behind the shield, as the citizens ran at Marathon. The longer the run, the harder the crash.
- **提示:** 举盾冲锋，如马拉松平原上的公民。冲得越远，撞得越狠。
- **VFX:** Shield-front dust wake, speed lines; impact = flat shock fan and bronze sparks.

### `lionSkin` — Skin of the Nemean Lion · 涅墨亚狮皮

*guard* · spell, duration, physical · req. level 7 · weapon: any · class start: Hoplite · **new**

- **Numbers:** cost 12 · time 0.1 · cd 4 · duration 1.5 · damage — · eff 0 · crit 0
- **Mechanic:** Instant, usable while acting. For 1.5 s prevent 70% of hit damage taken, up to a pool of 60 + 18 per level; also removes bleed. Shares a cooldown group with other guard skills.
- **Executor:** buff (guard)
- **Tooltip:** Throw the lion's hide over your shoulders. For a heartbeat, no blade can find you.
- **提示:** 将狮皮披上肩头，片刻之间，没有刀刃能伤到你。
- **VFX:** A tawny lion-hide shape wraps the hero for 3 frames then fades to a faint gold rim on the silhouette.

### `stentorCry` — Stentor's Cry · 斯滕托尔之吼

*warcry* · warcry, area, duration · req. level 15 · weapon: any · class start: Hoplite · **new**

- **Numbers:** cost 12 · time 0.3 · cd 6 · duration 4 · damage — · eff 0 · crit 0
- **Mechanic:** A shout as loud as fifty men: enemies within 380 are taunted 2 s and take 10% more damage for 4 s (+1% per enemy, max 20%); your next 3 attacks deal 30% more damage and stun.
- **Executor:** buff (warcry) + debuff
- **Tooltip:** The herald with a bronze voice shouts as loud as fifty men. Your enemies falter, and your next blows land like thunder.
- **提示:** 青铜之声的传令官一声大吼胜过五十人。敌人动摇，你接下来的攻击如雷霆落下。
- **VFX:** Wide fan of three ink-outlined sound arcs, dust blown outward, enemies flinch.

### `niobeCurse` — Curse of Niobe · 尼俄柏之咒

*curse* · curse, spell, area, duration · req. level 13 · weapon: any · class start: Mystes · **new**

- **Numbers:** cost 16 · time 0.5 · cd 0 · duration 8 · damage — · eff 0 · crit 0
- **Mechanic:** Curses enemies in radius 170 for 8 s: −25% to fire, cold and lightning resistance (bosses −15%).
- **Executor:** curse (area)
- **Tooltip:** The mother who boasted to the gods was turned to weeping stone. Those you curse lose their pride before every element.
- **提示:** 向众神夸耀的母亲化为哭泣的石像。被诅咒者在诸元素面前失去傲慢。
- **VFX:** Grey stone cracks spread over the victims' silhouettes briefly, with a flat stone teardrop shape above.

### `persephoneWinter` — Persephone's Winter · 珀耳塞福涅之冬

*curse* · curse, spell, area, duration, cold · req. level 17 · weapon: any · class start: Rhapsode · **new**

- **Numbers:** cost 16 · time 0.5 · cd 0 · duration 8 · damage — · eff 0 · crit 0
- **Mechanic:** Curses enemies in radius 170 for 8 s: −25% cold resistance, they are always chilled 15%, and cold DoT against them is 25% more.
- **Executor:** curse (area)
- **Tooltip:** While she is below, nothing grows. Those you curse feel the winter in their bones.
- **提示:** 她在冥府之时，万物不生。被诅咒者的骨头里都透着寒冬。
- **VFX:** A pomegranate shape splits over the area dropping pale-blue frost seeds; frost rims on victims.

## 3. Reservations — auras and heralds

Reservations reserve a % of maximum mana while toggled on (Core B: `src/data/skills/reservations.js`). Herald icons are `herald_<id>.jpg`.

### `bronze` — Herald of Bronze · 青铜先驱

*herald* · herald, physical · req. level 8 · reserves 25% · **refine**

- **Mechanic:** Enemies you kill detonate for 12% of their maximum life as physical damage in radius 110. While active: 10% increased physical damage.
- **Tooltip:** Enemies you kill burst apart, wounding those beside them with 12% of their life.
- **提示:** 你击杀的敌人会爆裂，以其 12% 生命伤害周围的敌人。
- **VFX:** Bronze shrapnel shards and dust burst; no glow.
- **Change:** Keep the mechanic; the id was renamed `gear` → `bronze` (save version 4). Icon regenerated as `herald_bronze.jpg`.

### `storm` — Herald of the Stolen Bolt · 窃雷先驱

*herald* · herald, lightning · req. level 8 · reserves 25% · **keep**

- **Mechanic:** Kills call down 3 lightning strikes on enemies within 300 (base scales with level); 30% chance to shock. While active: 10% increased lightning damage.
- **Tooltip:** Kills call down three lightning strikes on nearby enemies.
- **提示:** 击杀时向附近敌人降下三道闪电。
- **VFX:** Three thick ink-outlined white-violet bolts, flat dust bursts.

### `cinder` — Herald of the Pyre · 火葬先驱

*herald* · herald, fire · req. level 8 · reserves 25% · **keep**

- **Mechanic:** Kills release a fire wave (radius 160) that ignites. +15% chance to ignite. While active: 10% increased fire damage.
- **Tooltip:** Kills release a wave of fire that Ignites nearby enemies.
- **提示:** 击杀时释放一圈火浪，点燃附近敌人。
- **VFX:** Flat orange ring of flame tongues rolling outward.

### `rime` — Herald of Boreas · 北风先驱

*herald* · herald, cold · req. level 14 · reserves 25% · **new**

- **Mechanic:** Killing a chilled or frozen enemy shatters it, dealing cold damage (base scales with level) in radius 130 and chilling. While active: 10% increased cold damage.
- **Tooltip:** Enemies that die cold shatter into shards that freeze their neighbours.
- **提示:** 在冰冷中死去的敌人碎裂成冰片，冻结周围的敌人。
- **VFX:** Enemy silhouette cracks into flat ice chunks that scatter.

### `ferryman` — Herald of the Ferryman · 摆渡人先驱

*herald* · herald, styx · req. level 18 · reserves 25% · **new**

- **Mechanic:** Kills leave an obol that spreads 60% of the dead enemy's remaining styx DoTs to up to 3 enemies within 220. While active: 10% increased styx damage and +10% styx DoT multiplier.
- **Tooltip:** Every soul pays the fare. What rotted in the dead is passed to the living.
- **提示:** 每个灵魂都要付船资。死者身上的腐朽传给活人。
- **VFX:** A small coin pops from the corpse and three teal tendrils whip to neighbours.

### `aresBanner` — Banner of Ares · 阿瑞斯战旗

*aura* · aura, area · req. level 12 · reserves 35% · **keep**

- **Mechanic:** You and allies within 520: 16% increased damage, 6% increased skill speed.
- **Tooltip:** You and your allies nearby deal more damage and act faster.
- **提示:** 你与附近友军造成更多伤害，动作更快。
- **VFX:** A small red banner shape above the hero, a faint ink ring on the ground at radius.

### `aegisHymn` — Hymn of the Aegis · 神盾颂歌

*aura* · aura, area · req. level 12 · reserves 35% · **keep**

- **Mechanic:** You and allies within 520: +60 armour (scales with level) and 12% to elemental resistances.
- **Tooltip:** You and your allies nearby gain Armour and Elemental Resistances.
- **提示:** 你与附近友军获得护甲与元素抗性。
- **VFX:** Gorgon-faced shield shape above the hero; flat bronze ring on the ground.

### `talaria` — Talaria · 飞翼凉鞋

*aura* · aura, area · req. level 16 · reserves 35% · **new**

- **Mechanic:** You and allies within 520: 12% increased attack, cast and movement speed.
- **Tooltip:** The messenger's winged sandals: you and your allies move and strike faster.
- **提示:** 信使的飞翼凉鞋：你与友军移动与出手更快。
- **VFX:** Small wing shapes on the hero's heels; light wind streaks.

### `hestiaHearth` — Hearth of Hestia · 赫斯提亚之炉

*aura* · aura, area · req. level 20 · reserves 35% · **new**

- **Mechanic:** You and allies within 520: +20% to fire, cold and lightning resistance, +2% to each maximum resistance, and 30% reduced duration of elemental ailments on you.
- **Tooltip:** Gather round the first fire: elements bite less, and burns, chills and shocks fade faster.
- **提示:** 围坐最初的炉火：元素伤害更轻，燃烧、冰冻与感电更快消退。
- **VFX:** A low hearth flame shape at the hero's feet; warm ink ring.

### `kastalia` — Spring of Kastalia · 卡斯塔利亚圣泉

*aura* · aura, area · req. level 4 · reserves 15% · **new**

- **Mechanic:** Reserves a flat 15% of mana. You and allies within 520 regenerate 2 mana per second (+0.4 per level).
- **Tooltip:** The poets' spring at Delphi: you and your allies regenerate mana.
- **提示:** 德尔斐的诗人之泉：你与友军回复法力。
- **VFX:** A few pale water droplets rising around the hero.

### `thunderAura` — Wrath of the Thunderer · 雷神之怒

*aura* · aura, area, lightning · req. level 22 · reserves 50% · **new**

- **Mechanic:** You and allies within 520 gain added lightning damage to attacks and spells (2–18 at level 1, scales with level) and 15% more lightning damage.
- **Tooltip:** The king of the gods lends his anger: you and your allies strike with added lightning.
- **提示:** 众神之王借出他的怒火：你与友军的攻击附带闪电。
- **VFX:** Small crackle marks on weapons every 1.5 s; no constant glow.

## 4. Supports

`fits`: tags = skill must have any of them (— = any skill); not = must have none; kinds = skill kind must be one of. Every support costs more (cost ×1.1–×2.0) or deals less somewhere. **NEW** in an effect marks a mechanic the executor framework does not have yet.

### form

| id | Name | 中文 | Lv | Fits | Effect | Trade-off | Status |
|---|---|---|---|---|---|---|---|
| `dragonsTeeth` | Dragon's Teeth | 龙牙播种 | 8 | tags: — · not: channel/movement/minion/trap/totem · kinds: attack/spell | Skill is thrown as a mine (limit 15, throw time 0.25 s); Detonate (T) fires them in sequence. 35% more damage, cost ×1.4. | Delayed, needs a detonation key press. | keep |
| `waysideHerm` | Wayside Herm | 路旁界碑 | 4 | tags: — · not: movement/minion/trap/channel · kinds: spell | A herm totem (max 1 + totem limit, 8 s) casts the spell at enemies. 35% less damage, 20% less cast speed, cost ×2.0 (paid once on placement). | Cannot cast it yourself. | keep |
| `gastraphetes` | Gastraphetes | 腹弓 | 4 | tags: projectile · not: movement/minion/trap · kinds: attack | A belly-bow totem looses the attack at enemies. 30% less damage, 20% less attack speed, cost ×2.0. | Cannot use it yourself. | keep |
| `deadfall` | Hunter's Deadfall | 猎人落阱 | 8 | tags: — · not: channel/movement/minion/trap/totem · kinds: attack/spell | Skill is thrown as a trap (limit 15, arm 0.5 s, 8 s); springs on enemy proximity (radius 60). 25% more damage, cost ×1.3. | Fires only where enemies walk. | keep |

### trigger

| id | Name | 中文 | Lv | Fits | Effect | Trade-off | Status |
|---|---|---|---|---|---|---|---|
| `kairos` | Kairos | 良机 | 18 | tags: — · not: minion/trap · kinds: attack | Link → spell. Crits with this attack cast the linked spell (cd 0.15 s). Host +20% crit chance, cost ×1.2; linked spell 20% less damage. | Linked spell cannot be cast by hand. | keep |
| `keres` | Flight of the Keres | 刻瑞斯之翔 | 12 | tags: — · not: minion/trap · kinds: attack/spell | Link → spell/curse. Kills cast the linked skill at the corpse (cd 0.25 s). Cost ×1.25; linked 10% less damage. | Needs kills to fire. | keep |
| `strophe` | Strophe | 诗节 | 24 | tags: channel | Link → spell/curse. While channelling, casts the linked skill every 0.35 s. Cost ×1.3; linked 15% less damage. | Only while standing and channelling. | keep |
| `nemesisDue` | Nemesis' Due | 涅墨西斯之债 | 16 | tags: — · not: channel/movement · kinds: spell/guard/warcry/curse | Casts itself after you take 28 (+4 per level) damage (cd 0.25 s). 25% less damage, level capped at 70% of yours. | No manual cast; weak damage. | keep |
| `lastLibation` | Last Libation | 最后的奠酒 | 20 | tags: — · not: channel/movement · kinds: spell/curse | Cast free when you die. 80% more damage, 40% increased area. | Only on death. | keep |

### repeat

| id | Name | 中文 | Lv | Fits | Effect | Trade-off | Status |
|---|---|---|---|---|---|---|---|
| `antiphon` | Antiphon | 应和 | 20 | tags: spell · not: channel/minion/trap/mine/totem/curse · kinds: spell | Spell repeats once. 10% more cast speed, 15% less damage, cost ×1.4. | You stand through the repeat. | keep |
| `hundredHands` | Hundred Hands | 百臂 | 20 | tags: melee · not: channel/movement · kinds: attack | Attack repeats twice; 20% more attack speed, 25% less damage, 2nd +22% / 3rd +44%. Cost ×1.4. | Cannot be cut short. | keep |
| `sealedPithos` | Sealed Pithos | 封口陶瓮 | 26 | tags: spell · not: channel/minion/trap/mine/totem/curse · kinds: spell | Gain a seal every 0.9 s unused (max 3); casting repeats once per seal at 60% damage. 10% less damage, cost ×1.35. | Burst, not sustained. | keep |

### projectile

| id | Name | 中文 | Lv | Fits | Effect | Trade-off | Status |
|---|---|---|---|---|---|---|---|
| `multishot` | Multishot | 多重射击 | 4 | tags: projectile/chain | +2 projectiles, 22% less damage, cost ×1.3. | Less single-target. | keep |
| `hailOfShafts` | Hail of Shafts | 箭雨如雹 | 24 | tags: projectile/chain | +4 projectiles, 35% less damage, cost ×1.5. | Much less per projectile. | keep |
| `chain` | Chain | 连锁 | 10 | tags: projectile/chain | Chain +2, 12% less damage, cost ×1.2. | — | keep |
| `pierce` | Pierce | 穿透 | 1 | tags: projectile | Pierce +3, 8% more damage, cost ×1.1. | Gentle; low cost. | keep |
| `hydraFork` | Hydra's Fork | 九头蛇之岔 | 12 | tags: projectile · not: minion | Projectiles fork in two on first hit. 10% less damage, cost ×1.2. | — | keep |
| `massedRanks` | Massed Ranks | 齐射阵列 | 14 | tags: projectile · not: chain | +2 projectiles fired in parallel lines (spacing 30) instead of a fan, 25% less damage, cost ×1.3. NEW grants.parallel. | Narrow cover, but shotguns big targets. | new |
| `heavyShaft` | Heavy Shaft | 重矢 | 6 | tags: projectile | 30% less projectile speed, 25% more projectile damage, +30% knockback, cost ×1.15. | Slow projectiles. | new |
| `closeQuarters` | Close Quarters | 抵近射击 | 8 | tags: projectile · kinds: attack/spell | Projectile damage up to 30% more at point-blank, falling to 20% less at 600 range. Cost ×1.1. NEW moreByDistance. | Punishes range. | new |
| `nostos` | Nostos | 归乡 | 16 | tags: projectile · not: chain/minion/totem | Projectiles return to you after reaching max range, hitting again. 15% less damage, cost ×1.25. NEW grants.returning. | Less forward range. | new |

### area

| id | Name | 中文 | Lv | Fits | Effect | Trade-off | Status |
|---|---|---|---|---|---|---|---|
| `magnify` | Magnify | 扩域 | 6 | tags: area/chain | 45% increased area, cost ×1.2. | — | keep |
| `tightTolerance` | Focus | 聚焦 | 14 | tags: area | 30% less area, 35% more area damage, cost ×1.15. | Smaller area. | keep |
| `scythingSweep` | Scything Sweep | 镰扫 | 8 | tags: melee · kinds: attack/minion | Single-target melee hits splash 60% damage to enemies beside the target (radius 60). 15% less damage, cost ×1.25. | — | keep |
| `briareos` | Arms of Briareos | 布里阿瑞俄斯之臂 | 12 | tags: strike · not: channel | Strikes hit 2 additional targets within 100. 20% less damage, cost ×1.3. NEW grants.extraTargets. | Less per target. | new |
| `echo` | Echo | 回响 | 12 | tags: slam · not: channel/movement | Slams repeat as an aftershock at the same spot 0.4 s later for 60% damage. 10% less damage, cost ×1.3. | Delayed second hit. | refine |

### speed

| id | Name | 中文 | Lv | Fits | Effect | Trade-off | Status |
|---|---|---|---|---|---|---|---|
| `swift` | Swift | 迅捷 | 1 | tags: — | 30% increased skill speed, 20% increased projectile speed, cost ×1.15. | Low value later. | keep |
| `pyrrhicStep` | Pyrrhic Step | 皮洛士战步 | 16 | tags: attack | 20% more attack speed, cost ×1.15. | — | keep |
| `quickTongue` | Quick Tongue | 快舌 | 16 | tags: spell | 20% more cast speed, cost ×1.15. | — | keep |

### damage

| id | Name | 中文 | Lv | Fits | Effect | Trade-off | Status |
|---|---|---|---|---|---|---|---|
| `overpressure` | Hubris | 傲慢 | 18 | tags: — | 35% more damage, cost ×1.5. | Expensive. | keep |
| `sophrosyne` | Sophrosyne | 节制 | 10 | tags: spell | 30% more spell damage, −100% increased critical strike chance (crit chance scaled to base). Cost ×1.3. | Crits all but gone. | new |
| `cyclopeanForce` | Cyclopean Might | 独眼巨力 | 14 | tags: physical · kinds: attack/spell | 40% more physical damage; the skill deals no fire, cold, lightning or styx damage. Cost ×1.3. | Physical only. | new |

### cost

| id | Name | 中文 | Lv | Fits | Effect | Trade-off | Status |
|---|---|---|---|---|---|---|---|
| `bloodLibation` | Blood Libation | 血祭奠 | 20 | tags: — | Costs life instead of mana; 12% more damage, cost ×1.3. | Spends life. | keep |
| `mastersTouch` | Master's Touch | 宗师之手 | 30 | tags: — | +2 skill levels, cost ×1.35. | Expensive. | keep |
| `museBreath` | Breath of the Muses | 缪斯之息 | 14 | tags: — · kinds: attack/spell | Cost ×0.75 (cheaper); +1 Inspiration per use (max 5): 5% more damage per stack, lost after 3 s idle. NEW counter. | Rewards constant casting only. | new |
| `nousSurge` | Surge of Nous | 心智涌流 | 22 | tags: spell | After spending 15% of max mana on this spell, gain Surge for 4 s: 10% more spell damage, 10% more cast speed, 30% increased mana regeneration. Cost ×1.2. | Needs mana churn. | new |

### element

| id | Name | 中文 | Lv | Fits | Effect | Trade-off | Status |
|---|---|---|---|---|---|---|---|
| `emberOffering` | Ember Offering | 余烬献礼 | 4 | tags: — · kinds: attack/spell | Added fire 5 (+5 per level band), cost ×1.2. | — | keep |
| `boreasBreath` | Boreas' Breath | 北风之息 | 4 | tags: — · kinds: attack/spell | Added cold 4 (+4.5 per band), cost ×1.2. | — | keep |
| `keraunosShard` | Keraunos Shard | 雷霆碎片 | 4 | tags: — · kinds: attack/spell | Added lightning 5 (+5.5 per band), cost ×1.2. | — | keep |
| `stygianDraught` | Stygian Draught | 冥河之饮 | 22 | tags: — · kinds: attack/spell | Added styx 4 (+4 per band), cost ×1.3. | — | keep |
| `combustion` | Firebrand | 火印 | 1 | tags: — · kinds: attack/spell | 25% phys gained as fire, +40% ignite chance, cost ×1.15. | — | keep |
| `stormcall` | Stormcall | 唤雷 | 1 | tags: — · kinds: attack/spell | 25% phys gained as lightning, +40% shock chance, cost ×1.15. | — | keep |
| `rimeTemper` | Rime-Tempered | 霜淬 | 6 | tags: — · kinds: attack/spell | 25% phys gained as cold, +20% chill effect, cost ×1.15. | — | new |
| `lethe` | Waters of Lethe | 忘川之水 | 10 | tags: — · kinds: attack/spell | 25% phys gained as styx, cost ×1.2. | — | keep |
| `ichor` | Ichor of the Gods | 神之灵液 | 18 | tags: fire/cold/lightning | 35% more elemental damage; cannot inflict ignite, chill, freeze or shock. Cost ×1.3. | No elemental ailments. | new |

### melee

| id | Name | 中文 | Lv | Fits | Effect | Trade-off | Status |
|---|---|---|---|---|---|---|---|
| `heavySwing` | Heavy Swing | 重挥 | 4 | tags: melee | 30% more melee damage, +50% knockback, 10% reduced speed, cost ×1.1. | Slower. | keep |
| `ramrod` | Battering Ram | 攻城槌 | 6 | tags: melee | Melee hits grant Fortify for 4 s (20% less hit damage taken), +60% knockback, 10% more damage; cost ×1.2. NEW fortify. | — | refine |
| `chargeCoupling` | Momentum | 冲势 | 10 | tags: melee/movement | 12% more damage, 15% increased area; movement skills: 50% increased cooldown recovery. Cost ×1.1. | — | keep |
| `atropos` | Atropos' Shears | 阿特洛波斯之剪 | 12 | tags: melee · kinds: attack | Every third hit with the skill deals 80% more damage and stuns 0.4 s; the other hits deal 10% less. Cost ×1.2. | Bursty. | new |
| `antaeus` | Embrace of Antaeus | 安泰俄斯之握 | 9 | tags: melee · kinds: attack | Up to 25% more damage against enemies within 60 (falling to 0 at 160); +15% damage for 2 s after a movement skill. Cost ×1.2. | Must stay close. | new |

### condition

| id | Name | 中文 | Lv | Fits | Effect | Trade-off | Status |
|---|---|---|---|---|---|---|---|
| `rollingThunder` | Rampage | 狂暴 | 14 | tags: — | 5% more damage per recent kill (max 8), cost ×1.15. | Weak on bosses. | keep |
| `desperation` | Desperation | 绝境 | 22 | tags: — | 5% more damage per 10% missing life (max 8); 1% leech at low life. Cost ×1.1. | Rewards danger. | keep |
| `unbowed` | Unbroken Pride | 未屈之傲 | 16 | tags: — · kinds: attack/spell | 35% more damage while on full life (Aegis/shield does not count); cost ×1.2. | Lost the moment you are hit. | new |
| `wardensBane` | Titan's Bane | 泰坦克星 | 26 | tags: — | 30% more damage vs rare/unique, 15% more vs full-life enemies; cost ×1.15. | Narrow. | keep |
| `finisher` | Finisher | 终结 | 18 | tags: — | Culls enemies below 12% life; 15% more damage vs low life. Cost ×1.15. | — | keep |

### crit

| id | Name | 中文 | Lv | Fits | Effect | Trade-off | Status |
|---|---|---|---|---|---|---|---|
| `lynkeus` | Eye of Lynkeus | 林叩斯之眼 | 8 | tags: — · kinds: attack/spell | +1.5% base critical strike chance, 80% increased critical strike chance; cost ×1.2. | — | new |
| `achillesHeel` | Achilles' Heel | 阿喀琉斯之踵 | 15 | tags: — · kinds: attack/spell | +60% critical strike multiplier; cost ×1.2. | Needs crit chance. | new |
| `delphicInsight` | Delphic Insight | 德尔斐灵视 | 18 | tags: — · kinds: attack/spell | Critical strikes grant an Insight charge (crit chance); 5% more damage per Insight charge. Cost ×1.2. | — | new |

### charge

| id | Name | 中文 | Lv | Fits | Effect | Trade-off | Status |
|---|---|---|---|---|---|---|---|
| `lyssa` | Frenzy of Lyssa | 吕萨之狂 | 12 | tags: — · kinds: attack/spell | Kills (25% chance on hit vs rare/unique) grant a Fury charge; 4% more damage per Fury charge. Cost ×1.2. | — | new |

### ailment

| id | Name | 中文 | Lv | Fits | Effect | Trade-off | Status |
|---|---|---|---|---|---|---|---|
| `stoke` | Stoke | 添柴 | 12 | tags: — | 35% more damage vs burning; ignited enemies have −10% fire resistance; +20% ignite damage. Cost ×1.15. | — | refine |
| `discharge` | Discharge | 泄电 | 12 | tags: — | 30% more damage vs shocked, +15% shock effect, cost ×1.15. | — | keep |
| `frostbite` | Frostbite | 冻伤 | 6 | tags: cold | 30% more cold damage vs chilled enemies, +20% chill effect, 10% more freeze duration. Cost ×1.15. | — | refine |
| `barbedBronze` | Barbed Bronze | 倒刺青铜 | 4 | tags: attack | +40% chance to bleed, 15% more bleed damage; cost ×1.15. | — | new |
| `aconite` | Aconite | 乌头 | 6 | tags: — · kinds: attack/spell | +40% chance to poison, 15% more poison damage; cost ×1.15. | — | new |
| `nessosBlood` | Blood of Nessos | 涅索斯之血 | 16 | tags: — · kinds: attack/spell | 50% more damage over time, 25% less hit damage; cost ×1.3. | Weak hits. | new |
| `tantalos` | Curse of Tantalos | 坦塔罗斯之咒 | 20 | tags: — · kinds: attack/spell | 30% increased duration and 20% increased effect of all ailments the skill inflicts; cost ×1.25. | — | new |

### duration

| id | Name | 中文 | Lv | Fits | Effect | Trade-off | Status |
|---|---|---|---|---|---|---|---|
| `slowBurn` | Slow Burn | 慢燃 | 6 | tags: duration | 50% increased duration, 10% more damage, cost ×1.15. | — | keep |
| `flashCycle` | Flash Cycle | 速燃 | 10 | tags: duration | 35% reduced duration of skill effects and ailments, 28% more damage over time and duration damage. Cost ×1.1. | Shorter uptime. | refine |

### sustain

| id | Name | 中文 | Lv | Fits | Effect | Trade-off | Status |
|---|---|---|---|---|---|---|---|
| `siphon` | Siphon | 虹吸 | 8 | tags: — | 2% of damage leeched as life, +2 life on kill; cost ×1.1. | — | keep |

### channel

| id | Name | 中文 | Lv | Fits | Effect | Trade-off | Status |
|---|---|---|---|---|---|---|---|
| `pressureFeed` | Fervour | 热忱 | 8 | tags: channel | 22% more speed, +15% more damage after 1 s channelling, cost ×1.25. | — | keep |

### minion

| id | Name | 中文 | Lv | Fits | Effect | Trade-off | Status |
|---|---|---|---|---|---|---|---|
| `nekyia` | Nekyia | 招魂 | 14 | tags: minion | Minions deal 30% more damage, cost ×1.3. | — | keep |
| `earthbornVigour` | Earthborn Vigour | 地生活力 | 8 | tags: minion/totem | Minions and totems have 40% more life and regenerate 2% life per second; cost ×1.2. | No damage. | new |
| `furiesLash` | Lash of the Furies | 复仇女神之鞭 | 12 | tags: minion | Minions have 25% more attack, cast and movement speed; cost ×1.2. | — | new |
| `maenadFrenzy` | Maenad Frenzy | 迈那得斯狂热 | 20 | tags: minion | Minions deal 20% more damage, are aggressive (charge targets) and when they kill you gain 5% attack/cast speed for 4 s (max 15%). Cost ×1.3. | Minions over-extend. | new |
| `restlessShades` | Restless Shades | 不安亡灵 | 18 | tags: — · not: minion · kinds: attack/spell | Hits with the skill have a 15% chance to raise a shade for 8 s (max 8) that flies at enemies and casts small styx bolts. Cost ×1.25. | Random. | new |
| `overstock` | Muster | 集结 | 12 | tags: minion/totem/trap/mine | 6% more damage per active minion (max 6) / totem, 4% per active mine or trap (max 8); cost ×1.2. | — | refine |

### placed

| id | Name | 中文 | Lv | Fits | Effect | Trade-off | Status |
|---|---|---|---|---|---|---|---|
| `hairTrigger` | Vigilance | 警觉 | 8 | tags: trap/mine/totem | 25% increased trap/mine throwing speed and totem placement speed, 20% increased trigger radius, 10% more damage; cost ×1.15. | — | refine |
| `scatterSeed` | Broadcast Sowing | 撒播 | 15 | tags: trap/mine | Throw 3 traps or mines at once in a spread (radius 80); 25% less damage; cost ×1.4. NEW grants.placeCount. | Less per device. | new |
| `fieldOfHerms` | Field of Herms | 界碑之林 | 18 | tags: totem | +1 maximum totem for this skill; 20% less damage; cost ×1.3. | Less per totem. | new |

### Support tooltips

| id | English | 中文 |
|---|---|---|
| `dragonsTeeth` | The skill is sown as a mine. Detonate sets them off one after another. | 技能改为埋设地雷，引爆键依次引爆。 |
| `waysideHerm` | A herm casts the spell for you until it falls or fades. | 一座界碑替你施放法术，直到它倒下或消散。 |
| `gastraphetes` | A belly-bow on a post looses the attack for you. | 立在桩上的腹弓替你发动攻击。 |
| `deadfall` | The skill is thrown as a trap that springs on the first enemy near it. | 技能改为投掷陷阱，敌人靠近时触发。 |
| `kairos` | This attack's Critical Strikes cast the linked spell. | 此攻击暴击时施放链接的法术。 |
| `keres` | Kills with this skill cast the linked spell where the enemy fell. | 此技能击杀敌人时，在其倒下处施放链接的法术。 |
| `strophe` | While you channel this skill it casts the linked spell over and over. | 持续引导此技能时，反复施放链接的法术。 |
| `nemesisDue` | The skill casts itself once you have taken enough damage. | 承受足够伤害后，技能自动施放。 |
| `lastLibation` | The skill is cast, free, at the moment you die. | 你死亡的瞬间，免费施放此技能。 |
| `antiphon` | The spell answers itself: each cast is repeated once. | 法术自我应和：每次施放重复一次。 |
| `hundredHands` | The attack repeats twice more, each blow harder than the last. | 攻击额外重复两次，一击比一击更重。 |
| `sealedPithos` | The spell gathers seals while unused; casting breaks them, repeating the spell. | 法术闲置时积累封印，施放时破封并重复施放。 |
| `multishot` | Fire two extra projectiles. | 额外发射两个投射物。 |
| `hailOfShafts` | Fire four extra projectiles. | 额外发射四个投射物。 |
| `chain` | Projectiles and arcs chain to two more enemies. | 投射物与电弧额外连锁两次。 |
| `pierce` | Projectiles pass through three more enemies. | 投射物额外穿透三名敌人。 |
| `hydraFork` | Projectiles split in two behind the first enemy they strike. | 投射物命中首个敌人后分叉为二。 |
| `massedRanks` | Projectiles fly side by side in a rank instead of spreading out. | 投射物并排成列飞行，而非扇形散开。 |
| `heavyShaft` | Weighted projectiles fly slower but hit much harder. | 加重的投射物飞得更慢，但打得更狠。 |
| `closeQuarters` | Projectiles hit far harder up close and weaker far away. | 投射物近距离伤害大增，远距离伤害降低。 |
| `nostos` | Every projectile makes the long voyage home, striking again on the way back. | 每个投射物都踏上归途，在返回时再次命中。 |
| `magnify` | The skill covers a much larger area. | 技能的作用范围大幅扩大。 |
| `tightTolerance` | Concentrate the skill into a smaller area that hits much harder. | 将技能收束于更小的范围，伤害大增。 |
| `scythingSweep` | Melee hits also strike enemies beside the victim. | 近战击中时溅射到目标身旁的敌人。 |
| `briareos` | Your strikes reach two more enemies, as if you had arms to spare. | 你的打击额外命中两名敌人，仿佛多出几条手臂。 |
| `echo` | The ground answers your slam with an aftershock. | 大地以余震回应你的重击。 |
| `swift` | Use the skill faster. | 更快地使用技能。 |
| `pyrrhicStep` | Attack faster, to the rhythm of the war-dance. | 随战舞节奏更快地攻击。 |
| `quickTongue` | Cast faster. | 更快地施法。 |
| `overpressure` | Pay much more for much more damage. | 付出更高代价换取更高伤害。 |
| `bloodLibation` | The skill costs life instead of mana, and hits harder for it. | 技能改为消耗生命，伤害因此提高。 |
| `mastersTouch` | The skill acts as if two levels higher. | 技能等级视为提高两级。 |
| `museBreath` | The Muses lend breath: the skill is cheaper and grows stronger the more you use it. | 缪斯借你气息：技能更便宜，越用越强。 |
| `nousSurge` | Spend enough mana and the mind floods: you cast faster and harder for a moment. | 消耗足够法力后心智涌流：短时间内施法更快更强。 |
| `emberOffering` | Adds fire damage. | 附加火焰伤害。 |
| `boreasBreath` | Adds cold damage. | 附加冰霜伤害。 |
| `keraunosShard` | Adds lightning damage. | 附加闪电伤害。 |
| `stygianDraught` | Adds styx damage. | 附加冥蚀伤害。 |
| `combustion` | Physical damage carries fire and Ignites. | 物理伤害附带火焰并点燃。 |
| `stormcall` | Physical damage carries lightning and Shocks. | 物理伤害附带闪电并感电。 |
| `rimeTemper` | Physical damage carries cold and Chills harder. | 物理伤害附带冰霜并加强冰缓。 |
| `lethe` | Physical damage carries styx. | 物理伤害附带冥蚀。 |
| `ichor` | Pure divine blood: elemental damage grows but no longer burns, chills or shocks. | 纯粹的神血：元素伤害提高，但不再造成燃烧、冰缓或感电。 |
| `sophrosyne` | Measure in all things: steadier, stronger spells that almost never crit. | 凡事有度：法术更稳更强，但几乎不再暴击。 |
| `cyclopeanForce` | Raw strength of the wall-builders: much more physical damage, nothing else. | 筑墙巨人的蛮力：物理伤害大增，别无他物。 |
| `heavySwing` | Slower, heavier blows that throw enemies back. | 更慢更沉的打击，将敌人击飞。 |
| `ramrod` | Every blow braces you like a ram's head: hitting grants Fortify. | 每次打击都如攻城槌般稳固：命中获得坚固。 |
| `chargeCoupling` | Keep moving: more damage and quicker movement skills. | 保持移动：伤害更高，位移技能冷却更快。 |
| `atropos` | Every third cut is the one that ends the thread. | 每第三刀便是剪断命运之线的一刀。 |
| `antaeus` | Fight chest to chest, as the wrestler who drew strength from the earth. | 如从大地汲取力量的摔跤手一般贴身缠斗。 |
| `rollingThunder` | Grows stronger with each recent kill. | 每次近期击杀都使它更强。 |
| `desperation` | The closer to death, the harder you hit. | 越接近死亡，打得越狠。 |
| `unbowed` | Untouched, you strike like a god. One scratch and the spell is broken. | 毫发无伤时你出手如神；一道划伤便破了咒。 |
| `wardensBane` | Hits harder against the mighty. | 对强敌伤害更高。 |
| `finisher` | Kills enemies outright when they fall low enough. | 敌人生命足够低时直接斩杀。 |
| `lynkeus` | The sharpest eye of the Argonauts: far more Critical Strikes. | 阿尔戈英雄中最锐利的眼睛：暴击更频繁。 |
| `achillesHeel` | Find the one weak spot: Critical Strikes hit much harder. | 找到唯一的弱点：暴击伤害大增。 |
| `delphicInsight` | Every Critical Strike is a vision: gain Insight charges. | 每次暴击都是一次神启：获得灵视球。 |
| `lyssa` | The spirit of mad rage rides the skill: kills grant Fury. | 狂怒之灵附着于技能：击杀获得狂怒球。 |
| `stoke` | Feed the fire: burning enemies take more from everything. | 添柴加火：燃烧中的敌人受到更多伤害。 |
| `discharge` | Hits harder against shocked enemies. | 对感电敌人伤害更高。 |
| `frostbite` | Cold bites deeper into what is already chilled. | 寒冷深深咬入已被冰缓的敌人。 |
| `barbedBronze` | Barbed edges: hits make enemies bleed. | 倒刺刃口：击中使敌人流血。 |
| `aconite` | Hekate's poison: hits Poison. | 赫卡忒之毒：击中使敌人中毒。 |
| `nessosBlood` | The centaur's poisoned blood: damage over time is far stronger, hits weaker. | 半人马的毒血：持续伤害大增，击中伤害降低。 |
| `tantalos` | Suffering that never ends: ailments last longer and bite harder. | 永无止境的折磨：异常状态持续更久、效果更强。 |
| `slowBurn` | The skill lasts much longer. | 技能持续时间大幅延长。 |
| `flashCycle` | Everything burns out faster, and hotter. | 一切都燃得更快、更炽烈。 |
| `siphon` | Drink the life of what you strike. | 汲取被击者的生命。 |
| `pressureFeed` | The longer you channel, the harder it hits. | 引导越久，伤害越高。 |
| `nekyia` | Feed the dead blood from the pit: minions hit much harder. | 以坑中之血喂养亡者：仆从伤害大增。 |
| `earthbornVigour` | What the earth bears, it sustains: tougher minions and totems. | 大地孕育之物，大地亦护持之：仆从与图腾更加坚韧。 |
| `furiesLash` | Drive the dead with the scourge: minions move and strike faster. | 以鞭驱策亡者：仆从移动与攻击更快。 |
| `maenadFrenzy` | Your dead tear into the enemy like the god's wild women, and their joy feeds yours. | 你的亡者如酒神狂女般撕扯敌人，它们的狂喜也滋养着你。 |
| `restlessShades` | Every blow risks waking the dead: they rise and fight for you a while. | 每次打击都可能唤醒亡者，它们起身为你作战片刻。 |
| `overstock` | More allies on the field means more damage for each of them. | 场上的同伴越多，每个同伴伤害越高。 |
| `hairTrigger` | Traps, mines and totems go down faster and react sooner. | 陷阱、地雷与图腾布置更快、反应更灵敏。 |
| `scatterSeed` | Scatter them like seed: three at a time. | 如撒种般抛出：一次三枚。 |
| `fieldOfHerms` | Raise one more totem of this kind. | 此技能可多立一座图腾。 |

## 5. Build sheets

Main skill + five supports in priority order (sockets: 2 at level 1, +1 at 8, 18, 30, 45). Utility = the other four slots plus reservations.

### Hoplite

| Build | Main | Supports | Utility / reservations | Variant | Defence | Tree archetypes | Ascendancy |
|---|---|---|---|---|---|---|---|
| Shield Wall | `shieldBash` | ramrod, atropos, heavySwing, briareos, overpressure | marathonCharge, lionSkin, stentorCry, aegisHymn, bronze | lionSkin + nemesisDue (auto guard) | armour + block + Fortify | shield/block, armour, strike, life | spartiate |
| Earthshaker | `earthshaker` | echo, tightTolerance, heavySwing, cyclopeanForce, overpressure | tremor, leap, stentorCry, aresBanner, bronze | Tremor (cone) as clear, Earthshaker for bosses | armour + life regen | slam, area, armour, life | titanblood |
| Sown Host | `spartoi` | nekyia, furiesLash, earthbornVigour, maenadFrenzy, overstock | phalanx, gegenes, funeralPyre, evilEye, aresBanner | Funeral Pyre + keres on spearThrust for corpse chains | armour + minion meat-shield + Phalanx wall | minion, armour, aura/reservation | spartiate |
| Bleeding Phalanx | `harpeCut` | barbedBronze, nessosBlood, tantalos, briareos, scythingSweep | marathonCharge, stygianVow, lionSkin, stentorCry, aresBanner | Hundred Hands version for bosses | armour + leech | strike, bleed/DoT, armour | myrmidon |

### Huntress

| Build | Main | Supports | Utility / reservations | Variant | Defence | Tree archetypes | Ascendancy |
|---|---|---|---|---|---|---|---|
| Thousand Arrows | `splitShot` | multishot, hydraFork, pierce, combustion, lynkeus | piercingArrow, arrowRain, snare, talaria, storm | thunderArrow swap for chain clear | evasion + move speed | bow, projectile, evasion, crit | amazon |
| Plague Archer | `plagueArrows` | nessosBlood, tantalos, aconite, flashCycle, magnify | miasma, feint, evilEye, ferryman, talaria | plagueArrows on gastraphetes as a herm for stand-still bosses | evasion + aegis hybrid | bow, styx DoT, evasion | stalker |
| Pyre Volley | `fuseArrow` | emberOffering, stoke, magnify, hailOfShafts, overpressure | arrowRain, phlegethonWall, niobeCurse, cinder, aresBanner | fuseArrow on gastraphetes (two totems via fieldOfHerms) | evasion + life | bow, fire, area, totem | sunpiercer |
| Trapper and Pack | `snare` | scatterSeed, hairTrigger, barbedBronze, magnify, overstock | erisApple, houndCall, oxybeles, evilEye, bronze | erisApple + dragonsTeeth chain for bosses | evasion + hounds tank | trap/mine, minion, evasion | stalker |

### Mystes

| Build | Main | Supports | Utility / reservations | Variant | Defence | Tree archetypes | Ascendancy |
|---|---|---|---|---|---|---|---|
| Thief of Fire | `prometheanFire` | multishot, emberOffering, stoke, quickTongue, overpressure | phlegethonWall, niobeCurse, helmOfHades, hestiaHearth, cinder | prometheanFire on waysideHerm for bosses | aegis + mana | fire, spell, aegis, mana | pyrphoros |
| Chain Storm | `stolenSpark` | chain, keraunosShard, discharge, lynkeus, achillesHeel | thunderOmen, niobeCurse, helmOfHades, thunderAura, storm | Kairos: kerykeionBolt crits cast stolenSpark (wand crit build) | aegis + evasion | lightning, spell, crit, aegis | pythia |
| Winter Needle | `khioneNeedle` | pierce, multishot, frostbite, sealedPithos, quickTongue | demeterGrief, persephoneWinter, helmOfHades, kastalia, rime | demeterGrief with antiphon as the detonator | aegis + freeze control | cold, spell, aegis | pythia |
| Hecate's Ruin | `crossroads` | flashCycle, nessosBlood, magnify, slowBurn, stygianDraught | miasma, stygianVow, helmOfHades, ferryman, kastalia | crossroads via keres off miasma kills | aegis + styx res | styx DoT, curse, aegis | hekatean |

### Agonist

| Build | Main | Supports | Utility / reservations | Variant | Defence | Tree archetypes | Ascendancy |
|---|---|---|---|---|---|---|---|
| Pankratiast | `pankration` | briareos, atropos, antaeus, stormcall, pyrrhicStep | feint, leap, warPaean, aresBanner, bronze | hundredHands on pankration for single target | evasion + life + Fury | strike, unarmed, evasion, charges | pankratiast |
| Thunder Fist | `boltStrike` | multishot, keraunosShard, discharge, lynkeus, pyrrhicStep | feint, stentorCry, thunderAura, storm, lionSkin | Kairos: boltStrike crits cast thunderOmen | evasion + armour hybrid | strike, lightning, crit | argonaut |
| Bronze Feathers | `stymphalianFeathers` | tightTolerance, cyclopeanForce, lynkeus, quickTongue, overpressure | leap, warPaean, lionSkin, aresBanner, bronze | feathers via strophe on kouretes (spin while blades orbit) | armour + life | spell, physical, area, armour | laureate |
| Kouretes Whirl | `kouretes` | pressureFeed, heavySwing, combustion, siphon, tightTolerance | strophe → demeterGrief, leap, warPaean, frenzySong, aresBanner | strophe linked to a nova while spinning | leech + armour | channel, melee, life | laureate |

### Rhapsode

| Build | Main | Supports | Utility / reservations | Variant | Defence | Tree archetypes | Ascendancy |
|---|---|---|---|---|---|---|---|
| Siren Dissonance | `dissonance` | pressureFeed, boreasBreath, frostbite, magnify, strophe | persephoneWinter, hyperboreanMist, helmOfHades, kastalia, rime | strophe → hyperboreanMist while channelling | aegis + chill control | cold, channel, aegis | sirenvoice |
| Choir of the Dead | `shadeChorus` | nekyia, furiesLash, multishot, earthbornVigour, maenadFrenzy | houndCall, spartoi, dirge, evilEye, aresBanner | restlessShades on dirge adds a second wave of shades | aegis + minions | minion, aura/reservation, aegis | orphic |
| Kiss and Contagion | `thanatosKiss` | nessosBlood, flashCycle, tantalos, quickTongue, stygianDraught | miasma, dirge, stygianVow, ferryman, kastalia | miasma on keres from thanatosKiss kills | aegis + life recovery from the kiss | styx DoT, spell, aegis | bacchant |
| Hyperborean Creep | `hyperboreanMist` | slowBurn, frostbite, magnify, flashCycle, boreasBreath | persephoneWinter, demeterGrief, helmOfHades, hestiaHearth, rime | hyperboreanMist with dragonsTeeth for a mine-layer | aegis + freeze | cold, DoT, mine | sirenvoice |

### Hierophant

| Build | Main | Supports | Utility / reservations | Variant | Defence | Tree archetypes | Ascendancy |
|---|---|---|---|---|---|---|---|
| Censer Bearer | `censer` | pressureFeed, emberOffering, stoke, siphon, strophe | burntOffering, phlegethonWall, lionSkin, aresBanner, cinder | strophe → burntOffering under you while spinning | armour + life regen | channel, fire, life, armour | hecatomb |
| Hecatomb Pyres | `funeralPyre` | magnify, stoke, emberOffering, quickTongue, overpressure | spartoi, sacrificialBlade, miasma, cinder, aresBanner | funeralPyre linked by keres on sacrificialBlade | life + regen | fire, corpse/minion, life | hecatomb |
| Venom Priest | `hydraVenom` | aconite, nessosBlood, tantalos, magnify, pyrrhicStep | miasma, stygianVow, evilEye, ferryman, lionSkin | hydraVenom thrown as a trap (deadfall + scatterSeed) | armour + styx res | poison, styx DoT, armour | oathkeeper |
| Altar of Herms | `hearthHerm` | fieldOfHerms, emberOffering, stoke, earthbornVigour, slowBurn | burntOffering, phlegethonWall, niobeCurse, hestiaHearth, cinder | hearthHerm with nemesisDue fire nova behind it | armour + totems as blockers | totem, fire, armour | nemesis |

Overlap: every class shares at least one archetype with two others — bow (Huntress, Agonist via Kairos), minions (Hoplite, Rhapsode, Hierophant), styx DoT (Mystes, Rhapsode, Hierophant, Huntress), cold (Mystes, Rhapsode), totems (Huntress, Hierophant), strikes (Hoplite, Agonist), channel (Rhapsode, Agonist, Hierophant).

## 6. Changes to existing content (flags)

- `spearThrust` (Dory Thrust): Drop the `projectile` tag (it made projectile supports fit a melee thrust); execute as a melee line, add strike tag and the 3rd-hit knockback.
- `shieldBash` (Aspis Bash): Require a shield, add stun and the shield-armour scaling so the shield archetype has a reason to exist.
- `phalanx` (Phalanx of the Fallen): Make it the "animated shields" archetype (projectile-blocking wall) instead of a second ranged shade, which overlapped Chorus of Shades.
- `earthshaker` (Earthshaker): Becomes the earthquake archetype: remove the 4 s cooldown, add the delayed 150% aftershock.
- `piercingArrow` (Starpiercer): Add the distance scaling from the design brief so it is the long-range sniper, distinct from Split Shot.
- `snare` (Bronze Snare): Kind is an attack-like native trap (not weapon-scaled, uses base). Add immobilise and guaranteed bleed so it is the bear-trap archetype. Drop the legacy `construct` tag.
- `houndCall` (Call the Pack): Two hounds per cast, a cap of 6 and a shorter cooldown, so it is the hound-pack archetype.
- `crossroads` (Crossroads): Become a pure styx ground-DoT (wither stacker) rather than a falling-fire rain; removes overlap with Burnt Offering.
- `prophecy` (Fulfilment): Meteor archetype: no cooldown, longer cast, bigger hit and a burning-ground tail.
- `pankration` (Pankration): Multi-target strike archetype: hits 2 extra targets and gets the 5th-hit uppercut.
- `leap` (Long Jump): Add the `attack`/`slam` tags (it is a weapon hit) so slam supports fit.
- `warPaean` (War Paean): Warcry gains its taunt and per-enemy duration, so warcries are a defensive tool not only a buff.
- `shadeChorus` (Chorus of Shades): Two per cast and cap 4 — this is the ranged "shades" minion archetype.
- `frenzySong` (Dithyramb): Tie into Fury charges so it feeds the charge system.
- `sacrificialBlade` (Sacrificial Cut): Add the Offering on kill from the design brief so it plays differently from Aspis Bash.
- `burntOffering` (Burnt Offering): Damage per second on the ground instead of repeated falling hits (burning-ground archetype); remove the 2 s cooldown.
- `stygianVow` (Stygian Vow): Becomes the mark-for-death mark from the design brief. The old self buff (25% more damage, take 10% more) is retired; that trade-off already lives in the Hubris support and the keystones. Kind changes guard → curse; Lion Skin is the new guard skill.
- `bronze` (Herald of Bronze): Keep the mechanic; the id was renamed `gear` → `bronze` (save version 4). Icon `herald_bronze.jpg`.
- `echo` (Echo): Was a generic repeat on projectile/area/chain skills, redundant with Antiphon and Multistrike. Becomes the aftershock support for slams (keeps id).
- `ramrod` (Battering Ram): Was a knockback support duplicating Heavy Swing; now carries the Fortify mechanic the spec asks for.
- `stoke` (Stoke): Adds the "combustion" mechanic (−fire res on ignited) so a separate combustion support is not needed.
- `frostbite` (Frostbite): Becomes the hypothermia-like "more vs chilled" support instead of incCold + vs-low-life.
- `flashCycle` (Flash Cycle): Applies to ailment durations too, so it is the swift-affliction support.
- `overstock` (Muster): Retag from legacy `construct` to minion/totem/trap/mine.
- `hairTrigger` (Vigilance): Retag from `construct`; define throwing speed and trigger radius.
- Legacy tag `construct` (on snare, phalanx, houndCall, shadeChorus and the supports Muster/Vigilance) should be removed; supports gate on minion/totem/trap/mine instead.
- Herald id `gear` was a leftover from the old setting; it is now `bronze` (save version 4, icon `herald_bronze.jpg`).
- Required levels of existing skills differ from the values Core B put in `src/data/skills/active/*` (e.g. earthshaker 16→12, houndCall 14→8, shadeChorus 18→12, burntOffering 14→8, stygianVow 28→16, evilEye 10→6, frenzySong 24→20): the roster spreads each class’s three-plus builds across levels 1–20 so every class has its second build online by Act I. Class starting loadouts are granted regardless of reqLevel.
- `Swift` (generic speed) overlaps Pyrrhic Step / Quick Tongue; keep it as the level-1 option but its value falls off later — fine as a starter.
- `Hubris` (overpressure) and `Master's Touch` are pure multipliers with no gate; keep, but they are the default 5th/6th link of every build, so balance cost multipliers there first.
