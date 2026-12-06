// 简体中文: game — text produced by game logic: toasts, floating words, refusal reasons,
// crafting results, encounter labels and the words generated names are built from.
// Keys are the English source strings. Data names ({name}, {zone}…) arrive already translated.

const combat = {
  'LEVEL {n}': '等级 {n}',
  'Level {n} — passive point gained [P]': '等级 {n} — 获得天赋点 [P]',
  'Dodge': '闪避',
  'ENRAGED': '狂怒',
  'PHASE {n}': '第 {n} 阶段',
  'Not enough life': '生命不足',
  'Not enough mana': '魔力不足',
  'Equipped {item}': '已装备 {item}',
  'Inventory full': '背包已满',
  'Inventory full — open [C] to scrap or stash items': '背包已满 — 按 [C] 拆解或存放物品',
  '{name} ×{count}': '{name} ×{count}',
};

const progress = {
  '{zone} — level {level}': '{zone} — 等级 {level}',
  '{zone} · Thread {tier}': '{zone} · 命运之线 {tier}',
  'The Loom  [F]': '织机  [F]',
  'Thread of Fate · {tier}': '命运之线 · {tier}',
  '{name} falls. The way onward opens.': '{name}倒下了。前路已开。',
  'The throne stands empty. Athena leaves you the Loom of the Moirai — and three threads.': '王座空悬。雅典娜将摩伊赖织机留给了你 — 还有三根命运之线。',
  '{shard} found ({n}/4) — {name} stirs.': '寻得{shard}（{n}/4）— {name}蠢蠢欲动。',
  'Thread walked to its end. The way back to the Loom opens.': '命运之线已走到尽头。返回织机的路开启了。',
  'Khaos closes. For one breath the world is whole — and the Loom is already weaving again.': '卡俄斯闭合了。世界完整了一息 — 而织机已再度开始编织。',
  '{name} is undone — a Token of the First Things is yours. ({n}/4 tokens)': '{name}已被抹消 — 一枚太初信物归你所有。（信物 {n}/4）',
  '{name} is undone. ({n}/4 tokens)': '{name}已被抹消。（信物 {n}/4）',
  'Ascendancy point earned ({n} unspent) — press P': '获得升华点（{n} 点未用）— 按 P',
  'Ascendancy point earned — press P to choose your path': '获得升华点 — 按 P 选择你的道路',
};

const refusals = {
  'The Loom is not yours yet': '织机尚不属于你',
  'You have not reached that place': '你尚未抵达那里',
  'No such thread': '没有这根命运之线',
  'Three threads of that tier are needed': '需要三根同阶的命运之线',
  'All four tokens are needed': '需要集齐四枚信物',
  'Four shards are needed': '需要四枚碎片',
  'Not part of your ascendancy': '不属于你的升华',
  'Already allocated': '已经分配',
  'Requires the previous node': '需要先分配前置节点',
  'Only one capstone may be taken': '只能选取一个顶点节点',
  'Needs {n} point': '需要 {n} 点',
  'Needs {n} points': '需要 {n} 点',
};

const inventory = {
  'Nothing there.': '那里空无一物。',
  'Your bag is full.': '背包已满。',
  'No such stash tab.': '没有这个仓库页。',
  'Stash tab {tab} is full.': '仓库页 {tab} 已满。',
  'You have no {name}.': '你没有{name}。',
  'such currency': '这种通货',
  'Nothing to scrap.': '没有可拆解的物品。',
  'That is not a {slot}.': '那不是{slot}。',
  'It cannot go there.': '它不能放在那里。',
  'Those two cannot swap places.': '这两件无法互换位置。',
  ', ': '、',
  'Picking up everything.': '拾取所有物品。',
  '{rarity} or better': '{rarity}及以上',
  'no {slots}': '不含{slots}',
  'likely upgrades only': '仅可能的提升',
  'Picking up: {parts}. Uniques and currency always.': '拾取：{parts}。传奇与通货始终拾取。',
};

