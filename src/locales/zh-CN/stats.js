// 简体中文: stats — modifier lines built by src/data/text.js. Keys are its English templates
// and labels. Chinese puts the stat first and the amount last ("火焰伤害提高 12%"), and a scope
// in front of the line ("处于低血时，伤害提高 12%"), so the sentence templates are reordered here.

// "more/less" multipliers read "总…额外提高": where a plain 总 prefix is clumsy the label is reworded.
const MORE_LABEL = {
  'maximum Life': '最大生命总量',
  'Skill Damage': '总伤害',
  'Ignite Damage': '点燃总伤害',
  'Herald Damage': '先驱总伤害',
  'Mana Cost of Skills': '技能总魔力消耗',
  'Mana Reserved by Heralds': '先驱预留的总魔力',
  'Damage taken': '受到的总伤害',
  'Damage against Burning enemies': '对燃烧敌人的总伤害',
  'Damage against Shocked enemies': '对感电敌人的总伤害',
  'Damage against Rare and Boss enemies': '对稀有与首领敌人的总伤害',
  'Damage against enemies on Full Life': '对满血敌人的总伤害',
  'Damage against enemies on Low Life': '对低血敌人的总伤害',
};
const moreLine = verb => ({ v, label, key }) => `${MORE_LABEL[key] || `总${label}`}额外${verb} ${v}%`;

const sentences = {
  '{v}% increased {label}': '{label}提高 {v}%',
  '{v}% reduced {label}': '{label}降低 {v}%',
  '{v}% more {label}': moreLine('提高'),
  '{v}% less {label}': moreLine('降低'),
  'Regenerate {v} Life per second': '每秒回复 {v} 点生命',
  'Regenerate {v}% of Life per second': '每秒回复 {v}% 生命',
  'Regenerate {v} Mana per second': '每秒回复 {v} 点魔力',
  'Adds {v} Physical Damage': '附加 {v} 点物理伤害',
  'Adds {v} Fire Damage': '附加 {v} 点火焰伤害',
  'Adds {v} Lightning Damage': '附加 {v} 点闪电伤害',
  'Adds {v} Cold Damage': '附加 {v} 点冰霜伤害',
  'Adds {v} Styx Damage': '附加 {v} 点冥河伤害',
  'Gain {v}% of Physical Damage as extra Fire': '获得等同于 {v}% 物理伤害的额外火焰伤害',
  'Gain {v}% of Physical Damage as extra Lightning': '获得等同于 {v}% 物理伤害的额外闪电伤害',
  'Gain {v}% of Physical Damage as extra Styx': '获得等同于 {v}% 物理伤害的额外冥河伤害',
  '+{v} Projectile': '投射物数量 +{v}',
  '+{v} Projectiles': '投射物数量 +{v}',
  'Projectiles Pierce {v} additional target': '投射物额外穿透 {v} 个目标',
  'Projectiles Pierce {v} additional targets': '投射物额外穿透 {v} 个目标',
  'Skills Chain +{v} time': '技能额外连锁 {v} 次',
  'Skills Chain +{v} times': '技能额外连锁 {v} 次',
  'Skills repeat {v} additional time': '技能额外重复 {v} 次',
  'Skills repeat {v} additional times': '技能额外重复 {v} 次',
  '{v}% of Damage Leeched as Life': '伤害的 {v}% 偷取为生命',
  '+{v} to Level of all Skills': '所有技能等级 +{v}',
  'Ignites spread to nearby enemies when a Burning enemy dies': '燃烧的敌人死亡时，点燃蔓延至附近敌人',
  'Hits kill enemies below {v}% Life': '击中时斩杀生命低于 {v}% 的敌人',
  '{v}% chance for enemies you kill to Explode': '被你击杀的敌人有 {v}% 几率爆炸',
  'Skills cost Life instead of Mana': '技能消耗生命而非魔力',
};

// Labels of "+N label" and "+N% label" lines; the English "to" disappears.
const flatLabels = {
  '{v} {label}': '{v} {label}',
  '{v}% {label}': '{v}% {label}',
  'to maximum Life': '最大生命',
  'to maximum Mana': '最大魔力',
  'to Armour': '护甲',
  'to Elemental Resistances': '元素抗性',
  'to Critical Strike Multiplier': '暴击伤害加成',
  'to Critical Strike Chance': '基础暴击率',
  'chance to Ignite': '点燃几率',
  'chance to Shock': '感电几率',
  'chance to Dodge Hits': '闪避几率',
  'Life gained on Kill': '击杀回复生命',
  'Mana gained on Kill': '击杀回复魔力',
  'Life gained on Hit': '击中回复生命',
  'Mana gained on Hit': '击中回复魔力',
  'to maximum Sentries': '哨卫数量上限',
  'to maximum Mines': '地雷数量上限',
};

