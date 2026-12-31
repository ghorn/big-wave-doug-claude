import test from 'node:test'; import assert from 'node:assert/strict'; import { createRide } from '../../src/ride/index.js'; import { slope } from '../../src/ride/synthetic.js';
// A bump turns his nose off the line he keeps. A thumb that hardly presses must not make him forget that line: he comes back as with no thumb at all.
const after = line => { const r = createRide({ kind: 'surf', gear: 'short', ocean: slope({}) }), step = (i, line) => r.step(i / 60, 1 / 60, { line, assist: { G: 1, B: 1, H: 1, S: 1 } }); r.reset({ start: 'stand', speed: 8, heading: 0 });
  for (let i = 0; i < 60; i++) step(i, 0); r.V[2] += 4; r.Vr[2] += 4; for (let i = 60; i < 150; i++) step(i, line); assert.equal(r.mode, 'stand'); return r.headingNow() * 57.3; };
test('pushed off sideways with a thumb that hardly presses he comes back to his line', () => { const none = after(0); for (const x of [0.04, -0.04]) { const d = after(x) - none; assert.ok(Math.abs(d) < 12, `${x}: ${d}`); } });
