import test from 'node:test';
import assert from 'node:assert/strict';
import {
  operatingState,
  advanceAngles,
} from '../public/induction-circuit-operating-model.mjs';

await test('operating boundaries preserve speed, resistance and power signs', () => {
  for (const [s, state, n, torque, mechanical] of [
    [-0.2, 'generating', 3600, -1, -1],
    [0, 'synchronous', 3000, 0, 0],
    [0.005, 'motoring', 2985, 1, 1],
    [0.04, 'motoring', 2880, 1, 1],
    [1, 'blocked', 0, 1, 0],
    [1.5, 'plugging', -1500, 1, -1],
  ]) {
    const result = operatingState(s);
    assert.equal(result.state, state);
    assert.equal(result.n, n);
    assert.equal(result.torqueSign, torque);
    assert.equal(result.mechanicalSign, mechanical);
    if (s !== 0) assert.ok(Math.abs(s * (1 + result.rm) - 1) < 1e-12);
  }
  assert.equal(operatingState(0).rm, null);
  assert.equal(operatingState(1).rm, 0);
  assert.ok(operatingState(0.005).rm > 190);
});

await test('animation keeps constant field speed and signed rotor speed through all states', () => {
  for (const s of [-0.5, -0.2, 0, 0.005, 0.04, 1, 1.5, 2]) {
    const result = advanceAngles(0, 0, s, 1);
    assert.equal(result.field, 45);
    assert.equal(result.rotor, 45 * (1 - s));
    assert.ok(
      Math.abs((result.field - result.rotor) / result.field - s) < 1e-12,
    );
  }
});
