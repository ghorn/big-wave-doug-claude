// Lets the vehicles read a WaveField (src/field.js) and its wind (src/wind.js). It only reads; the field knows nothing of it.
//   const ride = createRide({ kind, gear, ocean: oceanFor(field), air: airFor(windFor(field)) });
import { clamp, smooth } from './math.js';
// Turbulence: the field gives its strength (m/s, rms). The eddies themselves are made up here, the same for the same place and time, and the same for a board and a body.
// The largest reach from the bed to the surface, so that they are as big as the water is deep: at a big wave they take a man metres down and hold him there, on a reef they only shake him. Half a wavelength is one eddy. Smaller ones are weaker, energy per octave as size to the power 2/3 (Kolmogorov).
// They go along with the water, as eddies do: whoever drifts with it stays in the same one until it has turned over once and another takes its place. (Fixed to the ground, as they were, he ran through one after the other and they cancelled out.)
const SIZES = [1.5, 3, 6, 12, 24, 48], G = 9.81, LOUD = 0.15 /* strength at its peak over sqrt(g depth), docs/FLOW.md */, W = new Float64Array(SIZES.length), ODD = (i, n) => { const s = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return 6.2832 * (s - Math.floor(s)); };
// Each reaches about as far down as it is big, so the big ones stir a plunging breaker to its bed, where the small ones never get. q: strength at the surface above. Water that comes down comes from the roller and still has part of its speed (us, ws: the speed up there), which is how the roller drags along what lies under it: mixing length, after Prandtl.
// body: a man in the water. Big eddies break up into smaller ones wherever they are, not only near the surface (under a plunging breaker the turbulence is nearly the same from top to bottom: van der Zanden et al. 2016, docs/WIPEOUT.md). So for him the energy that reaches this depth is shared out over all sizes again: the ones as big as he is turn him over and pull at his limbs. And the largest wave of it is as long as the water is deep, up to twice: eddies in the surf are a fifth to a third of the depth across (Svendsen 1987), a quarter of such a wave.
function stir(o, x, y, z, t, q, depth, h, us = o.u, ws = o.w, body = false) {
  if (!(q > 0.02)) return; let all = 0; for (let i = 0; i < SIZES.length; i++) { const l = SIZES[i], w = Math.cbrt(l * l) * (i ? clamp((body ? 2 : 3) - l / h, 0, 1) : 1); W[i] = w; all += w; } const U = o.u, V = o.w, a = 1.41 * 0.8 * Math.min(q, 6), over = Math.max(0, depth) + q * q / (2 * G) /* so high it can throw the surface against gravity; bigger eddies slide along under it */, low = Math.max(0, h - depth); let u = 0, v = 0, w = 0, here = 0; if (body) { for (let i = 0; i < SIZES.length; i++) here += W[i] * Math.exp(-2 * Math.max(0, depth) / SIZES[i]); here = Math.sqrt(here / all); }
  for (let i = 0; i < SIZES.length; i++) { if (!(W[i] > 0)) continue; const l = SIZES[i], k = 6.2832 / l, T = l / (LOUD * Math.sqrt(G * Math.max(2, l))), b = a * Math.sqrt(W[i] / all) * (body ? Math.max(here, Math.exp(-Math.max(0, depth) / l)) : Math.exp(-Math.max(0, depth) / l)), up = (1 - Math.exp(-k * over)) * (1 - Math.exp(-k * low));
    for (let c = 0; c < 2; c++) { const s = t / T + c / 2, n = Math.floor(s), f = s - n, on = b * Math.sin(Math.PI * f), X = k * (x - U * (f - 0.5) * T), Z = k * (z - V * (f - 0.5) * T), Y = k * y, r = ODD(i + 7 * c, n), e = ODD(i + 7 * c + 40, n), A = Math.cos(e), B = Math.sin(e); u += on * Math.sin(Y + 0.5 * X + r); w += on * Math.sin(1.1 * Y + 0.5 * Z + 2 * r + 1.7); v += on * up * Math.sin(A * X + B * Z + 0.25 * Y + 3 * r + 4.1); } }
  const falls = 0.5 * clamp(-v / (0.8 * q), 0, 1); o.u += u + (us - U) * falls; o.v += v; o.w += w + (ws - V) * falls;
}
// The roller, the white water that rides on the front of a broken wave, goes at the speed of the front as a whole. From measured waves its cross-section is 0.9 H2 (Svendsen 1984, after Duncan 1981); 2 to 2.5 H long, it is about 0.4 H thick. The field's own layer thins out from the surface on and has a third of that. H: the crest over still water is some four fifths of it.
const THICK = 0.4 / 0.8, roller = (depth, crest) => 1 - smooth(0.75, 1.25, depth / Math.max(0.1, THICK * crest));
// What a broken wave leaves behind. The field's turbulence goes with the wave; in the sea it dies away slowly, its strength as time to the power -0.6 (energy -1.2, turbulence behind a grid) after one turn of its eddies, and the air leaves it: single bubbles rise a quarter of a metre a second, but a plume full of air boils up much faster, and one wave period after the breaking 5% of it is left (measured, Lamarre and Melville 1994, fig. A1; waves of 0.3 m, scaled with the period [A]). The faster of the two counts. So the field is asked what went over this place in the last seconds. Kept for squares of 2 m and half seconds.
const PAST = [1.5, 3, 5, 7.5, 10.5, 14], RISE = 0.25, GONE = 3;
function wake(field) {
  const boils = GONE / (field.s?.period || 12); let kept = new Map(), old = new Map(); return (x, z, t, h) => { const X = Math.round(x / 2), Z = Math.round(z / 2), T = Math.round(t * 2), id = X * 1e8 + Z * 1e4 + T % 1e4; let L = kept.get(id) || old.get(id); if (!L) { L = []; for (const s of PAST) { let q = 0; for (const l of field.layers(2 * X, 2 * Z, T / 2 - s)) if (l.up) q = Math.max(q, l.turbulence || 0); if (q > 0.05) L.push([s, q]); } if (kept.size > 200) { old = kept; kept = new Map(); } kept.set(id, L); }
    const a = { q: 0, air: 0 }, peak = LOUD * Math.sqrt(G * Math.max(1, h)); for (const [s, q] of L) { const turn = 0.4 * h / q, left = q * (1 + s / turn) ** -0.6; a.q = Math.max(a.q, left); a.air = Math.max(a.air, smooth(0.1, 1, q / peak) * Math.exp(-s * Math.max(boils, RISE / (PLUME * Math.max(1, h))))); }
    return a; };
}
// Share of air in the water. The field has none, so it is reckoned from the turbulence: as much as FOAM where that is at its peak, down to nothing at a tenth of it. Bubbles are driven down about a fifth of the depth of the water before a third of them is left [A]. One part in twenty takes away what makes a man float.
const FOAM = 0.4, PLUME = 0.2, foam = (q, depth, h) => FOAM * smooth(0.1, 1, (q || 0) / (LOUD * Math.sqrt(G * Math.max(1, h)))) * Math.exp(-Math.max(0, depth) / (PLUME * Math.max(1, h)));
export function oceanFor(field, { turbulence = true } = {}) {
  const w = {}, left = field.layers ? wake(field) : null;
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
      const { h, X, Z, d } = near(x, y, z, t, hint); o.d = d; o.x = x - d * h.nx; o.y = y - d * h.ny; o.z = z - d * h.nz; o.nx = h.nx; o.ny = h.ny; o.nz = h.nz; const q = h.turbulence || 0; o.u = h.u; o.v = h.v; o.w = h.w; o.rough = q; const deep = q > 0.02 ? Math.max(0.3, h.y - field.bottom(X, Z)) : 1; o.air = foam(q, 0, deep); o.ax = o.ay = o.az = 0;
      if (!o.brief) { const e = 0.03, L = field.layers(X + h.u * e, Z + h.w * e, t + e); let b = null, low = 1; for (const s of L) { const far = Math.abs(s.y - h.y - h.v * e) + 0.5 * (1 - (s.nx * h.nx + s.ny * h.ny + s.nz * h.nz)); if (far < low) { low = far; b = s; } } if (b) { o.ax = clamp((b.u - h.u) / e, -30, 30); o.ay = clamp((b.v - h.v) / e, -30, 30); o.az = clamp((b.w - h.w) / e, -30, 30); } } // the same water a moment later
      if (turbulence) stir(o, o.x, o.y, o.z, t, q, 0, deep); return o;
    },
    water(x, y, z, t, o) {
      field.water(x, y, z, t, w); o.d = -w.depth; o.wet = !w.air; o.rough = 0; o.u = w.u; o.v = w.v; o.w = w.w; o.air = 0; if (w.air) return o; const depth = w.depth; let q = w.turbulence, us = w.u, ws = w.w;
      if (depth > 0.3) { field.water(x, y + depth - 0.05, z, t, w); if (!w.air) { q = Math.max(q, w.turbulence); us = w.u; ws = w.w; } } const past = o.body && left ? left(x, z, t, Math.max(0.3, y + depth - field.bottom(x, z))) : null; if (!(q > 0.02) && !(past && past.q > 0.02)) return o;
      const h = Math.max(0.3, y + depth - field.bottom(x, z)), peak = LOUD * Math.sqrt(G * h), in_ = depth > 0.3 ? roller(depth, y + depth) * smooth(0.3, 0.7, q / peak) * smooth(0.3, 0.6, depth) : 0; if (in_ > 0) { o.u += (us - o.u) * in_; o.w += (ws - o.w) * in_; } o.air = foam(q, depth, h); if (past) { q = Math.max(q, past.q); o.air = Math.max(o.air, FOAM * past.air * Math.exp(-depth / (PLUME * Math.max(1, h)))); } o.rough = q; if (turbulence) stir(o, x, y, z, t, q, depth, h, us, ws, !!o.body && !o.mild /* the small one is never thrown about like that */); return o;
    },
    bed: (x, z) => field.bottom(x, z),
    height(x, z, t) { let y = -Infinity; for (const s of field.layers(x, z, t)) y = Math.max(y, s.y); return y; }, get size() { return (field.def?.scale || 10) * (field.s?.size || 1); }, // for the rider's eyes
  };
}
export const airFor = wind => (x, y, z, t, o) => wind(x, y, z, t, o);
