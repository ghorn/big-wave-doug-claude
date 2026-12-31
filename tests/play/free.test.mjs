// The thumb holds an edge (the six ways of src/ride/laws.js, here Bite): let go, the board runs free and the wave turns him down to the beach. No helper keeps a line for him.
import './short-rope.mjs'; import test from 'node:test'; import assert from 'node:assert/strict';
import { Game } from '../../src/play/game.js'; import { Controls } from '../../src/input/controls.js'; import { field, airOf } from './helpers.mjs'; import { atlas } from '../helpers.mjs'; import { needAtlas } from '../../src/atlas.js'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
atlas.get = async f => { const b = gunzipSync(readFileSync(new URL(`../../data/${f}`, import.meta.url))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const OFF = { on: false, x: 0, y: 0 }, DEG = 180 / Math.PI;
// thumb(s): how far along the wave at s seconds after he stands. Gives his nose, degrees from straight in, + along the wave, 60 a second, and the ride
async function run(place, gear, thumb, secs = 4.6, body = 'A', asks = 'bite') {
  await needAtlas(atlas, place); const f = field(place, {}), G = new Game({ field: f, air: airOf(f) }); G.set({ kind: 'surf', side: f.def.dir, start: 'tow', gear, body }); G.think(1e9); const D = G.ready().dir; G.ready(true);
  const X = new Controls({ scheme: 'one', real: true, assist: 'ride' }), nose = [], edge = []; G.start(); let u = 0;
  const input = { intent: X.intent, update: (dt, c) => { if (G.begun) u += dt; const x = thumb(u); return X.step(dt, [x ? { on: true, x: D * x, y: 0 } : OFF, OFF], { kind: 'surf', asks, ...c }, c.mode === 'tow' && G.count % 60 < 20 && G.t > 0); } };
  for (let i = 0; i < 1500 && G.state === 'ride' && u < secs; i++) { G.advance(1 / 60, input, 0); if (G.begun && G.state === 'ride') { nose.push(D * G.ride.headingNow() * DEG); edge.push(D * (G.ride.edge || 0) * DEG); } }
  return { nose, edge, G, at: s => nose[Math.round(s * 60)] };
}
for (const [place, gear, least] of [['steamer', 'short', 12], ['steamer', 'longboard', 10], ['pipeline', 'semigun', 15], ['waimea', 'semigun', 12]]) test(`${gear} at ${place}: no thumb, no edge, and he comes round toward the beach by himself`, async () => {
  const r = await run(place, gear, () => 0); assert.equal(r.G.state, 'ride', r.G.cause); assert.ok(r.edge.every(e => e === 0)); assert.ok(r.at(1.5) - r.at(4.5) > least || r.at(0.2) - r.at(4.5) > least, `from ${r.at(0.2).toFixed(0)} to ${r.at(4.5).toFixed(0)} degrees`);
});
test('let go after a turn he runs free again: no edge within half a second, and the nose comes down', async () => { const r = await run('pipeline', 'semigun', u => u > 1 && u < 2.2 ? 0.4 : 0, 5); assert.equal(r.G.state, 'ride', r.G.cause); assert.ok(r.edge[Math.round(2.1 * 60)] > 5); assert.ok(Math.abs(r.edge[Math.round(2.7 * 60)]) < 1); assert.ok(r.at(2.4) - r.at(4.8) > 10, `from ${r.at(2.4).toFixed(0)} to ${r.at(4.8).toFixed(0)} degrees`); });
test('played again from its record, a ride with an edge is the same ride', async () => { const { G } = await run('steamer', 'short', u => u > 1.5 ? 0.2 : 0, 4), n = G.count, X = [...G.ride.X], r = JSON.parse(JSON.stringify(G.record())); G.play(r); if (G.state === 'ready') G.start(); while (G.count < n) G.advance(1 / 60, null, 0); assert.ok(G.ride.free); assert.deepEqual([...G.ride.X], X); });