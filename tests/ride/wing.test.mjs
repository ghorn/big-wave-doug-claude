// The wing: its pull, and the owner's key case, in a wind too light to get up a gust and a pump lift him, and he can stay up for a while. No figure here is a target for tuning; only the order is asserted.
import test from 'node:test'; import assert from 'node:assert/strict'; import { gust, slope, steady } from '../../src/ride/synthetic.js'; import { ride } from './kit.mjs';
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
  for (const gear of ['easy', 'freeride']) for (const off of [75, 90, 120]) for (const side of [1, -1]) { const h = 0.7, d = h + Math.PI - side * off * Math.PI / 180, w = 10, r = ride({ kind: 'wing', gear, air: steady(w * Math.cos(d), 0, w * Math.sin(d)), time: 20, at: { heading: h, speed: 8 }, intent: t => ({ look: h, sheet: Math.min(0.8, t / 2), crouch: 0.35 }) }); assert.equal(r.mode, 'stand', `${gear} ${off}: ${r.info.reason}`); assert.ok(Math.abs(r.info.heading - h) < 0.16, `${gear}, wind ${off} deg off, side ${side}: ${((r.info.heading - h) * 57.3).toFixed(0)} deg off his course`); }
});

test('asked to sail too close to the wind he goes as high as he can, stays up and mostly flies', () => {
  for (const gear of ['easy', 'freeride']) for (const w of [8, 10]) { const h = 0.7, d = h + Math.PI - 45 * Math.PI / 180; let up = 0; const r = ride({ kind: 'wing', gear, air: steady(w * Math.cos(d), 0, w * Math.sin(d)), time: 20, at: { heading: h, speed: 8 }, intent: t => ({ look: h, sheet: Math.min(0.8, t / 2), crouch: 0.35 }), watch: (r, t) => { if (t > 10 && flying(r)) up += 1 / 60; } }); assert.equal(r.mode, 'stand', `${gear} ${w}: ${r.info.reason}`); assert.ok(up > 5, `${gear} ${w} m/s: flies ${up} of the last 10 s`); const true0 = Math.abs(Math.atan2(Math.sin(d - r.info.heading), Math.cos(d - r.info.heading))); assert.ok(Math.PI - true0 < 1.75, `${gear} ${w} m/s: ${((Math.PI - true0) * 57.3).toFixed(0)} deg from the wind`); }
});
test('floating, he keeps the course he has as well as the same course asked for', () => {
  const miss = (heading, asked) => { let e = 0, n = 0; ride({ kind: 'wing', gear: 'easy', air: steady(7, 0, 0), at: { start: 'kneel', speed: 0, heading }, time: 12, intent: t => ({ look: asked ? heading : null, sheet: Math.min(0.6, t * 0.3) }), watch: r => { e += Math.abs(r.info.heading - heading); n++; } }); return e / n; };
  for (const heading of [1, 1.4, -1.2]) assert.ok(miss(heading, false) < miss(heading, true) + 0.03, `course ${heading}: ${miss(heading, false)} against ${miss(heading, true)} rad`);
});
test('on the wide board he can lean against a hard sideways pull while it floats: his feet press as far out as on a surfboard, for its width', () => {
  for (const side of [1, -1]) { const r = ride({ kind: 'wing', gear: 'easy', air: steady(0.01, 0, 0), at: { start: 'stand', speed: 1.5 }, time: 8, intent: (t, r) => { r.ext[2] = t > 2 && t < 3 ? 155 * side : 0; return { sheet: 0 }; } }); assert.equal(r.mode, 'stand', `pull ${155 * side} N for a second: ${r.info.reason}`); assert.ok(Math.abs(r.side / r.gear.board.beam - 0.3) < 1e-9); }
});
