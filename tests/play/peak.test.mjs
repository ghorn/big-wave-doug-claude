// Every ride behind the ski begins where surfers take off (docs/TAKEOFF.md): near the place where the wave breaks first, with the lip some way off, and on a wave that is no closeout.
import test from 'node:test'; import assert from 'node:assert/strict'; import { field, airOf } from './helpers.mjs'; import { Game } from '../../src/play/game.js'; import { Scout, PEAK } from '../../src/play/spots.js';
const run = g => { let r; do r = g.next(); while (!r.done); return r.value; };
for (const key of Object.keys(PEAK)) test(`${key}: on the rope he begins at the peak`, () => {
  const f = field(key), scout = new Scout(f); let t = 30, last = -1;
  for (let i = 0; i < 3; i++) { const p = run(scout.plan(t, 'surf', 'tow', last, {})); assert.ok(p.wave != null, 'there is a wave');
    const off = (p.bare?.start.z ?? p.start.z) - p.peak; assert.ok(Math.abs(off) < 45, `wave ${p.wave}: ${off.toFixed(0)} m from the peak`); assert.ok(p.breaks > p.release, 'the lip has not come yet when he is let go'); last = p.wave; t = p.t; }
});
const trials = ok => { const got = []; return { got, *trial(P) { got.push(P); return ok(P) ? { stood: P.secs, kept: 1 } : { stood: 0.5, kept: 0.5 }; } }; };
test('behind the ski a wave nobody gets down is left for the next one, and only three times', () => {
  const plan = o => run(new Scout(field('nazare')).plan(30, 'surf', 'tow', -1, o)), first = plan({}).wave;
  const next = trials(P => P.wave !== first), p = plan({ trial: next.trial }); assert.ok(p.good && p.wave > first, `wave ${p.wave} after ${first}`); assert.ok(next.got.every(q => q.bold), 'each is tried as who has no help rides it');
  const none = trials(() => false), q = plan({ trial: none.trial }); assert.ok(q.wave != null && !q.good, 'there is a start all the same'); assert.equal(new Set(none.got.map(g => g.wave)).size, 4);
});
test('the help of the trial goes once he has let go', () => {
  const f = field('nazare'), G = new Game({ field: f, air: airOf(f) }); G.set({ kind: 'surf', start: 'tow', aid: 'ride' }); const P = run(G.scout.plan(30, 'surf', 'tow', -1, {})); assert.ok(P.bold);
  const seen = [], g = G.trial(P); let r; do { r = g.next(); if (G.probe && G.calm) seen.push([G.probe.t - P.release, Math.max(...Object.values(G.calm.assist))]); } while (!r.done);
  assert.ok(seen.filter(s => s[0] < 0).every(s => s[1] > 0.5), 'on the rope he has it'); const after = seen.filter(s => s[0] > 0.65), late = seen.filter(s => s[0] > 1.1); assert.ok(after.length && after.every(s => s[1] < 0.1), 'as he feels that the rope is gone the help goes'); assert.ok(late.length && late.every(s => s[1] === 0), 'then it is gone');
});
