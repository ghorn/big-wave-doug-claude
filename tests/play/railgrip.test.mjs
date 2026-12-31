// The edge a rail is given (givenOf in src/ride/rider.js) on a real wave, Sunset, Expert, from moments of whole rides
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { rides, swung } from '../ride/sunset.mjs'; import { WAYS, WAITS, numberOf, wayOf, waitsOf } from '../../src/input/asks.js';
test('thumb back down from high on the face: whom only the thumb threw, he mostly stays up, and he comes down', async () => {
  const M = (await rides({ level: 'expert', waves: 24 })).filter(m => m.high > 0.5 && !m.ride('bite', null, 2).fell); assert.ok(M.length >= 20, `${M.length} moments`); // so many waves that one ride more or less does not decide: over 48 waves 4 of 10 fall, in 10 waves it was once 7 of 13; who falls with the thumb at rest as well is not lost by the thumb
  const go = waits => [-0.45, -0.65].flatMap(x => M.map(m => m.ride('bite', x, 2, { waits }))), fell = R => R.filter(o => o.fell).length, was = go(false), now = go(true);
  assert.ok(fell(was) >= 0.8 * was.length, `without it ${fell(was)} of ${was.length} fell`); assert.ok(fell(now) <= 0.5 * now.length, `with it ${fell(now)} of ${now.length} fell`);
  const down = now.filter((o, i) => !o.fell && M[i % M.length].course - o.at(-1).course > 10).length; assert.ok(down >= 0.6 * now.filter(o => !o.fell).length, `${down} came round`);
});
test('from the other rail into the bottom turn: he comes round nearly as soon as without it', async () => {
  const M = (await swung({ waves: 9 })).filter(m => m.high < 0.35 && m.see.edge < 0); assert.ok(M.length >= 8, `${M.length} moments`);
  const mean = waits => { let s = 0; for (const m of M) { const o = m.ride('bite', 0.6, 1, { waits }); assert.ok(o.length > 40); s += o.at(-1).course - m.see.course; } return s / M.length; }, a = mean(false), b = mean(true); assert.ok(b > 0.6 * a, `${b.toFixed(0)} degrees after 1 s, without it ${a.toFixed(0)}`);
});
test('thumb up out of the drop: almost the same ride, with it or without', async () => {
  const M = (await rides({ level: 'expert', waves: 2 })).filter(m => m.where === 'low'); assert.ok(M.length);
  for (const m of M) { const [a, b] = [false, true].map(waits => m.ride('bite', 0.3, 1.5, { waits })); assert.ok(Math.abs(a.at(-1).course - b.at(-1).course) < 1.5, `${a.at(-1).course} ${b.at(-1).course}`); }
});
test('in the log it stands in the number of the law, and an old number is a ride without it', () => {
  WAYS.forEach((w, i) => { if (!w) return; assert.equal(numberOf(w, false), i); assert.equal(wayOf(numberOf(w, true)), w); assert.equal(waitsOf(numberOf(w, true)), true); assert.equal(waitsOf(i), false); assert.ok(i < WAITS); });
});
