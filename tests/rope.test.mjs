import test from 'node:test'; import assert from 'node:assert/strict'; import { Carve } from '../src/play/carve.js'; import { createReplay } from '../src/play/replay.js';

// Half a second of a straight way along x at 8 m/s on flat water, leaning over; his right is +z. rope: what it gives him, m/s2
const straight = rope => { const C = new Carve(), water = { nx: 0, ny: 1, nz: 0, u: 0, v: 0, w: 0, d: 0 }; for (let i = 0; i < 90; i++) C.step(1 / 60, { com: [8 * i / 60, 1, 0], v: [8, 0, 0], right: [0, -Math.sin(0.5), Math.cos(0.5)], water, riding: true, speed: 8, height: 0, mass: 85, long: 2, rope }); return C; };

test('rope: held out beside the ski he throws water toward it, though his way is straight', () => {
  const free = straight(null), left = straight([2, 0, -4]), right = straight([2, 0, 4]); assert.equal(free.flow, 0); assert.ok(Math.abs(free.side) < 1e-6);
  assert.ok(Math.abs(left.side - 4 / 9.81) < 0.01); assert.ok(left.flow > 5 && left.to === -1); assert.ok(right.flow > 5 && right.to === 1); assert.ok(Math.abs(left.a[0] + 2) < 0.01); // and the water holds him back by as much as the rope pulls him on
});
test('rope: a film keeps what the rope gave', () => {
  const R = createReplay(3, { extra: [['rider.rope', 3]] }), pose = x => ({ board: { p: [x, 0, 0], q: [0, 0, 0, 1] }, rider: { com: [x, 1, 0], lean: 0, crouch: 0, twist: 0, feet: [[x, 0, 0], [x, 0, 0]], rope: [1, 2, -3] }, wing: null, mode: 'tow' }); for (let i = 0; i < 30; i++) R.push(i / 30, pose(i / 4)); const f = R.frame(0.5); assert.equal(f.mode, 'tow'); [1, 2, -3].forEach((v, i) => assert.ok(Math.abs(f.rider.rope[i] - v) < 1e-5));
});
