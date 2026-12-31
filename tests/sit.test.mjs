// Sitting down on the board: with his own muscles and what floats him, on every board; it can go wrong; and whoever never asks for it rides as before.
import test from 'node:test'; import assert from 'node:assert/strict'; import { createRide, neutral } from '../src/ride/index.js'; import { sine } from '../src/ride/synthetic.js'; import { SIT } from '../src/ride/prone.js'; import { Press, NAMES } from '../src/input/deed.js'; import { Game } from '../src/play/game.js'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { decodeAtlas } from '../src/atlas.js'; import { WaveField } from '../src/field.js'; import { windFor } from '../src/wind.js';
const on = (gear, sea, speed = 4.5) => { const R = createRide({ kind: 'surf', gear, ocean: sine({ period: 5, ...sea }) }); R.reset({ x: 0, z: 0, heading: 0, speed, start: 'stand', t: 0 }); R.hand_ = neutral(); R.hand_.assist = { G: 1, B: 1, H: 1, S: 1 }; R.at_ = 0; return R; };
const go = (R, secs, each) => { for (let i = 0; i < Math.round(secs * 120) && R.mode !== 'swim'; i++) { R.hand_.deed = each?.(R) ?? null; R.step(R.at_, 1 / 120, R.hand_); R.at_ += 1 / 120; } return R; }, sits = R => { let asked = false; return go(R, 6, r => !asked && r.deed === 'sit' ? (asked = true, 'sit') : null); };
const flat = { height: 0.01, dir: 0 }, tilt = R => Math.abs(Math.asin(R.R[5])) * 57.3;
for (const gear of ['longboard', 'funboard', 'gun', 'fish', 'short']) test(`${gear}: he sits down and stays, on flat water and on a small wave`, () => {
  for (const sea of [flat, { height: 0.8, dir: 0.8 }, { height: 0.8, dir: 2.4 }]) { const R = sits(on(gear, sea)); assert.equal(R.mode, 'sit', R.reason); let most = 0; go(R, 20, r => { most = Math.max(most, tilt(r)); return null; }); assert.equal(R.mode, 'sit', R.reason); assert.ok(most < 15, 'rolls ' + most); }
});
test('the smaller the board, the deeper he sits', () => {
  const deep = g => { const R = go(sits(on(g, flat)), 5); return R.Xr[1]; }, [gun, fun, short] = ['gun', 'funboard', 'short'].map(deep); assert.ok(gun > fun && fun > short, [gun, fun, short].join()); assert.ok(gun - short > 0.1);
});
test('he goes down smoothly, and halfway he can change his mind', () => {
  const R = on('longboard', flat); let was = null, jump = 0, back = false; go(R, 6, r => { if (was !== null) jump = Math.max(jump, Math.abs(r.Vr[1] - was)); was = r.Vr[1]; return r.deed === 'sit' && !back ? 'sit' : null; }); assert.equal(R.mode, 'sit'); assert.ok(jump < 0.4, 'his weight never jumps: ' + jump);
  const Q = on('longboard', flat, 6); go(Q, 6, r => r.deed === 'sit' && !back ? (back = true, 'sit') : r.mode === 'popup' && r.deed === 'stand' && r.rise < 0.7 ? 'stand' : r.mode === 'stand' && back ? (r.stood = true, null) : null); assert.ok(Q.stood, 'he stood again');
});
test('the word follows his speed, and does not flicker', () => {
  const R = on('gun', flat, 9), said = []; go(R, 4, r => { const d = r.deed; if (d && d !== said.at(-1)) said.push(d); return null; }); assert.deepEqual(said.filter(d => d !== 'stand'), ['lie', 'sit'].slice(said[0] === 'sit' ? 1 : 0)); assert.ok(SIT.word[1] > SIT.word[0]); assert.equal(NAMES.sit, 'Sit down');
  const P = new Press(); P.can = { deed: 'sit', bail: true, knows: true }; for (let i = 0; i < 60; i++) P.step(1 / 60, false); P.step(1 / 60, true); assert.equal(P.step(1 / 60, false).deed, 'sit');
});
const file = f => new URL('../data/' + f, import.meta.url), raw = f => { const b = gunzipSync(readFileSync(file(f))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }, meta = JSON.parse(readFileSync(file('sections.json'))), field = new WaveField({ info: meta, own: { steamer: decodeAtlas(meta.own.steamer, raw('sections-steamer.bin.gz'), raw('flow-steamer.bin.gz')) }, index: {}, sections: [] }, 'steamer', {}), game = gear => { const g = new Game({ field, air: windFor(field) }); g.set({ kind: 'surf', gear, start: 'prone', stance: 1, body: 'A' }); g.ready(); return g; };
test('outside the break he waits for as long as he likes; where the waves break they take him', () => {
  const g = game('gun'), P = g.plan, at = (out, k) => { const R = g.ride; R.reset({ x: P.start.x - out, z: P.start.z + 5 * k, heading: 0, speed: 4, start: 'stand', t: P.t + 7 * k }); R.at_ = P.t + 7 * k; R.hand_ = neutral(); R.hand_.assist = { G: 1, B: 1, H: 1, S: 0.6 }; let asked = false; go(R, 55, r => !asked && r.deed === 'sit' ? (asked = true, 'sit') : null); assert.ok(asked); return R.mode; };
  assert.deepEqual([0, 1, 3].map(k => at(60, k)), ['sit', 'sit', 'sit']); assert.ok([1, 3].some(k => at(-5, k) === 'swim'), 'inside');
});
test('he runs out on the shoulder, sits down, and that ends the ride well', () => {
  const g = game('short'), I = neutral({}), up = Math.sign(g.plan.dir) || 1; let stood = 0, asked = false; g.start();
  const input = { update() { neutral(I); I.crouch = 0.4; I.assist.S = 0.6; I.deed = null; if (g.mode === 'stand') stood += 1 / 120; else if (g.t > g.plan.release - 1e-6 && !stood) I.action = Math.floor((g.t - g.plan.release) * 4 + 1e-6) % 2 ? 0 : 1; if (stood > 1.5) { I.roll = I.line = 0.45 * up; I.fore = -0.7; if (!asked && g.can().deed === 'sit') { asked = true; I.deed = 'sit'; } } return I; } };
  for (let i = 0; i < 40 * 120 && g.state === 'ride'; i++) g.tick(input); assert.ok(asked); assert.equal(g.reason, 'end'); assert.equal(g.mode, 'sit'); for (let i = 0; i < 600; i++) g.tick(input); assert.equal(g.mode, 'sit', 'and he goes on sitting there');
});
test('nobody who lies on his board for good, flies or holds a wing is asked to sit', () => {
  for (const [kind, gear] of [['surf', 'boogie'], ['surf', 'lounger'], ['surffoil', undefined], ['wing', undefined]]) { const R = createRide({ kind, gear, ocean: sine({ height: 0.01, period: 5, dir: 0 }) }); assert.ok(!R.seats, kind + ' ' + gear); }
});
test('after a ride that ended well the button is his for as long as he stands, and a press too fast waits', () => {
  const g = { state: 'over', reason: 'end', mode: 'stand', ride: { seats: true }, field: {}, sitting: false }, may = o => Game.prototype.sitsAfter.call({ ...g, ...o }); assert.ok(may({})); for (const o of [{ state: 'ride' }, { reason: 'swept' }, { mode: 'swim' }, { sitting: true }, { ride: { seats: false } }, { field: { table: [] } }]) assert.ok(!may(o), JSON.stringify(o));
});
test('the page praises a ride that ends seated, the first time and then every fourth', async () => { const { seated } = await import('../src/play/words.js'); const L = [...Array(13).keys()].map(seated); assert.deepEqual(L.map(l => !!l), L.map((_, i) => i % 4 === 0)); assert.ok(new Set(L.filter(Boolean)).size > 2); for (const l of L) assert.ok(l.length <= 40, l); });
