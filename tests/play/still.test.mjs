// A thumb held still up the wave at Mavericks, small, half and full, from early and late in the ride: the lean he goes for stays on the side of the thumb, or upright. What helps him takes from it and never leans him the other way.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Game } from '../../src/play/game.js';
import { Controls } from '../../src/input/controls.js';
import { needAtlas } from '../../src/atlas.js';
import { atlas } from '../helpers.mjs';
import { field, airOf } from './helpers.mjs';
atlas.get = async f => { const b = gunzipSync(readFileSync(new URL('../../data/' + f, import.meta.url))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
await needAtlas(atlas, 'mavericks');
for (const help of ['learn', 'ride']) for (const much of [0.2, 0.5, 1]) test(`thumb still at ${much}, ${help}: he never leans to the other side for it`, () => {
  const f = field('mavericks', {}), G = new Game({ field: f, air: airOf(f) }), OFF = { on: false, x: 0, y: 0 }; G.set({ kind: 'surf', side: f.def.dir, start: 'tow', gear: 'semigun' }); let seen = 0;
  for (let w = 0; w < 2; w++) for (const from of [1.5, 4]) {
    G.think(1e9); const P = G.ready(); G.ready(true); const X = new Controls({ scheme: 'one', real: true, assist: help }); G.start(); let u = 0;
    const input = { intent: X.intent, update: (dt, c) => { if (G.begun) u += dt; return X.step(dt, [u > from ? { on: true, x: much * P.dir, y: 0 } : OFF, OFF], { kind: 'surf', ...c }, c.mode === 'tow' && (G.count % 60) < 20 && G.t > 0); } };
    for (let k = 0; k < 2400 && G.state === 'ride' && u < from + 3; k++) { G.advance(1 / 60, input, 0); const r = G.ride; if (!G.begun || G.state !== 'ride' || r.mode !== 'stand' || u < from + 0.1) continue; seen++; const wish = r.wished * P.dir; assert.ok(wish > -1e-6, `wave ${w}, ${(u - from).toFixed(2)} s: ${(wish * 57.3).toFixed(1)} degrees`); }
  }
  assert.ok(seen > 200, `only ${seen} steps`);
});
