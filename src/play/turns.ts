// What he did on a wave, in facts: each turn by its name, how far he came round, how hard, how tight, and where on the face. No points: who judges a ride reads the same list.
// No page and no sea in here, so all of it is tried on tracks made up for it: tests/play/turns.test.mjs. It only reads; nothing here can change the ride.
//   const line = new Line();  line.keep(t0, from);        a new start at t0. from: he goes on from the middle of the same ride, what was before it stays
//   line.push(t, p, nose, { up, foam, gap });             each frame he rides. p: the board. nose: which way it points, [x, y, z], +x to the shore. up: how high on the face, 0 trough, 1 crest, NaN where there is none. foam: how broken the water under him, 0 to 1. gap: m from the board to the water
//   line.points(from)                                     what was written down since from, all of it without
//   const felt = new Felt();  felt.push(t, v)          each frame he rides, v: how fast his middle goes, m/s. felt.g: the most since felt.take(), which gives it and begins anew. For the line: push(..., { felt })
//   const ride = readMoves(line.points(), { dir, wind }); dir: 1 or -1, the way the wave runs along z, 0 on open water. wind: [x, z], the way the air goes, for a wing only
//   ride = { moves, turns, high, climb, hardest, widest, felt } moves: in order, each { name, from, at, to, t, by, g, radius, speed, low, top, rise }, a floater { name: 'Floater', from, at, to, t, secs, far }. from, at, to: s since the line began; at: its hardest moment; t: the same on the clock of the sea
//     by: radians the nose came round, + is from the shore toward +z. g: the pull to the side, speed times how fast his way bends, without the weight; free fall is 0. radius: m, over the ground, as his wake shows it, at that moment. rise: m between the lowest and the highest place of the turn
//     high: s spent in the upper third of the face. climb: m he went up again, all climbs together. hardest, widest: the turns with the most g and the most radians, or null. felt: { name, g, at, from, to, t }, the heaviest he was, or null: 1 is standing still, 0 is free fall
const G = 9.81, K = 9, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), rad = (d: number) => d * Math.PI / 180;
export const MOVE = {
  least: rad(35), pull: 0.3, slow: rad(20), rest: 0.3, speed: 2, short: 0.4, // a turn: so far round, so many g, never slower than so many rad a second for longer than so many s, at more than so many m/s, for at least so many s: chop knocks the nose aside and it swings back, and that is none
  after: 0.5, // s he must still ride when it is over: a turn he falls in is none
  low: 0.4, high: 0.66, tip: 0.2, came: 0.04, before: 0.5, // the lower and the upper part of the face; how much of the nose must have gone from the trough to the crest or back, as a share of its length; to a top turn he came up: so much of the face higher than so many s before it began. Where the nose points does not tell: the wave runs on under him, and he climbs it at 60 degrees from straight in. The drop after the take-off is none
  back: rad(70), away: Math.sin(rad(20)), home: -Math.sin(rad(25)), // a cutback: so far round, from going with the wave to going clearly against it, down the face. A top turn that ends a little past straight in is none
  round: rad(300), foam: 0.5, stay: 0.4, over: 2, gap: 0.15, // all the way round; a floater: water so broken, for so many s and m along the wave, the board on it
  tack: Math.sin(rad(25)), climb: 0.5 }; // a jibe or a tack: the wind from the one side and then from the other, by so much; a climb: m from which on it is one
