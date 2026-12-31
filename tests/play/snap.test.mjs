// A leash that broke is gone for him too: taken again by the next wave he was pulled by the ankle, as hard as a leash can, toward a board far away.
import test from 'node:test'; import assert from 'node:assert/strict'; import { windFor } from '../../src/wind.js'; import { seaFor } from './scenes.make.mjs'; import { Game } from '../../src/play/game.js';
const I = { roll: 0, fore: 0, crouch: 0.4, twist: 0, hip: 0, wingYaw: 0, wingTilt: 0, hand: 0, sheet: 0, action: 0, look: null, line: 0, assist: { G: 1, B: 1, H: 1, S: 0.6 } }, input = { intent: I, update: () => I };
test('while it holds his ankle is tied to the board, once it is broken it is not', async () => {
  const f = await seaFor({ place: 'waimea', size: null, wind: null, kind: 'surf', start: 'tow' }), g = new Game({ field: f, air: windFor(f) }); g.set({ kind: 'surf', start: 'tow' }); g.ready(); g.start(); while (g.state === 'ride' && g.count < 200) g.tick(input, 0); g.bail(); g.tick(input, 0); g.tick(input, 0);
  assert.ok(g.body && !g.body.done && g.body.body.cord); g.ride.leash = false; g.tick(input, 0); assert.equal(g.body.body.cord, null);
});
