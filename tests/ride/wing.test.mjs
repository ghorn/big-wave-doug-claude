// The wing: its pull, and the owner's key case, in a wind too light to get up a gust and a pump lift him, and he can stay up for a while. No figure here is a target for tuning; only the order is asserted.
import { createRide } from '../../src/ride/index.js'; import { flat } from '../../src/ride/synthetic.js'; import { wingForce, polar } from '../../src/ride/wing.js'; import { AIR } from '../../src/ride/math.js'; import test from 'node:test'; import assert from 'node:assert/strict'; import { gust, slope, steady } from '../../src/ride/synthetic.js'; import { ride } from './kit.mjs';
const flying = r => r.foil.lift > 0.85 * r.weight && r.hull.wetted < 0.02;
// He kneels, stands up, sheets in, and bobs at 1.5 Hz until he flies. Nothing in the pilot knows about the gust.
function rise(air, pump, time = 36) { const s = { up: 0, late: 0, first: time }; ride({ kind: 'wing', gear: 'freeride', air, time, at: { start: 'kneel', speed: 0, heading: 0.4 }, intent: (t, r) => ({ look: 0.4, sheet: Math.min(1, t * 0.2), wingTilt: s.up > 1 ? 0 : -0.4, crouch: 0.35 + (t > 10 && s.up < 1 ? pump * Math.sin(3 * Math.PI * t) : 0), action: t > 5 && r.mode === 'kneel' ? 2 : 0 }), watch: (r, t) => { if (r.mode === 'stand' && flying(r)) { s.first = Math.min(s.first, t); s.up += 1 / 60; if (t > 25.5) s.late += 1 / 60; } } }); return s; }

// One run hangs on a few cm of a bump, so each case is the mean over nine gusts.
function gusts(pump) { const m = { up: 0, late: 0, first: 0 }; for (const w of [5.8, 6, 6.2]) for (const g of [8, 8.25, 8.5]) { const r = rise(gust([0, 0, w], [0, 0, g], 12, 12, 1), pump); m.up += r.up / 9; m.late += r.late / 9; m.first += r.first / 9; } return m; }
const pumped = gusts(0.25);

test('borderline wind: no flight without the gust; with it and a pump he flies, and still flies after it has gone', () => {
  for (const w of [5.8, 6, 6.2]) assert.equal(rise(steady(0, 0, w), 0.25).up, 0, `steady ${w} m/s, pumping`); assert.ok(pumped.up > 3, `with the gust ${pumped.up} s`); assert.ok(pumped.late > 1, `after the gust ${pumped.late} s`);
});
// Helped, the flaps carry him about as long either way: what the pump gives is the lift-off.
test('pumping lifts him sooner in a gust, and strong wind needs none', () => {
  const still = gusts(0); assert.ok(pumped.first < still.first - 0.8, `off at ${pumped.first} s pumping, at ${still.first} s without`); assert.ok(rise(steady(0, 0, 9), 0, 25).up > 5);
});
test('an open wing lets go, also when the air climbs or he drops; and info.tack tells the side of the wind', () => {
  const peak = (air, sheet) => { let m = 0; const r = ride({ kind: 'wing', gear: 'fast', air: (x, y, z, t, o = [0, 0, 0]) => { o[0] = air[0]; o[1] = air[1]; o[2] = air[2]; return o; }, at: { start: 'stand', speed: 12, heading: 0 }, time: 0.5, intent: { sheet }, watch: r => { m = Math.max(m, Math.hypot(...r.wing.F)); } }); return [m, r.info.tack, r.wing.area]; };
  for (const z of [9, -9]) for (const up of [0, 6]) { const [F, tack, area] = peak([0, up, z], 0), full = 0.5 * 1.2 * (12 ** 2 + 81 + up * up) * area; assert.ok(F < 0.2 * full, `open wing, air rising ${up} m/s: ${F} N of ${full}`); assert.equal(tack, -Math.sign(z)); }
});
test('the pull grows with the square of the wind, and an open wing gives little', () => {
  const pull = (w, sheet) => { let s = 0, n = 0; ride({ kind: 'wing', gear: 'freeride', air: steady(0, 0, w), at: { start: 'kneel', speed: 0 }, time: 2, intent: { sheet }, watch: (r, t) => { if (t > 1) { s += Math.hypot(...r.wing.F); n++; } } }); return s / n; }, a = pull(4, 1), b = pull(6, 1); assert.ok(b / a > 1.6 && b / a < 2.8, `ratio ${b / a}`); assert.ok(pull(6, 0) < 0.4 * b);
});

