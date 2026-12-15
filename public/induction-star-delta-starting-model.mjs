import {
  LOAD_STEP_MOTOR,
  loadStepCircuitState,
} from './induction-load-step-stability-model.mjs';

export const lineVoltage = 380;
export const synchronousSpeed = 1500;
export const starEnd = 5;
export const deltaStart = 6;
export const finish = 9;
export const openSeconds = 0.08;

const step = 0.01;
const inertia = 3.1;
const loadTorque = 24;
const residualTimeConstant = 0.13;
const voltageRatios = { star: 1 / Math.sqrt(3), delta: 1 };

export function energizedPoint(speed, connection) {
  const ratio = voltageRatios[connection];
  const point = loadStepCircuitState(1 - speed / synchronousSpeed);
  const relativeVoltage = (lineVoltage * ratio) / LOAD_STEP_MOTOR.phaseVoltage;
  return {
    lineCurrent:
      point.statorCurrent *
      relativeVoltage *
      (connection === 'delta' ? Math.sqrt(3) : 1),
    emf: point.referredRotorEmf * relativeVoltage,
    torque:
      point.electromagneticTorque *
      relativeVoltage ** 2 *
      (LOAD_STEP_MOTOR.synchronousSpeed / synchronousSpeed),
  };
}

function phaseAt(progress) {
  if (progress < starEnd) return 'star';
  if (progress < deltaStart) return 'open';
  return 'delta';
}

const speedSamples = [0];
for (let index = 0; index < finish / step; index++) {
  const phase = phaseAt(index * step);
  const speed = speedSamples[index];
  const torque = phase === 'open' ? 0 : energizedPoint(speed, phase).torque;
  const dt =
    phase === 'open' ? (step * openSeconds) / (deltaStart - starEnd) : step;
  speedSamples.push(
    speed + ((torque - loadTorque) / inertia) * (60 / (2 * Math.PI)) * dt,
  );
}

const emfAtOpening = energizedPoint(speedSamples[starEnd / step], 'star').emf;

export function startingPoint(progress, phase = phaseAt(progress)) {
  const position = progress / step;
  const index = Math.floor(position);
  const speed =
    speedSamples[index] +
    ((speedSamples[index + 1] ?? speedSamples[index]) - speedSamples[index]) *
      (position - index);

  if (phase === 'idle') return { phase, speed: 0, emf: 0, lineCurrent: 0 };
  if (phase === 'open') {
    const coastTime =
      ((progress - starEnd) / (deltaStart - starEnd)) * openSeconds;
    return {
      phase,
      speed,
      emf: emfAtOpening * Math.exp(-coastTime / residualTimeConstant),
      lineCurrent: 0,
    };
  }
  const { emf, lineCurrent } = energizedPoint(speed, phase);
  return { phase, speed, emf, lineCurrent };
}
