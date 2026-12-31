// The place behind the boat: its wave (data/wake.bin.gz, src/wake.js), the ride on it without a rope, and that it goes over the same way twice. docs/WAKE.md. About a minute.
import { closeBy } from '../src/play/pocket.js';
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { Controls } from '../src/input/controls.js'; import { curve } from '../src/input/touch.js';
import { unpack, setWake } from '../src/waketable.js'; import { WakeSea, seaOf } from '../src/wake.js'; import { OpenSea } from '../src/sea.js'; import { windFor } from '../src/wind.js'; import { Game } from '../src/play/game.js'; import { OPEN } from '../src/places.js'; import { places } from '../src/play/places.js'; import { suggest } from '../src/ride/quiver.js'; import { PRESETS } from '../src/input/assist.js';
setWake(unpack(new Uint8Array(gunzipSync(readFileSync(new URL('../data/wake.bin.gz', import.meta.url))))));
const sea = s => new WakeSea('boat', s || {}), calm = { ms: 0.5 };
const thumb = (line, act, B = 1) => ({ roll: 0, fore: 0, twist: 0, hip: 0, wingYaw: 0, wingTilt: 0, hand: 0, over: 0, hers: 0, crouch: 0.35, sheet: 0.15, look: null, line, asks: 'turn', action: act ? 1 : 0, assist: { G: 1, B, H: 1, S: 0.6, R: 1 } });
const game = s => { const F = sea(s), G = new Game({ field: F, air: windFor(F) }); G.set({ kind: 'surf', board: null, start: 'tow', stance: 1, body: 'A', aid: 'learn' }); return G; };
const ride = (G, secs, { go = 5, line = () => 0, assist = {} } = {}) => { for (let i = 0; i < secs * 60 && G.state === 'ride'; i++) { const t = i / 60, I = thumb(line(t), t >= go && t < go + 0.1); Object.assign(I.assist, assist); G.advance(1 / 60, { intent: null, update: () => I }, 0); } return G; };
const place = G => G.field.inBoat(G.b.board.p[0], G.b.board.p[2], G.t, [0, 0]);

