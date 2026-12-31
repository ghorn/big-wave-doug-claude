// The wing flagged (src/input/fit.js): it pulls nothing, so near dead downwind too the thumb steers him the way it points.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { fit } from '../../src/input/fit.js'; import { neutral } from '../../src/input/intent.js';
const lean = (thumb, flagged, heading) => { const m = {}, o = {}; for (let i = 0; i < 30; i++) { neutral(o); o.assist = { B: 1, S: 1, G: 1 }; o.roll = thumb; fit(o, { kind: 'wing', mode: 'stand', speed: 5, water: 5, heading, down: 0.6, tack: flagged ? 0 : -1, flagged }, m, 1 / 60); } return o.roll; };
test('flagged, a thumb leans him its own way on either side of downwind', () => { for (const h of [-0.17, 0.5, 0.7, 1.4]) { assert.ok(lean(1, true, h) > 0.1, `right at ${h}: ${lean(1, true, h)}`); assert.ok(lean(-1, true, h) < -0.1, `left at ${h}: ${lean(-1, true, h)}`); } });
test('with the wing in his hands it takes him no further downwind', () => assert.ok(lean(1, false, -0.17) <= 0));
