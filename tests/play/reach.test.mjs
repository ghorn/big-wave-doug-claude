// Curve: the circle of a full thumb goes with the speed of the wave. It is fixed before the ride, known to the ride, and the same at every speed of his.
import test from 'node:test'; import assert from 'node:assert/strict'; import { Game } from '../../src/play/game.js'; import { windFor } from '../../src/wind.js'; import { field } from '../helpers.mjs'; import { LAWS, TIGHT, circleOf } from '../../src/ride/laws.js';
const curve = LAWS.find(l => l.id === 'curve'), DEG = 180 / Math.PI, edge = (U, circle, a = 1) => DEG * curve.law({ a, side: 1, U, circle, load: 1, most: 1, other: 1, helped: 0, holds: 1, clear: 1 });
test('at the speed usual at the place a full thumb in Curve asks for 23 to 38 degrees of edge, in small waves and in giants', () => {
  for (const [place, U] of [['steamer', 9.4], ['rincon', 10.7], ['sunset', 10.8], ['pipeline', 11.1], ['wedge', 12.8], ['teahupoo', 13.6], ['mavericks', 15.2], ['waimea', 15.5], ['jaws', 15.8], ['nazare', 15.7]]) { /* m/s, the middle of 12 rides off the rope or down the drop, thumb let go */ const f = field(place, { seed: 9100 }), e = edge(U, circleOf(f.C)); assert.ok(e > 23 && e < 38, `${place} ${e}`); }
});
test('the game tells the ride, and the promise stays whole: same thumb, same circle at every speed', () => {
  const f = field('nazare', { seed: 9100 }), g = new Game({ field: f, air: windFor(f) }); g.set({ kind: 'surf', start: 'tow', stance: 1, aid: 'expert', board: null }); g.think(1e9); g.ready(); assert.equal(g.ride.circle, circleOf(f.C)); assert.ok(g.ride.circle > 40);
  const radius = U => U * U / 9.81 / Math.tan(edge(U, 40, 0.5) / DEG); assert.ok(Math.abs(radius(9) / radius(13) - 1) < 1e-9, `${radius(9)} ${radius(13)}`); assert.equal(circleOf(), TIGHT); assert.equal(circleOf(3), TIGHT);
});
