// Short steep waves, 1 to 10 m long, riding on the big one: the lumps that make a jagged crest and a ridged face. docs/ROUGH.md says what is measured and what is assumed.
// The same maths for the CPU (src/field.js) and the GPU (SURFACE and WATER_FS in src/shaders.js). It lifts the surface straight up, so columns keep their x and nothing can fold.
// One tile of sharp-crested waves, made once from a list, is read twice through random patches (as in src/hex.js, but round ones): wavelets that run shoreward over the crest, and ridges that lie up the face.
// Both ride on the label, so the water carries them up. They slide past each other at the speed of waves of their length, under groups that move at half that, so no outline lasts.
import { hexAt, HEX } from './hex.js'; import { sin, cos, both, two, log2 } from './trig.js'; import { LM } from './layout.js';
import type { WaveField, Wave, Joint, Surface } from './field.js';
export type Relief = ReturnType<typeof makeRelief>;
// Strengths at a column, see rises(); v: level of the copies; hl hz ht: slopes and rate, from relief()
export interface Knoll { w: number; r: number; lip: number; v: number; hl: number; hz: number; ht: number }
interface Top { y: number; z: number; l: number; q: number }
// A lump that spills: cell, label and z, when and how long, squeeze, size, a number drawn for it, speed down the face
export interface Spill { i: number; l: number; z: number; born: number; life: number; q: number; size: number; r: number; v: number }
// One still in question. n: steps taken, 99 when found; s: the highest place so far, at the end the spill
interface Doubt { i: number; born: number; life: number; luck: number; size: number; r: number; n: number; s: Spill & Top | null }
interface Beat { lo: number; hi: number; wait: Doubt[]; got: Spill[] }
// What white water adds to the speed and turbulence of the water
export interface Tumbled { u: number; v: number; w: number; turbulence: number; white: number }
export const SEAT = { size: 32, n: 256, cap: 2.6, steepen: 2.2, sea: 0.5, crest: 1, face: 0, down: [52, 90], behind: [30, 40] }; // metres, samples across, steepest slope of either part at the very steepest point of the tile (a front about to break; the rms slope is a sixth of it), growth on a big wave beyond the squeeze, the highest that a saturated sea of this length gets (metres), face: the share left on the open face below the crest, down: the columns over which the rest goes, behind: the same up the back of the wave
// Bands of the tile: wavelengths in metres, number of waves, spread of their headings (radians), sharpness of the crests, lean of the fronts. Heights as in a saturated sea: as steep at every length.
const PARTS = [[5, 10, 18, 1.05, 0.26, 0.45], [2.5, 5, 32, 1.2, 0.34, 0.55], [1.2, 2.5, 44, 1.35, 0.32, 0.5]];
// Layers: heading of the waves from the label axis (radians), how much longer they are along the label than in the tile, drift in m/s.
export const LAYERS = [{ turn: -0.35, long: 1, drift: 2.4 }, { turn: -0.75, long: 1, drift: 1.5 }];
// Groups: two long waves for each layer. One of the first and both of the second are 11 to 17 m long on the water, so on a steep face a ridge gains and loses its depth every few metres. Longer ones let it run from crest to trough at one depth, and the face hangs like a curtain. k along the label and along z (1/m), rate (1/s), depth
export const GROUPS = [[0.09, 0.23, 0.31, 0.42], [0.41, -0.37, 0.43, 0.34], [0.37, 0.26, 0.27, 0.42], [-0.58, 0.19, -0.33, 0.38]], LEVEL = 0.77;
// Water on a steepening face is squeezed along the section, up to four times and more, and what it carries is drawn out into long grooves. Real short waves live a second or two and form again at their own length. So each pattern exists in three
// copies, laid 1, 1/2 and 1/4 as densely on the water, and where the squeeze goes from one to four the first fades into the second and that into the third. Each still rides on the water. v: log2 of the squeeze.
export const LEVELS = 2, levelOf = (q: number) => q > 1 ? q < 2 ** LEVELS ? log2(q) : LEVELS : 0;
export const SHIFT = 13.7, SQUEEZE = 1.5; // how far apart along z the copies look, in tiles; the most squeeze that is left
const TAU = 2 * Math.PI, clamp = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x, mix = (a: number, b: number, f: number) => a + (b - a) * f, ss = (a: number, b: number, x: number) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const hash = (i: number, k: number) => { const s = Math.sin(i * 91.7 + k * 217.3) * 43758.5453; return s - Math.floor(s); };

