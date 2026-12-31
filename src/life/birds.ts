// Birds in the air and a sea lion in the water, each where it lives. docs/LIFE.md says where that is known from, and what is by eye.
// Pelicans and boobies fly as the pelicans of California are seen to: low over the steep front of a wave that has not broken, where the water pushes the air up; shortly before it breaks they swing up and out to sea and glide down onto the next one. Where the air rises fast enough they hold still, elsewhere they beat their wings a few times and glide, one after the other down the line.
// Gulls and frigatebirds go round over one spot at a steady speed through the air: with the wind they are fast over the water, against it slow, and they lean into the turn as much as that turn takes.
// Everything is a pure function of the time and the wave, so a replay shows the same. All of them are one mesh and one draw call; nothing at low.
//   const birds = new Birds(); engine.extras.push(birds); birds.keep = () => ({ p }) | null: a rider they fly over instead of through.
import { CONTACT, FLOW } from '../field.js'; import { Mesh } from './figures.js'; import { createAir } from '../play/sea.js'; import { AIR, setAir } from '../play/air.js'; import { paintCode } from '../play/body.js'; import { later, inTurn } from '../boot.js'; import { KNOT } from '../wind.js';
import type { BootGpu } from '../boot.js';
import type { Prog } from '../draw.js';
import type { WaveEngine } from '../engine.js';
import type { Joint, WaveField } from '../field.js';
import type { Cam } from './figures.js';
interface Living { n: number; beats?: number; air?: number; arm?: number[]; rest?: number[]; gap?: number; over?: number }
interface Spot { line?: string; every?: number; soon?: number; round?: string; n?: number; high?: number[]; wide?: number[]; lion?: number }
interface Line extends Spot { line: string; every: number }
interface Ring extends Spot { round: string; n: number; high: number[]; wide: number[] }
type Sea = WaveField & { open?: boolean };
interface Flight { kind: string; j: number; dir: number; v: number; at: number; from: number; to: number; hops: number[]; hop: number; first: number; zp: number; marks: Map<number, number[]>[]; n: number }
type Skin = (z: number, c: number) => number[];
interface Flock { v: Float32Array<ArrayBuffer>; c: Uint8Array<ArrayBuffer>; s: Uint8Array<ArrayBuffer>; i: Uint16Array<ArrayBuffer>; from: number[] }
// beats: a second, by Pennycuick's rule from weight, span and area. air: m/s through the air. arm: where the wing begins and where its wrist is, m from the middle.
export const KIND: Record<string, Living> = {
  gull: { n: 6, beats: 3.3, air: 10.5, arm: [0.05, 0.34], rest: [0.16, -0.10] }, pelican: { n: 7, beats: 2.5, air: 13.4, arm: [0.08, 0.5], rest: [0.05, -0.04], gap: 3.1, over: 1.0 }, lion: { n: 1 },
  booby: { n: 2, beats: 3.4, air: 13, arm: [0.05, 0.38], rest: [0.08, -0.06], gap: 5.5, over: 1.3 }, frigate: { n: 2, beats: 2, air: 9.5, arm: [0.06, 0.45], rest: [0.17, -0.12] },
};
const ORDER = Object.keys(KIND), FIRST = {} as Record<string, number>; export const SLOTS = ORDER.reduce((n, k) => { FIRST[k] = n; return n + KIND[k].n; }, 0); // in the mesh one after the other, so that those of a place lie side by side
// line: who flies along the wave, how many seconds from one flight to the next. soon: s before it breaks that they leave a wave, if not SOON: at Rincon they flew on the shoulder of his own wave, between him and the eye out in front of him. round: who circles: how many, metres over the sea, radius. lion: seconds between two looks round.
export const WHERE: Record<string, Spot> = {
  rincon: { line: 'pelican', every: 82, soon: 7 },
  steamer: { line: 'pelican', every: 76, lion: 67 }, mavericks: { round: 'gull', n: 5, high: [24, 44], wide: [26, 46] }, nazare: { round: 'gull', n: 6, high: [28, 58], wide: [28, 52] },
  teahupoo: { line: 'booby', every: 90, round: 'frigate', n: 1, high: [62, 80], wide: [48, 60] }, pipeline: { line: 'booby', every: 110, round: 'frigate', n: 2, high: [55, 85], wide: [45, 62] }, jaws: { line: 'booby', every: 120, round: 'frigate', n: 2, high: [70, 95], wide: [48, 62] }, sunset: { line: 'booby', every: 110, round: 'frigate', n: 2, high: [55, 85], wide: [45, 62] }, waimea: { line: 'booby', every: 110, round: 'frigate', n: 2, high: [60, 90], wide: [45, 62] },
};
const TAU = 2 * Math.PI, G = 9.81, S = CONTACT.stride, SOON = 3.2, AHEAD = 0.68, BACK = 190; // s before it breaks that they leave it; where on its front they are, in L before the crest; m before the peak that a flight begins
const clamp = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v, ss = (a: number, b: number, x: number) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, rnd = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const windAt = (s: { wind?: number; windDir?: number }) => { const w = s.wind || 0, a = ((s.windDir ?? 180) + (w < 0 ? 180 : 0)) * Math.PI / 180, v = Math.abs(w) * KNOT; return [v * Math.cos(a), v * Math.sin(a)]; };

