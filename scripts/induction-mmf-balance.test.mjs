import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import {
  MMF_CENTER,
  MMF_SCALE,
  mmfState,
  mmfCircuit,
} from '../public/induction-mmf-balance-model.mjs';
const context = { window: {} };
vm.runInNewContext(
  readFileSync(
    new URL('../public/induction-main-flux.js', import.meta.url),
    'utf8',
  ),
  context,
);
const base = context.window.inductionMainFlux[0];
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);
await test('rated motor phasors reproduce the double-cage circuit calculation', () => {
  const s = mmfState(1);
  s.resultant.forEach((v, i) => close(s.stator[i] + s.rotor[i], v));
  // Independent reference values using Table 3 and the 2924 r/min rating.
  close(s.slip, 76 / 3000);
  close(s.statorAxis, 52.02450360881353);
  close(s.rotorAxis, -96.70557246158691);
  close(s.lag, 148.73007607040046);
  close(Math.hypot(...s.rotor), 1.5186260093767263);
  close(s.statorAxis - s.rotorAxis, s.lag);
  assert.equal(s.fields.length, 3);
  const phase = Object.fromEntries(
    s.fields.map(({ name, axis }) => [name, axis]),
  );
  assert.ok(phase.rotor < phase.resultant && phase.resultant < phase.stator);
});
await test('ideal no-load removes rotor MMF and its lag angle; stator and resultant coincide', () => {
  const s = mmfState(0);
  assert.equal(s.slip, 0);
  assert.deepEqual(s.rotor, [0, 0]);
  assert.equal(s.rotorAxis, null);
  assert.equal(s.lag, null);
  assert.deepEqual(s.stator, s.resultant);
  assert.equal(s.fields.length, 2);
  assert.ok(!s.fields.some((f) => f.name === 'rotor'));
  assert.deepEqual(
    mmfCircuit(base, s.fields[0]),
    mmfCircuit(base, s.fields[1]),
  );
});
await test('one closed loop per field, separated load paths, unchanged resultant', () => {
  const s = mmfState(1);
  const paths = s.fields.map((f) => mmfCircuit(base, f));
  for (const path of paths) {
    assert.deepEqual(path[0], path.at(-1));
    assert.ok(path.every((p) => p.every(Number.isFinite)));
  }
  assert.notDeepEqual(paths[0], paths[1]);
  assert.notDeepEqual(paths[0], paths[2]);
  assert.notDeepEqual(paths[1], paths[2]);
  assert.deepEqual(paths[2], mmfCircuit(base, mmfState(0).fields[1]));
});

await test('the outward air-gap crossing matches the phasor and the return is opposite', () => {
  const state = mmfState(1);
  const [cx, cy] = MMF_CENTER;
  for (const field of state.fields) {
    const path = mmfCircuit(base, field);
    const coordinates = path.map(([x, y]) => ({
      radius: Math.hypot(x - cx, y - cy) / MMF_SCALE,
      angle: (Math.atan2(x - cx, cy - y) * 180) / Math.PI,
    }));
    const outward = [],
      inward = [];
    for (const [i, p] of coordinates.entries()) {
      if (p.radius <= 214 || p.radius >= 229) continue;
      const branch = p.radius > coordinates[i - 1].radius ? outward : inward;
      branch.push(p.angle);
    }
    const [x, y] = state[field.name];
    const phase = (Math.atan2(x, -y) * 180) / Math.PI;
    assert.ok(outward.length && inward.length);
    for (const angle of outward) close(angle, phase);
    for (const angle of inward) close(Math.abs(angle - phase), 180);
  }
});

await test('the load range increases torque, slip and rotor MMF while reducing rotor speed', () => {
  let previous = mmfState(0);
  close(previous.speed, 3000);
  close(previous.rotorFrequency, 0);
  for (let percent = 1; percent <= 100; percent++) {
    const state = mmfState(percent / 100);
    close(state.torqueRatio, percent / 100);
    const [rx, ry] = state.rotor;
    assert.ok(Math.hypot(rx, ry) > Math.hypot(...previous.rotor));
    assert.ok(state.slip > previous.slip && state.speed < previous.speed);
    close(state.speed + state.rotorFrequency * 60, state.synchronousSpeed);
    state.resultant.forEach((v, i) =>
      close(state.stator[i] + state.rotor[i], v),
    );
    previous = state;
  }
  close(previous.speed, 2924);
});
