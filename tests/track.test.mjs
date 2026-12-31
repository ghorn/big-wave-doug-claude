// The track a board leaves: long, broad and white at the pace of a big wave, short and thin at a slow one, none in the air, and always on the water that carries it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Trail, life, wide, power, MANY, LIFE, LONG } from '../src/play/marks.js';
import { field } from './helpers.mjs';
const flat = { y: 0, nx: 0, ny: 1, nz: 0, u: 0, v: 0, w: 0 }, level = [0, 0, 0, 1];
const ride = (speed, secs, { high = () => 0, kind = 'gun', look = () => flat, spec } = {}) => { const T = new Trail(); let x = 0; for (let i = 0; i <= secs * 60; i++) { T.put(look, i / 60, [x, high(i / 60), 0], level, kind, spec); x += speed / 60; } return T; };
const drawn = T => { const P = new Float32Array(4 * MANY), D = new Float32Array(4 * MANY), R = new Float32Array(4 * MANY), n = T.fill(P, D, R), out = []; for (let i = 0; i < n; i++) out.push({ x: P[4 * i], share: P[4 * i + 3], side: Math.hypot(D[4 * i], D[4 * i + 1], D[4 * i + 2]), k: D[4 * i + 3], half: R[4 * i + 1], age: P[4 * i + 3] * life(R[4 * i + 2]) }); return out; }; // straight on: no carve, so a place lasts as long as its power says

test('fast: 5 to 7 s long, narrow at the tail, 1.8 m wide after a second, 2.8 m after three and under 3.8 m at its end; slow: less than half of both; pushed along: none', () => {
  const fast = drawn(ride(16, 12)), slow = drawn(ride(4, 12)), shown = a => a.filter(p => p.share < 1 && p.k > 0.5);
  const f = shown(fast), s = shown(slow); assert.ok(f.at(-1).age > 5 && f.at(-1).age < 7, `${f.at(-1).age}`); assert.ok(f[0].x - f.at(-1).x > 80);
  const w = t => 2 * f.reduce((p, q) => Math.abs(q.age - t) < Math.abs(p.age - t) ? q : p).half; assert.ok(2 * wide(0, 1, 0.15, 0.26) < 0.3, 'at the tail'); for (const [t, m] of [[1, 1.8], [3, 2.8]]) assert.ok(Math.abs(w(t) - m) < 0.15, `${w(t)} m after ${t} s`); { const W = f.map(p => p.half); assert.ok(W.every((h, i) => !i || h >= W[i - 1] - 1e-6), 'it only opens'); const end = 2 * W.at(-1); assert.ok(end > 3 && end < 3.8, `${end} m at its end`); } { const long = s.at(-1).age, W = Math.max(...s.map(p => p.half)); assert.ok(long > LIFE && long < f.at(-1).age / 2, `slow: ${long} s`); assert.ok(W < f.at(-1).half / 2, `slow: ${2 * W} m`); } assert.equal(shown(drawn(ride(2, 12))).length, 0, 'only pushed along');
  for (const p of [...fast, ...slow]) assert.ok(Math.abs(p.side - 1) < 1e-5); assert.equal(life(1), LONG); assert.equal(life(0), LIFE); assert.equal(power(2), 0); for (const v of [4.5, 5, 6.5]) assert.ok(Math.abs(power(v) - 0.35) < 1e-9, 'a board that planes at all leaves torn foam'); assert.equal(power(13.5), 1); assert.ok(wide(0, 1, 0.15, 0.26) <= 0.3);
});
test('none in the air, none from standing still, and a thin one from the mast of a foil', () => {
  const T = ride(16, 5, { high: t => t > 3 ? 1.5 : 0 }), a = drawn(T); assert.ok(a.filter(p => p.age < 1.5).every(p => p.k < 0.05)); assert.ok(a.some(p => p.age > 2.2 && p.k > 0.9)); assert.equal(ride(0, 3).live, false);
  assert.ok(drawn(ride(16, 5, { kind: 'x', spec: { mast: -0.3, L: 1.5, half: 0.3 } })).every(p => p.half < 0.3));
});
test('it lies on a big moving face, with four looks at the water a frame, and makes no new places', () => {
  const F = field('nazare'), g = { ...flat }; let asks = 0, t = 0; const look = (x, y, z) => { asks++; const s = F.contact(x, y, z, t).surface; for (const k in g) g[k] = s[k]; return g; };
  const w = F.wave(0), T = new Trail(), t0 = w.T - 7; let x, z = w.zp, most = 0, frames = 0; const all = new Set(T.spare), off = [];
  for (let i = 0; i < 360; i++) { t = t0 + i / 60; x = F.crestX(w, z, t) + 6; const s = F.contact(x, 1e3, z, t).surface; T.put(look, t, [x, s.y, z], level, 'gun'); frames++; z -= 14 / 60; for (const a of T.at) { assert.ok(all.has(a)); if (i % 5 === 0 && !a.gone) { const c = F.contact(a.x, a.y, a.z, t).surface; off.push(Math.abs((a.y - c.y) * c.ny)); } } }
  off.sort((a, b) => a - b); console.log(`# off the water: middle ${(off[off.length >> 1] * 100).toFixed(1)} cm, 98 of 100 within ${(off[Math.floor(0.98 * off.length)] * 100).toFixed(1)} cm, ${off.length} looks`); assert.ok(asks <= 4 * frames); assert.ok(T.at.length > 20 && T.at.length < MANY); assert.ok(off[Math.floor(0.98 * off.length)] < 0.25); assert.equal(T.at.length + T.spare.length, MANY);
});
test('a hand draws a narrow line that stays in the water: no road at any speed, only while it touches, gone in a second and a half', () => {
  const T = new Trail(), look = () => ({ ...flat, u: 2 }); let x = 0, i = 0; const go = (secs, touch) => { for (const to = i + secs * 60; i < to; i++) { T.put(look, i / 60, [x, 0, 0], level, 'hand', null, 0, null, touch); x += 14 / 60; } };
  go(2, 1); const a = drawn(T).filter(p => p.share < 1 && p.k > 0.5); assert.ok(a.length > 5); assert.ok(a.every(p => p.half < 0.2), 'narrow'); assert.ok(T.at.every(p => p.pw === 0)); const one = T.at[3], was = one.x, t0 = i; go(0.3, 1); assert.ok(Math.abs(one.x - was - 2 * (i - t0) / 60) < 0.05, 'it goes with the water, not with him');
  go(0.5, 0); assert.ok(drawn(T).filter(p => p.age < 0.25).every(p => p.k < 0.2), 'the hand is out: nothing new'); go(LIFE, 0); assert.equal(T.live, false);
});
