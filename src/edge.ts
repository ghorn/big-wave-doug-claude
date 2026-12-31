// The breaking edge of a wave as it really runs, over the lumps of src/lineup.js, and what follows it: cameras, and a line that a rider could take. All of it is worked out once per wave from the reef line alone,
// so it is as much a pure function of (wave, time) as the water is. Distances run from the peak down the line, seconds s from when the lip starts to fall at the peak of an even wave (w.T).
import { reefAt, reefInverse, sooner } from './field.js'; import { lumps } from './lineup.js';
import type { Lump } from './lineup.js';
import type { Joint, Wave, WaveField } from './field.js';
// Per half metre of reef from the peak: when the lip starts to fall there (A), and everything up to there (top). Per 0.1 s: how far the break has come (main), how much further than an even one (swing), and a rider and the Inside camera (rider, view)
export interface Edge { A: Float64Array; top: Float64Array; n: number; end: number; step: number; main: Float64Array; swing: Float64Array; rider: Float64Array; view: Float64Array; lead: number; deep: number; made: boolean }
const mix = (a: number, b: number, f: number) => a + (b - a) * f, STEP = 0.5, DS = 0.1;
// What a rider is assumed to manage. fast: speed along the wave, in swell speeds; a usual wave needs 1 to 1.55. view: the same for the Inside camera, which may race harder so as to stay longer in the tube. land: he passes a place before the lip has fallen this share of its way there.
// wait: how far ahead of the lip, in clock units, he may have to be to make the next section; further out there is no wave to stand on.
export const RIDER = { fast: 1.8, view: 2.2, land: 0.82, wait: 2 };
const made = new WeakMap<Wave, Edge>(), none = { e: 0, m: 0, h: 1 }, none2 = {} as Joint;
const blur = (v: Float64Array, sigma: number) => { const n = Math.ceil(3 * sigma / DS), g = Array.from({ length: n + 1 }, (_, i) => Math.exp(-0.5 * (i * DS / sigma) ** 2)), out = new Float64Array(v.length); for (let i = 0; i < v.length; i++) { let a = 0, b = 0; for (let k = -n; k <= n; k++) { const q = g[Math.abs(k)]; a += q * v[Math.min(v.length - 1, Math.max(0, i + k))]; b += q; } out[i] = a / b; } return out; };
const read = (v: Float64Array, s: number) => { const q = Math.min(v.length - 1.001, Math.max(0, (s + 3) / DS)), i = Math.floor(q); return mix(v[i], v[i + 1], q - i); };
export function edgeOf(field: WaveField, w: Wave) {
  let E = made.get(w); if (E) return E; const p = field.def.peakWidth, C = field.C, end = w.after < 1 ? Math.min(w.fast, 0.9 * w.reach) : 0.9 * w.reach, n = Math.max(3, Math.ceil(end / STEP) + 1), A = new Float64Array(n), top = new Float64Array(n);
  // When the lip starts to fall at each distance, and when everything up to there has started.
  for (let i = 0; i < n; i++) { const d = i * STEP; lumps(field.lineup, w, w.zp + w.dir * d, none as Lump); A[i] = (reefAt(w, Math.hypot(d, p) - p) * w.tan + none.e) / C; top[i] = i ? Math.max(top[i - 1], A[i]) : A[0]; }
  const even = (s: number) => { const y = C * s / w.tan; return y <= 0 ? 0 : Math.min((n - 1) * STEP, Math.sqrt((p + Math.max(0, reefInverse(w, y))) ** 2 - p * p)); }, slots = Math.ceil((Math.max(top[n - 1], field.ride(w, end)) + 6) / DS) + 1;
  const main = new Float64Array(slots); for (let i = 0, k = 0; i < slots; i++) { const s = i * DS - 3; while (k < n - 1 && top[k + 1] <= s) k++; main[i] = s < top[0] ? 0 : k * STEP; }
  // The rider goes as late as he can and still passes every place ahead in time at the speed he has.
  const lands = RIDER.land * w.td, quick = field.def.fall && w.limit >= 2, late = Float64Array.from(A, (_, i) => (lands - (quick ? sooner(lands, field.fallAt(w, i * STEP), w.td) : 0)) * w.tu), pass = (v: number) => { const P = new Float64Array(n); for (let i = n - 1; i >= 0; i--) P[i] = Math.min(A[i] + late[i], i < n - 1 ? P[i + 1] - STEP / v : Infinity); return P; }, line = (P: Float64Array) => { const at = new Float64Array(slots); for (let i = 0, k = 0; i < slots; i++) { const s = i * DS - 3; while (k < n - 1 && P[k + 1] <= s) k++; at[i] = s <= P[0] ? 0 : k === n - 1 ? k * STEP : (k + (s - P[k]) / (P[k + 1] - P[k])) * STEP; } return blur(at, 0.35); }, P = pass(RIDER.fast * C);
  let lead = Infinity, deep = 0, time = 0; for (let i = 0; i < n; i++) { const tau = (P[i] - A[i]) / w.tu, dt = i ? P[i] - P[i - 1] : 0; lead = Math.min(lead, tau); time += dt; if (tau > 0.35 * w.td) deep += dt; }
  E = { A, top, n, end, step: STEP, main, swing: blur(main.map((d, i) => d - even(i * DS - 3)), 1.1), rider: line(P), view: line(pass(RIDER.view * C)), lead, deep: time ? deep / time : 0, made: w.limit > 2 && lead > -RIDER.wait }; made.set(w, E); return E;
}
// Metres that the main edge is ahead of (or behind) an even one, smoothed over about 3 s: what a camera adds so as to go along with surges and stalls without copying every jump.
export const swing = (field: WaveField, w: Wave, t: number, tau: number) => read(edgeOf(field, w).swing, t - w.T - tau * w.tu);
export const mainEdge = (field: WaveField, w: Wave, t: number, tau: number) => read(edgeOf(field, w).main, t - w.T - tau * w.tu); // where everything nearer the peak has reached clock tau. It jumps when the edge meets a section that went ahead of it
// Place along the wave of the even edge at clock tau, gone along with the surges: near the lip, but it never jumps. o: limits, as for peelZ().
export const edgeZ = (field: WaveField, w: Wave, t: number, tau: number, o?: { min?: number; max?: number }) => { const z = field.peelZ(w, t, tau, o); return z === w.zp ? z : z + w.dir * swing(field, w, t, tau); };
export const viewAt = (field: WaveField, w: Wave, t: number) => read(edgeOf(field, w).view, t - w.T);
export const riderAt = (field: WaveField, w: Wave, t: number) => read(edgeOf(field, w).rider, t - w.T);
export const rideable = edgeOf;
// Seconds after w.T from the first lip that falls anywhere on wave w until the lip falls at the last place before the channel: for how long the renderer has to look closely at it.
const spans = new WeakMap<Wave, { first: number; last: number }>(); export function spanOf(field: WaveField, w: Wave) { let q = spans.get(w); if (q) return q; const end = w.reach - field.def.channel; let first = Infinity, last = -Infinity; for (let d = -0.5 * w.reach; d <= w.reach; d += 2) { const at = field.clock(w, w.zp + w.dir * d, w.T, none2), s = -at.tau * w.tu; first = Math.min(first, s); if (d <= end) last = Math.max(last, s); } spans.set(w, q = { first, last }); return q; }
