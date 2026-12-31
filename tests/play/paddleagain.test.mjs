// Who chose to paddle paddles into every wave: after the last one of the list (src/play/paddles.js) the set begins again.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { Game } from '../../src/play/game.js'; import { LIST, ROWED } from '../../src/play/paddles.js';  import { field, airOf } from './helpers.mjs'; import { atlas } from '../helpers.mjs'; import { needAtlas } from '../../src/atlas.js';
ROWED.push('rincon', 'steamer'); // what the lists do at places where they are in use
for (const [place, gear] of [['rincon', 'funboard'], ['steamer', 'longboard']]) test(`paddling in at ${place}: the list does not run out`, async () => {
  atlas.get = async f => { const b = gunzipSync(readFileSync(new URL(`../../data/${f}`, import.meta.url))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }; await needAtlas(atlas, place);
  const f = field(place, {}), G = new Game({ field: f, air: airOf(f) }), list = LIST[place][gear][100].map(([w]) => w), last = list.at(-1), seen = []; G.set({ kind: 'surf', start: 'prone', gear });
  for (let n = 0; n < list.length + 3; n++) { G.think(1e9); const P = G.ready(); assert.ok(P.paddle, `wave ${P.wave}, start ${n + 1}: he does not paddle`); assert.ok(list.includes(P.wave)); assert.ok(P.start.speed < 2, 'he lies there and waits'); assert.equal(G.t, P.t); seen.push(P.wave); }
  assert.ok(seen.some((w, i) => i && w < seen[i - 1]), `begins again after ${last}: ${seen}`);
});