test('the wave is as high as those measured behind surf boats, within a third', () => {
  const F = sea({ load: 1, ...calm }); F.launch(0); const t = 60, b = F.boat(t), high = e => { let hi = -9, lo = 9; for (let a = -110; a < 5; a += 0.2) { const y = F.at(b.x + a, b.z + e, t, {}).y; hi = Math.max(hi, y); lo = Math.min(lo, y); } return hi - lo; };
  const near = high(10.4), far = high(34.1); assert.ok(near > 0.52 && near < 1.33, `10.4 m off ${near}`); assert.ok(far > 0.33 && far < 0.63, `34 m off ${far}`); // Marr et al. 2022, two boats full of ballast: 0.52 and 1.00 m, 0.33 and 0.47 m
});
test('it stands still behind the boat, and the water moves as its surface does', () => {
  const F = sea({ side: -1, ...calm }); F.launch(0); const P = (t, a, e) => { const b = F.boat(t); return F.at(b.x + a, b.z + F.side * e, t, {}); };
  for (const [a, e] of [[-5, 1.5], [-6, 2], [-9, 3]]) { const y = [40, 41.3, 47.7].map(t => P(t, a, e).y); assert.ok(Math.max(...y) - Math.min(...y) < 0.12, `${a} ${e}: ${y}`); }
const h = 0.02, b = { ...F.boat(33) }; let off = 0, all = 0; // over two steps of 2 cm in time: finer than the table's cells of 20 cm one would see its grain
  for (let a = -12; a < -1; a += 0.37) for (let e = -4; e < 4; e += 0.41) { const [p, q, r] = [33 - h, 33, 33 + h].map(t => F.rest(b.x + a, b.z + e, t, {})); off += ((r.y - p.y) / 2 / h - q.v) ** 2; all += q.v ** 2; } assert.ok(Math.sqrt(off / all) < 0.03, `${Math.sqrt(off / all)}`);
});
test('he drops the rope and stays, by his own weight on the board alone, on either side', () => {
  for (const side of [1, -1]) { const G = game({ side }); assert.equal(G.choice.gear, 'wake'); G.ready(); G.start(); ride(G, 4); assert.equal(G.mode, 'tow'); ride(G, 25, { go: 0 }); assert.equal(G.state, 'ride', `side ${side}: ${G.reason} after ${G.length}`); assert.equal(G.ride.tow, null); const [a, e] = place(G); assert.ok(a < -1 && a > -8 && e > 0 && e < 4, `${a} ${e}`); }
});
test('without letting go he rides on the rope', () => { const G = game(); G.ready(); G.start(); ride(G, 30, { go: 99 }); assert.equal(G.state, 'ride'); assert.equal(G.mode, 'tow'); });
test('a ride goes over the same way twice, and the next one begins on the rope again', () => {
  const G = game(); G.ready(); G.start(); ride(G, 9, { line: t => t > 6 && t < 6.5 ? 0.4 : 0 }); const rec = G.record?.(), at = [...G.b.board.p], n = G.count; assert.ok(rec); assert.ok(G.backTo(G.plan.t + (n - 1) / 120)); assert.ok(Math.hypot(...G.b.board.p.map((v, i) => v - at[i])) < 0.1, `${G.b.board.p} ${at}`);
  G.ready(); G.start(); ride(G, 1); assert.equal(G.mode, 'tow'); const [a] = place(G); assert.ok(a < -3 && a > -8, `${a}`);
});
test('it is in the list of places, and no other place knows of it', () => { assert.deepEqual(places().filter(p => p.wake).map(p => p.key), ['boat']); assert.equal(seaOf('flat', {}).constructor, OpenSea); assert.equal(suggest({ kind: 'surf', place: 'steamer', height: 1, start: 'tow', aid: 'learn' }), 'longboard'); assert.notEqual(suggest({ kind: 'surffoil', place: 'boat', height: 1, start: 'tow', aid: 'learn' }), 'wake'); });
test('the foil and the wing can be started there too', () => { for (const [kind, start] of [['surffoil', 'tow'], ['wing', 'kneel']]) { const F = sea(), G = new Game({ field: F, air: windFor(F) }); G.set({ kind, board: null, start, stance: 1, body: 'A', aid: 'learn' }); G.ready(); G.start(); ride(G, 3, { go: 99 }); assert.ok(G.b.board.p.every(Number.isFinite), kind); } });
test('the help with small bumps leaves him the wave: he feels its slope, and stays on Helped too', () => {
  const { G: g, B, H, S, R = 1 } = PRESETS.ride; for (const side of [1, -1]) { const G = game({ side }); G.set({ aid: 'ride' }); G.ready(); G.start(); assert.ok(G.ride.ocean.size < 2, `${G.ride.ocean.size}`); ride(G, 25, { go: 4, assist: { G: g, B, H, S, R } }); assert.equal(G.state, 'ride', `side ${side}: ${G.reason} after ${G.length}`); }
});
test('every board that is offered there keeps him up on every size of the wave', () => {
  for (const { name, load } of OPEN.boat.wake.sizes) for (const board of ['wake', 'fish', 'longboard']) { const G = game({ load }); G.set({ board }); assert.equal(G.choice.gear, board); G.ready(); G.start(); ride(G, 20, { go: 4 }); assert.equal(G.state, 'ride', `${name}, ${board}: ${G.reason} after ${G.length}`); }
});
test('half a thumb takes him out and in and he stays; a full one that is held ends the ride, at the boat or behind the wave', () => {
  // half the way of the thumb arrives here as 0.24: the controls square it. + is to the surf side
  const held = (line, side, load) => { const G = game({ side, load }); G.ready(); G.start(); ride(G, 7, { go: 3 }); const from = place(G)[1]; ride(G, 5, { go: 99, line: () => line * side }); const to = place(G)[1]; ride(G, 12, { go: 99, line: () => line * side }); return { G, moved: to - from }; };
  for (const side of [1, -1]) { const out = held(0.24, side), into = held(-0.24, side), still = held(0, side); assert.equal(out.G.state, 'ride', out.G.reason); assert.equal(into.G.state, 'ride', into.G.reason); assert.ok(out.moved - still.moved > 0.35 && still.moved - into.moved > 0.35, `${out.moved} ${still.moved} ${into.moved}`);
    assert.equal(held(-1, side).G.reason, 'boat'); const far = held(1, side).G; assert.equal(far.state, 'over'); assert.ok(place(far)[1] > 4); }
});
test('he is told in time that the boat is close, and not while he rides in his place', () => {
  for (const side of [1, -1]) { const G = game({ side }); G.ready(); G.start(); ride(G, 7, { go: 3 }); let first = null, calm = 9; for (let i = 0; i < 40; i++) { ride(G, 0.1, { go: 99 }); calm = Math.min(calm, G.nearsBoat()); } assert.equal(calm, 9); const t = G.t;
    for (let i = 0; i < 80 && G.state === 'ride'; i++) { ride(G, 0.1, { go: 99, line: () => -side }); if (first === null && G.nearsBoat() < 2.5) first = G.t - t; } assert.equal(G.reason, 'boat'); assert.ok(first !== null && G.t - t - first > 1, `${first} ${G.t - t}`); }
});
test('half a thumb in and out again and again does not throw him, on the large and on the medium wave', () => {
  for (const load of [1.2, 1]) for (const side of [1, -1]) { const G = game({ side, load }); G.ready(); G.start(); ride(G, 7, { go: 3 }); let k = 0; for (let i = 0; i < 16 && G.state === 'ride'; i++) { const l = [-0.24, 0.24, 0][k++ % 3]; ride(G, 1.3, { go: 99, line: () => l * side }); } assert.equal(G.state, 'ride', `${load} ${side} ${G.reason}`); }
});

