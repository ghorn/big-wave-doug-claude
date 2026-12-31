// Arrows on the water around him: how it moves, how the wind blows, how the sea drifts, over the ground or as he meets it. The marks and the colours are those of the lab's debug views (src/draw.js, src/debug.js).
// Where an arrow stands is a place on the ground that never moves: it only goes up and down with the water. The net is laid out once for a ride. He rides through it, and arrows come and go by fading, far from him and right beside him.
import { CONTACT, FLOW } from '../field.js'; import { RAMP, OVER } from '../debug.js'; import { roundUp } from './meters.js'; import { Steady, ease } from '../draw.js';
import type { DebugGpu } from '../debug.js';
import type { WaveField } from '../field.js';
import type { OpenSea } from '../sea.js';
type Water = (WaveField & { current?: undefined }) | OpenSea;
export interface Flows { ink: number[]; cell: number; level: Steady; low: Steady; air: number; was: number; engine: Omit<DebugGpu, 'field'> & { field: Water }; P: Float64Array<ArrayBuffer>; C: Float64Array<ArrayBuffer>; E: Float64Array; v: number[]; K: Int32Array; told: { water: Told; wind: Told }; top: { water: number; wind: number }; on?: boolean; white?: boolean }
export interface Shown { water?: boolean | number; wind?: boolean | number; drift?: boolean | number; his?: boolean | number }
const N = 7, M = 5, ring = (a: number, n: number) => (a % n + n) % n, CLEAR = 1.7, S = CONTACT.stride, TIDE = [0.2, 0.85, 0.72, 1]; // arrows across for water and for wind; none nearer to him than this, metres
const KEEP = { water: 0.02, wind: 0.05 }, TOL = 0.02; // for so many seconds an arrow keeps what it was told of the water or the air at its place, and lets it go on as it was going, before it asks again: each at a moment of its own, and sooner where it does not go on like that, by more than TOL of the longest arrow. What he feels of it, and where it stands, is reckoned anew in every picture
const TALL = 1.7; // of him, metres, from the board up
const LONG = { water: 0.7, wind: 0.5 }, WIDE = 0.028; // the longest arrow and its width, in distances between two of them. What is faster than the scale is white and no longer than that: air over the crest does several times what blows beside him, and its arrows crossed the whole picture
// The top of a scale: up at once, down only when it is far too large, so that no length flickers between two of them.
export const holdTop = (was: number, want: number) => { const v = roundUp(want); return v > was || v < 0.55 * was ? v : was; };
// What each place of a net was told last, and when.
class Told {
  constructor(n: number) { this.n = n; this.v = new Float64Array(n * n * 3); this.id = new Float64Array(n * n); this.t = new Float64Array(n * n).fill(-1e9); this.s = new Float64Array(n * n); this.gap = new Float64Array(n * n); this.keep = new Float64Array(n * n).fill(1); this.go = new Float64Array(n * n * 3); } // t: from when what it was told counts; s: when it really asked; gap: how long before that the time before, 0 for a new one
  // The number of a place, below zero (~) when it has to ask now. One that is new asks at once, and from then on at its own moment, so that they never all ask in the same picture.
  slot(gx: number, gz: number, t: number, keep: number) { const { n } = this, k = ring(gx, n) * n + ring(gz, n), id = gx * 1e4 + gz, old = t - this.t[k]; if (this.id[k] === id && old >= 0 && old < Math.min(keep, this.keep[k])) return k; const fresh = this.id[k] !== id || !(old >= 0 && old < 0.12); this.id[k] = id; this.t[k] = fresh ? t - keep * ((gx * 5 + gz * 3) & 7) / 8 : t; this.gap[k] = fresh ? 0 : t - this.s[k]; this.s[k] = t; return ~k; }
  // The answer. The more it differs from where it would have gone on to, the sooner this place asks again
  tell(k: number, a: number, b: number, c: number, top: number) { const { v, go } = this, o = k * 3, gap = this.gap[k]; let off = 0; for (let q = 0; q < 3; q++) { const now = q ? q > 1 ? c : b : a, was = v[o + q]; off += (now - was - go[o + q] * gap) ** 2; go[o + q] = gap ? (now - was) / gap : 0; v[o + q] = now; } this.keep[k] = gap ? Math.min(3 * gap, gap * Math.sqrt(TOL * top / (Math.sqrt(off) + 1e-9))) : 0; }
  forget() { this.t.fill(-1e9); }
}
export class Flows {
  constructor(engine: Flows['engine']) { this.engine = engine; this.P = new Float64Array(N * N * 3); this.C = new Float64Array(N * N * S); this.E = new Float64Array(N * N * FLOW.stride); this.K = new Int32Array(N * N); this.told = { water: new Told(N), wind: new Told(M) }; this.v = [0, 0, 0]; this.ink = [0, 0, 0, 1]; this.top = { water: 0, wind: 0 }; this.cell = 0; this.level = new Steady(N * N); this.low = new Steady(16); }
  batch(name: string, scale: number, width: number) { return this.engine.debug.batch('ride:' + name, { scale, width, through: 0.25, min: 1.8, max: 4 }).reset(); }
  clear() { if (this.on) for (const k of ['water', 'wind', 'drift']) this.engine.debug.clear('ride:' + k); this.on = this.white = false; this.cell = this.top.water = this.top.wind = 0; }
  // How strong an arrow is drawn that stands d metres from him: from near on, up to far.
  seen(c: number[], d: number, near: number, far: number) { const k = this.ink; k[0] = c[0]; k[1] = c[1]; k[2] = c[2]; k[3] = ease((d - near) / (0.35 * near)) * ease((far - d) / (0.3 * far)); return k; }
  // He is never crossed: how much of an arrow from a to b is left that passes him, before or behind, at so many metres as seen beside him. He is a line from the board to his head.
  sight(p: ArrayLike<number>, x: number, y: number, z: number, u: number, v: number, w: number) {
    const e = this.engine.cam?.eye; if (!e) return 1; const dx = p[0] - e[0], dy = p[1] + 0.8 - e[1], dz = p[2] - e[2], L = Math.hypot(dx, dy, dz) || 1, H = Math.hypot(dx, dz) || 1e-6, up = H / L; let left = 1; // across: (-dz, 0, dx) / H; up in the picture: (-dx dy, H H, -dz dy) / (H L)
    for (let q = 0; q <= 6; q++) { const f = q / 6, a = x + u * f - e[0], b = y + v * f - e[1], c = z + w * f - e[2], k = (a * dx + b * dy + c * dz) / (L * L); if (!(k > 0.05)) continue; const s = (c * dx - a * dz) / H / k, h = (b * H * H - (a * dx + c * dz) * dy) / (H * L) / k, o = Math.max(0, Math.abs(h) - TALL / 2 * up), near = Math.hypot(s, o); left = Math.min(left, k < 1.05 ? ease((near - 0.8) / 0.8) : ease((near - 0.35) / 0.5)); }
    return left;
  }
  arrow(b: ReturnType<Flows['batch']>, p: ArrayLike<number>, x: number, y: number, z: number, u: number, v: number, w: number, s: number, top: number, c: number[], d: number, near: number, far: number) { const k = s > top ? top / s : 1, q = b.scale * k, ink = this.seen(c, d, near, far); ink[3] *= this.sight(p, x, y, z, u * q, v * q, w * q); if (ink[3] > 0.02) { if (s > top && ink[3] > 0.3) this.white = true; b.arrow(x, y, z, u * k, v * k, w * k, ink); } }
  // on: { water, wind, drift, his }. p: his place, v: his velocity, tall: height of the wave
  frame(t: number, on: Shown, p: ArrayLike<number>, v: number[], tall: number, wind: (x: number, y: number, z: number, t: number, out: number[]) => unknown, anyone = true) {
    if (!anyone || !(on.water || on.wind || on.drift)) return this.clear(); this.on = true; const F = this.engine.field, own = on.his ? v : [0, 0, 0], pace = 0.8 * Math.round(Math.hypot(...own) / 4) * 4;
    if (!this.cell) { this.cell = Math.min(6, Math.max(2, 0.42 * tall)); this.air = p[1] + 3.2; this.was = t; this.told.water.forget(); this.told.wind.forget(); } const cell = this.cell, ix = Math.round(p[0] / cell), iz = Math.round(p[2] / cell), dt = Math.min(0.1, Math.max(0, t - this.was)); this.was = t; this.air += (p[1] + 3.2 - this.air) * (1 - Math.exp(-dt / 0.6)); // the net of wind goes with his height, but not with every bump
    if (on.water) {
      const { P, C, E, K, level } = this, T = this.told.water, V = T.v, G = T.go, h = N >> 1, far = 3.5 * cell; let n = 0; level.at(t);
      for (let j = -h; j <= h; j++) for (let i = -h; i <= h; i++) { const x = (ix + i) * cell, z = (iz + j) * cell, d = Math.hypot(x - p[0], z - p[2]); if (d < CLEAR || d > far) continue; const k = T.slot(ix + i, iz + j, t, KEEP.water); if (k >= 0) continue; P[n * 3] = x; P[n * 3 + 1] = 1e3; P[n * 3 + 2] = z; K[n++] = ~k; }
      const top = this.top.water = holdTop(this.top.water, 0.85 * Math.sqrt(9.81 * Math.max(tall, 0.5)) + pace), b = this.batch('water', LONG.water * cell / top, WIDE * cell);
      if (n) F.contactMany(P, t, C, n, 0, E); for (let i = 0; i < n; i++) { const k = K[i]; T.tell(k, C[i * S + CONTACT.u], C[i * S + CONTACT.v], E[i * FLOW.stride + FLOW.w], top); if (!(level.dt = T.gap[k])) level.y[k] = NaN; level.of(k, T.id[k], C[i * S + CONTACT.y], 0.3 * cell); }
      for (let j = -h; j <= h; j++) for (let i = -h; i <= h; i++) { const x = (ix + i) * cell, z = (iz + j) * cell, d = Math.hypot(x - p[0], z - p[2]); if (d < CLEAR || d > far) continue; const k = ring(ix + i, N) * N + ring(iz + j, N), go = t - T.s[k], a = V[k * 3] + G[k * 3] * go - own[0], c = V[k * 3 + 1] + G[k * 3 + 1] * go - own[1], e = V[k * 3 + 2] + G[k * 3 + 2] * go - own[2], s = Math.hypot(a, c, e); this.arrow(b, p, x, level.y[k] + level.v[k] * go, z, a, c, e, s, top, s > top ? OVER : RAMP.water[Math.round(s / top * 64)], d, CLEAR, far); }
    } else this.engine.debug.clear('ride:water');
    if (on.wind) {
      const h = M >> 1, w = this.v, T = this.told.wind, A = T.v, G = T.go, g = 1.4 * cell, jx = Math.round(p[0] / g), jz = Math.round(p[2] / g), y = this.air; wind(p[0], y - 0.7, p[2], t, w); const top = this.top.wind = holdTop(this.top.wind, 1.3 * Math.hypot(w[0], w[2]) + pace), b = this.batch('wind', LONG.wind * 1.4 * cell / top, WIDE * cell);
      for (let j = -h; j <= h; j++) for (let i = -h; i <= h; i++) { const x = (jx + i) * g, z = (jz + j) * g, d = Math.hypot(x - p[0], z - p[2]); if (d < 0.9 * g || d > 2.5 * g) continue; /* a new row comes 2.5 g from him: by then it has to have faded out */ let k = T.slot(jx + i, jz + j, t, KEEP.wind); if (k < 0) { k = ~k; wind(x, y, z, t, w); T.tell(k, w[0], w[1], w[2], top); }
        const go = t - T.s[k], a = A[k * 3] + G[k * 3] * go - own[0], c = A[k * 3 + 1] + G[k * 3 + 1] * go - own[1], e = A[k * 3 + 2] + G[k * 3 + 2] * go - own[2], s = Math.hypot(a, c, e); this.arrow(b, p, x, y, z, a, c, e, s, top, s > top ? OVER : RAMP.air[Math.round(s / top * 64)], d, 0.9 * g, 2.5 * g); }
    } else this.engine.debug.clear('ride:wind');
    const c = F.current; if (on.drift && c && Math.hypot(c[0], c[1]) > 0.02) {
      const b = this.batch('drift', 2.5, 0.05), { P, C } = this, g = 5, jx = Math.floor(p[0] / g), jz = Math.floor(p[2] / g); let n = 0; for (let j = -1; j <= 2; j++) for (let i = -1; i <= 2; i++) { const x = (jx + i) * g, z = (jz + j) * g, d = Math.hypot(x - p[0], z - p[2]); if (d < CLEAR || d > 7) continue; P[n * 3] = x; P[n * 3 + 1] = 1e3; P[n++ * 3 + 2] = z; }
      F.contactMany(P, t, C, n, 0); this.low.at(t); for (let i = 0; i < n; i++) { const x = P[i * 3], z = P[i * 3 + 2], gx = Math.round(x / g), gz = Math.round(z / g); b.arrow(x, this.low.of(ring(gx, 4) * 4 + ring(gz, 4), gx * 1e4 + gz, C[i * S], 1.5) + 0.1, z, c[0], 0, c[1], this.seen(TIDE, Math.hypot(x - p[0], z - p[2]), CLEAR, 7)); }
    } else this.engine.debug.clear('ride:drift');
  }
}
interface Told extends Record<'v' | 'id' | 't' | 's' | 'gap' | 'keep' | 'go', Float64Array> { n: number }
