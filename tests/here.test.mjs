import test from 'node:test'; import assert from 'node:assert/strict';
import { createHere } from '../src/play/here.js'; import { createNear } from '../src/play/near.js';
const shop = () => { const m = {}; return { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }; };
const ride = (h, secs, o = {}, key = 'surf/a') => { h.begin(key, o); let said = []; for (let s = 0; s <= secs; s += 0.1) { const x = h.frame(s, o.free?.(s) ?? true); if (x) said.push([+s.toFixed(1), x]); } return [said, h.end(secs)]; };
test('here: silent on the first ride, then compares with today at this place', () => {
  const h = createHere({ storage: shop() }); assert.deepEqual(ride(h, 20), [[], '']);
  assert.deepEqual(ride(h, 12)[1], '8 seconds short of the best here today.'); assert.deepEqual(ride(h, 15)[1], '3 seconds longer than the last one.');
  const [said, after] = ride(h, 26); assert.equal(said.length, 1); assert.match(said[0][1], /today/); assert.ok(said[0][0] > 20 && said[0][0] < 21); assert.equal(after, '6 seconds longer than any here today.');
  assert.equal(ride(h, 7)[1], ''); assert.equal(ride(h, 26)[1], 'As long as the best here today.'); assert.deepEqual(ride(h, 9, {}, 'surf/b'), [[], '']);
});
test('here: the best of all days, a line in the way, a ride from the middle, another day', () => {
  let d = 1; const s = shop(), h = createHere({ storage: s, now: () => new Date(2030, 0, d) }); assert.match(ride(h, 31, { ever: 30 })[0][0][1], /longest ride here/); assert.deepEqual(ride(h, 45, { ever: 40 })[0].map(x => x[1]), ['His longest here today', 'His longest ride here']);
  assert.equal(ride(h, 50, { ever: 45, free: () => false })[0].length, 0); assert.deepEqual(ride(h, 60, { ever: 40, whole: false }), [[], '']); assert.equal(ride(h, 49, { ever: 50 })[1], '1 second short of the best here today.'); d = 2; assert.equal(ride(h, 8, { ever: 40 })[1], '');
});
test('here: broken storage does no harm', () => { for (const v of ['{', 'null', '[]', '{"day":1}']) { const h = createHere({ storage: { getItem: () => v, setItem() { throw 1; } } }); assert.deepEqual(ride(h, 9), [[], '']); } });
test('near: silent while far, metres when close, one word when it has passed', () => {
  const n = createNear(); let t = 0; const at = (d, tall = 2) => n.step(t += 0.5, d, tall); assert.equal(at(12), ''); assert.equal(at(6), ''); assert.match(at(4.6), /5 m behind/); assert.match(at(3), /5 m behind/); assert.match(at(3), /3 m behind/); assert.match(at(6), /m behind/); assert.equal(at(8), '');
for (let i = 0; i < 9; i++) assert.doesNotMatch(at(-1.5), /passed/); at(-4); assert.match(at(-4), /passed/); for (let i = 0; i < 6; i++) at(-4); assert.equal(at(-4), ''); assert.equal(at(0.5), ''); at(-4); assert.equal(at(-4), ''); assert.match(at(3), /3 m/); at(-4); assert.match(at(-5), /passed/); assert.equal(at(NaN), ''); n.reset(); assert.match(at(9, 12), /9 m/);
});
