import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  STARTING_MOTOR,
  createStartingTrajectory,
  sampleStartingTrajectory,
  startingOperatingPoint,
  startingVoltageShares,
} from '../public/induction-reduced-voltage-starting-model.mjs';

const near = (a, b, tolerance = 1e-7) =>
  assert.ok(Math.abs(a - b) < tolerance, `${a} != ${b}`);

await test('zero speed gives zero equivalent back emf and a current set by the full series impedance', () => {
  const direct = startingOperatingPoint(0, true, true);
  const open = startingOperatingPoint(0, false);
  const start = startingOperatingPoint(0);
  near(open.statorCurrent, 0);
  near(open.emf, 0);
  near(open.terminalVoltage, 0);
  near(start.speed, 0);
  near(start.emf, 0);
  near(start.slip, 1);
  assert.ok(start.statorCurrent > 0);
  assert.ok(start.statorCurrent < direct.statorCurrent);
  near(start.terminalVoltage, start.statorDrop);
  near(
    start.statorCurrent,
    STARTING_MOTOR.phaseVoltage /
      Math.hypot(
        STARTING_MOTOR.statorResistance + STARTING_MOTOR.startingResistance,
        STARTING_MOTOR.statorLeakageReactance +
          STARTING_MOTOR.startingReactance,
      ),
  );
  near(
    start.startingDrop,
    start.statorCurrent *
      Math.hypot(
        STARTING_MOTOR.startingResistance,
        STARTING_MOTOR.startingReactance,
      ),
  );
  near(start.voltageResidual, 0);
  assert.equal(start.bypassed, false);
});

await test('Q2 closes at the emf threshold and recalculates current without the starter impedance', () => {
  const trajectory = createStartingTrajectory();
  const { beforeSwitch, afterSwitch, switchTime } = trajectory;
  assert.ok(beforeSwitch.emf >= STARTING_MOTOR.bypassEmf);
  assert.equal(beforeSwitch.bypassed, false);
  assert.equal(afterSwitch.bypassed, true);
  near(afterSwitch.startingDrop, 0);
  near(afterSwitch.terminalVoltage, STARTING_MOTOR.phaseVoltage);
  near(afterSwitch.speed, beforeSwitch.speed);
  near(afterSwitch.emf, beforeSwitch.emf);
  near(
    afterSwitch.statorCurrent,
    (STARTING_MOTOR.phaseVoltage - afterSwitch.emf) /
      Math.hypot(
        STARTING_MOTOR.statorResistance,
        STARTING_MOTOR.statorLeakageReactance,
      ),
  );
  assert.ok(afterSwitch.statorCurrent > beforeSwitch.statorCurrent);
  near(afterSwitch.voltageResidual, 0);
  const justBefore = sampleStartingTrajectory(trajectory, switchTime - 0.001);
  assert.equal(justBefore.bypassed, false);
  assert.ok(justBefore.startingDrop > 0);
});

await test('voltage bars start at 0 and 100 percent and finish at 100 and 0 percent', () => {
  const trajectory = createStartingTrajectory();
  const openShares = startingVoltageShares(startingOperatingPoint(0, false));
  const startShares = startingVoltageShares(trajectory.samples[0]);
  near(openShares.emf + openShares.starting, 0);
  near(startShares.emf, 0);
  near(startShares.starting, 100);
  for (const point of trajectory.samples) {
    const shares = startingVoltageShares(point);
    near(shares.emf + shares.starting, 100);
    near(shares.emf, (100 * point.emf) / (point.emf + point.startingDrop));
  }
  const endShares = startingVoltageShares(trajectory.samples.at(-1));
  near(endShares.emf, 100);
  near(endShares.starting, 0);
});

await test('speed and equivalent back emf rise together before settling at full voltage', () => {
  const trajectory = createStartingTrajectory();
  let previousSpeed = 0;
  for (const point of trajectory.samples) {
    assert.ok(point.speed >= previousSpeed);
    near(
      point.emf,
      (STARTING_MOTOR.equivalentRatedEmf * point.speed) /
        STARTING_MOTOR.ratedSpeed,
    );
    near(point.voltageResidual, 0);
    previousSpeed = point.speed;
  }
  const end = sampleStartingTrajectory(trajectory, trajectory.finishTime);
  assert.ok(end.speed > 1450);
  assert.ok(end.speed < STARTING_MOTOR.synchronousSpeed);
  near(end.startingDrop, 0);
  near(end.terminalVoltage, STARTING_MOTOR.phaseVoltage);
  assert.ok(end.statorCurrent < 20);
});
