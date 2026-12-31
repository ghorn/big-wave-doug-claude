// What stands before the sun (src/stand.js): in line with it a thing hides the sun, beside it not, and it does not matter how far below the water is.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { stand, pole, NONE, STANDS } from '../src/stand.js'; import { NC } from '../src/play/body.js';
const far = (A, i, p) => Math.hypot(...[0, 1].map(j => A[8 * i + 4 * j] * p[0] + A[8 * i + 4 * j + 1] * p[1] + A[8 * i + 4 * j + 2] * p[2] + A[8 * i + 4 * j + 3])), unit = v => v.map(x => x / Math.hypot(...v));
test('nothing there: the sun is everywhere', () => { for (let i = 0; i < STANDS; i++) assert.ok(far(NONE, i, [50, 2, -900]) > 2); });
test('there is room for board, wing and all his limbs', () => assert.ok(STANDS >= NC + 2));
test('a pole hides the sun along its shadow and nowhere else', () => { const sun = unit([0.5, 0.6, 0.3]), A = new Float32Array(NONE), a = [3, 1, 2], b = [3.4, 2.2, 1.7]; stand(A, 2, sun, ...pole(a, b, 0.2)); const m = a.map((v, i) => (v + b[i]) / 2);
  for (const k of [0, 1, 4]) assert.ok(far(A, 2, m.map((v, i) => v - k * sun[i])) < 1e-3); const side = unit([sun[2], 0, -sun[0]]); for (const k of [1, 4]) assert.ok(far(A, 2, m.map((v, i) => v - k * sun[i] + 1.5 * side[i])) > 1.5); assert.ok(far(A, 0, m) > 2); });
