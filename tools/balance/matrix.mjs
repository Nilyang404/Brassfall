// The skill matrix: every damaging active at levels 1 / 10 / 20 / 30 / 40 (and at its own
// reqLevel) — single-target and pack DPS on dummies, mana sustain, a live zone pack and the act
// boss — plus outlier flags against the median of its group at the same level.
import { SKILLS, SKILL_IDS } from '../../src/data/skills/index.js';
import { BOSS_AT, bestDummy, bossFight, buildOf, dummyRun, packFight } from './arena.mjs';

export const LEVELS = [1, 10, 20, 30, 40];
const UTILITY_KINDS = new Set(['curse', 'warcry', 'guard']);

/** The comparison group of a skill: melee attacks, ranged attacks, spells, minions. */
export function groupOf(skill) {
  if (skill.kind === 'minion') return 'minion';
  if (skill.kind === 'spell' || (skill.kind === 'placed' && skill.tags.includes('spell'))) return 'spell';
  if (skill.kind === 'movement') return 'movement';
  return skill.tags.includes('melee') ? 'melee' : 'ranged';
}

export const isDamaging = s => !UTILITY_KINDS.has(s.kind) && Object.keys(s.base || {}).length > 0;
export const damagingIds = () => SKILL_IDS.filter(id => isDamaging(SKILLS[id]));

/** Dummy numbers for one skill at one level. */
export function dummyRow(id, level, build = buildOf(id)) {
  const single = bestDummy(level, build, { count: 1 });
  const pack = bestDummy(level, build, { count: 8 });
  const real = dummyRun(level, build, { count: 8, dist: pack.at === 'near' ? 60 : 230, freeMana: false });
  return {
    id, level, single: single.single, pack: pack.total,
    sustain: pack.total > 0 ? Math.min(1, real.total / pack.total) : 0,
    manaPerSec: real.manaPerSec, regen: real.regen,
  };
}

/** Live numbers for one skill at one of the five levels. */
export function liveRow(id, level, build = buildOf(id), seeds = [1, 2]) {
  const packs = seeds.map(seed => packFight(level, build, { seed }));
  const bosses = BOSS_AT[level] ? seeds.map(seed => bossFight(level, build, { seed, cap: level >= 40 ? 240 : 180 })) : [];
  const avg = (list, f) => list.reduce((s, x) => s + f(x), 0) / Math.max(1, list.length);
  return {
    packTTK: avg(packs, r => (r.done ? r.time : r.time * 2)), packDone: packs.every(r => r.done),
    packTaken: avg(packs, r => r.takenPct), packDeaths: avg(packs, r => r.deaths),
    bossTTK: bosses.length ? avg(bosses, r => (r.done ? r.time : r.time / Math.max(0.05, 1 - r.left))) : null,
    bossDone: bosses.every(r => r.done), bossDeaths: avg(bosses, r => r.deaths), boss: bosses[0] ? bosses[0].boss : '-',
  };
}

const median = list => {
  const v = list.filter(x => Number.isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return NaN;
  const m = v.length >> 1;
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
};

/** Ratios to the group median at the same level; `flags` lists what is outside [lo, hi]. */
export function flagRows(rows, { lo = 0.5, hi = 2 } = {}) {
  const key = r => `${groupOf(SKILLS[r.id])}@${r.level}`;
  const groups = new Map();
  for (const r of rows) groups.set(key(r), [...(groups.get(key(r)) || []), r]);
  const metrics = [['single', 1], ['pack', 1], ['packTTK', -1], ['bossTTK', -1]];
  return rows.map(r => {
    const peers = groups.get(key(r)), ratio = {}, flags = [];
    for (const [m, dir] of metrics) {
      if (r[m] == null) continue;
      const med = median(peers.map(x => x[m]));
      if (!med) continue;
      ratio[m] = dir > 0 ? r[m] / med : med / r[m]; // > 1 is always "stronger than the median"
      if (peers.length >= 3 && (ratio[m] > hi || ratio[m] < lo)) flags.push(`${m} ${ratio[m].toFixed(2)}×`);
    }
    return { ...r, group: groupOf(SKILLS[r.id]), ratio, flags };
  });
}

/**
 * Every damaging skill at the five levels and at every reqLevel in the roster (so a skill is
 * compared, at its own reqLevel, with everything a character of that level could use), with live
 * fights at the five levels.
 */
export function runMatrix({ ids = damagingIds(), live = true, log = () => {} } = {}) {
  const rows = [];
  const reqs = damagingIds().map(id => SKILLS[id].reqLevel || 1);
  const all = [...new Set([...reqs, ...LEVELS])].sort((a, b) => a - b);
  for (const id of ids) {
    const req = SKILLS[id].reqLevel || 1;
    const levels = all.filter(L => L >= req);
    for (const level of levels) {
      const row = dummyRow(id, level);
      const extra = live && LEVELS.includes(level) ? liveRow(id, level) : {};
      rows.push({ ...row, ...extra, atReq: level === req });
    }
    log(id);
  }
  return rows;
}
