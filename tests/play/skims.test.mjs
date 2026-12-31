// A shin that cuts the surface: as wet as its part under water, and at speed with air behind it (B. Perry, Caltech E-55.1, 1954).
import test from 'node:test'; import assert from 'node:assert/strict'; import { Rag, shape, OPEN, trails } from '../../src/play/rag.js';
const near = (a, b, e, s) => assert.ok(Math.abs(a - b) < e, `${s}: ${a}`);
test('the drag coefficient: what was measured at speed, all of it when slow or under water, and nothing leaps', () => {
  for (const [d, V, want] of [[0.0635, 6.1, 0.51], [0.305, 3.66, 0.61], [0.21, 6.1, 0.53]]) near(1.4 * trails(-1, d, V, 1.4), want, 0.03, `${d} m deep, ${V} m/s`);
  assert.equal(trails(1, 0.3, 15, 1.4), 1); assert.equal(trails(5, 0.3, 15, 1.4), 1); assert.equal(trails(-1, 0.3, 0.5, 1.4), 1); near(trails(-1, 0.1, 100, 1.4), OPEN / 1.4, 1e-3, 'very fast');
  for (let c = -0.5; c < 1.5; c += 0.01) assert.ok(Math.abs(trails(c + 0.01, 0.2, 12, 1.4) - trails(c, 0.2, 12, 1.4)) < 0.02, `cover ${c}`); let was = trails(-1, 0.2, 15, 1.4); for (let V = 15; V > 0.1; V -= 0.05) { const k = trails(-1, 0.2, V, 1.4); assert.ok(k >= was && k <= 1 && k - was < 0.06, `${V} m/s`); was = k; }
});
// He hangs upright over still water that passes at V, his feet so deep; how hard it pulls in the first step
const pull = (deep, V) => { const r = new Rag({ sheets: () => [{ y: 0, nx: 0, ny: 1, nz: 0, u: V, v: 0, w: 0 }], water: (x, y, z, t, o = {}) => Object.assign(o, { u: V, v: 0, w: 0, air: 0, wet: y < 0 }), bed: () => -50 }), P = shape({}); let low = 9; for (let i = 0; i < P.length / 3; i++) low = Math.min(low, P[3 * i + 1]); for (let i = 0; i < P.length / 3; i++) { r.x[3 * i] = P[3 * i]; r.x[3 * i + 1] = P[3 * i + 1] - low - deep; r.x[3 * i + 2] = P[3 * i + 2]; } r.v.fill(0); r.step(0, 1 / 120); return r.vel?.[0] * r.mass ?? 0; };
test('ankles a hand deep feel the water, more the deeper, and never by a leap', () => { const at = [0.03, 0.1, 0.17, 0.24].map(d => pull(d, 7)); assert.ok(at[1] > 0.5, at.join()); for (let i = 1; i < 4; i++) assert.ok(at[i] > at[i - 1], at.join()); });
