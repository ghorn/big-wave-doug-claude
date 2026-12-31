// The thumb held back brings him down the face, and he stops near straight in; let go and pressed again it turns him on, as in a cutback.
import './short-rope.mjs'; import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { Game } from '../../src/play/game.js'; import { Controls } from '../../src/input/controls.js'; import { field, airOf } from './helpers.mjs'; import { atlas } from '../helpers.mjs'; import { needAtlas } from '../../src/atlas.js';
atlas.get = async f => { const b = gunzipSync(readFileSync(new URL(`../../data/${f}`, import.meta.url))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const OFF = { on: false, x: 0, y: 0 };
// thumb(u): + along the wave, - back. Returns the nose, degrees, + along, by time standing.
async function rides(place, gear, waves, thumb, until) {
  await needAtlas(atlas, place); const f = field(place, {}), G = new Game({ field: f, air: airOf(f) }), all = []; G.set({ kind: 'surf', side: f.def.dir, start: 'tow', gear });
  for (let w = 0; w < waves; w++) { G.think(1e9); const D = G.ready().dir; G.ready(true); const X = new Controls({ scheme: 'one', real: true, assist: 'learn' }), H = []; G.start(); let u = 0;
    const input = { intent: X.intent, update: (dt, c) => { if (G.begun) u += dt; const x = thumb(u); return X.step(dt, [x ? { on: true, x: D * x, y: 0 } : OFF, OFF], { kind: 'surf', ...c }, c.mode === 'tow' && G.count % 60 < 20 && G.t > 0); } };
    for (let k = 0; k < 3000 && G.state === 'ride' && u < until; k++) { G.advance(1 / 60, input, 0); if (G.begun && G.state === 'ride') H.push([u, D * G.ride.headingNow() * 57.3]); } all.push({ H, u, cause: G.cause, at: t => H.find(q => q[0] >= t)?.[1] }); }
  return all; }
for (const [place, gear, waves] of [['steamer', 'longboard', 3], ['steamer', 'short', 3], ['waimea', 'semigun', 2]]) for (const most of [0.5, 1]) test(`thumb back ${most} for 4 s, ${gear} at ${place}: down the face, and he stops near straight in`, async () => {
  for (const r of await rides(place, gear, waves, u => u < 1.5 ? 0 : u < 2.5 ? 1 : u < 3 ? 0 : -most, 7)) { assert.ok(r.u >= 6.9, `${r.u} s, ${r.cause}`); assert.ok(r.at(3) > 25, `runs along first: ${r.at(3)}`); const all = r.H.filter(q => q[0] > 3).map(q => q[1]), end = Math.max(...r.H.filter(q => q[0] > 6).map(q => q[1])); assert.ok(end < 20 && Math.min(...all) > -20, `at most ${Math.min(...all)}, in the end up to ${end} degrees`); }
});
test('let go and pressed again the thumb turns him on, past straight in', async () => { const [a] = await rides('steamer', 'short', 1, u => u < 1.5 ? 0 : u < 2.5 ? 1 : u < 3 ? 0 : u < 4.6 ? -0.5 : u < 5.6 ? 0 : -1, 8.6), low = Math.min(...a.H.filter(q => q[0] > 5.6).map(q => q[1])); assert.ok(low < -35, `${low} degrees`); });
