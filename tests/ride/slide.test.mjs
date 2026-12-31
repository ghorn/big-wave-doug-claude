// He gives a rail its edge as the water takes hold of it (GRIP in src/ride/rider.js). His choice, off unless he sets it
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { gripOf } from '../../src/ride/rider.js'; import { rides } from './sunset.mjs'; import { WAYS, WAITS, numberOf, wayOf, waitsOf } from '../../src/input/asks.js';
test('thumb back down from high on the face: most stay up who fell, the wish is the same, and he comes down', async () => {
  const M = (await rides({ level: 'expert', waves: 4 })).filter(m => m.where === 'top'); assert.ok(M.length >= 6);
  const go = waits => M.map(m => m.ride('bite', -0.45, 2, { waits })), fell = R => R.filter(o => o.fell).length, was = go(false), now = go(true);
  assert.ok(fell(was) >= 0.7 * M.length, `without it ${fell(was)} of ${M.length} fell`); assert.ok(fell(now) <= 0.5 * fell(was), `with it ${fell(now)} of ${M.length} fell`);
  const down = now.filter((o, i) => !o.fell && M[i].course - o.at(-1).course > 10).length; assert.ok(down >= 0.6 * now.filter(o => !o.fell).length, `${down} came round`);
});
test('thumb up out of the drop: the same ride to the last step, with it or without', async () => {
  const M = (await rides({ level: 'expert', waves: 2 })).filter(m => m.where === 'low'); assert.ok(M.length);
  for (const m of M) { const [a, b] = [false, true].map(waits => m.ride('bite', 0.3, 1.5, { waits })); assert.ok(Math.abs(a.at(-1).course - b.at(-1).course) < 0.5, `${a.at(-1).course} ${b.at(-1).course}`); }
});
test('in the log it stands in the number of the law, and an old number is a ride without it', () => {
  WAYS.forEach((w, i) => { if (!w) return; assert.equal(numberOf(w, false), i); assert.equal(wayOf(numberOf(w, true)), w); assert.equal(waitsOf(numberOf(w, true)), true); assert.equal(waitsOf(i), false); assert.ok(i < WAITS); });
});
test('the grip of a rail: whole where the slide takes nothing, one smooth line, the same for both rails', () => {
  const at = (e, s, t = 0.14) => gripOf(e, s, t); assert.equal(at(0.5, 0), 1); assert.equal(at(0.5, -0.2), 1); assert.equal(at(0, 0.3), 1); assert.equal(at(0.7, 0.3), 0); let was = 1, step = null;
  for (let s = -0.05; s < 0.3; s += 0.001) { const g = at(-0.6, -s); assert.equal(g, at(0.6, s)); assert.ok(g <= was + 1e-12); const d = was - g; if (step !== null) assert.ok(Math.abs(d - step) < 0.002, `a corner at ${s}`); step = d; was = g; }
});
