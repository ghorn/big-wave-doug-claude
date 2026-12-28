// Laws every vehicle must keep, on made waters: still, streaming, tilted, one sine wave.
import test from 'node:test'; import assert from 'node:assert/strict'; import { createRide, neutral, REASONS } from '../../src/ride/index.js'; import { flat, slope, sine, steady } from '../../src/ride/synthetic.js'; import { ride, energy, gap, CRAFT, G } from './kit.mjs';
const air = k => k === 'wing' ? [0, 0, 8] : [0, 0, 0];

test('mirror: left is right with the signs changed', () => {
  for (const [kind, gear] of CRAFT) { const w = air(kind), run = m => ride({ kind, gear, stance: m, air: steady(w[0], w[1], w[2] * m), at: { heading: 0.3 * m, speed: 9 }, time: 1.5, intent: { roll: 0.15 * m, sheet: 0.6 } }), a = run(1), b = run(-1); assert.equal(a.mode, b.mode); assert.ok(gap(a.X, [b.X[0], b.X[1], -b.X[2]]) < 0.01, `${gear}: ${gap(a.X, [b.X[0], b.X[1], -b.X[2]])} m`); }
});
test('moving frame: on a stream, with the wind carried along, everything is as in still water', () => {
  for (const [kind, gear] of CRAFT) { const w = air(kind), run = (cu, cw) => ride({ kind, gear, ocean: flat({ current: [cu, cw] }), air: steady(w[0] + cu, w[1], w[2] + cw), at: { heading: 0.3, speed: Math.hypot(9 * Math.cos(0.3) + cu, 9 * Math.sin(0.3) + cw) }, time: 2, intent: { roll: 0.15, sheet: 0.6 } }), a = run(0, 0), b = run(3, -2), T = a.lasted; assert.ok(gap(a.X, [b.X[0] - 3 * T, b.X[1], b.X[2] + 2 * T]) < 1e-6, gear); }
});
test('frame rate and repetition: the same inputs give the same ride, to the last digit', () => {
  for (const [kind, gear] of CRAFT) { const base = { kind, gear, through: true, air: steady(...air(kind)), time: 2, intent: { roll: 0.1, sheet: 0.6 } }, a = ride(base); for (const o of [{}, { dt: 1 / 20 }, { dt: 1 / 144 }, { frames: [0.013, 0.021, 0.007, 0.05] }]) assert.ok(gap(a.X, ride({ ...base, ...o }).X) < 1e-9, `${gear} ${JSON.stringify(o)}`); }
});
test('energy: in still water without wind only the legs can add any', () => {
  for (const [kind, gear] of CRAFT.slice(0, 5)) { let e0 = null; const r = ride({ kind, gear, at: { speed: 10 }, time: 4, watch: r => { e0 ??= [energy(r), r.work.legs]; assert.ok(energy(r) - e0[0] <= r.work.legs - e0[1] + 60, `${gear} at ${r.time.toFixed(2)}: gained ${(energy(r) - e0[0]).toFixed(0)} J, legs ${(r.work.legs - e0[1]).toFixed(0)} J`); } }); assert.ok(energy(r) < e0[0], 'and it runs down'); }
});
test('vertical balance: gliding steadily, the water carries exactly the weight', () => {
  for (const [kind, gear] of CRAFT.slice(0, 5)) { let v0 = 0, t0 = 0, up = null; const r = ride({ kind, gear, at: { speed: 9 }, time: 1.5, watch: (r, t) => { if (t > 0.5 && up == null) { up = r.mb * r.V[1] + r.mr * r.Vr[1]; t0 = t; } } }), mean = (r.mb * r.V[1] + r.mr * r.Vr[1] - up) / (r.lasted - t0) / r.weight; assert.equal(r.mode, 'stand', gear); assert.ok(Math.abs(mean) < 0.05, `${gear}: ${mean}`); }
});
test('downhill: on a frozen slope he gathers speed no faster than gravity, and nears a steady speed', () => {
  for (const [kind, gear] of CRAFT.slice(0, 5)) { const a = kind === 'surf' ? 0.35 : 0.25 /* a planing board needs more than a quarter of its weight as pull */, sp = []; const r = ride({ kind, gear, ocean: slope({ angle: a }), at: { speed: 7 }, time: 6, watch: r => sp.push(r.info.speed) }); assert.equal(r.mode, 'stand', `${gear}: ${r.reason}`); for (let i = 30; i < sp.length; i++) assert.ok((sp[i] - sp[i - 30]) / 0.5 < G * Math.sin(a) + 0.3, gear); const early = Math.abs(sp[60] - sp[0]), late = Math.abs(sp.at(-1) - sp.at(-61)); assert.ok(late < Math.max(0.6, early), `${gear}: ${early} then ${late}`); }
});
test('crossing a slope: with his reflexes he runs along a smooth tilted water, straight down or across, and does not fall', () => {
  for (const [kind, gear] of [['surf', 'short'], ['surf', 'gun'], ['surf', 'tow'], ['surffoil', 'freeride']]) for (const speed of [8, 13]) for (const heading of [0, 0.5, -0.5]) { const r = ride({ kind, gear, ocean: slope({ angle: 0.4 }), at: { speed, heading }, time: 5, intent: { look: heading } }); assert.equal(r.mode, 'stand', `${gear} at ${speed} m/s, ${heading}: ${r.tipped}`); }
});
test('standing up on a slope: he comes up in line with what carries him, and stays up', () => {
  for (const gear of ['short', 'gun']) for (const speed of [6, 9]) { const r = ride({ gear, ocean: slope({ angle: 0.35 }), at: { speed, start: 'prone' }, time: 5, intent: (t, r) => ({ look: 0, action: t > 0.4 && r.mode === 'prone' ? 2 : 0 }) }); assert.equal(r.mode, 'stand', `${gear} at ${speed}: ${r.reason}`); }
});
test('the thumb alone does not throw him: with full help every lean and weight forward or back can be held on a slope', () => {
  for (const gear of ['short', 'gun', 'tow']) for (const speed of [7, 9, 11]) for (const intent of [{ roll: 1 }, { roll: -1 }, { roll: 0.5 }, { fore: 0.7 }, { fore: -0.7 }]) { const r = ride({ gear, ocean: slope({ angle: 0.35 }), at: { speed }, time: 4, intent }); assert.equal(r.mode, 'stand', `${gear} at ${speed}: ${JSON.stringify(intent)} ${r.reason}`); }
});
test('weight to the right turns to the right, more weight turns harder', () => {
  for (const [kind, gear] of [['surf', 'short'], ['surf', 'tow'], ['surffoil', 'freeride']]) { const turn = roll => { const r = ride({ kind, gear, at: { speed: 10 }, time: 1.5, intent: { roll } }); assert.equal(r.mode, 'stand', gear); return Math.atan2(r.V[2], r.V[0]); }, a = turn(0.12), b = turn(0.3); assert.ok(a > 0.01 && b > a, `${gear}: ${a}, ${b}`); assert.ok(Math.abs(turn(0)) < 0.01); }
});
test('foil: gliding, it slows less than a planing board', () => {
  const lost = (kind, gear) => 9 - ride({ kind, gear, at: { speed: 9 }, time: 1 }).info.speed; assert.ok(lost('surffoil', 'freeride') < 0.7 * lost('surf', 'short'));
});
test('foil: on a sine wave the rising water feeds it, on flat water nothing does', () => {
  const s = sine({ height: 2, period: 7 }), at = { x: s.length * 0.2, speed: s.speed }, a = ride({ kind: 'surffoil', gear: 'fast', ocean: s, at, time: 6 }), b = ride({ kind: 'surffoil', gear: 'fast', at: { speed: s.speed }, time: 6 }); assert.equal(a.mode, 'stand'); assert.ok(a.info.speed > b.info.speed + 1, `${a.info.speed} against ${b.info.speed}`);
});
test('step size: half the step, nearly the same path', () => {
  for (const [kind, gear] of [['surf', 'gun'], ['surffoil', 'freeride']]) { const run = rate => { const r = createRide({ kind, gear, ocean: flat(), rate }); r.reset({ speed: 9, start: 'stand' }); for (let i = 0; i < 90; i++) r.step(i / 60, 1 / 60, { roll: 0.1 }); return r; }, a = run(480), b = run(960); assert.ok(gap(a.X, b.X) < 0.35, `${gear}: ${gap(a.X, b.X)}`); }
});
test('starts: paddling, standing up, the rope, and climbing back on after a swim', () => {
  const p = ride({ gear: 'gun', at: { start: 'prone', speed: 0 }, time: 6 }); assert.equal(p.mode, 'prone'); assert.ok(p.info.speed > 1.2 && p.info.speed < 2.6, `paddles at ${p.info.speed}`);
  const t = ride({ gear: 'tow', at: { start: 'tow', speed: 10 }, time: 5 }); assert.equal(t.mode, 'stand'); assert.ok(Math.abs(t.info.speed - 10) < 1, 'the rope keeps his speed'); const f = ride({ gear: 'tow', at: { start: 'tow', speed: 10 }, time: 5, intent: { action: 1 } }); assert.ok(f.info.speed < 9, 'let go, he slows');
  for (const [kind, gear] of CRAFT) { const r = createRide({ kind, gear, ocean: flat() }); r.reset({ start: 'swim' }); for (let i = 0; i < 300; i++) r.step(i / 60, 1 / 60, { action: 1 }); assert.notEqual(r.mode, 'swim', `${gear}: ${r.reason}`); }
});
test('a swimmer floats, and rises when he is under', () => {
  const r = createRide({ kind: 'surf', gear: 'short', ocean: flat() }); r.reset({ start: 'swim' }); r.Xr[1] = -2; for (let i = 0; i < 480; i++) r.step(i / 60, 1 / 60, {}); assert.ok(r.Xr[1] > -0.7 && r.Xr[1] < 0.5, `at ${r.Xr[1]}`); assert.ok(gap(r.X, r.Xr) < 4, 'the leash holds the board');
});
test('bad input is clamped, nothing becomes NaN', () => {
  const bad = { roll: NaN, fore: 1e9, crouch: -5, twist: Infinity, hip: 'x', look: NaN, sheet: 99, wingYaw: -1e9, wingTilt: undefined, action: 2.7, assist: { G: NaN, B: 9, H: -3 } }; for (const [kind, gear] of CRAFT) { const r = createRide({ kind, gear, ocean: flat() }); r.reset({ speed: 8, start: 'stand' }); for (let i = 0; i < 120; i++) r.step(i / 60, 1 / 60, i % 2 ? bad : null); const p = r.pose({}); for (const v of [...p.board.p, ...p.board.q, ...p.rider.com]) assert.ok(Number.isFinite(v), gear); } assert.equal(neutral().assist.G, 1);
});
test('the one button: stands up, lets the rope go, drops and takes the wing; and what others see fits', () => {
  const go = (r, n, I) => { for (let i = 0; i < n; i++) { r.step(r.time, 1 / 60, I); seen.add(r.pose({}).mode); } }, seen = new Set(); let r = createRide({ kind: 'surf', gear: 'gun', ocean: flat() }); r.reset({ start: 'prone', speed: 4 }); go(r, 20, { action: 1 }); assert.equal(r.mode, 'popup'); assert.equal(r.info.mode, 'kneel'); go(r, 50, {}); assert.equal(r.mode, 'stand', r.reason);
  r.reset({ start: 'tow', speed: 10 }); go(r, 10, {}); assert.equal(r.info.mode, 'tow'); go(r, 10, { action: 1 }); assert.equal(r.info.mode, 'stand');
  r = createRide({ kind: 'wing', gear: 'easy', ocean: flat(), air: steady(0, 0, 7) }); r.reset({ start: 'stand', speed: 7 }); go(r, 5, { action: 1 }); assert.ok(r.dropped); go(r, 2, {}); go(r, 2, { action: 1 }); assert.ok(!r.dropped);
  r.fall('lost balance'); go(r, 30, {}); assert.equal(r.info.mode, 'fallen'); assert.ok(r.info.reason in REASONS); go(r, 90, {}); assert.equal(r.info.mode, 'swim'); for (const m of seen) assert.ok(['prone', 'kneel', 'stand', 'tow', 'swim', 'fallen'].includes(m), m);
  { const w = createRide({ kind: 'wing', gear: 'easy', ocean: flat(), air: steady(0, 0, 7) }); w.reset({ start: 'stand', speed: 7 }); w.step(0, 1 / 60, {}); const q = w.pose({}).wing, [x, y, z, k] = q.q, bar = [1 - 2 * (y * y + z * z), 2 * (x * y + z * k), 2 * (x * z - y * k)]; assert.ok(gap(bar, q.bar) < 1e-6, 'the bar is the x axis of the wing'); }
  { const t = createRide({ kind: 'surf', gear: 'tow', ocean: flat() }); t.reset({ speed: 12, start: 'stand' }); const a = t.pose({}).rider.feet.map(v => [...v]); assert.ok(Math.abs(gap(a[0], a[1]) - 0.7) < 0.02, 'straps hold his feet where they are'); }
  const p = r.pose({}), up = r.gear.board.thick; assert.ok(Math.abs(gap(p.board.p, p.board.deck) - up) < 1e-9, 'deck lies one thickness above the bottom');
});
test('the help takes small bumps out of what he feels, not the swell, and only as far as it is given', () => {
  const share = (L, G) => { const o = sine({ height: 0.03 * L, period: Math.sqrt(2 * Math.PI * L / 9.81) }); let real = 0, felt = 0; for (const heading of [0.2, 0.6, 1]) ride({ gear: 'short', ocean: o, at: { heading, speed: 9 }, time: 1.5, intent: { assist: { G, B: 1, H: 1, S: 1 } }, watch: (r, t) => { if (t < 0.1) return; const q = o.surface(r.X[0], r.X[1], r.X[2], r.sampledAt, null, {}); real += q.y ** 2; felt += (q.y + r.lifted) ** 2; } }); return Math.sqrt(felt / real); };
  const [a, b, c, d] = [1, 0.625, 0.125, 0].map(G => [2, 3, 4, 6].reduce((s, L) => s + share(L, G) / 4, 0)); assert.ok(a < 0.5 && a < b && b < c - 0.1 && c < 1, `felt share of bumps 2 to 6 m long at G 1, .625, .125: ${a}, ${b}, ${c}`); assert.equal(d, 1, 'without help he feels everything');
  for (const L of [30, 80]) { const s = share(L, 1); assert.ok(Math.abs(s - 1) < 0.03, `felt share of a wave ${L} m long: ${s}`); }
});
test('the flaps of a helped foil stay shut without help, stay small with it, and give a ride no energy', () => {
  for (const G of [0, 0.125, 1]) { let most = 0, e = Infinity, up = 0; ride({ kind: 'surffoil', gear: 'freeride', at: { heading: 0, speed: 9 }, time: 3, intent: { roll: 0.2, assist: { G, B: 1, H: 1, S: 1 } }, watch: r => { most = Math.max(most, ...r.flap.map(Math.abs)); const now = energy(r); up = Math.max(up, now - e); e = Math.min(e, now); } }); assert.ok(G > 0.125 ? most > 0 && most <= 0.3 : most === 0, `G ${G}: flap ${most} rad`); assert.ok(up < 60, `G ${G}: energy rose by ${up} J`); }
});
test('running across a steep still face: the state he aims at is one that lasts, and is its own mirror image', () => {
  for (const [gear, sl] of [['short', 0.7], ['tow', 0.7], ['tow', 0.8]]) for (const speed of [12, 16]) { const end = [0.9, -0.9].map(h => { let sway = 0, n = 0; const r = ride({ gear, ocean: slope({ angle: Math.atan(sl) }), at: { heading: h, speed }, time: 4, intent: { look: h }, watch: r => { sway = Math.max(sway, Math.abs(r.refs[5])); n++; } }); assert.ok(n > 0 && r.mode === 'stand', `${gear} on ${sl} at ${speed} m/s, heading ${h}: ${r.info.reason} after ${r.lasted}`); assert.ok(sway < 0.15, `he expects to sway forward at ${sway} m/s`); return [r.U, r.info.heading * Math.sign(h)]; }); assert.ok(Math.abs(end[0][0] - end[1][0]) < 0.02 && Math.abs(end[0][1] - end[1][1]) < 0.01, `${gear}: ${end}`); }
});
test('lying at planing speed on a slope he starts without a jolt, gets to his feet and stays on them', () => {
  for (const gear of ['short', 'gun']) for (const speed of [9, 12, 15]) for (const heading of [0, 0.4, -0.4]) { let jolt = 0, up = null; const r = ride({ gear, ocean: slope({ angle: 0.45 }), at: { heading, speed, start: 'prone' }, time: 4, intent: t => ({ look: heading, action: t > 0.4 ? 1 : 0 }), watch: (r, t) => { if (t < 0.3) jolt = Math.max(jolt, Math.abs(r.W[2])); if (r.mode === 'stand') up ??= t; } }); assert.ok(r.mode === 'stand' && up < 1.5, `${gear} at ${speed} m/s, heading ${heading}: ${r.info.reason ?? r.mode} after ${r.lasted}`); assert.ok(jolt < 1.2, `${gear} at ${speed} m/s: pitches at ${jolt} rad/s at once`); }
});

