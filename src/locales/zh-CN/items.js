// 简体中文: slots, weapon classes, defence families, rarities, rare-name words, currency and
// uniques. Base names and affix words live in ./itemBases.js and ./itemAffixes.js and are merged
// in here, so this file owns every item string (see tests/i18nContent.test.js).
//
// Composed names are rebuilt by src/systems/names.js: a magic item reads suffix + prefix + base
// with no spaces ("守护之" + "坚固的" + "青铜胸甲"), a rare name is its two words joined ("狰狞" + "纺锤").
// Rare-name words live under the "item-name|" context so they cannot collide with other strings.
import bases from './itemBases.js';
import affixes from './itemAffixes.js';
import uniques from './itemUniques.js';

export default {
  ...bases,
  ...affixes,
  ...uniques,

  // ── 部位 ──
  'weapon': '武器',
  'offhand': '副手',
  'helm': '头盔',
  'body': '胸甲',
  'gloves': '手套',
  'boots': '鞋子',
  'belt': '腰带',
  'ring': '戒指',
  'ring1': '戒指',
  'ring2': '戒指',
  'amulet': '护身符',

  // ── 武器类别与副手种类 ──
  'class|spear': '矛',
  'class|sword': '剑',
  'class|axe': '斧',
  'class|mace': '锤',
  'class|dagger': '匕首',
  'class|wand': '短杖',
  'class|sceptre': '权杖',
  'class|bow': '弓',
  'class|staff': '长杖',
  'class|spear2h': '双手矛',
  'class|axe2h': '双手斧',
  'class|mace2h': '双手锤',
  'class|shield': '盾牌',
  'class|quiver': '箭袋',
  'class|focus': '法器',

  // ── 防御类型 ──
  'family|ar': '护甲',
  'family|ev': '闪避',
  'family|ae': '神盾',
  'family|ar_ev': '护甲/闪避',
  'family|ar_ae': '护甲/神盾',
  'family|ev_ae': '闪避/神盾',

  // ── 稀有度与词缀类型 ──
  'normal': '普通',
  'magic': '魔法',
  'rare': '稀有',
  'unique': '传奇',
  'prefix': '前缀',
  'suffix': '后缀',

  // ── 组合名（见 src/systems/names.js）──
  'item-name|magic': '{suffix}{prefix}{base}',
  'item-name|rare': '{a}{b}',

  // ── 稀有物品名：前词 ──
  'item-name|Grim': '狰狞',
  'item-name|Bronze': '青铜',
  'item-name|Hollow': '空洞',
  'item-name|Storm': '风暴',
  'item-name|Cinder': '余烬',
  'item-name|Iron': '黑铁',
  'item-name|Dread': '惊怖',
  'item-name|Gilded': '鎏金',
  'item-name|Ash': '灰烬',
  'item-name|Ember': '炽烬',
  'item-name|Styx': '冥河',
  'item-name|Wrath': '神怒',

  // ── 稀有物品名：后词 ──
  'item-name|Spindle': '纺锤',
  'item-name|Maw': '巨口',
  'item-name|Coil': '蛇盘',
  'item-name|Ward': '守御',
  'item-name|Thorn': '荆棘',
  'item-name|Oath': '誓约',
  'item-name|Clasp': '扣环',
  'item-name|Shell': '甲壳',
  'item-name|Gyre': '涡旋',
  'item-name|Brand': '烙印',
  'item-name|Fang': '獠牙',
  'item-name|Whorl': '螺纹',

  // ── 通货 ──
  'Castalian Spring Water': '卡斯塔利亚泉水',
  'Golden Laurel': '金桂冠',
  "Tyche's Knucklebone": '堤喀之骰',
  'Ambrosia': '仙馔',
  'Draught of Lethe': '忘川之饮',
  'Scale of Themis': '忒弥斯天平',
  'Promethean Ember': '普罗米修斯余烬',
  'Tear of Asclepius': '阿斯克勒庇俄斯之泪',
  'Tear of Hephaestus': '赫菲斯托斯之泪',
  'Tear of Boreas': '玻瑞阿斯之泪',
  'Tear of Zeus': '宙斯之泪',
  'Tear of Ares': '阿瑞斯之泪',
  'Tear of Hermes': '赫尔墨斯之泪',
  'Tear of Hecate': '赫卡忒之泪',
  'Tear of Athena': '雅典娜之泪',
  "Archon's Seal": '执政官之印',
  "Ephor's Seal": '监察官之印',
  'Phial of the Styx': '冥河药瓶',
  'Asphodel Seed': '日光兰种子',
  'Rite Tithe': '祭仪什一',
  'Sand of Kronos': '克洛诺斯之砂',
  'Rift Sliver': '裂隙薄片',
  'Chthonic Ichor': '冥土灵液',
  "Victor's Obol": '胜者的奥波勒斯',
  'Relic Dust': '遗物之尘',
  'Spore Oil': '孢子油',
  'Tempers a normal item into a magic one with one or two modifiers.': '将一件普通物品淬炼为魔法物品，带有一到两条词缀。',
  'Crowns a magic item as rare, keeping its modifiers and adding one more.': '将一件魔法物品加冕为稀有物品，保留原有词缀并再添一条。',
  'Rerolls every modifier on a magic or rare item.': '重掷一件魔法或稀有物品上的全部词缀。',
  'Adds a random modifier to a magic or rare item with an open slot.': '为一件尚有空位的魔法或稀有物品添加一条随机词缀。',
  'Strips every modifier, returning the item to normal.': '洗去全部词缀，使物品变回普通。',
  'Weighs anew the values of every modifier within its tier.': '在各自的阶位之内，重新称量每条词缀的数值。',
  'Kindles a normal item straight into a rare one.': '将一件普通物品直接点燃为稀有物品。',
  'Remakes a normal or rare item as rare, with a strong maximum Life modifier guaranteed.': '将一件普通或稀有物品重铸为稀有物品，必定带有一条强力的最大生命词缀。',
  'Remakes a normal or rare item as rare, with a strong Fire Resistance modifier guaranteed.': '将一件普通或稀有物品重铸为稀有物品，必定带有一条强力的火焰抗性词缀。',
  'Remakes a normal or rare item as rare, with a strong Cold Resistance modifier guaranteed.': '将一件普通或稀有物品重铸为稀有物品，必定带有一条强力的冰霜抗性词缀。',
  'Remakes a normal or rare item as rare, with a strong Lightning Resistance modifier guaranteed.': '将一件普通或稀有物品重铸为稀有物品，必定带有一条强力的闪电抗性词缀。',
  'Remakes a normal or rare item as rare, with a strong Physical Damage modifier guaranteed.': '将一件普通或稀有物品重铸为稀有物品，必定带有一条强力的物理伤害词缀。',
  'Remakes a normal or rare item as rare, with a strong speed modifier guaranteed.': '将一件普通或稀有物品重铸为稀有物品，必定带有一条强力的速度词缀。',
  'Remakes a normal or rare item as rare, with a strong spell modifier guaranteed.': '将一件普通或稀有物品重铸为稀有物品，必定带有一条强力的法术词缀。',
  'Remakes a normal or rare item as rare, with a strong defence modifier guaranteed.': '将一件普通或稀有物品重铸为稀有物品，必定带有一条强力的防御词缀。',
  'Seals the prefixes of a rare item: they survive every reroll and strip. Takes a suffix slot, and is spent by the next craft that rerolls or strips.': '封印一件稀有物品的前缀：它们不受任何重掷与洗除影响。占用一个后缀位，并在下一次重掷或洗除时耗尽。',
  'Seals the suffixes of a rare item: they survive every reroll and strip. Takes a prefix slot, and is spent by the next craft that rerolls or strips.': '封印一件稀有物品的后缀：它们不受任何重掷与洗除影响。占用一个前缀位，并在下一次重掷或洗除时耗尽。',
  'Dips an item in the Styx. Something powerful may happen, or it may be ruined. Either way, it can never be changed again.': '将物品浸入冥河。也许会发生强大的变化，也许会就此毁掉。无论如何，它都再也无法改变。',
  'Unlearns one allocated passive skill point.': '遗忘一个已分配的天赋点。',
  'Sacrifices one random modifier. Every modifier that remains is raised to the top of its tier.': '献祭一条随机词缀。余下的每条词缀都提升至其阶位的最高值。',
  'Freezes one random modifier. A frozen modifier survives every later craft. One per item.': '冻结一条随机词缀。被冻结的词缀不受此后任何工艺影响。每件物品限一条。',
  'Tears out one random modifier and pulls a different one of the same kind through in its place.': '撕去一条随机词缀，再从裂隙中扯出另一条同类词缀填补其位。',
  'Raises the weakest modifier by one tier, even beyond what the item level allows.': '将最弱的一条词缀提升一阶，甚至可以超出物品等级的许可。',
  'Adds a modifier of the best tier the item level allows to an open slot.': '在一个空位上添加一条词缀，其阶位为物品等级所允许的最高阶。',
  'Unearths a normal item as a rare with at least four modifiers.': '将一件普通物品发掘为稀有物品，至少带有四条词缀。',
  'Overgrows the suffixes: every suffix is rerolled while prefixes are left untouched.': '后缀疯长：重掷每一条后缀，前缀保持不变。',
};
