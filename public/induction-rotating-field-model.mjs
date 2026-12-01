export const TURN = 2 * Math.PI;
export const STAGE_STARTS = [0, 8, 18, 36];
export const DURATION = 45;

export const PHASES = [
  { name: 'A', angle: 0, color: '#bd404b' },
  { name: 'B', angle: TURN / 3, color: '#936000' },
  { name: 'C', angle: (2 * TURN) / 3, color: '#24779f' },
];

export function phaseCurrent(timeAngle, axis) {
  return Math.cos(timeAngle - axis);
}

export function radialField(spatialAngle, axis, current) {
  return current * Math.cos(spatialAngle - axis);
}

export function sumField(spatialAngle, currents) {
  return PHASES.reduce(
    (total, { angle }, phase) =>
      total + radialField(spatialAngle, angle, currents[phase]),
    0,
  );
}

export function windingSides(axis, current) {
  return [
    { angle: axis + Math.PI / 2, current },
    { angle: axis - Math.PI / 2, current: -current },
  ];
}

export function demoFrame(seconds) {
  const stage = STAGE_STARTS.findLastIndex((start) => seconds >= start);
  const elapsed = seconds - STAGE_STARTS[stage];
  const phase =
    stage === 1
      ? Math.floor(elapsed / (10 / 3))
      : stage === 2
        ? Math.floor(elapsed / 6)
        : 0;
  const probe = TURN * Math.min(elapsed / 5.5, 1);
  const rotating = stage === 3;
  const clearPlot = stage === 2 && seconds >= STAGE_STARTS[3] - 0.2;
  const excitationStart = rotating ? STAGE_STARTS[2] : STAGE_STARTS[stage];
  const timeAngle = ((seconds - excitationStart) * TURN) / 5;
  const currents = PHASES.map(({ angle }, index) => {
    if (stage === 3) return phaseCurrent(timeAngle, angle);
    if (index !== phase) return 0;
    return stage === 2 ? phaseCurrent(timeAngle, angle) : 1;
  });

  return { stage, phase, probe, timeAngle, currents, rotating, clearPlot };
}
