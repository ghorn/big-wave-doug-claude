// A full thumb for 3 s that comes down at .5, 1.5, 2.5 or 4 s of the ride, and is then let go: how long he stays up after it came down, s, mean of so many waves, and how many are still up at the end. node tools/pushes.mjs [place] [board] [help: learn, ride, raw] [waves] [along or away]
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Game } from '../src/play/game.js';
import { Controls } from '../src/input/controls.js';
import { needAtlas } from '../src/atlas.js';
import { atlas } from '../tests/helpers.mjs';
import { field, airOf } from '../tests/play/helpers.mjs';
const [, , place = 'steamer', gear = 'longboard', help = 'learn', waves = 12, way = 'along'] = process.argv, OFF = { on: false, x: 0, y: 0 }, LONG = 12, side = way === 'away' ? -1 : 1;
atlas.get = async f => { const b = gunzipSync(readFileSync(new URL('../data/' + f, import.meta.url))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
await needAtlas(atlas, place);
for (const from of [0.5, 1.5, 2.5, 4]) {
  const f = field(place, {}), G = new Game({ field: f, air: airOf(f) }), up = [], why = {}; let early = 0; G.set({ kind: 'surf', side: f.def.dir, start: 'tow', gear });
  for (let w = 0; w < +waves; w++) {
    G.think(1e9); const P = G.ready(); G.ready(true); const X = new Controls({ scheme: 'one', real: true, assist: help }); G.start(); let u = 0;
    const input = { intent: X.intent, update: (dt, c) => { if (G.begun) u += dt; const on = u > from && u < from + 3; return X.step(dt, [on ? { on, x: side * P.dir, y: 0 } : OFF, OFF], { kind: 'surf', ...c }, c.mode === 'tow' && (G.count % 60) < 20 && G.t > 0); } };
    for (let k = 0; k < 3600 && G.state === 'ride' && u < from + LONG; k++) G.advance(1 / 60, input, 0);
    if (u < from) { early++; continue; } up.push(u - from); const c = G.state === 'ride' ? 'up' : G.cause; why[c] = (why[c] || 0) + 1;
  }
  console.log(`${place} ${gear} ${help} ${way} from ${from} s: ${(up.reduce((a, b) => a + b, 0) / Math.max(1, up.length)).toFixed(1)} s of ${LONG}, ${JSON.stringify(why)}${early ? `, ${early} down before the push` : ''}`);
}
