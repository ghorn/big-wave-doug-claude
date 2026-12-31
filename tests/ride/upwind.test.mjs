// How he bears the pull of the wing: he draws in when it fails, and rides deeper when it is strong. Flat water, steady wind or one step.
import test from 'node:test'; import assert from 'node:assert/strict';
import { ride } from './kit.mjs'; import { steady } from '../../src/ride/synthetic.js';
const FROM = -Math.PI / 2; // the wind blows to +z, so it comes from here
const go = (course, air, t1, watch) => { const r = ride({ kind: 'wing', gear: 'easy', air, time: t1, at: { heading: FROM + 1.5, speed: 7 }, intent: () => ({ look: FROM + course, sheet: 0.9 }), watch }); assert.equal(r.mode, 'stand', r.info.reason); };
test('the wind drops at a stroke: within a tenth of a second he draws the wing in, not out', () => {
  let was = null, now = null; const drop = (x, y, z, t, o) => { o[0] = o[1] = 0; o[2] = t < 25 ? 8 : 4; return o; };
  go(1.4, drop, 26, (r, t) => { const a = r.wing.gamma - r.wing.open; if (t < 24.98) was = a; if (t < 25.11) now = a; }); assert.ok(now > was + 0.01, `chord to the felt wind: ${was} before, ${now} after`);
});
test('close to the wind he hangs harder and rides deeper', () => {
  const mean = course => { let n = 0, hangs = 0, depth = 0; go(course, steady(0, 0, 8), 35, (r, t) => { if (t > 25) { n++; hangs += Math.abs(r.hangs); depth += r.info.foilDepth; } }); return { hangs: hangs / n, depth: depth / n }; };
  const close = mean(1.3), broad = mean(2.4); assert.ok(close.hangs > broad.hangs + 50, `${close.hangs} N, ${broad.hangs} N`); assert.ok(close.depth > broad.depth + 0.04, `${close.depth} m, ${broad.depth} m`);
});
