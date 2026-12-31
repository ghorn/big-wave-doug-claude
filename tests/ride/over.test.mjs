// An overturned board floats on its deck and the water slows it, as it does the right way up.
import test from 'node:test'; import assert from 'node:assert/strict'; import { createRide } from '../../src/ride/index.js'; import { flat } from '../../src/ride/synthetic.js';
const I = { roll: 0, fore: 0, crouch: 0.35, action: 0, assist: { G: 1, B: 1, H: 1, S: 1 } };
function alone(gear, over) { // the board by itself on level water, he is far off and does nothing
  const r = createRide({ kind: 'surf', gear, ocean: flat() }); r.reset({ start: 'swim', speed: 0 }); const f = r.headingNow(), p = r.q || r.Q; if (over) { const o = [p[3], p[2], -p[1], -p[0]]; for (let i = 0; i < 4; i++) p[i] = o[i]; }
  r.Xr[0] -= 2.5 * Math.cos(f); r.Xr[2] -= 2.5 * Math.sin(f); r.Xr[1] = -0.2; r.Vr.fill(0); r.leash = false; for (let k = 0; k < 360; k++) r.step(k / 120 - 3, 1 / 120, I); return [r, f];
}
const glide = (gear, over) => { const [r, f] = alone(gear, over); r.V[0] = Math.cos(f); r.V[1] = 0; r.V[2] = Math.sin(f); const y = []; for (let k = 0; k < 360; k++) { r.step(k / 120, 1 / 120, I); y.push(r.X[1]); } return { v: Math.hypot(r.V[0], r.V[2]), bob: Math.max(...y.slice(120)) - Math.min(...y.slice(120)), level: r.sheet[1] }; };
for (const gear of ['short', 'longboard', 'gun', 'lounger']) test(`${gear}: overturned it lies still on the water and loses its way about as soon`, () => { const a = glide(gear, false), b = glide(gear, true); assert.ok(a.level > 0.99 && b.level < -0.99, JSON.stringify([a, b])); assert.ok(b.v < 1.4 * a.v, `after 3 s ${b.v} against ${a.v} m/s`); assert.ok(b.bob < 0.02, 'bobs by ' + b.bob); });
