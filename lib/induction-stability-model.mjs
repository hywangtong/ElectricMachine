export const criticalSlip = 0.25;
export const maximumTorque = 2;
export const loadTorque = 1.3;
export const criticalSpeed = 1 - criticalSlip;
export const motionGain = 0.16;

/** @param {number} speed Normalized speed n/n₀. */
export function motorTorque(speed) {
  const slip = 1 - speed;
  if (slip <= 0) return 0;
  return (2 * maximumTorque) / (slip / criticalSlip + criticalSlip / slip);
}

export function operatingPoints() {
  const coefficient = ((2 * maximumTorque) / loadTorque) * criticalSlip;
  const discriminant = coefficient ** 2 - 4 * criticalSlip ** 2;
  const root = Math.sqrt(discriminant);
  const stableSlip = (coefficient - root) / 2;
  const unstableSlip = (coefficient + root) / 2;
  return { a: 1 - stableSlip, b: 1 - unstableSlip };
}

/**
 * Advance the normalized mechanical equation dn/dτ = k(T − T_L).
 * Stop exactly at the high-speed equilibrium or at standstill.
 * @param {number} speed
 * @param {number} seconds
 */
export function stepOperatingPoint(speed, seconds) {
  const points = operatingPoints();
  const torqueDifference = motorTorque(speed) - loadTorque;
  if (Math.abs(torqueDifference) < 1e-12) {
    return { speed, status: 'balanced' };
  }
  let next = speed + motionGain * seconds * torqueDifference;
  let status = 'moving';
  if (next <= 0) {
    next = 0;
    status = 'stalled';
  } else if (
    (speed < points.a && next >= points.a) ||
    (speed > points.a && next <= points.a) ||
    Math.abs(next - points.a) < 5e-4
  ) {
    next = points.a;
    status = 'settled';
  } else {
    next = Math.min(1, next);
  }
  return { speed: next, status };
}
