// Birds and the sea lion as numbers: src/life/birds.js without a chip. How they look is for the eye.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'fs'; import { gunzipSync } from 'zlib'; import { field, atlas } from './helpers.mjs'; import { needAtlas } from '../src/atlas.js'; import { Birds, KIND, WHERE, SLOTS, flock, flight } from '../src/life/birds.js';
atlas.get = async f => { const b = gunzipSync(readFileSync(new URL('../data/' + f, import.meta.url))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }; for (const key of Object.keys(WHERE)) await needAtlas(atlas, key);
const PLACES = Object.keys(WHERE), at = (B, k) => [...B.A.slice(k * 4, k * 4 + 3)], gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

test('one mesh, few triangles, whole', () => {
  const m = flock(), n = m.v.length / 6; assert.equal(m.from.length, SLOTS + 1); assert.ok(m.i.length / 3 < 7000, 'triangles of all: ' + m.i.length / 3); for (let k = 0; k < SLOTS; k++) assert.ok((m.from[k + 1] - m.from[k]) / 3 < 400);
  assert.ok(m.v.every(Number.isFinite)); assert.ok(m.i.every(i => i < n)); assert.equal(m.c.length, n * 4); assert.equal(m.s.length, n); for (let i = 0; i < n; i++) assert.ok(Math.abs(Math.hypot(m.v[i * 6 + 3], m.v[i * 6 + 4], m.v[i * 6 + 5]) - 1) < 1e-3, 'a normal is one long');
});

test('as wide as the real ones, tip to tip', () => { // m: docs/LIFE.md
  const m = flock(), real = { gull: [1.2, 1.58], pelican: [1.95, 2.3], booby: [1.32, 1.55], frigate: [2.05, 2.3] }; for (const [name, [a, b]] of Object.entries(real)) { let k = 0; for (const q of Object.keys(KIND)) { if (q === name) break; k += KIND[q].n; } let z = 0; for (let i = 0; i < m.s.length; i++) if (m.s[i] === k) z = Math.max(z, m.v[i * 6 + 2]); assert.ok(2 * z >= a && 2 * z <= b, `${name} ${2 * z}`); }
});

test('the same moment, the same places, whatever was looked at before', () => {
  for (const key of PLACES) { const f = field(key), A = new Birds(), B = new Birds(); for (let t = 60; t < 260; t += 0.5) A.step(f, t); for (const t of [201.3, 77.7, 143.2, 90]) { A.step(f, t); B.step(f, t); assert.deepEqual([...A.A], [...B.A], key + ' ' + t); assert.deepEqual([...A.B], [...B.B]); assert.deepEqual([...A.C], [...B.C]); } }
});

test('they fly: no jump, no speed a bird has not, never in the water', () => {
  for (const key of PLACES) { const f = field(key), B = new Birds(), dt = 1 / 30; let was = {}, seen = 0; for (let t = 50; t < 350; t += dt) { B.step(f, t); const now = {}; for (const k of B.shown) { if (B.kindOf(k) === 'lion') continue; const p = at(B, k); seen++; now[k] = { p }; const w = was[k]; if (w) { const v = now[k].v = gap(p, w.p) / dt; assert.ok(v < 24 && v > 3, `${key} ${t.toFixed(2)} ${B.kindOf(k)} ${v.toFixed(1)} m/s`); if (w.v) assert.ok(Math.abs(v - w.v) / dt < 45, `${key} ${t.toFixed(2)} ${B.kindOf(k)} pulled`); } if (seen % 7 === 0) assert.ok(p[1] - f.contact(p[0], 1e3, p[2], t).surface.y > 0.25, `${key} ${t.toFixed(2)} ${B.kindOf(k)} touches the water`); } was = now; } assert.ok(seen, key + ': nobody seen'); }
});

test('pelicans keep to the front of a wave that has not broken there, in a file, and hold still where the air rises', () => {
  const f = field('steamer'), B = new Birds(), every = WHERE.steamer.every; let on = 0, still = 0; for (let j = 1; j < 5; j++) { const F = flight(f, 'pelican', j, every); assert.ok(F.n >= 5 && F.n <= 7); for (let t = F.from + 6; t < F.to - 4; t += 0.5) { B.step(f, t); const L = B.shown.filter(k => B.kindOf(k) === 'pelican'); if (L.length < F.n) continue; for (let i = 1; i < L.length; i++) { const d = gap(at(B, L[i]), at(B, L[i - 1])); assert.ok(d > 2.1 && d < 9, 'gap ' + d); }
    for (const k of L) { const [x, , z] = at(B, k); if (F.hops.some(h => t > h - 2 && t < h + F.hop + 5)) continue; let best = 1e9, w = null; for (let i = -3; i < 6; i++) { const q = f.wave(F.first + i), c = f.crestX(q, z, t); if (Math.abs(x - c) < best) { best = Math.abs(x - c); w = q; } } const c = f.crestX(w, z, t); assert.ok(x - c > 0 && x - c < 1.3 * f.L, 'on the front: ' + (x - c)); assert.ok(w.T + f.ride(w, Math.abs(z - w.zp)) > t, 'not broken yet'); on++; if (Math.abs(B.B[k * 4 + 2]) < 0.12) still++; } } } assert.ok(on > 100, 'looked at ' + on); assert.ok(still / on > 0.5, 'wings held still: ' + (still / on).toFixed(2));
});

test('a sea lion looks out now and then, with its head at the water, clear of the white', () => {
  const f = field('steamer'), B = new Birds(); let up = 0, n = 0, times = 0, was = false; for (let t = 50; t < 650; t += 0.25) { B.step(f, t); n++; const k = B.shown.find(k => B.kindOf(k) === 'lion'), is = k !== undefined; if (is && !was) times++; was = is; if (!is) continue; up++; const p = at(B, k), c = f.contact(p[0], 1e3, p[2], t); assert.ok(p[1] - c.surface.y < 0.12 && p[1] - c.surface.y > -0.7, 'at ' + (p[1] - c.surface.y)); } assert.ok(times >= 5 && times <= 16, 'times ' + times); assert.ok(up / n > 0.08 && up / n < 0.4, 'share ' + up / n);
});

test('nobody in open water, at low, or when it is switched off; a rider is flown over', () => {
  const B = new Birds(), f = field('pipeline'); B.step({ ...f, open: true, key: 'open', s: {} }, 100); assert.equal(B.shown.length, 0); let asked = 0; B.prepare = () => { asked++; }; B.frame({ q: { name: 'low' } }, 100); B.frame({ q: { name: 'high' }, cuts: new Set(['birds']) }, 100); assert.equal(asked, 0);
  let t = 100; B.step(f, t); while (!B.shown.some(k => B.kindOf(k) === 'booby')) B.step(f, t += 1); const k = B.shown.find(k => B.kindOf(k) === 'booby'), p = at(B, k); B.keep = () => ({ p: [p[0], p[1] + 0.5, p[2]] }); B.step(f, t); assert.ok(at(B, k)[1] > p[1] + 4);
});
