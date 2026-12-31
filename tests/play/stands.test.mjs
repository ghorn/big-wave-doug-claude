// Whoever touches the man on the title has the ride live from there. So the ride behind the title is one that goes on after its last picture, and it is picked by that.
import test from 'node:test'; import assert from 'node:assert/strict'; import { windFor } from '../../src/wind.js'; import { seaFor } from './scenes.make.mjs'; import { createShow, AFTER } from '../../src/play/show.js'; import { createReplay } from '../../src/play/replay.js'; import { Game } from '../../src/play/game.js';
test('Steamer, longboard: he stands for all of AFTER when the tape is over, and the tape is long enough', async () => {
  const f = await seaFor({ place: 'steamer', size: null, wind: null, kind: 'surf', start: 'prone' }), s = createShow({ field: f, air: windFor(f) }); s.use(f, windFor(f), { kind: 'surf', start: 'prone', stance: 1, body: 'A', aid: 'learn', gear: 'longboard' }); while (!s.done) s.think(50); const b = s.best;
  assert.ok(b.rest >= AFTER - 0.1, `stands ${b.rest}`); assert.ok(b.long >= 5.9 && b.tape.end >= b.to - 0.02, `${b.long} s`); assert.ok(!b.grows);
});
test('of two rides from the thread the one that goes on wins, though it is shorter', async () => {
  const f = await seaFor({ place: 'steamer', size: null, wind: null, kind: 'surf', start: 'prone' }), s = createShow({ field: f, air: windFor(f) }), tape = createReplay(12, { extra: [['board.deck', 3]] }).save(), give = (long, rest) => s.give({ tape: { ...tape, seconds: 12 }, from: 0, to: long, long, rest, plan: {} });
  give(10, 0.8); give(6, 9); assert.equal(s.best.long, 6); give(9, 2); assert.equal(s.best.long, 6); give(8, 9); assert.equal(s.best.long, 8);
});
test('a full tape does not grow, though he is still ridden on: the picture need not wait for that', async () => {
  // The first of six waves on which he rides long enough to fill the tape: which of them it is depends on the water and the board
  const f = await seaFor({ place: 'steamer', size: null, wind: null, kind: 'surf', start: 'tow' }), c = { kind: 'surf', start: 'tow', gear: 'longboard', stance: 1, body: 'A', aid: 'ride' }, G = new Game({ field: f, air: windFor(f) }); G.set(c); let s, full = 0;
  for (let w = 0; w < 6 && !full; w++) { G.think(1e9); G.ready(); s = createShow({ field: f, air: windFor(f) }); s.use(f, windFor(f), c); s.seed({ ...G.plan, film: null }); while (!s.done && !full) { s.think(2); if (s.best && !s.grows && !s.done && s.best.rest === undefined) full = s.best.long; } }
  assert.ok(full > 10.5, `${full} s`); while (!s.done) s.think(50); assert.ok(s.best.rest >= AFTER - 0.1 && s.best.long <= full + 0.02, `${s.best.rest} ${s.best.long} ${full}`);
});
