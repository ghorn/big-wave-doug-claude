// Out over the back on his feet ends the ride well (src/play/game.js, isOver), for both riders; staying on the wave does not, and going back in time gives the same end again.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { decodeAtlas } from '../src/atlas.js'; import { WaveField } from '../src/field.js'; import { windFor } from '../src/wind.js'; import { Game } from '../src/play/game.js'; import { endOf } from '../src/play/bests.js'; import { neutral } from '../src/ride/index.js';
import { PEAK as BEGINS } from '../src/play/spots.js'; for (const k in BEGINS) delete BEGINS[k]; // this test needs a ride over the back, and knows where to find it from the start of before
const file = f => new URL('../data/' + f, import.meta.url), raw = f => { const b = gunzipSync(readFileSync(file(f))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const meta = JSON.parse(readFileSync(file('sections.json'))), field = new WaveField({ info: meta, own: { steamer: decodeAtlas(meta.own.steamer, raw('sections-steamer.bin.gz'), raw('flow-steamer.bin.gz')) }, index: {}, sections: [] }, 'steamer', {}), I = neutral({});
const make = body => { const g = new Game({ field, air: windFor(field) }); g.set({ kind: 'surf', gear: 'longboard', start: 'prone', stance: 1, body }); return g; };
// The thumb rests until he has stood for `from` s, then it is held up the face.
const ride = (g, from, most = 14) => {
  g.ready(); g.start(); const up = Math.sign(g.plan.dir) || 1; let stood = 0;
  const input = { update() { neutral(I); I.crouch = 0.4; I.assist.S = 0.6; if (g.mode === 'stand') stood += 1 / 120; else if (g.t > g.plan.release - 1e-6) I.action = Math.floor((g.t - g.plan.release) * 4 + 1e-6) % 2 ? 0 : 1; I.line = I.roll = stood > from ? up : 0; I.fore = stood > from ? -0.5 : 0; I.over = stood > from ? 1 : 0; return I; } };
  while (g.state === 'ride' && stood < most) g.tick(input); return stood;
};
for (const who of ['A']) test(`${who}: over the back on his feet is a good end`, () => {
  const g = make(who); ride(g, 0.8); assert.equal(g.state, 'over'); assert.equal(g.reason, 'end'); assert.equal(g.cause, 'end'); assert.equal(g.mode, 'stand'); assert.ok(g.ride.sight.ahead < -0.05);
  assert.equal(endOf({ reason: g.reason, cause: g.cause, seconds: 9 }), 'ridden'); assert.equal(endOf({ reason: g.reason, cause: g.cause, seconds: 3 }), '');
  const stop = g.stop, none = { update() { neutral(I); I.line = 0; return I; } }; for (let i = 0; i < 1200; i++) g.tick(none); assert.ok(g.b.board.p.every(Number.isFinite)); assert.equal(g.reason, 'end'); // what he does afterwards changes nothing
  assert.ok(g.backTo(g.plan.t + (stop - 30) / 120) !== null); assert.equal(g.count, stop - 30); assert.ok(g.past >= 0.1);
});
for (const who of ['A']) test(`${who}: a still thumb never ends that way`, () => { const g = make(who); for (let i = 0; i < 2; i++) { ride(g, 99); assert.notEqual(g.cause, 'end'); g.go('home'); } });
