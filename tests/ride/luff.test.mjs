// Short of speed he keeps off the wind; a full thumb into the wind makes him point higher sooner than a light one, on the middle level of help and below. Flat water, steady wind.
import test from 'node:test'; import assert from 'node:assert/strict';
import { ride } from './kit.mjs'; import { steady } from '../../src/ride/synthetic.js';
for (const tack of [1, -1]) test(`tack ${tack}: full back thumb trades speed for height`, () => {
  const off = yaw => { const r = ride({ kind: 'wing', gear: 'easy', air: steady(-8, 0, 0), time: 9, at: { heading: Math.PI + tack * 1.5, speed: 6 }, intent: t => ({ sheet: 0.9, wingYaw: t < 3 ? 0 : -yaw, assist: { G: 0.625, B: 0.6, H: 0.5, S: 0.3 } }) }); assert.equal(r.mode, 'stand', r.info.reason); const h = r.headingNow() - Math.PI; return Math.PI - Math.abs(Math.atan2(Math.sin(h), Math.cos(h))); };
  const full = off(1), light = off(0.6); assert.ok(full < light - 0.08, `${full} and ${light} rad from the wind`);
});
test('with full help he keeps the old caution: a full thumb points no higher than a light one', () => {
  const off = yaw => { const r = ride({ kind: 'wing', gear: 'easy', air: steady(-8, 0, 0), time: 9, at: { heading: Math.PI + 1.5, speed: 6 }, intent: t => ({ sheet: 0.9, wingYaw: t < 3 ? 0 : -yaw, assist: { G: 1, B: 1, H: 1, S: 0.6 } }) }); assert.equal(r.mode, 'stand', r.info.reason); return r.headingNow(); };
  assert.ok(Math.abs(off(1) - off(0.6)) < 0.05);
});
