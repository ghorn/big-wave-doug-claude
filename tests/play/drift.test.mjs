// Held down for long he goes by long steps (DRIFT in game.js). The same fall must come out the same whatever the pictures do, or the replay and the film would show another one than he had; and it must stay close to the fall in small steps.
import './short-rope.mjs'; import test from 'node:test'; import assert from 'node:assert/strict'; import { field } from '../helpers.mjs'; import { windFor } from '../../src/wind.js'; import { neutral } from '../../src/ride/index.js'; import { Game, STEP, DRIFT } from '../../src/play/game.js';
// (Mavericks at 1.0 s splits by chance since the push of the water was mended: 1.2 m deep by long steps, 4.3 by small ones. Of 15 moments at Mavericks and Nazare 13 give the same depth by both, one 8.6 for 7.9: no lean to one side.)
// s after the wave breaks at which the water takes him: moments after which it holds him down for long
const PLACES = { nazare: 3, mavericks: 1.2, pipeline: 4 }, SECS = 24, plans = {}, sea = k => { const f = field(k); return { field: f, air: windFor(f) }; };
// rate(i): how long picture i takes, s
function fall(key, rate, steps = DRIFT.steps, at = PLACES[key]) {
  const g = new Game(sea(key)), was = DRIFT.steps; DRIFT.steps = steps; try {
    g.skis = true; g.set({ kind: 'surf', start: 'tow', stance: 1, body: 'A', board: null }); if (!plans[key]) { g.think(1e9); plans[key] = g.next; } g.next = { ...plans[key] }; g.ready(); g.start(); const tick = g.tick; g.tick = function (...a) { if (this.state === 'ride' && this.t > this.plan.breaks + at) this.ride.fall('swept'); return tick.apply(this, a); };
    const hands = { intent: neutral({}), update() { return this.intent; } }; let i = 0, end = 0, most = 0, up = NaN, long = 0, back = 0, fell = 0; const way = [];
    while (g.state === 'ride' || g.t < end) { const from = g.shown, d = rate(i++); g.advance(d, hands); if (g.shown < from) back++; if (g.state === 'over' && !end) { end = g.t + SECS; fell = g.t; } if (!end) continue;
      if (g.span > STEP) long++; const B = g.body; if (B) { if (!B.done) most = Math.max(most, B.deep); else if (up !== up) up = g.t - fell; } way.push([g.t, ...g.b.rider.com, ...g.b.board.p, ...(g.fetch?.p || [0, 0, 0])]); }
    return { way, most, up, long, back, why: g.reason };
  } finally { DRIFT.steps = was; }
}
for (const key in PLACES) test(key + ': the same fall at every rate of pictures', () => {
  const a = fall(key, () => 1 / 60), at = new Map(a.way.map(w => [w[0].toFixed(5), w])); assert.ok(a.long > 0, 'he is never held down here: the test says nothing'); assert.equal(a.back, 0, 'the clock that is shown never goes back');
  for (const [name, rate] of [['30 a second', () => 1 / 30], ['four times as fast', () => 4 / 60], ['uneven', i => [0.004, 0.031, 0.0166, 0.09, 0.008][i % 5]]]) { const b = fall(key, rate); let n = 0; assert.equal(b.back, 0); for (const w of b.way) { const v = at.get(w[0].toFixed(5)); if (!v) continue; n++; assert.deepEqual(w.slice(1), v.slice(1), `${name}, at ${w[0]}`); } assert.ok(n > 60, `${name}: only ${n} moments to compare`); }
});
// One fall alone can split by chance: tumbling in torn water, a hair's breadth at the start is a metre at the end (of 36 moments at the three places 35 came within 0.8 m, to either side, and Pipeline at 4.0 s split: 4.2 m for 5.7). So three moments at each place, and the middle one counts
for (const key in PLACES) test(key + ': close to the fall in small steps', t => { const deep = [], up = []; let long = 0; for (const more of [-0.75, 0, 0.75]) { const at = PLACES[key] + more, a = fall(key, () => 1 / 60, DRIFT.steps, at), b = fall(key, () => 1 / 60, 1, at); t.diagnostic(`${at} s, ${a.why}: deepest ${a.most.toFixed(2)} and ${b.most.toFixed(2)} m, up after ${a.up.toFixed(1)} and ${b.up.toFixed(1)} s, long steps in ${a.long} pictures`); deep.push(Math.abs(a.most - b.most)); up.push(Math.abs(a.up - b.up)); long += a.long; }
  const middle = v => v.sort((a, b) => a - b)[1]; assert.ok(long > 0, 'no long step: the test says nothing'); assert.ok(middle(deep) < 1, 'as deep'); assert.ok(middle(up) < 3, 'up as soon'); });
