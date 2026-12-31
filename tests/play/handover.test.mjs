// When another part takes over his hips (from riding to falling, from falling to climbing), he goes on at his pace: he does not stand still for a frame.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Gear } from '../../src/play/gear.js';
test('his hips keep their pace over a change of hands, on the way and at rest', () => {
  for (const [fps, speed] of [[60, 15], [30, 15], [60, 0]]) { const G = Object.create(Gear.prototype), steps = []; let last = null, x = 0; G.begins = true; for (let i = 0; i < 40; i++) { x += speed / fps; const H = [x + (i >= 20 ? 0.3 : 0), 0, 0]; G.settle(H, i < 20 ? 'ride' : 'fall', 1 / fps); if (last !== null) steps.push(H[0] - last); last = H[0]; }
    const even = speed / fps, most = Math.max(...steps.map(s => Math.abs(s - even))); console.log(`# ${speed} m/s at ${fps} a second: ${(even * 100).toFixed(0)} cm a frame, off by at most ${(most * 100).toFixed(1)} cm`); assert.ok(most < 0.3 * (1 - Math.exp(-1 / fps / 0.18)) + 1e-6); }
});
