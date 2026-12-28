// The line he rode on this same wave the time before, to ride against. The sea is a function of time, so the same start gives the same wave, and where he was then, at this moment, is where the pale mark is now.
//   earlier.keep(t0, from)     a new start at t0. The same t0 as the last one: that ride becomes the line; its part before `from` also counts as ridden this time. Another t0: nothing to show
//   earlier.push(t, p, up)     while he rides. up: he is on the wave
//   earlier.frame(t, field, pace, draw)     pace: speed of the wave toward the shore, 0 on open water. draw: the engine's debug lines
import { CONTACT } from '../field.js';
const EVERY = 0.1, ROOM = 2400, BACK = 0.8, AHEAD = 3.2, N = Math.round((BACK + AHEAD) / EVERY) + 1, LIFT = 0.06, NAME = 'ride:earlier', S = CONTACT.stride; // s; points; how much of the line is shown, s before and after now; metres over the water
export class Earlier {
  constructor() { this.now = { t0: NaN, n: 0, d: new Float32Array(ROOM * 4) }; this.was = { t0: NaN, n: 0, d: new Float32Array(ROOM * 4) }; this.on = true; this.P = new Float64Array((N + 1) * 3); this.C = new Float64Array((N + 1) * S); this.shown = false; }
  get length() { return this.was.n; }
  keep(t0, from = -Infinity) {
    const a = this.now; if (a.t0 !== t0) { a.t0 = t0; a.n = this.was.n = 0; this.was.t0 = NaN; return; } if (a.n) { this.now = this.was; this.was = a; } /* nothing ridden since: the line before stays */ const b = this.now, w = this.was; b.t0 = t0; b.n = 0;
    if (from > t0) { while (b.n < w.n && t0 + w.d[b.n * 4] < from) b.n++; b.d.set(w.d.subarray(0, b.n * 4)); }
  }
  push(t, p, up) { const a = this.now, s = t - a.t0; if (!(s >= 0) || a.n === ROOM || a.n && s - a.d[a.n * 4 - 4] < EVERY - 1e-3) return; const o = a.n++ * 4; a.d[o] = s; a.d[o + 1] = p[0]; a.d[o + 2] = p[2]; a.d[o + 3] = up ? 1 : 0; }
  // Where he was at t, or null: before the start, after the end of that ride.
  at(t, o = {}) { const { d, n, t0 } = this.was, s = t - t0; if (!n || !(s >= d[0] - EVERY) || s > d[n * 4 - 4]) return null; let a = 0, b = n - 1; while (b - a > 1) { const m = a + b >> 1; if (d[m * 4] <= s) a = m; else b = m; } const i = a * 4, j = b * 4, f = d[j] > d[i] ? Math.min(1, Math.max(0, (s - d[i]) / (d[j] - d[i]))) : 0; o.x = d[i + 1] + (d[j + 1] - d[i + 1]) * f; o.z = d[i + 2] + (d[j + 2] - d[i + 2]) * f; o.up = d[j + 3] > 0; return o; }
  // Drawn as the wave carries it: each point of the line stands on the face where he crossed it, not over the ground, where the water by now is flat.
  frame(t, field, pace, draw) {
    if (!this.on || !this.was.n) return this.hide(draw); const { P, C } = this, q = this.q ||= {}; let n = 0; for (let i = 0; i < N; i++) { const s = t - BACK + i * EVERY; if (!this.at(s, q)) continue; P[n * 3] = q.x + pace * (t - s); P[n * 3 + 1] = 1e3; P[n * 3 + 2] = q.z; n++; } const here = this.at(t, q); if (n < 2) return this.hide(draw);
    P[n * 3] = here ? q.x : 0; P[n * 3 + 1] = 1e3; P[n * 3 + 2] = here ? q.z : 0; field.contactMany(P, t, C, n + 1, 0); const b = draw.batch(NAME, { width: 0.07, through: 0.3, min: 2, max: 5 }).reset(), y = i => C[i * S + CONTACT.y] + LIFT;
    for (let i = 1; i < n; i++) if (i % 3) b.line(P[i * 3 - 3], y(i - 1), P[i * 3 - 1], P[i * 3], y(i), P[i * 3 + 2], LINE); if (here) b.dot(q.x, y(n) + 0.25, q.z, MARK, 0.5); this.shown = true;
  }
  hide(draw) { if (this.shown) draw.clear(NAME); this.shown = false; }
}
const LINE = [1, 0.83, 0.47, 0.75], MARK = [1, 0.83, 0.47, 0.95];