test('a ride used again gives the same as a new one, for every start', () => {
  const s = sine({ height: 1.2, period: 4 }), air = steady(0, 0, 8);
  for (const [kind, gear, start, speed] of [['surf', 'short', 'stand', 8], ['surf', 'short', 'prone', 5], ['surf', 'tow', 'tow', 9], ['surffoil', 'freeride', 'stand', 8], ['wing', 'freeride', 'stand', 8], ['wing', 'freeride', 'kneel', 2]]) {
    const make = () => createRide({ kind, gear, ocean: s, air }), go = (r, x, n) => { r.reset({ x, z: 0, heading: 0.3, speed, start, t: 0 }); for (let i = 0; i < n; i++) r.step(i / 60, 1 / 60, { look: 0.3, sheet: 0.5, action: i > 20 ? 1 : 0 }); return [...r.X, ...r.V]; };
    const fresh = go(make(), s.length * 0.2, 60), used = make(); for (const n of [1, 2, 3, 40]) { go(used, s.length * 0.25, n); assert.deepEqual(go(used, s.length * 0.2, 60), fresh, `${kind} ${start} after a ride of ${n} frames`); }
  }
});

test('help leaves the pressure of a long wave as it is: water that speeds up lifts as much with it as without', () => {
  const s = sine({ height: 4, period: 9 }), ocean = { ...s, surface(x, y, z, t, hint, o) { s.surface(x, y, z, t, hint, o); if (o.brief) o.ax = o.ay = o.az = 0; return o; } }; // an ocean may leave the acceleration out where it is not asked for
  for (const [kind, gear] of [['surf', 'short'], ['surf', 'gun'], ['surffoil', 'freeride']]) for (const phase of [0, 0.25, 0.5, 0.75]) {
    const felt = help => { const r = createRide({ kind, gear, ocean }); r.reset({ x: phase * s.length, z: 0, heading: 0.4, speed: 9, start: 'stand', t: 0 }); const v = []; for (let i = 0; i < 30; i++) { r.step(i / 60, 1 / 60, { look: 0.4, assist: { G: 1 } }); const q = s.surface(r.X[0], r.X[1], r.X[2], (i + 1) / 60, null, {}); v.push(Math.abs(r.geff - (q.ax * q.nx + (q.ay + 9.81) * q.ny + q.az * q.nz))); } return Math.max(...v); };
    assert.ok(felt() < 0.25, `${gear} at ${phase}: off by ${felt()} m/s2`);
  }
});

