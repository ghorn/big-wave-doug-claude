// Thumb pulled straight back, on a big fast wave, at Learn: within half a second he leans back on his tail and the nose comes up, and he stays on his feet for the 3 s.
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
const ride = y => {
  const f = field('mavericks', {}), G = new Game({ field: f, air: airOf(f) }), OFF = { on: false, x: 0, y: 0 }, out = []; G.set({ kind: 'surf', side: f.def.dir, start: 'tow', gear: 'semigun' });
  for (let w = 0; w < 4; w++) {
    G.think(1e9); G.ready(); G.ready(true); const X = new Controls({ scheme: 'one', real: true, assist: 'learn' }), from = 2.5; G.start(); let u = 0, soon = null;
    const input = { intent: X.intent, update: (dt, c) => { if (G.begun) u += dt; return X.step(dt, [y && u > from ? { on: true, x: 0, y } : OFF, OFF], { kind: 'surf', ...c }, c.mode === 'tow' && (G.count % 60) < 20 && G.t > 0); } };
    for (let k = 0; k < 2400 && G.state === 'ride' && u < from + 3; k++) { G.advance(1 / 60, input, 0); if (soon === null && G.begun && u >= from + 0.5) soon = { nose: G.ride.long[2] * 57.3, back: G.ride.long[4] * 57.3 }; }
    out.push({ ...soon, up: u >= from + 3 });
  }
  return out;
};
test('thumb back at Mavericks: the tail digs in within half a second', () => {
  const none = ride(0), back = ride(-1), mean = f => back.reduce((a, q, i) => a + f(q) - f(none[i]), 0) / back.length;
  assert.ok(back.every(q => q.up), 'thrown off'); assert.ok(mean(q => q.back) < -9, `body ${mean(q => q.back)} degrees`); assert.ok(mean(q => q.nose) > 0.5, `nose ${mean(q => q.nose)} degrees`);
});
