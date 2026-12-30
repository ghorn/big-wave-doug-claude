// On the rope behind the ski, with a real thumb pad in front: docs/TOW.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { field, atlas } from './helpers.mjs';
import { decodeAtlas } from '../src/atlas.js';
import { windFor } from '../src/wind.js';
import { Game } from '../src/play/game.js';
import { Controls } from '../src/input/controls.js';
import { RUN, LEAD } from '../src/play/spots.js';

const deg = 180 / Math.PI;
const make = (place, aid = 'learn', body = 'A') => { const F = field(place, {}), G = new Game({ field: F, air: windFor(F) }); G.set({ kind: 'surf', board: null, start: 'tow', stance: 1, body, aid }); return G; };
// push: the thumb, -1 to 1, by s since the start. Gives how far round he was at each frame on the rope, degrees, and how the ride went on
function tow(G, push, secs = 30) {
  const C = new Controls({ scheme: 'one', assist: G.choice.aid, kind: 'surf', real: true }), E = [{ on: false, x: 0, y: 0 }, { on: false, x: 0, y: 0 }], P = G.plan, off = []; let t = 0;
  G.start(); const I = { intent: C.intent, update(dt, c) { const x = push(t); t += dt; E[0].on = x !== 0; E[0].x = x; return C.step(dt, E, { ...c, kind: 'surf', wave: { dir: P.dir, speed: P.crest, open: P.dir }, asks: 'turn', steers: !!G.ride.tow?.rides }); } };
  while (G.state === 'ride' && t < secs) { G.advance(1 / 60, I, 0); if (G.ride.tow) off.push((G.rope_?.off ?? 0) * deg); }
  return { off, ride: G.t - P.release, at: s => off[Math.min(off.length - 1, Math.round(s * 60))] };
}

test('the thumb takes him out beside the ski, he stays there, and without it he comes back', () => {
  const G = make('mavericks'); G.ready();
  for (const x of [1, -1]) {
    if (x < 0) { const H = make('mavericks'); H.ready(); const r = tow(H, () => x, 5.4); assert.ok(r.at(3) < -14 && r.at(4) < -14, `left: ${r.at(4)}, ${r.at(5.3)}`); assert.ok(Math.max(...r.off.map(Math.abs)) < 50); continue; }
    const r = tow(G, t => t < 2.6 ? 1 : 0, 5.4); assert.ok(r.at(2.6) > 11, `right after 2.6 s: ${r.at(2.6)}`); assert.ok(Math.abs(r.at(5.4)) < 12, `back: ${r.at(5.4)}`);
  }
  const H = make('mavericks'); H.ready(); const r = tow(H, () => 0.5, 5.4); assert.ok(r.at(3.5) > 6 && r.at(3.5) < 20, `half: ${r.at(3.5)}`);
});

test('nobody who leaves the thumb alone falls on the rope, and nobody waits on the second wave', () => {
  for (const place of ['mavericks', 'nazare']) { const G = make(place); let sum = 0;
    for (let i = 0; i < 4; i++) { const P = G.ready(), was = LEAD.own[place] ?? LEAD.tow; assert.ok(P.release - P.t < was + (i ? RUN.next : RUN.secs) + 0.2, `${place}: ${P.release - P.t} s on the rope`); const r = tow(G, () => 0); assert.ok(r.ride > 0, `${place}, wave ${i}: fell on the rope`); sum += r.ride; }
    assert.ok(sum / 4 > 6, `${place}: ${sum / 4} s a ride`); }
});

test('the same thumbs give the same tow again', () => {
  const G = make('mavericks'); G.ready(); tow(G, t => Math.sin(1.5 * t), 7); const t = G.plan.t + 5; G.moments.clear(); G.backTo(t); const a = [...G.b.board.p]; G.moments.clear(); G.backTo(t); assert.deepEqual([...G.b.board.p], a);
});

