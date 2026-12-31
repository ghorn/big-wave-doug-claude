// The edge a rail is given (givenOf in src/ride/rider.js) on a real wave, Sunset, Expert, from moments of whole rides
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { rides, swung } from '../ride/sunset.mjs'; import { WAYS, WAITS, numberOf, wayOf, waitsOf } from '../../src/input/asks.js';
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
