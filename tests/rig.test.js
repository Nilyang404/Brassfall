// Hero skeleton and animation clips: every hero binds the shared skeleton, every clip compiles and
// samples finite values, every roster skill maps to a clip, speed / rapid / trigger rules hold.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// three's texture loader touches the DOM when a material is painted
globalThis.document ??= { createElementNS: () => ({ style: {}, addEventListener() {}, removeEventListener() {}, setAttribute() {} }), createElement: () => ({ style: {}, getContext: () => null }) };
const THREE = await import('three');
const { HEROES } = await import('../src/render3d/models/index.js');
const { BONE_NAMES } = await import('../src/render3d/anim/skeleton.js');
const { CHANNELS, defineClip, mirrorClip, newPose, sample } = await import('../src/render3d/anim/clip.js');
const { ACTION_CLIPS, CLIPS, getClip } = await import('../src/render3d/anim/library.js');
const { BY_ID, actionOf, playbackRate, resolveClip } = await import('../src/render3d/anim/skillAnims.js');
const { MIN_ANIM_TIME, RAPID_HOLD, startPose, updatePose } = await import('../src/game/skills/pose.js');

const roster = JSON.parse(readFileSync(new URL('../docs/roster.json', import.meta.url), 'utf8'));
const base = id => ({ classId: id, moving: false, walk: 0, dash: null, channel: false, spin: 0, castAnim: 0 });
const finiteTree = root => {
  root.updateMatrixWorld(true);
  let ok = true;
  root.traverse(o => { if (o.matrixWorld.elements.some(v => !Number.isFinite(v))) ok = false; });
  return ok;
};
const CTX = { main: null, bow: false, right: false, alt: 1, count: 0 };
const pick = (cast, ctx = {}) => resolveClip(cast, { ...CTX, ...ctx }, CLIPS);

test('every hero binds the shared skeleton and hangs every mesh (and its ink) off a bone', () => {
  for (const id of Object.keys(HEROES)) {
    const m = HEROES[id]();
    assert.ok(m.rig && m.rig.skeleton instanceof THREE.Skeleton, `${id} skeleton`);
    for (const n of BONE_NAMES) assert.ok(m.rig.bones[n] && m.rig.bones[n].isBone, `${id} bone ${n}`);
    m.root.traverse(o => {
      if (!o.isMesh) return;
      let a = o.parent;
      while (a && !a.isBone) a = a.parent;
      assert.ok(a || o.parent === m.root, `${id}: a mesh is not attached to a bone`);
    });
  }
});

test('clips compile, sample finite values and mirror to the other hand', () => {
  const out = newPose();
  for (const [name, clip] of Object.entries(CLIPS)) {
    assert.ok(clip.len > 0 && clip.channels.length > 0, name);
    for (let t = 0; t <= 1.0001; t += 0.05) {
      sample(clip, t, out);
      for (const ch of clip.channels) assert.ok([...out[ch]].every(Number.isFinite), `${name} ${ch} @${t}`);
    }
  }
  const m = mirrorClip(CLIPS.castBolt);
  assert.ok(m.channels.includes('upperArm.L') && !m.channels.includes('wpn'));
  const a = sample(CLIPS.castBolt, 0.45, newPose()), b = sample(m, 0.45, newPose());
  assert.deepEqual([...b['upperArm.L']], [-a['upperArm.R'][0] || 0, -a['upperArm.R'][1] || 0, a['upperArm.R'][2]]);
  assert.throws(() => defineClip('bad', {}, [[0, { nose: [0, 0, 0] }], [1, {}]]), /unknown channel/);
  assert.throws(() => defineClip('bad', {}, [[0.5, {}], [0.2, {}]]), /rise/);
  assert.ok(CHANNELS.includes('socket.R'));
});

test('the clip library has a clip per skill family', () => {
  const need = ['idle', 'run', 'dash', 'hurt', 'die', 'thrust', 'slashA', 'slashB', 'cleave', 'slam', 'spin', 'bowShot', 'heavyShot',
    'throw', 'castBolt', 'castArea', 'channel', 'summon', 'warcry', 'leap', 'charge', 'guard', 'curse', 'place'];
  for (const n of need) assert.ok(getClip(n), n);
  assert.ok(ACTION_CLIPS.length >= 30);
  for (const n of ACTION_CLIPS) {
    const c = CLIPS[n];
    if (!c.hold && !c.loop) assert.ok(c.impact === undefined || (c.impact > 0.2 && c.impact < 0.8), `${n} impact`);
  }
});

test('every roster active maps to a clip; reservations play none', () => {
  for (const a of roster.actives) {
    assert.ok(Object.hasOwn(BY_ID, a.id), `${a.id} has no entry in skillAnims BY_ID`);
    for (const ctx of [{}, { main: 'sword', right: true }, { main: 'bow', bow: true }, { main: 'staff', right: true }]) {
      const r = pick({ skillId: a.id, kind: a.kind }, ctx);
      assert.ok(r && CLIPS[r.name], `${a.id} → ${r && r.name}`);
    }
  }
  for (const r of roster.reservations) assert.equal(pick({ skillId: r.id, kind: r.kind }), null, r.id);
  assert.equal(pick({ kind: 'aura' }), null);
  assert.equal(pick({ skillId: 'somethingNew', kind: 'spell' }).name, 'castBolt');
  assert.equal(pick({ skillId: 'somethingNew', family: 'slam', kind: 'attack' }).name, 'slam');
});

