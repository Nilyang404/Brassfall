// Tables for the balance harness: plain text for the console, Markdown for docs/BALANCE.md.
import { SKILLS } from '../../src/data/skills/index.js';
import { LEVELS } from './matrix.mjs';

const r0 = v => (v == null || !Number.isFinite(v) ? '-' : String(Math.round(v)));
const r1 = v => (v == null || !Number.isFinite(v) ? '-' : (Math.round(v * 10) / 10).toString());
const pct = v => (v == null || !Number.isFinite(v) ? '-' : `${Math.round(v * 100)}%`);

/** One cell per level: "single / pack". */
const cell = row => (row ? `${r0(row.single)} / ${r0(row.pack)}` : '');
const liveCell = row => (row && row.packTTK != null ? `${r1(row.packTTK)}${row.packDone ? '' : '!'} / ${row.bossTTK == null ? '-' : r0(row.bossTTK) + (row.bossDone ? '' : '!')}${row.bossDeaths >= 0.5 ? ` ☠${r1(row.bossDeaths)}` : ''}` : '');

function byId(rows) {
  const out = new Map();
  for (const r of rows) out.set(r.id, { ...(out.get(r.id) || {}), [r.level]: r });
  return out;
}

/** Markdown: one table per group, a row per skill, a column per level. */
export function markdownTables(rows, { live = true } = {}) {
  const groups = [...new Set(rows.map(r => r.group))];
  const ids = byId(rows), out = [];
  for (const grp of groups) {
    const list = [...ids.keys()].filter(id => rows.find(r => r.id === id).group === grp);
    out.push(`\n#### ${grp}\n`);
    out.push(`| skill | req | ${LEVELS.map(L => `L${L} dps 1 / 8`).join(' | ')} | req-level ratio |`);
    out.push(`|---|---|${LEVELS.map(() => '---').join('|')}|---|`);
    for (const id of list) {
      const by = ids.get(id), req = SKILLS[id].reqLevel || 1, atReq = by[req];
      const ratio = atReq && atReq.ratio ? `${r1(atReq.ratio.single)} / ${r1(atReq.ratio.pack)}` : '-';
      out.push(`| ${SKILLS[id].name} | ${req} | ${LEVELS.map(L => cell(by[L])).join(' | ')} | ${ratio} |`);
    }
    if (!live) continue;
    out.push(`\nLive (${grp}): seconds to kill the level's zone pack / the end fight (\`!\` = not finished, ☠ = deaths per fight)\n`);
    out.push(`| skill | ${LEVELS.map(L => `L${L}`).join(' | ')} |`);
    out.push(`|---|${LEVELS.map(() => '---').join('|')}|`);
    for (const id of list) out.push(`| ${SKILLS[id].name} | ${LEVELS.map(L => liveCell(ids.get(id)[L])).join(' | ')} |`);
  }
  return out.join('\n');
}

/** Console: a flat listing of every row with its flags. */
export function textTable(rows) {
  const out = [`${'skill'.padEnd(26)}${'lvl'.padStart(4)}${'single'.padStart(9)}${'pack'.padStart(9)}${'sust'.padStart(6)}${'packTTK'.padStart(9)}${'bossTTK'.padStart(9)}  flags`];
  for (const r of rows) {
    out.push(`${SKILLS[r.id].name.slice(0, 25).padEnd(26)}${String(r.level).padStart(4)}${r0(r.single).padStart(9)}${r0(r.pack).padStart(9)}${pct(r.sustain).padStart(6)}${(r1(r.packTTK) + (r.packDone === false ? '!' : '')).padStart(9)}${(r0(r.bossTTK) + (r.bossDone === false ? '!' : '')).padStart(9)}  ${(r.flags || []).join(', ')}`);
  }
  return out.join('\n');
}

/** Every flagged row, for the outlier list. */
export const outliers = rows => rows.filter(r => r.flags && r.flags.length);

/** Markdown: before → after ratios to the group median (single / pack) for the given skills. */
export function diffTable(before, after, ids, levels = [10, 20, 40]) {
  const find = (rows, id, L) => rows.find(r => r.id === id && r.level === L);
  const ratio = r => (r && r.ratio ? `${r1(r.ratio.single)} / ${r1(r.ratio.pack)}` : '-');
  const out = [`| skill | at req (before → after) | ${levels.map(L => `L${L} (before → after)`).join(' | ')} |`, `|---|---|${levels.map(() => '---').join('|')}|`];
  for (const id of ids) {
    const req = SKILLS[id].reqLevel || 1;
    const cells = [req, ...levels].map(L => `${ratio(find(before, id, L))} → ${ratio(find(after, id, L))}`);
    out.push(`| ${SKILLS[id].name} | ${cells.join(' | ')} |`);
  }
  return out.join('\n');
}
