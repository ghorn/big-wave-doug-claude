// The first waves of a visit are those of spots.js FIRST, however long he looked at the title before; once he rides there, the clock goes on.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { Game } from '../../src/play/game.js'; import { FIRST } from '../../src/play/spots.js'; import { field, airOf } from './helpers.mjs';
test('the first waves do not wait for a young clock', () => {
  const f = field('steamer'), g = new Game({ field: f, air: airOf(f) }), list = FIRST['steamer tow longboard'][100]; g.set({ kind: 'surf', start: 'tow', gear: 'longboard' }); g.t = 300;
  assert.equal(g.ready().wave, list[0]); assert.ok(g.t < 300); assert.equal(g.ready().wave, list[1]); g.home(); g.t = 400; const P = g.ready(); assert.ok(P.t > 390 && !list.includes(P.wave), `after home() the sea goes on: ${P.t} s, wave ${P.wave}`);
});
