// While he comes up and in his first seconds of flight a wing foiler keeps his whole reflexes against slip; he lets the board go with the water only after flying for a while with speed.
import test from 'node:test'; import assert from 'node:assert/strict';
import { ride } from './kit.mjs'; import { steady } from '../../src/ride/synthetic.js';
test('the give comes only after seconds of flight', () => {
  let up = null, first = null, last = 0; const r = ride({ kind: 'wing', gear: 'easy', air: steady(-9, 0, 0), time: 25, at: { heading: Math.PI + 1.5, speed: 1 }, intent: { sheet: 0.9, look: Math.PI + 1.5, assist: { G: 0.625, B: 0.6, H: 0.5, S: 0.3 } }, watch: (k, t) => { if (k.clear > 0) up ??= t; if (k.flown > 2) first ??= t; last = k.flown; } });
  assert.equal(r.mode, 'stand', r.info.reason); assert.ok(up > 0.5, 'he starts afloat'); assert.ok(first >= up + 1.9, `up ${up}, give from ${first}`); assert.ok(last > 5, `flown ${last} s at the end`);
});
