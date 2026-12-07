// Common form, trigger and minion setups, each compared with the same skill used by hand, and
// the utility skills (curses, warcries, marks, guards) measured by what they add to a reference.
import { SKILLS } from '../../src/data/skills/index.js';
import { bestDummy, bossFight, buildOf, packFight } from './arena.mjs';

const k = (id, link) => ({ id: 'kairos', link: link || id });

/** [label, skill, sockets, extra build options, the hand-cast baseline skill (or null)] */
export const SETUPS = [
  ['Spark mines (Dragon\'s Teeth)', 'stolenSpark', ['dragonsTeeth'], {}, 'stolenSpark'],
  ['Fireball mines (Dragon\'s Teeth)', 'prometheanFire', ['dragonsTeeth'], {}, 'prometheanFire'],
  ['Spark herm (Wayside Herm)', 'stolenSpark', ['waysideHerm'], {}, 'stolenSpark'],
  ['Omen herm (Wayside Herm)', 'thunderOmen', ['waysideHerm'], {}, 'thunderOmen'],
  ['Split Shot ballista (Gastraphetes)', 'splitShot', ['gastraphetes'], {}, 'splitShot'],
  ['Fireball traps (Deadfall)', 'prometheanFire', ['deadfall'], {}, 'prometheanFire'],
  ['Fulfilment traps (Deadfall)', 'prophecy', ['deadfall'], {}, 'prophecy'],
  ['Pankration + Kairos → Spark', 'pankration', [k(0, 'stolenSpark'), 'lynkeus'], {}, 'pankration'],
  ['Split Shot + Kairos → Fireball', 'splitShot', [k(0, 'prometheanFire'), 'lynkeus'], {}, 'splitShot'],
  ['Censer + Strophe → Spark', 'censer', [{ id: 'strophe', link: 'stolenSpark' }], {}, 'censer'],
  ['Split Shot + Keres → Miasma', 'splitShot', [{ id: 'keres', link: 'miasma' }], {}, 'splitShot'],
  ['Sown Men + Nekyia + Lash', 'spartoi', ['nekyia', 'furiesLash'], {}, 'spartoi'],
  ['Call the Pack + Nekyia + Lash', 'houndCall', ['nekyia', 'furiesLash'], {}, 'houndCall'],
  ['Chorus of Shades + Nekyia', 'shadeChorus', ['nekyia'], {}, 'shadeChorus'],
  ['Earthborn Guardian + Vigour', 'gegenes', ['earthbornVigour'], {}, 'gegenes'],
];

/** The cast-when-hurt setups: the main skill by hand, a self-firing spell in Q. */
export const HURT_SETUPS = [
  ['Dory Thrust + Omen on hurt (Nemesis\' Due)', 'spearThrust', 'thunderOmen'],
  ['Stolen Spark + Dirge on hurt (Nemesis\' Due)', 'stolenSpark', 'dirge'],
];

const ok = (level, ids) => ids.every(id => (SKILLS[id] ? SKILLS[id].reqLevel : 0) <= level);
const supportIds = sockets => sockets.map(s => (typeof s === 'string' ? s : s.id));

/** Dummy single / pack dps and a live pack and boss fight for each setup and its baseline. */
export function runSetups(levels, supportReq) {
  const rows = [];
  for (const [label, skill, sockets, opts, base] of SETUPS) {
    for (const level of levels) {
      const links = sockets.filter(s => typeof s === 'object').map(s => s.link);
      if (!ok(level, [skill, ...links]) || supportIds(sockets).some(id => supportReq(id) > level)) continue;
      const b = buildOf(skill, { ...opts, sockets }), hand = base && buildOf(base);
      const one = bestDummy(level, b, { count: 1 }), pack = bestDummy(level, b, { count: 8 });
      const h1 = hand && bestDummy(level, hand, { count: 1 }), h8 = hand && bestDummy(level, hand, { count: 8 });
      const live = packFight(level, b), boss = bossFight(level, b);
      rows.push({ label, level, single: one.single, pack: pack.total, vsHand: h1 ? [one.single / Math.max(1, h1.single), pack.total / Math.max(1, h8.total)] : null, packTTK: live.time, packDone: live.done, bossTTK: boss && boss.time, bossDone: boss && boss.done, bossDeaths: boss && boss.deaths });
    }
  }
  for (const [label, main, hurt] of HURT_SETUPS) {
    for (const level of levels) {
      if (!ok(level, [main, hurt]) || supportReq('nemesisDue') > level) continue;
      const slots = { lmb: main, rmb: null, q: hurt, e: null, r: null };
      const plain = buildOf(main), with_ = buildOf(main, { slots, supports: { [hurt]: ['nemesisDue'] } });
      const a = packFight(level, plain), b = packFight(level, with_), ba = bossFight(level, plain), bb = bossFight(level, with_);
      rows.push({ label, level, single: null, pack: null, vsHand: [ba && bb ? ba.time / Math.max(1, bb.time) : NaN, a.time / Math.max(0.1, b.time)], packTTK: b.time, packDone: b.done, bossTTK: bb && bb.time, bossDone: bb && bb.done, bossDeaths: bb && bb.deaths });
    }
  }
  return rows;
}

/**
 * Utility skills: % more single-target DPS a reference skill gets (both builds let go of the main
 * skill for the same windows), or % less damage taken in a live pack fight for guards.
 */
export const UTILITY_REFS = {
  evilEye: 'stolenSpark', niobeCurse: 'stolenSpark', persephoneWinter: 'khioneNeedle', stygianVow: 'stolenSpark',
  warPaean: 'spearThrust', stentorCry: 'spearThrust', frenzySong: 'stolenSpark', lionSkin: 'spearThrust',
};

export function runUtility(levels) {
  const rows = [];
  for (const [id, ref] of Object.entries(UTILITY_REFS)) {
    for (const level of levels) {
      if (!ok(level, [id, ref])) continue;
      const slots = { lmb: ref, rmb: null, q: id, e: null, r: null };
      const plain = buildOf(ref, { close: true, rotate: true }), with_ = buildOf(ref, { slots, close: true });
      if (SKILLS[id].kind === 'guard') {
        const a = packFight(level, plain), b = packFight(level, with_);
        rows.push({ id, level, ref, effect: 1 - b.takenPct / Math.max(1e-6, a.takenPct), what: 'less damage taken (pack)' });
      } else {
        const a = bestDummy(level, plain, { count: 1 }), b = bestDummy(level, with_, { count: 1 });
        rows.push({ id, level, ref, effect: b.single / Math.max(1, a.single) - 1, what: 'more single-target dps' });
      }
    }
  }
  return rows;
}