const crafting = {
  'That is not a crafting currency.': '那不是工艺通货。',
  'There is no item to work on.': '没有可加工的物品。',
  'Unique items resist every craft.': '传奇物品抗拒一切工艺。',
  'Only magic or rare items can be worked this way.': '只有魔法或稀有物品可以这样加工。',
  'Only a normal item can be tempered.': '只有普通物品可以淬火。',
  'Tempered into a magic item.': '已淬炼为魔法物品。',
  'Only a magic item can be crowned.': '只有魔法物品可以加冕。',
  'Crowned as a rare item.': '已加冕为稀有物品。',
  'Every modifier on this item is frozen.': '此物品的词缀均已冻结。',
  'Every modifier rerolled.': '所有词缀已重铸。',
  'This item has no open modifier slot.': '此物品没有空余的词缀位。',
  'A modifier was bestowed.': '已赋予一条词缀。',
  'There is nothing to strip from this item.': '此物品没有可剥离之物。',
  'Only a frozen modifier remains.': '只剩一条冻结的词缀。',
  'Stripped to its frozen modifier.': '已剥离至仅余冻结词缀。',
  'Stripped bare.': '已剥离殆尽。',
  'Values weighed anew.': '数值已重新称量。',
  'The rite needs at least two modifiers: one to give, one to keep.': '仪式至少需要两条词缀：一条献出，一条留存。',
  'A frozen modifier cannot be sacrificed.': '冻结的词缀无法献祭。',
  'Sacrificed "{name}"; the rest are perfected.': '献祭了「{name}」；其余词缀臻于完美。',
  'This item already holds a frozen modifier.': '此物品已有一条冻结的词缀。',
  '"{name}" is frozen in place.': '「{name}」已被冻结。',
  'No modifier here can be exchanged.': '此处没有可置换的词缀。',
  '"{from}" became "{to}".': '「{from}」化为「{to}」。',
  'Every modifier is already at its best tier.': '所有词缀均已达最高阶。',
  '"{name}" rose to tier {tier}.': '「{name}」升至 {tier} 阶。',
  'A top-tier modifier was earned.': '赢得一条顶阶词缀。',
  'Only a normal item can be unearthed.': '只有普通物品可以发掘。',
  'Unearthed as a rare item.': '已发掘为稀有物品。',
  'This item has no suffix to overgrow.': '此物品没有可滋长的后缀。',
  'The suffixes were overgrown.': '后缀已疯长一新。',
};

const leagues = {
  '{name} — broken by your fall.': '{name} — 因你倒下而破灭。',
  '{name} — abandoned.': '{name} — 已被放弃。',
  'cache': '秘藏',
  // Ember Rite
  '{name} — the ring seals. What dies here will rise.': '{name} — 火环闭合。死于此地者必将再起。',
  '{name} — no ash was offered. The altar goes cold.': '{name} — 无灰可献。祭坛冷却了。',
  'The ashes stir…': '灰烬在蠢动…',
  '{name} complete — the altar pays its tithe.': '{name}完成 — 祭坛付清了什一之贡。',
  '{name} — the embers gutter out.': '{name} — 余烬熄灭了。',
  'Ash banked: {n}': '积灰：{n}',
  'Ash {n} · {time}': '灰烬 {n} · {time}',
  'Risen left: {n}': '剩余再起者：{n}',
  'Risen {n} · {time}': '再起者 {n} · {time}',
  'ash': '灰烬',
  // Stasis
  '{name} — time stops. Break the statues free before it resumes!': '{name} — 时间静止。趁它恢复之前击碎石像！',
  '{name} — the hour passes and nothing stirs.': '{name} — 时辰已过，万物未动。',
  'Time resumes — {n} freed. Finish them!': '时间恢复 — 已解放 {n} 个。了结它们！',
  '{name} — {slain} of {total} claimed from the stopped hour.': '{name} — 从静止的时辰中夺得 {slain}/{total}。',
  'FREED': '解放',
  'Freed {n}/{total}': '已解放 {n}/{total}',
  '{time} · freed {n}/{total}': '{time} · 已解放 {n}/{total}',
  'Slain {n}/{total}': '已斩杀 {n}/{total}',
  '{alive} left · {time}': '余 {alive} · {time}',
  // Rift
  '{name} — the floor comes apart. Kill to hold it open!': '{name} — 地面崩裂。以杀戮撑开裂隙！',
  '{name} — the tear closes on nothing.': '{name} — 裂口空空闭合。',
  '{name} snaps shut — {kills} dragged out of the seam.': '{name}骤然闭合 — 从裂缝中拖出 {kills} 个。',
  '{time} · {kills} slain': '{time} · 已斩 {kills}',
  '{kills} slain · closes in {time}': '已斩 {kills} · {time} 后闭合',
  // Undercroft
  '{name} — the floor splits. Follow the seam to the pit!': '{name} — 地面开裂。沿裂缝前往深坑！',
  'The seam ends in a pit. Its guardians climb out.': '裂缝尽头是一处深坑。守卫正从坑中爬出。',
  '{name} — the seam grinds shut without you.': '{name} — 裂缝在你身后磨合闭拢。',
  '{name} — the pit coffer cracks open.': '{name} — 坑底宝箱应声而开。',
  '{name} — the pit swallows its coffer.': '{name} — 深坑吞没了宝箱。',
  'Closing in {time} — keep up!': '{time} 后闭合 — 跟上！',
  'Choked — thin the swarm': '受阻 — 清剿虫群',
  'To the pit: {pct}%': '距深坑：{pct}%',
  'Pit guardians: {n}': '深坑守卫：{n}',
  'Sealed — slay the pit guardians': '封印中 — 斩杀深坑守卫',
  'Sealed — {n} guardians · {time}': '封印中 — 守卫 {n} · {time}',
  '[F] Open the pit coffer': '[F] 开启坑底宝箱',
  'Open the pit coffer': '开启坑底宝箱',
  // Gauntlet
  'WAVE {n}': '第 {n} 波',
  '{name} conquered — every wave broken.': '{name}已征服 — 每一波皆被击溃。',
  '{name} — you claim the pot after {n} wave.': '{name} — 你在第 {n} 波后取走了彩池。',
  '{name} — you claim the pot after {n} waves.': '{name} — 你在第 {n} 波后取走了彩池。',
  '{name} — you left the circle. The pot is forfeit.': '{name} — 你离开了圆阵。彩池作废。',
  '{name} — the sand ran out. The pot is forfeit.': '{name} — 沙已漏尽。彩池作废。',
  '{name} — hold the circle. Leave mid-wave and lose it all.': '{name} — 守住圆阵。中途离开则满盘皆输。',
  'Wave {n} broken. [F] to stake it on the next — or walk out with the pot.': '第 {n} 波已破。按 [F] 押注下一波 — 或带着彩池离开。',
  'Wave {n}/{max} · {alive} left · {time}': '第 {n}/{max} 波 · 余 {alive} · {time}',
  'Wave {n}/{max} · {alive} left': '第 {n}/{max} 波 · 余 {alive}',
  'Return to the circle! {time}': '回到圆阵！{time}',
  '[F] Wave {next} — or step out to claim {n}/{max} · {time}': '[F] 第 {next} 波 — 或走出圆阵领取 {n}/{max} · {time}',
  'Pot {n}/{max} — [F] continue or walk out': '彩池 {n}/{max} — [F] 继续，或离开',
  // Demolition
  '{name} — the dust settles over the caches.': '{name} — 尘埃掩没了秘藏。',
  '{name} — {opened} of {total} caches salvaged.': '{name} — 抢出 {opened}/{total} 处秘藏。',
  '{name} — the first pyre catches. Stand clear of the bursts!': '{name} — 第一座火堆已燃。远离爆燃！',
  'The line is spent. Salvage the caches before they crumble.': '火线已尽。赶在秘藏崩塌前将其抢出。',
  '[F] Pry open': '[F] 撬开',
  '[F] Pry open · {time}': '[F] 撬开 · {time}',
  'Pyres {n}/{total}': '火堆 {n}/{total}',
  'Caches {n}/{total} · {time}': '秘藏 {n}/{total} · {time}',
  // Contagion
  '{name} — the rot is coming. Guard the urn; [F] on a pad lights a brazier.': '{name} — 腐朽将至。守住陶瓮；在基座上按 [F] 点燃火盆。',
  '{name} — the urn is shattered.': '{name} — 陶瓮碎了。',
  '{name} — the urn drinks its fill with {hp}% of its clay intact.': '{name} — 陶瓮饮足，陶身尚存 {hp}%。',
  'BRAZIER LIT': '火盆已燃',
  '[F] Light brazier ({cost} oil)': '[F] 点燃火盆（{cost} 灯油）',
  'Need {cost} oil': '需要 {cost} 灯油',
  'Urn {hp}% · {time}': '陶瓮 {hp}% · {time}',
  'Oil {oil} · Urn {hp}%': '灯油 {oil} · 陶瓮 {hp}%',
  '+{n} oil': '+{n} 灯油',
};

