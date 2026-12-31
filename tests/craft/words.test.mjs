// The instruments of the ride on the other craft: what he is doing, in a word, and the wind arrow as the picture is seen.
import test from 'node:test'; import assert from 'node:assert/strict'; import { CRAFTS, wordOf } from '../../src/craft/crafts.js'; import { windSeen } from '../../src/play/windmark.js';
test('a word for every state a craft can be in, short enough for its box', () => {
  for (const m of ['sail', 'right', 'climb', 'swim', 'drive', 'sit', 'over']) { const w = wordOf(m, null, {}); assert.ok(w && w.length < 18, `${m}: ${w}`); }
  assert.equal(wordOf('sail', 'irons', {}), 'bow in the wind'); assert.equal(wordOf('sail', null, { height: 0.4 }), 'on the foils'); assert.equal(wordOf('sit', null, { pull: 80 }), 'paddling'); assert.equal(wordOf('drive', null, { air: 0.4 }), 'in the air');
  assert.equal(wordOf('stand', null, { height: 0.4 }), undefined, 'the e-foil keeps the words of the ride');
});
test('what sails has a wind set for it, and no gauge says twice what stands beside the speed', () => { for (const [k, c] of Object.entries(CRAFTS)) { assert.ok(!c.gauges.some(g => g[0] === 'wind'), k); assert.equal(c.wind > 0, c.gauges.some(g => g[0] === 'knots'), k); } });
test('the arrow of the wind: up away from the eye, clockwise', () => { const cam = { eye: [0, 5, 0], target: [10, 0, 0] }, at = w => (windSeen(w, cam) + 360) % 360; assert.equal(at([5, 0, 0]), 0); assert.equal(at([0, 0, 5]), 90); assert.equal(at([-5, 0, 0]), 180); });
