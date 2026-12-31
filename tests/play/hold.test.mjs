// The time without air: told as often as he comes up, new only against the rides before. Run: node --test tests/play/hold.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { createBests } from '../../src/play/bests.js';
const shop = () => { const d = {}; return { getItem: k => d[k] ?? null, setItem: (k, v) => { d[k] = v; } }; };
test('the record: a first one is not new, nor is his own hold a moment ago', () => {
  const b = createBests({ storage: shop() }); b.ride({ place: 'x' }); assert.deepEqual(b.hold(4), {}); assert.deepEqual(b.hold(7), {}); assert.equal(b.all.held.v, 7);
  b.ride({ place: 'y' }); assert.deepEqual(b.hold(5), {}); assert.deepEqual(b.hold(9), { held: true }); assert.deepEqual(b.hold(12), { held: true }); assert.deepEqual(b.all.held, { v: 12, at: 'y' });
  b.ride({ place: 'z', gentle: true }); assert.deepEqual(b.hold(30), {}); assert.equal(b.all.held.v, 12); });
