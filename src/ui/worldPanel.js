// World map and the Loom: travel between unlocked zones, and — once Olympus has fallen —
// weave threads, walk them, and challenge the first things.
import { sfx } from '../core/audio.js';
import { ACT_NAMES, CAMPAIGN, HUB, ZONE_BY_ID } from '../data/zones.js';
import { ENEMIES } from '../data/enemies.js';
import { FINAL_BOSS, MAX_THREADS, MAX_TIER, PINNACLE, PINNACLE_IDS, SHARDS_NEEDED, THREAD_MODS, WEAVE_COST } from '../data/loom.js';
import { canChallenge, canFaceKhaos, canWeave, pinnacleZone, threadEffect, threadLevel, tierCounts } from '../systems/loom.js';
import { challenge, runThread, travelTo, unlockedCount, weaveThreads } from '../game/travel.js';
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
  h('b', {}, open ? zone.name : '???'),
  h('small', {}, `Level ${zone.level}${zone.ascend ? ' · ascendancy trial' : ''}`),
  h('span', {}, !open ? 'Not yet reached' : `${done ? '✓ ' : ''}${zone.boss ? 'Boss' : 'Guardian'}: ${foe}`));
}

function actRow(g, actNo, act) {
  const zones = CAMPAIGN.map((z, i) => [z, i]).filter(([z]) => z.act === actNo);
  return [h('h3', {}, ACT_NAMES[actNo]), h('div', { class: 'zone-row' }, zones.map(([z, i]) => zoneCard(g, z, i, act)))];
}

function threadCard(g, thread, act) {
  const zone = ZONE_BY_ID[thread.zone], fx = threadEffect(thread);
  return h('button', { class: 'thread-card', style: `--c:${zone.glow}`, onclick: () => act(runThread(g, thread.id)) },
    h('i', { class: 'zone-art', style: swatch(zone) }),
    h('b', {}, `Thread ${thread.tier} · ${zone.name}`),
    h('small', {}, `Level ${threadLevel(thread)} · +${fx.reward}% item rarity`),
    thread.mods.length ? thread.mods.map(m => h('span', { class: 'mod' }, THREAD_MODS[m].desc)) : h('span', {}, 'Unmodified'));
}

function weaveRow(g, refresh) {
  const counts = tierCounts(g.player.loom);
  const tiers = Object.keys(counts).map(Number).sort((a, b) => a - b);
  if (!tiers.length) return h('p', { class: 'hint' }, 'You hold no threads. They drop from monsters of level 30 and above, and every thread walked to its end leaves another.');
  return h('div', { class: 'weave-row' }, tiers.map(t => h('button', {
    class: 'toggle', disabled: canWeave(g.player.loom, t) ? null : 'disabled',
    onclick: () => { const why = weaveThreads(g, t); sfx(why ? 'deny' : 'chime'); refresh(); },
  }, h('b', {}, `Tier ${t} × ${counts[t]}`), h('span', {}, t >= MAX_TIER ? 'The finest thread there is' : `Weave ${WEAVE_COST} → one Tier ${t + 1}`))));
}

function pinnacleCard(g, id, act) {
  const loom = g.player.loom, final = id === FINAL_BOSS, zone = pinnacleZone(id), foe = ENEMIES[id];
  const ready = final ? canFaceKhaos(loom) : canChallenge(loom, id);
  const cost = final
    ? `Tokens ${loom.tokens.length} / ${PINNACLE_IDS.length}`
    : `${PINNACLE[id].shard} ${loom.shards[id]} / ${SHARDS_NEEDED} · threads ${PINNACLE[id].tiers.join('–')}`;
  return h('button', {
    class: `zone-card pinnacle ${ready ? '' : 'locked'} ${loom.slain.includes(id) ? 'done' : ''}`, style: `--c:${zone.glow}`,
    disabled: ready ? null : 'disabled', onclick: () => act(challenge(g, id)),
  },
  h('i', { class: 'zone-art', style: swatch(zone) }, bestiary(id)),
  h('b', {}, foe.name), h('small', {}, `${foe.title} · level ${zone.level}`),
  h('span', {}, `${loom.slain.includes(id) ? '✓ ' : ''}${cost}`));
}

function loomSection(g, act, refresh) {
  const loom = g.player.loom;
  if (!loom.opened) return [h('h3', {}, ACT_NAMES[4]), h('p', { class: 'hint' }, 'Beyond the Thunder Throne something waits that even the gods feared. Finish what you swore.')];
  const threads = [...loom.threads].sort((a, b) => b.tier - a.tier);
  return [
    h('h3', {}, `${ACT_NAMES[4]} — the Loom of the Moirai`,
      g.zone === HUB ? null : h('button', { class: 'inline', onclick: () => act(travelTo(g, HUB.id)) }, 'Return to the Loom')),
    h('p', { class: 'hint' }, `Each thread reopens a place you have been, harder and richer. Walk it to its end to earn another — and shards of the first things. ${loom.threads.length} / ${MAX_THREADS} threads held.`),
    weaveRow(g, refresh),
    h('div', { class: 'zone-row threads' }, threads.map(t => threadCard(g, t, act))),
    h('h3', {}, 'The First Things'),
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
    h('h2', {}, 'THE WORLD', h('small', {}, `${g.player.story.cleared} of ${CAMPAIGN.length} zones conquered`)),
    ...[1, 2, 3].flatMap(a => actRow(g, a, act)),
    ...loomSection(g, act, refresh));
}
