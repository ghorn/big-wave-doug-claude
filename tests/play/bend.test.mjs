// The board in the picture is bent as the one the water carries, as thick, and has its straps where the feet are.
import test from 'node:test'; import assert from 'node:assert/strict';
import { SPEC } from '../../src/play/boards.js'; import { soleAt, deckAt } from '../../src/play/shapes.js'; import { rockerAt } from '../../src/ride/hull.js'; import { gearFor } from '../../src/ride/gear.js'; import { plug } from '../../src/play/leash.js';
const STAND = ['short', 'longboard', 'funboard', 'fish', 'stepup', 'semigun', 'gun9', 'gun', 'tow', 'tow7'];
test('bottom, thickness and straps of every surfboard, drawn and ridden', () => {
  for (const k of STAND) { const { board: b, straps } = gearFor('surf', k), s = SPEC[k]; assert.ok(Math.abs(s.L - b.length) < 1e-6 && Math.abs(s.thick - b.thick) < 1e-6, k);
    for (let u = -1; u <= 1; u += 0.05) { const x = (u + 1) / 2 * b.length, sole = rockerAt(b, x) - b.thick, deck = sole + b.thick * (1 - 0.55 * u * u); assert.ok(Math.abs(soleAt(s, u) - sole) < 5e-4 && Math.abs(deckAt(s, u) - deck) < 5e-4, `${k} at ${u}: ${soleAt(s, u)} ${sole}`); }
    if (straps) assert.deepEqual(s.straps.map(q => q[0]), straps, k); }
});
test('the leash is tied to the deck, not over it or in it', () => { for (const k of STAND) { const s = SPEC[k], [x, y] = plug(k); assert.ok(Math.abs(y - deckAt(s, 2 * x / s.L)) < 0.004, k); } });
