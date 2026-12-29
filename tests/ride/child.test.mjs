// The bodyboard for a small child to play: her help (src/ride/prone.js, CHILD). On made water only.
import test from 'node:test'; import assert from 'node:assert/strict'; import { createRide } from '../../src/ride/index.js'; import { flat, slope } from '../../src/ride/synthetic.js';
const HILL = slope({ angle: Math.asin(0.3) }), go = (I, time = 10, at = {}) => { const r = createRide({ kind: 'surf', gear: 'boogie', ocean: HILL }); r.reset({ start: 'prone', speed: 5, ...at }); let i = 0; for (; i < time * 120 && r.mode === 'prone'; i++) r.step(i / 120, 1 / 120, typeof I === 'function' ? I(i / 120) : I); r.lasted = i / 120; return r; };
test('child: a thumb held to the rim, to either side, thrown about or down, does not turn her over', () => {
  for (const I of [{ roll: 1 }, { roll: -1 }, { fore: 1 }, { crouch: 1 }, t => ({ roll: Math.sin(9 * t) > 0 ? 1 : -1, fore: Math.sin(7 * t), crouch: Math.max(0, Math.sin(5 * t)) })]) { const r = go(I); assert.equal(r.mode, 'prone', `${JSON.stringify(I)}: ${r.reason} after ${r.lasted} s`); assert.ok(r.R[4] > 0.7, `${r.R[4]}`); }
});
test('child: the thumb shows, on both sides alike, and against the wave she turns back but not round', () => {
  for (const s of [1, -1]) { const at = { heading: 0.5 * s }, along = go({ roll: s }, 3, at).info.heading * s, still = go({}, 3, at).info.heading * s, back = go({ roll: -s }, 3, at).info.heading * s; assert.ok(along > still + 0.15 && still > back + 0.4, `${along} ${still} ${back}`); assert.ok(along < 1.4 && back > -0.9, `${along} ${back}`); }
});
test('child: only she has it', () => { assert.ok(createRide({ kind: 'surf', gear: 'boogie', ocean: flat() }).gear.lies.child); for (const gear of ['body', 'short']) assert.ok(!createRide({ kind: 'surf', gear, ocean: flat() }).gear.lies?.child); });
