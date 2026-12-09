import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FINAL_LOAD_STEP_STATE,
  INITIAL_LOAD_STEP_STATE,
  LOAD_STEP_DURATION,
  LOAD_STEP_MOTOR,
  loadStepCircuitState,
  loadStepRotorAngle,
  loadStepTransientState,
} from '../public/induction-load-step-stability-model.mjs';

const close = (actual, expected, tolerance = 1e-8) =>
  assert.ok(
    Math.abs(actual - expected) < tolerance,
    `${actual} != ${expected}`,
  );

await test('both endpoints satisfy torque balance and the intended operating values', () => {
  close(INITIAL_LOAD_STEP_STATE.electromagneticTorque, 100);
  close(INITIAL_LOAD_STEP_STATE.outputTorque, 100);
  close(INITIAL_LOAD_STEP_STATE.loadTorque, 100);
  close(INITIAL_LOAD_STEP_STATE.speed, 2900, 0.01);
  close(FINAL_LOAD_STEP_STATE.electromagneticTorque, 40);
  close(FINAL_LOAD_STEP_STATE.outputTorque, 40);
  close(FINAL_LOAD_STEP_STATE.loadTorque, 40);
  close(FINAL_LOAD_STEP_STATE.speed, 2962.35, 0.01);
  assert.ok(FINAL_LOAD_STEP_STATE.speed > INITIAL_LOAD_STEP_STATE.speed);
  assert.ok(FINAL_LOAD_STEP_STATE.slip < INITIAL_LOAD_STEP_STATE.slip);
  assert.ok(FINAL_LOAD_STEP_STATE.rotorEmf < INITIAL_LOAD_STEP_STATE.rotorEmf);
  assert.ok(
    FINAL_LOAD_STEP_STATE.rotorCurrent < INITIAL_LOAD_STEP_STATE.rotorCurrent,
  );
  assert.ok(
    FINAL_LOAD_STEP_STATE.statorCurrent < INITIAL_LOAD_STEP_STATE.statorCurrent,
  );
  close(INITIAL_LOAD_STEP_STATE.electromagneticForce, 1000);
  close(INITIAL_LOAD_STEP_STATE.loadForce, 1000);
  close(FINAL_LOAD_STEP_STATE.electromagneticForce, 400);
  close(FINAL_LOAD_STEP_STATE.loadForce, 400);
  close(
    INITIAL_LOAD_STEP_STATE.mechanicalPower,
    INITIAL_LOAD_STEP_STATE.electromagneticTorque *
      INITIAL_LOAD_STEP_STATE.angularSpeed,
  );
  assert.ok(
    FINAL_LOAD_STEP_STATE.mechanicalPower <
      INITIAL_LOAD_STEP_STATE.mechanicalPower,
  );
  assert.ok(
    FINAL_LOAD_STEP_STATE.mechanicalResistance >
      INITIAL_LOAD_STEP_STATE.mechanicalResistance,
  );
});

await test('the actual rotor relations and equivalent resistance stay consistent', () => {
  for (const state of [INITIAL_LOAD_STEP_STATE, FINAL_LOAD_STEP_STATE]) {
    close(state.rotorEmf, state.slip * LOAD_STEP_MOTOR.rotorStandstillEmf);
    close(state.rotorFrequency, state.slip * LOAD_STEP_MOTOR.frequency);
    close(
      state.rotorCurrent,
      LOAD_STEP_MOTOR.rotorCurrentRatio * state.referredRotorCurrent,
    );
    close(
      state.mechanicalResistance,
      LOAD_STEP_MOTOR.rotorResistance * (1 / state.slip - 1),
    );
    close(
      state.electromagneticPower,
      3 *
        state.referredRotorCurrent ** 2 *
        (LOAD_STEP_MOTOR.rotorResistance + state.mechanicalResistance),
    );
    close(state.outputTorque, state.electromagneticTorque);
    close(
      state.electromagneticForce,
      state.electromagneticTorque / LOAD_STEP_MOTOR.rotorRadius,
    );
    close(state.loadForce, state.loadTorque / LOAD_STEP_MOTOR.rotorRadius);
    close(state.mechanicalPower, state.electromagneticPower * (1 - state.slip));
  }
});

await test('the transient accelerates monotonically and all feedback quantities move in the teaching chain', () => {
  const initial = loadStepTransientState(0);
  assert.equal(initial.loadTorque, 40);
  assert.ok(initial.electromagneticTorque > initial.loadTorque);
  assert.ok(initial.acceleration > 0);
  let previous = initial;
  for (let index = 1; index <= 280; index++) {
    const state = loadStepTransientState((LOAD_STEP_DURATION * index) / 280);
    assert.ok(state.speed >= previous.speed - 1e-7);
    assert.ok(state.slip <= previous.slip + 1e-10);
    assert.ok(state.rotorEmf <= previous.rotorEmf + 1e-10);
    assert.ok(state.rotorCurrent <= previous.rotorCurrent + 1e-8);
    assert.ok(state.mechanicalPower <= previous.mechanicalPower + 1e-7);
    assert.ok(
      state.electromagneticForce <= previous.electromagneticForce + 1e-8,
    );
    close(state.loadForce, 400);
    assert.ok(state.statorCurrent <= previous.statorCurrent + 1e-8);
    assert.ok(
      state.electromagneticTorque <= previous.electromagneticTorque + 1e-8,
    );
    assert.ok(
      state.mechanicalResistance >= previous.mechanicalResistance - 1e-8,
    );
    previous = state;
  }
  close(previous.electromagneticTorque, 40, 1e-8);
  close(previous.acceleration, 0, 1e-8);
});

await test('before the step and after settling the endpoints are held exactly', () => {
  assert.equal(loadStepTransientState(-1), INITIAL_LOAD_STEP_STATE);
  assert.equal(
    loadStepTransientState(LOAD_STEP_DURATION),
    FINAL_LOAD_STEP_STATE,
  );
  assert.equal(
    loadStepTransientState(LOAD_STEP_DURATION + 1),
    FINAL_LOAD_STEP_STATE,
  );
  assert.throws(() => loadStepCircuitState(0), RangeError);
});

await test('rotor animation follows the instantaneous speed while remaining slowed for observation', () => {
  close(loadStepRotorAngle(0, 3000, 8), 0);
  close(loadStepRotorAngle(0, 1500, 8), 180);
  close(loadStepRotorAngle(350, 3000, 0.5), 12.5);
});
