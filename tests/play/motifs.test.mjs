// The motif on each rider's hand wing.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs'; import { MOTIF, UPRIGHT } from '../../src/play/motifs.js'; import { COLOURS } from '../../src/play/wing.js';
test('every rider with a wing of his own has a motif of his own, drawn in the shader', () => {
  assert.deepEqual(Object.keys(MOTIF).sort(), Object.keys(COLOURS).sort()); assert.equal(new Set(Object.values(MOTIF)).size, Object.keys(MOTIF).length);
  for (const [k, s] of Object.entries(MOTIF)) { for (const [a, b] of ['()', '{}', '[]']) assert.equal(s.split(a).length, s.split(b).length, `${k}: ${a}${b}`); assert.ok(!/texture|\$|undefined|NaN/.test(s), k); assert.match(s, /c=mix\(c,/, k); }
});
test('those with a way up are riders, and the wing turns them by which tip is the upper one', () => { for (const k of UPRIGHT) assert.ok(MOTIF[k], k); const s = readFileSync(new URL('../../src/play/wing.js', import.meta.url), 'utf8'); assert.match(s, /uniform1f\(u\.uUp, up\)/); assert.match(s, /s\*uUp<0\./); });