test('the ski runs at the asked speed over the ground also in a stream, and the rope stays tight', () => {
  for (const u of [-3, 0, 4]) { const r = createRide({ kind: 'surf', gear: 'tow', ocean: flat({ current: [u, 0] }) }); r.reset({ x: 0, z: 0, heading: 0, speed: 10, start: 'tow', t: 0 }); let pull = 0; const x0 = r.tow.at[0]; for (let i = 0; i < 60; i++) { r.step(i / 60, 1 / 60, {}); if (i >= 30 && r.tow?.pull > 1) pull++; } assert.ok(r.tow, 'still on the rope'); assert.ok(Math.abs(r.tow.at[0] - x0 - 10) < 0.05, `ski in a stream of ${u} m/s, way in 1 s`); assert.equal(pull, 30, `rope tight in the second half second, stream ${u}`); assert.ok(Math.abs(r.V[0] - 10) < 1, `his speed ${r.V[0]}`); }
});

test('a start on a ripple follows the water over some metres, not the tilt of that ripple', () => {
  const a = sine({ height: 1, period: 9 }), b = sine({ height: 0.45, period: 1.4 }), L = b.length; // a long swell with short steep ripples on it, added up: good enough where both are small
  const both = { ...a, surface(x, y, z, t, hint, o) { const p = a.surface(x, y, z, t, hint, {}), h = u => b.surface(u, 0, z, t, null, {}).y, e = 0.02, s = -p.nx / p.ny + (h(x + e) - h(x - e)) / (2 * e), n = 1 / Math.hypot(1, s); a.surface(x, y, z, t, hint, o); const top = p.y + h(x); o.nx = -s * n; o.ny = n; o.nz = 0; o.d = (y - top) * n; o.x = x; o.y = top; o.z = z; return o; } };
  for (const kind of ['surf', 'surffoil']) for (let i = 0; i < 12; i++) { const x = i * L / 12, r = createRide({ kind, gear: kind === 'surf' ? 'short' : 'freeride', ocean: both }), v = 10; r.reset({ x, z: 0, heading: 0, speed: v, start: 'stand', t: 0 }); let S = 0, C = 0; for (let k = -20; k <= 20; k++) { const q = k / 20 * 0.6; S += q * q; C += q * both.surface(x + v * q, 0, 0, q, null, {}).y; } assert.ok(Math.abs(r.V[1] - C / S) < 1, `${kind} at ${i}/12: rises ${r.V[1].toFixed(2)} m/s, the water on his way ${(C / S).toFixed(2)}`); }
});

