// The title on flat water: he is seen behind the rope, and the ski is where the rope of his ride ends.
import test from 'node:test'; import assert from 'node:assert/strict';
import { OpenSea } from '../../src/sea.js'; import { windFor } from '../../src/wind.js'; import { createShow, lookAt, tugAt } from '../../src/play/show.js'; import { Game } from '../../src/play/game.js';
const sea = () => new OpenSea('flat', { size: 1, wind: 4, chop: 0.3 }), choice = kind => ({ kind, start: 'tow', stance: 1, body: 'A', board: null });
for (const kind of ['surf', 'surffoil']) test(`${kind}: a ride on the rope for the title`, () => {
  const f = sea(), air = windFor(f), s = createShow({ field: f, air }); s.use(f, air, choice(kind)); while (!s.done) s.think(50);
  const b = s.best; assert.ok(b && b.long > 8, 'long enough'); let worst = 0;
  for (let t = b.from + 0.5; t < b.to; t += 0.5) { const p = b.tape.frame(t); assert.equal(p.mode, 'tow'); const k = tugAt(b.plan, t), d = Math.hypot(k.x - p.rider.com[0], k.z - p.rider.com[2]); worst = Math.max(worst, Math.abs(d - 9.7));
    for (const a of [0.46, 1.6]) for (let n = 0; n < 3; n++) { const c = lookAt(n, (t - b.from) / b.long, p, { dir: 1, tug: b.plan.start.heading }, a), e = c.eye, away = Math.hypot(...e.map((v, i) => v - p.rider.com[i])), line = Math.abs(e[0] - k.x); assert.ok([...e, ...c.target].every(Number.isFinite)); assert.ok(away > 4 && away < 10); if (e[2] > p.rider.com[2]) assert.ok(line > 1, 'not in the way of the rope'); } }
  assert.ok(worst < 1.2, `the rope keeps its length, off by ${worst}`);
});
test('the ski is ahead of the end of the rope in the same ride', () => { const f = sea(), g = new Game({ field: f, air: windFor(f) }); g.set(choice('surf')); g.think(1e9); g.ready(); g.start(); const I = { roll: 0, fore: 0, crouch: 0.4, twist: 0, hip: 0, wingYaw: 0, wingTilt: 0, hand: 0, sheet: 0, action: 0, look: null, line: 0, assist: { G: 1, B: 1, H: 1, S: 0.6 } }, by = { update: () => I, intent: I }; g.advance(1 / 60, by); const P = { tug: { at: [...g.ride.tow.at], v: [...g.ride.tow.v], t: g.t } }; for (let i = 0; i < 300; i++) g.advance(1 / 60, by); const k = tugAt(P, g.t); assert.ok(Math.abs(k.z - g.ride.tow.at[2] - 1.02) < 1e-6 && Math.abs(k.x - g.ride.tow.at[0]) < 1e-6); });