// Labels of increased/reduced and more/less lines.
const scaledLabels = {
  'maximum Life': '最大生命',
  'maximum Mana': '最大魔力',
  'Mana Regeneration': '魔力回复速度',
  'Armour': '护甲',
  'Movement Speed': '移动速度',
  'Skill Speed': '技能速度',
  'Critical Strike Chance': '暴击率',
  'Damage': '伤害',
  'Skill Damage': '技能伤害',
  'Physical Damage': '物理伤害',
  'Fire Damage': '火焰伤害',
  'Lightning Damage': '闪电伤害',
  'Cold Damage': '冰霜伤害',
  'Styx Damage': '冥河伤害',
  'Area of Effect': '范围效果',
  'Projectile Speed': '投射物速度',
  'Ignite Damage': '点燃伤害',
  'Cooldown Recovery': '冷却回复速度',
  'Mana Cost of Skills': '技能魔力消耗',
  'Herald Damage': '先驱伤害',
  'Herald Area of Effect': '先驱范围效果',
  'Rarity of Items found': '物品稀有度',
  'Damage taken': '受到的伤害',
  'Damage against Burning enemies': '对燃烧敌人的伤害',
  'Damage against Shocked enemies': '对感电敌人的伤害',
  'Damage against Rare and Boss enemies': '对稀有与首领敌人的伤害',
  'Damage against enemies on Full Life': '对满血敌人的伤害',
  'Damage against enemies on Low Life': '对低血敌人的伤害',
  'Skill Effect Duration': '技能效果持续时间',
  'Knockback': '击退',
  'Effect of Shock': '感电效果',
  'Mana Reserved by Heralds': '先驱预留的魔力',
};

// A tag scope ends in 的 and binds straight onto the line ("近战技能的伤害提高 12%"); before a signed
// amount it becomes a heading ("近战技能：+4 最大生命"). Every other scope is a clause.
function scoped({ line, scope }) {
  const text = String(scope);
  if (!text.endsWith('的')) return `${text}，${line}`;
  return /^[+-]/.test(line) ? `${text.slice(0, -1)}：${line}` : `${text}${line}`;
}

const scopes = {
  '{line} {scope}': scoped,
  'with {tags} skills': '{tags}技能的',
  ' or ': '或',
  ' (up to {max})': '（至多 {max} 次）',
  // skill tags
  'Projectile': '投射物',
  'Area': '范围',
  'Melee': '近战',
  'Chaining': '连锁',
  'Channelled': '引导',
  'Construct': '造物',
  'Movement': '位移',
  'Buff': '增益',
  'Physical': '物理',
  'Fire': '火焰',
  'Lightning': '闪电',
  'Duration': '持续',
  // (tags without a label of their own — cold, styx, spell… — are skill-tag data: see skills.js)
  // conditions, and their negations ("unless …")
  'while on Low Life': '处于低血时',
  'unless on Low Life': '未处于低血时',
  'while on Full Life': '满血时',
  'unless on Full Life': '未满血时',
  'while on Low Mana': '处于低魔时',
  'unless on Low Mana': '未处于低魔时',
  'if you have Killed Recently': '近期有过击杀时',
  'unless you have Killed Recently': '近期没有击杀时',
  'if you have been Hit Recently': '近期被击中过时',
  'unless you have been Hit Recently': '近期未被击中时',
  'while Channelling': '引导时',
  'unless Channelling': '未在引导时',
  'while moving': '移动时',
  'unless moving': '未移动时',
  'while stationary': '静止时',
  'unless stationary': '未静止时',
  'while a Buff skill is active': '有增益技能生效时',
  'unless a Buff skill is active': '没有增益技能生效时',
  // counters
  'per enemy Killed Recently': '近期每击杀一个敌人',
  'per active Herald': '每个激活的先驱',
  'per active Sentry': '每个激活的哨卫',
  'per armed Mine': '每个已布设的地雷',
  'per 10% missing Life': '每损失 10% 生命',
  'per 5 character levels': '角色每 5 级',
};

export default { ...sentences, ...flatLabels, ...scaledLabels, ...scopes };
