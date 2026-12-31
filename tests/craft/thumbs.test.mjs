// The two pads of a craft that lets the driver choose: words and orders go the same way, and a round pad asks as if it were square
import test from 'node:test'; import assert from 'node:assert/strict'; import { padsAs, squared, thumbsAs } from '../../src/craft/run.js'; import { SkiCraft } from '../../src/craft/ski.js';
const AT = [{ x: 0.1, y: 0.2 }, { x: 0.3, y: 0.4 }], four = [[false, false], [true, false], [false, true], [true, true]];
test('whichever way it is chosen, what stands on the pad is what the craft gets', () => {
  const P = SkiCraft.PADS, C = SkiCraft.CHOICE; for (const [x, y] of four) { const W = padsAs(P, x, y, C), T = thumbsAs(AT, x, y), steer = W.findIndex(p => p.left === 'Steer left'), gas = W.findIndex(p => p.up === 'Gas'); assert.equal(T[0].x, AT[steer].x); assert.equal(T[1].y, AT[gas].y); assert.equal(steer, x ? 1 : 0); assert.equal(gas, y ? 0 : 1); assert.equal(W[steer].right, 'Steer right'); assert.equal(W[gas].down, 'Reverse'); assert.ok(W.every(p => p.name)); assert.notEqual(W[0].name, W[1].name); }
});
test('at the rim full gas stays full while he leans, and small orders are as before', () => {
  for (let a = 0; a <= 45; a += 5) { const r = a * Math.PI / 180, p = squared({ x: Math.sin(r), y: Math.cos(r) }); assert.ok(p.y > 0.999, a + ''); assert.ok(Math.abs(p.x - Math.tan(r)) < 1e-9); }
  assert.deepEqual(squared({ x: 0.4, y: 0 }), { x: 0.4, y: 0 }); assert.deepEqual(squared({ x: 0, y: 0 }), { x: 0, y: 0 }); assert.ok(squared({ x: -0.1, y: 0.4 }).x < -0.09);
});
