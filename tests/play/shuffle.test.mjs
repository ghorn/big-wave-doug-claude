// His feet cross the deck toward the rail he must press on, step by step, and stay on the board.
import test from 'node:test'; import assert from 'node:assert/strict'; import { sidle } from '../../src/ride/rider.js';
const board = { beam: 0.508 }, wide = 0.152, h = 1 / 240, rider = straps => ({ gear: { board, straps }, aside: 0, asideV: 0 });
const walk = (k, az, s) => { let quick = 0; for (let i = 0; i < s / h; i++) { const was = k.aside; sidle(k, az, wide, h); quick = Math.max(quick, Math.abs(k.aside - was) / h); } return quick; };
test('he walks out while he must press far out, no faster than he can step, and keeps 6 cm from the rail', () => { const k = rider(), v = walk(k, wide, 3); assert.ok(k.aside > 0.03 && k.aside <= board.beam / 2 - 0.06 - wide + 1e-9, `${k.aside} m`); assert.ok(v < 0.6, `${v} m/s`); });
test('a light press leaves his feet where they are, and they come back when he lets go', () => { const k = rider(); walk(k, 0.4 * wide, 2); assert.equal(k.aside, 0); walk(k, -wide, 2); assert.ok(k.aside < -0.03); walk(k, 0, 3); assert.ok(Math.abs(k.aside) < 0.002, `${k.aside} m`); });
test('left and right are alike', () => { const a = rider(), b = rider(); walk(a, wide, 0.4); walk(b, -wide, 0.4); assert.ok(Math.abs(a.aside + b.aside) < 1e-12); });
