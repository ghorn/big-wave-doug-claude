// A full thumb held along the wave, from early or late in the ride: he levels off on the face and stays there. To bring the nose down he leans back against the thumb for a moment, but not for long, and he does not dive.
import './short-rope.mjs'; import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Game } from '../../src/play/game.js';
import { Controls } from '../../src/input/controls.js';
import { needAtlas } from '../../src/atlas.js';
import { atlas } from '../helpers.mjs';
import { field, airOf } from './helpers.mjs';
atlas.get = async f => { const b = gunzipSync(readFileSync(new URL('../../data/' + f, import.meta.url))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
await needAtlas(atlas, 'steamer');
for (const help of ['learn', 'ride']) for (const from of [0.5, 2.5]) test(`a full thumb held along the wave for 5 s from ${from} s, ${help}: on the wave, and no dive`, () => {
  const f = field('steamer', {}), G = new Game({ field: f, air: airOf(f) }); G.set({ kind: 'surf', side: f.def.dir, start: 'tow', gear: 'longboard' });
  for (let w = 0; w < 4; w++) {
    G.think(1e9); const P = G.ready(); G.ready(true); const X = new Controls({ scheme: 'one', real: true, assist: help }); G.start(); let u = 0, back = 0, low = 9;
    const input = { intent: X.intent, update: (dt, c) => { if (G.begun) u += dt; const on = u > from; return X.step(dt, [{ on, x: on ? P.dir : 0, y: 0 }, { on: false, x: 0, y: 0 }], { kind: 'surf', ...c }, c.mode === 'tow' && (G.count % 60) < 20 && G.t > 0); } };
    for (let k = 0; k < 2400 && G.state === 'ride' && u < from + 5; k++) { G.advance(1 / 60, input, 0); const r = G.ride; if (!G.begun || G.state !== 'ride' || r.mode !== 'stand' || u < from + 1.2) continue; if (-r.lat[0] * P.dir > 0.3) back += 1 / 60; low = Math.min(low, r.headingNow() * P.dir); }
    assert.ok(u >= from + 5, `wave ${w}: ${u} s, ${G.cause || G.ride.info.reason}`); assert.ok(back < 1.2, `wave ${w}: ${back} s leaning back against the thumb`); assert.ok(low > 0, `wave ${w}: nose ${low} rad, down the face and past it`);
  }
});
