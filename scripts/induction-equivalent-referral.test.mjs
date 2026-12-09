import assert from 'node:assert/strict';
import test from 'node:test';
import { referral } from '../public/induction-equivalent-referral-model.mjs';

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} ≈ ${b}`);

await test('frequency referral preserves complex current and separates converted power', () => {
  for (const s of [0.02, 0.05, 0.2, 0.5, 1]) {
    const d = referral(s);
    const denominator = d.r2 ** 2 + d.x2s ** 2;
    const equivalentDenominator = d.equivalentResistance ** 2 + d.x2 ** 2;
    close(
      (d.e2s * d.r2) / denominator,
      (d.e2 * d.equivalentResistance) / equivalentDenominator,
    );
    close(
      (-d.e2s * d.x2s) / denominator,
      (-d.e2 * d.x2) / equivalentDenominator,
    );
    close(d.r2 + d.mechanicalResistance, d.equivalentResistance);
    const gapPower = d.m2 * d.i2 ** 2 * d.equivalentResistance;
    close(d.m2 * d.i2 ** 2 * d.r2, s * gapPower);
    close(d.m2 * d.i2 ** 2 * d.mechanicalResistance, (1 - s) * gapPower);
  }
});

await test('winding referral preserves mmf and total complex power for unequal phase counts', () => {
  for (const m2 of [3, 6])
    for (const ke of [0.5, 2, 4])
      for (const s of [0.02, 0.2, 1]) {
        const d = referral(s, ke, m2);
        close(m2 * d.i2, 3 * ke * d.referredCurrent);
        close(
          (m2 * d.i2 ** 2 * d.r2) / s,
          (3 * d.referredCurrent ** 2 * d.referredResistance) / s,
        );
        close(
          m2 * d.i2 ** 2 * d.x2,
          3 * d.referredCurrent ** 2 * d.referredReactance,
        );
        close(d.e1 / d.e2s, ke / s);
        if (m2 === 3) close(d.kz, ke ** 2);
      }
});

await test('standstill removes mechanical resistance; synchronous limit tends to zero current', () => {
  close(referral(1).mechanicalResistance, 0);
  assert.ok(referral(1e-9).i2 < 1e-6);
  assert.throws(() => referral(0), RangeError);
});
