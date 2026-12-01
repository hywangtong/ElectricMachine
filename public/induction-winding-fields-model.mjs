import {
  TURN,
  phaseCurrent,
  radialField,
} from './induction-rotating-field-model.mjs';

export const QUADRATURE_AXES = [0, TURN / 4];

export function symmetricAxes(count) {
  return Array.from({ length: count }, (_, index) => (index * TURN) / count);
}

export function windingFrame(axes, timeAngle) {
  const currents = axes.map((axis) => phaseCurrent(timeAngle, axis));
  const sum = currents.reduce((total, current) => total + current, 0);
  const fieldAt = (angle) =>
    axes.reduce(
      (field, axis, index) => field + radialField(angle, axis, currents[index]),
      0,
    );

  return { currents, sum, fieldAt, field: [fieldAt(0), fieldAt(TURN / 4)] };
}

export function windingGeometry(angle, opening, radius) {
  const curvature = 1 - opening;
  const offset = angle - Math.PI;
  const turn = offset * curvature;
  // Unbend the arc at constant length, taking the straight limit at 100%.
  return {
    x:
      curvature === 0 ? offset * radius : (radius * Math.sin(turn)) / curvature,
    y:
      curvature === 0 ? 0 : (-2 * radius * Math.sin(turn / 2) ** 2) / curvature,
    normal: [Math.sin(turn), Math.cos(turn)],
  };
}