let tile: { d: Float32Array; mean: number; sx: number; sz: number; tx: number; tz: number } | null = null;
// Height, slope along x, slope along z and where a crest tears, for a tile of significant height 1. Waves run toward +x.
export function seat() {
  if (tile) return tile; const N = SEAT.n, H = new Float64Array(N * N), E = new Float64Array(N * N), used = new Set<string>(); let id = 0;
  for (const [lo, hi, n, fan, sharp, lean] of PARTS) {
    const C = new Float64Array(N * N), S = new Float64Array(N * N); let power = 0;
    for (let i = 0; i < n; i++, id++) {
      const l = hi * (lo / hi) ** ((i + 0.5) / n), k = SEAT.size / l; let p = 0, q = 0; for (let s = 0; s < 9; s++) { const a = fan * (hash(id, 3 + s) + hash(id, 23 + s) - 1); p = Math.round(k * Math.cos(a)); q = Math.round(k * Math.sin(a)); if (!used.has(p + ',' + q)) break; } used.add(p + ',' + q);
      const a = l * Math.sqrt(Math.log(hi / lo) / n), f = TAU * hash(id, 1), w = TAU / N, cx = Math.cos(p * w), sx = Math.sin(p * w); power += a * a / 2;
      for (let z = 0, o = 0; z < N; z++) { let c = a * Math.cos(q * w * z + f), s = a * Math.sin(q * w * z + f); for (let x = 0; x < N; x++, o++) { C[o] += c; S[o] += s; const t = c * cx - s * sx; s = s * cx + c * sx; c = t; } }
    }
    const rms = Math.sqrt(power); // a wave is its height A and phase f. The phase runs faster ahead of the crest (steep front, long back), and the crest is sharpened
    for (let o = 0; o < N * N; o++) { const A = Math.hypot(C[o], S[o]), f = Math.atan2(S[o], C[o]), g = f + lean * (1 - Math.cos(f)); H[o] += A * (Math.cos(g) + sharp * Math.cos(2 * g) + 0.4 * sharp * Math.cos(3 * g)); const u = (f - 0.12) / (f > 0.12 ? 0.14 : 0.34); E[o] = Math.max(E[o], ss(1, 1.9, A / rms) * Math.exp(-u * u)); } // torn on the tallest waves: a hard edge in front, a trail behind
  }
  let m = 0, v = 0, e = 0; for (let o = 0; o < N * N; o++) { m += H[o] / N / N; e += E[o] / N / N; } for (let o = 0; o < N * N; o++) v += (H[o] - m) ** 2 / N / N; const g = 1 / (4 * Math.sqrt(v)), d = new Float32Array(N * N * 4), h = N / (2 * SEAT.size); let sx = 0, sz = 0, tx = 0, tz = 0;
  for (let z = 0, o = 0; z < N; z++) for (let x = 0; x < N; x++, o++) { const at = (i: number, j: number) => H[(z + j & N - 1) * N + (x + i & N - 1)], a = g * h * (at(1, 0) - at(-1, 0)), b = g * h * (at(0, 1) - at(0, -1)); d[o * 4] = g * (H[o] - m); d[o * 4 + 1] = a; d[o * 4 + 2] = b; d[o * 4 + 3] = E[o] - e; sx += a * a; sz += b * b; tx = Math.max(tx, Math.abs(a)); tz = Math.max(tz, Math.abs(b)); }
  return tile = { d, mean: e, sx: Math.sqrt(sx) / N, sz: Math.sqrt(sz) / N, tx, tz };
}
// Smaller and smaller averages of the tile, for the GPU: [size, numbers].
export function seatLevels() { const out: [number, Float32Array][] = [[SEAT.n, seat().d]]; for (let n = SEAT.n; n > 1; n /= 2) { const a = out[out.length - 1][1], m = n / 2, b = new Float32Array(m * m * 4); for (let z = 0; z < m; z++) for (let x = 0; x < m; x++) for (let c = 0; c < 4; c++) b[(z * m + x) * 4 + c] = (a[(2 * z * n + 2 * x) * 4 + c] + a[(2 * z * n + 2 * x + 1) * 4 + c] + a[((2 * z + 1) * n + 2 * x) * 4 + c] + a[((2 * z + 1) * n + 2 * x + 1) * 4 + c]) / 4; out.push([m, b]); } return out; }

// calm: how much of the lumps goes from the crest and the upper face as the wave stands up, 0 to 1: a very large wave is one smooth wall long before it throws, though the sea before and behind it stays lumpy. fine: how many times shorter and lower the ridges up its face are, so that they are lines drawn by the wind and not folds.
// Settings for one break and wind. hs: significant heights of the wind sea in the bands 6-12 and 3-6 m. from: where the wind sea comes from, radians. face: share of it that a clean face keeps.
export function makeRelief(hs: number[], face: number, from: number, { calm = 0, fine = 1 } = {}) {
  const T = seat(), S = SEAT.size, H = SEAT.steepen * face * face * Math.min(SEAT.sea, Math.hypot(hs[0], 1.15 * hs[1])); // 1.15: with what is shorter than 3 m
  const L = LAYERS.map((l, i) => { const a = i ? l.turn : l.turn + 0.35 * from, k = i ? fine : 1, c = k * Math.cos(a), s = k * Math.sin(a), d = 1 / l.long; return { a: c * d / S, b: s / S, c: -s * d / S, d: c / S, v: l.drift * Math.sqrt(k) / S, along: Math.hypot(c * d * T.sx, s * d * T.sz), topL: Math.hypot(c * T.tx, s * T.tz) * d, topZ: Math.hypot(s * T.tx, c * T.tz) }; }); // waves of the wind sea turn toward the wave they ride on
  return { H, L, calm, fine, still: 0.5, made: new Map<number, Map<number, Beat>>(), te: NaN, td: NaN, air: 0.5, end: 0.5, old: 0.5, up: 0.5, n: 0, m: -1, v: 0.5, c0: 0.5, c1: 0.5, h: new Float64Array(4), top: Math.min(4.5 * H, 3.2), t: NaN, p: new Float64Array(4), slide: new Float64Array(2) };
}
export function slides(Q: Relief, t: number) { if (Q.t !== t) { Q.t = t; GROUPS.forEach((g, i) => { Q.p[i] = (1.7 * i - g[2] * t) % TAU; }); LAYERS.forEach((l, i) => { Q.slide[i] = Q.L[i].v * t % (HEX.wrap / HEX.cells); }); } return Q; }

