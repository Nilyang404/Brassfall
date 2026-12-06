// World map and the Loom: travel between unlocked zones, and — once Olympus has fallen —
// weave threads, walk them, and challenge the first things.
import { sfx } from '../core/audio.js';
import { ACT_NAMES, CAMPAIGN, HUB, ZONE_BY_ID } from '../data/zones.js';
import { ENEMIES } from '../data/enemies.js';
import { FINAL_BOSS, MAX_THREADS, MAX_TIER, PINNACLE, PINNACLE_IDS, SHARDS_NEEDED, THREAD_MODS, WEAVE_COST } from '../data/loom.js';
import { canChallenge, canFaceKhaos, canWeave, pinnacleZone, threadEffect, threadLevel, tierCounts } from '../systems/loom.js';
import { challenge, runThread, travelTo, unlockedCount, weaveThreads } from '../game/travel.js';
import { t } from '../core/i18n.js';
import { h } from './dom.js';

const bestiary = id => h('img', { class: 'zone-thumb', src: `assets/bestiary/${id}.jpg`, alt: '', draggable: 'false', loading: 'lazy' });
const swatch = zone => `background-image:url(assets/packs/${zone.pack}/floor.jpg)`;

function zoneCard(g, zone, i, act) {
  const p = g.player, open = i < unlockedCount(p), done = i < p.story.cleared, here = g.zone === zone;
  const foe = zone.boss ? ENEMIES[zone.boss].name : zone.guardianName;
  return h('button', {
    class: `zone-card ${open ? '' : 'locked'} ${here ? 'on' : ''} ${done ? 'done' : ''}`, style: `--c:${zone.glow}`,
    disabled: open ? null : 'disabled', onclick: () => act(travelTo(g, zone.id)),
  },
  h('i', { class: 'zone-art', style: swatch(zone) }, zone.boss && open ? bestiary(zone.boss) : null),
  h('b', {}, open ? t(zone.name) : '???'),
  h('small', {}, t(zone.ascend ? 'Level {n} · ascendancy trial' : 'Level {n}', { n: zone.level })),
  h('span', {}, !open ? t('Not yet reached') : `${done ? '✓ ' : ''}${t(zone.boss ? 'Boss: {name}' : 'Guardian: {name}', { name: t(foe) })}`));
}

function actRow(g, actNo, act) {
  const zones = CAMPAIGN.map((z, i) => [z, i]).filter(([z]) => z.act === actNo);
  return [h('h3', {}, t(ACT_NAMES[actNo])), h('div', { class: 'zone-row' }, zones.map(([z, i]) => zoneCard(g, z, i, act)))];
}

function threadCard(g, thread, act) {
  const zone = ZONE_BY_ID[thread.zone], fx = threadEffect(thread);
  return h('button', { class: 'thread-card', style: `--c:${zone.glow}`, onclick: () => act(runThread(g, thread.id)) },
    h('i', { class: 'zone-art', style: swatch(zone) }),
    h('b', {}, t('Thread {tier} · {zone}', { tier: thread.tier, zone: t(zone.name) })),
    h('small', {}, t('Level {n} · +{reward}% item rarity', { n: threadLevel(thread), reward: fx.reward })),
    thread.mods.length ? thread.mods.map(m => h('span', { class: 'mod' }, t(THREAD_MODS[m].desc))) : h('span', {}, t('Unmodified')));
}

function weaveRow(g, refresh) {
  const counts = tierCounts(g.player.loom);
  const tiers = Object.keys(counts).map(Number).sort((a, b) => a - b);
  if (!tiers.length) return h('p', { class: 'hint' }, t('You hold no threads. They drop from monsters of level 30 and above, and every thread walked to its end leaves another.'));
  return h('div', { class: 'weave-row' }, tiers.map(tier => h('button', {
    class: 'toggle', disabled: canWeave(g.player.loom, tier) ? null : 'disabled',
    onclick: () => { const why = weaveThreads(g, tier); sfx(why ? 'deny' : 'chime'); refresh(); },
  }, h('b', {}, t('Tier {tier} × {count}', { tier, count: counts[tier] })),
  h('span', {}, tier >= MAX_TIER ? t('The finest thread there is') : t('Weave {cost} → one Tier {tier}', { cost: WEAVE_COST, tier: tier + 1 })))));
}

function pinnacleCard(g, id, act) {
  const loom = g.player.loom, final = id === FINAL_BOSS, zone = pinnacleZone(id), foe = ENEMIES[id];
  const ready = final ? canFaceKhaos(loom) : canChallenge(loom, id);
  const cost = final
    ? t('Tokens {have} / {need}', { have: loom.tokens.length, need: PINNACLE_IDS.length })
    : t('{shard} {have} / {need} · threads {tiers}', { shard: t(PINNACLE[id].shard), have: loom.shards[id], need: SHARDS_NEEDED, tiers: PINNACLE[id].tiers.join('–') });
  return h('button', {
    class: `zone-card pinnacle ${ready ? '' : 'locked'} ${loom.slain.includes(id) ? 'done' : ''}`, style: `--c:${zone.glow}`,
    disabled: ready ? null : 'disabled', onclick: () => act(challenge(g, id)),
  },
  h('i', { class: 'zone-art', style: swatch(zone) }, bestiary(id)),
  h('b', {}, t(foe.name)), h('small', {}, t('{title} · level {n}', { title: t(foe.title), n: zone.level })),
  h('span', {}, `${loom.slain.includes(id) ? '✓ ' : ''}${cost}`));
}

function loomSection(g, act, refresh) {
  const loom = g.player.loom;
  if (!loom.opened) return [h('h3', {}, t(ACT_NAMES[4])), h('p', { class: 'hint' }, t('Beyond the Thunder Throne something waits that even the gods feared. Finish what you swore.'))];
  const threads = [...loom.threads].sort((a, b) => b.tier - a.tier);
  return [
    h('h3', {}, t('{act} — the Loom of the Moirai', { act: t(ACT_NAMES[4]) }),
      g.zone === HUB ? null : h('button', { class: 'inline', onclick: () => act(travelTo(g, HUB.id)) }, t('Return to the Loom'))),
    h('p', { class: 'hint' }, t('Each thread reopens a place you have been, harder and richer. Walk it to its end to earn another — and shards of the first things. {have} / {max} threads held.', { have: loom.threads.length, max: MAX_THREADS })),
    weaveRow(g, refresh),
    h('div', { class: 'zone-row threads' }, threads.map(thread => threadCard(g, thread, act))),
    h('h3', {}, t('The First Things')),
    h('div', { class: 'zone-row' }, [...PINNACLE_IDS, FINAL_BOSS].map(id => pinnacleCard(g, id, act))),
  ];
}

export function renderWorldPanel(root, g, close) {
  const refresh = () => renderWorldPanel(root, g, close);
  // a travel action either succeeds (the panel closes on the new zone) or explains itself
  const act = why => {
    if (why) { sfx('deny'); g.toasts.push(why); refresh(); return; }
    sfx('portal');
    close();
  };
  root.replaceChildren(
    h('button', { class: 'close', onclick: close }, '×'),
    h('h2', {}, t('THE WORLD'), h('small', {}, t('{n} of {total} zones conquered', { n: g.player.story.cleared, total: CAMPAIGN.length }))),
    ...[1, 2, 3].flatMap(a => actRow(g, a, act)),
    ...loomSection(g, act, refresh));
}
