import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const context = { window: {} };
runInNewContext(
  await readFile(
    new URL('../public/induction-flux-field.js', import.meta.url),
    'utf8',
  ),
  context,
);
const data = context.window.inductionLeakageField;
runInNewContext(
  await readFile(
    new URL('../public/induction-main-flux.js', import.meta.url),
    'utf8',
  ),
  context,
);
const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const signedArea = (points) =>
  points
    .slice(1)
    .reduce((sum, p, i) => sum + points[i][0] * p[1] - p[0] * points[i][1], 0);

await test('local field contours close and follow out-of-page current by the right-hand rule', () => {
  assert.ok(data.model.relativeResidual < 1e-8);
  for (const type of ['slot', 'tip']) {
    assert.ok(data[type].length >= 3);
    for (const line of data[type]) {
      assert.ok(line.length > 50);
      assert.ok(line.flat().every(Number.isFinite));
      assert.ok(distance(line[0], line.at(-1)) < 0.01);
      assert.ok(
        signedArea(line) < 0,
        'out-of-page current must circulate CCW on screen',
      );
      const highest = Math.max(...line.map((p) => p[1]));
      assert.ok(
        highest < 19,
        'local leakage must not be mislabelled rotor/main flux',
      );
      assert.ok(
        type === 'slot' ? highest <= 0 : highest > 0,
        'slot lines stay in the slot/iron, tip lines fringe beyond the bore',
      );
    }
  }
});

const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const coil = (t, rear = false) => {
  const a = ((-27 + 54 * t) * Math.PI) / 180;
  return [
    252 * Math.sin(a),
    -252 * Math.cos(a),
    rear ? -185 - 65 * Math.sin(Math.PI * t) : 205 * Math.sin(Math.PI * t),
  ];
};
// Independently evaluate the circulation against the source current, including
// both effective sides and the opposite end of the closed coil.
const wire = [
  ...Array.from({ length: 201 }, (_, i) => coil(i / 200)),
  coil(1, true),
  ...Array.from({ length: 201 }, (_, i) => coil(1 - i / 200, true)),
  coil(0),
];
function fieldAt(point) {
  return wire.slice(1).reduce(
    (field, p, i) => {
      const previous = wire[i],
        delta = p.map((v, k) => v - previous[k]);
      const r = point.map((v, k) => v - (p[k] + previous[k]) / 2);
      const term = cross(delta, r),
        denominator = Math.hypot(...r) ** 3;
      return field.map((v, k) => v - term[k] / denominator);
    },
    [0, 0, 0],
  );
}
await test('end field lines close in the symmetry plane and arrows follow the coil current', () => {
  assert.ok(data.end.length >= 4);
  for (const line of data.end) {
    assert.ok(distance(line[0], line.at(-1)) < 0.01);
    assert.ok(
      line.every((p) => p.every(Number.isFinite) && Math.abs(p[0]) < 0.001),
    );
    for (let i = 2; i < line.length - 2; i += 11) {
      const tangent = line[i + 1].map((v, k) => v - line[i - 1][k]);
      const b = fieldAt(line[i]);
      const alignment =
        tangent.reduce((sum, v, k) => sum + v * b[k], 0) /
        (Math.hypot(...tangent) * Math.hypot(...b));
      assert.ok(
        alignment > 0.98,
        `streamline tangent must agree with B, got ${alignment}`,
      );
    }
  }
});

const orient = (a, b, c) =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
function intersects(a, b, c, d) {
  return (
    orient(a, b, c) * orient(a, b, d) < -1e-7 &&
    orient(c, d, a) * orient(c, d, b) < -1e-7
  );
}
await test('rounded main paths close through teeth and cross the air gap exactly twice', () => {
  const slots = [-63, -45, -27, -9, 9, 27, 45, 63];
  for (const line of context.window.inductionMainFlux) {
    assert.ok(distance(line[0], line.at(-1)) < 1e-8);
    let crossings = 0;
    let previousRadius = Math.hypot(...line.at(-1).slice(0, 2));
    for (let i = 0; i < line.length - 1; i++) {
      const p = line[i];
      const radius = Math.hypot(p[0], p[1]);
      const angle = (Math.atan2(p[0], -p[1]) * 180) / Math.PI;
      if (radius > 221.5 !== previousRadius > 221.5) crossings++;
      previousRadius = radius;
      assert.ok(radius > 91 && radius < 306);
      if (radius >= 231 && radius <= 276) {
        const halfWidth = (((radius < 240 ? 7 : 18) / 251) * 180) / Math.PI;
        assert.ok(
          slots.every((a) => Math.abs(angle - a) > halfWidth),
          'main flux cuts a stator slot',
        );
      }
      if (radius >= 178 && radius <= 204) {
        assert.ok(
          slots.every((a) => Math.abs(angle - a) > 3.2),
          'main flux cuts a rotor bar',
        );
      }
      // Reject the old sharp arc-to-chord joins; all tangent turns are gradual.
      const before = line[(i + line.length - 2) % (line.length - 1)];
      const after = line[i + 1];
      const a = p.slice(0, 2).map((v, k) => v - before[k]);
      const b = after.slice(0, 2).map((v, k) => v - p[k]);
      const cosine =
        a.reduce((sum, v, k) => sum + v * b[k], 0) /
        (Math.hypot(...a) * Math.hypot(...b));
      assert.ok(cosine > 0.98, 'main flux has a sharp corner');
    }
    assert.equal(crossings, 2);
  }
});
await test('distinct field lines in the same plane never cross', () => {
  for (const family of [
    context.window.inductionMainFlux.map((line) =>
      line.map((p) => p.slice(0, 2)),
    ),
    data.slot.concat(data.tip),
    data.end.map((line) => line.map((p) => p.slice(1))),
  ]) {
    for (let i = 0; i < family.length; i++)
      for (let j = 0; j < i; j++) {
        const a = family[i],
          b = family[j];
        for (let k = 1; k < a.length; k++)
          for (let l = 1; l < b.length; l++) {
            assert.ok(
              !intersects(a[k - 1], a[k], b[l - 1], b[l]),
              'magnetic field lines crossed',
            );
          }
      }
  }
});