test('flying fast he can draw in the wing on either tack: he leans against it, eases it when it drags him, and keeps its pull', () => {
  for (const gear of ['fast', 'freeride']) for (const angle of [0, 0.2]) for (const speed of [10, 14]) for (const tack of [1, -1]) { let pull = 0, n = 0; const r = ride({ kind: 'wing', gear, ocean: slope({ angle }), air: steady(0, 0, 8.5 * tack), time: 6, at: { start: 'stand', speed, heading: 0.4 }, intent: t => ({ look: 0.4, sheet: Math.min(0.75, t * 0.5), crouch: 0.35 }), watch: (r, t) => { if (t > 3) { pull += Math.hypot(...r.wing.F); n++; } } }), name = `${gear}, slope ${angle}, ${speed} m/s, wind ${tack}`; assert.equal(r.mode, 'stand', `${name}: ${r.info.reason} after ${r.lasted}`); assert.ok(pull / n > 30, `${name}: pull ${pull / n} N`); }
});

test('in enough wind the big board always comes up: he never stays stuck with its nose in the water', () => {
  for (let w = 8.5; w <= 10.5; w += 0.25) { let up = 0; const r = ride({ kind: 'wing', gear: 'easy', air: steady(0, 0, w), time: 16, at: { start: 'kneel', speed: 0, heading: 0.4 }, intent: (t, r) => ({ look: 0.4, sheet: Math.min(1, t * 0.2), wingTilt: up > 1 ? 0 : -0.4, crouch: 0.35, action: t > 5 && r.mode === 'kneel' ? 2 : 0 }), watch: r => { if (r.mode === 'stand' && flying(r)) up += 1 / 60; } }); assert.ok(up > 3 && r.mode === 'stand', `${w} m/s: flies ${up} s, ${r.info.reason}`); }
});

test('flying with the wing he holds the course he is asked for, with the wind ahead of the side, square to it or from behind, on both tacks', () => {
  for (const gear of ['easy', 'freeride']) for (const off of [75, 90, 120]) for (const side of [1, -1]) { const h = 0.7, d = h + Math.PI - side * off * Math.PI / 180, w = 10; let sum = 0, n = 0; const r = ride({ kind: 'wing', gear, air: steady(w * Math.cos(d), 0, w * Math.sin(d)), time: 30, at: { heading: h, speed: 8 }, intent: t => ({ look: h, sheet: Math.min(0.8, t / 2), crouch: 0.35 }), watch: (r, t) => { if (t > 15) { sum += r.info.heading - h; n++; } } }); assert.equal(r.mode, 'stand', `${gear} ${off}: ${r.info.reason}`); assert.ok(Math.abs(sum / n) < 0.37 /* 19.0 deg (freeride, wind 75 deg off) until patch 39 gave his body the counter-turn of his feet, 20.1 since; 12 deg until patch 37: the old brace against the side pull had the wrong sign and helped by chance, and the wing now travels less far */, `${gear}, wind ${off} deg off, side ${side}: on average ${(sum / n * 57.3).toFixed(0)} deg off his course`); }
});

