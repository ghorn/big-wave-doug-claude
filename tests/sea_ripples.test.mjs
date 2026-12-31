// Open water: the ripples a board feels have no grid, keep their strength, and their slope is that of their height.
import test from 'node:test'; import assert from 'node:assert/strict'; import { OpenSea, TILE } from '../src/sea.js';
const F = new OpenSea('open', { ms: 9, gust: 0, slow: 0 }), o = {}, p = {}, rip = (x, z, t = 5) => { F.rest(x, z, t, o); F.rest(x, z, t, p, 0, false); return [o.y - p.y, o.Yx - p.Yx, o.Yz - p.Yz]; };
test('open water: the ripples do not come back after one tile, in any direction', () => {
  let most = 0; for (let a = 0; a < 180; a += 3) { const dx = TILE.size * Math.cos(a * Math.PI / 180), dz = TILE.size * Math.sin(a * Math.PI / 180); let uu = 0, vv = 0, uv = 0; for (let i = 0; i < 1500; i++) { const x = (i * 0.618034 % 1) * 1500, z = (i * 0.754878 % 1) * 1500, u = rip(x, z)[1], v = rip(x + dx, z + dz)[1]; uu += u * u; vv += v * v; uv += u * v; } most = Math.max(most, uv / Math.sqrt(uu * vv)); }
  assert.ok(most < 0.15, 'likeness ' + most.toFixed(2)); // laid twice as a grid it was .34
});
test('open water: strength and slope of the ripples', () => {
  let ss = 0, worst = 0; const n = 20000, d = 1e-4; for (let i = 0; i < n; i++) { const x = Math.sin(i * 12.9) * 3000, z = Math.cos(i * 7.7) * 3000, [, a, b] = rip(x, z); ss += (a * a + b * b) / n; if (i < 1500) worst = Math.max(worst, Math.abs((rip(x + d, z)[0] - rip(x - d, z)[0]) / 2 / d - a), Math.abs((rip(x, z + d)[0] - rip(x, z - d)[0]) / 2 / d - b)); }
  assert.ok(Math.abs(ss / F.mss.ripple - 1) < 0.05, 'mean square slope ' + ss + ', wanted ' + F.mss.ripple); assert.ok(worst < 2e-3, 'slope off by ' + worst);
});
