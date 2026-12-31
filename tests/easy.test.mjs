// The stance each rider has when nothing happens (way.easy, src/play/body.js): his own, within reach, and gone as soon as he has something to do.
import test from 'node:test';
import assert from 'node:assert/strict';
import { aim, atEase } from '../src/play/body.js';
import { RIG } from '../src/play/doug.js';
const WHO = {}; for (const n of ['laird', 'ryan', 'ella', 'fabriel', 'thomas']) WHO[n] = (await import(`../src/play/${n}.js`)).way;
const rigOf = way => ({ ...RIG, ...way.small, way }), pose = (more = {}) => ({ mode: 'stand', hips: [0, 0.78, 0], q: [0, 0, 0, 1], feet: [[0.28, 0.08, 0], [-0.32, 0.08, 0]], crouch: 0.4, effort: 0.31, t: 3, ...more });
const at = (way, p, s = 1) => aim(rigOf(way), p, s), gap = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
test('everybody has a stance of his own: no two are alike', () => {
  const N = Object.keys(WHO); for (let i = 0; i < N.length; i++) for (let k = 0; k < i; k++) { const a = at(WHO[N[i]], pose()), b = at(WHO[N[k]], pose()), rel = (x, h) => x[h].hand.map((v, j) => v - x.hips[j]); const d = Math.max(gap(rel(a, 'L'), rel(b, 'L')), gap(rel(a, 'R'), rel(b, 'R'))); assert.ok(d > 0.07, `${N[i]} and ${N[k]}: ${d.toFixed(3)} m`); }
});
test('at work, with a sail or in a trick he stands as he did before', () => {
  for (const [n, way] of Object.entries(WHO)) { const { easy, ...bare } = way; for (const s of [1, -1]) for (const [what, more] of [['work', { effort: 1 }], ['arms up', { arms: 1 }], ['sail', { bar: [1, 0, 0], hands: [[0.5, 1.3, 0.1], [0.5, 1.3, -0.2]] }], ['hang', { styles: { tube: 1 } }], ['fall', { mode: 'fallen' }]]) { const a = at(way, pose(more), s), b = at(bare, pose(more), s); for (const h of ['L', 'R']) assert.ok(gap(a[h].hand, b[h].hand) < 1e-9, `${n}, ${what}`); assert.deepEqual(a.chest, b.chest); } }
});
test('it comes and goes without a jump', () => {
  for (const [n, way] of Object.entries(WHO)) { let last = null; for (let e = 0; e <= 1.0001; e += 0.01) { const a = at(way, pose({ effort: e })); if (last) for (const h of ['L', 'R']) assert.ok(gap(a[h].hand, last[h].hand) < 0.03, `${n} at ${e.toFixed(2)}`); last = a; } }
  assert.equal(atEase(0.3, 1, 0, 0, 0, 0, 0, 0), 1); assert.equal(atEase(0.3, 1, 1, 0, 0, 0, 0, 0), 0); assert.equal(atEase(0.3, 1, 0, 1, 0, 0, 0, 0), 0);
});
test('Thomas has the cone hand before his chest, whichever foot is in front', () => {
  for (const s of [1, -1]) { const { easy, ...bare } = WHO.thomas, a = at(WHO.thomas, pose(), s), b = at(bare, pose(), s); assert.ok(gap(a.R.hand, a.hips) > 0.3 && a.R.hand[1] > a.L.hand[1] + 0.10, `${a.R.hand} ${a.L.hand}`); assert.ok(gap(a.R.hand, b.R.hand) > 0.05); }
});