test('help takes the small bumps out of the foil too: front and tail wing feel less difference, at whatever length', () => {
  for (const period of [1.13, 1.6, 2]) { const s = sine({ height: 0.25, period }); // 2 to 6 m long
    const felt = help => { const r = createRide({ kind: 'surffoil', gear: 'freeride', ocean: s }); let q = 0; for (let i = 0; i < 24; i++) { r.reset({ x: i * s.length / 24, z: 0, heading: 0, speed: 8, start: 'stand', t: 0 }); r.step(0, 0, { assist: { G: help } }); r.first(0); q += (r.wa[2].u[1] - (r.wa[0].u[1] + r.wa[1].u[1]) / 2) ** 2; } return Math.sqrt(q / 24); }, a = felt(1), b = felt(0); assert.ok(b > 0.01 && a < 0.75 * b, `${s.length.toFixed(1)} m: ${a.toFixed(3)} with help, ${b.toFixed(3)} m/s without`); }
});

test('the ground carries board and foil: nothing sinks into it, and who hits it falls because of it', () => {
  for (const [kind, gear, deep] of [['surf', 'gun', 0.07], ['surffoil', 'freeride', 0.3]]) { const r = createRide({ kind, gear, ocean: flat({ bed: -deep }) }); r.reset({ x: 0, z: 0, heading: 0, speed: 9, start: 'stand', t: 0 }); let low = 0; for (let i = 0; i < 180; i++) { r.step(i / 60, 1 / 60, {}); if (i > 30) for (const c of r.corners) low = Math.max(low, -deep - (r.X[1] + r.R[3] * c.at[0] + r.R[4] * c.at[1] + r.R[5] * c.at[2])); } assert.ok([...r.X, ...r.V].every(Number.isFinite)); assert.ok(low < 0.15, `${gear} ${low} m in the ground`); assert.equal(r.mode, 'swim'); assert.equal(r.info.reason, 'reef'); }
  const far = createRide({ kind: 'surf', gear: 'gun', ocean: flat({ bed: -3 }) }), none = createRide({ kind: 'surf', gear: 'gun', ocean: flat({ bed: -500 }) }); for (const r of [far, none]) { r.reset({ x: 0, z: 0, heading: 0, speed: 9, start: 'stand', t: 0 }); for (let i = 0; i < 60; i++) r.step(i / 60, 1 / 60, {}); } assert.deepEqual([...far.X], [...none.X]);
});