test('asked to sail too close to the wind he goes as high as he can, stays up and mostly flies', () => {
  for (const gear of ['easy', 'freeride']) for (const w of [8, 10]) { const h = 0.7, d = h + Math.PI - 45 * Math.PI / 180; let up = 0; const r = ride({ kind: 'wing', gear, air: steady(w * Math.cos(d), 0, w * Math.sin(d)), time: 20, at: { heading: h, speed: 8 }, intent: t => ({ look: h, sheet: Math.min(0.8, t / 2), crouch: 0.35 }), watch: (r, t) => { if (t > 10 && flying(r)) up += 1 / 60; } }); assert.equal(r.mode, 'stand', `${gear} ${w}: ${r.info.reason}`); assert.ok(up > 5, `${gear} ${w} m/s: flies ${up} of the last 10 s`); const true0 = Math.abs(Math.atan2(Math.sin(d - r.info.heading), Math.cos(d - r.info.heading))); const slow = gear === 'freeride' && w === 8; /* little speed in hand there: he keeps it and stays further off */ assert.ok(Math.PI - true0 < (slow ? 1.96 : 1.75), `${gear} ${w} m/s: ${((Math.PI - true0) * 57.3).toFixed(0)} deg from the wind`); }
});
test('floating, he keeps the course he has as well as the same course asked for', () => {
  const miss = (heading, asked) => { let e = 0, n = 0; ride({ kind: 'wing', gear: 'easy', air: steady(7, 0, 0), at: { start: 'kneel', speed: 0, heading }, time: 12, intent: t => ({ look: asked ? heading : null, sheet: Math.min(0.6, t * 0.3) }), watch: r => { e += Math.abs(r.info.heading - heading); n++; } }); return e / n; };
  for (const heading of [1, 1.4, -1.2]) assert.ok(miss(heading, false) < miss(heading, true) + 0.03, `course ${heading}: ${miss(heading, false)} against ${miss(heading, true)} rad`);
});
test('on the wide board he can lean against a hard sideways pull while it floats: his feet press as far out as on a surfboard, for its width', () => {
  for (const side of [1, -1]) { const r = ride({ kind: 'wing', gear: 'easy', air: steady(0.01, 0, 0), at: { start: 'stand', speed: 1.5 }, time: 8, intent: (t, r) => { r.ext[2] = t > 2 && t < 3 ? 145 * side : 0; return { sheet: 0 }; } }); assert.equal(r.mode, 'stand', `pull ${145 * side} N for a second: ${r.info.reason}`); assert.ok(Math.abs(r.side / r.gear.board.beam - 0.3) < 1e-9); }
});

test('a beating wing: slow changes meet the still polar; beaten past the stall it lifts more, on the mean by what was measured, and below the stall it does not', () => {
  const C = 1.6, U = 8, f = 1.2, half = 0.2, run = (mean, beat) => { const air = { chord: C, mean: null, beat: 0, edge: 0 }, F = [0, 0, 0], h = 1 / 480; let L = 0, n = 0; for (let i = 0; i < 480 * 12; i++) { const p = 2 * Math.PI * f * i * h, a = mean + beat * Math.sin(p); air.edge = 0.9 * C * beat * 2 * Math.PI * f * Math.cos(p); wingForce(6, [Math.cos(a), 0, Math.sin(a)], [-Math.sin(a), 0, Math.cos(a)], [-U, 0, 0], F, air, h); if (i > 480 * 7) { L += F[2] / (0.5 * AIR * U * U * 6); n++; } } return { L: Math.abs(L / n), sweep: Math.sqrt(air.beat) / 2.22 }; };
  for (const a of [0.1, 0.2, 0.35, 0.5]) assert.ok(Math.abs(run(a, 0).L - Math.abs(polar(a)[0])) < 0.02, `still at ${a}`);
  const s = run(0.42, 0), b = run(0.42, half), st = 1.8 * C * half * f / U; assert.ok(Math.abs(b.sweep - st) < 0.12 * st, `Strouhal number ${b.sweep}, ${st} by hand`); const gain = b.L / s.L; assert.ok(gain > 1.12 && gain < 1.05 + 2.45 * st, `${gain} at ${st}`); const low = run(0.15, half).L / run(0.15, 0).L; assert.ok(low > 0.9 && low < 1.05, `below the stall ${low}`);
});
test('pumping the wing lifts him off in a wind in which the still wing never does', () => {
  const start = (gear, w, pumps) => { let up = 0, best = 0; ride({ kind: 'wing', gear, air: steady(0, 0, w), time: 35, at: { start: 'stand', speed: 0.5, heading: 0.4 }, intent: t => ({ look: 0.4, wingTilt: -0.4, crouch: 0.3, sheet: pumps ? t < 4 ? 0.6 : 0.65 + 0.35 * Math.sin(3 * Math.PI * t) : 1, assist: { B: 0.6, G: 0.6, H: 0.6, S: 0.6 } }), watch: r => { up = flying(r) ? up + 1 / 60 : 0; best = Math.max(best, up); } }); return best; };
  for (const [gear, w] of [['easy', 6.6], ['freeride', 7.5]] /* pumped he rises from 7.4 on, still from 7.8 */) { assert.ok(start(gear, w, false) < 1, `${gear} still`); assert.ok(start(gear, w, true) > 2, `${gear} pumped`); }
});

