// The button for slow motion in the ride: what a tap does. src/play/slowmo.js
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { next, SLOWER } from '../../src/play/slowmo.js';
test('a tap slows time to the speed chosen last, the next one brings it back', () => { assert.equal(next(1, 0.5), 0.5); assert.equal(next(0.5, 0.5), 1); assert.equal(next(1, undefined), 0.25, 'the first time'); assert.equal(next(1, 1), 0.25); for (const p of SLOWER) assert.equal(next(p, 0.25), 1); });
