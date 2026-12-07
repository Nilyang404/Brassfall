# Items (v0.4)

Where item content lives, the contracts other systems read, and how to add more. Numbers follow
a 1–40 item-level scale (bases and best tiers are all reachable by level 40; `MAX_ILVL` is 100).

## Slots and equip rules

- Item slots (`ITEM_SLOTS`): weapon, offhand, helm, body, gloves, boots, belt, ring, amulet.
- Equipment slots (`EQUIP_SLOTS`): the same with `ring1` / `ring2`.
- `src/systems/equipRules.js`:
  - A two-handed weapon blocks the offhand, except that a bow takes a quiver.
  - A quiver goes only with a bow, or with no weapon.
  - `canEquipInto(equip, slot, item)` checks a move.
  - `settleOffhand({inv, equip})` moves a clashing offhand to the bag. It returns `null` when the bag is full.
  - `sanitizeEquip(equip)` drops a clashing offhand when a save loads.

## Bases — `src/data/items/{weapons,armours,jewellery,bases}.js`

Schema:
`{ name, slot, drop, tags[], imp: {stat: value}, cls?, fam?, hands?, dmg?, aps?, crit?, def? }`.

- Names are unique across all bases. Items store `base` as the base name.
- Weapons: 12 classes in `WEAPON_CLASSES`. `spear2h`, `axe2h` and `mace2h` share their family's icon and filter class (`WEAPON_FAMILY`). Each class has four drop bands, at 1, 11, 21 and 31.
- Armour pieces: defence family `fam`:
  - pure families are `ar`, `ev` and `ae`, dropping at 1, 11, 22 and 33;
  - hybrids are `ar_ev`, `ar_ae` and `ev_ae`, dropping at 6, 18 and 30.
  - `def` holds the base armour, evasion and aegis values.
- Offhands: shields (block plus a defence), quivers and foci.
- Belts, rings and amulets carry implicits only.
- Tags drive affix weights. Each base is tagged with its slot, its class or family, and `default`. Where they apply, a base also carries:
  - `weapon` / `armourPiece` / `jewellery` / `offhand`;
  - `onehand` / `twohand`;
  - `attackWeapon`, `melee`, `ranged` or `caster`.
- `itemIconKey(item)` returns the weapon class, the offhand kind or the slot. `ICON_KEYS` lists them all.

### Weapon bundle (`src/systems/itemStats.js`)

`weaponStats(item)` returns:

```
{ weaponClass, weaponFamily, hands, weaponDamage: {min, max},
  weaponAdded: { fire|cold|lightning|styx: {min, max} }, attackSpeed, baseCrit }
```

- The values already include the weapon's local affixes (`localIncPhys`, `localAdd*`, `localAttackSpeed`, `localCrit`).
- `equippedWeaponStats(equip)` falls back to `UNARMED`.
- `itemDefences(item)` returns `{armour, evasion, aegis, block}` after the local defence affixes.
- `itemMods(item)` returns `[implicit, defences, ...affix sources | unique mods]`. The unique mods are at index 2.

## Affixes — `src/data/items/affixes{Defence,Offence,Utility}.js`

Each family is built with `fam(key, type, name, weights, gates, worst[lo,hi], best[lo,hi], extra)`.

- **weights:** `{tag: weight}`. The first key, in written order, that is among the base's tags decides the weight. A weight of 0, or no matching key, excludes the family from that base.
- **gates:** item levels, worst tier first. Tier 1 is the best tier, and values interpolate between `worst` and `best`.
  - By default every tier weighs 1000. On ladders of four or more tiers, the best tier weighs 400 and the second best 700. A family can override this with `extra.tw`.
- **extra:**
  - `grants: [stat…]`: hybrid families give one value to several stats.
  - `tag`: a skill-scoped source.
  - `local: true`: the affix changes the item, never the sheet.
  - `dec`: decimal places for rolled values.
- Seals (`META_AFFIXES`) are meta affixes that take an opposite-type slot. While present, they protect their type from rerolls and strips. The next reroll or strip spends them.
- Caps: magic items hold 1 prefix and 1 suffix. Rare items hold 3 prefixes and 3 suffixes, and roll 3–6 affixes in total. A Styx over-cap outcome raises one cap by one.
- The engine lives in `src/systems/affixes.js`: `affixPool`, `rollAffix`, `rollAffixSet`, `rollTier` (`{upper}` keeps the better half), `limitsFor`, `weightFor` and `inferTier`/`clampToTier`.

## Rolling, names, sanitising

