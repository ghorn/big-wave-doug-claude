// Laws every vehicle must keep, on made waters: still, streaming, tilted, one sine wave.
import { FEEL } from '../../src/ride/reflex.js'; import { Hull } from '../../src/ride/hull.js'; import { gearFor } from '../../src/ride/gear.js'; import test from 'node:test'; import assert from 'node:assert/strict'; import { createRide, neutral, REASONS } from '../../src/ride/index.js'; import { flat, slope, sine, steady } from '../../src/ride/synthetic.js'; import { ride, energy, gap, CRAFT, G } from './kit.mjs';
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
test('the thumb alone does not throw him: with full help every lean for two seconds, and weight forward or back for four, can be held on a slope; a full lean kept on turns him uphill until he stands still, and does not tip him', () => {
  for (const gear of ['short', 'gun', 'tow']) for (const speed of [7, 9, 11]) { for (const [intent, time] of [[{ roll: 1 }, 2], [{ roll: -1 }, 2], [{ roll: 0.5 }, 2], [{ fore: gear === 'tow' ? 0.5 : 0.7 }, 4], [{ fore: -0.7 }, 4]]) { const r = ride({ gear, ocean: slope({ angle: 0.35 }), at: { speed }, time, intent }); assert.equal(r.mode, 'stand', `${gear} at ${speed}: ${JSON.stringify(intent)} ${r.reason}`); }
    let stops = null; ride({ gear, ocean: slope({ angle: 0.35 }), at: { speed }, time: 12, intent: { roll: 1 }, watch: r => { if (stops === null && (r.U < 2 || r.mode !== 'stand')) stops = [r.mode, r.R[4], r.info.reason]; } }); assert.ok(stops && stops[0] === 'stand' && stops[1] > 0.5 /* a full lean asks for 37 degrees; past 60 the board has thrown him */, `${gear} at ${speed}, held on until the board carries him no longer: ${stops}`); } // what comes then, sinking or rolling over with a board that stands still, is his own doing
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
  const share = (L, G) => { const o = sine({ height: 0.03 * L, period: Math.sqrt(2 * Math.PI * L / 9.81) }); if (L < 10) o.size = 10; /* bumps on a big sea, not a small wave of its own */ let real = 0, felt = 0; for (const heading of [0.2, 0.6, 1]) ride({ gear: 'short', ocean: o, at: { heading, speed: 9 }, time: 1.5, intent: { assist: { G, B: 1, H: 1, S: 1 } }, watch: (r, t) => { if (t < 0.1) return; const q = o.surface(r.X[0], r.X[1], r.X[2], r.sampledAt, null, {}); real += q.y ** 2; felt += (q.y + r.lifted) ** 2; } }); return Math.sqrt(felt / real); };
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

test('the help leaves a small wave its face: of waves 10 to 100 m long, full help takes less than a twentieth of the height', () => {
  for (const period of [2.5, 3, 4, 8]) { const height = 0.078 * period * period, ocean = sine({ height, period }), r = createRide({ kind: 'surf', gear: 'longboard', ocean }); r.reset({ x: 0, z: 0, heading: 0, speed: ocean.speed, start: 'stand', t: 0 }); let most = 0, n = 0;
    for (; n < 60 && r.mode === 'stand'; n++) { r.step(n / 60, 1 / 60, { crouch: 0.4, assist: { G: 1 } }); most = Math.max(most, Math.abs(r.lifted)); } assert.ok(n === 60 && most < 0.05 * height, `period ${period} s, height ${height}: ${most} m taken away`); }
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
test('a little thumb held takes him along the wave and he stays on its front; a full one held turns him further along it and up it, and does not tip him', () => {
  const none = wall(0, 10), a = wall(0.15, 10), b = wall(-0.15, 10), c = wall(1, 10); for (const q of [none, a, b]) { assert.equal(q.r.mode, 'stand', q.r.info.reason); assert.ok(q.far.every(v => v > 0 && v < 0.5), 'he stays on the front'); }
  assert.ok(a.r.X[2] > none.r.X[2] + 5, `${none.r.X[2]} ${a.r.X[2]} m`); assert.ok(Math.abs(a.r.X[2] + b.r.X[2]) < 0.5, 'the same to both sides'); if (c.r.mode === 'stand') assert.ok(c.r.X[2] > a.r.X[2] && c.far.at(-1) < a.far.at(-1) - 0.02, `${c.r.X[2]} ${a.r.X[2]} m, ${c.far.at(-1)} ${a.far.at(-1)}`); else assert.ok(['slow', 'swept'].includes(c.r.info.reason), c.r.info.reason); /* he rides on near the crest, or stalls, is overrun or stops: which does not matter */
});
test('a full thumb for a second, then let go: he goes along the wave, the same to both sides, and stays with it; half a thumb takes him less far in that second', () => {
  const press = (l, time) => { const o = sine({ height: 10, period: 7.5 }); return { o, r: ride({ gear: 'tow', ocean: o, time, at: { x: o.length / 4, speed: o.speed * 1.02, start: 'stand' }, intent: t => ({ line: t < 1 ? l : 0 }) }) }; }, a = press(1, 12), b = press(-1, 12), none = press(0, 12); for (const { o, r } of [a, b]) { assert.equal(r.mode, 'stand', r.info.reason); assert.ok(Math.abs((r.X[0] - o.speed * 12) / o.length) < 0.5, 'still with the wave'); }
  assert.ok(a.r.X[2] > none.r.X[2] + 10 && Math.abs(a.r.X[2] + b.r.X[2]) < 0.5, `${a.r.X[2]} ${b.r.X[2]} m`); assert.ok(press(1, 1.5).r.X[2] > press(0.5, 1.5).r.X[2] + 0.2);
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
const pumper = ({ rate = 1.6 /* the rhythm that carries him is narrow: 1.56 to 1.66; while his legs took each wish in one jerk, 1.44 to 1.6 */, stroke = 0.4, time = 20, watch } = {}) => { const r = createRide({ kind: 'surffoil', gear: 'pump', ocean: flat() }); r.reset({ start: 'stand', speed: 4.6, depth: 0.35 }); let fast = 4.6, deep = 0.35, low = 0, i = 0; const e0 = energy(r), w0 = r.work.legs; for (; i < time * 120 && r.mode === 'stand' && low < 0.5; i++) { const s = Math.sin(2 * Math.PI * rate * i / 120); fast += (r.info.speed - fast) / 60; deep += ((r.info.foilDepth || 0.35) - deep) / 60; const c = stroke ? Math.min(0.5, Math.max(0, stroke + 0.5 * (4.6 - fast))) : 0; r.step(i / 120, 1 / 120, { crouch: 0.48 + c * s, fore: -0.2 - 2 * (deep - 0.42) }); low = r.clear > 0 ? 0 : low + 1 / 120; watch?.(r, energy(r) - e0, r.work.legs - w0); } return { r, time: i / 120, speed: fast, power: (r.work.legs - w0) / (i / 120) }; };
test('pumping: with a good rhythm of the legs he keeps flying on flat water, standing still or in a bad rhythm he comes down; all of it is paid for by his legs', () => {
  const good = pumper({ time: 60, watch: (r, gain, legs) => assert.ok(gain <= legs + 60, `${gain} J gained, ${legs} J from the legs`) }), still = pumper({ stroke: 0 }), slow = pumper({ rate: 0.7 }), quick = pumper({ rate: 2.6 });
  assert.equal(good.time, 60, `he came down after ${good.time} s`); assert.ok(good.speed > 3.5 && good.speed < 5, `${good.speed} m/s`); assert.ok(good.power > 100 && good.power < 280, `${good.power} W`); for (const [n, b] of [['still', still], ['slow', slow], ['quick', quick]]) assert.ok(b.time < 10, `${n}: ${b.time} s`);
});

// Published: CFD of a 1.904 m surfboard with fins at 6 m/s (D'Ambrosio 2020, Figures 3 and 4, half a board): height of the nose over the water, angle of its chord in degrees, lift, drag.
test('lift and drag of a planing board lie near those of a published CFD study in the same poses', () => {
  const b = { ...gearFor('surf', 'short').board, length: 1.904 }, chord = Math.atan((b.nose - b.tail) / b.length); let L = 0, D = 0, n = 0;
  for (const [h, a, lift, drag] of [[0.04, 6, 325, 63], [0.04, 8, 465, 95], [0.08, 6, 250, 45], [0.08, 8, 405, 78], [0.08, 10, 560, 122], [0.12, 8, 340, 60], [0.12, 10, 498, 104], [0.12, 12, 665, 159], [0.2, 10, 340, 62], [0.2, 12, 515, 112]]) {
    const p = a * Math.PI / 180 - chord, s = Math.sin(p), c = Math.cos(p), low = h - b.length / 2 * s - (b.nose + 0.015) * c, hull = new Hull(b, [0, 0, 0]), F = [0, 0, 0]; hull.last.fill(-1);
    hull.apply({ vb: [6 * c, -6 * s, 0], wb: [0, 0, 0], geff: 9.81, pu: new Float64Array(6), plane(i, j, S) { S[0] = s; S[1] = c; S[2] = 0; S[3] = -low; }, push(x, y, z, u, v) { F[0] += u; F[1] += v; }, press(x, y, z, u, v, w, f) { F[0] += f * u; F[1] += f * v; } }, 1, 700); L += (F[0] * s + F[1] * c) / 2 / lift; D += (F[1] * s - F[0] * c) / 2 / drag; n++;
  } assert.ok(L / n > 0.8 && L / n < 1.1, `lift ${L / n} of theirs`); assert.ok(D / n > 0.9 && D / n < 1.35, `drag ${D / n} of theirs`);
});

// How soon he answers the thumb: 0.7 of it after a second on an even slope, against the same ride without. The limits come from the board: with his feet no further off the middle than they reach, the best possible rider needs 0.35 to 0.4 s for 63 % of the lean, because the board must first be steered out from under him.
test('body and board answer the thumb within half a second, on a foil within 0.8 s, and full thumb throws nobody', () => {
  for (const [kind, gear, speed, slow] of [['surf', 'short', 7, 0.5], ['surf', 'short', 10.6, 0.5], ['surf', 'gun', 13, 0.5], ['surf', 'tow', 15, 0.5], ['surffoil', 'freeride', 9, 0.8]]) for (const amp of [0.7, 1]) {
    const go = a => { const r = createRide({ kind, gear, ocean: kind === 'surf' ? slope({ angle: 0.35 }) : flat() }), o = []; r.reset({ start: 'stand', speed, heading: 0 }); for (let i = 0; i < 180; i++) { r.step(i / 60, 1 / 60, { roll: i >= 60 ? a : 0, crouch: 0.4 }); if (i >= 60) { const p = r.pose({}); o.push([Math.asin(-r.R[5]), Math.atan2((p.rider.com[2] - r.X[2]) * r.T.f[0] - (p.rider.com[0] - r.X[0]) * r.T.f[2], p.rider.com[1] - r.X[1])]); } } assert.equal(r.mode, 'stand', `${gear} at ${speed} m/s, thumb ${amp}: ${r.info.reason}`); return o; }, a = go(amp), b = go(0), at = (n, share) => { const y = a.slice(0, 90).map((v, i) => v[n] - b[i][n]), top = Math.max(...y); return y.findIndex(v => v > share * top) / 60; };
    const body = at(1, 0.63), board = at(0, 0.63), first = at(1, 0.1); assert.ok(first < 0.2 && body < slow && board < slow, `${gear} at ${speed} m/s, thumb ${amp}: body moves after ${first} s, 63 % after ${body} s, board ${board} s`);
  }
});

test('a push to the side on a foil dies away: each swing is less than half the one before', () => {
  for (const gear of ['fast', 'swift', 'easy']) { const r = createRide({ kind: 'surffoil', gear, ocean: slope({ angle: 0.1 }) }), roll = () => Math.atan2(-r.R[5], r.R[4]); r.reset({ start: 'stand', speed: 8.4 }); let t = 0; const go = () => { r.step(t, 1 / 60, { assist: { G: 1, B: 1, H: 1, S: 0.6 } }); t += 1 / 60; };
    for (let i = 0; i < 420; i++) go(); const rest = roll(), s = [], peaks = []; r.W[0] += 0.15; for (let i = 0; i < 300; i++) { go(); s.push(roll() - rest); } for (let i = 5; i < s.length - 1; i++) if ((s[i] - s[i - 1]) * (s[i + 1] - s[i]) <= 0) peaks.push(Math.abs(s[i])); assert.equal(r.mode, 'stand'); assert.ok(peaks[0] > 0.003 && peaks[1] < peaks[0] / 2, `${gear}: ${peaks.slice(0, 3).map(v => (v * 57.3).toFixed(2))} deg`); }
});

test('he braces for a bend that he can see: his legs fold less than with his eyes shut, and he cannot push more than legs can', () => {
  const face = (a, b, D, eyes) => { const g0 = -Math.tan(a), g1 = -Math.tan(b), at = x => { const q = Math.min(1, Math.max(0, (x - 30) / D)); return [x < 30 ? g0 * x : x < 30 + D ? g0 * x + (g1 - g0) * (x - 30) ** 2 / 2 / D : g0 * 30 + (g0 + g1) / 2 * D + g1 * (x - 30 - D), g0 + (g1 - g0) * q]; };
    return { surface(x, y, z, t, hint, o) { let X = x, s = at(X); for (let i = 0; i < 5; i++) { X += ((y - s[0]) - (x - X) * s[1]) * s[1] / (1 + s[1] ** 2); s = at(X); } const n = 1 / Math.hypot(1, s[1]); o.nx = -s[1] * n; o.ny = n; o.nz = 0; o.x = X; o.y = s[0]; o.z = z; o.d = (x - X) * o.nx + (y - s[0]) * n; o.u = o.v = o.w = o.ax = o.ay = o.az = o.air = o.rough = 0; return o; }, water(x, y, z, t, o) { const s = at(x); o.d = (y - s[0]) / Math.hypot(1, s[1]); o.wet = o.d < 0; o.u = o.v = o.w = o.air = 0; return o; }, bed: () => -1e4, ...eyes ? { height: x => at(x)[0], size: 10 } : {} }; };
  const go = eyes => { const r = createRide({ kind: 'surf', gear: 'tow7', ocean: face(0.5, 0.1, 4, eyes) }); let least = 9, most = 0, brace = 0; r.reset({ start: 'stand', heading: 0.7, speed: 13 }); for (let i = 0; i < 360; i++) { r.step(i / 60, 1 / 60, { look: 0.7, assist: { G: 1, B: 1, H: 1, S: 0.6 } }); least = Math.min(least, r.legLen); most = Math.max(most, r.lastN / r.mr / 9.81); brace = Math.max(brace, r.info.brace); } return { least, most, brace, mode: r.mode }; }, blind = go(false), sees = go(true);
  assert.equal(blind.brace, 0); assert.ok(sees.brace > 0.1 && sees.brace < 1.6, `shown ${sees.brace}`); assert.equal(sees.mode, 'stand'); assert.ok(sees.least > blind.least + 0.05, `shortest leg ${sees.least} m seeing, ${blind.least} m blind`); assert.ok(sees.most < 3.2, `${sees.most} weights`);
});

test('rider and board give each other equal and opposite push and turning: what the feet do to the board is taken from his own swing, sub-step by sub-step', () => {
  const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(...a), W = (R, v) => [0, 1, 2].map(i => R[3 * i] * v[0] + R[3 * i + 1] * v[1] + R[3 * i + 2] * v[2]);
  const r = createRide({ kind: 'surf', gear: 'semigun', ocean: sine({ height: 0.3, period: 2 }), air: steady(), stance: 1 });
  // his body: a leg and trunk that swing about his middle (4 kg m2 at a leg of 0.81 m, less when folded), a trunk bent at the hips (6), a twist (1.5)
  const body = () => { const Q = W(r.R, [r.footX() + r.shift, r.deck, 0]), d = [0, 1, 2].map(i => r.Xr[i] - r.X[i] - Q[i]), l = len(d), f = [...r.T.f]; return { e: d.map(v => v / l), J: 4 * (0.4 + 0.6 * l / 0.81), sp: [...r.spin.w], f, s: [-f[2], 0, f[0]] }; };
  const sub = r.sub.bind(r), push = [], turn = [], size = []; let old = null;
  r.sub = I => { const b0 = body(), arm = r.Xr.map((v, i) => v - r.X[i]), R0 = [...r.R], h = r.h; sub(I); if (r.mode !== 'stand' || !r.N) { old = null; return; }
    const F = W(R0, r.T.feet.slice(0, 3)), M = W(R0, r.T.feet.slice(3, 6)), P = [...r.T.R], b1 = body(); push.push(len(F.map((v, i) => v + P[i]))); b1.w = cr(b1.e, b1.e.map((v, i) => (v - b0.e[i]) / h));
    if (old) { b0.w = old.w; const H = b => [0, 1, 2].map(i => b.J * b.w[i] + 6 * (b.f[i] * b.sp[0] - b.s[i] * b.sp[2]) - 1.5 * b.e[i] * b.sp[1]), H0 = H(b0), H1 = H(b1), L = cr(arm, P); turn.push(len(M.map((v, i) => v + L[i] + (H1[i] - H0[i]) / h - r.T.Mo[i]))); size.push(len(M)); } old = b1; };
  for (let n = 0; n < 24; n++) { // a board knocked round in every way: the terms that go with its spin are small on calm water
    r.reset({ x: 0, y: 0, z: 0, heading: 0.3, speed: 10, start: 'stand' }); old = null; for (let i = 0; i < 24; i++) { if (i === 12) { r.W[0] += 2 * Math.sin(n * 2.4); r.W[1] += 2 * Math.sin(n * 1.7 + 1); r.W[2] += 2 * Math.sin(n * 3.1 + 2); } r.step(i / 60, 1 / 60, { roll: 0.6 * Math.sin(n), fore: 0.7 * Math.sin(n * 2), crouch: i < 12 ? 0.1 : 0.7, twist: 0, hip: 0, look: null, sheet: 0, action: 0, assist: { G: 1, B: 1, H: 1, S: 0.6 } }); }
  }
  const mid = a => a.sort((x, y) => x - y)[a.length >> 1]; assert.ok(push.length > 400, `only ${push.length} sub-steps`); assert.ok(Math.max(...push) < 1e-6, `push ${Math.max(...push)} N`);
  const a = mid(turn), b = mid(size); assert.ok(a < 0.001 * b /* 0.005 until his trunk kept its swing in the world, his twist went about the leg and his moving feet were carried round with the board; 0.0004 with that */, `turning: ${a.toFixed(2)} of ${b.toFixed(0)} N m comes from nowhere`);
});
test('his reflexes are his own: with no help he still runs straight for ten seconds on smooth water that falls away, and with a fifth of them he does not', () => {
  const go = assist => ride({ gear: 'gun', ocean: slope({ angle: 0.35 }), at: { speed: 9 }, time: 10, intent: () => ({ assist }) }), whole = go({ G: 0, B: 0, H: 0, S: 0 }), fifth = go({ G: 0, B: 0, H: 0, S: 0, R: 0.2 }); assert.equal(whole.mode, 'stand', whole.reason); assert.notEqual(fifth.mode, 'stand', 'the share asked for counts');
});
test('what he learns on level water is the same before turns and before slopes: the foil starts clean each time', () => {
  for (const [kind, gear] of [['wing', 'freeride'], ['wing', 'fast'], ['wing', 'easy'], ['surffoil', 'freeride'], ['surffoil', 'fast']]) {
    const t = createRide({ kind, gear, ocean: flat(), air: steady() }).table;
    for (const [name, a] of [['standing', t], ['kneeling', t.low || []]]) a.forEach((e, i) => { const q = a.cross[i]; for (let c = 0; c < FEEL; c++) assert.ok(Math.abs(e.at[0][c] - q.at[0][c]) < 0.01, `${kind} ${gear} ${name} at ${e.U.toFixed(1)} m/s, feeling ${c}: ${e.at[0][c].toFixed(3)} and ${q.at[0][c].toFixed(3)}`); });
  }
});
test('the help he had lying down is over as he stands: his own setting from the first step, and the edge he asks for makes no jump', () => {
  for (const asks of ['bite', 'press', 'accel']) { const r = createRide({ kind: 'surf', gear: 'gun9', ocean: slope({ angle: 16 * Math.PI / 180 }) }); r.reset({ start: 'prone', speed: 8, heading: 0 }); let was = null, most = 0, first = null;
    for (let i = 0; i < 400; i++) { const lies = i < 60; const w = r.gets; r.step(i / 120, 1 / 120, { action: lies ? 0 : 2, line: lies ? 0 : 0.6, roll: 0, asks, assist: { G: w, B: w, H: w, S: w } }); if (r.mode === 'stand') { first ??= r.wise; const e = r.edge * 180 / Math.PI; if (was !== null) most = Math.max(most, Math.abs(e - was)); was = e; if (i > 300) break; } }
    assert.ok(first !== null, 'he stands up'); assert.ok(first < 0.05, `${asks}: help left ${first}`); assert.ok(most < 2, `${asks}: ${most} degrees in one step`); }
});
test('the edge a rail is given follows the trim as he feels it, not every ripple', async () => {
  const { givenOf } = await import('../../src/ride/rider.js'), r = createRide({ kind: 'surf', gear: 'gun9', ocean: sine({ height: 0.12, period: 1.3 }) }); r.reset({ start: 'stand', speed: 10, heading: 0.6 }); let was = null, fine = 0, rough = 0, n = 0;
  for (let i = 0; i < 240 && r.mode === 'stand'; i++) { r.step(i / 60, 1 / 60, { line: 0.5, roll: 0, asks: 'bite', waits: true, action: 0, assist: { G: 0, B: 0, H: 0, S: 0 } }); if (i < 20) continue; const pull = Math.sign(r.edge) * 0.08, now = [givenOf(r.edge, pull, r.trimF), givenOf(r.edge, pull, Math.asin(r.sheet[0]))]; if (was) { fine += (now[0] - was[0]) ** 2; rough += (now[1] - was[1]) ** 2; n++; } was = now; }
  assert.ok(n > 60, `${n} pictures`); assert.ok(fine < 0.25 * rough, `${Math.sqrt(fine / n)} against ${Math.sqrt(rough / n)} rad`);
});
// The wish of the player comes 120 times a second, the ride runs 480 steps
test('a rider who bends and stretches his legs presses smoothly: no kick on the board each time his wish comes', () => {
  const r = createRide({ kind: 'surf', gear: 'short', ocean: slope({ angle: 0.35 }) }), N = [], sub = r.sub.bind(r); r.reset({ start: 'stand', speed: 8, heading: 0.9 }); r.sub = I => { sub(I); N.push(r.N / (r.mr * 9.81)); };
  for (let i = 0; i < 360; i++) r.step(i / 120, 1 / 120, { roll: 0, crouch: 0.4 + 0.3 * Math.sin(2 * Math.PI * 1.5 * i / 120) });
  assert.equal(r.mode, 'stand'); let most = 0; const n = N.slice(480); for (let i = 1; i < n.length; i++) most = Math.max(most, Math.abs(n[i] - n[i - 1])); assert.ok(most < 0.3, `from one step to the next his push jumps by ${most.toFixed(2)} weights`); assert.ok(Math.max(...n) - Math.min(...n) > 0.6, 'and he does press harder and lighter');
});
test('how much he is still getting onto the wave is seen from him, by no clock: whole on the rope and lying, less as he straightens up, none on his feet', () => {
  const r = createRide({ kind: 'surf', gear: 'gun9', ocean: slope({ angle: 16 * Math.PI / 180 }) }); r.reset({ start: 'prone', speed: 8, heading: 0 }); let was = 1, seen = 0;
  for (let i = 0; i < 300 && r.mode !== 'stand'; i++) { r.step(i / 120, 1 / 120, { action: i < 60 ? 0 : 2, line: 0, roll: 0, assist: { G: 1, B: 1, H: 1, S: 1 } }); const g = r.gets; if (r.mode === 'prone') assert.equal(g, 1); assert.ok(g <= was + 1e-9 && was - g < 0.1, `${was} to ${g}`); if (g > 0.1 && g < 0.9) seen++; was = g; } assert.ok(seen > 10); assert.ok(r.mode === 'stand' && r.gets < 0.02, `${r.gets} left`);
  const w = createRide({ kind: 'surf', gear: 'gun9', ocean: slope({ angle: 16 * Math.PI / 180 }) }); w.reset({ start: 'tow', speed: 12, heading: 0 }); assert.equal(w.gets, 1); let last = 1, after = 0; for (let i = 0; i < 360; i++) { w.step(i / 120, 1 / 120, { action: i > 60 && i < 70 ? 1 : 0, line: 0, roll: 0, assist: { G: 1, B: 1, H: 1, S: 1 } }); const g = w.gets; if (w.tow) assert.equal(g, 1); else { after++; assert.ok(g <= last + 1e-9 && last - g < 0.05, `${last} to ${g}`); } last = g; } assert.ok(after > 100 && last === 0, `${after} ${last}`);
});
test('a board too slow to carry him sinks, and the ride is over once the water stands at his knees, sooner with a small board; quick again before that he rides on', () => {
  const end = gear => { const r = createRide({ kind: 'surf', gear, ocean: flat() }); r.reset({ heading: 0, speed: 6, start: 'stand' }); let slow = 0, i = 0; for (; i < 1200 && r.mode === 'stand'; i++) { r.step(i / 60, 1 / 60, {}); if (r.U < 2 && r.mode === 'stand') slow++; } assert.equal(r.info.reason, 'slow', gear); return slow / 60; }, short = end('short'), long = end('longboard'); assert.ok(short > 0.4 && long > 1.3 * short, `${short} ${long} s`);
  const r = createRide({ kind: 'surf', gear: 'longboard', ocean: flat() }); r.reset({ heading: 0, speed: 6, start: 'stand' }); let slow = 0, i = 0; for (; i < 1200 && slow < 60; i++) { r.step(i / 60, 1 / 60, {}); if (r.U < 2) slow++; } assert.equal(r.mode, 'stand', 'a second under 2 m/s with dry knees is no end');
});
