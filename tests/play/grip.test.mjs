// How much of his hold and of his balance he uses: the ear, the spray and the live view take one number, and it needs no view to be open
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SIGNALS, INDEX } from '../../src/play/signals.js';
import { gripOf, balanceOf } from '../../src/play/grip.js';
import { createRide } from '../../src/ride/index.js';
import { slope } from '../../src/ride/synthetic.js';
const none = { G: 0, B: 0, H: 0, S: 0 }, go = (line, secs) => { const r = createRide({ kind: 'surf', gear: 'short', ocean: slope({ angle: 0.2 }) }); r.reset({ start: 'stand', speed: 8, heading: 0 }); const seen = []; for (let i = 0; i < secs * 120; i++) { r.step(i / 120, 1 / 120, { line, action: 0, roll: 0, asks: 'bite', waits: true, look: null, assist: none }); if (r.mode === 'stand') seen.push([gripOf(r), balanceOf(r), r]); } return { r, seen }; };
test('no thumb uses next to nothing of the hold, and more thumb uses more', () => { const last = l => { const s = go(l, 1.2).seen; return s.at(-1)[0]; }, a = last(0), b = last(0.4), c = last(0.8); assert.ok(a < 0.1, `none ${a}`); assert.ok(b > a + 0.1 && c > b + 0.1, `${a} ${b} ${c}`); });
test('the live view shows the same two numbers', () => { const { r } = go(0.6, 0.8), C = { R: r }; assert.equal(r.mode, 'stand'); assert.equal(SIGNALS[INDEX['used.got']].of(C), 100 * gripOf(r)); assert.equal(SIGNALS[INDEX['used.more']].of(C), 100 * balanceOf(r)); });
test('nobody stands: neither is a number', () => { const r = createRide({ kind: 'surf', gear: 'short', ocean: slope({ angle: 0.1 }) }); r.reset({ start: 'prone', speed: 3, heading: 0 }); assert.ok(Number.isNaN(gripOf(r)) && Number.isNaN(balanceOf(r))); });
