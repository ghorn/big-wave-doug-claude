import test from 'node:test'; import assert from 'node:assert/strict';
import { createHere } from '../src/play/here.js';
const shop = () => { const m = {}; return { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }; };
const ride = (h, secs, whole = true, key = 'surf/a') => { h.begin(key, { whole }); return h.end(secs); };
test('here: silent after the first ride, then it compares with today at this place', () => {
  const h = createHere({ storage: shop() }); assert.equal(ride(h, 20), ''); assert.equal(ride(h, 12), '8 seconds short of the best here today.'); assert.equal(ride(h, 15), '3 seconds longer than the last one.');
  assert.equal(ride(h, 26), '6 seconds longer than any here today.'); assert.equal(ride(h, 7), '', 'far shorter: nothing'); assert.equal(ride(h, 26), 'As long as the best here today.'); assert.equal(ride(h, 9, true, 'surf/b'), '');
});
test('here: a ride from the middle is not counted, and the next day begins anew', () => {
  let d = 1; const h = createHere({ storage: shop(), now: () => new Date(2030, 0, d) }); ride(h, 50); assert.equal(ride(h, 60, false), ''); assert.equal(ride(h, 49), '1 second short of the best here today.'); d = 2; assert.equal(ride(h, 8), '');
});
test('here: broken storage does no harm', () => { for (const v of ['{', 'null', '[]', '{"day":1}']) { const h = createHere({ storage: { getItem: () => v, setItem() { throw 1; } } }); assert.equal(ride(h, 9), ''); } });