test('on a board that floats him he stands nearly level, on one that sinks under him with the nose up', () => {
  for (const [gear, level] of [['school', true], ['easy', true], ['freeride', false], ['fast', false]]) for (const e of createRide({ kind: 'wing', gear, ocean: flat(), air: steady(0, 0, 8) }).table.slice(1, 5)) assert.ok(level ? e.pitch > 0 && e.pitch < 0.08 : e.pitch > 0.1, `${gear} ${e.U}: ${e.pitch}`);
});
test('floating slowly in a light wind he stays on his feet, on longer and wider boards too', () => {
  for (const board of [{}, { length: 1.98, beam: 0.81, thick: 0.14, mass: 10 }, { length: 2.1, beam: 0.8, mass: 12 }, { length: 2.1 }]) { const r = ride({ kind: 'wing', gear: { board }, air: steady(0, 0, 5), time: 15, at: { start: 'stand', speed: 1.5, heading: 0.4 }, intent: () => ({ look: 0.4, sheet: 0.6, crouch: 0.3, assist: { B: 0.6, G: 0.6, H: 0.6, S: 0.6 } }) }); assert.equal(r.mode, 'stand', JSON.stringify(board) + r.info.reason); }
});

test('when the wind changes sides he carries the wing over his head: it never jumps, and in a weak wind from behind it does not whirl', () => {
  const D = 180 / Math.PI, gust = (x, y, z, t, o = [0, 0, 0]) => { o[0] = 9 * (1 + 0.15 * Math.sin(1.3 * t)); o[1] = 0; o[2] = 9 * (0.12 * Math.sin(0.9 * t + 1) + 0.1 * Math.sin(2.3 * t)); return o; }; let sides = 0, high = 0;
  for (const gear of ['easy', 'freeride']) for (const look of [t => t < 4 ? 1.3 : Math.max(-1.3, 1.3 - (t - 4) * 0.8), () => 0]) { let was = null, tack = 0; ride({ kind: 'wing', gear, air: gust, time: 12, at: { start: 'stand', heading: look(0), speed: 6.5 }, intent: t => ({ look: look(t), sheet: 0.6, crouch: 0.35 }), watch: r => {
    if (r.mode !== 'stand') { was = null; return; } const w = r.pose({}).wing, up = 1 - 2 * (w.q[0] ** 2 + w.q[2] ** 2); if (was) { const c = Math.abs(was[0] * w.q[0] + was[1] * w.q[1] + was[2] * w.q[2] + was[3] * w.q[3]), a = 2 * Math.acos(Math.min(1, c)) * D; assert.ok(a < 12, `${gear}: ${a.toFixed(0)} deg in one frame`); } was = [...w.q]; if (tack && r.info.tack !== tack) sides++; tack = r.info.tack; high = Math.max(high, up); } });}
  assert.ok(sides > 0); assert.ok(high > 0.9, `laid flat overhead: ${high}`);
});

