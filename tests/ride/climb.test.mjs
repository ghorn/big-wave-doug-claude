// Climbing back on from anywhere around the board, on level water: src/ride/rider.js, swim().
import test from 'node:test'; import assert from 'node:assert/strict'; import { createRide } from '../../src/ride/index.js'; import { flat } from '../../src/ride/synthetic.js';
const I = action => ({ roll: 0, fore: 0, crouch: 0.35, action, assist: { G: 1, B: 1, H: 1, S: 1 } });
// He is put at x (along), y (up) and z (across) of where he will lie, the board rolled over so far
function climb(kind, gear, rolled, [x, y, z]) {
  const r = createRide({ kind, gear, ocean: flat() }); r.reset({ start: 'swim', speed: 0 }); const p = r.Q, s = Math.sin(rolled / 2), c = Math.cos(rolled / 2), q = [p[3] * s + p[0] * c, p[1] * c + p[2] * s, p[2] * c - p[1] * s, p[3] * c - p[0] * s]; for (let i = 0; i < 4; i++) p[i] = q[i];
  const h = r.headingNow(), a = r.footX() + x; r.Xr[0] = r.X[0] + a * Math.cos(h) - z * Math.sin(h); r.Xr[1] = r.X[1] + y; r.Xr[2] = r.X[2] + a * Math.sin(h) + z * Math.cos(h); r.Vr.fill(0);
  let spin = 0, tries = 0, was = 'swim', t = 0, under = false; for (let k = 0; k < 120 * 24 && t === 0; k++) { r.step(k / 120, 1 / 120, I(k > 6 ? 1 : 0)); if (r.mode === 'mount') { if (was !== 'mount') { tries++; const d = [0, 1, 2].map(i => r.Xr[i] - r.X[i]), b = j => d[0] * r.R[j] + d[1] * r.R[3 + j] + d[2] * r.R[6 + j]; under ||= b(1) < 0 && Math.abs(b(2)) < r.gear.board.beam / 2; } spin = Math.max(spin, Math.hypot(...r.W)); } else if (r.mode !== 'swim') t = k / 120; was = r.mode; } return { spin, tries, t, under };
}
for (const [kind, gear, most = 5] of [['surf', 'short'], ['surf', 'gun'], ['surf', 'boogie'], ['surf', 'lounger', 7], ['surffoil', 'freeride'], ['wing', 'freeride']]) test(`${kind} ${gear}: he climbs on beside the board, never from under it, at the first try, and does not throw it over`, () => {
  for (const rolled of [0, 0.3, -0.45, 3]) for (const at of [[-0.3, -0.95, -0.7], [-0.3, -0.6, 0.05], [0.5, -0.6, 0.35], [-1.2, -0.25, -0.7]]) { const c = climb(kind, gear, rolled, at), say = JSON.stringify([rolled, at, c]); assert.ok(c.t > 0, 'not on it ' + say); assert.equal(c.tries, 1, say); assert.ok(!c.under, say); assert.ok(c.spin < most, say); }
});
