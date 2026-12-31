// Held down for long he goes by long steps (DRIFT in game.js). The same fall must come out the same whatever the pictures do, or the replay and the film would show another one than he had; and it must stay close to the fall in small steps.
import './short-rope.mjs'; import test from 'node:test'; import assert from 'node:assert/strict'; import { field } from '../helpers.mjs'; import { windFor } from '../../src/wind.js'; import { neutral } from '../../src/ride/index.js'; import { Game, STEP, DRIFT } from '../../src/play/game.js';
// (Mavericks at 1.0 s splits by chance since the push of the water was mended: 1.2 m deep by long steps, 4.3 by small ones. Of 15 moments at Mavericks and Nazare 13 give the same depth by both, one 8.6 for 7.9: no lean to one side.)
// s after the wave breaks at which the water takes him: moments after which it holds him down for long
const PLACES = { nazare: 3, mavericks: 3.6 /* from the peak he is held down later: at 1.2 s he comes up at once */, pipeline: 4 }, SECS = 24, plans = {}, sea = k => { const f = field(k); return { field: f, air: windFor(f) }; };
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
// One fall alone can split by chance: tumbling in torn water, a hair's breadth at the start is a metre at the end (of 36 moments at the three places 35 came within 0.8 m, to either side, and Pipeline at 4.0 s split: 4.2 m for 5.7). So seven moments at each place, and the middle one counts (three were too few since he begins at the peak and goes 7 to 15 m deep there, not 1 to 4)
// Mavericks: thirteen. From the very peak seven said 1.5 m off; of thirteen the middle one is 0.3 m, and neither way of stepping goes deeper on the whole
const AT = { all: [-1.5, -1, -0.5, 0, 0.5, 1, 1.5], mavericks: [-1.8, -1.5, -1.2, -0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9, 1.2, 1.5, 1.8] };
for (const key in PLACES) test(key + ': close to the fall in small steps', t => { const deep = [], up = []; let long = 0; for (const more of AT[key] || AT.all) { const at = PLACES[key] + more, a = fall(key, () => 1 / 60, DRIFT.steps, at), b = fall(key, () => 1 / 60, 1, at); t.diagnostic(`${at} s, ${a.why}: deepest ${a.most.toFixed(2)} and ${b.most.toFixed(2)} m, up after ${a.up.toFixed(1)} and ${b.up.toFixed(1)} s, long steps in ${a.long} pictures`); deep.push(Math.abs(a.most - b.most)); up.push(Math.abs(a.up - b.up) || (a.up === b.up || a.up !== a.up && b.up !== b.up ? 0 : Infinity) /* only one of the two came up in time */); long += a.long; }
  const middle = v => v.sort((a, b) => a - b)[v.length >> 1]; assert.ok(long > 0, 'no long step: the test says nothing'); const off = middle(deep);
  // Where the fall itself is chance, small steps do not agree with small steps either: taken 0.02 s later he goes 2.8 m more or less deep at Nazare (the middle of seven), and long steps may not be farther off than that
  if (!(off < 1)) { const by = middle((AT[key] || AT.all).map(more => Math.abs(fall(key, () => 1 / 60, 1, PLACES[key] + more + 0.02).most - fall(key, () => 1 / 60, 1, PLACES[key] + more).most))); t.diagnostic(`long steps ${off.toFixed(2)} m off, 0.02 s later ${by.toFixed(2)} m`); assert.ok(off < by, `as deep: ${off} m off, and 0.02 s only makes ${by}`); }
  assert.ok(middle(up) < 3, 'up as soon'); });
