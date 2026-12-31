// Where the slope of the water jumps under him, the force that only carries the board is no spray: no sheet from a board that the foam lifts out of the water.
import test from 'node:test'; import assert from 'node:assert/strict'; import { Effects } from '../src/play/effects.js';
// He rides at 9 m/s, slowed by 2 m/s2; after 1 s the water under him tilts by so many radians. The most that both sheets carry in the 0.15 s after it, and just before
function most(tilt) {
  const E = new Effects(), dt = 1 / 60, wet = { l: 0.2, c: 0.3, r: 0.2, end: -0.9, beam: 0.22, on: 1 }; let x = 0, v = 11, before = 0, after = 0;
  for (let i = 0; i < 70; i++) { v -= 2 * dt; x += v * dt; const a = i >= 60 ? tilt : 0, p = [x, 0, 0];
    E.update(dt, i * dt, { p, com: [x, 0.9, 0], nose: [Math.cos(0.08), Math.sin(0.08), 0], right: [0, 0, 1], up: [-Math.sin(0.08), Math.cos(0.08), 0], v: [v, 0, 0], water: { y: 0, u: 0, v: 0, w: 0, nx: Math.sin(a), ny: Math.cos(a), nz: 0 }, load: 1, lean: 0, height: 0, speed: v, riding: true, wind: [0, 0, 0], long: 1.9, wet });
    const q = E.sheets[0].q + E.sheets[1].q; if (i === 59) before = q; if (i > 60) after = Math.max(after, q); }
  return { before, after };
}
test('the sheet stays on a slope that hardly changes and is gone where it jumps', () => {
  const calm = most(0.03), jump = most(-0.45); assert.ok(calm.before > 0.2, `${calm.before}`); assert.ok(calm.after > 0.7 * calm.before, `${calm.after}`); assert.ok(jump.after < 0.25 * jump.before, `${jump.after} ${jump.before}`);
});
