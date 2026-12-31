// Turning a surfboard while he lies, by the thumb (veers() and VEER in src/ride/prone.js)
import test from 'node:test'; import assert from 'node:assert/strict'; import { createRide } from '../../src/ride/index.js'; import { flat, slope } from '../../src/ride/synthetic.js';
const none = { G: 0, B: 0, H: 0, S: 0 }, D = 180 / Math.PI, go = (gear, ocean, speed, line, secs = 3) => { const r = createRide({ kind: 'surf', gear, ocean }); r.reset({ start: 'prone', speed, heading: 0 }); r.most = 0; for (let i = 0; i < secs * 120; i++) { r.step(i / 120, 1 / 120, { line, action: 0, roll: 0, assist: none }); r.tilts = Math.max(r.tilts || 0, Math.abs(r.lat[2])); } return r; };
test('lying down the wave the thumb turns every board to its side, the same both ways, more thumb no less, and nobody is thrown', () => {
  for (const gear of ['gun9', 'short', 'longboard']) for (const [a, v] of [[0.09, 2.5], [0.17, 3], [0.26, 6], [0.35, 8], [0.52, 8]]) { const free = go(gear, slope({ angle: a }), v, 0), half = go(gear, slope({ angle: a }), v, 0.5), full = go(gear, slope({ angle: a }), v, 1), back = go(gear, slope({ angle: a }), v, -1), h = r => (r.headingNow() - free.headingNow()) * D, at = `${gear} ${a}`;
    for (const r of [half, full, back]) { assert.equal(r.mode, 'prone', at); assert.ok(r.tilts * D < 25, `${at}: tilted ${r.tilts * D}`); } assert.ok(h(half) > 0.5 && h(full) > h(half) && h(back) < -1, `${at}: ${h(half)} ${h(full)} ${h(back)}`); assert.ok(h(full) < 16, `${at}: ${h(full)}`); assert.ok(full.U > free.U - 0.8, `${at}: ${full.U} of ${free.U} m/s`); }
});
test('on still water it is his arms that turn him, and without strokes nothing does', () => {
  const a = go('longboard', flat(), 0, 1, 2), b = go('longboard', flat(), 0, -1, 2); assert.ok((a.headingNow() - b.headingNow()) * D > 10, `${a.headingNow() * D} ${b.headingNow() * D}`);
});
