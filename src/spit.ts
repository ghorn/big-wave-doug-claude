// The air shut in by a breaking wave, and how it gets out. Where the lip has landed, the tube is closed towards the shore; as it collapses, the air can only leave through the ends that are still open.
// For every stretch of landed tube: outflow speed = volume lost per second / (area of its open ends + leaks). Volumes come from the wave's own section (docs/SPIT.md). A pure function of field and time:
// one wave is worked out on a fixed grid of places and moments, each moment once, and kept.
import { COLS, WIDTH, ROWS, rowOf } from './layout.js';
import { CH } from './atlas.js';
import { TRAIL } from './field.js'; import { farSide } from './breaks.js';
import type { Atlas } from './atlas.js';
import type { Joint, Settings, Wave, WaveField } from './field.js';
// A stretch of landed tube between two moments: from z0 to z1, volume lost, open ends, leaks, speed of the air; pace: 1 while it falls in
export interface Stretch { z0: number; z1: number; lost: number; open: number; leak: number; v: number; vol: number; pace: number }
// An opening of it, see Breath.step(). at: the hole there, lean: of the crest, both worked out when first asked for
export interface End { z: number; side: number; area: number; v: number; run: number; of: Stretch; at?: Slice; lean?: number; path?: number[] }
export interface Blast { e: End; big: number; go: number }
export interface Step { v: Float32Array; ends: End[]; runs: Stretch[]; felt?: Blast[]; seen?: Blast[] }
interface Moment { te: Float32Array; a: Float32Array }
export interface Breath { F: WaveField; w: Wave; set: Settings; dz: number; dt: number; n: number; z0: number; at: Map<number, Moment>; st: Map<number, Step>; o?: Slice }
export interface Slice extends Joint { lands: number; area: number; td?: number; hx: number; hy: number; hh: number; hb: number }
// A soft ball of mist, see mist(). The second row only in a blast, the third is set by src/spit.glsl.js as it draws
export interface Ball {
  x: number; y: number; z: number; r: number; vx: number; vy: number; vz: number; k: number; age: number; seed: number; hot: number; up: number; w: Wave; blast: number; inside: number; room: number; lip: number; hx: number; hy: number; wx: number; wy: number;
  bx?: number; by?: number; bz?: number; long?: number; wide?: number; high?: number; lean?: number; whole?: boolean; near?: number; mouth?: number;
  d?: number; X?: number; Y?: number; nx?: number; ny?: number; nz?: number; over?: number; free?: number; cx?: number; cy?: number;
}
export interface Misty { t: number; every: number; set: Settings; list: Ball[] }
const clamp = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x, mix = (a: number, b: number, f: number) => a + (b - a) * f, ss = (a: number, b: number, x: number) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
// LEAK: open area of the torn curtain and foam, per area of tube wall one L wide (assumed; a break may set its own as leak: at Teahupo'o the curtain is whole, so half of it, which keeps the spit as strong as it was with a more broken lip). TOP: no air faster than this, m/s; what does not fit goes through the foam (assumed; the clips show fronts of 15 to 27).
export const SPIT = { dz: 0.2, dt: 0.1, LEAK: 0.008, TOP: 45, MIN: 0.004 };

