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
