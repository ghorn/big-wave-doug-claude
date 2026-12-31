// The spray says how close the rail is to letting go: the sheet tears sooner, first at the tail, and carries as much water as before.
import test from 'node:test'; import assert from 'node:assert/strict'; import { Effects } from '../src/play/effects.js'; import { SeenAs } from '../src/play/seenas.js';
// A turn of 1 g at 10 m/s for 0.6 s. Then how old the sheet is at its tail and at its front, 0 to 1, as the picture gets it; how much left the rail in the last 2 bursts, and the least and most of a moment
function turn(near) {
  const E = new Effects(), dt = 1 / 60, U = 10, w = 9.81 / U, wet = { l: 0.2, c: 0.3, r: 0.5, end: -0.9, beam: 0.22, on: 1 }, out = []; let t = 0, x = 0, z = 0;
  for (let i = 0; i < 60; i++) { t += dt; const h = w * t, c = Math.cos(h), s = Math.sin(h); x += U * c * dt; z += U * s * dt; const b = Math.cos(0.75), a = Math.sin(0.75);
    E.update(dt, t, { p: [x, 0, z], com: [x, 0.8, z], nose: [c, 0, s], right: [-s * b, -a, c * b], up: [-s * a, b, c * a], v: [U * c, 0, U * s], water: { y: 0, u: 0, v: 0, w: 0, nx: 0, ny: 1, nz: 0 }, load: 1, lean: 0, height: 0, speed: U, riding: true, wind: [0, 0, 0], long: 1.9, wet, near });
    const S = E.sheets[E.sheets[0].q > E.sheets[1].q ? 0 : 1]; if (i >= 43) out.push(S.rows[S.head * (S.rows.length / 24) + 18]); }
  E.weave(t); const i = E.sheets[0].q > E.sheets[1].q ? 0 : 1, S = E.sheets[i], cols = 13, q = 8, at = i * E.net.length / 2 + 4 * cols * q;
  return { tail: E.net[at + 4], front: E.net[at + (cols - 1) * q + 4], q: S.q, mean: out.reduce((a, b) => a - Math.log(1 - b), 0) / out.length /* of the water, not of how thick it looks */, least: Math.min(...out), most: Math.max(...out) };
}
test('near its limit the sheet comes in bursts and tears sooner, most at the tail, with about as much water in it', () => {
  const calm = turn(0), odd = turn(1), half = turn(0.5); assert.ok(calm.q > 0.3, `${calm.q}`); assert.ok(odd.tail > half.tail && half.tail > calm.tail, `${odd.tail} ${half.tail} ${calm.tail}`);
  assert.ok(odd.front > calm.front && odd.tail - calm.tail > odd.front - calm.front); assert.equal(odd.q, calm.q); assert.ok(calm.most < 1.2 * calm.least, `${calm.least} ${calm.most}`); assert.ok(odd.most > 4 * odd.least, `${odd.least} ${odd.most}`);
  assert.ok(Math.abs(odd.mean - calm.mean) < 0.1 * calm.mean, `${odd.mean} ${calm.mean}`);
});
test('a replay knows how close the rail was', () => {
  const S = new SeenAs(8), cam = { eye: [0, 1, 0], target: [1, 1, 0], fov: 40 }; S.push(1, cam, false, { rail: 0.2 }); S.push(2, cam, false, { rail: 0.8 }); assert.ok(Math.abs(S.at(1.5).rail - 0.5) < 1e-9); S.push(3, cam); assert.equal(S.at(3).rail, 0);
});
