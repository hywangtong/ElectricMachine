const ratedSlip = 0.04;
const ratedTorque = 30;
const rotorResistance = 0.12;
const leakageReactance = 0.6;
const ratedRatio = (ratedSlip * leakageReactance) / rotorResistance;

export const motor = Object.freeze({
  synchronousSpeed: 1500,
  ratedSlip,
  ratedTorque,
  rotorResistance,
  leakageReactance,
  maximumTorque: (ratedTorque * (1 + ratedRatio ** 2)) / (2 * ratedRatio),
});

export const timeStep = 0.02;

export function startingResistance(targetTorque) {
  return (
    (motor.ratedTorque / (motor.ratedSlip * targetTorque) - 1) *
    motor.rotorResistance
  );
}

export function operatingPoint(speed, initialResistance) {
  const slip = 1 - speed / motor.synchronousSpeed;
  // Scale total rotor resistance with slip until the wipers reach zero.
  const total = (motor.rotorResistance + initialResistance) * slip;
  const external = Math.max(0, total - motor.rotorResistance);
  const ratio =
    (slip * motor.leakageReactance) / (motor.rotorResistance + external);
  const torque = (2 * motor.maximumTorque * ratio) / (1 + ratio ** 2);
  return { external, torque };
}

export function startingSpeeds(initialResistance) {
  const ratedSpeed = motor.synchronousSpeed * (1 - motor.ratedSlip);
  const speeds = [0];
  let speed = 0;
  while (ratedSpeed - speed > 0.1) {
    const { torque } = operatingPoint(speed, initialResistance);
    speed = Math.min(
      ratedSpeed,
      speed + 20 * (torque - motor.ratedTorque) * timeStep,
    );
    speeds.push(speed);
  }
  speeds.push(ratedSpeed);
  return speeds;
}
