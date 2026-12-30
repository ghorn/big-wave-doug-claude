// The people on the boat (src/play/boat.js): what they do is worked out from the time and from where he is.
import test from 'node:test'; import assert from 'node:assert/strict'; import { CREW, boatMesh, boatCode, crewAt, crewRoom, place, spotOn } from '../src/play/boat.js';
const U = 5, him = P => spotOn(P, [-3.4, 0.9, 1.9]), at = (t, o, side = 1) => { const P = place({ v: U, x: U * t, z: 0, heading: 0 }, U, side, t); return crewAt(P, him(P), t, o, crewRoom()); }, flat = c => [...c.back, ...c.head, ...c.arm], arm = (c, i) => c.back[4 * i + 3];
test('every point of the crew knows its person and its part, and the boat stands still', () => {
  for (const far of [0, 1]) { const m = boatMesh(far), seen = new Set(); for (let f = 0; f < m.tri.length / 3; f++) { const who = m.tag[2 * f + 1]; for (let k = 0; k < 3; k++) { const h = m.how[m.tri[3 * f + k]]; if (!who) assert.equal(h, 0); else seen.add(who + ':' + Math.floor(h)); } } assert.equal(seen.size, 5 * CREW.length); assert.ok(m.pos.every(Number.isFinite)); }
});
test('the same moment gives the same crew, and nothing leaps', () => {
  const o = { freed: 6, fell: 14 }; assert.deepEqual(flat(at(9.3, o)), flat(at(9.3, o))); let last = null, most = 0;
  for (let t = 0; t < 22; t += 1 / 60) { const c = at(t, o), a = flat(c); assert.ok(a.every(Number.isFinite)); for (let i = 0; i < 3; i++) { assert.ok(Math.abs(Math.hypot(...c.arm.slice(4 * i, 4 * i + 4)) - 1) < 1e-6); assert.ok(Math.abs(c.head[2 * i]) < 1 && Math.abs(c.back[4 * i]) < 0.35 && Math.abs(c.back[4 * i + 1]) < 0.35); } if (last) a.forEach((v, i) => { most = Math.max(most, Math.abs(v - last[i])); }); last = a; } assert.ok(most < 0.12, `a leap of ${most}`);
});
test('they watch him, cheer when he stays on the wave without the rope, and one points when he falls', () => {
  assert.ok([0, 1, 2].every(i => arm(at(9, {}), i) === 0)); const up = at(9.2, { freed: 6 }); assert.equal(arm(up, 0), 0); assert.ok(arm(up, 1) > 0.9 && arm(up, 2) > 0.9); assert.ok([0, 1, 2].every(i => arm(at(6.5, { freed: 6 }), i) === 0));
  const down = at(11.6, { freed: 2, fell: 10 }); assert.ok(arm(down, 2) > 0.9 && arm(down, 1) === 0); assert.ok(Math.abs(down.head[0]) > 0.5); // the driver looks round
  assert.ok([1, 2].every(i => arm(at(8.5, { freed: 6, fell: 7 }), i) === (i === 2 ? arm(at(8.5, { fell: 7 }), 2) : 0))); // no cheer for somebody who has fallen
});
test('with the wave to port the crew does the same, as in a mirror', () => {
  const t = 9.2, o = { freed: 6 }, b = { v: U, x: 0, z: 0, heading: 0 }, R = place(b, U, 1, t), L = { p: R.p, q: [-R.q[0], -R.q[1], R.q[2], R.q[3]], side: -1 }, p = him(R), a = flat(crewAt(R, p, t, o, crewRoom())), m = flat(crewAt(L, [p[0], p[1], -p[2]], t, o, crewRoom())); a.forEach((v, i) => assert.ok(Math.abs(v - m[i]) < 1e-5));
});
test('no reads and no loops in the boat\'s program', () => { const [v, f] = boatCode(); assert.ok(!/\bfor\s*\(|\bwhile\s*\(/.test(v)); assert.ok(!/texture/.test(v)); assert.ok(f.length > 0); });
