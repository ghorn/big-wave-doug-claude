// What a body and a board feel in white water: src/ride/ocean.js over a made-up field.
import test from 'node:test'; import assert from 'node:assert/strict'; import { oceanFor } from '../../src/ride/ocean.js';
// Level water h deep that streams with u, as white as q. on: when it is white.
const field = ({ h = 12, u = 0, q = 1.6, thin = 2, on = () => true } = {}) => ({ def: { scale: 10 }, s: { size: 1 }, bottom: () => -h, layers: (x, z, t) => [{ y: 0, nx: 0, ny: 1, nz: 0, u, v: 0, w: 0, up: true, turbulence: on(t) ? q : 0 }],
  water(x, y, z, t, o) { o.air = y > 0; o.depth = -y; o.u = o.air ? 0 : u; o.v = o.w = 0; o.turbulence = o.air || !on(t) ? 0 : q * Math.exp(y / thin); return o; } });
const rms = (f, n = 4000) => { let s = 0; for (let i = 0; i < n; i++) s += f(i) ** 2; return Math.sqrt(s / n); };
test('eddies go with the water: whoever drifts along stays in the same one', () => {
  const o = {}, O = oceanFor(field({ u: 8 })), v = (x, t) => O.water(x, -4, 0, t, o).v, all = rms(i => v(i * 7.3, i * 1.7)), D = 0.5; assert.ok(all > 0.3);
  assert.ok(rms(i => v(i * 7.3 + 8 * D, i * 1.7 + D) - v(i * 7.3, i * 1.7)) < 0.8 * all, 'with it'); assert.ok(rms(i => v(i * 7.3, i * 1.7 + D) - v(i * 7.3, i * 1.7)) > 1.0 * all, 'standing still');
});
test('they are as big as the water is deep: deep water stirs a man metres down, over a reef nothing gets that far, and none goes through the bed or the surface', () => {
  const o = {}, at = (h, d) => { const O = oceanFor(field({ h })); return rms(i => O.water(i * 7.3, -d, i * 3.1, i * 1.7, o).v); }, way = (h, d) => { const O = oceanFor(field({ h })); let sum = 0; for (let k = 0; k < 60; k++) { let y = -d, lo = y, hi = y; for (let t = 0; t < 8; t += 0.05) { y = Math.max(-h + 0.3, Math.min(-0.2, y + O.water(k * 31, y, k * 17, k * 50 + t, o).v * 0.05)); lo = Math.min(lo, y); hi = Math.max(hi, y); } sum += hi - lo; } return sum / 60; }; // way: metres up and down in 8 s for whatever goes with it
  assert.ok(way(14, 5) > 2.5); assert.ok(way(3, 1.5) < 1.8); assert.ok(at(14, 13.95) < 0.05); assert.ok(at(14, 5) > 2 * at(14, 0.1));
});
test('what comes down from the roller still has part of its speed', () => {
  const f = field(); const base = f.water; f.water = (x, y, z, t, o) => { base(x, y, z, t, o); if (!o.air) o.u = y > -1 ? 10 : 4; return o; }; const O = oceanFor(f), o = {}; let down = [0, 0], up = [0, 0]; for (let i = 0; i < 6000; i++) { O.water(i * 7.3, -6, i * 3.1, i * 1.7, o); const a = o.v < -0.6 ? down : o.v > 0.6 ? up : null; if (a) { a[0] += o.u; a[1]++; } } assert.ok(down[0] / down[1] > up[0] / up[1] + 0.8);
});
test('air takes the float from under him while it is white, and only a body asks for what is left of it: that rises out sooner where it is shallow', () => {
  const o = { body: true }, over = { on: t => t < 0 }, air = (h, t, d = 1, b = true) => { o.body = b; return oceanFor(field({ h, ...over }), { turbulence: false }).water(0, -d, 0, t, o).air; }; assert.ok(air(12, -20) > 0.1); assert.ok(air(12, 4) > 0.03); assert.ok(air(12, 4) > 2 * air(3, 4)); assert.ok(air(12, 25) < 0.005); assert.equal(air(12, 4, 1, false), 0); assert.ok(air(12, -20, 8) < 0.05);
});
test('one wave period after the breaking hardly any of the air is left, also where the water is deep: 5% was measured, and a twentieth of air is all it takes to keep him down', () => {
  for (const period of [10, 16]) { const f = field({ h: 16, on: t => t < 0 }); f.s.period = period; const O = oceanFor(f, { turbulence: false }), o = { body: true }, air = t => O.water(0, -1, 0, t, o).air, all = air(-20); assert.ok(all > 0.2); assert.ok(air(period / 2) < 0.25 * all && air(period / 2) > 0.1 * all, `${air(period / 2) / all}`); assert.ok(air(0.8 * period) < 0.11 * all); }
});
test('calm water stays calm', () => { const o = { body: true }, O = oceanFor(field({ q: 0, u: 3 })); O.water(3, -2, 1, 5, o); assert.deepEqual([o.u, o.v, o.w, o.air, o.wet], [3, 0, 0, 0, true]); });
