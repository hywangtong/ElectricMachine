import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  bypassAt,
  deepBarState,
  doubleCageState,
  duration,
  rotorState,
  steelPlateState,
  steadyAt,
  woundRotorState,
} from '../public/induction-rotor-starting-model.mjs';

await test('frequency falls to a positive running slip and stays constant', () => {
  assert.equal(rotorState(0).frequency, 50);
  const running = rotorState(steadyAt);
  assert.ok(running.frequency > 0);
  assert.equal(rotorState(duration).frequency, running.frequency);
  for (let t = 0; t < steadyAt; t += 0.25) {
    assert.ok(rotorState(t).frequency > rotorState(t + 0.25).frequency);
    assert.ok(rotorState(t).phase < rotorState(t + 0.25).phase);
  }
});

await test('eddy contribution fades before bypass and external resistance steps to zero', () => {
  const at = (t) => woundRotorState(t, rotorState(t).slip);
  assert.equal(at(0).resistance, 1);
  const before = at(bypassAt - 0.01);
  assert.ok(
    before.eddyContribution > 0 &&
      before.eddyContribution < at(0).eddyContribution,
  );
  assert.ok(before.resistance > 0 && before.resistance < at(0).resistance);
  assert.equal(before.bypassed, false);
  assert.deepEqual(at(bypassAt), {
    bypassed: true,
    eddyContribution: 0,
    resistance: 0,
  });
  assert.deepEqual(at(duration), at(bypassAt));
});

await test('deep-bar current spreads and double-cage current shifts inward as both resistances fall', () => {
  const start = rotorState(0).slip;
  const running = rotorState(steadyAt).slip;
  assert.ok(deepBarState(start).surfaceToBottom > 10);
  assert.ok(deepBarState(running).surfaceToBottom < 1.1);
  assert.equal(deepBarState(0).resistance, 1);
  assert.ok(doubleCageState(start).outerShare > 0.5);
  assert.ok(doubleCageState(running).outerShare < 0.5);
  assert.ok(Math.abs(doubleCageState(0).resistance - 1) < 1e-10);
  for (let t = 0; t < steadyAt; t += 0.25) {
    const before = rotorState(t).slip;
    const after = rotorState(t + 0.25).slip;
    assert.ok(deepBarState(before).resistance > deepBarState(after).resistance);
    assert.ok(
      doubleCageState(before).resistance > doubleCageState(after).resistance,
    );
  }
});

await test('changing frequency changes magnetic penetration and eddy-current crowding', () => {
  const high = steelPlateState(rotorState(0).slip);
  const low = steelPlateState(rotorState(steadyAt).slip);
  const middle = (high.length - 1) / 2;
  assert.equal(high[0].field, 1);
  assert.equal(high[middle].current, 0);
  assert.ok(high[middle].field < 0.1);
  assert.ok(low[middle].field > 0.95);
  assert.ok(high[2].current < low[2].current);
  const [top, bottom] = [high[0], high.at(-1)];
  assert.ok(Math.cos(top.currentPhase - bottom.currentPhase) < -0.999);

  const startingSlot = deepBarState(1).slotField;
  const runningSlot = deepBarState(rotorState(steadyAt).slip).slotField;
  assert.ok(startingSlot.at(-1).magnitude < 1e-10);
  assert.ok(
    startingSlot[middle * 3].magnitude < runningSlot[middle * 3].magnitude,
  );
});
