// Curve: the circle of a full thumb goes with his own speed and with nothing else. No law knows the place, the size of the wave or how fast it runs.
import test from 'node:test'; import assert from 'node:assert/strict'; import { LAWS, TIGHT, AROUND, circleOf } from '../../src/ride/laws.js'; import { createRide } from '../../src/ride/index.js'; import { slope } from '../../src/ride/synthetic.js';
const curve = LAWS.find(l => l.id === 'curve'), DEG = 180 / Math.PI, edge = (U, a = 1) => DEG * curve.law({ a, side: 1, U, circle: circleOf(U), load: 1, most: 1, other: 1, helped: 0, holds: 1, clear: 1 }), none = { G: 0, B: 0, H: 0, S: 0 };
test('at the speeds usual on small waves and on giants a full thumb in Curve asks for 19 to 38 degrees of edge, and faster never for less', () => {
  let was = 0; for (const U of [9.4, 10.7, 10.8, 11.1, 12.8, 13.6, 15.2, 15.5, 15.8]) { const e = edge(U); assert.ok(e > 19 && e < 38, `${U} m/s: ${e}`); assert.ok(e >= was); was = e; }
});
test('fast, the same thumb is the same rate of turning; slow, it is the same circle', () => {
  const rate = U => U / circleOf(U); assert.ok(Math.abs(rate(20) - rate(15)) < 0.04 / AROUND * 2 && rate(20) < 1 / AROUND, `${rate(15)} ${rate(20)}`); assert.ok(circleOf(2) < 1.05 * TIGHT);
});
test('the circle follows his speed without a step, and the ride is told nothing of the wave', () => {
  const r = createRide({ kind: 'surf', ocean: slope({ angle: 0.3 }) }); r.reset({ start: 'stand', speed: 6, heading: 0 }); assert.ok(Math.abs(r.circle - circleOf(6)) < 0.5, `${r.circle}`); let was = r.circle, most = 0; for (let i = 0; i < 240 && r.mode === 'stand'; i++) { r.step(i / 120, 1 / 120, { asks: 'curve', line: 0, roll: 0, action: 0, assist: none }); most = Math.max(most, Math.abs(r.circle - was)); was = r.circle; }
  assert.ok(r.circle > circleOf(6) + 1, `${r.circle}`); assert.ok(Math.abs(r.circle - circleOf(r.U)) < 3, `${r.circle} ${circleOf(r.U)}`); assert.ok(most < 0.3, `a step of ${most} m`);
});
