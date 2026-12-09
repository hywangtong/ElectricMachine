// Per-phase, linear steady-state teaching example. X2 is at stator frequency.
export function referral(s, ke = 2, m2 = 3) {
  if (!(s > 0 && s <= 1) || !(ke > 0) || !(m2 > 0))
    throw new RangeError('Expected 0 < s <= 1 and positive winding ratios');
  const f1 = 50;
  const e2 = 100;
  const r2 = 1;
  const x2 = 4;
  const ki = (3 / m2) * ke;
  const kz = ke * ki;
  const i2 = e2 / Math.hypot(r2 / s, x2);
  return {
    s,
    ke,
    ki,
    kz,
    m2,
    f1,
    e2,
    r2,
    x2,
    f2: s * f1,
    e2s: s * e2,
    x2s: s * x2,
    equivalentResistance: r2 / s,
    mechanicalResistance: ((1 - s) / s) * r2,
    e1: ke * e2,
    totalVoltageRatio: ke / s,
    i2,
    referredCurrent: i2 / ki,
    referredResistance: kz * r2,
    referredReactance: kz * x2,
  };
}
