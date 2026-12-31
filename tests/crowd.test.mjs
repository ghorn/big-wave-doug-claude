// The people and craft on the water, src/life/crowd.js: with everybody out at once the page must go on. A buffer too short for them stopped the whole game with an error, at Teahupo'o and Mavericks at the highest grade of graphics.
import test from 'node:test'; import assert from 'node:assert/strict'; import { field } from './play/helpers.mjs'; import { Crowd, CROWD } from '../src/life/crowd.js';
const cam = { eye: [-30, 3, 0], target: [0, 2, 0] };
for (const key of ['teahupoo', 'mavericks', 'pipeline', 'nazare']) test(`everybody out at once: ${key}`, () => {
  const f = field(key), e = { field: f, q: { name: 'high' }, cuts: null }; let all = 0;
  for (const t of [20, 67, 114]) for (const title of [false, true]) { const crowd = new Crowd(), w = f.wave(Math.floor(t / f.s.period) + 3), z = w.zp + w.dir * 20, release = w.T + 2;
    crowd.stage(title ? { x: f.crestX(w, w.zp, w.T), z: w.zp, dir: w.dir } : { plan: { wave: w.i, release, pace: 5, start: { x: f.crestX(w, z, release), z }, dir: w.dir, peak: w.zp } });
    for (let i = 0; i < 20000 && (i < 2 || crowd.job || crowd.job2 || crowd.due); i++) crowd.step(e, t, cam); assert.ok(!crowd.job && !crowd.job2, 'all have found their places');
    for (const s of crowd.all) s.paddle = false; // those who paddle out are under way at different times: here all of them show
    for (let i = 0; i < 3; i++) crowd.step(e, t + i / 30, cam);
    assert.ok(crowd.all.every(s => s.show > 0 && Number.isFinite(s.y)), 'each on the water'); all = Math.max(all, crowd.all.length); }
  console.log(`# ${key}: ${all} at once`); assert.ok(all > CROWD.high / 2, `${all} of them`);
});
test('arms up only for one who rides by: not while he paddles or is towed, once, for a moment, and not all of them', () => {
  const crowd = new Crowd(), men = Array.from({ length: 200 }, (_, i) => ({ seed: (i * 0.6180339) % 1 })), K = (o = {}) => ({ p: [0, 0, 0], v: [9, 0, 0], ...o }), go = (keep, from = 0, d = 20) => men.map(s => { let n = 0; for (let t = from; t < from + 20; t += 1 / 30) n += crowd.glad(s, d, t, keep); return n / 30; });
  assert.ok(go(K()).every(s => s === 0), 'he paddles'); assert.ok(go(K({ rides: true, v: [1, 0, 1] })).every(s => s === 0), 'hardly moves'); assert.ok(go(K({ rides: true }), 0, 60).every(s => s === 0), 'far off');
  const up = go(K({ rides: true })), some = up.filter(s => s > 0); assert.ok(some.length > 60 && some.length < 120, `${some.length} of 200`); assert.ok(some.every(s => s > 1 && s < 1.5), `${Math.max(...some)} s`);
  assert.ok(go(K({ rides: true }), 30).every(s => s === 0), 'not twice'); assert.equal(go(K({ rides: true }), 0).filter(s => s > 0).length, some.length, 'the replay shows the same');
});
