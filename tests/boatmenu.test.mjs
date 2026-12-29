// What the menus hand to the sea behind the boat: its side, little wind, no swell; and nothing of that anywhere else.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { places, settings, airOf } from '../src/play/places.js'; import { OPEN } from '../src/places.js';
const KNOT = 0.514444, boat = places({}, { ...OPEN, boat: { ...OPEN.boat, hidden: false } }).find(p => p.key === 'boat'), open = places().find(p => p.key === 'open');
test('behind the boat: a side, up to 8 knots, and never a swell', () => {
  assert.deepEqual(settings(boat, NaN, NaN, 'surf', 'tow'), {}); // as the place is
  assert.deepEqual(settings(boat, 2, 20, 'surf', 'tow', -1), { ms: 8 * KNOT, side: -1 }); assert.deepEqual(airOf(boat), [1, 8, 1]);
});
test('the open ocean keeps its swell and wind, and knows no side', () => { const o = settings(open, 2, 3, 'wing', 'kneel', -1); assert.equal(o.swellH, 2); assert.equal(o.ms, 6 * KNOT); assert.equal(o.side, undefined); });
