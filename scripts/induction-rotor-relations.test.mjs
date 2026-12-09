import assert from 'node:assert/strict';
import test from 'node:test';
import {
  F1,
  N0,
  SLOWDOWN,
  rotorRelations,
  advanceAngles,
  viewAngles,
  normalizedEmf,
} from '../public/induction-rotor-relations-model.mjs';

const close = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-10, `${actual} ≈ ${expected}`);

await test('rotor frame fixes the rotor and reverses the stator at the rotor speed', () => {
  for (const n of [0, 2400, 2940, 3000]) {
    const initial = { field: 1.7, rotor: 0.9 };
    const seconds = 0.7;
    const next = advanceAngles(initial.field, initial.rotor, seconds, n);
    const before = viewAngles(initial.field, initial.rotor, initial.rotor);
    const after = viewAngles(next.field, next.rotor, next.rotor);
    const factor = (2 * Math.PI * seconds) / (60 * SLOWDOWN);
    close(after.rotor, 0);
    close(after.stator - before.stator, -n * factor);
    close(after.field - before.field, (N0 - n) * factor);
    const fixedView = viewAngles(next.field, next.rotor, 0);
    close(fixedView.stator, 0);
    close(fixedView.rotor, next.rotor);
    close(fixedView.field, next.field);
  }
});

await test('standstill, normal operation and synchronous limit have the expected electrical values', () => {
  for (const [n, s, f2, e2s, x2s] of [
    [0, 1, 50, 100, 10],
    [2400, 0.2, 10, 20, 2],
    [2940, 0.02, 1, 2, 0.2],
    [3000, 0, 0, 0, 0],
  ]) {
    const actual = rotorRelations(n);
    for (const [key, value] of Object.entries({ s, f2, e2s, x2s }))
      close(actual[key], value);
  }
});

await test('relative field motion completes one electrical cycle per rotor emf period', () => {
  for (const n of [0, 720, 2400, 2940, 2999]) {
    const { f2 } = rotorRelations(n);
    const initial = { field: 1.7, rotor: 0.9 };
    const next = advanceAngles(initial.field, initial.rotor, SLOWDOWN / f2, n);
    close(
      next.field - next.rotor - (initial.field - initial.rotor),
      2 * Math.PI,
    );
    close(
      normalizedEmf(rotorRelations(n).s, next.field - next.rotor),
      normalizedEmf(rotorRelations(n).s, initial.field - initial.rotor),
    );
  }
});

await test('synchronous rotor has constant relative angle and identically zero emf', () => {
  const next = advanceAngles(2, 1, 10, N0);
  close(next.field - next.rotor, 1);
  for (const phase of [0, 0.5, 1, 2, 4]) close(normalizedEmf(0, phase), 0);
  close(rotorRelations(0).f2, F1);
});
