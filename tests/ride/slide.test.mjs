// He gives a rail its edge as the hill allows (givenOf in src/ride/rider.js). A setting, off unless he sets it
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { givenOf, hauls, FIRM, LITTLE } from '../../src/ride/rider.js';
test('the edge a rail is given: all where nothing slides, more thumb is more edge, no corner, the same for both rails', () => {
  const near = (a, b, d) => assert.ok(Math.abs(a - b) < d, `${a} ${b}`), T = 0.14; near(givenOf(0.5, -0.1, T), 0.5, 0.01); assert.equal(givenOf(0, 0.1, T), 0); assert.ok(Math.tan(givenOf(1.1, 0.1, T)) < 1.1 * (T + 0.01) * (1 + LITTLE / 0.1) / (FIRM * 0.1));
  for (const s of [-0.1, 0, 0.03, 0.1]) { let was = -9; for (let e = -1.1; e <= 1.1; e += 0.01) { const g = givenOf(e, s, T); assert.ok(g > was, `less edge for more thumb at ${e}, slide ${s}`); was = g; near(g, -givenOf(-e, -s, T), 1e-12); if (Math.abs(e) > 0.001) assert.ok(Math.abs(g) <= Math.abs(e)); } }
  let was = null, step = null; for (let s = -0.1; s < 0.2; s += 0.001) { const g = givenOf(0.6, s, T); if (step !== null) assert.ok(Math.abs(g - was - step) < 0.01, `a corner at ${s}`); if (was !== null) step = g - was; was = g; }
});
test('what the hill does to a rail: the lower one gets less, the more so the steeper and the slower; level water and the upper rail are left alone', () => {
  const T = 0.16, g = (cross, U, e = -0.5) => givenOf(e, hauls(cross, U), T) / e; assert.ok(g(0, 8) > 0.9); assert.ok(g(0.35, 8) > 0.98, 'the upper rail'); let was = 1; for (let c = 0; c < 0.7; c += 0.02) { const v = g(-c, 7); assert.ok(v <= was + 1e-9 && was - v < 0.08); was = v; }
  assert.ok(g(-0.35, 7) < 0.6); assert.ok(g(-0.35, 12) > g(-0.35, 7)); assert.ok(Number.isFinite(g(-0.35, 0)));
});
