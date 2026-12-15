import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  duration,
  loadTorque,
  stages,
  startingState,
  startingTorque,
  switchingTorque,
  torqueAtSpeed,
} from '../public/induction-rotor-stepped-starting-model.mjs';

const closeTo = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-10, `${actual} ≠ ${expected}`);

await test('the two bypass events preserve speed and restore starting torque', () => {
  const initial = startingState(0);
  assert.equal(initial.curve, 0);
  closeTo(initial.speed, 0);
  closeTo(initial.torque, startingTorque);

  for (const [index, stage] of stages.entries()) {
    if (index === 0) continue;
    const before = startingState(stage.switchAt - 1);
    const after = startingState(stage.switchAt);
    assert.equal(before.event, 'threshold');
    assert.equal(after.event, 'switch');
    assert.equal(before.curve, index - 1);
    assert.equal(after.curve, index);
    closeTo(before.speed, after.speed);
    closeTo(before.torque, switchingTorque);
    closeTo(after.torque, startingTorque);
  }
});

await test('the point rises along each curve and settles at the load intersection', () => {
  for (const [index, stage] of stages.entries()) {
    const start = startingState(stage.accelerateAt);
    const next = stages[index + 1];
    const end = startingState(next?.start ?? duration);
    assert.ok(end.speed > start.speed);
    assert.ok(end.torque < start.torque);
    assert.ok(end.torque >= loadTorque);
    closeTo(torqueAtSpeed(1 - stage.criticalSlip, stage.criticalSlip), 1);
    if (next) assert.ok(next.criticalSlip < stage.criticalSlip);
  }

  const steady = startingState(duration);
  assert.equal(steady.curve, 2);
  assert.equal(steady.event, 'steady');
  assert.ok(steady.speed < 1);
  closeTo(steady.torque, loadTorque);
});
