// On the wing Thomas has a handle in his right fist and nothing else: the cone stands in the front of his vest, clear of his chin and his arms. Without a wing it is in his hand.
import test from 'node:test'; import assert from 'node:assert/strict';
import { createKeep } from '../src/play/keep.js'; import { BI, qrot } from '../src/play/body.js'; import { figureFor } from './figure.mjs';
const sub = (a, b) => a.map((v, i) => v - b[i]), len = v => Math.hypot(...v);
const stand = (t, wing) => ({ mode: 'stand', t, hips: [0, 0.9, 0], q: [0, 0, 0, 1], feet: [[0.3, 0, 0], [-0.3, 0, 0]], crouch: 0.35, wind: [0, 0, 0], ...(wing ? { hands: [[0.45, 1.65, 0.3], [0.45, 1.65, -0.3]], bar: [0, 0, -1], first: 'R' } : {}) });
test('the cone goes from his hand into the vest and back', async () => {
  const f = await figureFor('thomas'), k = f.keep = createKeep(null, { mouth: [0.10, 1.60, 0] }); f.stance = -1; const run = (from, to, wing) => { for (let t = from; t < to; t += 1 / 60) { const p = stand(t, wing); f.solved = f.pose(p); k.set(f, p, f.solved); } return f.solved; };
  const held = s => len(sub(s.o[BI.heldR], s.joints.R.grip)); assert.ok(held(run(0, 2, false)) < 0.05, 'in his hand');
  const s = run(2, 4, true), chest = qrot(s.q[BI.chest].map((v, i) => i < 3 ? -v : v), sub(s.o[BI.heldR], s.o[BI.chest])); assert.ok(held(s) > 0.2, 'not in the fist on the handle'); assert.ok(chest[0] > 0.08 && Math.abs(chest[2]) < 0.15, 'before his chest'); assert.ok(len(sub(k.rim, s.head)) > 0.16, 'clear of his chin');
  assert.ok(held(run(4, 6, false)) < 0.05, 'and in his hand again');
});
