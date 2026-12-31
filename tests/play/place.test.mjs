// A full thumb along the wave for 3 s and then let go, at Steamer on the shortboard, at Learn: he keeps his place on the wave and is not left behind on the flat.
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
for (const from of [0.5, 1.5]) test(`let go after a full turn from ${from} s at Steamer, on the shortboard: most waves carry him on`, () => {
  const f = field('steamer', {}), G = new Game({ field: f, air: airOf(f) }), OFF = { on: false, x: 0, y: 0 }, times = []; G.set({ kind: 'surf', side: f.def.dir, start: 'tow', gear: 'short' });
  for (let w = 0; w < 8; w++) {
    G.think(1e9); const P = G.ready(); G.ready(true); const X = new Controls({ scheme: 'one', real: true, assist: 'learn' }); G.start(); let u = 0;
    const input = { intent: X.intent, update: (dt, c) => { if (G.begun) u += dt; const on = u > from && u < from + 3; return X.step(dt, [on ? { on, x: P.dir, y: 0 } : OFF, OFF], { kind: 'surf', ...c }, c.mode === 'tow' && (G.count % 60) < 20 && G.t > 0); } };
    for (let k = 0; k < 3000 && G.state === 'ride' && u < from + 14; k++) G.advance(1 / 60, input, 0);
    times.push(u);
  }
  assert.ok(times.filter(t => t >= from + 14).length >= 6, 'seconds up: ' + times.map(t => t.toFixed(1)).join(' '));
});
