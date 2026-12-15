import assert from 'node:assert/strict';
import test from 'node:test';
import {
  deltaStart,
  energizedPoint,
  finish,
  starEnd,
  startingPoint,
  synchronousSpeed,
} from '../public/induction-star-delta-starting-model.mjs';

void test('at standstill, Y draws one-third of the direct Δ line current and produces one-third of its torque', () => {
  const star = energizedPoint(0, 'star');
  const delta = energizedPoint(0, 'delta');
  assert.ok(Math.abs(star.lineCurrent / delta.lineCurrent - 1 / 3) < 1e-12);
  assert.ok(Math.abs(star.torque / delta.torque - 1 / 3) < 1e-12);
  assert.ok(Math.abs(star.emf / delta.emf - 1 / Math.sqrt(3)) < 1e-12);
});

void test('the open interval has zero line current, decaying residual emf, and continuous coasting speed', () => {
  const star = startingPoint(starEnd, 'star');
  const opened = startingPoint(starEnd);
  const coasting = startingPoint(deltaStart, 'open');
  const delta = startingPoint(deltaStart);
  assert.equal(opened.phase, 'open');
  assert.equal(opened.speed, star.speed);
  assert.equal(opened.emf, star.emf);
  assert.equal(opened.lineCurrent, 0);
  assert.equal(coasting.lineCurrent, 0);
  assert.ok(0 < coasting.emf && coasting.emf < opened.emf);
  assert.ok(coasting.speed < opened.speed);
  assert.equal(delta.phase, 'delta');
  assert.equal(delta.speed, coasting.speed);
  assert.ok(delta.lineCurrent > star.lineCurrent);
});

void test('after the Δ connection, line current falls and speed settles below synchronous speed', () => {
  const start = startingPoint(0);
  const switched = startingPoint(deltaStart);
  const end = startingPoint(finish);
  assert.ok(start.lineCurrent > startingPoint(starEnd, 'star').lineCurrent);
  assert.ok(0 < end.lineCurrent && end.lineCurrent < switched.lineCurrent);
  assert.ok(switched.speed < end.speed && end.speed < synchronousSpeed);
});
