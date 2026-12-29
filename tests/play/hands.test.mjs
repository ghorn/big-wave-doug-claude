// How to play on the wing: the lines of the controls are told thumb by thumb, for both ways round. When the controls are worded anew, this says so.
import test from 'node:test'; import assert from 'node:assert/strict';
import { lines } from '../../src/input/lessons.js'; import { hands } from '../../src/play/words.js';
test('the wing is told thumb by thumb, whichever hand holds it', () => {
  for (const swap of [false, true]) for (const rise of [false, true]) { const L = hands(lines('three', 'wing', { swap, rise, gas: true })), wing = swap ? 'Right' : 'Left', board = swap ? 'Left' : 'Right'; const heads = L.filter(Array.isArray); assert.equal(heads.length, 2, JSON.stringify(L)); assert.match(heads.find(h => /wing/.test(h[0]))[0], /thumb holds the wing/); assert.notEqual(heads[0][0].split(' ')[0], heads[1][0].split(' ')[0]); assert.ok([wing, board].includes(heads[0][0].split(' ')[0])); for (const h of heads) assert.ok(!/undefined/.test(h.join())); }
});