// ---- the hole in the section ----
// For one blend of the two sections and every row: area of the air under the lip, its middle (x from the crest, y), height of its roof over the face and width. Units of L.
const NM = 5, NC = 5, XN = 90, X0 = -0.6, XD = 0.025, holes = new WeakMap<Atlas, Record<string, Float32Array>>();
export function holeTable(atlas: Atlas, ia: number, ib: number) {
  let all = holes.get(atlas); if (!all) holes.set(atlas, all = {}); const id = ia + ',' + ib; if (all[id]) return all[id];
  const D = atlas.data, S = atlas.stride, T = new Float32Array(NM * ROWS * NC);
  for (let q = 0; q < NM; q++) for (let r = 40; r < ROWS; r++) {
    const m = q / (NM - 1), A = ia * S + r * WIDTH * CH, B = ib * S + r * WIDTH * CH, at = (c: number, k: number) => mix(D[A + c * CH + k], D[B + c * CH + k], m);
    // Signed crossings of upright lines: summing them gives the water in each line; what lies between the lowest floor and the highest sheet but is not water is the hole.
    const list = Array.from({ length: XN }, () => [] as number[]); let xa = at(20, 0), ya = at(20, 1); for (let c = 21; c < COLS; c++) { const xb = at(c, 0), yb = at(c, 1); if (xa !== xb) for (let i = Math.max(0, Math.ceil((Math.min(xa, xb) - X0) / XD)), x; i < XN && (x = X0 + i * XD) < Math.max(xa, xb); i++) list[i].push(mix(ya, yb, (x - xa) / (xb - xa)), xb > xa ? 1 : -1); xa = xb; ya = yb; }
    let a = 0, mx = 0, my = 0, top = 0, wide = 0; for (let i = 0; i < XN; i++) { const L = list[i]; if (L.length < 6) continue; const s: number[][] = []; for (let k = 0; k < L.length; k += 2) s.push([L[k], L[k + 1]]); s.sort((u, v) => v[0] - u[0]); let n = 0, gap = 0; for (let k = 0; k < s.length - 1; k++) { n += s[k][1]; if (n <= 0) { const g = s[k][0] - s[k + 1][0]; gap += g; my += g * 0.5 * (s[k][0] + s[k + 1][0]); } } a += gap; mx += gap * (X0 + i * XD); top = Math.max(top, gap); if (gap > 0.02) wide += XD; }
    const o = (q * ROWS + r) * NC; if (a > 0) { T[o] = a * XD; T[o + 1] = mx / a; T[o + 2] = my / a; } T[o + 3] = top; T[o + 4] = wide;
  }
  return all[id] = T;
}
// The one place that reads the state of a slice. out: te clock, lands: clock at which the lip lands, area m^2. With where = true also the hole's middle hx hy, its height hh and width hb, in metres, and crest.
export function slice(F: WaveField, w: Wave, z: number, t: number, o = {} as Slice, where = false) {
  if (where) F.crestX(w, z, t, o); else F.moment(w, z, t, o); o.lands = o.td ?? w.td; const x = o.te - o.lands; if (!where) { if (x < -0.5 || x > 4) { o.area = 0; return o; } F.build(w, z, t, o); }
  if (F.holeSet !== F.s) { F.hole = holeTable(F.atlas, F.ia, F.ib); F.holeSet = F.s; } const H = F.hole!, k = clamp(o.m ?? w.m, 0, 1) * (NM - 1), q = Math.min(NM - 2, Math.floor(k)), f = k - q, row = clamp(rowOf(o.te, o.lands), 0, ROWS - 1.001), r = Math.floor(row), g = row - r, L = w.L, p = (q * ROWS + r) * NC, s = ROWS * NC, at = (c: number) => mix(mix(H[p + c], H[p + c + NC], g), mix(H[p + c + s], H[p + c + s + NC], g), f);
  o.area = L * L * o.amp * at(0); if (where) { o.hx = o.crest + L * at(1); o.hy = L * o.amp * at(2); o.hh = L * o.amp * at(3); o.hb = L * at(4); } return o;
}

