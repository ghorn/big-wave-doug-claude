// Spray of a made wave: enough of it where the wave breaks, and none cut short
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { field } from './helpers.mjs'; import { WaveEngine } from '../src/engine.js';
import { asSettings, dialled } from '../src/play/ditch.js'; import { BREAKS } from '../src/breaks.js';
const N = 32, runs = (F, t, from, to, cam) => WaveEngine.prototype.peelRuns.call({ field: F }, F.wave(1), t, from, to, cam), cells = R => R.flatMap(([c, n, z0, all]) => Array.from({ length: n }, (_, i) => ({ line: c + i, z: z0 + (c + i) * all / N, L: all / N })));
test('its cells cover all of the water that throws spray, whatever the size and the angle, and always about as many', () => {
  for (const face of [1, 4, 12]) for (const angle of [40, 60]) for (const [from, to] of [[-0.35, 4], [1.2, 5], [2.2, 10]]) { const F = field('ditch', { ...BREAKS.ditch.set, wind: 0, ...asSettings(BREAKS.ditch.scale, { ...dialled, face, angle }) }), w = F.wave(1), t = w.T + 41.3, C = cells(runs(F, t, from, to));
    assert.ok(C.length >= 18 && C.length <= 30, `${face} m ${angle}: ${C.length} cells`); assert.equal(new Set(C.map(c => c.line)).size, C.length, 'no line twice');
    const lo = Math.min(...C.map(c => c.z)), hi = Math.max(...C.map(c => c.z + c.L)); for (const z of [lo, hi]) { const k = F.clock(w, z, t).tau; assert.ok(k < from || k > to, `${face} m ${angle}: the clock is ${k} at the end`); } }
});
test('a cell stands still in the water as long as it is in use', () => { const F = field('ditch', { ...BREAKS.ditch.set, wind: 0 }), w = F.wave(1), at = new Map(); let moved = 0; for (let t = w.T + 30; t < w.T + 34; t += 1 / 30) { const now = new Map(cells(runs(F, t, 1.2, 5)).map(c => [c.line, c.z])); for (const [l, z] of now) if (at.has(l) && Math.abs(at.get(l) - z) > 1e-6) moved++; at.clear(); for (const [l, z] of now) at.set(l, z); } assert.equal(moved, 0); });
test('none far from the eye', () => { const F = field('ditch', { ...BREAKS.ditch.set, wind: 0 }), w = F.wave(1); assert.deepEqual(runs(F, w.T + 30, 1.2, 5, { eye: [0, 2, 1e4] }), []); });
