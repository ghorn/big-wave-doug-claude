// What the thumb does on a wave as it is played: at Expert, on the rope to its end, "Edge as the hill allows" as the page has it, in every way of steering the page offers. The help is gone when the thumb comes.
// Measured over 12 waves each on 31 December 2026: at Steamer on the longboard all of these held on every wave. A full thumb along the wave for 3 s takes him over the back: that is what it asks, so nothing is promised there.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { Game } from '../../src/play/game.js'; import { Controls } from '../../src/input/controls.js'; import { HILL } from '../../src/input/asks.js'; import { LAWS } from '../../src/ride/laws.js'; import { field, airOf } from './helpers.mjs'; import { atlas } from '../helpers.mjs'; import { needAtlas } from '../../src/atlas.js';
atlas.get = async f => { const b = gunzipSync(readFileSync(new URL(`../../data/${f}`, import.meta.url))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const OFF = { on: false, x: 0, y: 0 }, FROM = 1, mid = a => [...a].sort((x, y) => x - y)[a.length >> 1], up = all => all.filter(r => r.up).length;
// thumb(s since the press): + along the wave, - back towards the shore. Degrees of the nose: + along
async function rides(place, gear, asks, waves, secs, thumb) {
  await needAtlas(atlas, place); const f = field(place, {}), G = new Game({ field: f, air: airOf(f) }), all = []; G.set({ kind: 'surf', side: f.def.dir, start: 'tow', gear, aid: 'expert' });
  for (let w = 0; w < waves; w++) { G.think(1e9); const D = G.ready().dir; G.ready(true); const X = new Controls({ scheme: 'one', real: true, assist: 'expert' }), r = { first: null, low: 999, against: 0, up: false, why: '', at: [] }; G.start(); let u = 0;
    const input = { intent: X.intent, update: (dt, c) => { if (G.begun) u += dt; const x = u > FROM ? thumb(u - FROM) : 0; return X.step(dt, [x ? { on: true, x: D * x, y: 0 } : OFF, OFF], { ...c, kind: 'surf', asks, waits: HILL }, false); } };
    for (let k = 0; k < 6000 && G.state === 'ride' && u < FROM + secs; k++) { G.advance(1 / 60, input, 0); if (G.state !== 'ride' || G.ride.mode !== 'stand' || u < FROM) continue; const n = D * G.ride.headingNow() * 57.3; if (r.first === null) { r.first = n; assert.equal(G.ride.wise, 0, 'nobody helps him any more'); } r.low = Math.min(r.low, n); r.at.push([u - FROM, n]); if (-G.ride.lat[0] * D > 0.3) r.against += 1 / 60; }
    r.up = u >= FROM + secs; r.why = r.up ? '' : `${G.reason} at ${(u - FROM).toFixed(1)} s`; r.turned = r.first - r.low; all.push(r); }
  return all; }
const N = 4, tell = all => all.map(r => `${Math.round(r.turned)} ${r.why}`).join(', ');
for (const { id, name } of LAWS) test(`${name}, longboard at Steamer`, async t => {
  const go = (secs, thumb) => rides('steamer', 'longboard', id, N, secs, thumb);
  await t.test('a gentle thumb along the wave for 3 s: he stays on it, does not lean against the thumb and does not dive', async () => { const all = await go(3, s => s < 3 ? 0.3 : 0); assert.equal(up(all), N, tell(all)); for (const r of all) { assert.ok(r.against < 0.5, `${r.against} s against the thumb`); assert.ok(r.low > 0, `nose at ${r.low} degrees`); } });
  await t.test('back: he turns down the face and stays on his feet, further for a longer thumb, and past straight in for a full one', async () => {
    const [flick, half, full] = [await go(3, s => s < 0.5 ? -1 : 0), await go(3, s => s < 1.5 ? -0.5 : 0), await go(3, s => s < 3 ? -1 : 0)], [a, b, c] = [flick, half, full].map(q => mid(q.map(r => r.turned)));
    for (const q of [flick, half, full]) assert.equal(up(q), N, tell(q)); assert.ok(a > 20, `${a} degrees for a flick`); assert.ok(b > a + 5 && c > b + 20, `${[a, b, c].map(Math.round)} degrees`); assert.ok(full.every(r => r.low < -20), 'past straight in: ' + full.map(r => Math.round(r.low))); });
  await t.test('let go and pressed again it turns him on', async () => { const all = await go(3.5, s => s < 1 ? -0.5 : s < 2 ? 0 : -1), on = all.map(r => { const n = q => r.at.find(p => p[0] >= q)?.[1]; return n(2) - n(3.4); }); assert.equal(up(all), N, tell(all)); assert.ok(on.every(d => d > 20), 'turned on by ' + on.map(Math.round)); });
});
// How many stay up is not promised here: with the flick 7 of 12 stood after 3 s, without a thumb 11 (Bite, 31 December 2026)
test('Mavericks, semigun: a full thumb down the face for half a second turns him', async () => { const all = await rides('mavericks', 'semigun', LAWS[0].id, 12, 3, s => s < 0.5 ? -1 : 0), turned = mid(all.map(r => r.turned)); assert.ok(turned > 15, `${turned} degrees: ${tell(all)}`); });
