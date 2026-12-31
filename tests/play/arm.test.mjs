// The trailing hand in the wall: a brake the player asks for with his weight held fully back, and only where the wall is within reach (brake() in src/ride/hands.js; docs/CONTROLS.md, "Weight fore and aft").
import test from 'node:test'; import assert from 'node:assert/strict'; import { Controls } from '../../src/input/controls.js'; import { createRide } from '../../src/ride/index.js'; import { slope } from '../../src/ride/synthetic.js';
// Three seconds across a hill of water. side: +1 with the wall before him, -1 at his back.
function run(hand, { deg = 35, side = 1, speed = 8 } = {}) {
  const heading = 0.9, r = createRide({ kind: 'surf', gear: 'short', ocean: slope({ angle: deg * Math.PI / 180 }), stance: side }), I = { roll: 0, fore: -0.4, crouch: 0.4, look: heading, hand: 0, assist: { G: 1, B: 1, H: 1, S: 1 } }; r.reset({ start: 'stand', speed, heading }); let most = 0, sum = 0, n = 0;
  for (let t = 0; t < 3 && r.mode === 'stand'; t += 1 / 60) { I.hand = t > 1 ? hand : 0; r.step(t, 1 / 60, I); most = Math.max(most, r.dipped); if (t > 1.5) { sum += r.dipped; n++; } } return { stood: r.mode === 'stand', speed: r.info.waterSpeed, most, mean: sum / n, heading: r.info.heading };
}
test('on a steep wall the hand slows him, before him and at his back, and he stands and keeps his way', () => { for (const side of [1, -1]) { const a = run(0, { side }), b = run(1, { side }), say = `${side} ${JSON.stringify([a, b])}`; assert.ok(a.stood && b.stood, say); assert.ok(b.speed < a.speed - 0.8, say); assert.ok(b.mean > 60 && b.most <= 150.01, say); assert.ok(Math.abs(b.heading - a.heading) < 0.35, say); } });
test('it reaches further before him than behind him, and nothing on a gentle slope', () => { assert.ok(run(1, { deg: 28 }).mean > 3 * run(1, { deg: 28, side: -1 }).mean); assert.equal(run(1, { deg: 12 }).most, 0); assert.equal(run(0).most, 0); });
test('only weight fully back on a wave asks for it', () => {
  const ask = (x, y, kind = 'surf', mode = 'stand') => { const C = new Controls({ scheme: 'one', real: true, assist: 'learn' }); let I; for (let i = 0; i < 90; i++) I = C.step(1 / 60, [{ on: true, x, y }, { on: false, x: 0, y: 0 }], { kind, mode, heading: 0, speed: 9, wave: { dir: 0, speed: 8, open: 1 } }); return I.hand; };
  assert.equal(ask(0, -1), 1); assert.ok(ask(0.71, -0.71) > 0.9); for (const [x, y] of [[0, 0], [1, 0], [0, 1], [0, -0.5]]) assert.equal(ask(x, y), 0, `${x} ${y}`); assert.equal(ask(0, -1, 'surffoil'), 0); assert.equal(ask(0, -1, 'surf', 'prone'), 0);
});
