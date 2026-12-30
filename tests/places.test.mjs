// The order of the spots on their page: easy first, then the ones in between, then the giants. A new one has to be put in its place (ORDER in src/play/places.js).
import test from 'node:test'; import assert from 'node:assert/strict'; import { places, ORDER } from '../src/play/places.js'; import { BREAKS } from '../src/breaks.js';
test('the waves stand in the order that helps', () => { const keys = places().filter(p => !p.open).map(p => p.key); assert.equal(keys[0], 'steamer'); assert.deepEqual(keys, ORDER.filter(k => keys.includes(k))); });
test('every wave has its place in the order', () => assert.deepEqual(Object.keys(BREAKS).filter(k => !ORDER.includes(k)), []));
