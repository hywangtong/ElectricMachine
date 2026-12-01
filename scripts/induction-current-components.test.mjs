import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BAR_COUNT,
  TURN,
  barComponents,
  barForce,
  torqueSums,
} from '../public/induction-current-components-model.mjs';

function closeTo(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} ≈ ${expected}`);
}

await test('a fixed rotor bar current lags its own emf in time', () => {
  for (const degrees of [0, 15, 45, 75, 90]) {
    const lag = (degrees * Math.PI) / 180;
    // At t=0 emf peaks; at t=phi/omega_slip current peaks.
    closeTo(barComponents(0, 0, lag).emf, 1);
    closeTo(barComponents(0, lag, lag).total, 1);
    for (let index = 0; index < 48; index++) {
      const alpha = (index * TURN) / 48;
      const values = barComponents(alpha, 0, lag);
      closeTo(values.total, Math.cos(alpha + lag));
    }
  }
});

await test('active torques add and reactive torques cancel at every rotor/field angle', () => {
  for (const lag of [0, 0.2, Math.PI / 4, 1.3, Math.PI / 2]) {
    for (let frame = 0; frame < 72; frame++) {
      const field = (frame * TURN) / 72;
      const rotor = 0.84 * field + 0.17;
      const sums = torqueSums(field, rotor, lag);
      closeTo(sums.active, Math.cos(lag));
      closeTo(sums.reactive, 0);
      closeTo(sums.total, sums.active + sums.reactive);
      for (let index = 0; index < BAR_COUNT; index++) {
        const position = rotor + (index * TURN) / BAR_COUNT;
        const current = barComponents(position, field, lag).active;
        assert.ok(barForce(position, field, current).torque >= -1e-12);
      }
    }
  }
});

await test('reactive current exerts opposing local torques and produces demagnetizing mmf', () => {
  const torques = [];
  let mmfX = 0;
  let mmfY = 0;
  const field = 0.6;
  const lag = Math.PI / 4;
  for (let index = 0; index < BAR_COUNT; index++) {
    const position = 0.13 + (index * TURN) / BAR_COUNT;
    const current = barComponents(position, field, lag).reactive;
    torques.push(barForce(position, field, current).torque);
    // Field at the center from an axial bar: I * (sin(position), -cos(position)).
    mmfX += (current * Math.sin(position)) / (BAR_COUNT / 2);
    mmfY -= (current * Math.cos(position)) / (BAR_COUNT / 2);
  }
  assert.ok(torques.some((value) => value > 0.1));
  assert.ok(torques.some((value) => value < -0.1));
  closeTo(mmfX, -Math.sin(lag) * Math.cos(field));
  closeTo(mmfY, -Math.sin(lag) * Math.sin(field));
});
