import assert from 'node:assert/strict';
import test from 'node:test';
import { TURN } from '../public/induction-rotating-field-model.mjs';
import {
  QUADRATURE_AXES,
  symmetricAxes,
  windingFrame,
  windingGeometry,
} from '../public/induction-winding-fields-model.mjs';

function closeTo(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} ≈ ${expected}`);
}

await test('quadrature fields rotate at constant amplitude while the shared return reverses', () => {
  for (let step = 0; step < 48; step++) {
    const time = (step * TURN) / 48;
    const { field, sum } = windingFrame(QUADRATURE_AXES, time);
    closeTo(field[0], Math.cos(time));
    closeTo(field[1], Math.sin(time));
    closeTo(sum, Math.cos(time) + Math.sin(time));
  }
  closeTo(windingFrame(QUADRATURE_AXES, TURN / 8).sum, Math.SQRT2);
  closeTo(windingFrame(QUADRATURE_AXES, (5 * TURN) / 8).sum, -Math.SQRT2);
});

await test('balanced three- and five- to nine-phase fields produce a single traveling harmonic', () => {
  for (const count of [3, 5, 6, 7, 8, 9]) {
    const axes = symmetricAxes(count);
    for (let step = 0; step < 24; step++) {
      const time = (step * TURN) / 24;
      const { sum, fieldAt } = windingFrame(axes, time);
      closeTo(sum, 0);
      for (let sample = 0; sample < 24; sample++) {
        const angle = (sample * TURN) / 24;
        closeTo(fieldAt(angle), (count / 2) * Math.cos(angle - time));
      }
    }
  }
});

await test('unrolling opens the cut, preserves arc length and translates the field peak', () => {
  const radius = 109;
  const roundStart = windingGeometry(0, 0, radius);
  const roundEnd = windingGeometry(TURN, 0, radius);
  closeTo(roundStart.x, roundEnd.x);
  closeTo(roundStart.y, roundEnd.y);

  const angleStep = 0.0001;
  for (const opening of [0, 0.27, 0.8, 1]) {
    const start = windingGeometry(1.9, opening, radius);
    const end = windingGeometry(1.9 + angleStep, opening, radius);
    closeTo(Math.hypot(end.x - start.x, end.y - start.y), angleStep * radius);
  }

  const first = windingGeometry(TURN / 8, 1, radius);
  const next = windingGeometry(TURN / 4, 1, radius);
  closeTo(first.y, 0);
  closeTo(next.y, 0);
  closeTo(next.x - first.x, (radius * TURN) / 8);
  closeTo(
    windingGeometry(TURN, 1, radius).x - windingGeometry(0, 1, radius).x,
    TURN * radius,
  );
});
