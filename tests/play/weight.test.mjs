// The thumb held up or down moves his weight, with full help too, and the board answers as a planing board does (docs/CONTROLS.md, "Weight fore and aft").
import test from 'node:test'; import assert from 'node:assert/strict'; import { Controls } from '../../src/input/controls.js'; import { shiftOf } from '../../src/input/fit.js'; import { createRide } from '../../src/ride/index.js'; import { slope } from '../../src/ride/synthetic.js';
// A hill of water, the thumb held at y, and at x from 4 s on. The controls are told that it is a wave.
function run(y, { gear = 'semigun', speed = 8, angle = 0.28, x = 0, time = 4.1, assist = 'learn' } = {}) {
  const r = createRide({ kind: 'surf', gear, ocean: slope({ angle }) }), C = new Controls({ scheme: 'one', real: true, assist }), dt = 1 / 60, end = { on: true, x: 0, y }, none = { on: false, x: 0, y: 0 }, o = { pitch: 0, foot: 0, speed: 0, n: 0 }; r.reset({ start: 'stand', speed }); let t = 0, h0 = 0;
  for (; t < time && r.mode !== 'swim'; t += dt) {
    if (t < 4) h0 = r.info.heading; else end.x = x; const I = C.step(dt, [end, none], { kind: 'surf', mode: r.mode, heading: r.info.heading, speed: r.info.waterSpeed, wave: { dir: 0, speed: 3, open: 0 } }); r.step(t, dt, I); o.fore = I.fore;
    if (t > 2.5 && t <= 4) { o.pitch += r.long[2]; o.foot += r.u[0]; o.speed += r.info.waterSpeed; o.n++; o.crouch = I.crouch; }
  }
  for (const k of ['pitch', 'foot', 'speed']) o[k] /= o.n; o.stood = r.mode !== 'swim'; o.turn = Math.abs(r.info.heading - h0); return o;
}
test('with full help a held thumb moves his weight and the nose, his legs stay, and he stands', () => {
  for (const gear of ['short', 'semigun', 'longboard']) { const [b, m, f] = [-1, 0, 1].map(y => run(y, { gear })), say = `${gear} ${JSON.stringify([b, m, f])}`; assert.ok(b.stood && m.stood && f.stood, say); assert.ok(m.foot - b.foot > 0.1 && f.foot - m.foot > 0.06, say); assert.ok(b.pitch > m.pitch && m.pitch > f.pitch && b.pitch - f.pitch > (gear === 'longboard' ? 0.015 : 0.035), say); assert.ok(Math.abs(b.crouch - m.crouch) < 0.03, say); }
});
test('slow, weight back brakes him and weight forward lets him run', () => { const v = [-1, 0, 1].map(y => run(y, { speed: 5, angle: 0.22 }).speed); assert.ok(v[0] < v[1] - 0.1 && v[2] > v[1], `${v}`); });
test('over the tail the same thumb turns him further', () => { const a = [-1, 1].map(y => run(y, { x: 1, time: 5.5 }).turn); assert.ok(a[0] > a[1] * 1.1, `${a}`); });
test('how much of it counts: less back on a fast wave, more with less help, all without', () => { assert.ok(shiftOf(8, -1) === 1 && shiftOf(14, -1) < 0.5 && shiftOf(14, -1, 0.6) > shiftOf(14, -1) && shiftOf(9, 1, 0.6) > shiftOf(9, 1)); assert.ok(Math.abs(run(-0.5, { assist: 'expert', time: 0.5 }).fore + 0.5) < 0.02); });
test('on the foil the held thumb is the height: he flies high with weight back and low with it forward, and stands', () => {
  const depth = y => { const r = createRide({ kind: 'surffoil', gear: 'swift', ocean: slope({ angle: 0.12 }) }), C = new Controls({ scheme: 'one', real: true, assist: 'learn' }); r.reset({ start: 'stand', speed: 9 }); let d = 0, n = 0; for (let t = 0; t < 6 && r.mode !== 'swim'; t += 1 / 60) { r.step(t, 1 / 60, C.step(1 / 60, [{ on: true, x: 0, y }, { on: false, x: 0, y: 0 }], { kind: 'surffoil', mode: r.mode, heading: r.info.heading, speed: r.info.waterSpeed, wave: { dir: 0, speed: 3, open: 0 } })); if (t > 4) { d += r.info.foilDepth; n++; } } assert.equal(r.mode, 'stand', `${y} ${r.info.reason}`); return d / n; };
  const [up, mid, down] = [-1, 0, 1].map(depth); assert.ok(mid - up > 0.12 && down - mid > 0.1 && up > 0.05 && down < 0.8, `${up} ${mid} ${down}`);
});