// Heights at one column. w: wavelets, r: ridges, lip: 1 where the sheet is thin and in the air: only lumps that stand up are left there, so its two sides cannot cross. q: how much the water is squeezed, tx: how level the surface is.
// A crest may be steeper than the face. Squeezed waves grow with q, at most to twice their height, up to the limit on slope; what is on the lip as it throws stays. A steep face gets a little more lift for the same bump; much more would hang down it like folds of cloth. They come up as the wave stands, and the whitewater swallows them once the lip is down.
// q^.8 for q from 1 to 2.4, at most 2: the fifth root y by Newton's method, exact to 1e-15 after three steps, then y^4. Quicker than the library's power.
const fifth = (q: number) => { let y = 0.7796 + q * (0.2475 - 0.0289 * q); for (let i = 0; i < 3; i++) { const p = y * y; y = 0.8 * y + 0.2 * q / (p * p); } const p = y * y; return p * p > 2 ? 2 : p * p; };
const grown = (q: number) => q > 2.3785 ? 2 : q === 1 ? 1 : q > 1 ? fifth(q) : q ** 0.8;
export function rises(Q: Relief, c: number, te: number, td: number, q: number, tx: number, f: number, o: Knoll) {
  o.w = o.r = o.lip = 0; o.v = levelOf(q); const e = Math.min(q, SQUEEZE); if (c < 4 || c > 185 || f <= 0 || !Q.H) return o; if (Q.te !== te || Q.td !== td) { Q.te = te; Q.td = td; Q.air = ss(-0.1, 0.35, te); Q.end = ss(td, td + 1.1, te); Q.old = 1 - ss(4, 9, te); Q.up = mix(0.4, 1, ss(-4, -1.2, te)); Q.still = Q.calm * ss(-7, -3.5, te); } // the same for all columns
  const air = Q.air, on = ss(0, 0.3, f) * (Q.end ? 1 - Q.end * ss(30, 50, c) : 1) * Q.old * Q.up * (air ? 1 - air * ss(76, 84, c) * (1 - ss(130, 146, c)) : 1);
  if (on <= 0) return o; o.lip = air ? air * ss(40, 54, c) * (1 - ss(131, 146, c)) : 0; const top = SEAT.cap * (c > 30 && c < 115 ? 1 + SEAT.crest * ss(30, 44, c) * (1 - ss(90, 115, c)) : 1), a = Q.H * mix(SEAT.face, 1, ss(SEAT.behind[0], SEAT.behind[1], c)) * (1 - (1 - SEAT.face) * ss(SEAT.down[0], SEAT.down[1], c) * (1 - air * (1 - ss(131, 146, c)))) * (1 - 0.3 * o.lip) * on * grown(Math.max(q, 1.9 * o.lip)) / Math.sqrt(0.55 + 0.45 * tx * tx), end = 1 - ss(158, 185, c), [A, B] = Q.L;
  o.w = Math.min(a * ss(4, 36, c) * mix(1, 0.45, ss(95, 135, c)), top / (e * A.topL + A.topZ)) * end * (Q.still ? 1 - Q.still * ss(14, 34, c) * (1 - ss(115, 155, c)) : 1); o.r = Math.min(a / Q.fine * (0.3 * ss(10, 40, c) + 0.55 * ss(75, 115, c)), top / (e * B.topL + B.topZ)) * end; return o;
}
// The cells of src/hex.js with round patches: (1 - 2 d^2)^2, d in cell sides. Weights that run straight across a triangle, as there, leave a crease along its edges; harmless on ripples, not on half a metre. 1.8 reads on average.
// One loop with nothing but local numbers, as this is most of what a contact costs: sums of weight times tile, and at the end the division by the length of the weights. got: height, and its slopes in the tile's own metres.
const got = new Float64Array(3), K = HEX.cells, SKEW = 0.57735027, TALL = 1.15470054, NT = SEAT.n, MT = NT - 1;
function rounds(T: Float32Array, x: number, z: number) {
  const a = K * (x - SKEW * z), b = K * TALL * z, i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, n = f + g < 1 ? 0 : 1; let s = 0, sx = 0, sz = 0, H = 0, X = 0, Z = 0, P = 0, R = 0;
  for (let k = 0; k < 3; k++) {
    const di = k ? k & 1 : n, dj = k ? k >> 1 : n, u = f - di, v = g - dj, w = 1 - 2 * (u * u + u * v + v * v); if (w <= 0) continue; const p = -4 * w * K * (2 * u + v), A = w * w, wz = TALL * -4 * w * K * (u + 2 * v) - SKEW * p; s += A * A; sx += A * p; sz += A * wz;
    const h = hexAt(i + di, j + dj), tx = (x + (h & 65535) / 65536) * NT - 0.5, tz = (z + (h >>> 16) / 65536) * NT - 0.5, I = Math.floor(tx), J = Math.floor(tz), e = tx - I, c = tz - J, r0 = (J & MT) * NT, r1 = (J + 1 & MT) * NT, c0 = I & MT, c1 = I + 1 & MT, q0 = r0 + c0 << 2, q1 = r0 + c1 << 2, q2 = r1 + c0 << 2, q3 = r1 + c1 << 2, p0 = (1 - e) * (1 - c), p1 = e * (1 - c), p2 = (1 - e) * c, p3 = e * c;
    const y = p0 * T[q0] + p1 * T[q1] + p2 * T[q2] + p3 * T[q3]; H += A * y; P += p * y; R += wz * y; X += A * (p0 * T[q0 + 1] + p1 * T[q1 + 1] + p2 * T[q2 + 1] + p3 * T[q3 + 1]); Z += A * (p0 * T[q0 + 2] + p1 * T[q1 + 2] + p2 * T[q2 + 2] + p3 * T[q3 + 2]);
  }
  const l = 1 / Math.sqrt(s), m = l * l * H; got[0] = l * H; got[1] = l * (X + (P - sx * m) / SEAT.size); got[2] = l * (Z + (R - sz * m) / SEAT.size);
}
// Height of the relief at a label and z, for the strengths in g (from rises()). With o also its slopes hl and hz and its rate ht, all at rest in the water.
export function relief(Q: Relief, l: number, z: number, t: number, g: Knoll, o?: Knoll): number {
  slides(Q, t); let hl = 0, hz = 0, ht = 0; const T = seat().d, S = SEAT.size, n = Q.n = Math.floor(g.v), H = Q.h, c1 = (both(share(g.v - n)), two[0]), c0 = two[1]; H[0] = H[1] = H[2] = H[3] = 0;
  for (let i = 0; i < 2; i++) { const s = i ? g.r : g.w; if (s <= 0) continue; const L = Q.L[i], G = GROUPS[2 * i], J = GROUPS[2 * i + 1], u = G[0] * l + G[1] * z + Q.p[2 * i], v = J[0] * l + J[1] * z + Q.p[2 * i + 1], su = (both(u), two[0]), cu = two[1], sv = (both(v), two[0]), cv = two[1], E = LEVEL + G[3] * su + J[3] * sv;
    for (let m = 0; m < 2; m++) { const p = m ? c1 : c0; if (p < 1e-6) continue; const k = HALVES[n + m]; rounds(T, L.a * k * l + L.b * z - Q.slide[i], L.c * k * l + L.d * z + SHIFT * (n + m)); const gh = got[0], gx = got[1], gz = got[2]; H[2 * i + m] = E * gh; if (!o) continue;
      const e = p * s * E, a = p * s * G[3] * cu * gh, b = p * s * J[3] * cv * gh; hl += e * S * k * (L.a * gx + L.c * gz) + a * G[0] + b * J[0]; hz += e * S * (L.b * gx + L.d * gz) + a * G[1] + b * J[1]; ht -= e * S * L.v * gx + a * G[2] + b * J[2]; } }
  if (o) { const h = sum(Q, g), k = g.lip > 0 ? 1 - 0.5 * g.lip * (1 - h / Math.sqrt(h * h + (0.12 * (g.w + g.r)) ** 2)) : 1; o.hl = hl * k; o.hz = hz * k; o.ht = ht * k; } return again(Q, g);
}
export const HALVES = Float64Array.of(1, 0.5, 0.25, 0.125); // a power is a call into the library
export const share = (u: number) => Math.PI / 2 * ss(0, 1, u); // cos and sin of this are the shares of the two copies: their squares add up to 1, so the roughness stays even
export const turn = (u: number) => Math.PI * 3 * u * (1 - u); // how fast that angle changes with u
const sum = (Q: Relief, g: Knoll) => { if (Q.v !== g.v || Q.m !== Q.n) { const F = share(g.v - Q.n); Q.v = g.v; Q.m = Q.n; both(F); Q.c0 = two[1]; Q.c1 = two[0]; } const a = Q.c0, b = Q.c1, H = Q.h; return g.w * (a * H[0] + b * H[1]) + g.r * (a * H[2] + b * H[3]); };
// The height at the place last asked for, with other strengths.
export function again(Q: Relief, g: Knoll) { const h = sum(Q, g); return g.lip > 0 ? mix(h, 0.5 * (h + Math.sqrt(h * h + (0.12 * (g.w + g.r)) ** 2)), g.lip) : h; }
// The same for a column beside that place, with strengths and level of its own: as again(), unless it asks for a copy that was not read there. That one would count as nothing, and what is worked out from the difference would jump where the level passes a whole number.
export function beside(Q: Relief, l: number, z: number, t: number, g: Knoll) {
  const u = g.v - Q.n, H = Q.h; if (u >= 0 && u <= 1) { both(share(u)); const b = two[0] >= 1e-6, a = two[1] >= 1e-6; if (!(g.w > 0 && (a && !H[0] || b && !H[1]) || g.r > 0 && (a && !H[2] || b && !H[3]))) return again(Q, g); }
  return relief(Q, l, z, t, g);
}
// The same copies for any other pattern: calls visit(share, density along the water, number of the copy, change of the share with v), twice at most.
export function copies(v: number, visit: (share: number, density: number, n: number, change: number) => void) { const n = Math.floor(v), u = v - n, F = share(v - n), d = turn(u), a = cos(F), b = sin(F); if (a >= 1e-6) visit(a, 2 ** -n, n, -d * b); if (b >= 1e-6) visit(b, 2 ** -(n + 1), n + 1, d * a); }