// ---- one wave ----
// The grid: places every dz L along the reef, moments every dt of the wave's time unit, counted from the moment it breaks. A moment holds, for each place, clock and area; a step between two moments holds the flow.
export class Breath {
  constructor(F: WaveField, w: Wave) { const L = w.L, ends = (w.reach + F.def.channel + (F.def.trail ? TRAIL.ON + 15 : 0)) / farSide(F.def.back) + 2.6 * L; /* back: beyond the peak the reef reaches further, see clock(); the drawn tube runs on a little past the reef before it fades: an end cut off by the grid would count as sealed */ this.F = F; this.w = w; this.set = F.s; this.dz = SPIT.dz * L; this.dt = SPIT.dt * w.tu; this.n = 2 * Math.ceil(ends / this.dz) + 1; this.z0 = w.zp - (this.n - 1) / 2 * this.dz; this.at = new Map(); this.st = new Map(); }
  z(i: number) { return this.z0 + i * this.dz; }
  moment(k: number) {
    let M = this.at.get(k); if (M) return M; const { F, w, n } = this, t = w.T + k * this.dt, o = this.o ||= {} as Slice; M = { te: new Float32Array(n), a: new Float32Array(n) };
    for (let i = 0; i < n; i++) { slice(F, w, this.z(i), t, o); M.te[i] = o.te - o.lands; M.a[i] = o.area; } if (this.at.size > 400) this.at.clear(); this.at.set(k, M); return M;
  }
  // The blasts that leave between moments k and k + 1: openings where the air that comes out, by volume, is at its most for B.APART seconds either way. B: BLAST for the air a rider feels, SHOW for what is seen. big: how far it clears the opening, 0 to 1. A narrow hole gives a fast but small one.
  blasts(k: number, B = BLAST) {
    const S = this.step(k), name = B === BLAST ? 'felt' : 'seen'; if (S[name]) return S[name]; const g0 = Math.sqrt(9.81 * this.w.L), push = (e: End, q: number) => e.area * Math.max(0, e.v - e.run) * ss(0.25, 0.7, e.of.pace) * (0.15 + 0.85 * this.free(e, q)), span = Math.ceil(B.APART / this.dt), list: Blast[] = [];
    for (const e of S.ends) { const big = ss(B.WEAK, B.FULL, (e.v - e.run) / g0) * ss(0.25, 0.7, e.of.pace) * ss(0.07, 0.17, Math.sqrt(e.area) / this.w.L), q = push(e, k); if (big < 0.05) continue; let top = true; for (let d = 1; d <= span && top; d++) for (const j of [k - d, k + d]) for (const o of this.step(j).ends) if (o.side === e.side && Math.abs(o.z - e.z) < 1.2 * this.w.L && (push(o, j) > q || push(o, j) === q && j < k)) top = false; if (top && this.free(e, k) > 0.3) list.push({ e, big, go: this.path(e, k)[1] }); }
    return S[name] = list;
  }
  // Where the opening e of moment k is 0.4 s later, and its mean speed over 0.8 s, both outwards from where it was: [m, m/s]. The section ahead may shut and carry it on by many metres at once.
  path(e: End, k: number) {
    if (e.path) return e.path; const near = (z: number, q: number) => { let b: End | null = null, d = 1e9; for (const o of this.step(q).ends) { const s = (o.z - z) * e.side; if (o.side === e.side && s > -0.3 * this.w.L && s < d) { d = s; b = o; } } return b; }; let z = e.z, half = 0, n = 0; const N = Math.max(2, Math.round(0.8 / this.dt)); for (let q = 1; q <= N; q++) { const o = near(z, k + q); if (!o) break; z = o.z; n = q; if (q <= N / 2) half = (z - e.z) * e.side; } return e.path = [half, n ? (z - e.z) * e.side / (n * this.dt) : Math.max(0, e.run)];
  }
  // 1 where the opening goes on steadily for the next 0.8 s, 0 where it leaps ahead: what is blown out there is at once under the next lip, and nobody sees it.
  free(e: End, k: number) { return 1 - ss(1.6, 3, this.path(e, k)[1] / this.w.L); }
  // Between moments k and k + 1. v[i]: speed of the air along z at place i, m/s. ends: openings of every landed stretch: z, side (+1: opens towards +z), area, v (outward speed of the air), run (outward speed of the opening itself).
  // lost, out, leak: m^3/s of each stretch.
  step(k: number) {
    let S = this.st.get(k); if (S) return S; const { n, dz, dt, w } = this, A = this.moment(k), B = this.moment(k + 1), L = w.L, v = new Float32Array(n), ends: End[] = [], runs: Stretch[] = [], te = (i: number) => 0.5 * (A.te[i] + B.te[i]), a = (i: number) => 0.5 * (A.a[i] + B.a[i]), least = SPIT.MIN * L * L;
    for (let i = 0; i < n; i++) {
      if (!(te(i) > 0 && a(i) > least)) continue; let e = i; while (e + 1 < n && te(e + 1) > 0 && a(e + 1) > least) e++;
      // The edge lies between two places. How much of the last cell is shut in goes by where the clock crosses the landing there.
      const edge = (p: number, q: number) => { if (q < 0 || q >= n || te(q) > 0) return { z: this.z(p), part: 0.5, area: 0, run: 0, te: 9 }; const f = clamp(te(p) / (te(p) - te(q)), 0, 1), s = q - p, dte = (te(q) - te(p)) / dz, dtt = ((B.te[p] - A.te[p]) * (1 - f) + (B.te[q] - A.te[q]) * f) / dt; return { z: this.z(p) + s * f * dz, part: f, area: mix(a(p), a(q), f), run: clamp(-dtt / Math.min(dte, -1e-4), -300, 300), te: 0 }; };
      const l = edge(i, i - 1), r = edge(e, e + 1), loss = (p: number) => (A.a[p] - B.a[p]) / dt * dz, share = (p: number) => 1 - (p === i ? 0.5 - l.part : 0) - (p === e ? 0.5 - r.part : 0), rate = (p: number) => loss(p) * share(p); let lost = 0; for (let p = i; p <= e; p++) lost += rate(p);
      const leakArea = (this.F.def.leak ?? SPIT.LEAK) * L * (r.z - l.z), open = l.area + r.area, raw = lost / Math.max(open + leakArea, 1e-6), u = lost > 0 ? SPIT.TOP * Math.tanh(raw / SPIT.TOP) : Math.max(raw, -SPIT.TOP), leak = lost - u * open, per = leak / (e - i + 1); let sum = 1e-6, on = 0, q = -l.area * u;
      for (let p = i; p <= e; p++) { const d = rate(p) - per; v[p] = clamp((q + 0.5 * d) / Math.max(a(p), least), -SPIT.TOP, SPIT.TOP); q += d; }
      const run = { z0: l.z, z1: r.z, lost, open, leak, v: u, vol: 0, pace: 0 }; for (let p = i; p <= e; p++) { const d = Math.abs(rate(p)); run.vol += a(p) * dz; sum += d; on += d * (B.te[p] - A.te[p]) / SPIT.dt; } run.pace = on / sum; runs.push(run); // pace: 1 while the tube falls in, 0 where a held-back shoulder only sinks
      if (l.area > least) ends.push({ z: l.z, side: -1, area: l.area, v: u, run: l.run, of: run }); if (r.area > least) ends.push({ z: r.z, side: 1, area: r.area, v: u, run: r.run, of: run }); i = e;
    }
    S = { v, ends, runs }; if (this.st.size > 400) this.st.clear(); this.st.set(k, S); return S;
  }
}
export function breath(F: WaveField, w: Wave) { let m = F.breaths; if (!m || F.breathSet !== F.s) { m = F.breaths = new Map(); F.breathSet = F.s; } let b = m.get(w.i); if (!b) { if (m.size > 24) m.clear(); m.set(w.i, b = new Breath(F, w)); } return b; }