test('the same wave again: no longer than the first time, and it is known as the same wave', () => {
  const G = make('mavericks'), P = G.ready(), a = P.release - P.t, p = P.peak, m = P.mark; const Q = G.ready(true); assert.ok(a > 5 && Q.release - Q.t < a + 0.01, `${a} s, then ${Q.release - Q.t} s`); assert.equal(Q.release, P.release); assert.equal(Q.peak, p); assert.equal(Q.mark, m);
  const R = G.ready(true); assert.deepEqual([R.t, R.start.x, R.start.z], [Q.t, Q.start.x, Q.start.z]); // and not a little shorter each time
});
test('Calm keeps the short rope: it does not throw him, with a thumb or without, and a change of body on the same wave changes the rope', () => {
  for (const place of ['mavericks', 'nazare']) for (const x of [0, 1, -1]) { const G = make(place, 'learn', 'C'); G.ready(); const r = tow(G, () => x); assert.ok(r.ride > 0, `${place} ${x}: fell on the rope`); assert.ok(G.plan.release - G.plan.t < 1.7 && !G.plan.start.rides); }
  const G = make('mavericks'); while (!G.think(1e9)); const a = G.ready(); G.choice.body = 'C'; G.ride = null; const c = G.ready(true); assert.equal(c.t, a.t + 4.5); assert.equal(c.mark, a.mark); assert.ok(!c.start.rides && !c.start.gains); G.choice.body = 'A'; G.ride = null; assert.ok(G.ready(true).start.rides);
});
test('a thumb held along the wave on the rope does not cost him the wave after he lets go', () => {
  const raw = f => { const b = gunzipSync(readFileSync(new URL('../data/' + f, import.meta.url))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
  (atlas.own ||= {}).steamer ||= decodeAtlas(atlas.info.own.steamer, raw('sections-steamer.bin.gz'), raw('flow-steamer.bin.gz')); // it ran off the shoulder within 1 to 3 s when the ski drove straight on
  const G = make('steamer'), all = []; for (let i = 0; i < 8; i++) { const P = G.ready(), r = tow(G, t => t > 0.3 ? 0.5 * P.dir : 0, 18); all.push(r.ride); } // about one wave in twenty still ends early, and would not without the steering
  assert.ok(all.filter(s => s > 10).length >= 7, `s after the release: ${all}`);
});
test('on a fast wave a board picked by hand keeps the short rope, and the suggested one gets the long one', () => {
  for (const [board, long] of [[null, true], ['fish', false], ['tow7', false]]) { const G = make('nazare'); G.set({ board }); G.ready(); assert.equal(!!G.plan.start.rides, long, `${board}`); }
});
test('Raw and Expert keep the short rope', () => { for (const aid of ['raw', 'expert', 'ride']) { const G = make('mavericks', aid); G.ready(); assert.equal(!!G.plan.start.rides, aid === 'ride', aid); } });
test('without a thumb he is let go as from the short rope: height, speed and nose', () => {
  const raw = f => { const b = gunzipSync(readFileSync(new URL('../data/' + f, import.meta.url))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
  (atlas.own ||= {}).steamer ||= decodeAtlas(atlas.info.own.steamer, raw('sections-steamer.bin.gz'), raw('flow-steamer.bin.gz'));
  for (const place of ['steamer', 'mavericks']) { const G = make(place), sum = [0, 0, 0]; for (let i = 0; i < 6; i++) { while (!G.think(1e9)); const P = G.next, at = []; for (const on of [false, true]) { RUN.on = on; G.next = P; G.plan = null; G.ready(); let last = null; const C = new Controls({ scheme: 'one', assist: 'learn', kind: 'surf', real: true }), E = [{ on: false, x: 0, y: 0 }, { on: false, x: 0, y: 0 }], I = { intent: C.intent, update: (dt, c) => C.step(dt, E, { ...c, kind: 'surf', wave: { dir: P.dir, speed: P.crest, open: P.dir }, asks: 'turn' }) }; G.start(); while (G.state === 'ride' && G.ride.tow) { last = [G.b.board.p[1], Math.hypot(G.vel[0], G.vel[2]), G.ride.headingNow() * deg * P.dir]; G.advance(1 / 60, I, 0); } at.push(last); } RUN.on = true; at[0].forEach((v, k) => sum[k] += (at[1][k] - v) / 6); G.t = P.release + 14; G.next = null; }
    assert.ok(Math.abs(sum[0]) < 0.35 && Math.abs(sum[1]) < 0.8 && Math.abs(sum[2]) < 7, `${place}: ${sum.map(v => v.toFixed(2))} m, m/s, degrees off`); }
});
test('the word for letting go comes from the water: not at once, before the usual moment, and the dot never goes to the other side', () => {
  const G = make('nazare'), P = G.ready(), C = new Controls({ scheme: 'one', assist: 'learn', kind: 'surf', real: true }), E = [{ on: true, x: P.dir, y: 0 }, { on: false, x: 0, y: 0 }]; let at = NaN, t = 0, least = 0; assert.equal(G.lifted(), false); G.start();
  const I = { intent: C.intent, update(dt, c) { t += dt; return C.step(dt, E, { ...c, kind: 'surf', wave: { dir: P.dir, speed: P.crest, open: P.dir }, asks: 'turn', steers: !!G.ride.tow?.rides }); } };
  while (G.state === 'ride' && G.ride.tow) { G.advance(1 / 60, I, 0); if (!(at >= 0) && G.lifted()) at = P.release - G.t; if (t > 0.2 && G.ride.tow && G.gauge) least = Math.min(least, G.gauge.ask * P.dir); }
  assert.ok(at > 0.2 && at < 5, `lifted ${at} s before the usual moment`); assert.ok(least > -1e-6, `the dot went to ${least}`); assert.equal(G.lifted(), false);
});
