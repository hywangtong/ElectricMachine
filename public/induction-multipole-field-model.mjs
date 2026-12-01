import {
  PHASES,
  TURN,
  phaseCurrent,
} from './induction-rotating-field-model.mjs';

export const WINDING_PHASES = PHASES.map((phase, index) => ({
  ...phase,
  name: ['U', 'V', 'W'][index],
}));

export function phaseCurrents(electricalAngle) {
  return WINDING_PHASES.map(({ angle }) =>
    phaseCurrent(electricalAngle - TURN / 4, angle),
  );
}

export function multipoleWindings(polePairs) {
  // Start at U₁ and count clockwise, matching the winding labels in the lesson.
  return Array.from({ length: 6 * polePairs }, (_, slot) => {
    const phase = [0, 2, 1][slot % 3];
    const side = Math.floor(slot / 3);
    const terminal = phase === 2 ? side || 2 * polePairs : side + 1;
    return {
      phase,
      terminal,
      angle: (TURN * slot) / (6 * polePairs),
      direction: terminal % 2 === 0 ? 1 : -1,
    };
  });
}

export function synchronousMotion(polePairs, frequency) {
  return {
    rpm: (60 * frequency) / polePairs,
    degreesPerCycle: 360 / polePairs,
  };
}
