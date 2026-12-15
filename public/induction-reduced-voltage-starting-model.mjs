export const STARTING_MOTOR = Object.freeze({
  lineVoltage: 380,
  phaseVoltage: 220,
  frequency: 50,
  polePairs: 2,
  synchronousSpeed: 1500,
  ratedSpeed: 1478,
  equivalentRatedEmf: 202,
  statorResistance: 0.7,
  statorLeakageReactance: 1.2,
  startingResistance: 1.2,
  startingReactance: 1.5,
  bypassEmf: 150,
  startingTimeConstant: 5,
  bypassTimeConstant: 1.2,
});

export const STARTING_TIME_STEP = 0.005;
export const STARTING_SETTLING_TIME = 6;

const multiply = (a, b) => [
  a[0] * b[0] - a[1] * b[1],
  a[0] * b[1] + a[1] * b[0],
];
const divide = (a, b) => {
  const denominator = b[0] ** 2 + b[1] ** 2;
  return [
    (a[0] * b[0] + a[1] * b[1]) / denominator,
    (a[1] * b[0] - a[0] * b[1]) / denominator,
  ];
};
const magnitude = (value) => Math.hypot(value[0], value[1]);

export function startingOperatingPoint(
  speed,
  powered = true,
  bypassed = false,
) {
  const m = STARTING_MOTOR;
  if (!powered) {
    return {
      speed: 0,
      slip: 1,
      emf: 0,
      statorCurrent: 0,
      terminalVoltage: 0,
      statorDrop: 0,
      startingDrop: 0,
      bypassed: false,
      voltageResidual: 0,
    };
  }
  const boundedSpeed = Math.max(0, Math.min(m.ratedSpeed, speed));
  const emf = (m.equivalentRatedEmf * boundedSpeed) / m.ratedSpeed;
  const external = bypassed
    ? [0, 0]
    : [m.startingResistance, m.startingReactance];
  const stator = [m.statorResistance, m.statorLeakageReactance];
  const inputCurrent = divide(
    [m.phaseVoltage - emf, 0],
    [stator[0] + external[0], stator[1] + external[1]],
  );
  const internalDrop = multiply(inputCurrent, stator);
  const externalDrop = multiply(inputCurrent, external);
  const terminalVoltage = [emf + internalDrop[0], internalDrop[1]];
  return {
    speed: boundedSpeed,
    slip: 1 - boundedSpeed / m.synchronousSpeed,
    emf,
    statorCurrent: magnitude(inputCurrent),
    terminalVoltage: magnitude(terminalVoltage),
    statorDrop: magnitude(internalDrop),
    startingDrop: magnitude(externalDrop),
    bypassed,
    voltageResidual: Math.hypot(
      emf + internalDrop[0] + externalDrop[0] - m.phaseVoltage,
      internalDrop[1] + externalDrop[1],
    ),
  };
}

export function startingVoltageShares(point) {
  const total = point.emf + point.startingDrop;
  if (total === 0) return { emf: 0, starting: 0 };
  return {
    emf: (100 * point.emf) / total,
    starting: (100 * point.startingDrop) / total,
  };
}

export function createStartingTrajectory() {
  const m = STARTING_MOTOR;
  const samples = [];
  const speeds = [];
  let time = 0;
  let switchTime = null;
  let switchSpeed = 0;
  let beforeSwitch = null;
  let afterSwitch = null;
  while (time < 25) {
    const bypassed = switchTime !== null;
    const speed = bypassed
      ? switchSpeed +
        (m.ratedSpeed - switchSpeed) *
          (1 - Math.exp(-(time - switchTime) / m.bypassTimeConstant))
      : m.ratedSpeed * (1 - Math.exp(-time / m.startingTimeConstant));
    let point = startingOperatingPoint(speed, true, bypassed);
    if (!bypassed && point.emf >= m.bypassEmf) {
      beforeSwitch = point;
      switchTime = time;
      switchSpeed = speed;
      point = startingOperatingPoint(speed, true, true);
      afterSwitch = point;
    }
    samples.push(point);
    speeds.push(speed);
    if (switchTime !== null && time >= switchTime + STARTING_SETTLING_TIME)
      break;
    time = Math.round((time + STARTING_TIME_STEP) * 1000) / 1000;
  }
  if (switchTime === null)
    throw new Error('The starter did not reach its bypass threshold.');
  return {
    samples,
    speeds,
    switchTime,
    finishTime: time,
    beforeSwitch,
    afterSwitch,
  };
}

export function sampleStartingTrajectory(trajectory, time) {
  const clamped = Math.max(0, Math.min(trajectory.finishTime, time));
  const position = clamped / STARTING_TIME_STEP;
  const index = Math.min(Math.floor(position), trajectory.speeds.length - 1);
  const nextIndex = Math.min(index + 1, trajectory.speeds.length - 1);
  const fraction = position - index;
  const speed =
    trajectory.speeds[index] * (1 - fraction) +
    trajectory.speeds[nextIndex] * fraction;
  return startingOperatingPoint(speed, true, clamped >= trajectory.switchTime);
}
