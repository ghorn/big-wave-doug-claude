// He lets go of the rope on a big wave and touches nothing. That alone must not throw him: his balance has to live with the ripples of the water. (On 31 Dec a quicker sense of his weight threw him in 10 of 16 rides at Jaws and 20 of 24 at Nazare, and no test saw it.)
import test from 'node:test'; import assert from 'node:assert/strict'; import { field, airOf } from './helpers.mjs'; import { Game } from '../../src/play/game.js'; import { Controls } from '../../src/input/controls.js';
test('Jaws, no help and no thumb: letting go of the rope does not throw him', () => {
  const f = field('jaws'), g = new Game({ field: f, air: airOf(f) }), said = []; g.set({ kind: 'surf', start: 'tow', stance: 1, aid: 'expert' }); g.ready();
  for (let i = 0; i < 14; i++) { if (i) g.ready(); g.start(); const C = new Controls({ scheme: 'one', real: true, assist: 'expert' }), off = { on: false, x: 0, y: 0 }, input = { intent: C.intent, parts: [C], update: (dt, c) => C.step(dt, [off, off], { ...c, kind: 'surf', asks: 'bite' }, false) }; let gone = null; for (let n = 0; n < 1500 && g.state === 'ride' && !(gone !== null && g.t - gone > 3); n++) { g.advance(1 / 60, input, 0); if (gone === null && !g.ride.tow) gone = g.t; } said.push(g.state === 'ride' ? '' : g.reason); }
  assert.ok(said.filter(Boolean).length <= 4, `fell in ${said.filter(Boolean).length} of ${said.length}: ${said.join(' ')}`);
});
test('Sunset, Expert: who lets go of the rope early has no help either, half a second later', () => {
  const f = field('sunset'), g = new Game({ field: f, air: airOf(f) }); g.set({ kind: 'surf', start: 'tow', stance: 1, aid: 'expert' }); g.ready(); g.start(); const early = g.plan.release - 4, C = new Controls({ scheme: 'one', real: true, assist: 'expert' }), off = { on: false, x: 0, y: 0 }; let gone = null, seen = 0;
  const input = { intent: C.intent, parts: [C], update: (dt, c) => C.step(dt, [off, off], { ...c, kind: 'surf', asks: 'bite' }, c.mode === 'tow' && g.t >= early && g.count % 20 < 10) };
  for (let n = 0; n < 900 && g.state === 'ride' && !(gone !== null && g.t - gone > 2); n++) { g.advance(1 / 60, input, 0); if (gone === null) { if (g.begun) gone = g.t; else assert.equal(g.learnt(), 1, 'on the rope he has it'); } else if (g.state === 'ride' && g.t - gone > 0.6) { seen++; assert.equal(g.ride.wise, 0, `${(g.t - gone).toFixed(2)} s after letting go`); } }
  assert.ok(gone !== null && gone < g.plan.release - 3, `let go at ${gone}, planned ${g.plan.release}`); assert.ok(seen > 20, `${seen}`);
});
