// The spray of a rail: the drops come off the sheet as it was when it left the board, and a board without fins leaves more to its rail.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Effects } from '../src/play/effects.js'; import { SHARE } from '../src/play/carve.js';
// A turn to the right at 10 m/s on flat water, 0.8 g, for 1 s; then straight on. drops: how many are born in each step.
function ride(bare) {
  const E = new Effects(), dt = 1 / 60, W = { u: 0, v: 0, w: 0, nx: 0, ny: 1, nz: 0, d: 0 }, p = [0, 0, 0]; let a = 0, flow = 0; const born = [], far = [];
  for (let i = 0; i < 90; i++) {
    const t = i * dt, turns = i < 60; a += turns ? 0.785 * dt : 0; const v = [10 * Math.cos(a), 0, 10 * Math.sin(a)]; for (let k = 0; k < 3; k++) p[k] += v[k] * dt; const b = turns ? 0.67 : 0, right = [-Math.sin(a) * Math.cos(b), -Math.sin(b), Math.cos(a) * Math.cos(b)], up = [-Math.sin(a) * Math.sin(b), Math.cos(b), Math.cos(a) * Math.sin(b)];
    const was = E.next; E.update(dt, t, { p, v, com: [p[0], 1, p[2]], water: W, right, up, nose: [Math.cos(a), 0, Math.sin(a)], wind: [0, 0, 0], height: 0, speed: 10, load: 1, lean: b, riding: true, mass: 80, long: 1.9, bare });
    born.push((E.next - was + 1300) % 1300); for (let j = was; j !== E.next && i > 62; j = (j + 1) % 1300) far.push(Math.hypot(E.drops[j * 11] - p[0], E.drops[j * 11 + 2] - p[2])); if (i === 50) flow = E.carve.flow;
  } return { born, flow, far };
}
test('when he lets the edge go, the sheet that is still in the air goes on tearing', () => { const { born, far } = ride(false), sum = (a, b) => born.slice(a, b).reduce((x, y) => x + y, 0); assert.ok(sum(40, 60) > 50, `in the turn: ${sum(40, 60)}`); assert.ok(sum(67, 75) > sum(40, 60) / 8, `after it: ${sum(67, 75)} of ${sum(40, 60)}`); assert.ok(sum(84, 90) < sum(54, 60) / 4, 'and then it is over'); assert.ok(far.length && far.every(Number.isFinite)); });
test('a board without fins throws a third more with its rail', () => { const a = ride(false).flow, b = ride(true).flow; assert.ok(a > 1); assert.ok(Math.abs(b / a - 4 / 3) < 1e-6, `${b / a}`); assert.ok(SHARE / 0.75 < 1); });
