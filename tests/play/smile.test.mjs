// The softer smile: corners out and up, a little of the upper lip with them, and the outline of the jaw left alone.
import test from 'node:test'; import assert from 'node:assert/strict';
import { smiling, GRIN, HC } from '../../src/play/person.js';
const face = smiling({ at: y => y, face: () => ({ w: [0, 0, 0, 0], jaw: 1, cheek: 0 }) }), at = (x, y, z) => face([HC[0] + x, HC[1] + y, z]);
test('the corners of the mouth move most, the lower one a little more, so that they close in a point', () => { const up = at(0.072, -0.0640, 0.0225), low = at(0.072, -0.0690, 0.0225); assert.ok(up.w[2] > 0.6 && low.w[2] > up.w[2], up.w[2] + ' ' + low.w[2]); assert.ok(GRIN[1] > 0 && GRIN[2] > 0); });
test('the middle of the upper lip goes along, the lower lip does not', () => { const u = at(0.085, -0.0600, 0).w[2], l = at(0.085, -0.0740, 0).w[2]; assert.ok(u > 0.2 && u < 0.6 && l < 0.15 && l < u / 2, u + ' ' + l); });
test('jaw and chin keep their outline', () => { for (const p of [[0.068, -0.112, 0], [0.050, -0.100, 0.022], [0.020, -0.080, 0.045]]) { const f = at(...p); assert.ok(f.w[2] < 0.05 && f.cheek < 0.05, p + ': ' + f.w[2] + ' ' + f.cheek); } });
test('both sides of the face alike', () => { for (const z of [0.01, 0.022, 0.035]) assert.deepEqual(at(0.07, -0.064, z), at(0.07, -0.064, -z)); });
