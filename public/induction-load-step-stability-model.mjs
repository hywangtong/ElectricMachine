export const LOAD_STEP_MOTOR = Object.freeze({
  phaseVoltage: 380,
  frequency: 50,
  polePairs: 1,
  synchronousSpeed: 3000,
  statorResistance: 0.4,
  statorLeakageReactance: 1,
  magnetizingResistance: 4,
  magnetizingReactance: 40,
  rotorResistance: 0.4,
  rotorLeakageReactance: 1,
  rotorStandstillEmf: 146.65,
  rotorCurrentRatio: 2,
  rotorRadius: 0.1,
  inertia: 0.5,
  initialLoadTorque: 100,
  finalLoadTorque: 40,
});

export const LOAD_STEP_DURATION = 0.28;
export const LOAD_STEP_SLOWDOWN = 24;

const synchronousAngularSpeed =
  (2 * Math.PI * LOAD_STEP_MOTOR.synchronousSpeed) / 60;
const divide = (a, b) => {
  const denominator = b[0] ** 2 + b[1] ** 2;
  return [
    (a[0] * b[0] + a[1] * b[1]) / denominator,
    (a[1] * b[0] - a[0] * b[1]) / denominator,
  ];
};
const multiply = (a, b) => [
  a[0] * b[0] - a[1] * b[1],
  a[0] * b[1] + a[1] * b[0],
];
const magnitude = (value) => Math.hypot(value[0], value[1]);

export function loadStepCircuitState(slip) {
  if (!(slip > 0 && slip <= 1))
    throw new RangeError('This motoring model requires 0 < s <= 1.');
  const m = LOAD_STEP_MOTOR;
  const stator = [m.statorResistance, m.statorLeakageReactance];
  const magnetizing = [m.magnetizingResistance, m.magnetizingReactance];
  const rotor = [m.rotorResistance / slip, m.rotorLeakageReactance];
  const parallel = divide(multiply(magnetizing, rotor), [
    magnetizing[0] + rotor[0],
    magnetizing[1] + rotor[1],
  ]);
  const inputCurrent = divide(
    [m.phaseVoltage, 0],
    [stator[0] + parallel[0], stator[1] + parallel[1]],
  );
  const statorDrop = multiply(inputCurrent, stator);
  const airGapEmf = [m.phaseVoltage - statorDrop[0], -statorDrop[1]];
  const rotorCurrent = divide(airGapEmf, rotor);
  const rotorCurrentSquared = rotorCurrent[0] ** 2 + rotorCurrent[1] ** 2;
  const electromagneticPower =
    (3 * rotorCurrentSquared * m.rotorResistance) / slip;
  return {
    slip,
    speed: m.synchronousSpeed * (1 - slip),
    angularSpeed: synchronousAngularSpeed * (1 - slip),
    electromagneticTorque: electromagneticPower / synchronousAngularSpeed,
    outputTorque: electromagneticPower / synchronousAngularSpeed,
    statorCurrent: magnitude(inputCurrent),
    referredRotorCurrent: Math.sqrt(rotorCurrentSquared),
    rotorCurrent: m.rotorCurrentRatio * Math.sqrt(rotorCurrentSquared),
    referredRotorEmf: magnitude(airGapEmf),
    rotorEmf: slip * m.rotorStandstillEmf,
    rotorFrequency: slip * m.frequency,
    mechanicalResistance: (m.rotorResistance * (1 - slip)) / slip,
    electromagneticPower,
    mechanicalPower: electromagneticPower * (1 - slip),
    electromagneticForce:
      electromagneticPower / synchronousAngularSpeed / m.rotorRadius,
  };
}

export function loadStepSteadyState(loadTorque) {
  let lower = 0.00001;
  let upper = 0.2;
  for (let iteration = 0; iteration < 56; iteration++) {
    const middle = (lower + upper) / 2;
    if (loadStepCircuitState(middle).electromagneticTorque < loadTorque)
      lower = middle;
    else upper = middle;
  }
  const state = loadStepCircuitState((lower + upper) / 2);
  return {
    ...state,
    loadTorque,
    loadForce: loadTorque / LOAD_STEP_MOTOR.rotorRadius,
    acceleration: 0,
  };
}

export const INITIAL_LOAD_STEP_STATE = loadStepSteadyState(
  LOAD_STEP_MOTOR.initialLoadTorque,
);
export const FINAL_LOAD_STEP_STATE = loadStepSteadyState(
  LOAD_STEP_MOTOR.finalLoadTorque,
);

const integrationStep = 0.0001;
const speedSamples = [INITIAL_LOAD_STEP_STATE.angularSpeed];
for (
  let sample = 1;
  sample <= Math.round(LOAD_STEP_DURATION / integrationStep);
  sample++
) {
  const angularSpeed = speedSamples[sample - 1];
  const slip = 1 - angularSpeed / synchronousAngularSpeed;
  const torque = loadStepCircuitState(slip).electromagneticTorque;
  const acceleration =
    (torque - LOAD_STEP_MOTOR.finalLoadTorque) / LOAD_STEP_MOTOR.inertia;
  speedSamples.push(angularSpeed + acceleration * integrationStep);
}

export function loadStepTransientState(time) {
  if (time < 0) return INITIAL_LOAD_STEP_STATE;
  if (time >= LOAD_STEP_DURATION) return FINAL_LOAD_STEP_STATE;
  const position = time / integrationStep;
  const index = Math.floor(position);
  const fraction = position - index;
  const angularSpeed =
    speedSamples[index] * (1 - fraction) + speedSamples[index + 1] * fraction;
  const state = loadStepCircuitState(
    1 - angularSpeed / synchronousAngularSpeed,
  );
  return {
    ...state,
    loadTorque: LOAD_STEP_MOTOR.finalLoadTorque,
    loadForce: LOAD_STEP_MOTOR.finalLoadTorque / LOAD_STEP_MOTOR.rotorRadius,
    acceleration:
      (state.electromagneticTorque - LOAD_STEP_MOTOR.finalLoadTorque) /
      LOAD_STEP_MOTOR.inertia,
  };
}

export function loadStepRotorAngle(angle, speed, elapsed) {
  const synchronousDegreesPerSecond = 360 / 8;
  return (
    (angle +
      synchronousDegreesPerSecond *
        (speed / LOAD_STEP_MOTOR.synchronousSpeed) *
        elapsed) %
    360
  );
}
