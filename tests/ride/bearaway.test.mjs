// The wing held forward turns him away from the wind for as long as it is held: whole, on through downwind and round; half, to a broad reach. Flat water, steady wind.
import test from 'node:test'; import assert from 'node:assert/strict';
import { ride } from './kit.mjs'; import { steady } from '../../src/ride/synthetic.js';
const turned = (yaw, tack, time) => { let sum = 0, last = null; const h = Math.PI + tack * 1.4; /* the wind blows to pi; tack 1: from the right */ const r = ride({ kind: 'wing', gear: 'easy', air: steady(-8, 0, 0), time, at: { heading: h, speed: 7 }, intent: t => ({ sheet: 0.7, wingYaw: t < 3 ? 0 : yaw * side(r0, tack) }), watch: (r, t) => { r0 = r; const n = r.headingNow(); if (last !== null && t > 3) sum += Math.atan2(Math.sin(n - last), Math.cos(n - last)); last = n; } }); return { mode: r.mode, reason: r.info.reason, turn: -sum * tack }; };
let r0 = null; const side = (r, tack) => (r?.wing?.tack ?? tack) * tack; // a thumb to one side stays one turn when the wing changes sides, as in src/input/fit.js
for (const tack of [1, -1]) test(`tack ${tack}: a full thumb takes him through downwind, half of it to a broad reach`, () => {
  const all = turned(1, tack, 9), half = turned(0.5, tack, 9);
  assert.equal(all.mode, 'stand', all.reason); assert.equal(half.mode, 'stand', half.reason); assert.ok(all.turn > 1.6, `${all.turn} rad`); assert.ok(half.turn > 0.3 && half.turn < 1.2, `${half.turn} rad`);
});