// ---------- flight
// One flight along the waves: when it begins and ends, how fast it goes along the crest, and when it changes from which wave to the next. Found once, from when each wave breaks where.
export function flight(f: Sea, kind: string, j: number, every: number): Flight {
  const K = KIND[kind], soon = WHERE[f.key]?.soon ?? SOON, dir = f.def.dir || 1, hop = f.C * f.s.period / (f.C + 5) /* s from one wave to the next, that comes to meet them */, w = f.wave(Math.round((j + 0.2 + 0.4 * rnd(j, 1)) * every / f.s.period)), v = Math.sqrt(Math.max(36, K.air! ** 2 - f.C ** 2)), at = w.T - 5, from = at - BACK / v, to = at + Math.min(w.reach + 40, 330) / v, breaks = (k: number, t: number) => { const q = f.wave(k); return q.T + f.ride(q, Math.max(0, (t - at) * v)); }, hops = [];
  let k = w.i - 3; while (breaks(k, from) - from < soon + 1) k++; const first = k; for (let t = from; t < to; t += 0.25) if (breaks(k, t) - t < soon) { hops.push(t); k++; t += hop; }
  return { kind, j, dir, v, at, from, to, hops, hop, first, zp: w.zp, marks: [], n: K.n - Math.floor(rnd(j, 2) * (K.n > 3 ? 3 : 1.6)) };
}
// Where bird i of it is every STEP seconds: x, y, z and how fast the water below comes up, m/s, as the air does with it. A smooth line drawn through these gives its weight: it does not follow each ripple. Kept with the flight, so most frames ask the wave nothing.
const STEP = 0.6, jc = {} as Joint, pt = new Float64Array(24), out = new Float64Array(8 * S);
function mark(f: Sea, F: Flight, i: number, m: number) {
  const row = F.marks[i] ||= new Map(), had = row.get(m); if (had) return had; const K = KIND[F.kind], t = m * STEP, q = t - i * K.gap! / F.v, z = F.zp + F.dir * F.v * (q - F.at) + 0.5 * Math.sin(i * 2.1 + t * 0.23); let k = F.first, u = 0; for (const h of F.hops) { const s = (q + 0.15 * i - h) / F.hop; if (s >= 1) k++; else { u = clamp(s, 0, 1); break; } }
  const spot = (n: number) => f.crestX(f.wave(n), z, t, jc) + AHEAD * f.L; let x = spot(k); if (u > 0) x += (spot(k + 1) - x) * ss(0, 1, u); x += 0.35 * Math.sin(i * 1.7 + t * 0.31); for (let n = 0; n < 3; n++) { pt[n * 3] = x; pt[n * 3 + 1] = 1e3; pt[n * 3 + 2] = z + (n - 1) * 1.6; } f.contactMany(pt, t, out, 3); const av = (c: number) => (out[c] + 2 * out[S + c] + out[2 * S + c]) / 4;
  const o = [x, Math.max(av(CONTACT.y), out[S] - 0.4) + K.over! + 0.25 * Math.sin(i * 2.9 + t * 0.4) + (u > 0 ? (4 + 0.25 * f.L) * Math.sin(Math.PI * Math.pow(u, 0.75)) ** 2 : 0), z, u > 0 ? 0 : f.C * av(CONTACT.nx) / Math.max(0.3, av(CONTACT.ny))]; row.set(m, o); return o;
}
// The line through them, a cubic B-spline: where, how fast, and how that changes
function along(f: Sea, F: Flight, i: number, t: number, p: number[], v: number[], a: number[]) { const x = t / STEP, m = Math.floor(x), q = x - m, r = 1 - q, M = [-1, 0, 1, 2].map(k => mark(f, F, i, m + k)), P = [r * r * r / 6, (3 * q ** 3 - 6 * q * q + 4) / 6, (3 * r ** 3 - 6 * r * r + 4) / 6, q ** 3 / 6], V = [-r * r / 2, (3 * q * q - 4 * q) / 2, (4 * r - 3 * r * r) / 2, q * q / 2], A = [r, 3 * q - 2, 3 * r - 2, q]; for (let c = 0; c < 4; c++) { p[c] = v[c] = a[c] = 0; for (let k = 0; k < 4; k++) { p[c] += P[k] * M[k][c]; v[c] += V[k] * M[k][c] / STEP; a[c] += A[k] * M[k][c] / STEP ** 2; } } }
// A round: a closed line with the time at each of its places, for a steady speed through the air.
export function round(f: Sea, kind: string, i: number, W: number) {
  const K = KIND[kind], P = WHERE[f.key] as Ring, wide = P.wide[0] + (P.wide[1] - P.wide[0]) * rnd(i, 5), high = P.high[0] + (P.high[1] - P.high[0]) * rnd(i, 6), dir = f.def.dir || 1, w = f.wave(4), wind = windAt(f.s), va = Math.max(K.air!, 1.35 * Math.hypot(...wind)), x0 = f.crestX(w, w.zp, w.T) + (rnd(i, 7) - 0.75) * 90, z0 = w.zp + dir * (-40 + W * (i + 0.2 + 0.6 * rnd(i, 8))), way = rnd(i, 9) < 0.5 ? 1 : -1, N = 480, T = new Float64Array(N + 1);
  const place = (a: number, o: number[] = []) => { const b = a + TAU * rnd(i, 10); o[0] = x0 + wide * Math.cos(b) + 0.22 * wide * Math.cos(2 * b + 1); o[1] = high + 0.1 * high * Math.sin(b + 2) + 1.2 * Math.sin(2 * b); o[2] = z0 + way * 1.25 * wide * Math.sin(b); return o; }; let p = place(0); for (let n = 1; n <= N; n++) { const q = place(n / N * TAU), dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz), along = (dx * wind[0] + dz * wind[1]) / l, across = (dx * wind[1] - dz * wind[0]) / l; T[n] = T[n - 1] + l / (along + Math.sqrt(va * va - across * across)); p = q; }
  return { kind, T, place, at(t: number, o?: number[]) { const all = T[N]; t = ((t % all) + all) % all; let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (T[m] <= t) a = m; else b = m; } return place((a + (t - T[a]) / (T[b] - T[a])) / N * TAU, o); } };
}

