// Sine, cosine and logarithm for the wave sums. Math.sin leaves compiled JavaScript for a library routine each time, and a contact query needs over a hundred of them; these stay inside it. The polynomials are those of fdlibm, which the browsers use too,
// so the answers agree to about 2e-16, plus rounding of the same size (tests/query.test.mjs). For angles up to 1e5; past that the library does it.
const Q = 2 / Math.PI, A = 1.57079632673412561417, B = 6.07710050650619224932e-11; // a quarter turn in two parts, so that n of them come off without loss
const ks = (r: number) => { const z = r * r; return r + r * z * (-1.66666666666666324348e-1 + z * (8.33333333332248946124e-3 + z * (-1.98412698298579493134e-4 + z * (2.75573137070700676789e-6 + z * (-2.50507602534068634195e-8 + z * 1.58969099521155010221e-10))))); };
const kc = (r: number) => { const z = r * r; return 1 - (0.5 * z - z * z * (4.16666666666666019037e-2 + z * (-1.38888888888741095749e-3 + z * (2.48015872894767294178e-5 + z * (-2.75573143513906633035e-7 + z * (2.08757232129817482790e-9 + z * -1.13596475577881948265e-11)))))); };
// Which of the two a quarter turn asks for, and its sign: looked up, not branched on, as no processor could guess it. sin = ks SS + kc SC, cos = kc SS - ks SC.
const SS = Float64Array.of(1, 0, -1, 0), SC = Float64Array.of(0, 1, 0, -1), MOST = 1e5;
export function sin(x: number) { if (!(x < MOST && x > -MOST)) return Math.sin(x); const n = Math.floor(x * Q + 0.5), r = x - n * A - n * B, q = n & 3; return ks(r) * SS[q] + kc(r) * SC[q]; }
export function cos(x: number) { if (!(x < MOST && x > -MOST)) return Math.cos(x); const n = Math.floor(x * Q + 0.5), r = x - n * A - n * B, q = n & 3; return kc(r) * SS[q] - ks(r) * SC[q]; }
// Both at once: afterwards two[0] is the sine and two[1] the cosine
export const two = new Float64Array(2);
export function both(x: number) { if (!(x < MOST && x > -MOST)) { two[0] = Math.sin(x); two[1] = Math.cos(x); return; } const n = Math.floor(x * Q + 0.5), r = x - n * A - n * B, q = n & 3, s = ks(r), c = kc(r); two[0] = s * SS[q] + c * SC[q]; two[1] = c * SS[q] - s * SC[q]; }
// Base 2 logarithm for x from 1 to 4, fdlibm's series again: log m = f - s (f - R) with f = m - 1 and s = f / (2 + f), after halving x to between .7 and 1.42
export function log2(x: number) { const k = x > 2.82842712 ? 2 : x > 1.41421356 ? 1 : 0, f = (k === 2 ? 0.25 : k === 1 ? 0.5 : 1) * x - 1, s = f / (2 + f), z = s * s, R = z * (6.666666666666735130e-1 + z * (3.999999999940941908e-1 + z * (2.857142874366239149e-1 + z * (2.222219843214978396e-1 + z * (1.818357216161805012e-1 + z * (1.531383769920937332e-1 + z * 1.479819860511658591e-1)))))); return k + (f - s * (f - R)) * 1.4426950408889634; }
