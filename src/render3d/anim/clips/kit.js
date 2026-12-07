// Pose shorthands for authoring clips (conventions: anim/skeleton.js). All return plain objects
// to spread into a key's pose.

/** Right arm: swing z (forward +), spread out, yaw across the chest, elbow bend. */
export const armR = (z, spread = 0, across = 0, elbow = 0.3) => ({ 'upperArm.R': [-spread, across, z], 'lowerArm.R': [0, 0, elbow] });
/** Left arm, same meaning of every argument as armR. */
export const armL = (z, spread = 0, across = 0, elbow = 0.3) => ({ 'upperArm.L': [spread, -across, z], 'lowerArm.L': [0, 0, elbow] });
/** Both arms the same. */
export const arms = (z, spread = 0, across = 0, elbow = 0.3) => ({ ...armR(z, spread, across, elbow), ...armL(z, spread, across, elbow) });

/** One leg: thigh swing (forward +), knee bend (positive bends), spread; the foot stays level. */
const leg = s => (thigh, knee = 0, spread = 0) => ({
  [`thigh.${s}`]: [s === 'R' ? -spread : spread, 0, thigh], [`shin.${s}`]: [0, 0, -knee], [`foot.${s}`]: [0, 0, knee - thigh],
});
export const legR = leg('R');
export const legL = leg('L');
/** Feet together, straight legs. */
export const legsRest = () => ({ ...legL(0, 0, 0.06), ...legR(0, 0, 0.06) });
/** Lunge: left foot forward, right foot back. */
export const lunge = (k = 1) => ({ ...legL(0.55 * k, 0.5 * k, 0.08), ...legR(-0.4 * k, 0.15 * k, 0.08) });

/**
 * Upper body: twist (+ right shoulder forward), bend (− forward), head tilt (+ up). The neck
 * counter-turns most of the twist so the eyes stay on the target.
 */
export function torso(twist = 0, bend = 0, head = 0) {
  return {
    spine: [0, twist * 0.45, bend * 0.55], chest: [0, twist * 0.55, bend * 0.45],
    neck: [0, -twist * 0.55, -bend * 0.3], head: [0, -twist * 0.3, head - bend * 0.25],
  };
}

/** Whole-body lean at the feet (+ back). */
export const lean = z => ({ root: [0, 0, z] });
