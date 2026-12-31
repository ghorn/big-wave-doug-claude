// The set for light wind: true sizes, suggested by the wind, and by the forces alone it flies in less wind than the usual one.
import test from 'node:test'; import assert from 'node:assert/strict';
import { ride } from './kit.mjs'; import { steady } from '../../src/ride/synthetic.js'; import { partsOf } from '../../src/ride/gear.js'; import { BOARDS_OF, suggest, takes, LIGHT } from '../../src/ride/quiver.js';
test('in light wind the big wing on the biggest foil is suggested, else what was, and without a word about the wind too', () => {
  for (const aid of ['learn', 'ride', '']) { const usual = suggest({ kind: 'wing', aid }); assert.notEqual(usual, 'light'); for (const wind of [10, 12, LIGHT - 0.1]) assert.equal(suggest({ kind: 'wing', aid, wind }), 'light'); for (const wind of [LIGHT, 18, 25]) assert.equal(suggest({ kind: 'wing', aid, wind }), usual); }
  assert.notEqual(suggest({ kind: 'surffoil', wind: 8 }), 'light'); assert.ok(takes('wing', 'light', 'prone')); const b = BOARDS_OF('wing').find(b => b.key === 'light'); assert.equal(b.sail, 7); assert.equal(b.front, 0.2); assert.ok(b.sail > Math.max(...BOARDS_OF('wing').filter(b => b.key !== 'light').map(b => b.sail)));
  assert.deepEqual(partsOf('wing', 'light').board, partsOf('wing', 'easy').board);
});
test('flat water, 5.5 m/s of steady wind across: on the light set he keeps flying, on the usual one he settles on the water', () => {
  const last = gear => { let up = 0; const r = ride({ kind: 'wing', gear, air: steady(0, 0, 5.5), time: 40, at: { heading: 0, speed: 6.5 }, intent: () => ({ look: 0, sheet: 0.9 }), watch: (r, t) => { if (t > 30 && r.clear > 0) up += 1 / 60; } }); assert.equal(r.mode, 'stand', `${gear}: ${r.info.reason}`); return up; };
  const light = last('light'), easy = last('easy'); assert.ok(light > 9.5, `light: ${light} of the last 10 s`); assert.ok(easy < 1, `easy: ${easy} of the last 10 s`);
});
