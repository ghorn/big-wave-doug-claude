// The records of all days (src/play/bests.js).
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createBests, endOf } from '../src/play/bests.js';
const shop = (o = {}) => ({ o, getItem: k => o[k] ?? null, setItem: (k, v) => { o[k] = String(v); } }), names = { nazare: 'Nazar\u00e9', jaws: 'Jaws' }, make = s => createBests({ storage: s, name: k => names[k] || '' });
test('ridden is a wave he stood on for eight seconds and was not thrown from', () => {
  for (const reason of ['end', 'shore', 'slow', 'bail']) { assert.equal(endOf({ reason, seconds: 9 }), 'ridden', reason); assert.equal(endOf({ reason, seconds: 5 }), '', reason); }
  assert.equal(endOf({ reason: 'end', cause: 'behind', seconds: 12 }), 'ridden'); assert.equal(endOf({ reason: 'bail', seconds: 12, lip: true }), ''); // jumped with the lip over him: neither
  for (const cause of ['nose', 'lip', 'swept', 'under', 'crest', 'reef']) assert.equal(endOf({ reason: 'slip', cause, seconds: 30 }), 'wiped', cause);
});
test('a record is kept, told only when it beats another, and a child has no bad ones', () => {
  const s = shop(), b = make(s); assert.deepEqual(b.ride({ wave: 10, end: 'ridden', seconds: 20, place: 'jaws' }), {}); assert.deepEqual(b.ride({ wave: 9, end: 'ridden', place: 'jaws' }), {}); assert.deepEqual(b.ride({ wave: 10.02, end: 'ridden', place: 'jaws' }), {}, 'reads the same'); assert.deepEqual(b.ride({ wave: 14, end: 'ridden', place: 'nazare' }), { ridden: true });
  b.ride({ wave: 18, end: 'wiped', place: 'nazare', gentle: true }); assert.equal(b.all.wiped, undefined); b.under(1, true); b.under(1, true); b.under(1, true); b.under(1, true); b.held(); assert.equal(b.all.held, undefined);
  b.ride({ wave: 18, end: 'wiped', place: 'nazare' }); assert.equal(b.all.wiped.v, 18); assert.equal(make(s).all.ridden.v, 14, 'after the game was closed'); assert.ok(b.lines().includes('Biggest wave ridden: 14 m, Nazar\u00e9') && b.lines().some(l => l === 'Eaten by 18 m of Nazar\u00e9'), b.lines().join());
});
test('time without a breath: a face washed clear for a moment is none', () => {
  const s = shop(), b = make(s), go = (secs, deep) => { for (let t = 0; t < secs - 1e-9; t += 0.05) b.under(0.05, deep); }; b.ride({ wave: 8, end: 'wiped', place: 'jaws' }); go(4, true); go(0.3, false); go(3, true); assert.ok(Math.abs(b.longest - 7.3) < 0.06, String(b.longest)); go(1, false); go(5, true); assert.ok(Math.abs(b.longest - 7.3) < 0.06);
  assert.deepEqual(b.held(), {}); assert.equal(Math.round(b.all.held.v), 7); b.ride({ wave: 8, end: 'wiped', place: 'jaws' }); assert.equal(b.longest, 0); go(12, true); assert.deepEqual(b.held(), { held: true }); b.ride({ end: 'wiped' }); go(2, true); b.held(); assert.equal(Math.round(b.all.held.v), 12);
});
test('what was kept before there were records is carried over, and what cannot be read does no harm', () => {
  const b = make(shop({ 'ride-bests-1': JSON.stringify({ 'surf/jaws': { tube: 2.4, wave: 12, pull: 1.1 }, 'surf/nazare': { tube: 1, wave: 20 } }) })), D = b.all; assert.deepEqual(D, { tube: { v: 2.4, at: 'jaws' }, stood: { v: 20, at: 'nazare' } }, 'and nothing else: how hard he turned (pull) is not the most he felt'); assert.equal(D.ridden, undefined); assert.ok(b.lines()[0].startsWith('Biggest wave stood on: 20 m'));
  assert.deepEqual(b.ride({ tube: 3, place: 'jaws' }), { tube: true }); assert.equal(b.all.stood.v, 20); for (const bad of ['', '[1]', '{', 'null', '{"held":7}']) { const c = make(shop({ 'ride-records-1': bad })); assert.deepEqual(c.lines(), []); c.ride({ wave: 5, end: 'wiped', place: 'jaws' }); assert.equal(c.lines().length, 1); }
});
