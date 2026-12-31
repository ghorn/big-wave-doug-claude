import test from 'node:test'; import assert from 'node:assert/strict'; import { Verdict, verdictOf, VERDICT } from '../../src/life/verdict.js';
const w = o => verdictOf(o)?.word;
test('the word says what happened', () => {
  for (const [o, word] of [[{ cause: 'nose' }, 'PEARLED'], [{ cause: 'swept', tube: 0.6 }, 'EATEN'], [{ cause: 'swept', shut: true, lip: -20 }, 'CLOSED OUT'], [{ cause: 'lip', high: 0.3 }, 'CRUSHED'], [{ cause: 'under', lip: 1, high: 0.9 }, 'OVER THE FALLS'], [{ cause: 'stall', foil: true }, 'STALLED'], [{ cause: 'slow' }, 'WIPEOUT'], [{ cause: 'flip', hit: 12.7 }, 'SLAMMED'], [{ cause: 'behind' }, 'LEFT BEHIND'], [{ reason: 'bail' }, 'BAILED'], [{ cause: 'lip', gentle: true }, 'SPLASH!'], [{ cause: 'swept', lip: NaN }, 'WIPEOUT']]) assert.equal(w(o), word, JSON.stringify(o));
  assert.equal(w({ reason: 'end', secs: 12 }), 'CLEAN'); assert.equal(verdictOf({ reason: 'end', secs: 3 }), null);
});
test('time slows, comes back, and what waits is told once', () => {
  const v = new Verdict(); let done = 0, real = 0, seen = 0; v.show({ word: 'WIPEOUT', done: () => done++ }); while (v.active && real < 5) { seen += v.step(1 / 60); real += 1 / 60; if (Math.abs(real - VERDICT.beat.hard - 0.8) < 0.009) assert.ok(Math.abs(v.step(1e-6) / 1e-6 - VERDICT.slow) < 0.01); }
  assert.equal(done, 1); assert.ok(Math.abs(real - VERDICT.beat.hard - VERDICT.secs) < 0.03, real); assert.ok(seen > 1 && seen < 1.35, seen); assert.equal(v.step(0.01), 0.01);
  assert.equal(v.grey, VERDICT.stays, 'some of the grey stays with the word'); v.step(5); assert.equal(v.grey, VERDICT.stays); v.stop(); assert.equal(v.grey, 0); v.step(0.01); assert.equal(v.grey, 0, 'he goes on, and the colour is back');
});
test('a tap ends it, not in its first quarter of a second', () => { const v = new Verdict(); let done = 0; v.show({ word: 'X', done: () => done++ }); v.step(0.1); v.skip(); assert.ok(v.s < 0.2); v.step(0.3); assert.ok(v.skip()); for (let i = 0; i < 18; i++) v.step(1 / 60); assert.equal(done, 1); assert.equal(v.active, false); });
test('stopped, it tells nobody', () => { const v = new Verdict(); let done = 0; v.show({ word: 'X', done: () => done++ }); v.step(0.1); v.stop(); v.step(5); assert.equal(done, 0); });
test('less motion: the word, and no more', () => { const v = new Verdict(); v.calm = true; v.show({ word: 'X' }); const cam = { eye: [0, 0, 0], target: [1, 0, 0], fov: 60 }; assert.equal(v.step(0.4), 0.4); assert.equal(v.grey, 0); assert.equal(v.lean(cam, [0, 0, 0]), cam); });
test('the light word drains the colour too, but less', () => { const v = new Verdict(); v.show({ word: 'BAILED', tone: 'light' }); v.step(VERDICT.beat.light); v.step(0.5); assert.ok(v.grey > 0.2 && v.grey < 0.45, v.grey); assert.ok(v.k > 0.9); });
