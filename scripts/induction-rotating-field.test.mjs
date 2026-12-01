import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DURATION,
  PHASES,
  STAGE_STARTS,
  TURN,
  demoFrame,
  phaseCurrent,
  radialField,
  sumField,
  windingSides,
} from '../public/induction-rotating-field-model.mjs';

function closeTo(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} ≈ ${expected}`);
}

await test('the coil symbols and signed field agree with the right-hand rule for every phase', () => {
  for (const { angle } of PHASES) {
    for (const current of [-1, 1]) {
      const sides = windingSides(angle, current);
      const fieldX = sides.reduce(
        (x, side) => x + side.current * Math.sin(side.angle),
        0,
      );
      const fieldY = sides.reduce(
        (y, side) => y - side.current * Math.cos(side.angle),
        0,
      );
      closeTo(fieldX / 2, radialField(0, angle, current));
      closeTo(fieldY / 2, radialField(Math.PI / 2, angle, current));
    }
  }
});

await test('balanced phase fields sum to a wave of constant amplitude and rotating angle', () => {
  for (let step = 0; step < 48; step++) {
    const time = (step * TURN) / 48;
    const currents = PHASES.map(({ angle }) => phaseCurrent(time, angle));
    closeTo(
      currents.reduce((sum, current) => sum + current, 0),
      0,
    );
    for (let sample = 0; sample < 48; sample++) {
      const angle = (sample * TURN) / 48;
      closeTo(sumField(angle, currents), 1.5 * Math.cos(angle - time));
    }
  }
});

await test('the timeline scans one phase, introduces each winding and ends with the rotating sum', () => {
  assert.deepEqual(
    STAGE_STARTS.map((seconds) => demoFrame(seconds).stage),
    [0, 1, 2, 3],
  );
  assert.equal(demoFrame(0).probe, 0);
  assert.equal(demoFrame(7).probe, TURN);
  assert.deepEqual(
    [8, 12, 16].map((seconds) => demoFrame(seconds).currents),
    [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ],
  );
  assert.deepEqual(
    [18, 24, 30].map((seconds) => demoFrame(seconds).phase),
    [0, 1, 2],
  );
  assert.equal(demoFrame(35.79).clearPlot, false);
  assert.equal(demoFrame(35.8).clearPlot, true);
  assert.equal(demoFrame(35.99).clearPlot, true);
  assert.equal(demoFrame(36).clearPlot, false);
  assert.equal(demoFrame(36).rotating, true);
  assert.equal(demoFrame(DURATION).rotating, true);
  closeTo(demoFrame(36).timeAngle - demoFrame(35.9).timeAngle, TURN / 50);
  closeTo(demoFrame(41).timeAngle - demoFrame(36).timeAngle, TURN);
});
