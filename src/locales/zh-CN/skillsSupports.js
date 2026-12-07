// 简体中文: supports added or refined with the v0.4 roster (names, descriptions, trade-offs).
// The default export is content (checked by tests/i18nContent.test.js with the skills catalog);
// `ui` holds the support tooltip's panel text (src/ui/skillBook.js).
export const ui = {
  'Fits: {tags}': '适用：{tags}',
  'Fits any skill': '适用于任意技能',
  'Cost ×{n}': '消耗 ×{n}',
  'Trade-off: {text}': '代价：{text}',
  'Triggers at most once every {n} s; all triggers share {max} casts per second': '至多每 {n} 秒触发一次；所有触发技能每秒共享 {max} 次施放',
};

export default {
  // ── trade-offs of supports kept from v0.3 ──
  'Less single-target.': '单体伤害降低。',
  'Much less per projectile.': '每个投射物的伤害大幅降低。',
  'Gentle; low cost.': '温和；消耗低。',
  'Smaller area.': '范围更小。',
  'Low value later.': '后期价值较低。',
  'Expensive.': '代价高昂。',
  'Spends life.': '消耗生命。',
  'Weak on bosses.': '对首领较弱。',
  'Narrow.': '适用面窄。',
  'Rewards danger.': '以身犯险方得回报。',
  'Slower.': '更慢。',
  'Shorter uptime.': '持续时间更短。',
  'Delayed, needs a detonation key press.': '有延迟，需要按键引爆。',
  'Cannot cast it yourself.': '你无法亲自施放。',
  'Cannot use it yourself.': '你无法亲自使用。',
  'Fires only where enemies walk.': '只在敌人经过处触发。',
  'Linked spell cannot be cast by hand.': '链接的法术无法手动施放。',
  'Needs kills to fire.': '需要击杀才能触发。',
  'Only while standing and channelling.': '仅在站定引导时生效。',
  'No manual cast; weak damage.': '无法手动施放；伤害较弱。',
  'Only on death.': '仅在死亡时触发。',
  'You stand through the repeat.': '重复期间你无法移动。',
  'Cannot be cut short.': '无法中途打断。',
  'Burst, not sustained.': '爆发而非持续。',
  // ── refined ──
  'Cold bites deeper into what is already chilled.': '寒冷深深咬入已被冰缓的敌人。',
  'Everything burns out faster, and hotter: skill effects and the ailments the skill inflicts are shorter, and it deals more damage.':
    '一切都燃得更快、更炽烈：技能效果与其造成的异常状态持续更短，伤害更高。',
  'More allies on the field means more damage for each of them.': '场上的同伴越多，每个同伴伤害越高。',
  'The ground answers your slam with an aftershock at the same spot 0.4 seconds later, for 60% of the damage.':
    '大地以余震回应你的重击：0.4 秒后在同一处再次震击，造成 60% 的伤害。',
  'Delayed second hit.': '第二击有延迟。',
  "Every blow braces you like a ram's head: hitting grants Fortify (20% less damage taken from hits) for 4 seconds.":
    '每次打击都如攻城槌般稳固：命中获得坚固（受到的击中伤害降低 20%），持续 4 秒。',
  'Feed the fire: burning enemies take more from everything, and lose 10% fire resistance to the skill.':
    '添柴加火：燃烧中的敌人受到更多伤害，并对此技能降低 10% 火焰抗性。',
  'Traps, mines and totems go down faster, and traps spring from 20% further away.':
    '陷阱、地雷与图腾布置更快，陷阱的触发距离远 20%。',
  // ── new: projectiles ──
  'Heavy Shaft': '重矢',
  'Weighted projectiles fly slower but hit much harder.': '加重的投射物飞得更慢，但打得更狠。',
  'Slow projectiles.': '投射物更慢。',
  'Massed Ranks': '齐射阵列',
  'Two more projectiles, and they fly side by side in a rank instead of spreading out.': '额外两个投射物，并排成列飞行，而非扇形散开。',
  'Narrow cover, but shotguns big targets.': '覆盖面窄，但能齐射大型目标。',
  'Close Quarters': '抵近射击',
  'Projectiles hit up to 30% harder at point-blank range, falling to 20% less at long range.': '投射物抵近时伤害最多提高 30%，远距离时降至降低 20%。',
  'Punishes range.': '远距离吃亏。',
  'Nostos': '归乡',
  'Every projectile makes the long voyage home, striking again on the way back.': '每个投射物都踏上归途，在返回时再次命中。',
  'Less forward range.': '向前射程更短。',
  // ── new: damage types ──
  'Rime-Tempered': '霜淬',
  'Physical damage carries cold and Chills harder.': '物理伤害附带冰霜并加强冰缓。',
  'Ichor of the Gods': '神之灵液',
  'Pure divine blood: 35% more Elemental Damage, but the skill no longer burns, chills, freezes or shocks.':
    '纯粹的神血：元素伤害额外提高 35%，但技能不再造成燃烧、冰缓、冰冻或感电。',
  'No elemental ailments.': '无元素异常状态。',
  'Sophrosyne': '节制',
  'Measure in all things: steadier, stronger spells that almost never crit.': '凡事有度：法术更稳更强，但几乎不再暴击。',
  'Crits all but gone.': '几乎不再暴击。',
  'Cyclopean Might': '独眼巨力',
  'Raw strength of the wall-builders: 40% more Physical Damage, and the skill deals no fire, cold, lightning or styx damage.':
    '筑墙巨人的蛮力：物理伤害额外提高 40%，技能不再造成火焰、冰霜、闪电或冥蚀伤害。',
  'Physical only.': '仅限物理。',
  // ── new: conditions, crits and charges ──
  'Unbroken Pride': '未屈之傲',
  'Untouched, you strike like a god. One scratch and the spell is broken.': '毫发无伤时你出手如神；一道划伤便破了咒。',
  'Lost the moment you are hit.': '一旦被击中即失效。',
  'Eye of Lynkeus': '林叩斯之眼',
  'The sharpest eye of the Argonauts: far more Critical Strikes.': '阿尔戈英雄中最锐利的眼睛：暴击更频繁。',
  "Achilles' Heel": '阿喀琉斯之踵',
  'Find the one weak spot: Critical Strikes hit much harder.': '找到唯一的弱点：暴击伤害大增。',
  'Needs crit chance.': '需要暴击率。',
  'Delphic Insight': '德尔斐灵视',
  'Every Critical Strike is a vision: gain Insight charges.': '每次暴击都是一次神启：获得灵视球。',
  'Frenzy of Lyssa': '吕萨之狂',
  'The spirit of mad rage rides the skill: its kills (and a quarter of its hits on rare or unique enemies) grant a Fury charge.':
    '狂怒之灵附着于技能：它的击杀（以及对稀有或传奇敌人四分之一的击中）获得一个狂怒球。',
  // ── new: ailments ──
  'Barbed Bronze': '倒刺青铜',
  'Barbed edges: hits make enemies bleed.': '倒刺刃口：击中使敌人流血。',
  'Aconite': '乌头',
  "Hekate's poison: hits Poison.": '赫卡忒之毒：击中使敌人中毒。',
  'Blood of Nessos': '涅索斯之血',
  "The centaur's poisoned blood: damage over time is far stronger, hits weaker.": '半人马的毒血：持续伤害大增，击中伤害降低。',
  'Weak hits.': '击中较弱。',
  'Curse of Tantalos': '坦塔罗斯之咒',
  'Suffering that never ends: ailments last longer and bite harder.': '永无止境的折磨：异常状态持续更久、效果更强。',
  // ── new: melee ──
  'Arms of Briareos': '布里阿瑞俄斯之臂',
  'Your strikes reach two more enemies near the one you hit, as if you had arms to spare.': '你的打击额外命中目标身旁的两名敌人，仿佛多出几条手臂。',
  'Less per target.': '每个目标的伤害更低。',
  "Atropos' Shears": '阿特洛波斯之剪',
  'Every third hit with the skill deals 80% more Damage and stuns for 0.4 seconds; the other hits deal 10% less.':
    '此技能每第三次击中造成额外 80% 的伤害并晕眩 0.4 秒；其余击中伤害降低 10%。',
  'Bursty.': '伤害起伏大。',
  'Embrace of Antaeus': '安泰俄斯之握',
  'Fight chest to chest: up to 25% more Damage against enemies right beside you, and 15% more for 2 seconds after a movement skill.':
    '贴身缠斗：对紧贴你的敌人伤害最多额外提高 25%，使用位移技能后 2 秒内伤害额外提高 15%。',
  'Must stay close.': '必须贴身。',
  // ── new: cost ──
  'Breath of the Muses': '缪斯之息',
  'The Muses lend breath: the skill is cheaper, and each use grants Inspiration (5% more Damage each, up to 5), lost after 3 seconds unused.':
    '缪斯借你气息：技能更便宜，每次使用获得灵感（每层伤害额外提高 5%，至多 5 层），闲置 3 秒后消失。',
  'Rewards constant casting only.': '只奖励持续施放。',
  'Surge of Nous': '心智涌流',
  'Spend 15% of your maximum mana on this spell and the mind floods: 10% more spell damage and cast speed and 30% increased mana regeneration for 4 seconds.':
    '在此法术上消耗最大法力的 15% 后心智涌流：4 秒内法术伤害与施法速度额外提高 10%，法力回复提高 30%。',
  'Needs mana churn.': '需要大量消耗法力。',
  // ── new: minions and totems ──
  'Earthborn Vigour': '地生活力',
  'What the earth bears, it sustains: minions and totems have more life and regenerate 2% of it per second.':
    '大地孕育之物，大地亦护持之：仆从与图腾生命更高，并每秒回复 2% 生命。',
  'No damage.': '不提升伤害。',
  'Lash of the Furies': '复仇女神之鞭',
  'Drive the dead with the scourge: minions move and strike faster.': '以鞭驱策亡者：仆从移动与攻击更快。',
  'Maenad Frenzy': '迈那得斯狂热',
  "Your dead charge into the enemy like the god's wild women; each of their kills grants you 5% attack and cast speed for 4 seconds (up to 15%).":
    '你的亡者如酒神狂女般冲入敌阵；它们每次击杀使你的攻击与施法速度提高 5%，持续 4 秒（至多 15%）。',
  'Minions over-extend.': '仆从容易冒进。',
  'Restless Shades': '不安亡灵',
  'Every blow risks waking the dead: hits have a 15% chance to raise a shade for 8 seconds (up to 8) that flies at enemies and casts small styx bolts.':
    '每次打击都可能唤醒亡者：击中有 15% 几率唤起一个亡灵，持续 8 秒（至多 8 个），它飞向敌人并施放小型冥蚀飞弹。',
  'Random.': '随机。',
  // ── new: placed ──
  'Field of Herms': '界碑之林',
  'Raise one more totem of this kind.': '此技能可多立一座图腾。',
  'Less per totem.': '每座图腾伤害更低。',
  'Broadcast Sowing': '撒播',
  'Scatter them like seed: three traps or mines at a time.': '如撒种般抛出：一次三枚陷阱或地雷。',
  'Less per device.': '每个装置伤害更低。',
};
