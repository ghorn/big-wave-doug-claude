import test from 'node:test'; import assert from 'node:assert/strict'; import { fill } from '../src/play/wing.js'; import { polar } from '../src/ride/wing.js';
const D = Math.PI / 180, at = (v, a) => fill([-v * Math.cos(a * D), v * Math.sin(a * D), 0]);

test('wing: open it luffs, held it is full, drawn in it bows out farther, by the lift of the ride', () => {
  const open = at(6, 0), held = at(6, 9), drawn = at(6, 18), lift = polar(18 * D)[0] / polar(9 * D)[0];
  assert.ok(open[1] > 0.95 && open[0] < 0.05 && open[2] < 0.01); assert.ok(held[0] === 1 && held[1] < 0.1); assert.ok(drawn[1] === 0 && Math.abs(drawn[2] / held[2] / lift - 1) < 0.1);
  let last = -1; for (let a = 0; a <= 18; a++) { const p = at(6, a)[2]; assert.ok(p >= last); last = p; } assert.ok(at(30, 20)[2] === 1.3); assert.equal(fill(null)[2], 0.7);
});