test('actions are weapon-aware and alternate', () => {
  const strike = { family: 'strike', kind: 'attack' };
  assert.equal(pick(strike, { main: 'spear', right: true }).name, 'thrust');
  assert.equal(pick(strike, { main: 'sword', right: true, alt: 1 }).name, 'slashA');
  assert.equal(pick(strike, { main: 'sword', right: true, alt: -1 }).name, 'slashB');
  assert.equal(pick(strike, { main: 'staff', right: true }).name, 'cleave');
  assert.deepEqual(pick(strike, { alt: -1 }), { name: 'jab', mirror: true });
  assert.equal(pick({ skillId: 'pankration' }, { count: 4 }).name, 'uppercut');
  assert.equal(pick({ skillId: 'splitShot' }, { main: 'bow', bow: true }).name, 'bowQuick');
  assert.equal(pick({ skillId: 'splitShot' }).name, 'throw');
  assert.equal(pick({ skillId: 'arrowRain' }).name, 'lob');
  assert.equal(pick({ skillId: 'stolenSpark' }, { main: 'staff', right: true }).name, 'castStaff');
  assert.deepEqual(pick({ skillId: 'stolenSpark' }, { main: 'sword', right: true }), { name: 'castBolt', mirror: true });
  assert.deepEqual(pick({ skillId: 'stolenSpark' }), { name: 'castBolt', mirror: false });
});

test('placed forms override the skill: totems are planted, mines and traps tossed', () => {
  assert.equal(actionOf({ skillId: 'stolenSpark', form: 'totem' }), 'place');
  assert.equal(actionOf({ skillId: 'stolenSpark', form: 'mine' }), 'throw');
  assert.equal(actionOf({ skillId: 'spearThrust', form: 'trap' }), 'throw');
});

test('a clip plays over the use time: rate = clip length / use time', () => {
  const clip = CLIPS.slashA;
  assert.equal(playbackRate(clip, clip.len), 1);
  assert.ok(Math.abs(playbackRate(clip, clip.len / 2) - 2) < 1e-9);
  assert.ok(playbackRate(clip, 0.2) > playbackRate(clip, 0.4));
  assert.equal(playbackRate(clip, 0), 1);
});

const skill = { id: 'spearThrust', kind: 'attack', type: 'thrust', tags: ['attack', 'melee'] };
const player = () => ({ equipment: {}, castAnim: 0, castLeft: 0 });

test('startPose runs the clip for slow uses and holds a rapid pose for very fast ones', () => {
  const p = player();
  assert.equal(startPose(p, skill, null, 0.5), 'clip');
  assert.equal(p.castTime, 0.5); assert.ok(p.castAnim > 0); assert.equal(p.castSkill, 'spearThrust');
  updatePose(p, 0.25, 1);
  assert.ok(Math.abs(p.castAnim - 0.5) < 1e-9, 'progress follows the use time');
  const q = player();
  assert.equal(startPose(q, skill, null, MIN_ANIM_TIME * 0.5), 'rapid');
  assert.equal(q.castAnim, 0); assert.equal(q.castRapid, RAPID_HOLD);
  startPose(q, skill, null, MIN_ANIM_TIME * 0.5);
  assert.equal(q.castAnim, 0, 'a rapid use does not restart the clip');
  updatePose(q, RAPID_HOLD / 2, 1);
  assert.ok(q.castRapid > 0);
  updatePose(q, RAPID_HOLD, 1.2);
  assert.equal(q.castRapid, 0);
  assert.ok(MIN_ANIM_TIME >= 0.12 && MIN_ANIM_TIME <= 0.15);
});

test('triggered casts never pose the hero', () => {
  const p = player();
  assert.equal(startPose(p, skill, null, 0.5, { source: 'trigger' }), null);
  assert.equal(p.castAnim, 0);
  assert.equal(p.castSkill, undefined);
});

test('whirl channels turn the hero', () => {
  const p = { ...player(), channel: true, castType: 'whirl', spin: 0 };
  updatePose(p, 0.1, 1);
  assert.ok(p.spin > 2);
});

test('heroes pose without NaNs: clips, rapid loop, channel, hurt and death', () => {
  for (const id of Object.keys(HEROES)) {
    const m = HEROES[id]();
    for (const name of ['thrust', 'slam', 'bowShot', 'leap', 'castArea']) {
      for (const t of [0.1, 0.42, 0.9]) m.anim({ ...base(id), animClip: name, castAnim: t }, t);
      assert.ok(finiteTree(m.root), `${id} ${name}`);
    }
    for (let i = 0; i < 6; i++) m.anim({ ...base(id), castSkill: 'spearThrust', castRapid: 0.2 }, 2 + i * 0.03);
    m.anim({ ...base(id), castSkill: 'kouretes', castFamily: 'spin', channel: true, spin: 3, hurtAnim: 0.8 }, 3);
    assert.ok(finiteTree(m.root), `${id} rapid / channel`);
    m.anim({ ...base(id), dead: true, dieAnim: 1 }, 4);
    assert.ok(m.rig.bones.root.rotation.z > 1.2, `${id} lies down when dead`);
    m.anim(base(id), 6);
    assert.ok(Math.abs(m.rig.bones.root.rotation.z) < 0.1, `${id} stands again`);
  }
});

test('the hurt flinch and the cast layer move the upper body', () => {
  const m = HEROES.hoplite();
  m.anim(base('hoplite'), 1);
  const rest = m.rig.bones.spine.rotation.z;
  m.anim({ ...base('hoplite'), hurtAnim: 1 }, 1.016);
  assert.ok(m.rig.bones.spine.rotation.z > rest + 0.2, 'flinch bends back');
  m.anim({ ...base('hoplite'), animClip: 'slam', castAnim: 0.52 }, 1.03);
  assert.ok(m.rig.bones['upperArm.R'].rotation.z > 0.5 && m.rig.bones.root.position.y < -2, 'slam impact: arms down, body dropped');
});
