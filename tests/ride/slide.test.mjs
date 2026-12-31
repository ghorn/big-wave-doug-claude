// He gives a rail its edge as the water takes hold of it (givenOf in src/ride/rider.js). A setting, on unless he turns it off
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { givenOf, FIRM } from '../../src/ride/rider.js'; import { rides } from './sunset.mjs'; import { WAYS, WAITS, numberOf, wayOf, waitsOf } from '../../src/input/asks.js';
test('thumb back down from high on the face: whom only the thumb threw, he mostly stays up, and he comes down', async () => {
  const M = (await rides({ level: 'expert', waves: 10 })).filter(m => m.high > 0.5 && !m.ride('bite', null, 2).fell); assert.ok(M.length >= 5, `${M.length} moments`); // who falls with the thumb at rest as well is not lost by the thumb
  const go = waits => M.map(m => m.ride('bite', -0.45, 2, { waits })), fell = R => R.filter(o => o.fell).length, was = go(false), now = go(true);
  assert.ok(fell(was) >= 0.8 * M.length, `without it ${fell(was)} of ${M.length} fell`); assert.ok(fell(now) <= 0.5 * M.length, `with it ${fell(now)} of ${M.length} fell`);
  const down = now.filter((o, i) => !o.fell && M[i].course - o.at(-1).course > 10).length; assert.ok(down >= 0.6 * now.filter(o => !o.fell).length, `${down} came round`);
});
test('thumb up out of the drop: the same ride to the last step, with it or without', async () => {
  const M = (await rides({ level: 'expert', waves: 2 })).filter(m => m.where === 'low'); assert.ok(M.length);
  for (const m of M) { const [a, b] = [false, true].map(waits => m.ride('bite', 0.3, 1.5, { waits })); assert.ok(Math.abs(a.at(-1).course - b.at(-1).course) < 0.5, `${a.at(-1).course} ${b.at(-1).course}`); }
});
test('in the log it stands in the number of the law, and an old number is a ride without it', () => {
  WAYS.forEach((w, i) => { if (!w) return; assert.equal(numberOf(w, false), i); assert.equal(wayOf(numberOf(w, true)), w); assert.equal(waitsOf(numberOf(w, true)), true); assert.equal(waitsOf(i), false); assert.ok(i < WAITS); });
});
test('the edge a rail is given: all where nothing slides, more thumb is more edge, no corner, the same for both rails', () => {
  const near = (a, b, d) => assert.ok(Math.abs(a - b) < d, `${a} ${b}`), T = 0.14; near(givenOf(0.5, -0.1, T), 0.5, 0.01); assert.equal(givenOf(0, 0.1, T), 0); assert.ok(Math.tan(givenOf(1.1, 0.1, T)) < 1.1 * (T + 0.01) / (FIRM * 0.1));
  for (const s of [-0.1, 0, 0.03, 0.1]) { let was = -9; for (let e = -1.1; e <= 1.1; e += 0.01) { const g = givenOf(e, s, T); assert.ok(g > was, `less edge for more thumb at ${e}, slide ${s}`); was = g; near(g, -givenOf(-e, -s, T), 1e-12); if (Math.abs(e) > 0.001) assert.ok(Math.abs(g) <= Math.abs(e)); } }
  let was = null, step = null; for (let s = -0.1; s < 0.2; s += 0.001) { const g = givenOf(0.6, s, T); if (step !== null) assert.ok(Math.abs(g - was - step) < 0.01, `a corner at ${s}`); if (was !== null) step = g - was; was = g; }
});
