export const F1 = 50;
export const POLE_PAIRS = 1;
export const N0 = (60 * F1) / POLE_PAIRS;
export const E20 = 100;
export const X20 = 10;
export const SLOWDOWN = 100;

export function rotorRelations(speed) {
  const n = Math.min(N0, Math.max(0, speed));
  const s = (N0 - n) / N0;
  return {
    n,
    s,
    relativeSpeed: N0 - n,
    f2: s * F1,
    e2s: s * E20,
    x2s: s * X20,
  };
}

// Angles are mechanical radians; one pole pair makes electrical angle equal.
export function advanceAngles(field, rotor, seconds, speed) {
  const { n } = rotorRelations(speed);
  const factor = (2 * Math.PI * seconds) / (60 * SLOWDOWN);
  return { field: field + N0 * factor, rotor: rotor + n * factor };
}

export function viewAngles(field, rotor, referenceAngle) {
  return {
    stator: -referenceAngle,
    rotor: rotor - referenceAngle,
    field: field - referenceAngle,
  };
}

// Instantaneous phase emf divided by the standstill peak sqrt(2) E20.
export function normalizedEmf(s, relativeAngle) {
  return s * Math.sin(POLE_PAIRS * relativeAngle);
}
