// The hull law against a towing tank: NASA Memo 1-25-59L (Mottard 1959), Table I, a surface flat across and bent along like a board's rocker, a circular arc with a radius of 20 beams.
// Rows: [speed / sqrt(g beam), wetted length in beams, lift, drag], both over half rho V^2 beam^2. Trim: of the bottom at its trailing edge, degrees. Same trim, speed and wetted length; the depth is not compared (docs/RIDE.md).
import test from 'node:test'; import assert from 'node:assert/strict'; import { Hull } from '../../src/ride/hull.js';
const TANK = {
  '-0.25': [[12.52, 4.15, .1404, .0428], [24.8, 2.34, .0346, .0116], [12.44, 4.78, .1926, .0624], [12.41, 6.4, .3596, .1298], [24.58, 3.78, .1198, .0344], [18.42, 4.9, .2134, .0652]],
  5.75: [[12.41, .72, .083, .0124], [7.75, 2.72, .2128, .0552], [12.5, 2.28, .1908, .0434], [15.62, 1.85, .1572, .0318], [9.18, 4.85, .4548, .1572], [18.73, 2.9, .2428, .062], [15.62, 4.65, .419, .1388]],
  11.75: [[7.75, 1.1, .2128, .0552], [10.89, .85, .1904, .0456], [12.41, 1.68, .3042, .0858], [15.68, 2.03, .3466, .0998], [15.68, 3.22, .5198, .181]],
  17.75: [[9.36, 1.6, .4376, .1656], [12.38, .72, .2502, .0826], [9.27, 1.88, .4958, .195], [15.62, .75, .262, .0872]] };
const G = 9.81, BEAM = 0.1016, BEND = 1 / (20 * BEAM);
const pull = (trim, C, wet) => { // lift and drag coefficients of our law
  const L = 1.25 * wet * BEAM, h = new Hull({ length: L, beam: BEAM, tuck: 0, nose: 0, tail: BEND * L * L / 2, low: 1.0001, tailWide: 1, tip: 0, thick: 1, mass: 1, drag: 0 }, [0, 0, 0], { fins: false }), V = C * Math.sqrt(G * BEAM), F = [0, 0];
  const p = trim * Math.PI / 180 + Math.atan(BEND * L), s = Math.sin(p), c = Math.cos(p), x = wet * BEAM, level = s * (x - L / 2) + c * BEND * (L - x) ** 2 / 2; h.last.fill(-1);
  h.apply({ vb: [V * c, -V * s, 0], wb: [0, 0, 0], geff: G, pu: new Float64Array(6), plane(i, r, S) { S[0] = s; S[1] = c; S[2] = 0; S[3] = level; }, push(x, y, z, a, b) { F[0] += a; F[1] += b; }, press(x, y, z, a, b, c, f) { F[0] += f * a; F[1] += f * b; } }, 1, 1e9);
  const q = 0.5 * 1025 * V * V * BEAM * BEAM; return [(F[0] * s + F[1] * c) / q, (F[1] * s - F[0] * c) / q];
};
test('a bottom bent along its length lifts and drags as in the towing tank, from a level tail to 18 degrees: each trim within a fifth, drag for the lift within a tenth', () => {
  for (const [trim, rows] of Object.entries(TANK)) { let lift = 0, drag = 0; for (const [C, wet, cl, cd] of rows) { const [l, d] = pull(+trim, C, wet); lift += l / cl / rows.length; drag += d / cd / rows.length; }
    assert.ok(Math.abs(lift - 1) < 0.2 && Math.abs(drag - 1) < 0.2, `trim ${trim}: lift ${lift.toFixed(2)}, drag ${drag.toFixed(2)} of the tank's`); assert.ok(Math.abs(drag / lift - 1) < 0.1, `trim ${trim}: drag for the lift ${(drag / lift).toFixed(2)}`); }
});
