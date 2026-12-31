// Every ride behind the ski begins where surfers take off (docs/TAKEOFF.md): near the place where the wave breaks first, with the lip some way off, and on a wave that is no closeout.
import test from 'node:test'; import assert from 'node:assert/strict'; import { field } from './helpers.mjs'; import { Scout, PEAK } from '../../src/play/spots.js';
const run = g => { let r; do r = g.next(); while (!r.done); return r.value; };
for (const key of Object.keys(PEAK)) test(`${key}: on the rope he begins at the peak`, () => {
  const f = field(key), scout = new Scout(f); let t = 30, last = -1;
  for (let i = 0; i < 3; i++) { const p = run(scout.plan(t, 'surf', 'tow', last, {})); assert.ok(p.wave != null, 'there is a wave');
    const off = (p.bare?.start.z ?? p.start.z) - p.peak; assert.ok(Math.abs(off) < 45, `wave ${p.wave}: ${off.toFixed(0)} m from the peak`); assert.ok(p.breaks > p.release, 'the lip has not come yet when he is let go'); last = p.wave; t = p.t; }
});
