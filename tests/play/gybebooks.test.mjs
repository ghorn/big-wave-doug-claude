// The gybe without clocks: what he turned on purpose is owed to his hands and paid off, and the wing let out on the way round is drawn in once it lies on the other side.
import test from 'node:test'; import assert from 'node:assert/strict'; import { steady } from '../../src/ride/synthetic.js'; import { ride } from '../ride/kit.mjs';
const D = 180 / Math.PI, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), FROM = -Math.PI / 2;
test('he lets out, passes the wing over and draws in, and nothing of it is left or jumps', () => {
  const L = []; ride({ kind: 'wing', gear: 'easy', air: steady(0, 0, 9), time: 16, at: { heading: FROM + 1.9, speed: 7 }, intent: t => ({ look: FROM + Math.min(4.2, 1.9 + 0.55 * Math.max(0, t - 5)), sheet: 1, assist: { B: 0.6, G: 0.6, H: 0.6, S: 0.6 } }), watch: (r, t) => L.push({ t, out: r.wing.passing, owes: r.wing.owes, tack: r.wing.tack, mode: r.mode, at: wrap(r.headingNow() - FROM) * D }) });
  const end = L.at(-1); assert.equal(end.mode, 'stand', 'he fell: this tells nothing'); const over = L.findIndex(l => l.tack !== L[0].tack); assert.ok(over > 0, 'the wing never went over'); assert.ok(Math.max(...L.slice(0, over).map(l => l.out)) > 0.5, 'he never let it out');
  const T = L[over].t; for (const l of L.filter(l => l.t > T + 2)) assert.ok(l.out < 0.1, `${l.out} still let out ${(l.t - T).toFixed(1)} s after`); assert.ok(L[4 * 60].out < 0.01, 'on a straight course he lets nothing out'); assert.ok(Math.abs(end.owes) < 0.05, `${end.owes} rad still owed`);
  const jump = Math.max(...L.slice(1).map((l, i) => Math.abs(l.out - L[i].out))); assert.ok(jump < 0.15, `jumps by ${jump}`);
});
