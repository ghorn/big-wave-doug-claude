// White water over a swimmer: the loose body takes him back, from where he is and as he moves, and while it is wild nothing turns him upright.
import test from 'node:test'; import assert from 'node:assert/strict'; import { createBail, TOSSED } from '../../src/play/bail.js';
const DT = 1 / 120, sea = wild => ({ sheets: () => [{ y: 0, nx: 0, ny: 1, nz: 0, u: 0, v: 0, w: 0 }], water: (x, y, z, t, o) => { const s = wild(t); o.u = o.v = o.w = 0; o.air = 0; o.rough = s; o.wet = y < 0; return o; }, bed: () => -30, torn: null });
const state = { kind: 'surf', mode: 'stand', stance: 1, size: 1, com: [0, 0.6, 0], v: [3, 0, 0], w: [0, 0, 0], feet: [[0.3, -0.2, 0], [-0.3, -0.2, 0]], X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], deck: [0, -0.2, 0], tilt: 1, air: 0, tip: 1, leash: false, cord: { long: 2, x: -1 }, spin: 0, board: 4, mass: 80, vest: 0 };
const up = r => { const x = r.x, a = [0, 1, 2].map(k => x[15 + k] - (x[k] + x[3 + k]) / 2); return a[1] / Math.hypot(...a); };
const afloat = wild => { const b = createBail({ state, sea: sea(wild), t: 0, willed: false }); let t = 0; while (!b.done && t < 30) { b.step(t, DT); t += DT; } assert.ok(b.done); return { b, t }; };
test('taken again he is where he was, as fast as he was, upright, and the film knows who had him', () => {
  const { b, t } = afloat(() => 0), T = t + 5, com = [7, -0.4, 2], v = [4, -1, 0.5]; assert.ok(b.swims(t + 1)); b.again(T, com, v);
  for (let k = 0; k < 3; k++) { assert.ok(Math.abs(b.com[k] - com[k]) < 1e-6); assert.ok(Math.abs(b.v[k] - v[k]) < 1e-6); } assert.ok(up(b.body) > 0.9); assert.equal(b.done, false); assert.equal(b.times, 1);
  assert.ok(b.swims(t + 1)); b.step(T, DT); assert.ok(!b.swims(T + DT / 2)); const p = b.at(T).hips; assert.ok(Math.hypot(p[0] - 7, p[2] - 2) < 0.6);
});
test('in wild water nothing turns him upright; in calm water he turns himself, and is handed over', () => {
  for (const [rough, rights] of [[3, false], [0, true]]) { const { b, t } = afloat(() => 0); b.again(t + 1, [0, -3, 0], [0, 0, 0]); const w = sea(() => rough); b.body.water = w.water; let T = t + 1, most = 0; for (let i = 0; i < 3 / DT; i++) { b.step(T, DT); T += DT; most = Math.max(most, Math.hypot(...(b.body.twist || [0, 0, 0]))); } assert.equal(most > 1, rights, `rough ${rough}: ${most}`); assert.equal(b.done && !rights, false); }
  assert.ok(TOSSED > 0.3 && TOSSED < 1.5);
});
