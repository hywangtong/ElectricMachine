export const TURN = 2 * Math.PI;
export const BAR_COUNT = 16;

// Same two-pole, parallel-flux section as lesson 09. Angles are positive CCW.
// A rotor bar sees alpha decrease with time: cos(alpha + phi) lags cos(alpha).
export function barComponents(position, fieldAngle, lag) {
  const alpha = position - fieldAngle;
  const emf = Math.cos(alpha);
  const active = Math.cos(lag) * emf;
  const reactive = -Math.sin(lag) * Math.sin(alpha);
  const total = active + reactive;
  return { emf, active, reactive, total };
}

export function barForce(position, fieldAngle, current) {
  const x = -Math.sin(fieldAngle) * current;
  const y = Math.cos(fieldAngle) * current;
  return {
    x,
    y,
    torque: Math.cos(position) * y - Math.sin(position) * x,
  };
}

export function torqueSums(fieldAngle, rotorAngle, lag) {
  const sums = { total: 0, active: 0, reactive: 0 };
  for (let index = 0; index < BAR_COUNT; index++) {
    const position = rotorAngle + (index * TURN) / BAR_COUNT;
    const values = barComponents(position, fieldAngle, lag);
    for (const key of Object.keys(sums)) {
      // N/2 is the sum of cos² for uniformly spaced bars; T0 is at phi=0.
      sums[key] +=
        barForce(position, fieldAngle, values[key]).torque / (BAR_COUNT / 2);
    }
  }
  return sums;
}
