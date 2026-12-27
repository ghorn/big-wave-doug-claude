// Lets the vehicles read a WaveField (src/field.js) and its wind (src/wind.js). It only reads; the field knows nothing of it.
//   const ride = createRide({ kind, gear, ocean: oceanFor(field), air: airFor(windFor(field)) });
import { clamp, smooth } from './math.js';
const ROUGH = [[0.9, 5.1, 0.7], [2.3, -2.9, 1.9], [4.1, 3.7, -3.3]], FOAM = 0.4; // three made-up eddies: sizes 7, 3 and 1.5 m
// Turbulence: the field gives its strength (m/s, rms). The eddies themselves are made up here, the same for the same place and time.
function stir(o, x, y, z, t, q) {
  if (!(q > 0.02)) return; const a = 0.8 * Math.min(q, 6); let u = 0, v = 0, w = 0; for (let i = 0; i < 3; i++) { const [k, l, n] = ROUGH[i], p = k * x + l * 0.3 * z + n * y + (1.3 + i) * t * (1 + 0.3 * i) + 2 * i; u += Math.sin(p); v += Math.sin(p * 1.13 + 1.7 + z * 0.6 * k); w += Math.sin(0.87 * p + 4.1 - x * 0.5 * k); } o.u += a * u * 0.8; o.v += a * v * 0.8; o.w += a * w * 0.8;
}
// Share of air in the water. The field has none, so it is guessed from the turbulence and thins out over half a metre of depth.
const foam = (q, depth) => FOAM * smooth(0.6, 3, q || 0) * Math.exp(-Math.max(0, depth) / 0.5);
export function oceanFor(field, { turbulence = true } = {}) {
  const w = {};
  // Nearest sheet: layers() lists every surface above and below (x, z). Take the plane of the nearest one, go to the foot of the perpendicular on it, look again. A sheet facing another way than the last one touched must be nearer to win.
  const near = (x, y, z, t, hint) => {
    let X = x, Y = y, Z = z, h = null, d = 0, best = null, off = Infinity, nx = hint ? hint[0] : 0, ny = hint ? hint[1] : 0, nz = hint ? hint[2] : 0; const known = !!hint;
    for (let it = 0; it < 3; it++) {
      const L = field.layers(X, Z, t); let low = Infinity; h = null;
      for (const s of L) { const e = (Y - s.y) * s.ny, far = Math.abs(e) + (it || known ? 0.35 * (1 - (s.nx * nx + s.ny * ny + s.nz * nz)) : 0); if (far < low) { low = far; h = s; } }
      nx = h.nx; ny = h.ny; nz = h.nz; d = (x - X) * nx + (y - h.y) * ny + (z - Z) * nz; const miss = Math.hypot(x - d * nx - X, y - d * ny - h.y, z - d * nz - Z); if (miss < off) { off = miss; best = { h, X, Z, d }; } if (miss < 0.03) break;
      const m = Math.min(1, 6 / (Math.abs(d) + 1e-9)); X = x - m * d * nx; Y = y - m * d * ny; Z = z - m * d * nz;
    }
    return best;
  };
  return {
    // d: distance to the surface, + in the air; x y z: the point on it; n: from water to air; u v w: velocity of the water there; a: its acceleration (skipped when out.brief is set)
    surface(x, y, z, t, hint, o) {
      const { h, X, Z, d } = near(x, y, z, t, hint); o.d = d; o.x = x - d * h.nx; o.y = y - d * h.ny; o.z = z - d * h.nz; o.nx = h.nx; o.ny = h.ny; o.nz = h.nz; const q = h.turbulence || 0; o.u = h.u; o.v = h.v; o.w = h.w; o.rough = q; o.air = foam(q, 0); o.ax = o.ay = o.az = 0;
      if (!o.brief) { const e = 0.03, L = field.layers(X + h.u * e, Z + h.w * e, t + e); let b = null, low = 1; for (const s of L) { const far = Math.abs(s.y - h.y - h.v * e) + 0.5 * (1 - (s.nx * h.nx + s.ny * h.ny + s.nz * h.nz)); if (far < low) { low = far; b = s; } } if (b) { o.ax = clamp((b.u - h.u) / e, -30, 30); o.ay = clamp((b.v - h.v) / e, -30, 30); o.az = clamp((b.w - h.w) / e, -30, 30); } } // the same water a moment later
      if (turbulence) stir(o, o.x, o.y, o.z, t, q); return o;
    },
    water(x, y, z, t, o) { field.water(x, y, z, t, w); o.d = -w.depth; o.wet = !w.air; o.u = w.u; o.v = w.v; o.w = w.w; o.air = w.air ? 0 : foam(w.turbulence, w.depth); if (turbulence && !w.air) stir(o, x, y, z, t, w.turbulence); return o; },
    bed: (x, z) => field.bottom(x, z),
    height(x, z, t) { let y = -Infinity; for (const s of field.layers(x, z, t)) y = Math.max(y, s.y); return y; }, get size() { return (field.def?.scale || 10) * (field.s?.size || 1); }, // for the rider's eyes
  };
}
export const airFor = wind => (x, y, z, t, o) => wind(x, y, z, t, o);