// The rides above are given their line. This one is given a thumb, through the controls of the page: once nothing of it came through, and every other test was content.
const finger = (drag, go = 5, scheme = 'one', assist = 'learn') => { const C = new Controls({ scheme, assist, kind: 'surf', real: true }), E = [{ on: false, x: 0, y: 0 }, { on: false, x: 0, y: 0 }]; let t = 0;
  return { intent: C.intent, ends: E, update(dt, c) { t += dt; const d = drag(t); for (const e of E) { e.on = d !== 0; e.x = curve(d); } return C.step(dt, E, { ...c }, t >= go && t < go + 0.1); } }; };
test('the thumb itself moves him, through the controls of the page, both ways and on both sides', () => {
  for (const side of [1, -1]) { const at = d => { const G = game({ load: 1.2, side, ...calm }); assert.equal(G.field.side, side); G.ready(); G.start(); const I = finger(t => t > 12 ? d * side : 0); for (let i = 0; i < 15 * 60 && G.state === 'ride'; i++) G.advance(1 / 60, I, 0); assert.equal(G.state, 'ride', `${side} ${d}: ${G.reason}`); return place(G)[1]; };
    const none = at(0), out = at(0.5), inn = at(-0.5); assert.ok(out > none + 0.2, `side ${side}: out ${out}, none ${none}`); assert.ok(inn < none - 0.2, `side ${side}: in ${inn}, none ${none}`); }
});
test('a full thumb for three seconds, then let go: he comes home by himself, from the edge and from near the boat', () => {
  // always on the large wave; on the medium one a full thumb out may now and then carry him off (1 of 14 rides)
  for (const [load, least] of [[1.2, 4], [1, 3]]) { let up = 0; const how = []; for (const side of [1, -1]) for (const way of [1, -1]) { const G = game({ side, load }); G.ready(); G.start(); const I = finger(t => t > 11 && t < 14 ? way * side : 0); let was = 0; for (let i = 0; i < 30 * 60 && G.state === 'ride'; i++) { G.advance(1 / 60, I, 0); if (i === 11 * 60) was = place(G)[1]; } how.push(`${side} ${way} ${G.reason}`); if (G.state !== 'ride') continue; up++; const e = place(G)[1]; assert.ok(Math.abs(e - was) < 0.8, `${load} ${side} ${way}: ${was} before, then ${e}`); } assert.ok(up >= least, `${load}: ${how.join(', ')}`); }
});
test('the word about the boat comes when the thumb takes him there, and not on his way home', () => { assert.equal(closeBy(0, 1), 0); assert.equal(closeBy(0.25, 1), 0); assert.ok(closeBy(-1, 1) > closeBy(-0.25, 1) && closeBy(-0.25, 1) > 0); assert.ok(closeBy(0, 0) > 2); });
