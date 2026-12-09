export const N0 = 3000;

// Positive rotation follows the stator field; Rm is expressed in units of R2'.
export function operatingState(s) {
  const state =
    s < 0
      ? 'generating'
      : s === 0
        ? 'synchronous'
        : s === 1
          ? 'blocked'
          : s > 1
            ? 'plugging'
            : 'motoring';
  return {
    s,
    state,
    n: N0 * (1 - s),
    relativeSpeed: N0 * s,
    rm: s === 0 ? null : (1 - s) / s,
    torqueSign: Math.sign(s),
    mechanicalSign: Math.sign(s * (1 - s)),
  };
}

// All motion uses the same slowed clock: one synchronous revolution in 8 s.
export function advanceAngles(field, rotor, s, dt) {
  const step = (360 / 8) * dt;
  return { field: (field + step) % 360, rotor: (rotor + step * (1 - s)) % 360 };
}