test('a surfer without a slope under him runs out of speed, and the ride ends as too slow', () => {
  const r = createRide({ kind: 'surf', gear: 'short', ocean: flat() }); r.reset({ x: 0, z: 0, heading: 0, speed: 7, start: 'stand', t: 0 }); let i = 0; for (; i < 1200 && r.mode === 'stand'; i++) r.step(i / 60, 1 / 60, {}); assert.equal(r.info.reason, 'slow', `after ${i / 60} s`);
});

test('a flap raises the most a wing can lift, but not past a stall that comes sooner', async () => {
  const { Foil } = await import('../../src/ride/foil.js'), { GEAR } = await import('../../src/ride/gear.js'), f = GEAR.foils?.freeride ?? createRide({ kind: 'surffoil', gear: 'freeride', ocean: flat() }).gear.foil, U = 8;
  const most = flap => { let top = 0; for (let a = 4; a < 25; a += 0.25) { const F = new Foil(f, [0, -1, 0], { tilt: 0 }); F.quick = true; let up = 0; const k = { sheet: [0, 1, 0, 1], vb: [U * Math.cos(a / 57.3), -U * Math.sin(a / 57.3), 0], wb: [0, 0, 0], flow: [0, 1, 2].map(() => [0, 0, 0, 0, 0]), flap: [flap, flap, 0], press(x, y, z, lx, ly, lz, q) { if (x === 0) up += q; }, push() {} }; for (let i = 0; i < 3; i++) { up = 0; F.apply(k, 1 / 480); } top = Math.max(top, up / (0.5 * 1025 * U * U * f.area)); } return top; }, shut = most(0), open = most(0.15);
  assert.ok(shut > 0.9 && shut < 1.2, `bare ${shut}`); assert.ok(open - shut > 0.2 && open - shut < 0.6, `flap adds ${open - shut}`);
});

