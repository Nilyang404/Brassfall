// Builds every registered model headlessly and runs its animation through every state,
// checking for exceptions, NaNs and sizes that do not match the monster's collision radius.
//   node tools/model-smoke.mjs [set|id ...]     e.g.  node tools/model-smoke.mjs ch1
// Extra sets: casters (totems, mines, traps), minions, markers, cast (hero rigs: skeleton, every clip, family, skill).
globalThis.document = { createElementNS: () => ({ style: {}, addEventListener() {}, removeEventListener() {}, setAttribute() {} }), createElement: () => ({ style: {}, getContext: () => null }) };
const THREE = await import('three');
const { ENEMIES } = await import('../src/data/enemies.js');
const { HEROES, MONSTER_MODELS, SETS, CASTER_MODELS, CASTER_SETS } = await import('../src/render3d/models/index.js');
const { smokeCaster, smokeHeroCasts } = await import('./smoke-casters.mjs');

const STATES = ['idle', 'windup', 'aim', 'wind', 'charge', 'rest', 'cast', 'vanish', 'fuse', 'chase', 'volley', 'spiral', 'slam', 'summon', 'nova', 'cone', 'rain', 'blink', 'beam'];
const want = process.argv.slice(2);
const EXTRA = { casters: [...CASTER_SETS.totems, ...CASTER_SETS.mines, ...CASTER_SETS.traps], minions: CASTER_SETS.minions, markers: CASTER_SETS.markers, cast: Object.keys(HEROES).map(h => `cast:${h}`) };
const ALL_EXTRA = [...EXTRA.casters, ...EXTRA.minions, ...EXTRA.markers, ...EXTRA.cast];
const ids = want.length ? want.flatMap(w => SETS[w] || EXTRA[w] || [w]) : [...Object.keys(HEROES), ...Object.keys(MONSTER_MODELS), ...ALL_EXTRA];
let bad = 0;
const fail = (id, msg) => { bad++; process.stdout.write(`FAIL ${id}: ${msg}\n`); };

function finite(root) {
  root.updateMatrixWorld(true);
  let ok = true;
  root.traverse(o => { if (o.matrixWorld.elements.some(v => !Number.isFinite(v))) ok = false; });
  return ok;
}

const trace = err => err.stack.split('\n').slice(0, 3).join(' | ');
const ctx = { finite, fail, out: line => process.stdout.write(`${line}\n`) };
for (const id of ids) {
  if (Object.hasOwn(CASTER_MODELS, id)) {
    try { smokeCaster(id, ctx); } catch (err) { fail(id, trace(err)); }
    continue;
  }
  if (id.startsWith('cast:')) {
    const h = id.slice(5);
    try { if (HEROES[h]) smokeHeroCasts(h, HEROES[h], ctx); else fail(id, 'no hero'); } catch (err) { fail(id, trace(err)); }
    continue;
  }
  const hero = Object.hasOwn(HEROES, id);
  const make = hero ? HEROES[id] : MONSTER_MODELS[id];
  if (!make) { fail(id, 'no model registered'); continue; }
  try {
    const m = make();
    if (!m.root || typeof m.anim !== 'function') { fail(id, 'must return { root, anim }'); continue; }
    if (hero) {
      if (!m.metal || !m.accent) fail(id, 'hero must return metal and accent materials');
      for (const p of [{}, { moving: true }, { dash: { t: 0.1 } }, { castAnim: 0.12 }, { channel: true, spin: 2 }, { castAnim: 0.1, castType: 'slam' }, { castAnim: 0.1, castType: 'projectile' }]) {
        for (const t of [0, 0.37, 1.9]) m.anim({ classId: id, moving: false, walk: t * 14, castAnim: 0, dash: null, channel: false, spin: 0, ...p }, t);
        if (!finite(m.root)) fail(id, `NaN transform with ${JSON.stringify(p)}`);
      }
    } else {
      const def = ENEMIES[id];
      if (!def) { fail(id, 'no ENEMIES entry'); continue; }
      if (!Array.isArray(m.mats) || !m.aura) fail(id, 'monster must be built with finish(root, mats, anim)');
      for (const state of STATES) for (const move of [0, 1]) for (const life of [1, 0.2]) {
        m.anim({ def, state, st: 0.2, anim: 1.37 + move, ang: 0.4, life, maxLife: 1, fireT: 0.7, phase: life < 0.5 ? 2 : 0, enraged: life < 0.5, speed: def.speed, r: def.r }, { move });
        if (!finite(m.root)) fail(id, `NaN transform in state ${state}`);
      }
      m.anim({ def, state: 'idle', st: 0, anim: 0, ang: 0, life: 1, maxLife: 1, fireT: 0, phase: 0, speed: def.speed, r: def.r }, { move: 0 });
      m.aura.visible = false;
      const box = new THREE.Box3().setFromObject(m.root);
      const h = box.max.y, foot = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2;
      let meshes = 0; m.root.traverse(o => { if (o.isMesh) meshes++; });
      const note = `${id.padEnd(13)} r=${String(def.r).padStart(3)} height=${h.toFixed(0).padStart(4)} footprint=${foot.toFixed(0).padStart(4)} meshes=${meshes}`;
      process.stdout.write(`${note}\n`);
      if (box.min.y < -3) fail(id, `sinks below the ground (min y ${box.min.y.toFixed(1)})`);
      if (foot > def.r * 3.2) fail(id, `footprint ${foot.toFixed(0)} is much wider than its radius ${def.r}`);
      if (meshes > 700) fail(id, `${meshes} meshes is too heavy (keep under 700 incl. outlines)`);
    }
  } catch (err) {
    fail(id, err.stack.split('\n').slice(0, 3).join(' | '));
  }
}
process.stdout.write(bad ? `${bad} problem(s)\n` : `ok: ${ids.length} models\n`);
process.exitCode = bad ? 1 : 0;
