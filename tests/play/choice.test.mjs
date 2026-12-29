// The few numbers after a ride: which stay when there is room for fewer. src/play/ring.js
import test from 'node:test'; import assert from 'node:assert/strict'; import { few, choice, FEW } from '../../src/play/ring.js';
const N = { seconds: 12, along: 212, tube: 1.2 }, names = L => L.map(q => q.name), more = { height: 5, end: 'wiped', held: null, did: { felt: { g: 1.9 }, moves: [], widest: null }, beat: { along: true }, day: [{ name: 'waves today', value: '3' }] };
test('a record is never the one that goes, and the order stays', () => { const all = few(N, more), four = choice(all, 4); assert.equal(all.length, FEW); assert.equal(four.length, 4); assert.ok(names(four).includes('farthest here')); assert.deepEqual(names(four), names(all).filter(n => names(four).includes(n))); });
test('the same as asking for four at once', () => assert.deepEqual(choice(few(N, more), 4), few(N, { ...more, most: 4 })));
test('the number that still runs says so', () => assert.equal(few(N, { ...more, live: true, held: 1.2 }).find(q => q.live)?.name, 'without air'));
test('more room than numbers: all of them', () => { const all = few(N, more); assert.deepEqual(choice(all, 9), all); assert.deepEqual(choice([], 4), []); });
test('numbers without a worth: records first, else those in front', () => assert.deepEqual(names(choice([{ name: 'a' }, { name: 'b' }, { name: 'c', best: true }], 2)), ['a', 'c']));