// What he feels: all that pushes his middle but his weight, in g, as the mean over SPAN s or a frame more. Taken from how his speed changed over that time, so that a jolt of one step counts for no more than it moved him.
export const SPAN = 0.1, LAST = 0.3; // s; the last LAST s before he falls do not count: that is the fall
export class Felt {
  constructor() { this.d = new Float64Array(64 * 4); this.reset(); }
  reset() { this.n = 0; this.g = NaN; }
  push(t: number, v: ArrayLike<number>) { const d = this.d, n = this.n, at = (i: number) => (i & 63) * 4; if (n && !(t > d[at(n - 1)])) return; if (n && t - d[at(n - 1)] > SPAN) this.n = 0; let o = at(this.n); d[o] = t; d[o + 1] = v[0]; d[o + 2] = v[1]; d[o + 3] = v[2]; const i = this.n++; for (let k = i - 1; k >= 0 && k > i - 63; k--) { const q = at(k), s = t - d[q]; if (s < SPAN - 1e-6) continue; const g = Math.hypot((v[0] - d[q + 1]) / s, (v[1] - d[q + 2]) / s + G, (v[2] - d[q + 3]) / s) / G; if (!(g <= this.g)) this.g = g; break; } }
  take() { const g = this.g; this.g = NaN; return g; }
}
export class Line {
  constructor(room = 12000, every = 0.045) { this.room = room; this.every = every; this.d = new Float32Array(room * K); this.n = 0; this.t0 = NaN; } // ten minutes at 20 a second; what comes after that is not kept
  keep(t0: number, from = -Infinity) { if (t0 === this.t0 && from > t0) { while (this.n && t0 + this.d[(this.n - 1) * K] >= from) this.n--; } else this.n = 0; this.t0 = t0; }
  due(t: number) { return this.n < this.room && !(this.n && t - this.t0 - this.d[(this.n - 1) * K] < this.every); } // is the next point wanted yet? What has to be asked of the sea for it need not be asked before
  push(t: number, p: ArrayLike<number>, nose: ArrayLike<number>, { up = NaN, foam = 0, gap = 0, felt = NaN }: Partial<Pick<Step, 'up' | 'foam' | 'gap' | 'felt'>> = {}) { const s = t - this.t0, d = this.d, o = this.n * K; if (!(s >= 0) || this.n === this.room || this.n && s - d[o - K] < this.every) return false; d[o] = s; d[o + 1] = p[0]; d[o + 2] = p[1]; d[o + 3] = p[2]; d[o + 4] = Math.atan2(nose[2], nose[0]); d[o + 5] = up; d[o + 6] = foam; d[o + 7] = gap; d[o + 8] = felt; this.n++; return true; }
  points(from = -Infinity) { const out: Step[] = [], d = this.d, t0 = this.t0; let a = this.n; while (a && t0 + d[(a - 1) * K] >= from) a--; for (let i = a; i < this.n; i++) { const o = i * K; out.push({ t: t0 + d[o], s: d[o], x: d[o + 1], y: d[o + 2], z: d[o + 3], a: d[o + 4], up: d[o + 5], foam: d[o + 6], gap: d[o + 7], felt: d[o + 8] }); } return out; }
}