- `rollItem(ilvl, {rarity, slot, base, rarityBonus, rng})` (`src/systems/loot.js`):
  - Bases that drop within 15 levels below the item level are three times as likely.
  - Each affix rolls only in a tier its item level reaches.
- Magic names are built as prefix + base + suffix. Rare names use two word lists.
- `sanitizeItem` (`src/systems/itemSanitize.js`) is strict: one bad field rejects the whole item. It rejects:
  - an unknown base or unique, or a base whose slot does not match;
  - an unknown affix, or one the base can never roll;
  - duplicate affixes, or more affixes than the caps allow;
  - a seal on a non-rare item, or two seals;
  - two locked affixes;
  - a normal item with affixes, or a magic or rare item without them (unless corrupted).

  On items it keeps, it clamps values into their tier, recomputes the implicit and rebuilds the name.

## Uniques — `src/data/items/uniques{Gear,Trinkets}.js`

Schema:
`{ id, slot, base, name, mods, local?, flavor, league? }`.

- `mods` accepts any stat-source shape: flat, `{mods, tag}`, `{mods, cond}` or `{mods, per, max}`.
- `local` sets local weapon or defence stats on the base.
- `LEAGUE_UNIQUE_DEFS` (7) come only from encounters, through `rollLeagueUnique`.

### Rule flags (hooks)

A flag is a stat key with the value 1. `computeSheet` collects these keys into `sheet.flags`, as `{flagX: true}`. The English line for each flag is in `src/data/items/flags.js`.

| flag | owner to implement |
|---|---|
| flagTotemsCastLinked, flagTotemsTaunt | Core B (totem skills) |
| flagMinesChain, flagTrapsCluster | Core B (mine/trap forms) |
| flagCritsShock, flagCritsPoison, flagChillAlways | Core A (hit → ailment) |
| flagLeechToAegis, flagAegisCost | Core A (leech / cost) |
| flagMinionsExplode, flagMinionsLeech | Core B (minions) |
| flagEvadeSpells, flagBlockRechargesAegis | Core A (defence) |
| flagBleedExplode | Core A (on-kill) |
| flagCurseOnHit | Core B (curses) |
| flagChargesLinger | Core A (charges) |
| flagProjectilesReturn, flagArrowsFork | Core B (projectiles) |
| flagMeleeSplash | Core A (melee hit) |

## Currency — `src/data/currency.js`

| Kind | Ids |
|---|---|
| basic | castalia (normal → magic), laurel (magic → rare), knucklebone (reroll rare), ambrosia (add one), lethe (strip all to normal), themis (reroll values), promethean (normal → rare) |
| essence | tear* (8); each guarantees an upper-half tier of a listed family |
| meta | sealArchon, sealEphor (seals), styxPhial (corruption) |
| respec | `asphodel` (`RESPEC_CURRENCY`), which refunds one passive point; the passive tree consumes it |
| league | rite, stasis, rift, undercroft, gauntlet, demolition, contagion (ids unchanged) |

- `CURRENCY_RENAMES` maps the retired ids: `flux → castalia`, `gilding → laurel`, `catalyst → knucklebone`, `rivet → ambrosia`, `solvent → lethe`, `prism → themis`.
- Drops: `rollBasicCurrency(rng, level)` weighs each currency by `w` and skips any whose `minLevel` is above the zone level.
- The Styx dip (`styxPhial`) has five outcomes:

  | Outcome | Weight | Notes |
  |---|---|---|
  | nothing | 25 | |
  | implicit ×1.5 | 25 | |
  | one affix over the cap | 20 | |
  | reroll as rare | 15 | |
  | strip to normal | 15 | |

  Every outcome sets `corrupted: true`, and corrupted items refuse every later craft.

## Adding content

1. **Base:**
   - Add the base to the right data file, with a unique name and a `drop` level of 40 or less.
   - Add its zh name to `src/locales/zh-CN/itemBases.js`.
2. **Affix family:**
   - Add a `fam(...)` line with weights keyed by base tags.
   - Use existing stat keys that `STAT_TEXT` describes.
   - Add the name word to `src/locales/zh-CN/itemAffixes.js`. Prefixes end in 的 and suffixes in 之, and the words must not clash with other catalogs.
3. **Unique:**
   - Pick an existing base and set `mods` to at least two lines.
   - A new rule must be a `flag*` key added to `flags.js`, `textItems.js` and the zh `itemStats.js`, and must be listed in the table above.
4. **Checks:** `tests/itemsV4.test.js`, `tests/content.test.js` and `tests/i18nContent.test.js` check all of the above.
