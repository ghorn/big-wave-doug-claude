// The bodyboard: a rider who lies down for the whole ride. Laws on made water only.
import test from 'node:test'; import assert from 'node:assert/strict'; import { createRide } from '../../src/ride/index.js'; import { flat, slope, bore } from '../../src/ride/synthetic.js'; import { G } from './kit.mjs';
const lie = (ocean, at, intent = {}, time = 3, gear = 'boogie') => { const r = createRide({ kind: 'surf', gear, ocean }); r.reset(at); let i = 0; for (; i < time * 120 && r.mode === 'prone'; i++) r.step(i / 120, 1 / 120, intent); r.lasted = i / 120; return r; }, HILL = slope({ angle: Math.asin(0.3) });
test('bodyboard: still water carries child and board, and kicking drives them slowly', () => {
  const calm = lie(flat(), { speed: 0 }, {}, 10, { set: 'boogie', rider: { kick: [0, 1.3] } }); assert.equal(calm.mode, 'prone'); assert.ok(calm.info.speed < 0.05, `${calm.info.speed}`); const r = lie(flat(), { speed: 0 }, {}, 10); assert.equal(r.mode, 'prone'); assert.ok(r.info.speed > 0.4 && r.info.speed < 1.3, `${r.info.speed} m/s`);
});
test('bodyboard: whatever is asked at the start or by the button, he stays lying', () => {
  for (const start of ['stand', 'kneel', 'prone', 'ride']) { const r = createRide({ kind: 'surf', gear: 'boogie', ocean: HILL }); r.reset({ start, speed: 5 }); for (let i = 0; i < 240; i++) { r.step(i / 120, 1 / 120, { action: i % 60 > 30 ? 1 : 0 }); assert.equal(r.info.mode, 'prone'); } }
});
test('bodyboard: a hill steeper than its drag speeds it up, a gentler one does not hold it', () => {
  const up = lie(HILL, { speed: 5 }), down = lie(slope({ angle: 0.08 }), { speed: 5 }, {}, 6); assert.ok(up.info.waterSpeed > 6, `${up.info.waterSpeed}`); assert.ok(up.info.waterSpeed < 5 + 3 * G * 0.3); assert.ok(down.info.waterSpeed < 4, `${down.info.waterSpeed}`);
});
test('bodyboard: left and right are mirror images; leaning turns to that side, so does a leg put down, and legs down brake', () => {
  for (const I of [{ roll: 0.6 }, { twist: 1 }, { roll: 0.4, twist: 0.5, fore: 0.3 }]) { const a = lie(HILL, { speed: 5 }, I, 1.5), b = lie(HILL, { speed: 5 }, { ...I, roll: -(I.roll || 0), twist: -(I.twist || 0) }, 1.5); assert.equal(a.lasted, 1.5); assert.ok(a.headingNow() > 0.05, `${JSON.stringify(I)}: ${a.headingNow()}`); assert.ok(Math.abs(a.headingNow() + b.headingNow()) < 1e-6 && Math.abs(a.X[2] + b.X[2]) < 1e-6 && Math.abs(a.X[0] - b.X[0]) < 1e-6); }
  const free = lie(HILL, { speed: 5 }), brake = lie(HILL, { speed: 5 }, { crouch: 1 }); assert.equal(brake.mode, 'prone'); assert.ok(brake.info.waterSpeed < free.info.waterSpeed - 2);
});
test('bodyboard: the same ride on water that streams as a whole, and with other frames', () => {
  const run = (current, dt) => { const r = createRide({ kind: 'surf', gear: 'boogie', ocean: flat({ current: [current, 0] }), air: (x, y, z, t, o) => { o[0] = current; o[1] = o[2] = 0; return o; } }); r.reset({ speed: 5 + current }); for (let i = 0; i < Math.round(2 / dt); i++) r.step(i * dt, dt, { roll: 0.3 }); return r; };
  const a = run(0, 1 / 60), b = run(3, 1 / 60), c = run(0, 1 / 40); assert.ok(Math.abs(b.X[0] - a.X[0] - 6) < 1e-3, `${b.X[0] - a.X[0]}`); assert.ok(Math.abs(a.X[2] - b.X[2]) < 1e-3); assert.ok(Math.hypot(a.X[0] - c.X[0], a.X[2] - c.X[2]) < 1e-6);
});
test('bodyboard: a heavier rider on the same board sinks deeper and drags more at low speed', () => {
  const light = lie(flat(), { speed: 4 }, {}, 2), heavy = lie(flat(), { speed: 4 }, {}, 2, { set: 'boogie', rider: { mass: 30, height: 1.3 } }); assert.ok(heavy.clear < light.clear); assert.ok(heavy.gear.rider.feet > light.gear.rider.feet && heavy.gear.rider.prone > light.gear.rider.prone);
});