// ---- generated names (see src/systems/names.js) ----------------------------
// Words are keyed "<context>|<English word>" so they never collide with ordinary strings.
const words = (context, map) => Object.fromEntries(Object.keys(map).map(k => [`${context}|${k}`, map[k]]));

const itemNames = {
  // rare items are two words run together: 冥河 + 獠牙
  'item-name|rare': ({ a, b }) => `${a}${b}`,
  // magic items read suffix, prefix, base: 迅捷之 + 坚固的 + 青铜胸甲
  'item-name|magic': ({ prefix, base, suffix }) => `${suffix}${prefix}${base}`,
  ...words('item-name', {
    Grim: '狞恶', Bronze: '青铜', Hollow: '空寂', Storm: '风暴', Cinder: '余烬', Iron: '黑铁',
    Dread: '骇惧', Gilded: '鎏金', Ash: '灰烬', Ember: '炽烬', Styx: '冥河', Wrath: '神怒',
    Spindle: '纺锤', Maw: '巨口', Coil: '盘环', Ward: '守御', Thorn: '棘刺', Oath: '誓约',
    Clasp: '扣环', Shell: '甲壳', Gyre: '涡旋', Brand: '烙印', Fang: '獠牙', Whorl: '螺纹',
  }),
};
// Base and affix names are data: their translations live in items.js (prefixes end in 的 and
// suffixes in 之, so both sit in front of the base).

const monsterNames = {
  // rare monsters are two parts run together: 风暴 + 之心
  'monster-name|rare': ({ a, b }) => `${a}${b}`,
  ...words('monster-name', {
    Oath: '誓约', Ash: '灰烬', Bronze: '青铜', Hollow: '空洞', Grave: '坟墓', Storm: '风暴',
    Blood: '鲜血', Dread: '恐惧', Night: '暗夜', Gold: '黄金',
    breaker: '破碎者', maw: '之口', fang: '之牙', eater: '吞噬者', caller: '召唤者',
    heart: '之心', claw: '之爪', reaver: '掠夺者', bound: '缚者', singer: '歌者',
  }),
};

export default { ...combat, ...progress, ...refusals, ...inventory, ...crafting, ...leagues, ...itemNames, ...monsterNames };
