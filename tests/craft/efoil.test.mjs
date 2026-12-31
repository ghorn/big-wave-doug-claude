// The e-foil without a screen: its motor against what was measured on real ones, take-off, flight and falls, and that an outing can be ridden again to the last bit.
import test from 'node:test'; import assert from 'node:assert/strict'; import { field } from '../helpers.mjs'; import { seaOf } from '../../src/wake.js'; import { windFor } from '../../src/wind.js';
import { Motor, MOTORS } from '../../src/craft/prop.js'; import { EFoilCraft } from '../../src/craft/efoil.js'; import { Run, FIELDS } from '../../src/craft/run.js';
const outing = (F, o) => new Run({ craft: EFoilCraft, field: F, air: windFor(F), ...o }), calm = () => seaOf('flat', { ms: 3.6, swellH: 0.1, swellT: 7 });
const thumbs = (run, power, side = () => 0, fore = 0) => () => ({ ends: [{ on: power > 0, x: 0, y: power }, { on: true, x: side(run.t - run.start.t), y: fore }], deed: run.craft.deed === 'stand' ? 'stand' : null, help: 1 });
const ride = (run, secs, how) => { const end = run.t + secs; while (run.t < end && !run.over) run.tick(how); return run; };
const steady = (U, trigger, wet = 1, air = 0, secs = 3) => { const m = new Motor(MOTORS.efoil); m.reset(); let T = 0; for (let i = 0; i < 480 * secs; i++) T = m.step(1 / 480, trigger, U, wet, air); return { T, W: m.watts, n: m.n, used: m.used }; };

test('the screw: hard pull at rest, less the faster it goes, none in the air', () => {
  const at = [0, 3, 6, 9].map(U => steady(U, 1).T); assert.ok(at[0] > 350 && at[0] < 560, `standing ${at[0]} N; measured 398 and 544`); for (let i = 1; i < 4; i++) assert.ok(at[i] < at[i - 1], `falls with speed: ${at.map(Math.round)}`);
  const dry = steady(5, 1, 0); assert.ok(Math.abs(dry.T) < 1e-6, 'out of the water it pulls nothing'); assert.ok(dry.n > steady(5, 1).n, 'and runs up'); assert.ok(steady(5, 1, 1, 0.8).T < 0.5 * steady(5, 1).T, 'in foam little'); assert.ok(steady(5, 0).T <= 0, 'with the trigger let go it does not push');
  for (const U of [0, 3, 6, 9, 12]) assert.ok(steady(U, 1).W <= 1.35 * MOTORS.efoil.W, 'no more than the battery gives');
});
test('at rest it takes off in some seconds and flies', () => {
  const run = outing(calm()).begin({ x: 0, z: 0, heading: 0, t: 20 }); ride(run, 14, thumbs(run, 0.75)); assert.equal(run.over, ''); assert.equal(run.b.mode, 'stand'); assert.ok(run.craft.ride.clear > 0.05, 'the board is over the water'); const v = 3.6 * run.craft.info.speed; assert.ok(v > 22 && v < 38, `${v.toFixed(1)} km/h`); assert.ok(run.craft.info.battery < 1 && run.craft.info.battery > 0.9);
});
test('no power, no way: he lies there; power off in flight sets him down', () => {
  const run = outing(calm()).begin({ x: 0, z: 0, heading: 0, t: 20 }); ride(run, 5, thumbs(run, 0)); assert.ok(run.craft.info.speed < 1); assert.equal(run.b.mode, 'prone');
  const b = outing(calm()).begin({ x: 0, z: 0, heading: 0, t: 20 }); ride(b, 14, thumbs(b, 0.7)); assert.equal(b.over, ''); const v = b.craft.info.speed; ride(b, 6, thumbs(b, 0)); assert.ok(b.over || b.craft.info.speed < 0.6 * v, 'he slows'); assert.ok(b.over || b.craft.ride.clear < 0.05, 'and is down');
});
test('he turns the way he leans', () => { for (const s of [1, -1]) { const run = outing(calm()).begin({ x: 0, z: 0, heading: 0, t: 20 }); ride(run, 11, thumbs(run, 0.7)); const h = run.craft.ride.headingNow(); ride(run, 3, thumbs(run, 0.7, () => 0.4 * s)); assert.equal(run.over, ''); const d = run.craft.ride.headingNow() - h; assert.ok(Math.atan2(Math.sin(d), Math.cos(d)) * s > 0.15, `side ${s}: ${d.toFixed(2)} rad`); } });
test('an outing ridden again from its log is the same to the last bit, on the wave too', () => {
  for (const F of [seaOf('open', {}), field('steamer')]) { const run = outing(F); run.begin(run.spot(20)); const how = thumbs(run, 0.8, s => 0.3 * Math.sin(1.7 * s), 0.05), was = []; for (let i = 0; i < 1400; i++) { run.tick(how); if (i % 100 === 99) was.push(run.craft.at.join()); } const log = run.log.slice(0, run.count * FIELDS.length); run.again(log); const now = []; for (let i = 0; i < 1400; i++) { run.tick(); if (i % 100 === 99) now.push(run.craft.at.join()); } assert.deepEqual(now, was); }
});
test('the ocean does not notice him', () => { const F = field('steamer'), G = field('steamer'), run = outing(F); run.begin(run.spot(20)); ride(run, 6, thumbs(run, 1)); for (const x of [-30, 0, 25]) assert.equal(F.contact(x, 5, 10, 27).surface.y, G.contact(x, 5, 10, 27).surface.y); });
test('after a fall at full power just as he stood up the card says what to do; after no other fall, and nothing while he rides', () => {
  let told = 0, N = 0; for (let k = 0; k < 12; k++) { const F = seaOf('open', {}), run = outing(F); run.begin(run.spot(20 + 0.9 * k)); const at = s => run.t - run.start.t > s, how = () => ({ ends: [{ on: at(2), x: 0, y: at(2) ? 1 : 0 }, { on: true, x: 0, y: 0 }], deed: at(8.6) && run.craft.deed === 'stand' ? 'stand' : null, help: 1 }); /* he gets up late, already fast */ while (run.t < run.start.t + 20 && !run.over) { run.tick(how); if (!run.over) assert.equal(run.craft.lesson, ''); } if (run.over) N++; if (run.craft.lesson) { told++; assert.ok(['nose', 'launch', 'tail'].includes(run.over)); assert.ok(run.craft.lesson.length <= 40); } } assert.ok(told >= 1 && told <= N, `${told} of ${N}`);
  for (const p of [0.5, 0.75]) for (let k = 0; k < 6; k++) { const run = outing(seaOf('open', {})); run.begin(run.spot(20 + 2.7 * k)); ride(run, 30, thumbs(run, p)); assert.equal(run.craft.lesson, '', `at ${p}`); }
});
