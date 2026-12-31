// A thumb held still up the wave at Mavericks, small, half and full, from early and late in the ride, at Expert, in Bite and in Curve: the edge he asks for and the one he goes for stay on the side of the thumb, or flat. The hill and his speed take from it and never turn it round.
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
for (const asks of ['bite', 'curve']) for (const much of [0.2, 0.5, 1]) test(`thumb still at ${much}, ${asks}: he never goes for an edge to the other side`, () => {
  const f = field('mavericks', {}), G = new Game({ field: f, air: airOf(f) }), OFF = { on: false, x: 0, y: 0 }; G.set({ kind: 'surf', side: f.def.dir, aid: 'expert', start: 'tow', gear: 'semigun' }); let seen = 0;
  for (let w = 0; w < 2; w++) for (const from of [1.5, 4]) {
    G.think(1e9); const P = G.ready(); G.ready(true); const X = new Controls({ scheme: 'one', real: true, assist: 'expert' }); G.start(); let u = 0;
    const input = { intent: X.intent, update: (dt, c) => { if (G.begun) u += dt; return X.step(dt, [u > from ? { on: true, x: much * P.dir, y: 0 } : OFF, OFF], { ...c, kind: 'surf', asks, waits: true }, c.mode === 'tow' && (G.count % 60) < 20 && G.t > 0); } };
    for (let k = 0; k < 2400 && G.state === 'ride' && u < from + 3; k++) { G.advance(1 / 60, input, 0); const r = G.ride; if (!G.begun || G.state !== 'ride' || r.mode !== 'stand' || u < from + 0.1) continue; seen++; assert.equal(r.turning.show.law.id, asks); for (const [what, edge] of [['asks for', r.edge], ['is let to ask for', r.edge * r.set], ['goes for', r.edgeF]]) assert.ok(edge * P.dir > -1e-6, `wave ${w}, ${(u - from).toFixed(2)} s: he ${what} ${(edge * P.dir * 57.3).toFixed(1)} degrees`); }
  }
  assert.ok(seen > 200, `only ${seen} steps`);
});