// "Head there" (intent.line) on one sine wave, steep enough to carry a board.
const wall = (line, height, extra = {}) => { const o = sine({ height, period: 7.5 }), far = [], r = ride({ gear: 'tow', ocean: o, time: 12, at: { x: o.length / 4, speed: o.speed * 1.02, start: 'stand' }, intent: () => ({ line, ...extra }), watch: (r, t) => far.push((r.X[0] - o.speed * t) / o.length) }); return { r, far }; };
test('told to go along the wave he turns only as far as it carries him, further on a steeper one, and the same to both sides; the same thumb as a lean takes him over the back', () => {
  const a = wall(1, 10), b = wall(-1, 10), c = wall(1, 11), d = wall(null, 10, { roll: 0.5 });
  for (const q of [a, b, c]) { assert.equal(q.r.mode, 'stand', q.r.info.reason); assert.ok(q.far.every(v => v > 0.1 && v < 0.45), 'he stays on the front'); }
  assert.ok(Math.abs(a.r.info.heading + b.r.info.heading) < 0.02); assert.ok(a.r.info.heading > 0.1); assert.ok(c.r.info.heading > a.r.info.heading); assert.ok(d.r.mode !== 'stand' || d.far.at(-1) < 0, 'the lean loses the wave');
});
test('a full thumb takes him further along the wave than half a thumb, and that further than none; he stays with the wave', () => {
  const [none, half, full] = [0, 0.5, 1].map(l => wall(l, 10)); for (const w of [none, half, full]) assert.equal(w.r.mode, 'stand', w.r.info.reason); assert.ok(Math.abs(full.far.at(-1)) < 0.35, `${full.far.at(-1)} of a wave length from the middle of its front`);
  assert.ok(half.r.X[2] > none.r.X[2] + 5 && full.r.X[2] > half.r.X[2] + 5, `${none.r.X[2]} ${half.r.X[2]} ${full.r.X[2]} m`);
});
test('where there is no wave the same thumb is a lean, and without a thumb he keeps his heading', () => {
  const at = { speed: 9, start: 'stand' }, a = ride({ gear: 'tow', time: 1.5, at, intent: { line: 0.4 } }), b = ride({ gear: 'tow', time: 1.5, at, intent: { roll: 0.4 } }), c = ride({ gear: 'tow', time: 1.5, at: { ...at, heading: 0.4 }, intent: { line: 0 } });
  assert.equal(a.info.heading, b.info.heading); assert.ok(a.info.heading > 0.1); assert.ok(Math.abs(c.info.heading - 0.4) < 0.05);
});
test('a ride can be repeated exactly, whatever was ridden before on the same board', () => {
  const go = (r, line) => { r.reset({ x: 20, speed: 11, start: 'stand' }); const o = [r.pose({}).rider.lean]; for (let i = 0; i < 240; i++) { r.step(i / 60, 1 / 60, { line, roll: line === null ? Math.sin(i / 20) : 0 }); o.push(...r.X, ...r.Xr); } return o; }, make = () => createRide({ kind: 'surf', gear: 'short', ocean: sine({ height: 9, period: 7.5 }) });
  const used = make(); go(used, null); assert.deepEqual(go(used, 1), go(make(), 1)); assert.deepEqual(go(used, null), go(make(), null));
});

