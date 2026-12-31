import test from 'node:test'; import assert from 'node:assert/strict'; import { RIM, Controls } from '../../src/input/controls.js';
test('the mark on the rim lies where the corner works, and clear of the gauge, which ends at 105 degrees', () => {
  assert.ok(RIM[0] > 115 && RIM[1] > RIM[0] && RIM[1] < 170, String(RIM)); const over = deg => { const X = new Controls({ scheme: 'one', real: true, assist: 'learn' }), a = deg * Math.PI / 180; let o; for (let i = 0; i < 60; i++) o = X.step(1 / 60, [{ on: true, x: Math.sin(a), y: Math.cos(a) }, { on: false, x: 0, y: 0 }], { kind: 'surf', mode: 'stand', wave: { dir: 1, heading: 0.5 }, speed: 10, heading: 0.5 }, false); return o.over; };
  for (const s of [1, -1]) { assert.ok(over(s * RIM[0]) > 0.95, 'from ' + over(s * RIM[0])); assert.ok(over(s * RIM[1]) > 0.95, 'to ' + over(s * RIM[1])); assert.ok(Math.abs(over(s * 105)) < 0.1, "end of the gauge " + over(s * 105)); assert.ok(Math.abs(over(180)) < 0.1, "straight down " + over(180)); }
});
