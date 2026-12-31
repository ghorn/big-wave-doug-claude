// The code and the baked data must be of the same build: the surface may move along its normal only as fast as the water in it. With data of another build this is wrong by metres a second, and nothing else says so.
import test from 'node:test'; import assert from 'node:assert/strict'; import { field } from './helpers.mjs'; import { BREAKS } from '../src/breaks.js';
for (const k of Object.keys(BREAKS)) test('water and surface move together: ' + k, () => {
  const f = field(k, {}), e = [], d = 0.01; let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 12000 && e.length < 300; i++) { const w = f.wave(2 + (r() * 20 | 0)), z = w.zp + (r() - 0.3) * 60 * w.dir, t = w.T - 6 * r(), x = (r() - 0.7) * 60, L = f.layers(x, z, t); if (L.length !== 1 || L[0].y < Math.min(2, 0.3 * w.L)) /* a small wave has no water 2 m up */ continue; const h = L[0], A = f.layers(x, z, t - d), B = f.layers(x, z, t + d); if (A.length !== 1 || B.length !== 1) continue; e.push(Math.abs((B[0].y - A[0].y) / (2 * d) * h.ny - (h.u * h.nx + h.v * h.ny + h.w * h.nz))); }
  e.sort((a, b) => a - b); assert.ok(e.length > 100, `${e.length} places`); assert.ok(e[e.length >> 1] < 0.2, `half of the places are off by more than ${e[e.length >> 1].toFixed(2)} m/s: build the data again with tools/solve.mjs and tools/bake.mjs`);
});