// Without a board: his body is the hull.
const pull = (U, gear = { set: 'body', rider: { kick: [0, 1] } }) => { const r = createRide({ kind: 'surf', gear, ocean: flat() }); r.reset({ speed: U }); let sum = 0, all = 0; for (let i = 0; i < 1200; i++) { const e = U - r.info.waterSpeed; sum = Math.max(-100, Math.min(1500, sum + 4 * e)); r.ext[0] = Math.max(0, 200 * e + sum); r.step(i / 120, 1 / 120, {}); if (i >= 840) all += r.ext[0] / 360; } return all; };
test('body surfing: towed at the surface he drags as swimmers were measured to (within a third), and with fins he swims 1 to 1.6 m/s', () => {
  for (const [U, N] of [[1.6, 62.7], [2, 102.9], [2.5, 184.6]]) { const D = pull(U); assert.ok(D > N * 0.7 && D < N * 1.33, `${U} m/s: ${D} N, measured ${N}`); } const r = lie(flat(), { speed: 0 }, {}, 10, 'body'); assert.ok(r.info.speed > 1 && r.info.speed < 1.6, `${r.info.speed}`);
});
test('body surfing: he floats, rolls to the side he turns to in mirror image, and a steep hill gets him planing', () => {
  const r = lie(flat(), { speed: 0 }, {}, 5, { set: 'body', rider: { kick: [0, 1] } }); assert.ok(r.info.speed < 0.05); assert.ok(Math.abs(r.hull.float / r.weight - 1) < 0.05); assert.ok(r.clear > -0.35);
  const a = lie(HILL, { speed: 5 }, { roll: 0.6 }, 2, 'body'), b = lie(HILL, { speed: 5 }, { roll: -0.6 }, 2, 'body'); assert.ok(Math.abs(r.info.bank) < 0.05, `lying level his bank reads ${r.info.bank}`); assert.ok(a.info.bank > 0.05 && a.info.bank < 1 && Math.abs(a.info.bank + b.info.bank) < 1e-6 && Math.abs(a.pose({}).rider.lean - a.info.bank) < 1e-9); assert.ok(a.headingNow() > 0.1); assert.ok(Math.abs(a.headingNow() + b.headingNow()) < 1e-6 && Math.abs(a.X[2] + b.X[2]) < 1e-6); const steep = lie(slope({ angle: 0.5 }), { speed: 4 }, {}, 5, 'body'); assert.ok(steep.info.waterSpeed > 7 && steep.hull.float < 0.4 * steep.weight);
});
test('body surfing: rolled over he tumbles and comes up again as the same body; nothing flies apart', () => {
  let s = 5; const u = () => (s = s * 16807 % 2147483647) / 2147483647; for (let n = 0; n < 30; n++) { const r = createRide({ kind: 'surf', gear: n % 3 ? 'body' : 'boogie', ocean: slope({ angle: 0.8 * u() }) }), I = { roll: 2 * u() - 1, twist: 2 * u() - 1, fore: 2 * u() - 1, crouch: u() }; r.reset({ speed: 18 * u(), heading: 3 * u() - 1.5 }); for (let i = 0; i < 720; i++) { r.step(i / 120, 1 / 120, I); assert.ok(Math.hypot(...r.V) < 60 && Math.hypot(...r.W) < 100); if (r.gear.lies.body) assert.ok(Math.hypot(r.X[0] - r.Xr[0], r.X[1] - r.Xr[1], r.X[2] - r.Xr[2]) < 1); } }
  const r = createRide({ kind: 'surf', gear: 'body', ocean: flat() }); r.reset({ speed: 2, roll: 3 }); r.step(0, 0.05, {}); assert.equal(r.info.mode, 'fallen'); for (let i = 0; i < 1200; i++) r.step(0.05 + i / 120, 1 / 120, {}); assert.equal(r.info.mode, 'prone');
});
test('the made bore keeps mass and momentum, and its surface moves with its water', () => {
  for (const [depth, height] of [[0.3, 0.5], [2, 0.3]]) { const o = bore({ depth, height }), h2 = depth + height, C = o.speed; assert.ok(Math.abs(C * depth - (C - o.flow) * h2) < 1e-9); assert.ok(Math.abs(C * depth * o.flow - G * (h2 * h2 - depth * depth) / 2) < 1e-9);
    const s = o.surface(-0.4 * o.length, 0.1, 0, 0, null, {}), e = 1e-4, n = o.surface(s.x + s.u * e, s.y + s.v * e, 0, e, null, {}); assert.ok(Math.abs(n.d) < 1e-6, `${n.d}`); }
});
test('foam as deep as the water it runs over picks up a child on a boogie board and a body surfer from rest and carries them; a thin roll over deep water passes under them', () => {
  for (const gear of ['boogie', 'body']) { const go = (depth, height) => { const o = bore({ depth, height }), r = createRide({ kind: 'surf', gear, ocean: o }); r.reset({ x: 0.8, speed: 0 }); for (let i = 0; i < 480; i++) { r.step(i / 60, 1 / 60, {}); assert.ok(r.mode === 'prone' && !r.lost, `${gear} fell after ${i / 60}: ${r.info.reason}`); } return [r.X[0] - 0.8, r.V[0], o]; };
    const [way, v, o] = go(0.3, 0.5); assert.ok(v > o.flow && v < o.speed * 1.05, `${gear}: ${v} between ${o.flow} and ${o.speed}`); const [little, w, q] = go(6, 0.3); assert.ok(little < way / 1.5 && w < q.speed / 3, `${gear}: ${little} m, ${way} m`); }
});
