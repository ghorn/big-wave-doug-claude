// More than his hands hold: he lets the wing out as the pull grows, smoothly, and not at all with an ordinary one.
import test from 'node:test'; import assert from 'node:assert/strict';
import { ride } from './kit.mjs'; import { steady } from '../../src/ride/synthetic.js'; import { GRIP } from '../../src/ride/hands.js';
const fly = (wind, assist = { G: 1, B: 1, H: 1, S: 0.3 }) => { const L = []; const r = ride({ kind: 'wing', gear: 'easy', air: steady(-wind, 0, 0), time: 12, at: { heading: Math.PI + 1.5, speed: 7 }, intent: { sheet: 1, look: Math.PI + 1.5, assist }, watch: (k, t) => L.push({ t, over: k.wing.over, load: Math.hypot(...k.wing.F), acts: { ...k.info.acts } }) }); return { r, L, most: Math.max(...L.map(l => l.over)), pull: Math.max(...L.map(l => l.load)) }; };
test('an ordinary pull he holds, a hard one he lets out, without a jump', () => {
  const a = fly(7), b = fly(14); assert.ok(a.pull < GRIP.from, `pull ${a.pull} N`); assert.ok(a.most < 1e-6, `lets out ${a.most} rad at ${a.pull} N`);
  assert.ok(b.pull > GRIP.from, `pull ${b.pull} N`); assert.ok(b.most > 0.02, `lets out ${b.most} rad at ${b.pull} N`); const jump = Math.max(...b.L.slice(1).map((l, i) => Math.abs(l.over - b.L[i].over))); assert.ok(jump < 0.08, `jumps by ${jump} rad`);
});
test('what acts is told as the law uses it, at Expert too', () => {
  for (const assist of [{ G: 1, B: 1, H: 1, S: 0.3 }, { G: 0.35, B: 0.3, H: 0.2, S: 0.3 }]) { const { L } = fly(14, assist); let n = 0; for (const { over, load, acts: a } of L) { if (a.pull === 0) continue; n++; assert.equal(a.out, over); assert.ok(Math.abs(a.pull - load) < 1e-6); assert.ok(Math.abs(a.grip - over / GRIP.out) < 1e-9 && a.grip <= 1); assert.ok(a.give >= 0 && a.give <= (assist.G === 1 ? 0 : 1)); } assert.ok(n > 100, `told ${n} times`); }
  const still = fly(7, { G: 0.35, B: 0.3, H: 0.2, S: 0.3 }).L.at(-1).acts; assert.equal(still.grip < 1e-6, true); assert.equal(Math.abs(still.flow), 0, 'flat water runs nowhere');
});
