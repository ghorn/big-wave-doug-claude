// More than his hands hold: he lets the wing out as the pull grows, smoothly, and not at all with an ordinary one.
import test from 'node:test'; import assert from 'node:assert/strict';
import { ride } from './kit.mjs'; import { steady } from '../../src/ride/synthetic.js'; import { GRIP } from '../../src/ride/hands.js';
const fly = wind => { const L = []; const r = ride({ kind: 'wing', gear: 'easy', air: steady(-wind, 0, 0), time: 12, at: { heading: Math.PI + 1.5, speed: 7 }, intent: { sheet: 1, look: Math.PI + 1.5, assist: { G: 1, B: 1, H: 1, S: 0.3 } }, watch: (k, t) => L.push({ t, over: k.wing.over, load: Math.hypot(...k.wing.F) }) }); return { r, L, most: Math.max(...L.map(l => l.over)), pull: Math.max(...L.map(l => l.load)) }; };
test('an ordinary pull he holds, a hard one he lets out, without a jump', () => {
  const a = fly(7), b = fly(14); assert.ok(a.pull < GRIP.from, `pull ${a.pull} N`); assert.ok(a.most < 1e-6, `lets out ${a.most} rad at ${a.pull} N`);
  assert.ok(b.pull > GRIP.from, `pull ${b.pull} N`); assert.ok(b.most > 0.02, `lets out ${b.most} rad at ${b.pull} N`); const jump = Math.max(...b.L.slice(1).map((l, i) => Math.abs(l.over - b.L[i].over))); assert.ok(jump < 0.08, `jumps by ${jump} rad`);
});