// ---------- the shapes, metres; x to the bill, y up, z to the right wing. part: what moves
export const BODY = 0, WING = 1, HEAD = 2, WET = 3;
const mixc = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * k);
// A wing from its outline, rows [z, front, back]: an upper and a lower skin that do not share their corners. up, low: colour at z, and at c from the front 0 to the back 1. fingers: the feathers that stand apart at the tip.
function wings(m: Mesh, rows: number[][], up: Skin, low: Skin, fingers = 0) {
  for (const side of [1, -1]) {
    for (const top of [1, 0]) { const o = m.n, C = [0, 0.4, 1], at = (r: number[], c: number) => { const [z, a, b] = r, l = a - b; return [a - l * c, (c === 0.4 ? 0.10 * l : 0) * (top ? 1 : 0.72) + 0.02, side * z]; }, g = top ? up : low;
      rows.forEach((r, i) => { const p = rows[Math.max(0, i - 1)], q = rows[Math.min(rows.length - 1, i + 1)]; C.forEach((c, j) => { const P = at(r, c), a = at(p, c), b = at(q, c), d = at(r, C[Math.max(0, j - 1)]), e = at(r, C[Math.min(2, j + 1)]), u = b.map((v, k) => v - a[k]), w = d.map((v, k) => v - e[k]); let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n) * Math.sign(n[1] || 1) * (top ? 1 : -1); m.v.push(...P, ...n.map(v => v / l)); m.c.push(...g(r[0], c), WING); }); });
      for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < 2; j++) { const a = o + i * 3 + j; m.i.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } }
    if (fingers) { const [z1, a1, b1] = rows.at(-3)!, [z2, a2, b2] = rows.at(-1)!; for (let i = 0; i < fingers; i++) { const k = i / (fingers - 1), o = m.n, base = [(a1 + b1) / 2 + 0.04 - 0.05 * k, 0.02, z1 + 0.03], tip = [a2 + 0.10 - 0.22 * k, 0.03 + 0.02 * (1 - k), z2 + 0.03 - 0.10 * k * k], w = 0.017; for (const [p, d] of [[base, -w], [base, w], [tip, -w * 0.5], [tip, w * 0.5]] as [number[], number][]) { m.v.push(p[0] + d, p[1], side * p[2], 0, 1, 0); m.c.push(...up(z2, 0.5), WING); } m.i.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } }
  } return m;
}
// A body from rings [x, y, half height, half width]; top, under: colours at x.
function trunk(m: Mesh, rings: number[][], top: (x: number) => number[], under: (x: number) => number[], part = BODY, k = 8) { return m.loft(rings.map(([x, y, h, w]) => Array.from({ length: k }, (_, j) => { const a = (j + 0.5) / k * TAU; return [x, y + h * Math.sin(a), w * Math.cos(a)]; })), p => { const r = rings.reduce((b, q) => Math.abs(q[0] - p[0]) < Math.abs(b[0] - p[0]) ? q : b); return [...(p[1] > r[1] - 0.25 * r[2] ? top(p[0]) : under(p[0])), 0]; }, 0, part); }
const flat = (c: number[]) => () => c; // a tail: [z, front, back] as a wing, but it does not move
function tail(m: Mesh, rows: number[][], up: Skin, low: Skin) { const o = m.n; wings(m, rows, up, low); for (let i = o; i < m.n; i++) m.c[i * 4 + 3] = BODY; return m; }
function pelican(i: number) { // Pelecanus occidentalis californicus out of the breeding season: white neck, yellowish crown, silvery grey above, dark below; in flight the head lies back on the shoulders. Two in seven are young: brown all over, with a pale belly
  const young = i % 4 === 3, m = new Mesh(), silver = young ? [112, 98, 84] : [122, 118, 112], dark = [52, 45, 40], quill = [34, 31, 30], belly = young ? [186, 178, 164] : [62, 53, 47], neck = young ? [116, 100, 84] : [224, 218, 200], crown = young ? [120, 104, 88] : [232, 214, 160];
  wings(m, [[0.06, 0.10, -0.18], [0.28, 0.15, -0.14], [0.50, 0.175, -0.115], [0.72, 0.13, -0.11], [0.88, 0.07, -0.10], [0.95, 0.035, -0.08]], (z, c) => z > 0.7 ? mixc(silver, quill, ss(0.6, 0.85, z)) : c > 0.9 ? quill : silver, (z, c) => c > 0.3 && c < 0.6 ? mixc([128, 118, 106], dark, ss(0.4, 0.8, z)) : dark, 5);
  tail(m, [[0, -0.34, -0.53], [0.05, -0.35, -0.53], [0.10, -0.38, -0.50]], flat(silver), flat(dark));
  trunk(m, [[-0.44, 0.0, 0.03, 0.05], [-0.30, -0.01, 0.075, 0.10], [-0.10, -0.02, 0.115, 0.135], [0.08, -0.02, 0.115, 0.13], [0.20, 0.0, 0.09, 0.095], [0.27, 0.02, 0.05, 0.05]], flat(silver), flat(belly));
  m.tube([[0.18, -0.03, 0], [0.30, -0.02, 0], [0.33, 0.05, 0], [0.26, 0.10, 0]], [0.07, 0.055, 0.045, 0.045], neck, 0, BODY, 6); // the bend of the neck in front of the breast
  m.ball([0.31, 0.115, 0], [0.085, 0.052, 0.047], [...crown, 0], 0, HEAD, 7); m.loft([[0.37, 0.10, 0.026, 0.024], [0.52, 0.07, 0.021, 0.018], [0.66, 0.045, 0.010, 0.013], [0.70, 0.035, 0.006, 0.006]].map(([x, y, h, w]) => [[x, y + h, 0], [x, y, w], [x, y - 1.3 * h, 0], [x, y, -w]]), p => [...(p[1] > 0.08 - 0.12 * (p[0] - 0.4) ? [146, 132, 112] : [84, 72, 62]), 0], 0, HEAD); return m; // bill and folded pouch
}
function gull(i: number, slate: number[]) { // like a western or yellow-legged gull; every sixth is in its first winter, mottled brown
  const young = i === 4, m = new Mesh(), white = young ? [150, 134, 116] : [236, 236, 232], back = young ? [112, 98, 84] : slate, black = [26, 26, 28];
  wings(m, [[0.04, 0.08, -0.13], [0.20, 0.12, -0.095], [0.34, 0.135, -0.07], [0.48, 0.07, -0.08], [0.60, -0.01, -0.09], [0.69, -0.10, -0.125]], (z, c) => z > 0.55 ? black : c > 0.9 ? young ? [70, 60, 52] : z < 0.45 ? white : [90, 90, 92] : back, (z, c) => z > 0.57 ? black : c > 0.9 && z > 0.05 ? mixc(white, [120, 120, 124], young ? 0.8 : 0.6) : white);
  tail(m, [[0, -0.16, -0.29], [0.04, -0.17, -0.29], [0.085, -0.20, -0.28]], young ? flat(black) : flat(white), flat(white));
  trunk(m, [[-0.24, 0.0, 0.018, 0.03], [-0.12, -0.005, 0.05, 0.055], [0.02, -0.01, 0.07, 0.072], [0.12, 0, 0.06, 0.06], [0.20, 0.018, 0.042, 0.04]], x => x < 0.1 ? back : white, flat(white));
  m.ball([0.215, 0.028, 0], [0.05, 0.039, 0.034], [...white, 0], 0, HEAD, 7); m.tube([[0.25, 0.022, 0], [0.29, 0.018, 0], [0.315, 0.008, 0]], [0.013, 0.012, 0.005], young ? [50, 44, 42] : [226, 176, 46], 0, HEAD, 5); return m;
}
function frigate(i: number) { // Fregata minor: long crooked wings, a deep fork; the second is a female with a white breast
  const hen = i % 2 === 1, m = new Mesh(), black = [27, 26, 30], brown = [88, 74, 62];
  wings(m, [[0.05, 0.08, -0.13], [0.24, 0.155, -0.06], [0.45, 0.225, 0.035], [0.64, 0.15, -0.015], [0.86, 0, -0.10], [1.0, -0.12, -0.175], [1.10, -0.225, -0.235]], (z, c) => z > 0.1 && z < 0.42 && c > 0.3 && c < 0.6 ? brown : black, flat(black));
  for (const s of [1, -1]) for (const top of [1, 0]) { const o = m.n; for (const p of [[-0.26, 0.0, 0], [-0.26, 0.0, 0.055 * s], [-0.46, 0, 0.02 * s], [-0.68, 0, 0.105 * s], [-0.44, 0, 0.075 * s]]) { m.v.push(...p, 0, top ? 1 : -1, 0); m.c.push(...black, BODY); } m.i.push(o, o + 1, o + 2, o + 1, o + 4, o + 2, o + 2, o + 4, o + 3); }
  trunk(m, [[-0.30, 0, 0.02, 0.032], [-0.14, -0.005, 0.055, 0.058], [0.02, -0.01, 0.075, 0.075], [0.13, 0, 0.058, 0.056], [0.21, 0.02, 0.036, 0.034]], flat(black), x => hen && x > -0.08 && x < 0.17 ? [226, 224, 218] : black);
  m.ball([0.235, 0.03, 0], [0.05, 0.037, 0.033], [...black, 0], 0, HEAD, 6); m.tube([[0.27, 0.025, 0], [0.34, 0.018, 0], [0.375, 0.016, 0], [0.38, -0.004, 0]], [0.012, 0.009, 0.007, 0.003], [128, 124, 126], 0, HEAD, 5); return m;
}
function booby() { // Sula leucogaster: dark brown, with a belly and an inner wing below of clean white, cut off straight at the breast
  const m = new Mesh(), brown = [58, 44, 36], white = [238, 236, 230];
  wings(m, [[0.04, 0.065, -0.12], [0.22, 0.10, -0.075], [0.38, 0.115, -0.055], [0.54, 0.035, -0.07], [0.67, -0.055, -0.11], [0.74, -0.13, -0.145]], flat(brown), (z, c) => c > 0.3 && c < 0.6 && z < 0.5 ? white : brown);
  tail(m, [[0, -0.20, -0.43], [0.025, -0.21, -0.38], [0.055, -0.23, -0.31]], flat(brown), flat([84, 68, 58]));
  trunk(m, [[-0.28, 0, 0.022, 0.034], [-0.14, -0.005, 0.055, 0.058], [0.02, -0.01, 0.075, 0.075], [0.13, 0, 0.06, 0.058], [0.23, 0.01, 0.042, 0.04]], flat(brown), x => x < 0.10 ? white : brown);
  m.ball([0.255, 0.016, 0], [0.055, 0.04, 0.036], [...brown, 0], 0, HEAD, 6); m.tube([[0.295, 0.012, 0], [0.34, 0.006, 0], [0.39, -0.004, 0]], [0.021, 0.015, 0.003], [206, 196, 142], 0, HEAD, 6); return m;
}
function lion() { // Zalophus californianus: head and neck, wet; y is 0 at the water
  const m = new Mesh(), fur = [58, 42, 31]; m.tube([[-0.34, -0.62, 0], [-0.20, -0.24, 0], [-0.11, 0.02, 0], [-0.045, 0.17, 0], [0.03, 0.255, 0], [0.12, 0.272, 0], [0.19, 0.258, 0], [0.25, 0.243, 0], [0.275, 0.236, 0]], [0.21, 0.180, 0.152, 0.130, 0.114, 0.092, 0.064, 0.050, 0.030], fur, 0, WET, 10);
  for (const s of [1, -1]) { m.ball([0.145, 0.300, 0.058 * s], 0.016, [8, 7, 7, 0], 0, WET, 6); m.tube([[0.02, 0.27, 0.095 * s], [-0.015, 0.262, 0.125 * s], [-0.04, 0.245, 0.135 * s]], [0.012, 0.010, 0.003], [42, 30, 23], 0, WET, 4); } m.ball([0.284, 0.250, 0], [0.013, 0.014, 0.020], [14, 12, 12, 0], 0, WET, 5); return m;
}
const MAKE: Record<string, (i: number) => Mesh> = { gull: i => gull(i, [98, 102, 108]), pelican, lion, booby, frigate };
// All of them in one: corners, then how the corners of each are found. One bird a step, so that no frame waits for the whole flock.
export function* flocking(): Generator<undefined, Flock> { const v = [], c = [], s = [], ix = [], from = [0]; for (const k of ORDER) for (let i = 0; i < KIND[k].n; i++) { yield; const m = MAKE[k](i), o = v.length / 6; for (const x of m.v) v.push(x); for (let q = 0; q < m.c.length; q++) c.push(q % 4 === 3 ? m.c[q] % 16 : m.c[q]); for (let q = 0; q < m.n; q++) s.push(from.length - 1); for (const x of m.i) ix.push(x + o); from.push(ix.length); } yield; return { v: new Float32Array(v), c: new Uint8Array(c.map(Math.round)), s: new Uint8Array(s), i: new Uint16Array(ix), from }; }
export const flock = () => { const g = flocking(); for (;;) { const r = g.next(); if (r.done) return r.value; } };

