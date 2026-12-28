// Arrows on the water around him: how it moves, how the wind blows, how the sea drifts, over the ground or as he meets it. The marks and the colours are those of the lab's debug views (src/draw.js, src/debug.js).
import { CONTACT, FLOW } from '../field.js'; import { RAMP, OVER } from '../debug.js'; import { roundUp } from './meters.js';
const N = 7, M = 5, CLEAR = 1.7, S = CONTACT.stride, TIDE = [0.2, 0.85, 0.72, 1]; // arrows across for water and for wind; none nearer to him than this, metres
export class Flows {
  constructor(engine) { this.engine = engine; this.P = new Float64Array(N * N * 3); this.C = new Float64Array(N * N * S); this.E = new Float64Array(N * N * FLOW.stride); this.v = [0, 0, 0]; this.top = { water: 0, wind: 0 }; }
  batch(name, scale, width) { return this.engine.debug.batch('ride:' + name, { scale, width, through: 0.25, min: 1.8, max: 4 }).reset(); }
  clear() { if (this.on) for (const k of ['water', 'wind', 'drift']) this.engine.debug.clear('ride:' + k); this.on = false; }
  // on: { water, wind, drift, his }. p: his place, v: his velocity, tall: height of the wave
  frame(t, on, p, v, tall, wind, anyone = true) {
    if (!anyone || !(on.water || on.wind || on.drift)) return this.clear(); this.on = true; const F = this.engine.field, own = on.his ? v : [0, 0, 0], pace = Math.hypot(...own), cell = Math.min(5, Math.max(1.6, 0.35 * tall)), ix = Math.round(p[0] / cell), iz = Math.round(p[2] / cell);
    if (on.water) {
      const { P, C, E } = this, h = N >> 1; for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k += 3) { P[k] = (ix + i - h) * cell; P[k + 1] = 1e3; P[k + 2] = (iz + j - h) * cell; } F.contactMany(P, t, C, N * N, 0, E); const top = this.top.water = roundUp(0.85 * Math.sqrt(9.81 * Math.max(tall, 0.5)) + 0.8 * Math.round(pace / 4) * 4), b = this.batch('water', 0.95 * cell / top, 0.035 * cell);
      for (let i = 0; i < N * N; i++) { const x = P[i * 3], z = P[i * 3 + 2], y = C[i * S + CONTACT.y]; if (Math.hypot(x - p[0], z - p[2]) < CLEAR) continue; const a = C[i * S + CONTACT.u] - own[0], c = C[i * S + CONTACT.v] - own[1], e = E[i * FLOW.stride + FLOW.w] - own[2], s = Math.hypot(a, c, e); b.arrow(x, y, z, a, c, e, s > top ? OVER : RAMP.water[Math.round(s / top * 64)]); }
    } else this.engine.debug.clear('ride:water');
    if (on.wind) { const h = M >> 1, w = this.v, b0 = 1.4 * cell; wind(p[0], p[1] + 2.5, p[2], t, w); const top = this.top.wind = roundUp(1.3 * Math.hypot(w[0], w[2]) + 0.8 * Math.round(pace / 4) * 4), b = this.batch('wind', 1.2 * cell / top, 0.03 * cell); for (let j = -h; j <= h; j++) for (let i = -h; i <= h; i++) { const x = (ix + i * 1.4) * cell, z = (iz + j * 1.4) * cell, y = p[1] + 3.2; if (Math.hypot(x - p[0], z - p[2]) < b0) continue; wind(x, y, z, t, w); const a = w[0] - own[0], c = w[1] - own[1], e = w[2] - own[2], s = Math.hypot(a, c, e); b.arrow(x, y, z, a, c, e, s > top ? OVER : RAMP.air[Math.round(s / top * 64)]); } } else this.engine.debug.clear('ride:wind');
    const c = F.current; if (on.drift && c && Math.hypot(c[0], c[1]) > 0.02) { const b = this.batch('drift', 2.5, 0.05), P = this.P, C = this.C; let n = 0; for (const [i, j] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) { P[n * 3] = p[0] + i * 2; P[n * 3 + 1] = 1e3; P[n * 3 + 2] = p[2] + j * 2; n++; } F.contactMany(P, t, C, n, 0); for (let i = 0; i < n; i++) b.arrow(P[i * 3], C[i * S] + 0.1, P[i * 3 + 2], c[0], 0, c[1], TIDE); } else this.engine.debug.clear('ride:drift');
  }
}
