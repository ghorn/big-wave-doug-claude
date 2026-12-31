// A full thumb held for 3 s away from the wave, on a big one, at Learn: he turns down the face and does not lean himself off the board.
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
await needAtlas(atlas, 'mavericks');
test('a full thumb down the face at Mavericks for 3 s: he turns, and stays on his feet', () => {
  const f = field('mavericks', {}), G = new Game({ field: f, air: airOf(f) }); G.set({ kind: 'surf', side: f.def.dir, start: 'tow', gear: 'semigun' });
  for (let w = 0; w < 3; w++) {
    G.think(1e9); const P = G.ready(); G.ready(true); const X = new Controls({ scheme: 'one', real: true, assist: 'learn' }), from = 2.5; G.start(); let u = 0, first = null, least = 9;
    const input = { intent: X.intent, update: (dt, c) => { if (G.begun) u += dt; const on = u > from; return X.step(dt, [{ on, x: on ? -P.dir : 0, y: 0 }, { on: false, x: 0, y: 0 }], { kind: 'surf', ...c }, c.mode === 'tow' && (G.count % 60) < 20 && G.t > 0); } };
    for (let k = 0; k < 2400 && G.state === 'ride' && u < from + 3; k++) { G.advance(1 / 60, input, 0); if (!G.begun || G.state !== 'ride' || u < from) continue; const nose = G.ride.headingNow() * P.dir; first ??= nose; least = Math.min(least, nose); }
    assert.ok(u >= from + 3, `wave ${w}: ${G.cause || G.ride.info.reason} after ${(u - from).toFixed(2)} s`); assert.ok(first - least > 0.3, `wave ${w}: turned only ${first - least} rad`);
  }
});