const VS = `#version 300 es
precision highp float;layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aC;layout(location=3)in float aS;uniform mat4 uVP;uniform vec4 uA[${SLOTS}],uB[${SLOTS}],uC[${SLOTS}];out vec3 vN,vP,vC;out float vW,vG; // uA: x y z yaw | uB: nose up, lean, inner and outer wing | uC: where the wing begins, its wrist, size, the head turned
vec2 rot(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
void main(){int i=int(aS+.5);vec4 A=uA[i],B=uB[i],C=uC[i];float part=floor(aC.a*255.+.5);vec3 p=aP,n=aN;
 if(part==1.){float s=sign(p.z),r=abs(p.z),m=n.z*s;if(r>C.x){vec2 q=vec2(min(r,C.y)-C.x,p.y);float over=max(r-C.y,0.);vec2 w=over>0.?rot(vec2(q.x,0.),B.z)+rot(vec2(over,p.y),B.w):rot(q,B.z);float a=mix(B.z,B.w,smoothstep(C.y*.8,C.y*1.2,r));p.z=s*(C.x+w.x);p.y=w.y;p.x-=.25*over*abs(B.w);vec2 k=rot(vec2(m,n.y),a);n.z=s*k.x;n.y=k.y;}}
 else if(part>1.){float o=part>2.?0.:.22;p.x-=o;p.xz=rot(p.xz,C.w);n.xz=rot(n.xz,C.w);p.x+=o;}
 p*=C.z;p.zy=rot(p.zy,-B.y);n.zy=rot(n.zy,-B.y);p.xy=rot(p.xy,B.x);n.xy=rot(n.xy,B.x);p.xz=rot(p.xz,A.w);n.xz=rot(n.xz,A.w);p+=A.xyz;
 vP=p;vN=n;vC=pow(aC.rgb,vec3(2.2));vW=part==1.?1.:0.;vG=part>2.?1.:.12;gl_Position=C.z>0.?uVP*vec4(p,1):vec4(2,2,2,1);}`;
