// What is seen of a blast out of the tube, and when the view goes under water after a fall.
import test from 'node:test'; import assert from 'node:assert/strict'; import { field } from './helpers.mjs';
import { mist, slice } from '../src/spit.js'; import { Plunge } from '../src/life/plunge.js';

test('a blast that the next stretch of lip has come down over is not seen in front of that lip', () => {
  let under = 0, free = 0; for (const key of ['teahupoo', 'pipeline']) { const F = field(key), o = {}; for (let t = 20; t < 140; t += 0.2) for (const p of mist(F, t, 2)) {
    if (!p.whole || p.near < 1) continue; const S = Math.sign(p.long), n = [-0.9, -0.45, 0, 0.45, 0.9].map(q => { slice(F, p.w, p.z + q * p.long, t, o, true); return o.te - o.lands; });
    if (n.every(d => d > 0.01)) { under++; assert.ok(p.mouth > 1.2, `${key} t ${t.toFixed(1)}: all of it is shut in, the mouth is drawn at ${p.mouth.toFixed(2)}`); } else if (n.every(d => d < -0.4)) { free++; assert.ok(p.mouth < -1, `${key} t ${t.toFixed(1)}: nothing of it is shut in, the mouth is drawn at ${p.mouth.toFixed(2)}`); } } }
  assert.ok(under > 20, `${under} pictures with a blast shut in`); });

test('the mouth of a blast moves without leaps from one picture to the next', () => {
  const F = field('teahupoo'), last = new Map(); let n = 0; for (let t = 20; t < 90; t += 1 / 60) for (const p of mist(F, t, 2)) { if (!p.whole || p.near < 1) continue; const id = p.w.i + '/' + p.blast, a = last.get(id); if (a && t - a[0] < 0.02) { n++; assert.ok(Math.abs(p.mouth - a[1]) < 0.6, `t ${t.toFixed(2)}: ${a[1].toFixed(2)} to ${p.mouth.toFixed(2)}`); } last.set(id, [t, p.mouth]); } assert.ok(n > 500); });

test('after a fall the view goes under with him also when he bobs', () => {
  let depth = 0; const f = { water: () => ({ air: depth <= 0, depth }) }, P = new Plunge(), dt = 1 / 60; let s = 0; for (; s < 1 && !P.due; s += dt) { depth = s % 0.15 < 0.12 ? 1.2 : 0.4; P.deep(dt, s, f, [0, 0, 0], false); } assert.ok(P.due && s < 0.5, `after ${s.toFixed(2)} s`);
  const Q = new Plunge(); depth = 0.6; for (let i = 0; i < 120; i++) Q.deep(dt, i * dt, f, [0, 0, 0], false); assert.ok(!Q.due, 'he floats with his head out: the view stays up'); });
