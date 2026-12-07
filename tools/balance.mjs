// Headless balance harness (docs/BALANCE.md). Run: node tools/balance.mjs <mode> [args]
//   skills [id,id…]     every damaging skill at levels 1/10/20/30/40 and at each reqLevel:
//                       single-target and 8-pack dummy DPS, mana sustain, a live zone pack and the
//                       act boss with a level-appropriate defensive kit; outliers flagged
//   setups              mines, totems, traps, cast-on-crit, cast-when-hurt, kill and channel
//                       triggers and minion builds, each against the skill used by hand
//   utility             curses, warcries, marks and guards: what they add to a reference skill
//   run [class] [act]   each class (or one) played through the campaign (or one act) by a bot
//   md <file.json> [dummy]   Markdown tables of a saved `skills --json` run (dummy: no live tables)
//   diff <before.json> <after.json> <id,id…>   Markdown: ratios to the group median, before → after
// Add `--json <file>` to save the raw rows. `dps` is kept as an alias of `skills`.
import { readFileSync, writeFileSync } from 'node:fs';
import { SUPPORTS } from '../src/data/skills/index.js';
import { CLASS_IDS, CLASSES } from '../src/data/classes.js';
import { CAMPAIGN } from '../src/data/zones.js';
import { damagingIds, flagRows, runMatrix } from './balance/matrix.mjs';
import { diffTable, markdownTables, outliers, textTable } from './balance/report.mjs';
import { runSetups, runUtility } from './balance/setups.mjs';
import { playthrough } from './balance/campaign.mjs';

const args = process.argv.slice(2);
const jsonAt = args.indexOf('--json');
const jsonFile = jsonAt >= 0 ? args.splice(jsonAt, 2)[1] : null;
const [mode = 'skills', a1, a2] = args;
const save = rows => { if (jsonFile) writeFileSync(jsonFile, JSON.stringify(rows, null, 1)); };
const pad = (s, n) => String(s).padEnd(n);
const f1 = v => (v == null || !Number.isFinite(v) ? '-' : (Math.round(v * 10) / 10).toString());

function skills() {
  const ids = a1 ? a1.split(',') : damagingIds();
  const rows = flagRows(runMatrix({ ids, log: id => process.stderr.write(`${id} `) }));
  process.stderr.write('\n');
  console.info(textTable(rows));
  console.info(`\n${outliers(rows).length} flagged rows (outside 0.5×–2× of the group median at the same level)`);
  save(rows);
}

function setups() {
  const rows = runSetups([20, 30, 40], id => SUPPORTS[id].reqLevel || 1);
  console.info(`${pad('setup', 44)}${pad('lvl', 5)}${pad('single', 9)}${pad('pack', 9)}${pad('vs hand 1/8', 14)}${pad('packTTK', 9)}bossTTK`);
  for (const r of rows) {
    const vs = r.vsHand ? `${f1(r.vsHand[0])}/${f1(r.vsHand[1])}` : '-';
    console.info(`${pad(r.label, 44)}${pad(r.level, 5)}${pad(f1(r.single), 9)}${pad(f1(r.pack), 9)}${pad(vs, 14)}${pad(f1(r.packTTK) + (r.packDone ? '' : '!'), 9)}${f1(r.bossTTK)}${r.bossDone === false ? '!' : ''}${r.bossDeaths ? ` deaths ${r.bossDeaths}` : ''}`);
  }
  save(rows);
}

function utility() {
  const rows = runUtility([10, 20, 30, 40]);
  for (const r of rows) console.info(`${pad(r.id, 18)}${pad(r.level, 5)}${pad(r.ref, 16)}${Math.round(r.effect * 100)}% ${r.what}`);
  save(rows);
}

function run() {
  const zones = a2 ? CAMPAIGN.filter(z => String(z.act) === a2) : CAMPAIGN;
  const out = [];
  for (const id of CLASS_IDS) {
    if (a1 && a1 !== 'all' && id !== a1) continue;
    for (const seed of [1, 2, 3]) {
      console.info(`\n=== ${CLASSES[id].name} (seed ${seed}) · starting loadout, random passives, best drops worn ===`);
      console.info(`${pad('zone', 14)}${pad('mlvl', 6)}${pad('time', 8)}${pad('level', 10)}${pad('deaths', 8)}${pad('lowest', 8)}${pad('max life', 10)}${pad('end fight', 10)}`);
      let total = 0;
      for (const r of playthrough(id, zones, seed)) {
        total += r.time;
        out.push({ cls: id, seed, zone: r.zone.id, time: r.time, deaths: r.deaths, done: r.done, lvl: r.lvl1, bossT: r.bossT, stuck: r.stuck });
        console.info(`${pad(r.zone.id, 14)}${pad(r.zone.level, 6)}${pad(Math.round(r.time) + 's', 8)}${pad(`${r.lvl0}→${r.lvl1}`, 10)}${pad(r.deaths, 8)}${pad(Math.round(r.lowest * 100) + '%', 8)}${pad(r.life, 10)}${pad(Math.round(r.bossT) + 's', 10)}${r.done ? '' : `  (timed out: ${r.stuck})`}`);
      }
      console.info(`time ${Math.round(total / 60)} min (travel not counted)`);
    }
  }
  save(out);
}

const readRows = file => JSON.parse(readFileSync(file, 'utf8'));
const diff = () => console.info(diffTable(readRows(a1), readRows(a2), args[3].split(',')));
const MODES = { skills, dps: skills, setups, utility, run, md: () => console.info(markdownTables(readRows(a1), { live: a2 !== 'dummy' })), diff };
if (!MODES[mode]) {
  console.error(`unknown mode "${mode}"; one of ${Object.keys(MODES).join(', ')}`);
  process.exit(1);
}
MODES[mode]();