export function readMoves(P: Step[], { dir = 0, wind = null }: { dir?: number; wind?: number[] | null } = {}): Moves {
  const N = P.length, M = MOVE, none: Moves = { moves: [], turns: 0, high: 0, climb: 0, hardest: null, widest: null, felt: null }; if (N < 5) return none; const s0 = P[0].s ?? P[0].t, S = P.map(p => (p.s ?? p.t) - s0), A = new Float64Array(N), C = new Float64Array(N), V = new Float64Array(N), R = new Float64Array(N), Q = new Float64Array(N);
  const near = (i: number, w: number) => { let a = i, b = i; while (a > 0 && S[i] - S[a - 1] <= w + 1e-6) a--; while (b < N - 1 && S[b + 1] - S[i] <= w + 1e-6) b++; if (a === b) { if (a) a--; else b++; } return [a, b]; }, slope = (F: ArrayLike<number>, i: number, w: number) => { const [a, b] = near(i, w); let m = 0, f = 0, n = 0, u = 0, l = 0; for (let k = a; k <= b; k++) { m += S[k]; f += F[k]; n++; } m /= n; f /= n; for (let k = a; k <= b; k++) { u += (S[k] - m) * (F[k] - f); l += (S[k] - m) ** 2; } return l ? u / l : 0; }; // the straight line that fits best, so that one point out of place does not make a turn
  const X = P.map(p => p.x), Z = P.map(p => p.z); let course = 0;
  for (let i = 0; i < N; i++) { const x = slope(X, i, 0.1), z = slope(Z, i, 0.1), c = Math.atan2(z, x); V[i] = Math.hypot(x, z); C[i] = i ? C[i - 1] + (V[i] > 0.5 ? wrap(c - course) : 0) : c; if (!i || V[i] > 0.5) course = c; }
  for (let i = 0; i < N; i++) A[i] = !Number.isFinite(P[i].a) ? C[i] : i ? A[i - 1] + wrap(P[i].a - A[i - 1]) : P[i].a; // a track without the nose: then it points where he goes
  for (let i = 0; i < N; i++) { R[i] = slope(A, i, 0.1); Q[i] = V[i] * slope(C, i, 0.15) / G; }
  const moves: Move[] = []; let from = -1, last = 0, way = 0;
  const end = () => { if (from >= 0) { const m = turn(from, last); if (m) moves.push(m); } from = -1; way = 0; };
  for (let i = 0; i < N; i++) { const w = Math.abs(R[i]) < M.slow ? 0 : Math.sign(R[i]); if (way && (w === -way || S[i] - S[last] > M.rest)) end(); if (w) { if (!way) { from = i; way = w; } last = i; } } end();

  function turn(a: number, b: number): Turn | null {
    const by = A[b] - A[a], w = Math.sign(by); if (Math.abs(by) < M.least || S[b] - S[a] < M.short || S[N - 1] - S[b] < M.after) return null; let k = -1; for (let i = a; i <= b; i++) if (V[i] > M.speed && (k < 0 || w * Q[i] > w * Q[k])) k = i; const g = k < 0 ? 0 : w * Q[k]; if (!(g >= M.pull)) return null;
    let low = 1, top = 0, y0 = Infinity, y1 = -Infinity, seen = false; for (let i = a; i <= b; i++) { const u = P[i].up; if (Number.isFinite(u)) { seen = true; low = Math.min(low, u); top = Math.max(top, u); } y0 = Math.min(y0, P[i].y ?? 0); y1 = Math.max(y1, P[i].y ?? 0); } if (!seen) low = top = NaN;
    return { name: name(a, b, by, low, top, seen), from: S[a], at: S[k], to: S[b], t: P[k].t, by, g, radius: V[k] ** 2 / (g * G), speed: V[k], low, top, rise: y1 - y0 };
  }
  function name(a: number, b: number, by: number, low: number, top: number, seen: boolean) {
    if (Math.abs(by) >= M.round) return '360'; const down = (i: number) => Math.cos(A[i]), along = (i: number) => dir * Math.sin(A[i]);
    if (wind) { const l = Math.hypot(...wind); if (l > 1) { const side = (i: number) => (Math.cos(A[i]) * wind[1] - Math.sin(A[i]) * wind[0]) / l, with_ = (i: number) => Math.cos(A[i]) * wind[0] + Math.sin(A[i]) * wind[1]; if (Math.abs(side(a)) > M.tack && Math.abs(side(b)) > M.tack && side(a) * side(b) < 0) { let i = a; while (i < b && side(i) * side(a) > 0) i++; return with_(i) > 0 ? 'Jibe' : 'Tack'; } } }
    if (!dir || !seen) return 'Turn'; let most = -1; for (let i = a; i <= b; i++) most = Math.max(most, down(i));
    if (Math.abs(by) >= M.back && along(a) > M.away && along(b) < M.home && most > 0.5) return 'Cutback';
    const d = down(b) - down(a); if (d <= -M.tip && low <= M.low) return 'Bottom turn'; if (d >= M.tip && top >= M.high && top - P[near(a, M.before)[0]].up >= M.came) return 'Top turn'; return 'Turn';
  }
  // Over the broken lip and down with it: on the foam, high up, along the wave, and he rides on.
  for (let i = 0, a = -1; i <= N; i++) { const p = P[i], on = p && dir && p.foam >= M.foam && p.up >= M.high && !(Math.abs(p.gap) > M.gap); if (on) { if (a < 0) a = i; continue; } if (a >= 0) { const b = i - 1, secs = S[b] - S[a], far = dir * (Z[b] - Z[a]); if (secs >= M.stay && far >= M.over && S[N - 1] - S[b] >= M.after) { const k = a + b >> 1; moves.push({ name: 'Floater', from: S[a], at: S[k], to: S[b], t: P[k].t, secs, far }); } a = -1; } }
  moves.sort((a, b) => a.from - b.from); let high = 0, climb = 0, base = P[0].y, peak = base; for (let i = 1; i < N; i++) { if (P[i].up >= M.high) high += Math.min(0.2, S[i] - S[i - 1]); const y = P[i].y; peak = Math.max(peak, y); if (y < peak - M.climb || i === N - 1) { if (peak - base >= M.climb) climb += peak - base; base = peak = y; } else if (y < base && peak - base < M.climb) base = peak = y; }
  const T = moves.filter(m => m.g) as Turn[], most = (f: (m: Turn) => number) => T.reduce((m, q) => !m || f(q) > f(m) ? q : m, null as Turn | null); let f = null as { i: number } | null; for (let i = 0; i < N; i++) if (P[i].felt! > 0 && S[N - 1] - S[i] >= LAST && !(f && P[i].felt! <= P[f.i].felt!)) f = { i }; const felt = f && { name: 'Most felt', felt: true as const, g: P[f.i].felt!, at: S[f.i], from: Math.max(0, S[f.i] - SPAN), to: S[f.i], t: P[f.i].t, land: P[f.i].gap < 0.15 && P.some((p, i) => i < f.i && S[f.i] - S[i] <= 0.5 && p.gap > 0.3) /* he had just come down on the water */ }; return { moves, turns: T.length, high, climb, hardest: most(m => m.g), widest: most(m => Math.abs(m.by)), felt };
}
// In words: 'Cutback, 1.4 g, 130°, 1.6 s, 6 m radius'. far: how a length is told, meters.js
export const degrees = (by: number) => Math.round(Math.abs(by) * 18 / Math.PI) * 10, tellMove = (m: Move, far: (metres: number) => string) => m.felt ? [m.name, `${m.g.toFixed(1)} g`] : m.g ? [m.name, `${m.g.toFixed(1)} g`, `${degrees(m.by)}\u00b0`, `${(m.to - m.from).toFixed(1)} s`, `${far(m.radius)} radius`] : [m.name, `${m.secs!.toFixed(1)} s`, `${far(m.far!)} on the foam`];
// One point of a track. s: s since the line began, left out: t counts; a: which way the nose points, rad
export interface Step { t: number; s?: number; x: number; y: number; z: number; a: number; up: number; foam: number; gap: number; felt?: number }
interface Told { name: string; from: number; at: number; to: number; t: number }
export interface Turn extends Told { by: number; g: number; radius: number; speed: number; low: number; top: number; rise: number; felt?: undefined; secs?: undefined; far?: undefined }
export interface Floater extends Told { secs: number; far: number; felt?: undefined; g?: undefined; by?: undefined; radius?: undefined }
// The heaviest he was
export interface Heaviest extends Told { felt: true; g: number; land?: boolean; by?: undefined; radius?: undefined; secs?: undefined; far?: undefined }
export type Move = Turn | Floater | Heaviest;
export interface Moves { moves: Move[]; turns: number; high: number; climb: number; hardest: Turn | null; widest: Turn | null; felt?: Heaviest | null }
export interface Line { room: number; every: number; d: Float32Array; n: number; t0: number }
export interface Just extends Record<'over' | 'every' | 'at' | 'last', number> {}
export interface Felt { d: Float64Array; n: number; g: number }
