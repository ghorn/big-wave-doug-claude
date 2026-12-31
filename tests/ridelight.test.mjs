// What the sky sheds on riders: more than the clear blue, warmer with clouds, never brighter than a face in the sun.
import test from 'node:test'; import assert from 'node:assert/strict'; import { skyLight } from '../src/play/sea.js'; import { BREAKS } from '../src/breaks.js';
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], of = (s, cloud = s.cloud) => { const L = { hor: s.horizon, zen: s.zenith, sunCol: s.sun.map(v => 1.6 * v), p: [s.haze, cloud] }; return [skyLight(L), L]; };
test('clouds add light, and warm light', () => { for (const k in BREAKS) { const s = BREAKS[k].sky, [a] = of(s, 0.02), [b] = of(s, 0.5); assert.ok(lum(b) > lum(a), k); assert.ok(b[0] / b[2] > a[0] / a[2], k); } });
test('between the clear sky and the sun', () => { for (const k in BREAKS) { const [a, L] = of(BREAKS[k].sky), clear = L.hor.map((h, i) => 0.55 * h + 0.45 * L.zen[i]); assert.ok(lum(a) > 1.1 * lum(clear), k); assert.ok(lum(a) < 0.45 * lum(L.sunCol), k); } });
