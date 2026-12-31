// A fall told again: between two waves the ride has him swimming, and there he is drawn where he was then, not where the whole fall ended.
import test from 'node:test'; import assert from 'node:assert/strict'; import { Gear } from '../../src/play/gear.js';
test('in a replay he swims between two waves where he was, not at the end of the fall', () => {
  const LIMBS = new Gear({ kind: 'surf' }), way = t => [6 * t, 0, 0], stand = { mode: 'stand', board: { p: [0, 0, 0], q: [0, 0, 0, 1], deck: [0, 0.06, 0] }, rider: { com: [0, 0.9, 0], lean: 0, crouch: 0.3, twist: 0, feet: [[0.3, 0.06, 0], [-0.4, 0.06, 0]] }, wing: null };
  for (let i = 0; i < 30; i++) LIMBS.update({ ...stand, mode: i ? 'fallen' : 'stand' }, { dt: 1 / 60, t: i / 60, why: 'rail', sea: () => 0 }); const limbs = LIMBS.to.limbs; assert.ok(limbs);
  const body = { from: 0.5, end: 20, swims: t => t > 4 && t < 6, at: t => ({ mode: 'fallen', hips: way(t), q: [0, 0, 0, 1], limbs, mood: 'effort', wind: [0, 0, 0], hit: 1, v: [6, 0, 0] }) };
  const g = new Gear({ kind: 'surf' }); let last = null;
  for (let i = 0; i < 480; i++) { const t = i / 60, mode = t < 0.5 ? 'stand' : t > 4 && t < 6 ? 'swim' : 'fallen', c = t < 0.5 ? [0, 0.9, 0] : way(t), o = { ...stand, mode, rider: { ...stand.rider, com: c } }; g.update(o, { dt: 1 / 60, t, body, sea: () => 0.2 }); const h = g.to.hips; if (t > 1) { assert.ok(Math.hypot(h[0] - c[0], h[2] - c[2]) < 1.5, `${t.toFixed(2)} s: drawn ${Math.hypot(h[0] - c[0], h[2] - c[2]).toFixed(1)} m from where he is`); assert.ok(Math.hypot(h[0] - last[0], h[1] - last[1], h[2] - last[2]) < 1, `${t.toFixed(2)} s: a jump`); } last = [...h]; }
});
