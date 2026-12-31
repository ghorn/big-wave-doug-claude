// On the wing Laird's pan is on his back under its strap, and both his hands are free for the handles. Without a wing it is in his hand, with an egg in it. It never jumps on the way.
import test from 'node:test'; import assert from 'node:assert/strict';
import { createPan, PAN } from '../src/play/theirs.js'; import { BI, qrot } from '../src/play/body.js'; import { figureFor } from './figure.mjs';
const sub = (a, b) => a.map((v, i) => v - b[i]), len = v => Math.hypot(...v);
const pose = (t, mode, wing) => ({ mode, t, hips: [0, 0.9, 0], q: [0, 0, 0, 1], feet: mode === 'stand' ? [[0.3, 0, 0], [-0.3, 0, 0]] : null, crouch: 0.35, wind: [0, 0, 0], ...(wing ? { hands: [[0.45, 1.65, 0.3], [0.45, 1.65, -0.3]], bar: [0, 0, -1], first: 'R' } : {}) });
test('the pan goes from his hand onto his back and into his hand again', async () => {
  const f = await figureFor('laird'), k = f.keep = createPan(null); f.stance = -1; let last = null, most = 0; const run = (from, to, mode, wing) => { for (let t = from; t < to - 1e-9; t += 1 / 60) { const p = pose(t, mode, wing); f.solved = f.pose(p); k.set(f, p, f.solved); if (last) most = Math.max(most, len(sub(k.p, last))); last = k.p; } return f.solved; };
  const hand = s => len(sub(k.p, s.joints.R.grip)), behind = s => qrot(s.q[BI.chest].map((v, i) => i < 3 ? -v : v), sub(k.p, s.chest));
  assert.ok(hand(run(0, 2, 'stand', false)) < 0.30, 'in his hand'); assert.equal(k.egg.is, 'in'); assert.ok(!k.straps);
  let s = run(2, 4, 'stand', true); assert.ok(hand(s) > 0.35, 'not in the fist on the handle'); assert.ok(behind(s)[0] < -0.12, 'behind him'); assert.ok(k.straps, 'under the strap'); assert.equal(k.egg.is, 'gone', 'no egg stands on end');
  assert.ok(len(sub(k.p, s.head)) > PAN.wide + 0.12, 'clear of his head');
  s = run(4, 6, 'stand', false); assert.ok(hand(s) < 0.30, 'and in his hand again'); assert.ok(!k.straps); assert.ok(most < 0.25, `it moves ${most.toFixed(2)} m in one picture at most`);
});
test('and when he falls off the wing, it comes away from his back without a jump, and is on his back when he swims', async () => {
  const f = await figureFor('laird'), k = f.keep = createPan(null); f.stance = -1; let last = null, most = 0, at = ''; for (const [from, to, mode, wing] of [[0, 2, 'kneel', true], [2, 4, 'stand', true], [4, 5.5, 'fallen', false], [5.5, 9, 'swim', false]]) for (let t = from; t < to - 1e-9; t += 1 / 60) { const p = pose(t, mode, wing); f.solved = f.pose(p); k.set(f, p, f.solved); const d = last ? len(sub(sub(k.p, f.solved.hips), last)) : 0; if (d > most) { most = d; at = `${mode} ${t.toFixed(2)}`; } last = sub(k.p, f.solved.hips); if (mode === 'stand') assert.ok(k.straps); }
  assert.ok(most < 0.25, `it moves ${most.toFixed(2)} m in one picture at most, ${at}`); assert.ok(!k.straps, 'the strap is for the wing');
});
