import test from 'node:test'; import assert from 'node:assert/strict'; import { atlas } from './helpers.mjs';
import { COLS, WIDTH, ROWS, ROW_T, ROW_V, LM, rowOf, tauOf } from '../src/layout.js';
const at = (s, r, c, k) => atlas.data[s * atlas.stride + (r * WIDTH + c) * 8 + k];
test('all eight sections are present, finite and conserve energy', () => {
  assert.equal(atlas.sections.length, 8); assert.ok(atlas.data.every(Number.isFinite));
  for (const s of atlas.sections) { assert.ok(Math.abs(s.energyDrift) < 0.015, `${s.key} energy ${s.energyDrift}`); assert.ok(Math.abs(s.massDrift) < 0.05, `${s.key} mass ${s.massDrift}`); }
});
test('row and time mappings invert each other', () => { for (const td of [1.1, 1.3]) for (let r = 0; r < ROWS; r += 3) assert.ok(Math.abs(rowOf(tauOf(r, td), td) - r) < 1e-6); });
test('the lip overturns in the computed rows and only there does the section stay unfolded before', () => {
  atlas.sections.forEach((s, i) => { let back = 0; for (let c = LM.tip; c < LM.cave; c++) if (at(i, ROW_T - 4, c + 1, 0) < at(i, ROW_T - 4, c, 0)) back++; assert.ok(back > 30, s.key); for (let c = 0; c < COLS - 1; c++) assert.ok(at(i, ROW_V - 6, c + 1, 0) >= at(i, ROW_V - 6, c, 0) - 2e-3, `${s.key} col ${c}`); });
});
test('computed sections never cross themselves before the lip lands', () => {
  atlas.sections.forEach((s, i) => { for (const r of [66, 75, 84, 92, 97]) { const P = Array.from({ length: COLS }, (_, c) => [at(i, r, c, 0), at(i, r, c, 1)]);
    for (let a = 0; a < COLS - 1; a++) for (let b = a + 2; b < COLS - 1; b++) { const [p, q, m, n] = [P[a], P[a + 1], P[b], P[b + 1]], o = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]); assert.ok(!(o(p, q, m) * o(p, q, n) < 0 && o(m, n, p) * o(m, n, q) < 0), `${s.key} row ${r} segments ${a},${b}`); } } });
});
