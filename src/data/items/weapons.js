// Weapon bases. Every weapon class shares a speed, a base critical strike chance and an implicit
// stat; each base within a class is one drop tier with its own physical damage range.
// Numbers follow the shape of the reference ladders (damage roughly ×5 from the first base to
// the last) compressed onto our 1–40 level range.

/** Weapon classes. `hands` 2 blocks the offhand (a bow still takes a quiver). */
export const WEAPON_CLASSES = {
  spear: { hands: 1, aps: 1.45, crit: 6, imp: 'critMulti', tags: ['melee'] },
  sword: { hands: 1, aps: 1.5, crit: 5, imp: 'lifeOnHit', tags: ['melee'] },
  axe: { hands: 1, aps: 1.35, crit: 5, imp: 'bleedChance', tags: ['melee'] },
  mace: { hands: 1, aps: 1.3, crit: 5, imp: 'incArea', tags: ['melee'] },
  dagger: { hands: 1, aps: 1.5, crit: 6.5, imp: 'critChance', tags: ['melee'] },
  wand: { hands: 1, aps: 1.4, crit: 7, imp: 'incSpell', tags: ['ranged', 'caster'] },
  sceptre: { hands: 1, aps: 1.25, crit: 6, imp: 'incElemental', tags: ['melee', 'caster'] },
  bow: { hands: 2, aps: 1.4, crit: 5.5, imp: 'incProjSpeed', tags: ['ranged'] },
  staff: { hands: 2, aps: 1.2, crit: 6.5, imp: 'block', tags: ['melee', 'caster'] },
  spear2h: { hands: 2, aps: 1.3, crit: 6, imp: 'critMulti', tags: ['melee'] },
  axe2h: { hands: 2, aps: 1.2, crit: 5, imp: 'bleedChance', tags: ['melee'] },
  mace2h: { hands: 2, aps: 1.1, crit: 5, imp: 'incArea', tags: ['melee'] },
};

/** The class a two-handed variant belongs to for skill requirements and icons. */
export const WEAPON_FAMILY = { spear2h: 'spear', axe2h: 'axe', mace2h: 'mace' };

export const WEAPON_DROPS = [1, 11, 21, 31];

// [name, physical min, physical max, implicit value] per drop tier, worst first.
const TABLE = {
  spear: [['Ash Spear', 5, 11, 15], ['Bronze Dory', 10, 22, 20], ['Iron Dory', 16, 36, 25], ['Adamantine Dory', 22, 52, 30]],
  sword: [['Bronze Xiphos', 4, 10, 2], ['Iron Kopis', 9, 21, 3], ['Makhaira', 14, 34, 4], ['Harpe', 20, 48, 6]],
  axe: [['Bronze Pelekys', 6, 12, 10], ['Iron Pelekys', 12, 26, 12], ['Sagaris', 19, 41, 15], ['Amazon Sagaris', 27, 58, 18]],
  mace: [['Olive Club', 6, 13, 8], ['Bronze Mace', 13, 28, 10], ['Iron Mace', 21, 44, 12], ['Spiked Rhopalon', 29, 62, 15]],
  dagger: [['Flint Knife', 3, 11, 30], ['Bronze Dagger', 7, 23, 35], ['Iron Parazonium', 11, 37, 40], ['Obsidian Dirk', 15, 52, 50]],
  wand: [['Laurel Wand', 4, 8, 10], ['Bone Wand', 8, 16, 14], ['Ivory Wand', 13, 26, 18], ['Obsidian Wand', 18, 36, 22]],
  sceptre: [['Pyre Brand', 5, 10, 10], ['Storm Sceptre', 11, 20, 14], ['Gilded Sceptre', 17, 32, 18], ['Olympian Sceptre', 24, 45, 22]],
  bow: [["Shepherd's Bow", 5, 14, 10], ['Cretan Bow', 11, 30, 12], ['Scythian Bow', 17, 48, 15], ['Horned Bow', 24, 68, 20]],
  staff: [['Olive Staff', 8, 17, 15], ['Cypress Staff', 17, 36, 16], ["Augur's Staff", 27, 57, 17], ['Thyrsus', 38, 80, 18]],
  spear2h: [['Long Pike', 9, 21, 25], ['Sarissa', 19, 44, 30], ['Iron Sarissa', 30, 70, 35], ['Adamantine Sarissa', 42, 98, 40]],
  axe2h: [["Woodman's Axe", 11, 24, 20], ['Bronze Labrys', 23, 51, 24], ['Iron Labrys', 37, 81, 28], ['Knossian Labrys', 52, 114, 32]],
  mace2h: [['Oak Maul', 13, 26, 15], ['Bronze Maul', 27, 55, 20], ['Iron Maul', 43, 87, 25], ['Titan Maul', 60, 122, 30]],
};

function weaponTags(cls, def) {
  const tags = ['weapon', cls, def.hands === 2 ? 'twohand' : 'onehand', 'attackWeapon', ...def.tags];
  if (WEAPON_FAMILY[cls]) tags.push(WEAPON_FAMILY[cls]);
  return tags;
}

/** Weapon bases, flattened: { name, slot, cls, drop, hands, tags, wpn, imp }. */
export const WEAPON_BASES = Object.entries(TABLE).flatMap(([cls, rows]) => {
  const def = WEAPON_CLASSES[cls];
  return rows.map(([name, min, max, imp], i) => ({
    name, slot: 'weapon', cls, drop: WEAPON_DROPS[i], hands: def.hands, tags: weaponTags(cls, def),
    wpn: { min, max, aps: def.aps, crit: def.crit }, imp: { [def.imp]: imp },
  }));
});
