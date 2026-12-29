// The water built for one place (src/settled.js) has the numbers of that place in it, and nothing else about it is changed.
import test from 'node:test'; import assert from 'node:assert/strict';
import * as S from '../../src/shaders.js'; import { BREAKS } from '../../src/breaks.js'; import { numbers, settledFor } from '../../src/settled.js'; import { stand, shadeOf, pole, NONE } from '../../src/stand.js';
const MAIN = 'void main(){', keys = Object.keys(BREAKS);
test('no place asks for its own numbers any more', () => { for (const fs of [S.SEA_BODY_FS, S.SEA_FS]) for (const lean of [0, 1, 2]) for (const key of keys) {
  const all = S.lean(fs, lean), i = all.lastIndexOf(MAIN), own = settledFor(all, key), m = own.slice(own.lastIndexOf(MAIN)); assert.ok(own.startsWith(all.slice(0, i)), key); /* what stands before main() stays */
  for (const [k, v] of Object.entries(numbers(key))) if (typeof v === 'number') assert.ok(!new RegExp(`\\b${k}\\b`).test(m), key + k); else v.forEach((x, j) => { if (x !== null) assert.ok(!new RegExp(`\\b${k}\\.${'xyzw'[j]}\\b`).test(m), `${key} ${k}.${'xyzw'[j]}`); });
  assert.ok(/\buM\.z\b/.test(m) && /\buT\.x\b/.test(m), 'size and time stay open'); assert.ok(!/NaN|undefined|null/.test(m)); } });
test('the numbers are those of the break, as the chip has them', () => { for (const key of keys) { const b = BREAKS[key], n = numbers(key); assert.equal(n.uCurtain, Math.fround(b.curtain || 0)); assert.equal(n.uM[0], Math.fround(b.water.murk)); assert.equal(Math.abs(n.uB2[1]), Math.fround(b.wedgeWidth || 1)); assert.equal(n.uB2[1] < 0, !!b.feathers); assert.equal(n.uSl[0] > 0, !!b.slab?.foam); } });
test('outside the round shadow there is no shadow', () => {
  let seed = 7; const r = () => (seed = seed * 48271 % 2147483647) / 2147483647, sun = [0.5, 0.6, -0.62], n = Math.hypot(...sun), s = sun.map(v => v / n), at = (R, i, p) => R[i] * p[0] + R[i + 1] * p[1] + R[i + 2] * p[2] + R[i + 3]; let out = 0;
  for (let k = 0; k < 60; k++) { const o = new Float32Array(NONE), c = [100 * r(), 2, -300 * r()]; for (let i = 0; i < 1 + (k & 15) && i < 16; i++) { const a = c.map(v => v + 2 * r() - 1), b = a.map(v => v + r() - 0.5); stand(o, i, s, ...pole(a, b, 0.05 + 0.3 * r())); } const A = shadeOf(o, s);
    for (let j = 0; j < 200; j++) { const p = c.map(v => v + 8 * r() - 4); if (Math.hypot(at(A, 0, p), at(A, 4, p)) <= 1) continue; out++; for (let i = 0; i < 128; i += 8) assert.ok(Math.hypot(at(o, i, p), at(o, i + 4, p)) > 1.15); } }
  assert.ok(out > 5000); assert.ok(at(shadeOf(NONE, s), 0, [1, 2, 3]) > 1, 'nothing there: always outside'); });