// Lumps that spill. The crest of a wave is cut into cells of CELL metres; each gets a chance once in BEAT seconds. A spill starts on the highest lump there at that moment, rides on that water, runs down the face as a small white front for 1 to 3 s
// and leaves a trail that fades. The wave runs through its water, so the front has to run too, or it would slip over the back: v is the speed at which water leaves the crest during its life, and a little more, so that the front works its way down the face. Place, wave and time decide all of it. How likely: by how high the lumps on the crest are there and then, so a clean small wave has none.
export const SPILL = { cell: 6, beat: 3.4, most: 24, ahead: 1.6, fade: 1.3, gone: 3.5, steps: 3 };
const roll = (a: number, b: number, c: number, d: number) => { let h = Math.imul(a, 0x8da6b343) ^ Math.imul(b, 0xd8163841) ^ Math.imul(c, 0xcb1ab31f) ^ Math.imul(d, 0x165667b1); h = Math.imul(h ^ (h >>> 16), 0x7feb352d); h = Math.imul(h ^ (h >>> 15), 0x846ca68b); return ((h ^ (h >>> 16)) >>> 8) / 16777216; };
// Finding one takes some 300 columns of the section, and a beat of a big wave has a dozen: too much for one frame. So the search goes in small steps, seek() takes a few of them each frame for the beat to come, and spills() finishes only what shows at its moment.
// The list of a beat is kept with its wave (Q.made): wait, the cells still in question, and got, the spills found. What is kept never changes an answer. All of this uses the field's kept slices, so call it between queries of the field, not from inside one.
function doubt(F: WaveField, w: Wave, i: number, k: number): Doubt | null { // cell i in beat k: what the clock alone says. null: no spill there
  const r = (n: number) => roll(w.i, i, k, n + 8 * F.s.seed), born = (k + 0.55 * r(0) + roll(i, w.i, 0, 5)) * SPILL.beat, life = 1 + 2 * r(3), te = F.moment(w, (i + 0.5) * SPILL.cell, born, spare).te, luck = r(1);
  return te > -2.2 && te + life / w.tu < 0.15 && luck < ss(-2.2, -1.2, te) ? { i, born, life, luck, size: 0.7 + 0.8 * r(2) ** 2, r: r(4), n: -1, s: null } : null; // over before the lip is thrown
}
const spare = {} as Joint, risen = {} as Knoll;
function top(F: WaveField, w: Wave, z: number, t: number) { const b = F.slice(w, F.joints(w, z, t, {} as Joint), z, t, 0); let y = -1e9, m = 0; for (let c = 30; c <= LM.cave; c += 3) { F.bumpy(b, c); if (b.Y[c] > y) { y = b.Y[c]; m = c; } } return { y, z, l: b.l[m], q: b.q[m] }; } // the highest lump
function step(F: WaveField, w: Wave, c: Doubt) { // one step of the search: first the chance, then nine places along the cell, then where that water is when the spill ends. True when done
  const n = c.n++; if (n < 0) { const z = (c.i + 0.5) * SPILL.cell, j = F.joints(w, z, c.born, {} as Joint), a = F.slice(w, j, z, c.born, 0), C = LM.crest; F.bumpy(a, C, true); const o = rises(F.R.relief, C, j.te, w.td, a.q[C], a.tx[C], a.f[C], risen); /* small crests go on spilling on a wall that is calm: as many as if it were not */ return !(c.luck < ss(0.3, 1.1, o.w / (1 - F.R.relief.still) + o.r) * ss(-2.2, -1.2, j.te)); }
  if (n < 9) { const p = top(F, w, (c.i + 0.15 + 0.0875 * n) * SPILL.cell, c.born); if (!c.s || p.y > c.s.y) c.s = p as Spill & Top; return false; }
  const s = c.s!, end = top(F, w, s.z, c.born + c.life); c.s = { i: c.i, l: s.l + 0.6 * c.size * s.q, z: s.z, born: c.born, life: c.life, q: s.q, size: c.size, r: c.r, v: clamp((end.l - s.l) / s.q / c.life, 0, 15) + SPILL.ahead } as Spill & Top; c.n = 99; return true;
}
const settle = (B: Beat, n: number) => { const c = B.wait[n]; B.wait.splice(n, 1); if (c.n === 99) B.got.push(c.s!); };
function beat(F: WaveField, w: Wave, k: number, lo: number, hi: number) { // the list of beat k, for cells lo to hi at least
  const M = F.R.relief.made; let W = M.get(w.i); if (!W) { if (M.size > 31) M.delete(M.keys().next().value!); M.set(w.i, W = new Map()); }
  let B = W.get(k); if (!B || lo > B.hi + 400 || hi < B.lo - 400) { if (W.size > 11) W.delete(W.keys().next().value!); W.set(k, B = { lo, hi: lo - 1, wait: [], got: [] }); }
  while (B.lo > lo) { const c = doubt(F, w, --B.lo, k); if (c) B.wait.push(c); } while (B.hi < hi) { const c = doubt(F, w, ++B.hi, k); if (c) B.wait.push(c); } return B;
}
const none = (Q: Relief) => !Q.H || Q.H < 0.08, cells = (w: Wave) => Math.ceil(w.reach * 1.2 / SPILL.cell);
// Every spill that still shows on wave w at time t, near z first if there are too many.
export function spills(F: WaveField, w: Wave, t: number, near = w.zp) {
  const out: Spill[] = []; if (none(F.R.relief)) return out; const n = cells(w), m = Math.floor(near / SPILL.cell), k1 = Math.floor(t / SPILL.beat), far = (s: Spill) => s.i > m ? 2 * (s.i - m) - 1 : 2 * (m - s.i);
  for (let k = k1 - 4; k <= k1; k++) { const B = beat(F, w, k, m - n, m + n), shows = (s: Doubt | Spill) => s.born <= t && t < s.born + s.life + SPILL.gone && s.i >= m - n && s.i <= m + n;
    for (let q = B.wait.length - 1; q >= 0; q--) if (shows(B.wait[q])) { while (!step(F, w, B.wait[q])); settle(B, q); }
    for (const s of B.got) if (shows(s) && F.moment(w, (s.i + 0.5) * SPILL.cell, t, spare).te <= w.td + 1.5) out.push(s); }
  out.sort((a, b) => far(a) - far(b) || a.born - b.born); if (out.length > SPILL.most) out.length = SPILL.most; return out;
}
// Once a frame: looks a few steps ahead for the spills that start in the rest of this beat and in the next, on these waves. A step is 5 to 40 microseconds on a desktop.
export function seek(F: WaveField, waves: Wave[], t: number, near: number | undefined, steps = SPILL.steps) {
  if (none(F.R.relief)) return; const k1 = Math.floor(t / SPILL.beat), m = near === undefined ? NaN : Math.floor(near / SPILL.cell);
  for (let k = k1; k <= k1 + 1; k++) for (const w of waves) { const at = m === m ? m : Math.floor(w.zp / SPILL.cell), n = cells(w), old = F.R.relief.made.get(w.i)?.get(k), B = beat(F, w, k, at - n, at + n); if (!old) steps--;
    for (let q = B.wait.length - 1; q >= 0 && steps > 0; q--) if (B.wait[q].born > t) { let done = false; while (!done && steps-- > 0) done = step(F, w, B.wait[q]); if (done) settle(B, q); } if (steps <= 0) return; }
}
// The same for a moment the clock is going to jump to, the start of another wave: whatever shows there would all be looked for in its first picture. A few steps a frame on these waves; true when nothing is left to do.
export function foresee(F: WaveField, waves: Wave[], t: number, near: number, steps = 2 * SPILL.steps) {
  if (none(F.R.relief)) return true; const k1 = Math.floor(t / SPILL.beat), m = Math.floor(near / SPILL.cell);
  for (const w of waves) { const n = cells(w); for (let k = k1 - 4; k <= k1; k++) { const old = F.R.relief.made.get(w.i)?.get(k), B = beat(F, w, k, m - n, m + n); if (!old) return false; /* a new list is enough for one frame */
    for (let q = B.wait.length - 1; q >= 0 && steps > 0; q--) { const c = B.wait[q]; if (c.born > t || t >= c.born + c.life + SPILL.gone) continue; let done = false; while (!done && steps-- > 0) done = step(F, w, c); if (done) settle(B, q); } if (steps <= 0) return false; } }
  return true;
}
// How white spill s is at label l and z, 0 to 1. The front bulges ahead in the middle; its sides grow, then draw in.
export function white(s: Spill, l: number, z: number, t: number) {
  const T = t - s.born, b = (z - s.z) / s.size, m = (l - s.l) / s.q / s.size + 0.5 * b * b, v = s.v / s.size, u = Math.min(T, s.life), run = v * u; if (T <= 0 || m < -0.3 || m > run) return 0;
  const p = Math.max(m, 0) / v, half = 0.55 + 0.5 * Math.sin(Math.PI * Math.min(1, 0.15 + m / (v * s.life))) + 0.22 * Math.sin(2.7 * m + 6.3 * s.r + 2 * Math.sign(b)), side = 1 - ss(0.55, 1, Math.abs(b) / half); return side * ss(-0.3, 0.05, m) * ss(0, 0.3, T) * Math.exp(-Math.max(0, T - p) / SPILL.fade) * (1 - ss(SPILL.gone - 1, SPILL.gone, T - s.life));
}
// What the white water of a spill does to a body, on top of what contact() and water() say. s: a surface from field.contact(x, y, z, t), depth: metres below it. o.u o.v o.w: more speed, down the face and along the surface, so nothing goes through it; o.turbulence: rms, m/s; o.white: 0 to 1.
// push: how much faster than the water under it the white water runs, taken to be SPILL.ahead. shake: rms at the front. deep: over how many metres both fade. All three are GUESSES. What was measured (Rapp and Melville 1990, breakers in a tank): turbulence goes one wave height deep at once and two later, and .01 (spilling) to .02 (plunging)
// of the speed of the breaking wave is left after some periods, .03 to .05 m/s for lumps of 4 m; at the front itself bubbles spoiled the measurement. shake is a sixth of push, as in a layer between two streams, and falls to that remainder in 2.5 s.
export const TUMBLE = { push: SPILL.ahead, shake: 0.27, deep: 0.3, still: 0.4, front: 0.25 }; // still: seconds after the front in which the push dies; front: metres over which it sets in
export function tumble(F: WaveField, s: Surface, z: number, t: number, depth = 0, o = {} as Tumbled) {
  o.u = o.v = o.w = o.turbulence = o.white = 0; if (s.wave === null || depth < 0 || s.tau < -3 || none(F.R.relief)) return o; const w = F.wave(s.wave), i = Math.floor(z / SPILL.cell), k1 = Math.floor(t / SPILL.beat); let push = 0, white1 = 0;
  for (let k = k1 - 4; k <= k1; k++) { const B = beat(F, w, k, i - 1, i + 1); // a spill reaches 2 m past its cell at most
    for (let q = B.wait.length - 1; q >= 0; q--) { const c = B.wait[q]; if (Math.abs(c.i - i) < 2 && c.born <= t && t < c.born + c.life + SPILL.gone) { while (!step(F, w, c)); settle(B, q); } }
    for (const c of B.got) { if (Math.abs(c.i - i) > 1) continue; const a = white(c, s.l, z, t); if (a <= 0 || F.moment(w, (c.i + 0.5) * SPILL.cell, t, spare).te > w.td + 1.5) continue;
      const T = t - c.born, b = (z - c.z) / c.size, m = (s.l - c.l) / c.q + 0.5 * b * b * c.size, on = ss(0, TUMBLE.front, c.v * Math.min(T, c.life) - m), old = Math.max(0, T - Math.max(m, 0) / c.v); white1 = Math.max(white1, a * on); push = Math.max(push, a * on * Math.exp(-old / TUMBLE.still)); } }
  if (white1 > 0) { const d = Math.exp(-depth / TUMBLE.deep), p = TUMBLE.push * push * d / Math.hypot(s.nx, s.ny); o.white = white1; o.turbulence = TUMBLE.shake * white1 * d; o.u = p * s.ny; o.v = -p * s.nx; } return o;
}
export function spillUniforms(gl: WebGL2RenderingContext, u: Record<string, WebGLUniformLocation>, F: WaveField, w: Wave, t: number, near: number) { if (!u.uSp) return; const S = F.open ? [] : spills(F, w, t, near), A = new Float32Array(SPILL.most * 8); let lo = 1e9, hi = -1e9; S.forEach((s, i) => { A.set([s.l, s.z, t - s.born, s.life, s.q, s.size, s.r, s.v / s.size], i * 8); lo = Math.min(lo, s.l - 2 * s.size * s.q); hi = Math.max(hi, s.l + s.v * s.life * s.q); }); gl.uniform4fv(u.uSp, A); gl.uniform3f(u.uSn, S.length, lo, hi); }

