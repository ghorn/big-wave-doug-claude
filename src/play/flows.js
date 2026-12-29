// Arrows on the water around him: how it moves, how the wind blows, how the sea drifts, over the ground or as he meets it. The marks and the colours are those of the lab's debug views (src/draw.js, src/debug.js).
// Where an arrow stands is a place on the ground that never moves: it only goes up and down with the water. The net is laid out once for a ride. He rides through it, and arrows come and go by fading, far from him and right beside him.
import { CONTACT, FLOW } from '../field.js'; import { RAMP, OVER } from '../debug.js'; import { roundUp } from './meters.js'; import { Steady, ease } from '../draw.js';
const N = 7, M = 5, ring = (a, n) => (a % n + n) % n, CLEAR = 1.7, S = CONTACT.stride, TIDE = [0.2, 0.85, 0.72, 1]; // arrows across for water and for wind; none nearer to him than this, metres
const LONG = { water: 0.7, wind: 0.5 }, WIDE = 0.028; // the longest arrow and its width, in distances between two of them. What is faster than the scale is white and no longer than that: air over the crest does several times what blows beside him, and its arrows crossed the whole picture
// The top of a scale: up at once, down only when it is far too large, so that no length flickers between two of them.
export const holdTop = (was, want) => { const v = roundUp(want); return v > was || v < 0.55 * was ? v : was; };
export class Flows {
  constructor(engine) { this.engine = engine; this.P = new Float64Array(N * N * 3); this.C = new Float64Array(N * N * S); this.E = new Float64Array(N * N * FLOW.stride); this.v = [0, 0, 0]; this.ink = [0, 0, 0, 1]; this.top = { water: 0, wind: 0 }; this.cell = 0; this.level = new Steady(N * N); this.low = new Steady(16); }
  batch(name, scale, width) { return this.engine.debug.batch('ride:' + name, { scale, width, through: 0.25, min: 1.8, max: 4 }).reset(); }
  clear() { if (this.on) for (const k of ['water', 'wind', 'drift']) this.engine.debug.clear('ride:' + k); this.on = false; this.cell = this.top.water = this.top.wind = 0; }
  // How strong an arrow is drawn that stands d metres from him: from near on, up to far.
  seen(c, d, near, far) { const k = this.ink; k[0] = c[0]; k[1] = c[1]; k[2] = c[2]; k[3] = ease((d - near) / (0.35 * near)) * ease((far - d) / (0.3 * far)); return k; }
  // Nothing is drawn between the camera and him: how much of an arrow from a to b is left that passes him at so many metres from the line of sight.
  sight(p, x, y, z, u, v, w) {
    const e = this.engine.cam?.eye; if (!e) return 1; const dx = p[0] - e[0], dy = p[1] + 0.8 - e[1], dz = p[2] - e[2], L = dx * dx + dy * dy + dz * dz || 1; let near = 9;
    for (let q = 0; q <= 1; q += 0.5) { const a = x + u * q - e[0], b = y + v * q - e[1], c = z + w * q - e[2], k = (a * dx + b * dy + c * dz) / L; if (k > 0.05 && k < 1.05) near = Math.min(near, Math.hypot(a - k * dx, b - k * dy, c - k * dz) / Math.max(0.3, k)); }
    return ease((near - 1) / 0.8);
  }
  arrow(b, p, x, y, z, u, v, w, s, top, c, d, near, far) { const k = s > top ? top / s : 1, q = b.scale * k, ink = this.seen(c, d, near, far); ink[3] *= this.sight(p, x, y, z, u * q, v * q, w * q); if (ink[3] > 0.02) b.arrow(x, y, z, u * k, v * k, w * k, ink); }
  // on: { water, wind, drift, his }. p: his place, v: his velocity, tall: height of the wave
  frame(t, on, p, v, tall, wind, anyone = true) {
    if (!anyone || !(on.water || on.wind || on.drift)) return this.clear(); this.on = true; const F = this.engine.field, own = on.his ? v : [0, 0, 0], pace = 0.8 * Math.round(Math.hypot(...own) / 4) * 4;
    if (!this.cell) { this.cell = Math.min(6, Math.max(2, 0.42 * tall)); this.air = p[1] + 3.2; this.was = t; } const cell = this.cell, ix = Math.round(p[0] / cell), iz = Math.round(p[2] / cell), dt = Math.min(0.1, Math.max(0, t - this.was)); this.was = t; this.air += (p[1] + 3.2 - this.air) * (1 - Math.exp(-dt / 0.6)); // the net of wind goes with his height, but not with every bump
    if (on.water) {
      const { P, C, E } = this, h = N >> 1; let n = 0; for (let j = -h; j <= h; j++) for (let i = -h; i <= h; i++) { const x = (ix + i) * cell, z = (iz + j) * cell, d = Math.hypot(x - p[0], z - p[2]); if (d < CLEAR || d > 3.5 * cell) continue; P[n * 3] = x; P[n * 3 + 1] = 1e3; P[n++ * 3 + 2] = z; }
      F.contactMany(P, t, C, n, 0, E); this.level.at(t); const top = this.top.water = holdTop(this.top.water, 0.85 * Math.sqrt(9.81 * Math.max(tall, 0.5)) + pace), b = this.batch('water', LONG.water * cell / top, WIDE * cell);
      for (let i = 0; i < n; i++) { const x = P[i * 3], z = P[i * 3 + 2], a = C[i * S + CONTACT.u] - own[0], c = C[i * S + CONTACT.v] - own[1], e = E[i * FLOW.stride + FLOW.w] - own[2], s = Math.hypot(a, c, e); const gx = Math.round(x / cell), gz = Math.round(z / cell); this.arrow(b, p, x, this.level.of(ring(gx, N) * N + ring(gz, N), gx * 1e4 + gz, C[i * S + CONTACT.y], 0.3 * cell), z, a, c, e, s, top, s > top ? OVER : RAMP.water[Math.round(s / top * 64)], Math.hypot(x - p[0], z - p[2]), CLEAR, 3.5 * cell); }
    } else this.engine.debug.clear('ride:water');
    if (on.wind) {
      const h = M >> 1, w = this.v, g = 1.4 * cell, jx = Math.round(p[0] / g), jz = Math.round(p[2] / g), y = this.air; wind(p[0], y - 0.7, p[2], t, w); const top = this.top.wind = holdTop(this.top.wind, 1.3 * Math.hypot(w[0], w[2]) + pace), b = this.batch('wind', LONG.wind * 1.4 * cell / top, WIDE * cell);
      for (let j = -h; j <= h; j++) for (let i = -h; i <= h; i++) { const x = (jx + i) * g, z = (jz + j) * g, d = Math.hypot(x - p[0], z - p[2]); if (d < g || d > 2.9 * g) continue; wind(x, y, z, t, w); const a = w[0] - own[0], c = w[1] - own[1], e = w[2] - own[2], s = Math.hypot(a, c, e); this.arrow(b, p, x, y, z, a, c, e, s, top, s > top ? OVER : RAMP.air[Math.round(s / top * 64)], d, 0.9 * g, 2.9 * g); }
    } else this.engine.debug.clear('ride:wind');
    const c = F.current; if (on.drift && c && Math.hypot(c[0], c[1]) > 0.02) {
      const b = this.batch('drift', 2.5, 0.05), { P, C } = this, g = 5, jx = Math.floor(p[0] / g), jz = Math.floor(p[2] / g); let n = 0; for (let j = -1; j <= 2; j++) for (let i = -1; i <= 2; i++) { const x = (jx + i) * g, z = (jz + j) * g, d = Math.hypot(x - p[0], z - p[2]); if (d < CLEAR || d > 7) continue; P[n * 3] = x; P[n * 3 + 1] = 1e3; P[n++ * 3 + 2] = z; }
      F.contactMany(P, t, C, n, 0); this.low.at(t); for (let i = 0; i < n; i++) { const x = P[i * 3], z = P[i * 3 + 2], gx = Math.round(x / g), gz = Math.round(z / g); b.arrow(x, this.low.of(ring(gx, 4) * 4 + ring(gz, 4), gx * 1e4 + gz, C[i * S], 1.5) + 0.1, z, c[0], 0, c[1], this.seen(TIDE, Math.hypot(x - p[0], z - p[2]), CLEAR, 7)); }
    } else this.engine.debug.clear('ride:drift');
  }
}
