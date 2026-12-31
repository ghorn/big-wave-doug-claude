// Turning a surfboard while he lies, by the thumb (veers() and VEER in src/ride/prone.js)
import test from 'node:test'; import assert from 'node:assert/strict'; import { createRide } from '../../src/ride/index.js'; import { flat, slope } from '../../src/ride/synthetic.js';
const none = { G: 0, B: 0, H: 0, S: 0 }, D = 180 / Math.PI, go = (gear, ocean, speed, line, secs = 3) => { const r = createRide({ kind: 'surf', gear, ocean }); r.reset({ start: 'prone', speed, heading: 0 }); r.most = 0; for (let i = 0; i < secs * 120; i++) { r.step(i / 120, 1 / 120, { line, action: 0, roll: 0, assist: none }); r.tilts = Math.max(r.tilts || 0, Math.abs(r.lat[2])); } return r; };
test('lying down the wave the thumb turns every board to its side, either way, more thumb no less, and nobody is thrown', () => {
  for (const gear of ['gun9', 'short', 'longboard']) for (const [a, v] of [[0.09, 2.5], [0.17, 3], [0.26, 6], [0.35, 8], [0.52, 8]]) { const free = go(gear, slope({ angle: a }), v, 0), half = go(gear, slope({ angle: a }), v, 0.5), full = go(gear, slope({ angle: a }), v, 1), back = go(gear, slope({ angle: a }), v, -1), h = r => (r.headingNow() - free.headingNow()) * D, at = `${gear} ${a}`;
    for (const r of [half, full, back]) { assert.equal(r.mode, 'prone', at); assert.ok(r.tilts * D < 25, `${at}: tilted ${r.tilts * D}`); } assert.ok(h(full) > 0.5 && h(full) > h(half) && h(half) > h(back) && h(back) < -0.5, `${at}: ${h(half)} ${h(full)} ${h(back)}`); assert.ok(h(full) < 16, `${at}: ${h(full)}`); assert.ok(full.U > free.U - 0.8, `${at}: ${full.U} of ${free.U} m/s`); }
});
test('on still water it is his arms that turn him, and without strokes nothing does', () => {
  const a = go('longboard', flat(), 0, 1, 2), b = go('longboard', flat(), 0, -1, 2); assert.ok((a.headingNow() - b.headingNow()) * D > 3 /* which arm pulls first makes one side come round further */, `${a.headingNow() * D} ${b.headingNow() * D}`);
});
test('his way follows the board: whoever holds the thumb goes on round, and never fights a turn that the water gives him', () => {
  for (const s of [1, -1]) { const g = ocean => [1, 2, 3].map(t => go('longboard', ocean, 6, s, t).headingNow() * D * s), a = g(slope({ angle: 0.26 })); assert.ok(a[1] > a[0] && a[2] > a[1], `${a}`); }
  const r = createRide({ kind: 'surf', gear: 'gun9', ocean: flat() }); r.reset({ start: 'prone', speed: 6, heading: 0 }); r.step(0, 1 / 120, { line: 1, action: 0, roll: 0, assist: none }); r.bound = r.headingNow() + 0.3; for (let i = 1; i < 180; i++) r.step(i / 120, 1 / 120, { line: 1, action: 0, roll: 0, assist: none }); assert.ok(Math.abs(r.bound - r.headingNow()) < 0.05, `${r.bound} ${r.headingNow()}`);
});
test('getting up he lets go of it smoothly, as fast as he rises into the lean of the thumb', () => {
  const r = createRide({ kind: 'surf', ocean: slope({ angle: 0.2 }) }); r.reset({ start: 'prone', speed: 6, heading: 0 }); let was = null, most = 0, up = 0; const I = a => ({ line: 1, roll: 0, asks: 'bite', action: a, assist: none });
  for (let i = 0; i < 240 && r.mode !== 'stand'; i++) { r.step(i / 120, 1 / 120, I(i > 60 ? 1 : 0)); if (r.mode === 'popup') { up++; assert.ok(Math.abs(r.veer) <= 1 - r.rising + 0.05, `${r.veer} ${r.rising}`); if (was !== null) most = Math.max(most, Math.abs(r.veer - was)); } was = r.veer; }
  assert.ok(up > 20, `he did not get up: ${r.mode}`); assert.ok(most < 0.08, `a step of ${most}`);
});
