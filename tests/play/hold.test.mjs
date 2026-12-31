// The time without air: told as often as he comes up, new only against the rides before, and shown running while he is under. Run: node --test tests/play/hold.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { createBests } from '../../src/play/bests.js'; import { few } from '../../src/play/ring.js';
const shop = () => { const d = {}; return { getItem: k => d[k] ?? null, setItem: (k, v) => { d[k] = v; } }; };
test('the record: a first one is not new, nor is his own hold a moment ago', () => {
  const b = createBests({ storage: shop() }); b.ride({ place: 'x' }); assert.deepEqual(b.hold(4), {}); assert.deepEqual(b.hold(7), {}); assert.equal(b.all.held.v, 7);
  b.ride({ place: 'y' }); assert.deepEqual(b.hold(5), {}); assert.deepEqual(b.hold(9), { held: true }); assert.deepEqual(b.hold(12), { held: true }); assert.deepEqual(b.all.held, { v: 12, at: 'y' });
  b.ride({ place: 'z', gentle: true }); assert.deepEqual(b.hold(30), {}); assert.equal(b.all.held.v, 12); });
test('the number: not told before it is known, then in the place of the least; as many entries before, while and after he is under', () => {
  const N = { seconds: 8, metres: 40 }, row = (held, live, most) => few(N, { end: 'wiped', height: 11, held, live, most }), A = row(null, true), n = A.length /* once the ring stands it has this many places, after.js */, B = row(5.34, true, n), C = row(5.34, false, n); assert.ok(n > 1 && !A.some(d => d.live || d.name === 'without air')); assert.equal(few(N, { end: 'wiped', height: 11, held: 5.34 }).length, n + 1, 'one more where there is room'); assert.equal(A.length, B.length); assert.equal(B.length, C.length);
  assert.equal(B.find(d => d.live).value, '5.3 s'); assert.equal(C.find(d => d.live), undefined); assert.ok(C.some(d => d.value === '5 s')); });
