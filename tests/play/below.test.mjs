// On a phone held upright the boxes stay and the hint goes below them.
import test from 'node:test'; import assert from 'node:assert/strict'; import { below } from '../../src/play/instruments.js';
const box = (l, t, r, b) => ({ l, t, r, b }), hint = box(25, 98, 365, 155);
test('the hint goes below every box it would lie on, also those it only meets on its way down', () => { const B = [box(16, 105, 148, 171), box(16, 179, 148, 269), box(266, 14, 374, 122), box(266, 130, 374, 214)]; assert.equal(below(B, hint, 8, 400), 277); });
test('with nothing in the way it stays, and too far down it says no', () => { assert.equal(below([box(16, 14, 148, 60)], hint, 8, 400), 98); assert.equal(below([box(16, 105, 148, 380)], hint, 8, 400), null); });
