import assert from 'node:assert/strict';
import test from 'node:test';
import {
  WINDING_PHASES,
  multipoleWindings,
  phaseCurrents,
  synchronousMotion,
} from '../public/induction-multipole-field-model.mjs';

await test('winding labels and current directions match the two reference cross-sections', () => {
  const currents = phaseCurrents(0);
  assert.ok(Math.abs(currents[0]) < 1e-12);
  assert.ok(currents[1] < 0 && currents[2] > 0);
  const slots = (p) =>
    multipoleWindings(p).map(
      ({ phase, terminal }) => `${WINDING_PHASES[phase].name}${terminal}`,
    );
  assert.deepEqual(slots(1), 'U1 W2 V1 U2 W1 V2'.split(' '));
  assert.deepEqual(slots(2), 'U1 W4 V1 U2 W1 V2 U3 W2 V3 U4 W3 V4'.split(' '));
  assert.deepEqual(
    multipoleWindings(2).map(({ phase, direction }) =>
      Math.round(direction * currents[phase]) || 0,
    ),
    [0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, -1],
  );
});

await test('the winding fundamental follows the field at the mechanical angle ωt/p', () => {
  for (const p of [1, 2, 3, 4]) {
    const windings = multipoleWindings(p);
    for (const timeAngle of [0, Math.PI / 3, Math.PI, 2 * Math.PI]) {
      const currents = phaseCurrents(timeAngle);
      for (const angle of [0, 0.31, 1.18, 2.15]) {
        const inwardField = windings.reduce(
          (field, side) =>
            field +
            side.direction *
              currents[side.phase] *
              Math.sin(p * (side.angle - angle)),
          0,
        );
        assert.ok(
          Math.abs(inwardField / (3 * p) - Math.cos(p * angle - timeAngle)) <
            1e-12,
        );
      }
    }
  }
});

await test('synchronous speed and mechanical travel per electrical cycle scale with pole pairs', () => {
  assert.deepEqual(synchronousMotion(1, 50), {
    rpm: 3000,
    degreesPerCycle: 360,
  });
  assert.deepEqual(synchronousMotion(2, 50), {
    rpm: 1500,
    degreesPerCycle: 180,
  });
  assert.deepEqual(synchronousMotion(3, 50), {
    rpm: 1000,
    degreesPerCycle: 120,
  });
  assert.deepEqual(synchronousMotion(4, 60), { rpm: 900, degreesPerCycle: 90 });
  assert.equal(synchronousMotion(2, 0).rpm, 0);
});
