import assert from 'node:assert/strict';
import test from 'node:test';
import {
  motor,
  operatingPoint,
  startingResistance,
  startingSpeeds,
} from '../public/induction-rotor-resistance-starting-model.mjs';

await test('the two linear slopes give 1.88 Ω per phase at 45 N·m', () => {
  assert.equal(startingResistance(45).toFixed(2), '1.88');
  let previousResistance = Infinity;
  for (let target = 36; target <= 60; target++) {
    const resistance = startingResistance(target);
    const slopeTorque =
      (motor.ratedTorque / motor.ratedSlip) *
      (motor.rotorResistance / (motor.rotorResistance + resistance));
    assert.ok(Math.abs(slopeTorque - target) < 1e-12);
    assert.ok(resistance > 0 && resistance < previousResistance);
    previousResistance = resistance;
  }
});

await test('all target settings accelerate while continuously cutting out resistance', () => {
  for (let target = 36; target <= 60; target++) {
    const resistance = startingResistance(target);
    const speeds = startingSpeeds(resistance);
    const first = operatingPoint(speeds[0], resistance);
    assert.equal(speeds[0], 0);
    assert.ok(Math.abs(first.external - resistance) < 1e-12);
    assert.ok(first.torque > motor.ratedTorque);
    let previousSpeed = 0;
    let previousExternal = first.external;
    for (const speed of speeds) {
      const { external, torque } = operatingPoint(speed, resistance);
      assert.ok(speed >= previousSpeed);
      assert.ok(external >= 0 && external <= previousExternal);
      if (external > 0) assert.ok(Math.abs(torque - first.torque) < 1e-12);
      previousSpeed = speed;
      previousExternal = external;
    }
    assert.equal(speeds.at(-1), 1440);
    assert.equal(previousExternal, 0);
    assert.ok(
      Math.abs(operatingPoint(1440, resistance).torque - motor.ratedTorque) <
        1e-12,
    );
  }
});
