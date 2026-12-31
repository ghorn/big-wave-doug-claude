// A thumb held most of the way forward ends on a course on which the wing still carries him: he stays on the foil. Flat water, steady wind.
import test from 'node:test'; import assert from 'node:assert/strict';
import { ride } from './kit.mjs'; import { steady } from '../../src/ride/synthetic.js';
const go = (tack, wind, watch) => ride({ kind: 'wing', gear: 'easy', air: steady(-wind, 0, 0), time: 28, at: { heading: Math.PI + tack * 1.2, speed: 6 }, intent: t => ({ sheet: 0.8, wingYaw: t < 5 ? 0 : 0.65, assist: { G: 0.625, B: 0.6, H: 0.5, S: 0.3 } }), watch });
const off = r => { const h = r.headingNow() - Math.PI; return Math.abs(Math.atan2(Math.sin(h), Math.cos(h))); };
for (const tack of [1, -1]) test(`tack ${tack}: bearing away he ends where he still flies`, () => {
  let wet = 0, from = 0; const r = go(tack, 7, (k, t) => { if (t > 4.9 && t < 5) from = off(k); if (t > 5 && k.clear <= 0) wet++; });
  assert.equal(r.mode, 'stand', r.info.reason); assert.equal(wet, 0); assert.ok(off(r) < from - 0.05, `turned from ${from} to ${off(r)}`);
});
test('with more speed in hand he goes deeper', () => { const slow = off(go(1, 7)), fast = off(go(1, 10)); assert.ok(fast < slow - 0.1, `${fast} and ${slow} rad from downwind`); });