// Steering with the place of the wing. Forward bears away, back heads up, on both tacks; half of it turns him less; and he then keeps about the course he has.
test('the wing held forward turns him away from the wind, held back into it, and half as far turns him less', () => {
  const turn = (yaw, tack, from = 1.4, time = 9) => { const h = tack * from + Math.PI, far = { was: 0, end: 0 }; /* the wind blows to pi; tack 1: it comes from the right */ const r = ride({ kind: 'wing', gear: 'school', air: steady(-9, 0, 0), time, at: { heading: h, speed: 7 }, intent: t => ({ sheet: 0.5, wingYaw: t > 5 ? yaw : 0 }), watch: (r, t) => { if (t < 5) far.was = r.info.heading; far.end = r.info.heading; } }); assert.equal(r.mode, 'stand', `yaw ${yaw}: ${r.info.reason}`); return Math.atan2(Math.sin(far.end - far.was), Math.cos(far.end - far.was)); };
  for (const tack of [1, -1]) { const away = (y, from, time) => -tack * turn(y, tack, from, time), none = away(0), full = away(1) - none, part = away(1, 1.4, 7) - away(0, 1.4, 7), half = away(0.5, 1.4, 7) - away(0, 1.4, 7) /* after 2 s: later both come to the course where helped he ends the turn */, back = away(-1, 0.8) - away(0, 0.8); /* from a broad course, for helped he heads up with the wing no higher than about 68 degrees off downwind */ assert.ok(full > 0.2 && back < -0.1, `forward ${full}, back ${back} rad`); assert.ok(half > 0.1 && half < 0.95 * part, `half ${half} of ${part} rad`); }
});
test('held back for as long as it takes, the wing drives him up into the wind on flat water: well above a beam course, flying nearly all the way, alike on both sides', () => {
  const up = (tack, w) => { const h = tack * 1.4 + Math.PI, s = { fly: 0, all: 0, slow: 9 }; const r = ride({ kind: 'wing', gear: 'easy', air: steady(-w, 0, 0), time: 30, at: { heading: h, speed: 7 }, intent: t => ({ sheet: 0.9, wingYaw: t > 3 ? -1 : 0 }), watch: (r, t) => { if (t > 5) { s.all++; if (r.clear > 0) s.fly++; s.slow = Math.min(s.slow, r.info.speed); } } }); assert.equal(r.mode, 'stand', `${w} m/s: ${r.info.reason}`); return { ...s, to: Math.abs(Math.atan2(Math.sin(r.info.heading), Math.cos(r.info.heading))) }; };
  for (const w of [8, 10]) { const a = up(1, w), b = up(-1, w); for (const q of [a, b]) { assert.ok(q.to < 1.57, `${w} m/s: ${(q.to * 57.3).toFixed(0)} degrees from the wind`); assert.ok(q.fly > 0.95 * q.all && q.slow > 5, `${w} m/s: hull clear of the water in ${q.fly} of ${q.all} frames, down to ${q.slow} m/s`); } assert.ok(Math.abs(a.to - b.to) < 0.02); }
});

// A board too small to carry him at rest: on his knees in the water he keeps his balance, too little wind does not lift him, and the ride says that the board does not carry him.
test('kneeling on a board that sinks under him: steady in the water, and no wind for it means no flight', () => {
  for (const gear of ['freeride', 'fast']) { let high = 0, wet = 0; const r = ride({ kind: 'wing', gear, air: steady(0, 0, 5), at: { start: 'kneel', speed: 0, heading: 0.4 }, time: 12, intent: { look: 0.4, sheet: 0.8 }, watch: (r, t) => { high = Math.max(high, r.clear); if (t > 2) wet = Math.max(wet, r.mode === 'kneel' ? 0 : 1); } }); assert.equal(r.mode, 'kneel', `${gear}: ${r.info.reason}`); assert.equal(wet, 0); assert.ok(high < 0.05, `${gear}: ${high} m over the water`); assert.ok(r.info.carries < 1, `${gear} floats ${r.info.carries} of the weight`); }
  assert.ok(ride({ kind: 'wing', gear: 'easy', air: steady(0, 0, 5), at: { start: 'kneel', speed: 0 }, time: 0.1 }).info.carries > 1);
});