// Pumping a foil on flat water. The pilot keeps a rhythm with his legs and only sees, late, how fast and how high he is.
const pumper = ({ rate = 1.5, stroke = 0.4, time = 20, watch } = {}) => { const r = createRide({ kind: 'surffoil', gear: 'pump', ocean: flat() }); r.reset({ start: 'stand', speed: 4.6, depth: 0.35 }); let fast = 4.6, deep = 0.35, low = 0, i = 0; const e0 = energy(r), w0 = r.work.legs; for (; i < time * 120 && r.mode === 'stand' && low < 0.5; i++) { const s = Math.sin(2 * Math.PI * rate * i / 120); fast += (r.info.speed - fast) / 60; deep += ((r.info.foilDepth || 0.35) - deep) / 60; const c = stroke ? Math.min(0.5, Math.max(0, stroke + 0.5 * (4.6 - fast))) : 0; r.step(i / 120, 1 / 120, { crouch: 0.48 + c * s, fore: -0.2 - 2 * (deep - 0.42) }); low = r.clear > 0 ? 0 : low + 1 / 120; watch?.(r, energy(r) - e0, r.work.legs - w0); } return { r, time: i / 120, speed: fast, power: (r.work.legs - w0) / (i / 120) }; };
test('pumping: with a good rhythm of the legs he keeps flying on flat water, standing still or in a bad rhythm he comes down; all of it is paid for by his legs', () => {
  const good = pumper({ time: 60, watch: (r, gain, legs) => assert.ok(gain <= legs + 60, `${gain} J gained, ${legs} J from the legs`) }), still = pumper({ stroke: 0 }), slow = pumper({ rate: 0.7 }), quick = pumper({ rate: 2.6 });
  assert.equal(good.time, 60, `he came down after ${good.time} s`); assert.ok(good.speed > 3.5 && good.speed < 5, `${good.speed} m/s`); assert.ok(good.power > 100 && good.power < 280, `${good.power} W`); for (const [n, b] of [['still', still], ['slow', slow], ['quick', quick]]) assert.ok(b.time < 10, `${n}: ${b.time} s`);
});
