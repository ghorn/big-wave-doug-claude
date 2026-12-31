import test from 'node:test'; import assert from 'node:assert/strict'; import { finish, pace, rests, shares } from '../src/steps.js';
import { readFloor } from '../tools/floor.mjs'; import { floorSteps, SeaFloor } from '../src/floor.js'; import { landMesh, landMeshSteps } from '../src/ground.js';
const busy = ms => { const t = performance.now(); while (performance.now() - t < ms); };
test('steps: stopping changes nothing but the time', async () => {
  const data = readFloor(), F = new SeaFloor(readFloor(), 'mavericks'); let stops = 0; const rest = () => (stops++, Promise.resolve()), G = await pace(floorSteps(data, 'mavericks'), rest); assert.deepEqual(G.tile, F.tile);
  assert.deepEqual(await pace(landMeshSteps(G), rest), landMesh(F)); assert.ok(stops > 50, `${stops} places to stop`);
});
test('steps: a rest comes after enough work, and not before', async t => { let clock = 0; t.mock.method(performance, 'now', () => clock); const busy = ms => { clock += ms; }; // a clock of its own: on a busy machine no work at all may take 6 ms
  let stops = 0; const rest = rests(async () => { stops++; }), work = function* (n, ms) { for (let i = 0; i < n; i++) { busy(ms); yield; } return n; };
  assert.equal(await pace(work(5, 0), rest), 5); assert.equal(stops, 0); await pace(work(4, 9), rest); assert.equal(stops, 4); assert.equal(finish(work(3, 0)), 3);
});
test('steps: an error in a step reaches the caller', async () => { await assert.rejects(pace((function* () { yield; throw new Error('step'); })(), () => null), /step/); });
test('steps: more pieces a frame while frames stay short, fewer at once when one gets long', () => {
  const share = shares(3); assert.deepEqual([16, 16, 17, 16].map(share), [2, 3, 3, 3]); assert.equal(share(34), 1); assert.equal(share(20), 2); const slow = shares(3); assert.deepEqual([600, 620, 1100, 700].map(slow), [2, 3, 1, 2]);
});
