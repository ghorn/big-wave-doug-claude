// Changing stance by one word (intent.deed): it takes a human time, moves weight, and is worth trying at any moment. Synthetic water only.
import test from 'node:test'; import assert from 'node:assert/strict';
import { createRide, DEEDS } from '../../src/ride/index.js'; import { flat, slope, steady } from '../../src/ride/synthetic.js';
const h = 1 / 120, len = a => Math.hypot(...a), CRAFT = [['surf', 'short'], ['surf', 'gun'], ['surf', 'boogie'], ['surffoil', 'easy'], ['surffoil', 'fast'], ['wing', 'freeride'], ['wing', 'easy']];
const run = (r, from, to, I, seen) => { for (let i = Math.round(from / h); i < Math.round(to / h); i++) { r.step(i * h, h, typeof I === 'function' ? I(i * h, r) : I); if (seen?.(r, i * h) === true) return i * h; } return null; };
const once = word => { let done = false; return (t, r) => { const d = !done && r.deed === word ? word : null; if (d) done = true; return { deed: d }; }; };
test('standing, lying down and standing again: about a second each way, and his weight goes down and comes up', () => {
  const r = createRide({ kind: 'surf', gear: 'short', ocean: slope({ angle: 0.3 }) }), high = () => { let s = 0; for (let i = 0; i < 3; i++) s += (r.Xr[i] - r.X[i]) * r.R[3 * i + 1]; return s; };
  r.reset({ start: 'stand', speed: 5 }); run(r, 0, 0.5, {}); const up = high(); assert.equal(r.deed, 'lie'); const lies = run(r, 0.5, 3, once('lie'), r => r.mode === 'prone') - 0.5; assert.ok(lies > 0.8 && lies < 1.5, `lying after ${lies}`); run(r, 3, 3.3, {}); assert.ok(high() < up - 0.3, `${up} to ${high()}`);
  assert.equal(r.deed, 'stand'); const stands = run(r, 3.3, 6, once('stand'), r => r.mode === 'stand') - 3.3; assert.ok(stands > 0.3 && stands < 1.5, `standing after ${stands}`);
});
test('nobody lies down at full speed or in flight, and a word that does not fit does nothing', () => {
  const r = createRide({ kind: 'surf', gear: 'gun', ocean: slope({ angle: 0.4 }) }); r.reset({ start: 'stand', speed: 12 }); run(r, 0, 0.5, {}); assert.equal(r.deed, null); run(r, 0.5, 1, { deed: 'lie' }); assert.equal(r.mode, 'stand');
  const f = createRide({ kind: 'surffoil', gear: 'easy', ocean: flat() }); f.reset({ start: 'stand', speed: 7 }); run(f, 0, 0.6, {}); assert.equal(f.deed, null);
  const a = createRide({ kind: 'surf', gear: 'gun', ocean: slope({ angle: 0.4 }) }), b = createRide({ kind: 'surf', gear: 'gun', ocean: slope({ angle: 0.4 }) }); for (const q of [a, b]) q.reset({ start: 'stand', speed: 9 }); run(a, 0, 2, {}); run(b, 0, 2, { deed: 'grab' }); assert.deepEqual([...a.X, ...a.Xr], [...b.X, ...b.Xr]);
});
test('jumping off: what he gives the board he takes himself (no momentum from nowhere), and he is in the water with the reason bail', () => {
  const at = { x: 0, y: 30, z: 0, start: 'stand', speed: 6 }, make = () => { const r = createRide({ kind: 'surf', gear: 'short', ocean: flat() }); r.reset(at); for (let i = 0; i < 3; i++) { r.X[i] += i === 1 ? 20 : 0; r.Xr[i] += i === 1 ? 20 : 0; } return r; }, P = r => [0, 1, 2].map(i => r.mb * r.V[i] + r.mr * r.Vr[i]);
  const r = make(), p = P(r); let q = null, t = 0; for (let i = 0; i < 120 && r.mode !== 'swim'; i++) { q = P(r); t = i * h; r.step(i * h, h, { deed: i === 0 ? 'bail' : null }); } assert.equal(r.info.reason, 'bail'); assert.ok(t > 0.15 && t < 0.4, `${t} s`); assert.ok(Math.abs(q[0] - p[0]) < 3 && Math.abs(q[2] - p[2]) < 0.5, `${p} to ${q}`); assert.ok(Math.abs(q[1] - p[1] + (r.mb + r.mr) * 9.81 * t) < 0.02 * (r.mb + r.mr) * 9.81 * t + 1, `up: ${q[1]}`);
  assert.ok((r.V[0] - r.Vr[0]) * r.R[0] + (r.V[2] - r.Vr[2]) * r.R[6] < -1 || len([r.V[0] - r.Vr[0], 0, r.V[2] - r.Vr[2]]) > 1.5, 'the board goes its own way');
  for (const [kind, gear] of CRAFT) { const r = createRide({ kind, gear, ocean: flat() }); r.reset({ start: 'stand', speed: 5 }); run(r, 0, 0.5, {}); assert.ok(r.bails); run(r, 0.5, 1, t => ({ deed: t < 0.504 ? 'bail' : null })); assert.equal(r.info.mode, 'fallen', gear); assert.equal(r.info.reason, 'bail'); } assert.equal(createRide({ kind: 'surf', gear: 'body', ocean: flat() }).bails, false);
});
test('handsOver: the ride lets him go in one step and gives no push of its own', () => {
  const go = (over, deed) => { const r = createRide({ kind: 'surf', gear: 'short', ocean: flat() }); r.reset({ start: 'stand', speed: 6 }); r.handsOver = over; run(r, 0, 0.5, {}); r.step(0.5, h, { deed }); return r; }, a = go(true, 'bail'), b = go(true, null), c = go(false, 'bail');
  assert.equal(a.info.reason, 'bail'); assert.equal(a.mode, 'swim'); assert.equal(c.mode, 'stand'); for (const k of ['V', 'Vr']) assert.ok(len(a[k].map((v, i) => v - b[k][i])) < 1e-9, `${k} changed by the ride`);
});
test('back on: from any side up he turns the board over, comes to its rail and climbs on level, on every craft', () => {
  for (const [kind, gear] of CRAFT) for (const roll of [0.8, -0.8, 2, -2, Math.PI]) { const r = createRide({ kind, gear, ocean: flat() }); r.reset({ start: 'swim', speed: 0, roll }); let up = null; const t = run(r, 0, 20, () => ({ action: r.mode === 'swim' ? 1 : 0 }), r => { if (r.mode === 'mount' && up === null) { const e = [0, 1, 2].map(i => r.Xr[i] - r.X[i]); up = Math.abs(e[0] * r.R[0] + e[1] * r.R[3] + e[2] * r.R[6] - r.footX()); } return r.mode === 'prone' || r.mode === 'kneel'; }); assert.ok(t !== null, `${gear} rolled ${roll}: never back on`); assert.ok(up < 0.5, `${gear}: ${up} m from the middle`); assert.ok(r.R[4] > 0.85, `${gear} rolled ${roll}: board at ${r.R[4]}`); }
});
test('a flagged wing only drags, straight down the wind he feels, the same on both sides; taken again it pulls', () => {
  const out = []; for (const side of [1, -1]) { const r = createRide({ kind: 'wing', gear: 'freeride', stance: side, ocean: flat(), air: steady(0, 0, 9 * side) }); r.reset({ start: 'stand', speed: 7 }); const I = w => { const f = once(w); return (t, r) => ({ ...f(t, r), sheet: 0.6, look: 0 }); };
    run(r, 0, 1, {}); assert.equal(r.deed, 'flag'); const t = run(r, 1, 3, I('flag'), r => r.deed === 'grab') - 1; assert.ok(t > 0.5 && t < 1.2, `${t} s`); assert.ok(r.flagged); run(r, 2, 2.5, { sheet: 0.6, look: 0 }); const F = r.wing.F, v = [0, 1, 2].map(i => (i === 2 ? 9 * side : 0) - r.Vr[i]), s = len(v), f = len(F), along = (F[0] * v[0] + F[1] * v[1] + F[2] * v[2]) / s; assert.ok(along > 0.97 * f, `${F}`); const c = along / (0.5 * 1.2 * s * s * r.wing.area); assert.ok(c > 0.05 && c < 0.15, `drag coefficient ${c}`); out.push([F[0], F[1], F[2] * side]);
    run(r, 2.5, 4.5, I('grab')); assert.ok(!r.flagged && r.deed === 'flag'); assert.ok(len(r.wing.F) > 1.5 * f, `${len(r.wing.F)} N after ${f}`); }
  for (let i = 0; i < 3; i++) assert.ok(Math.abs(out[0][i] - out[1][i]) < 1e-6 + 0.02 * len(out[0]), `${out}`);
});
test('any words at any time: finite, and the same again', () => {
  let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; for (const [kind, gear] of [...CRAFT, ['surf', 'body']]) { const row = Array.from({ length: 900 }, () => ({ deed: rnd() < 0.06 ? DEEDS[Math.floor(rnd() * DEEDS.length)] : null, roll: rnd() * 2 - 1, crouch: rnd(), sheet: rnd() })), end = []; for (let n = 0; n < 2; n++) { const r = createRide({ kind, gear, ocean: slope({ angle: 0.2 }), air: steady(0, 0, 9) }); r.reset({ start: n < 3 ? 'stand' : 'prone', speed: 6 }); row.forEach((I, i) => r.step(i / 60, 1 / 60, I)); end.push([...r.X, ...r.Xr, ...r.V]); } for (const v of end[0]) assert.ok(Number.isFinite(v) && Math.abs(v) < 1e4, gear); assert.deepEqual(end[0], end[1]); }
});

test('he can lie down at any speed at which it is offered, as long as the board carries him', () => {
  for (const gear of ['short', 'tow', 'gun']) for (const speed of [5, 6, 7]) for (const angle of [0.3, 0.4]) { const r = createRide({ kind: 'surf', gear, ocean: slope({ angle }) }); r.reset({ start: 'stand', speed }); run(r, 0, 0.5, {}); assert.equal(r.deed, 'lie', `${gear} ${speed}`); run(r, 0.5, 2.2, once('lie')); assert.equal(r.mode, 'prone', `${gear} at ${speed} m/s on ${angle}: ${r.info.reason}`); }
});