const f = (x: number) => { const s = String(+x.toFixed(8)); return /[.e]/.test(s) ? s : s + '.'; }, G4 = (c: number) => `vec4(${GROUPS.map(g => f(g[c])).join(',')})`;
// The GPU's side. relHex: value and slopes, no clamping, as the tile is stored in floating point. In a vertex shader give the level of detail; in a fragment shader the gradients.
export const RELIEF_GLSL = `
uniform highp sampler2D uRel;uniform vec4 uRl[2],uRs,uRph;uniform vec4 uRc; // rows of the two layers; slides, height, tear mean; phases of the groups; slope limits
vec2 relAt(ivec2 c){c.x-=${HEX.wrap}*int(floor((float(c.x)+.5)/${HEX.wrap}.));uint n=(uint(c.x)*1597334677u)^(uint(c.y)*3812015801u);n=(n^(n>>15u))*2246822519u;n^=n>>13u;return vec2(n&65535u,n>>16u)/65536.;}
vec2 relUv(int i,vec2 p,float n){p.x*=exp2(-n);return vec2(dot(uRl[i].xy,p)-uRs[i],dot(uRl[i].zw,p)+${f(SHIFT)}*n);}
vec3 relCopies(float v){float n=floor(v),F=1.57079633*ss(0.,1.,v-n);return vec3(n,cos(F),sin(F));} // number of the first copy, shares of it and the next
#ifdef BENT
vec4 waves4(vec4 x){x=fract(x*.15915494)-.5;x*=16.*abs(x)-8.;return x*(.775+.225*abs(x));} // sin() to a thousandth, for a third of its price on a phone
#else
#define waves4 sin
#endif
vec2 relSize(vec2 p){vec4 s=${G4(3)}*waves4(${G4(0)}*p.x+${G4(1)}*p.y+uRph);return ${f(LEVEL)}+vec2(s.x+s.y,s.z+s.w);} // groups
#define REL_HEX(READ,LEAST) highp vec2 k=${f(HEX.cells)}*vec2(p.x-.57735027*p.y,1.15470054*p.y),i=floor(k),f=k-i;ivec2 c=ivec2(i);bool up=f.x+f.y<1.;vec2 u=up?f:f-1.,v=f-vec2(1,0),q=f-vec2(0,1);vec3 w=max(1.-2.*vec3(dot(u,u)+u.x*u.y,dot(v,v)+v.x*v.y,dot(q,q)+q.x*q.y),0.);w=max(w*w-LEAST,0.);vec4 r=vec4(0);vec2 o;if(w.x>0.){o=p+relAt(c+(up?ivec2(0):ivec2(1)));r+=w.x*READ;}if(w.y>0.){o=p+relAt(c+ivec2(1,0));r+=w.y*READ;}if(w.z>0.){o=p+relAt(c+ivec2(0,1));r+=w.z*READ;}return r/length(w);
`;
export const RELIEF_VS = `${RELIEF_GLSL}
vec4 relLod(vec2 p,float lod){REL_HEX(textureLod(uRel,o,lod),0.)}
uniform vec3 uRq; // calm, 1 / fine, and how many levels coarser that is read
vec4 rises(float c,float te,float td,float q,float tx,float fd){ // rises() of src/relief.js, with the level last
 float v=clamp(log2(max(q,1.)),0.,${f(LEVELS)}),e=min(q,${f(SQUEEZE)});if(c<4.||c>185.||fd<=0.||uRs.z<=0.)return vec4(0,0,0,v);float air=ss(-.1,.35,te),a=ss(0.,.3,fd)*(1.-ss(td,td+1.1,te)*ss(30.,50.,c))*(1.-ss(4.,9.,te))*mix(.4,1.,ss(-4.,-1.2,te))*(1.-air*ss(76.,84.,c)*(1.-ss(130.,146.,c)));
 float lip=air*ss(40.,54.,c)*(1.-ss(131.,146.,c)),end=1.-ss(158.,185.,c),top=${f(SEAT.cap)}*(1.+${f(SEAT.crest)}*ss(30.,44.,c)*(1.-ss(90.,115.,c)));a*=uRs.z*mix(${f(SEAT.face)},1.,ss(${f(SEAT.behind[0])},${f(SEAT.behind[1])},c))*(1.-${f(1 - SEAT.face)}*ss(${f(SEAT.down[0])},${f(SEAT.down[1])},c)*(1.-air*(1.-ss(131.,146.,c))))*(1.-.3*lip)*min(2.,pow(max(q,1.9*lip),.8))/sqrt(.55+.45*tx*tx);
 return vec4(min(a*ss(4.,36.,c)*mix(1.,.45,ss(95.,135.,c)),top/(e*uRc.x+uRc.y))*end*(1.-uRq.x*ss(-7.,-3.5,te)*ss(14.,34.,c)*(1.-ss(115.,155.,c))),min(a*uRq.y*(.3*ss(10.,40.,c)+.55*ss(75.,115.,c)),top/(e*uRc.z+uRc.w))*end,lip,v);}
float relief(vec2 p,vec4 g,float lod){float h=0.;if(g.x+g.y<=0.)return h;vec2 e=relSize(p)*g.xy;vec3 k=relCopies(g.w);for(int m=0;m<2;m++){float s=m==0?k.y:k.z;if(s<1e-3)continue;if(g.x>0.)h+=s*e.x*relLod(relUv(0,p,k.x+float(m)),lod).x;if(g.y>0.)h+=s*e.y*relLod(relUv(1,p,k.x+float(m)),lod+uRq.z).x;}float r=.12*(g.x+g.y);return mix(h,.5*(h+sqrt(h*h+r*r)),g.z);}
`;
export const SPILL_GLSL = `uniform vec4 uSp[${2 * SPILL.most}];uniform vec3 uSn; // spills: label, z, age, life | squeeze, size, chance, speed; how many, and the labels they lie between
float spillAt(vec2 p){float w=0.;if(p.x<uSn.y||p.x>uSn.z)return w; // white() of src/relief.js
 for(int i=0;i<int(uSn.x);i++){vec4 s=uSp[2*i],q=uSp[2*i+1];float b=(p.y-s.y)/q.y;if(abs(b)>1.3)continue;float m=(p.x-s.x)/q.x/q.y+.5*b*b,v=q.w,u=min(s.z,s.w),run=v*u;if(s.z<=0.||m<-.3||m>run)continue;
  float l=.55+.5*sin(3.14159265*min(1.,.15+m/(v*s.w)))+.22*sin(2.7*m+6.3*q.z+2.*sign(b));w=max(w,(1.-ss(.55,1.,abs(b)/l))*ss(-.3,.05,m)*ss(0.,.3,s.z)*exp(-max(0.,s.z-max(m,0.)/v)/${f(SPILL.fade)})*(1.-ss(${f(SPILL.gone - 1)},${f(SPILL.gone)},s.z-s.w)));}return w;}
`;
// p: label and z. g: strengths. Gives the slopes along the label and along z, height, and how torn. The slope of the groups themselves is left out: they are 10 m long and more.
export const RELIEF_FS = `${RELIEF_GLSL}
#ifdef BENT
vec4 relG(vec2 p,vec2 dx,vec2 dy){REL_HEX(textureGrad(uRel,o,dx,dy),.07)}
vec3 lightCopies(float v){float n=floor(v),w=ss(.4,.6,v-n);vec2 q=vec2(1.-w,w),e=q*q;return vec3(n,q*(1.57079633+e*(-.64596+e*.07516)));} // for the light alone the copies, and the hexagons above, are mixed over a shorter stretch, so that most pixels read one
#else
vec4 relG(vec2 p,vec2 dx,vec2 dy){REL_HEX(textureGrad(uRel,o,dx,dy),0.)}
#define lightCopies relCopies
#endif
vec4 relShade(vec2 p,vec2 px,vec2 py,vec4 g){vec2 e=relSize(p)*g.xy;vec3 k=lightCopies(g.w);vec4 r=vec4(0);
 for(int i=0;i<4;i++){int l=i>>1,m=i&1;float s=(l==0?e.x:e.y)*(m==0?k.y:k.z),n=k.x+float(m);
#ifdef BENT
  s-=.025;s*=ss(.03,.06,s); // a copy or layer this weak is not worth a read. The strong ones keep their strength
#endif
  if(s<=.003)continue;vec2 d=uRl[l].xz*exp2(-n),b=uRl[l].yw;vec4 v=relG(relUv(l,p,n),d*px.x+b*px.y,d*py.x+b*py.y);r.z+=s*v.x;r.xy+=s*${f(SEAT.size)}*vec2(dot(d,v.yz),dot(b,v.yz));if(l==0)r.w+=(v.w+uRs.w)*s;}
 float n=.12*(g.x+g.y),l=sqrt(r.z*r.z+n*n)+1e-6;r.xy*=1.-.5*g.z*(1.-r.z/l);return r;}
// Any texture laid over water (label along x, z along y; both in tiles) in the copies of src/relief.js, so that squeezed water does not draw it out. at: turns that into where to read, k: relCopies()
#define EVENLY(name,read) vec4 name(sampler2D s,vec2 p,vec2 dx,vec2 dy,vec4 mean,vec3 k,bool turn){vec4 r=vec4(0);for(int m=0;m<2;m++){float w=m==0?k.y:k.z,n=k.x+float(m);if(w<.03)continue;vec2 d=vec2(exp2(-n),1);vec2 q=p*d,a=dx*d,b=dy*d;r+=w*(turn?read(s,q.yx+vec2(${f(SHIFT)}*n,0),a.yx,b.yx,mean):read(s,q+vec2(0,${f(SHIFT)}*n),a,b,mean))-w*mean;}return r+mean;}
EVENLY(evenly,hex)
EVENLY(evenly2,fine)
// The ripple tile (src/rough.js) at a label and z, in the same copies as sea() there. uRr is declared in WATER_FS
vec4 ripAt(sampler2D s,vec2 p,vec2 px,vec2 py,vec3 k,vec4 mean){vec4 r=vec4(0);for(int m=0;m<2;m++){float w=m==0?k.y:k.z,n=k.x+float(m);if(w<.03)continue;vec2 d=vec2(exp2(-n),1),q=p*d,a=px*d,b=py*d;r+=w*(hexAll(s,vec2(uRr.x*q.x+uRr.y*q.y-uRr.z,uRr.x*q.y-uRr.y*q.x+${f(SHIFT)}*n),vec2(uRr.x*a.x+uRr.y*a.y,uRr.x*a.y-uRr.y*a.x),vec2(uRr.x*b.x+uRr.y*b.y,uRr.x*b.y-uRr.y*b.x),mean)-mean);}return r+mean;}
${SPILL_GLSL}float relDense(vec3 k){return exp2(-k.x)*(k.y*k.y+.5*k.z*k.z);} // how much flatter slopes along the water are for it
// Old foam on a clean face: a few lacy patches, no longer up the face than across. fk: as the foam's scale. f: noise
float faceFoam(vec2 uv,vec2 ux,vec2 uy,float fk,vec3 k,float b,float D){float p=evenly(uFoam,uv*fk*.55+.07*b,ux*fk*.55,uy*fk*.55,FOAM,k,true).b,l=0.,q=p*(.55+.6*b)+.3*D;if(q>.56&&p+.3*D>.52)l=evenly2(uFoam,uv*fk*2.3,ux*fk*2.3,uy*fk*2.3,FOAM,k,true).r;return ss(.56,.78,q)*ss(.38,.72,l+.25*D);} // up to q = .56 it is 0 whatever the second read says
`;
