// The line behind a board tells how its edge bites: a thin one when the rail holds, a broad road when it lies flat, a broader one when it slides.
import test from 'node:test'; import assert from 'node:assert/strict'; import { Trail } from '../src/play/marks.js';
// 1.5 s at 10 m/s on flat water, the nose turned off the way by yaw; then half the width of the line as it is at the oldest place, m, and how much of a groove it is.
function line(carve, yaw) {
  const T = new Trail(), water = { y: 0, u: 0, v: 0, w: 0, nx: 0, ny: 1, nz: 0 }, q = [0, Math.sin(-yaw / 2), 0, Math.cos(yaw / 2)], wet = { l: 0, c: 0, r: 0, end: -0.9, on: 1 };
  for (let i = 0; i <= 90; i++) T.put(() => water, i / 60, [i / 6, 0, 0], q, 'short', null, carve, wet);
  const P = new Float32Array(200), D = new Float32Array(200), R = new Float32Array(200), n = T.fill(P, D, R), e = 4 * (n - 4); return { half: R[e + 1], groove: Math.abs(R[e + 3]) };
}
test('a rail that holds cuts a thin line, a flat board leaves a road, a sliding one a broader road and no line', () => {
  const flat = line(0, 0), holds = line(-1, 0.05), slides = line(-1, 0.45), other = line(1, -0.45);
  assert.ok(holds.groove > 0.9 && holds.half < 0.7 * flat.half, `${holds.half} ${flat.half}`); assert.ok(slides.groove < 0.1 && slides.half > 1.2 * flat.half, `${slides.half} ${flat.half}`);
  assert.ok(Math.abs(other.half - slides.half) < 1e-6, 'the same to both sides'); assert.ok(Math.abs(line(0, 0.05).half - flat.half) < 1e-9, 'a few degrees, as in any turn, change nothing');
});