// ---- the mist ----
// Mist rides in the air that comes out faster than the opening itself moves on. Each moment of blowing sends off a few soft balls of it: they fly along the tube, spread and slow like a jet in still air, are lifted over the crest,
// lose their speed to the wind and drift. The picture (src/spit.glsl.js) and the air a rider feels (jet(), used by src/wind.js) are the same balls. GO: how far it flies, in widths of the opening (a jet keeps its speed over 4 to 6 of them, whatever the speed; the clips give 3.5 to 5.5). SPREAD, LIFT, OUT, CLIMB, LIFE are fitted by eye to the clips.
export const MIST = { LOBES: 3, GO: 4.5, SPREAD: 0.13, LIFT: 0.05, OUT: 0.4, CLIMB: 0.2, LIFE: 2.6, STRIDE: 28 };
// A blast: the mist of one strong push, one long body with one front: it fills the mouth, runs out along the wave with its foot on the water and is torn to wisps from behind. The balls only carry it: what they show is the shape of the whole, so no ball is seen.
// N: balls in it, for the air. GO: how far the front runs, in widths of the mouth: 2.1 to 3 waves ahead of the moving mouth within .75 s, the clips give 1.6 to 2.7 (the mouth itself moves on by about one more). HIGH: how high it stands at the end, in heights of the mouth: 1.2 to 1.6 waves, the clips give about 1.5. LONG: half its length per metre run. LIFE: s, at L = 10 m. APART: s, no two closer. HOLD: s it keeps up with the wave. OUT: how far it swings out in front of the face, in L. Fitted by eye to descriptions of the clips.
// MOUTH, TALL: a full blast is as large as from a hole this wide and this high, in L, times the height the wave has there, or a wide tube still larger, however narrow the hole has become by then: the air was driven together in the whole tube.
// WEAK, FULL: what clears the opening at this speed, in sqrt(g L), is no blast yet, or a full one. TUBE: TALL again, for a wide tube, in widths of it. WIDE: half its width at the end, in heights. GROW: the share of its height it still has to gain once it is out.
export const BLAST = { N: 7, GO: 3.2, HIGH: 1.5, LONG: 0.42, LIFE: 2.3, APART: 0.45, HOLD: 4, OUT: 0.16, MOUTH: 0.34, TALL: 0.44, WEAK: 0.7, FULL: 1.7, TUBE: 1.45, WIDE: 0.95, GROW: 0 };
// The same for the picture alone, set by eye against the clips: one burst instead of several, higher, and longer in the air. jet() never reads these, so the look can be tuned here without changing what a rider feels.
export const SHOW = { ...BLAST, GO: 3.4, HIGH: 1.9, LIFE: 2.6, APART: 0.9, WEAK: 0.5, FULL: 1.3, TUBE: 0.8, WIDE: 0.8, GROW: 0.3 };
const here = {} as Slice, frac = (x: number) => x - Math.floor(x), rnd = (a: number, b: number) => frac(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
export const windOver = (F: WaveField) => { if (F.air) return { u: -F.air.off * 0.514, w: F.air.cross * 0.514 }; const d = (F.s.windDir ?? 180) * Math.PI / 180, k = F.s.wind * 0.514; return { u: k * Math.cos(d), w: k * Math.sin(d) }; }; // steady wind towards the shore and along it, m/s
// Balls in the air at time t: a list of { x y z r, vx vy vz, k: strength 0 to 1, age 0 to 1, seed, hot: how fast it left, up: 1 on the upper rim, inside: 1 while in a tube, room: 0 when it has shut, then the hole there: lip, hx hy: its middle, wx wy }. every: only each second or third moment sends some off, a little larger: for phones.
export function mist(F: WaveField, t: number, every = 1) {
  const M = F.mists ||= []; for (const c of M) if (c.t === t && c.every === every && c.set === F.s) return c.list; const list: Ball[] = [], lobes = every > 2 ? 1 : every > 1 ? 2 : MIST.LOBES; M.unshift({ t, every, set: F.s, list }); if (M.length > 4) M.pop(); const air = windOver(F);
  for (const w of F.active(t, 2, 0)) {
    const age0 = t - w.T, life = MIST.LIFE * Math.sqrt(w.L / 10), b = breath(F, w), k1 = Math.floor(age0 / b.dt), k0 = Math.max(0, Math.floor((age0 - life) / b.dt)); if (k1 < 0 || age0 > F.ride(w, w.reach + F.def.channel) + 8 * w.tu + life) continue;
    for (let k = k0; k <= k1; k++) {
      const S = b.step(k); for (const { e, big, go } of b.blasts(k, SHOW)) body(SHOW, w, b, k, e, big, go, age0); if (every < 2) for (const { e, big, go } of b.blasts(k)) body(BLAST, w, b, k, e, big, go, age0);
      if (every > 1 && ((k % every) + every) % every) continue; for (const e of S.ends) { const g = ss(0.5, 1.4, (e.v - e.run) / Math.sqrt(9.81 * w.L)) * ss(0.25, 0.7, e.of.pace) - 0.01; if (g > 0) for (let j = 0; j < lobes; j++) ball(w, b, k, e, g, j, age0, life); }
    }
  }
  return list;
  // A blast. Its body is an egg-shaped room, long along the wave: middle bx by bz, half axes wx wy and long, leaning with the crest by lean (metres towards the shore per metre along the reef).
  function body(B: typeof BLAST, w: Wave, b: Breath, k: number, e: End, big: number, go: number, age0: number) {
    const life = B.LIFE * Math.sqrt(w.L / 10), born = (k + 0.5) * b.dt, a0 = age0 - born; if (a0 < 0 || a0 > life) return; const L = w.L, tb = w.T + born, at = e.at ||= slice(F, w, e.z, tb, {} as Slice, true), D = Math.sqrt(e.area), h = at.hh || D, q = a0 / life, S = e.side;
    if (e.lean === undefined) { F.crestX(w, e.z + S * 0.8 * L, tb, here); e.lean = clamp((here.crest - at.crest) / (S * 0.8 * L), -0.7, 0.7); }
    const deep = Math.min(0.2 * L, 0.8 * (e.of.z1 - e.of.z0)), a1 = Math.min(a0, deep / e.v), a = a0 - a1, full = L * Math.min(1, 0.25 + 0.8 * at.amp), wideD = mix(D, Math.max(D, B.MOUTH * full), big), tall = mix(h, Math.max(h, B.TALL * full, B.TUBE * at.hb * full / L), big), T = clamp(B.GO * wideD / e.v, 0.2, 1.4), run = Math.tanh(a / T), left = 1 - run * run, s = e.v * (T * run - (deep / e.v - a1)), out = Math.max(0, s), g = Math.min(1, out / (2.2 * wideD)) * (0.4 + 0.6 * big), drift = Math.max(0, go) * 0.8 * (1 - Math.exp(-a0 / 0.8)); // s: how far the front is past the mouth. drift: how far the mouth itself has moved on: what comes out of it has that speed too, and loses it to the air
    const long = 0.6 * h + B.LONG * (out + 0.35 * drift) + 0.12 * L * q, high = mix(0.46 * h, 0.5 * B.HIGH * tall * (1 - B.GROW * (1 - ss(0, 0.35, q))), g), wide = mix(0.4 * at.hb, B.WIDE * tall, g) + 0.1 * L * q, held = B.HOLD * (1 - Math.exp(-a / B.HOLD)), bz = e.z + S * (s + drift - long) + air.w * (a - held), lean = e.lean!, bx = at.hx + lean * (bz - e.z) + B.OUT * L * ss(0.25, 1, g) * big + F.C * (a1 + held) + air.u * (a - held), by = at.hy - 0.5 * h + 0.8 * high, turn = 6.283 * rnd(k, w.i);
    const n = B.N; for (let j = B === SHOW ? -1 : 0; j < (B === SHOW ? 0 : n); j++) {
      // j = -1: the whole of it, one ball round all of the body: that is what is drawn. The others are spread along the body like seeds in a pod and carry only the air: jet().
      const whole = j < 0, u = whole ? 0 : -0.8 + 1.62 * j / (n - 1), rho = whole ? 0 : 0.45 * Math.sqrt(1 - u * u), th = 2.4 * j + turn, c = Math.cos(th), d = Math.sin(th), r = whole ? 1.04 * Math.max(wide, high, 0.8 * long) : (0.62 * Math.max(wide, high) + 1.1 * long / n) * (0.8 + 0.3 * Math.sqrt(1 - u * u)), z = bz + S * u * long, x = bx + lean * S * u * long + wide * rho * c, y = by + high * rho * d; let lip = 0, room = 1, hx = 0, hy = 0, wx = 0, wy = 0;
      const open = whole ? 1 - ss(0.05, 0.5, g) : 1; if (y < 0.45 * L && open > 0) { const o = slice(F, w, z, t, here, true), H = o.hh || 0, low = ss(0.08 * L, 0.18 * L, H) * (1 - ss(0.35, 0.7, (x - o.hx) / Math.max(o.hb || 0, 0.05 * L))); lip = open * low * ss(0.3 * o.lands, 0.7 * o.lands, o.te); if (lip > 0) { hx = o.hx; hy = o.hy; wx = 2 / Math.max(o.hb || 0, 0.05 * L); wy = 2 / Math.max(H, 0.05 * L); } room = o.te > o.lands ? mix(1, ss(0.04 * L, 0.12 * L, H), lip) : 1; } // open: once it is out, no hole holds it
      // How much of it the lip has come down over since: that share of its length, from the tail, is shut in and seen by nobody from outside. The mouth moves by leaps, so it is not guessed from its speed: the landed share is read at five places.
      let shut = 0; if (whole) for (let i = -2; i < 3; i++) { slice(F, w, bz + S * i * 0.45 * long, t, here, true); shut += ss(-0.32, 0, here.te - here.lands) / 5; }
      /* of the whole, r is only the ball round it: its edges are |long| along the wave (the sign: which way it flies), wide and high from the middle */ list.push({ whole, x, y, z, r, vx: 0.85 * F.C * left + air.u * (1 - left), vy: 0, vz: S * e.v * left + air.w * (1 - left), k: (0.5 + 0.5 * big) * ss(0, 0.05, q) * (1 - ss(0.75, 1, q)), age: q, seed: rnd(k * 7 + w.i * 57 + (S > 0 ? 0.5 : 0), 6), hot: Math.min(1, e.v / 30), up: 0, w, blast: k * 2 + +(S > 0), inside: 0, room, lip, hx, hy, wx, wy, bx: bx - x, by: by - y, bz: bz - z, near: ss(0, 0.35, g), mouth: mix(-9, -1.2 + 2.7 * shut, ss(0.05, 0.35, g)), long: S * long, wide, high, lean });
    }
  }
  // One ball of the steady stream.
  function ball(w: Wave, b: Breath, k: number, e: End, g: number, j: number, age0: number, life: number) {
    const s0 = k * 7 + j + w.i * 57 + (e.side > 0 ? 0.5 : 0), R = (q: number) => rnd(s0, q), born = (k + R(1)) * b.dt, a0 = age0 - born; if (a0 < 0 || a0 > life) return; const at = e.at ||= slice(F, w, e.z, w.T + (k + 0.5) * b.dt, {} as Slice, true), D = Math.sqrt(e.area), h = at.hh || D, q = a0 / life;
    const th = 6.283 * (j / lobes + 0.382 * k + 0.1 * R(2)), rho = j ? 0.4 + 0.6 * R(3) : 0.15 * R(3), c = Math.cos(th), d = Math.sin(th), up = Math.max(0, d) * rho;
    const far = Math.min((0.03 + (j > 2 ? 1.1 : 0.3) * R(4)) * w.L, 0.8 * (e.of.z1 - e.of.z0)), a1 = Math.min(a0, far / e.v), a = a0 - a1; // far: how deep in the tube it starts; it runs to the opening at full speed
    // It runs on at nearly full speed for some 4 widths of the opening, then the still air stops it. Outer balls lag and the upper ones climb, so it rolls up and back.
    const T = clamp(MIST.GO * D / e.v, 0.15, 1.2), run = Math.tanh(a / T), left = 1 - run * run, lag = 0.25 * rho, v = e.v * (1 - lag) * left, s = e.v * (1 - lag) * T * run, wide = 1 + s / (3 * D), slow = T * run, cx = 0.85 * F.C, tl = Math.sqrt(w.L / 10), rise = MIST.CLIMB * w.L * up * ss(0.15, 1.2, a / tl);
    let x = at.hx + MIST.OUT * w.L * (1 - Math.exp(-s / (0.8 * w.L))) + 0.3 * at.hb * rho * c * wide + F.C * a1 + cx * slow + air.u * (a - slow), z = e.z + e.side * (s + e.v * a1 - far - 0.22 * s * rho * rho) + air.w * (a - slow), y = at.hy + 0.3 * h * rho * d * wide + MIST.LIFT * s + rise, within = 1 - ss(0, Math.max(0.3 * T, 0.15), a), room = 1, lip = 0, hx = 0, hy = 0, wx = 0, wy = 0;
    // Still in the tube, or caught by the next section as its lip comes down over the opening: held in the hole as it is at that place now, thin at its walls (wx wy: 1 / half width and height), gone when it shuts. lip: how far the place is under a lip at all.
    if (within > 0 || y < 0.45 * w.L) { const o = slice(F, w, z, t, here, true), H = o.hh || 0, low = ss(0.08 * w.L, 0.18 * w.L, H) * (1 - ss(0.25 * w.L, 0.45 * w.L, y)); within = Math.max(within, low * ss(0.8 * o.lands, o.lands, o.te)); lip = Math.max(within, low * ss(0.3 * o.lands, 0.7 * o.lands, o.te)); if (lip > 0) { hx = o.hx; hy = o.hy; wx = 2 / Math.max(o.hb || 0, 0.05 * w.L); wy = 2 / Math.max(H, 0.05 * w.L); } if (within > 0) { room = ss(0.04 * w.L, 0.12 * w.L, H); const f = within * room; x += f * (hx + 0.18 * at.hb * rho * c - x); y += f * (hy + 0.18 * h * rho * d - y); } }
    list.push({ x, y, z, r: ((0.36 + 0.2 * within) * h * (0.7 + 0.6 * R(5)) + MIST.SPREAD * s * (0.6 + 0.8 * R(7)) + 0.25 * a) * (0.85 + 0.15 * every), vx: (cx + 0.3 * e.v) * left + air.u * (1 - left), vy: MIST.LIFT * v, vz: e.side * v + air.w * (1 - left), k: 0.32 * g * ss(0, 0.05, q) * (1 - ss(0.18, 1, q)) * (1 - within * ss(0.15, 0.4, q)) * (0.45 + 0.55 * within), age: q, seed: R(6), hot: Math.min(1, e.v / 30), up, w, blast: -1, inside: within, room, lip, hx, hy, wx, wy });
  }
}
// The air the balls carry: adds nothing where there are none. out: velocity already there, changed in place.
export function jet(F: WaveField, x: number, y: number, z: number, t: number, out: number[] | Float64Array) {
  let n = 0, a = 0, b = 0, c = 0, free = 1; for (const p of mist(F, t)) { if (p.whole) continue; const dx = x - p.x, dy = y - p.y, dz = z - p.z, d = (dx * dx + dy * dy + dz * dz) / (p.r * p.r); if (d > 6) continue; const g = p.k * Math.exp(-d) * (1 - d / 6) ** 2; n += g; a += g * p.vx; b += g * p.vy; c += g * p.vz; free *= 1 - 0.9 * g; }
  if (n > 1e-9) { const f = 1 - free; out[0] += f * (a / n - out[0]); out[1] += f * (b / n - out[1]); out[2] += f * (c / n - out[2]); } return out;
}
// Speed along z of the air in the tube at place z and time t, m/s, and how much of an answer there is (0: no landed tube near).
export function along(F: WaveField, w: Wave, z: number, t: number, out: number[] | Float64Array = [0, 0]) {
  const b = breath(F, w), k = (t - w.T) / b.dt - 0.5, k0 = Math.floor(k), f = k - k0, i = clamp((z - b.z0) / b.dz, 0, b.n - 1.001), i0 = Math.floor(i), g = i - i0; out[0] = out[1] = 0; if (k0 < 0 || (t - w.T) > F.ride(w, w.reach + F.def.channel) + 12 * w.tu) return out; let n = 0, s = 0;
  for (let q = 0; q < 2; q++) { const S = b.step(k0 + q), h = q ? f : 1 - f; for (let p = 0; p < 2; p++) { const m = h * (p ? g : 1 - g); if (S.v[i0 + p]) { n += m; s += m * S.v[i0 + p]; } }
    for (const e of S.ends) { const d = (z - e.z) * e.side / w.L; if (d > -0.3 && d < 3) { const m = h * ss(-0.3, 0, d) * (1 - ss(0.5, 3, d)); n += m; s += m * e.side * e.v / (1 + Math.max(0, d) / 2); } } } // ahead of an opening the forming tube still leads the air along
  if (n > 1e-9) { out[0] = s / n; out[1] = Math.min(1, n); } return out;
}
