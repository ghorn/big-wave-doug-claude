import test from 'node:test'; import assert from 'node:assert/strict'; import { Shots } from '../src/play/shots.js';
// The view over his shoulder: a high lip that will be over him in a moment calls the eye in at once, a low one does not, and it stays in for a while.
const eyeIn = (roof, from = 5) => { const C = { a: [0, 1, 0], pv: [8, 0, 5], roof: (x, y, z, t) => t > from ? roof : Infinity }, S = new Shots(C), s = { lip: -12, tall: 8, tube: 0 }, on = []; for (let i = 0; i < 480; i++) { const t = i / 60; if (S.falls(1 / 60, t, s, false)) on.push(t); } return on; };
test('the eye goes in under a high lip before it is down, and in one go', () => {
  const on = eyeIn(4.2); assert.ok(on[0] > 4.15 && on[0] < 4.3, `first at ${on[0]}`); for (let i = 1; i < on.length; i++) assert.ok(on[i] - on[i - 1] < 0.06, `out again at ${on[i - 1]}`);
});
test('it stays out where there is no lip, or no room under it', () => { assert.equal(eyeIn(Infinity).length, 0); assert.equal(eyeIn(2.5).length, 0); });
test('far from the break nobody asks for the lip', () => { let asked = 0; const S = new Shots({ a: [0, 1, 0], pv: [8, 0, 5], roof: () => { asked++; return 4; } }); for (let i = 0; i < 60; i++) { S.falls(1 / 60, i / 60, { lip: 60, tall: 8 }, false); S.falls(1 / 60, i / 60, { lip: NaN, tall: 8 }, false); } assert.equal(asked, 0); });