const FS = `#version 300 es
precision highp float;in vec3 vN,vP,vC;in float vW,vG;out vec4 o;uniform vec3 uEye,uSun,uSunCol,uSky,uGround;uniform float uExp;
${AIR}
void main(){vec3 N=normalize(vN),V=normalize(uEye-vP);float d=dot(N,uSun),nl=max(d,0.),nh=max(dot(N,normalize(uSun+V)),0.),f=pow(1.-max(dot(N,V),0.),4.);
 vec3 c=vC*(uSunCol*(nl+.30*vW*max(-d,0.))+mix(uGround,uSky,.5+.5*N.y))+vG*(uSunCol*nl*pow(nh,60.)*.5+mix(uGround,uSky,.5+.5*reflect(-V,N).y)*(.02+.35*f));c=far(c,vP,uEye);c*=uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1);}`; // as the other people and things are lit (figures.js); some of the sun comes through the feathers of a wing

export interface Birds {
  A: Float32Array<ArrayBuffer>; B: Float32Array<ArrayBuffer>; C: Float32Array<ArrayBuffer>; keep: () => { p: number[] } | null; s: object | null; key?: string; drawn: number; tris: number; shown: number[]; p: number[]; v: number[]; a: number[]; a3?: number[][]; flow: Float64Array<ArrayBuffer>;
  P?: Prog | null; coming?: boolean; off?: boolean; vao?: WebGLVertexArrayObject | null; bufs: WebGLBuffer[]; from: number[]; air?: ReturnType<typeof createAir> | null;
  P0?: Spot | null; flights: Map<number, Flight>; looks: Map<number, { x: number; z: number; yaw: number; way: number } | null>; rounds: ReturnType<typeof round>[]; arm: number; hand: number; yaw: number; lean: number; pitch: number;
}
export class Birds {
  constructor() { this.A = new Float32Array(SLOTS * 4); this.B = new Float32Array(SLOTS * 4); this.C = new Float32Array(SLOTS * 4); this.keep = () => null; this.s = null; this.drawn = 0; this.tris = 0; this.shown = []; this.p = []; this.v = []; this.a = []; this.flow = new Float64Array(FLOW.stride); }
  // Made while the picture moves, a piece a frame, as the figures are: the first bird stops nothing.
  prepare(e: BootGpu & { field?: Sea }) { if (this.P || this.coming) return; this.coming = true; const gl = e.gl; inTurn(e, () => { if (!this.coming) return; const P = this.P = e.program(VS, paintCode(FS), []); const g = flocking(); let m: Flock | undefined; const live = (f: () => void) => () => { if (this.P === P) f(); }; return later(e, [...Array.from({ length: SLOTS + 2 }, () => live(() => { m = g.next().value as Flock | undefined; })), live(() => this.build(gl, m!)), live(() => { if (e.field) this.settle(e.field); }), live(() => { if (e.field && this.P0) this.step(e.field, 1e3); }), [P, () => { gl.bindVertexArray(this.vao!); gl.drawElements(gl.TRIANGLES, 3, gl.UNSIGNED_SHORT, 0); }], live(() => { this.coming = false; })]).catch(x => { this.coming = false; this.off = true; throw x; }); }, 'birds'); }
  build(gl: WebGL2RenderingContext, m: Flock) { const buf = (d: BufferSource, to: number = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(to, b); gl.bufferData(to, d, gl.STATIC_DRAW); return b; }; this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao); const at = (l: number, n: number, t: number, norm: boolean, s: number, o: number) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, norm, s, o); }, v = buf(m.v); at(0, 3, gl.FLOAT, false, 24, 0); at(1, 3, gl.FLOAT, false, 24, 12); const c = buf(m.c); at(2, 4, gl.UNSIGNED_BYTE, true, 0, 0); const s = buf(m.s); at(3, 1, gl.UNSIGNED_BYTE, false, 0, 0); this.bufs = [v, c, s, buf(m.i, gl.ELEMENT_ARRAY_BUFFER)]; gl.bindVertexArray(null); this.from = m.from; }
  // Who is about at this place and with this swell and wind
  settle(f: Sea) { this.s = f.s; this.key = f.key; const P = this.P0 = f.open ? null : WHERE[f.key]; this.flights = new Map(); this.looks = new Map(); this.rounds = P?.round ? Array.from({ length: P.n! }, (_, i) => round(f, P.round!, i, P.round === 'gull' ? 42 : 90)) : []; }
  put(k: number, x: number, y: number, z: number, yaw: number, pitch: number, lean: number, arm: number, hand: number, size: number, gaze: number) { const o = k * 4, a = this.A, b = this.B, c = this.C, W = KIND[this.kindOf(k)!].arm || [0, 0]; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = yaw; b[o] = pitch; b[o + 1] = lean; b[o + 2] = arm; b[o + 3] = hand; c[o] = W[0]; c[o + 1] = W[1]; c[o + 2] = size; c[o + 3] = gaze; this.shown.push(k); }
  kindOf(k: number) { return ORDER.findLast(n => FIRST[n] <= k); }
  // The wings: beats, and how strong they are now, 0 to 1. The outer half follows a little later and bends the other way at the turn.
  wing(kind: string, t: number, strong: number, seed: number) { const K = KIND[kind], a = TAU * (K.beats! * t + seed), r = K.rest!; this.arm = r[0] + strong * (0.10 + 0.52 * Math.sin(a)) + 0.012 * Math.sin(t * 1.7 + seed * 20); this.hand = r[1] + strong * (0.05 + 0.80 * Math.sin(a - 0.85)) + 0.02 * Math.sin(t * 2.3 + seed * 30); }
  // How a bird holds itself that has this speed v and change of speed a over the ground: nose where it flies through the air, leaning so that it turns as it does.
  hold(v: number[], a: number[], W: number[]) { const u = v[0] - W[0], w = v[2] - W[1], va = Math.hypot(u, w) || 1; this.yaw = Math.atan2(w, u); this.lean = clamp(Math.atan((u * a[2] - w * a[0]) / va / G), -0.85, 0.85); this.pitch = clamp(Math.atan2(v[1], va), -0.4, 0.4) + 0.03; }
  line(f: Sea, t: number, W: number[]) {
    const P = this.P0 as Line, K = KIND[P.line], j0 = Math.floor(t / P.every), p = this.p, v = this.v, a = this.a; for (let j = j0 - 1; j <= j0 + 1; j++) { let F = this.flights.get(j); if (!F) { if (this.flights.size > 6) this.flights.clear(); this.flights.set(j, F = flight(f, P.line, j, P.every)); } if (t < F.from || t > F.to + F.n * K.gap! / F.v) continue;
      for (let i = 0; i < F.n; i++) { const q = t - i * K.gap! / F.v, show = ss(F.from, F.from + 3, q) * (1 - ss(F.to - 3, F.to, q)); if (!(show > 0)) continue; along(f, F, i, t, p, v, a); const tau = t - i * 0.33, cyc = (tau / 4.6 + rnd(F.j, 4)) % 1, beat = (1 - ss(0.45, 1.0, p[3])) * ss(0, 0.06, cyc) * (1 - ss(0.36, 0.44, cyc));
        this.hold(v, a, W); this.wing(P.line, tau, beat, 0.02 * i); this.put(FIRST[P.line] + i, p[0], this.clear(p[0], p[1], p[2]) + 0.03 * beat * Math.sin(TAU * K.beats! * tau + 2), p[2], this.yaw, this.pitch, this.lean, this.arm, this.hand, (0.95 + 0.08 * rnd(i, 3)) * show, 0.12 * Math.sin(t * 0.7 + i * 2)); } return; } // one flight at a time
  }
  // Over a rider, not through him
  clear(x: number, y: number, z: number) { const K = this.keep()?.p; if (!K) return y; const d2 = (x - K[0]) ** 2 + (z - K[2]) ** 2, k = Math.exp(-d2 / 80); return y + k * Math.max(0, K[1] + 4 - y); }
  circle(t: number, W: number[]) { const H = 0.35, a = this.a3 ||= [[], [], []], v = this.v, g = this.a; this.rounds.forEach((R, i) => { const T = t + 1000 * rnd(i, 11); for (let k = 0; k < 3; k++) R.at(T + (k - 1) * H, a[k]); for (let c = 0; c < 3; c++) { v[c] = (a[2][c] - a[0][c]) / 2 / H; g[c] = (a[2][c] - 2 * a[1][c] + a[0][c]) / H / H; } this.hold(v, g, W); const up = v[1], cyc = (t / (R.kind === 'gull' ? 7.3 : 23) + rnd(i, 12)) % 1, beat = (R.kind === 'gull' ? 0.75 : 0.6) * ss(0, 0.04, cyc) * (1 - ss(0.2, 0.26, cyc)) * (0.55 + 0.45 * ss(-0.5, 0.5, up)); this.wing(R.kind, t, beat, rnd(i, 13)); this.put(FIRST[R.kind] + i, a[1][0], this.clear(...a[1] as [number, number, number]), a[1][2], this.yaw, this.pitch, this.lean, this.arm, this.hand, 0.95 + 0.1 * rnd(i, 14), 0.5 * Math.sin(t * 0.37 + i * 3) * ss(-0.2, 0.6, Math.sin(t * 0.21 + i))); }); }
  // A head comes up on the shoulder or outside of the break, looks round and sinks. The place is found when it is first wanted: the first of a few where the water stays whole for as long.
  look(f: Sea, t: number) {
    const every = this.P0!.lion!, n = Math.floor(t / every), s = t - n * every - 3 - 12 * rnd(n, 21), long = 8 + 7 * rnd(n, 22); if (s < -0.5 || s > long + 1 || rnd(n, 23) < 0.2) return; let L = this.looks.get(n); const flow = this.flow, dir = f.def.dir || 1;
    if (L === undefined) { if (this.looks.size > 4) this.looks.clear(); L = null; const t0 = n * every + 3 + 12 * rnd(n, 21), w = f.wave(Math.floor(t0 / f.s.period)); for (let k = 0; k < 6 && !L; k++) { const z = w.zp + dir * (15 + 95 * rnd(n, 24 + k)), x = f.crestX(w, z, w.T + f.ride(w, Math.abs(z - w.zp))) - f.L * (2.5 + 5 * rnd(n, 31 + k)); let bad = false; for (let q = 0; q < 8 && !bad; q++) { pt[0] = x; pt[1] = 1e3; pt[2] = z; f.contactMany(pt, t0 + q * long / 7, out, 1, 0.5, flow); bad = out[CONTACT.depth] < 1.6 || flow[FLOW.turbulence] > 0.25 || out[CONTACT.roof] < 1e9 || out[CONTACT.ny] < 0.85; } if (!bad) L = { x, z, yaw: TAU * rnd(n, 38), way: rnd(n, 39) - 0.5 }; } this.looks.set(n, L); } if (!L) return;
    const up = ss(0, 1.1, s) * (1 - ss(long - 0.9, long, s)), x = L.x + 0.25 * s * Math.cos(L.yaw), z = L.z + 0.25 * s * Math.sin(L.yaw); for (let k = 0; k < 3; k++) { pt[k * 3] = x + (k - 1) * 0.5; pt[k * 3 + 1] = 1e3; pt[k * 3 + 2] = z; } f.contactMany(pt, t, out, 3); const y = (out[0] + 2 * out[S] + out[2 * S]) / 4;
    this.put(FIRST.lion, x, y - 0.42 * (1 - up) - 0.10 + 0.025 * Math.sin(t * 1.9), z, L.yaw, 0.10 - 0.35 * (1 - up) + 0.04 * Math.sin(t * 1.1), 0.05 * Math.sin(t * 0.8), 0, 0, 1, 1.1 * L.way * Math.sin(s * 0.55) + 0.7 * ss(0.3, 0.7, Math.sin(s * 0.9 + 6 * L.way)) * Math.sign(L.way));
  }
  // Everybody's place at t, in A B C; shown: which slots
  spot(kind: string, i: number) { const k = FIRST[kind] + i, A = this.A; return this.shown.includes(k) && this.C[k * 4 + 2] > 0 ? [A[k * 4], A[k * 4 + 1], A[k * 4 + 2]] : null; } // where one is that can be seen, for who hears it (cries.js)
  step(f: Sea, t: number) { this.A.fill(0); this.B.fill(0); this.C.fill(0); this.shown.length = 0; if (this.s !== f.s || this.key !== f.key) this.settle(f); const P = this.P0; if (!P) return; const W = windAt(f.s); if (P.line) this.line(f, t, W); if (P.round) this.circle(t, W); if (P.lion) this.look(f, t); }
  frame(e: WaveEngine, t: number, cam: Cam, vp: Float32Array) {
    this.drawn = this.tris = 0; if (this.off || e.q.name === 'low' || e.cuts?.has('birds')) return; this.prepare(e); if (this.coming || e.under) return; this.step(e.field, t); if (!this.shown.length) return; const C = this.C, A = this.A; for (const k of this.shown) if (Math.hypot(A[k * 4] - cam.eye[0], A[k * 4 + 1] - cam.eye[1], A[k * 4 + 2] - cam.eye[2]) < 1.5) C[k * 4 + 2] = 0; // not inside the eye
    const gl = e.gl, P = this.P!, u = P.u, v = (this.air ||= createAir(e)).view(t, cam, vp), a = this.from[Math.min(...this.shown)], b = this.from[Math.max(...this.shown) + 1]; gl.useProgram(P.p); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uEye, cam.eye); gl.uniform3fv(u.uSun, v.sun); gl.uniform3fv(u.uSunCol, v.sunCol); gl.uniform3fv(u.uSky, v.sky); gl.uniform3fv(u.uGround, v.ground); gl.uniform1f(u.uExp, v.exposure); setAir(gl, u, v); gl.uniform4fv(u.uA, A); gl.uniform4fv(u.uB, this.B); gl.uniform4fv(u.uC, C); gl.disable(gl.CULL_FACE); gl.bindVertexArray(this.vao!); gl.drawElements(gl.TRIANGLES, b - a, gl.UNSIGNED_SHORT, a * 2); gl.bindVertexArray(null); this.drawn = 1; this.tris = (b - a) / 3;
  }
  dispose(e: { gl: WebGL2RenderingContext }) { const gl = e.gl; if (this.vao) { gl.deleteVertexArray(this.vao); this.bufs.forEach(b => gl.deleteBuffer(b)); } if (this.P) gl.deleteProgram(this.P.p); this.P = this.vao = this.air = null; this.coming = false; }
}
