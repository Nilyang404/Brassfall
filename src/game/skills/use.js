// Using a skill once it is paid for: either put down a placed caster (form) or run the executor,
// with its repeats. Shared by the player, placed casters and triggers.
import { EXECUTE } from './executors/index.js';
import { schedule } from './hits.js';
import { placeCasters } from './placed.js';

export const REPEAT_GAP = 0.14;

/** Run a skill's executor from a caster, then its repeats (Echo, Antiphon, Hundred Hands…). */
export function execute(g, caster, skill, aim) {
  const run = EXECUTE[skill.type];
  if (!run) throw new Error(`skills: no executor "${skill.type}" for ${skill.id}`);
  run(g, caster, skill, aim);
  const n = caster.repeat === 0 ? caster.sheet.repeat : 0;
  const escalate = (caster.grants && caster.grants.escalate) || 0;
  for (let i = 1; i <= n; i++) {
    const again = { ...caster, repeat: i, mult: caster.mult * (1 + escalate * i) };
    schedule(g, REPEAT_GAP * i, () => {
      if (caster.kind === 'player' || caster.kind === 'trigger') { if (g.player.dead) return; again.x = g.player.x; again.y = g.player.y; }
      run(g, again, skill, aim);
    });
  }
  // Echo: an aftershock where the skill was used, at a share of its damage
  const shock = caster.repeat === 0 && caster.grants ? caster.grants.aftershock || 0 : 0;
  if (shock > 0) schedule(g, AFTERSHOCK_DELAY, () => run(g, { ...caster, repeat: n + 1, mult: caster.mult * shock }, skill, aim));
}

export const AFTERSHOCK_DELAY = 0.4;

/** Use a skill: a form makes it a placed caster, otherwise the executor runs. */
export function useSkill(g, caster, skill, aim, cast) {
  const form = cast && cast.form;
  if (form) placeCasters(g, caster, skill, aim, form, cast.formBy);
  else execute(g, caster, skill, aim);
}
