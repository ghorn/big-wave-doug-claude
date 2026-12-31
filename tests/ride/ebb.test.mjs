// A planing board that is held still in height and trim over small waves: what the bumps push up they also take back.
import test from 'node:test'; import assert from 'node:assert/strict'; import { createRide } from '../../src/ride/index.js'; import { flat, sine } from '../../src/ride/synthetic.js'; import { matrix } from '../../src/ride/math.js'; import { G } from './kit.mjs';

const held = (gear, ocean, U, q, y, from, to, move = () => [0, 0]) => { // mean force of the hull straight up, N, and mean power the water gives the board, W, between two times; move: how far up he is taken, m, and how fast
  const r = createRide({ kind: 'surf', gear, ocean }), h = r.h, n = r.every; r.reset({ speed: U, start: 'stand', heading: 0 }); let up = 0, power = 0, m = 0;
  const place = t => { const [d, v] = move(t); r.X[0] = U * t; r.X[1] = y + d; r.X[2] = 0; r.V[0] = U; r.V[1] = v; r.V[2] = 0; r.W.fill(0); for (let i = 0; i < 4; i++) r.Q[i] = q[i]; matrix(r.Q, r.R); };
  place(0); r.hull.reset(); r.sample(r.pa, r.wa, r.aa, 0, 0, true); r.sample(r.pb, r.wbs, r.ab, n * h, n * h, false);
  for (let i = 0; i * h < to; i++) {
    place(i * h); if (i && i % n === 0) { [r.pa, r.pb] = [r.pb, r.pa]; [r.wa, r.wbs] = [r.wbs, r.wa]; [r.aa, r.ab] = [r.ab, r.aa]; r.sample(r.pb, r.wbs, r.ab, (i + n) * h, n * h, false); }
    r.A.fill(0); r.F.fill(0); r.J.fill(0); r.wb.fill(0); for (let a = 0; a < 3; a++) r.vb[a] = r.R[a] * U + r.R[3 + a] * r.V[1]; r.blend((i % n + 0.5) / n); r.hull.apply(r, h, r.weight);
    if (i * h >= from) { for (let a = 0; a < 3; a++) { const f = r.F[a] + r.J[a] / h; up += r.R[3 + a] * f; power += f * r.vb[a]; } m++; }
  }
  return { up: up / m, power: power / m };
};
const rest = (gear, U) => { const r = createRide({ kind: 'surf', gear, ocean: flat() }); r.reset({ speed: U, start: 'stand', heading: 0 }); return [[...r.Q], r.X[1]]; };
const GEARS = ['short', 'fish', 'funboard', 'longboard', 'semigun', 'gun', 'tow'];
test('held over waves of 1 cm a planing board is pushed up no more than on level water: what comes under it with a bump goes with it too', () => {
  const off = [];
  for (const gear of GEARS) for (const U of [8, 12, 16]) {
    const [q, y] = rest(gear, U), calm = held(gear, flat(), U, q, y, 0.1, 0.3).up;
    for (const L of [1, 2, 3, 5, 10]) { const k = 2 * Math.PI / L, om = Math.sqrt(G * k), T = 2 * Math.PI / (k * U + om), rate = held(gear, sine({ height: 0.02, period: 2 * Math.PI / om, dir: Math.PI }), U, q, y, 0.3, 0.3 + Math.max(4, Math.ceil(0.5 / T)) * T).up / calm; if (!(Math.abs(rate - 1) < 0.05)) off.push(`${gear} ${U} m/s, ${L} m: ${rate.toFixed(3)}`); }
  }
  assert.deepEqual(off, []);
});
test('moved up and down on level water a planing board gets no energy from it', () => {
  for (const gear of GEARS) for (const U of [8, 14]) { const [q, y] = rest(gear, U); for (const f of [1, 3, 6]) { const w = 2 * Math.PI * f, P = held(gear, flat(), U, q, y, 1 / f, 4 / f, t => [0.02 * Math.sin(w * t), 0.02 * w * Math.cos(w * t)]).power; assert.ok(P < 0, `${gear} ${U} m/s, ${f} Hz: ${P.toFixed(0)} W`); } }
});
test('pulled up out of the water it is given no push up', () => {
  for (const gear of ['short', 'semigun', 'longboard']) for (const [U, v] of [[0, 2], [0, 5], [14, 4]]) { const [q, y] = rest(gear, 14), F = held(gear, flat(), U, q, y - (U ? 0 : 0.05), 0.05, 0.05 + 0.3 / v, t => t < 0.05 ? [0, 0] : [(t - 0.05) * v, v]).up * 0.3 / v; assert.ok(F < 1, `${gear} ${U} m/s, up at ${v} m/s: ${F.toFixed(2)} N s`); }
});
test('at a trim of 4 degrees too, where a hollow of the wave runs through under the board', () => {
  const U = 14, a = 4 * Math.PI / 180, q = [0, 0, Math.sin(a / 2), Math.cos(a / 2)], k = Math.PI, om = Math.sqrt(G * k), T = 2 * Math.PI / (k * U + om), weight = createRide({ kind: 'surf', gear: 'longboard', ocean: flat() }).weight; let lo = -0.3, hi = 0.6;
  for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (held('longboard', flat(), U, q, m, 0.1, 0.12).up > weight) lo = m; else hi = m; }
  const rate = held('longboard', sine({ height: 0.02, period: 2 * Math.PI / om, dir: Math.PI }), U, q, lo, 0.3, 0.3 + 8 * T).up / held('longboard', flat(), U, q, lo, 0.1, 0.3).up; assert.ok(Math.abs(rate - 1) < 0.05, rate.toFixed(3));
});
