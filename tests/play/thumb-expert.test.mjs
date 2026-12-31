// What the thumb does at Expert, the first half of the ways of steering, and one big wave. The bench and what it promises: thumb-bench.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import { LAWS } from '../../src/ride/laws.js'; import { promises, rides, mid, tell } from './thumb-bench.mjs';
promises(LAWS.slice(0, LAWS.length >> 1));
// How many stay up is not promised here: with the flick 7 of 12 stood after 3 s, without a thumb 11 (Bite, 31 December 2026)
test('Mavericks, semigun: a full thumb down the face for half a second turns him', async () => { const all = await rides('mavericks', 'semigun', LAWS[0].id, 12, 3, s => s < 0.5 ? -1 : 0), turned = mid(all.map(r => r.turned)); assert.ok(turned > 15, `${turned} degrees: ${tell(all)}`); });
