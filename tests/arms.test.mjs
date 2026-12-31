// From one pose to another an arm never locks: no elbow springs out in one frame.
import test from 'node:test';
import assert from 'node:assert/strict';
import { eased } from '../src/play/body.js';

test('a hand asked for further off than the arm is long stretches softly, and no elbow springs out of a locked arm', () => {
  const most = 0.55; let last = NaN, v = NaN, worst = 0, plain = 0, lp = NaN, vp = NaN; const bow = d => Math.sqrt(Math.max(0, most * most - d * d)) / 2; // how far the elbow stands off the line, for two equal bones
  for (let i = 0; i <= 60; i++) { const D = 0.80 - 0.40 * i / 60, t = eased([0, 0, 0], [D, 0, 0], most, 1), e = bow(t[0]), p = bow(Math.min(D, most)); assert.ok(t[0] < most && t[0] <= D + 1e-9);
    if (i > 1) { worst = Math.max(worst, Math.abs(e - last - v)); plain = Math.max(plain, Math.abs(p - lp - vp)); } v = e - last; vp = p - lp; last = e; lp = p; }
  console.log(`# the elbow's pace changes by at most ${(worst * 100).toFixed(1)} cm a frame, ${(plain * 100).toFixed(1)} without`); assert.ok(worst < 0.4 * plain);
  assert.deepEqual(eased([0, 0, 0], [0.3, 0, 0], most, 1), [0.3, 0, 0]); assert.ok(Math.abs(eased([0, 0, 0], [0.8, 0, 0], most, 0)[0] - most) < 1e-9);
});
