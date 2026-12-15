import assert from 'node:assert/strict';
import test from 'node:test';
import {
  criticalSpeed,
  loadTorque,
  maximumTorque,
  motorTorque,
  operatingPoints,
  stepOperatingPoint,
} from '../lib/induction-stability-model.mjs';

void test('constant-torque load intersects the motor curve at a and b', () => {
  const points = operatingPoints();
  assert.ok(points.a > criticalSpeed);
  assert.ok(points.b < criticalSpeed);
  assert.ok(points.b > 0);
  assert.ok(Math.abs(motorTorque(points.a) - loadTorque) < 1e-12);
  assert.ok(Math.abs(motorTorque(points.b) - loadTorque) < 1e-12);
  assert.equal(motorTorque(criticalSpeed), maximumTorque);
});

void test('small displacements restore a and drive b away', () => {
  const points = operatingPoints();
  for (const offset of [-0.002, 0.002]) {
    const aForce = motorTorque(points.a + offset) - loadTorque;
    const bForce = motorTorque(points.b + offset) - loadTorque;
    assert.ok(aForce * offset < 0);
    assert.ok(bForce * offset > 0);
  }
});

/** @param {number} initialSpeed */
function finishMotion(initialSpeed) {
  let sample = { speed: initialSpeed, status: 'moving' };
  for (let index = 0; index < 10000 && sample.status === 'moving'; index += 1) {
    sample = stepOperatingPoint(sample.speed, 0.02);
  }
  return sample;
}

void test('a returns from either direction inside the stable region', () => {
  const points = operatingPoints();
  for (const initialSpeed of [
    criticalSpeed + 0.005,
    points.a - 0.05,
    points.a + 0.06,
  ]) {
    const result = finishMotion(initialSpeed);
    assert.equal(result.status, 'settled');
    assert.equal(result.speed, points.a);
  }
});

void test('motion stops exactly at a within display precision', () => {
  const points = operatingPoints();
  const result = stepOperatingPoint(points.a + 0.0002, 0.016);
  assert.equal(result.status, 'settled');
  assert.equal(result.speed, points.a);
});

void test('downward displacement of b decelerates to standstill', () => {
  const result = finishMotion(operatingPoints().b - 0.04);
  assert.equal(result.status, 'stalled');
  assert.equal(result.speed, 0);
  assert.ok(motorTorque(0) < loadTorque);
});

void test('upward displacement of b crosses the critical speed and settles at a', () => {
  const points = operatingPoints();
  const result = finishMotion(points.b + 0.04);
  assert.equal(result.status, 'settled');
  assert.equal(result.speed, points.a);
  assert.notEqual(result.speed, points.b);
});
