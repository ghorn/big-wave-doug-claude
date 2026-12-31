// A choice between two sides without a clock: it rests, a weak push does not move it, a strong one carries it over, and how long that takes comes from the push.
import test from 'node:test'; import assert from 'node:assert/strict'; import { sides } from '../../src/ride/math.js';
const run = (q, push, time, h = 1 / 240) => { let t = 0, over = Infinity; for (; t < time; t += h) { q = sides(q, push, h, 0.1); if (q > 0) over = Math.min(over, t); } return { q, over }; };
test('he stays on his side with no push and with a weak one', () => { for (const push of [0, 0.3]) { const r = run(-1, push, 20); assert.ok(r.q < -0.7, `${push}: ${r.q}`); } });
test('a strong push carries him over, a stronger one sooner, and he stays there', () => { const a = run(-1, 0.6, 5), b = run(-1, 2, 5); assert.ok(b.over < a.over && a.over < 2, `${a.over} ${b.over}`); assert.ok(run(a.q, 0, 20).q > 0.99); });
test('a short knock does not carry him over', () => { assert.ok(run(run(-1, 1, 0.05).q, 0, 5).q < -0.99); });
test('the step of the clock hardly matters', () => { const a = run(-1, 0.8, 5, 1 / 60).over, b = run(-1, 0.8, 5, 1 / 480).over; assert.ok(Math.abs(a - b) < 0.05, `${a} ${b}`); });
