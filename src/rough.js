// Bumps on the water: one list for the CPU (src/field.js) and the GPU (SURFACE and WATER_FS in src/shaders.js). docs/ROUGH.md says what is measured and what is assumed.
// Chop: eight plane waves, 6 to 37 m long, which move the drawn surface and everything on it. Ripples: a 24 m tile of shorter waves sliding downwind, too fine for the mesh; they are felt and shaded.
// Steps: a shelf that climbs the face of some waves, and boils that stay over one spot of the reef. All of it is displaced along the surface normal, in the plane of the section.
import { surfaceWind, KNOT } from './wind.js'; import { hexes } from './hex.js'; import { shoreWind } from './shore.js';
export const BANDS = [[26, 37], [12, 25], [6, 12], [3, 6], [1.5, 3], [0.8, 1.5]]; // metres
export const CAP = { chop: 0.42, ripple: 0.36, step: 2.6 }; // steepest slope each part may reach, over the face it is on. A sine wave breaks near 0.45. For steps it is face and step together, 69 degrees
export const TILE = { size: 24, n: 256, drift: 1.8, decay: 2.1 }; // metres, samples across, m/s downwind (the speed of a 2 m wave), 1/m below the surface
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, f) => a + (b - a) * f, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, dss = (a, b, x) => { x = (x - a) / (b - a); return x <= 0 || x >= 1 ? 0 : 6 * x * (1 - x) / (b - a); };
const hash = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); }, TAU = 2 * Math.PI;

// The tile: whole-number waves about its own x axis, which the field turns to point downwind. Significant heights of its three bands are 1, 0.47 and 0.275, close to the shares in every row of the table.
export const RIPPLES = [[4, 8, 10, 1], [8, 16, 14, 0.47], [16, 30, 16, 0.275]].flatMap(([lo, hi, n, h], b) => Array.from({ length: n }, (_, i) => {
  const k = lo * (hi / lo) ** ((i + 0.5) / n), a = 2.3 * (((i * 0.618 + 0.31 * b) % 1) - 0.5); let p = Math.round(k * Math.cos(a)), q = Math.round(k * Math.sin(a)), l = Math.hypot(p, q); if (l < lo || l > hi) { p = Math.round((lo + hi) / 2); q = 0; }
  return [p, q, h / 4 * Math.sqrt(2 / n), TAU * hash(i, 60 + b)]; }));
let tile = null;
export function ripples() { // slope along x, slope along z, height, for a tile of unit strength; top: its steepest slope
  if (tile) return tile; const N = TILE.n, d = new Float32Array(N * N * 3), w = TAU / N, K = TAU / TILE.size; let top = 0;
  for (const [p, q, a, f] of RIPPLES) { const cx = Math.cos(p * w), sx = Math.sin(p * w); for (let j = 0, i = 0; j < N; j++) { let s = a * Math.sin(q * w * j + f), c = a * Math.cos(q * w * j + f); for (let k = 0; k < N; k++, i += 3) { d[i] += c * p * K; d[i + 1] += c * q * K; d[i + 2] += s; const n = s * cx + c * sx; c = c * cx - s * sx; s = n; } } }
  for (let i = 0; i < d.length; i += 3) top = Math.max(top, d[i] * d[i] + d[i + 1] * d[i + 1]); return tile = { d, top: Math.sqrt(top) };
}

// def.chop: significant heights in metres of the bands 26-37, 12-25, 6-12 and 3-6 m at two wind speeds (knots); between them, and on to 28 knots, the slider follows a straight line. rough: a multiplier, 0 for none.
export function makeRough(def, s) {
  const c = def.chop, r = s.rough ?? 1, kn = Math.abs(s.wind), air = shoreWind(def, s), f = Math.max(-0.6, (Math.min(air.chop, 28) - c.knots[0]) / (c.knots[1] - c.knots[0])), hs = c.light.map((v, i) => r * Math.max(0.3 * v, mix(v, c.windy[i], f))), W = surfaceWind({ speed: kn * KNOT, dir: (s.windDir ?? 180) + (s.wind < 0 ? 180 : 0) });
  // Waves longer than a few metres need kilometres of open water, so an offshore wind cannot make them: they still come in from the sea. Ripples follow the wind itself.
  const a = W.dir * Math.PI / 180, from = Math.atan2(Math.sin(a), Math.abs(Math.cos(a))), n = c.light[0] ? [2, 3, 3] : [0, 4, 4], spread = [-0.62, 0.33, -0.2, 0.8, 0.5, -0.85, 0.12, -0.42], w = [];
  n.forEach((m, b) => { for (let i = 0; i < m; i++) { const [lo, hi] = BANDS[b], k = TAU / (lo * (hi / lo) ** ((i + 0.5) / m)), d = from + spread[w.length]; w.push({ kx: k * Math.cos(d), kz: k * Math.sin(d), k, a: hs[b] / 4 * Math.sqrt(2 / m), om: Math.sqrt(9.81 * k), p: TAU * hash(w.length, s.seed + 40) }); } });
  const S = w.reduce((q, m) => q + m.a * m.k, 0), e = w.reduce((q, m) => q + m.a * m.a, 0);
  const R = { hs, on: r > 0, w, S, X: S ? w.reduce((q, m) => q + m.a * m.kx * m.kx / m.k, 0) / S : 0, k: e ? w.reduce((q, m) => q + m.a * m.a * m.k, 0) / e : 1, face: Math.min(1, mix(c.face, 1, clamp(f, 0, 1)) * air.face), ripple: hs[3], cos: Math.cos(a), sin: Math.sin(a), limit: CAP.ripple / (1.1 * ripples().top), // where two patches of the tile meet, their slopes can add up to a little more than the steepest in either
   
    boils: r > 0 && def.boils || [], phase: new Float64Array(8), t: NaN, wind: W }; // boils: x, z, radius, height
  R.top = 1.5 * w.reduce((q, m) => q + m.a, 0) + 1.6 * hs[3] + R.boils.reduce((q, b) => Math.max(q, b[3]), 0) + (r > 0 && def.shelf ? def.shelf.height[1] : 0); return R;
}
export function phases(R, t) { if (R.t !== t) { R.t = t; for (let i = 0; i < 8; i++) R.phase[i] = (R.w[i].p - R.w[i].om * t) % TAU; } return R.phase; }
export const pulse = (b, t) => b[3] * (0.7 + 0.3 * Math.sin(t * 1.05 + b[0])); // a boil swells and sinks

const felt = { h: 0, x: 0, z: 0 };
function patch(X, Z, g, gx, gz) { // one hexagon of the ripple tile, at X, Z tiles, with weight g and the weight's slope
  const T = ripples().d, N = TILE.n; X *= N; Z *= N; const i = Math.floor(X), k = Math.floor(Z), f = X - i, e = Z - k, a = (k & N - 1) * N, b = (k + 1 & N - 1) * N, c = i & N - 1, d = i + 1 & N - 1, A = (a + c) * 3, B = (a + d) * 3, C = (b + c) * 3, D = (b + d) * 3, p0 = (1 - f) * (1 - e), p1 = f * (1 - e), p2 = (1 - f) * e, p3 = f * e, h = p0 * T[A + 2] + p1 * T[B + 2] + p2 * T[C + 2] + p3 * T[D + 2];
  felt.h += g * h; felt.x += g * (p0 * T[A] + p1 * T[B] + p2 * T[C] + p3 * T[D]) + gx * h; felt.z += g * (p0 * T[A + 1] + p1 * T[B + 1] + p2 * T[C + 1] + p3 * T[D + 1]) + gz * h;
}

// w times the chop at (x, z). o, if given, collects: slope l along x (or along the label) and z, rate of rise v, orbital speed u and w; and the same for the ripples of unit strength: rh rl rz rv.
export function sea(R, x, z, t, w, o) {
  const P = phases(R, t); let h = 0; if (!o) { for (let i = 0; i < 8; i++) { const m = R.w[i]; h += m.a * Math.sin(m.kx * x + m.kz * z + P[i]); } return w * h; }
  for (let i = 0; i < 8; i++) { const m = R.w[i], p = m.kx * x + m.kz * z + P[i], a = w * m.a, s = a * Math.sin(p), c = a * Math.cos(p), g = s * m.om / m.k; h += s; o.l += c * m.kx; o.z += c * m.kz; o.v -= c * m.om; o.u += g * m.kx; o.w += g * m.kz; }
  const S = TILE.size, X = (R.cos * x + R.sin * z - TILE.drift * t) / S, Z = (R.cos * z - R.sin * x) / S; felt.h = felt.x = felt.z = 0; hexes(X, Z, (dx, dz, g, gx, gz) => patch(X + dx, Z + dz, g, gx / S, gz / S)); const sx = w * felt.x, sz = w * felt.z;
  o.rh += w * felt.h; o.rl += R.cos * sx - R.sin * sz; o.rz += R.sin * sx + R.cos * sz; o.rv -= TILE.drift * sx; return h;
}

// How many columns to each side the squeeze and the normal are measured over. At the crest columns are a few centimetres apart, as fine as the steps the atlas is stored in, and closer neighbours would make bumps jagged.
export const span = c => { const d = 20 - Math.abs(c - 56); return d > 0 ? 1 + Math.min(7, d >> 1) : 1; };
// In a tube that has closed, columns lie on top of each other and have no direction of their own: 0 there, 1 where the section between the neighbours is long enough (metres) to give one. Below it bumps go straight up. The same at a joint and
// on a wave that has died away (fade near 0), where nothing may depend on the column.
export const spread = (l, fade) => ss(0.02, 0.12, l) * ss(0.015, 0.1, fade);
// How strong the bumps are at one place. q: metres of label per metre along the section (water squeezed together makes them shorter and steeper), tx: how level the surface is, fade: 1 on the wave, 0 at its joints.
// o.g chop, o.b ripples, o.k steps. All vanish where the face is close to vertical, and from the lip through the tube once it throws, so no bump can fold the surface.
export function gains(R, x, z, c, te, td, q, tx, fade, o) {
  const p = 1 + 0.25 * (Math.sin(0.083 * x + 0.031 * z + 1) + Math.sin(0.052 * z - 0.049 * x + 4)); let W = ss(0.05, 0.5 + .5 * ss(-1.6, -0.6, te), tx); // p: rough and calm patches
  const own = ss(0, 0.015, fade); // at a joint what depends on the column must be gone, as the next wave has another column there
  const th = ss(-0.5, -0.1, te); if (th && own) { const s = 20 * ss(td - 0.3, td + 0.2, te) - 5 + 13 * ss(-0.4, 0.3, te); W *= 1 - own * th * ss(46, 60, c) * (1 - ss(131 + s, 145 + s, c)); }
  q = mix(1, q, fade); const on = own * ss(-3, -1, te) * ss(46, 62, c) * (1 - ss(160, 182, c)), G = p * Math.sqrt(q) * mix(1, R.face, on);
  o.g = W * Math.min(G, CAP.chop / Math.max(1e-6, R.S * Math.sqrt(q * q * R.X + 1 - R.X))); o.b = W * Math.min(G * R.ripple, R.limit / Math.max(1, q)); o.k = W; o.q = q; return o;
}

// mark: water mark, in L from the reef's zero, of the water 43% up the face as that turns vertical. It belongs to the solved sections: measure it again when they change.
// A shelf belongs to one wave and to one patch of water, so it climbs the face as the water does: a tread that stands out from the face, then a drop of about its own height.
// A height, z0 middle, l0 label at its upper edge there, half half-width along the wave, m how much it follows the crest line, tread and riser in metres of label.
export function shelfOf(R, def, s, { i, L, zp, dir, reach, limit }, at) {
  const d = limit < 2 ? null : def.shelf; if (!d || !R.on || hash(i, s.seed + 13) >= d.share * clamp(s.sets, 0, 1) * (s.shelves ?? 1) * mix(1, d.windy, clamp((Math.abs(s.wind) - def.chop.knots[0]) / (def.chop.knots[1] - def.chop.knots[0]), 0, 1))) return null;
  const h = k => hash(i, s.seed + 13 + k), z0 = zp + dir * reach * mix(0.12, 0.6, h(1)), A = mix(d.height[0], d.height[1], h(2) ** 1.6) * L / def.scale, e = at(z0), m = d.skew * mix(0.5, 1.5, h(3)) * (at(z0 + 1) - e);
  const tread = 1.5 + 3.5 * A, riser = 2.6 * A; return { A, z0, l0: e + d.mark * L - tread - riser / 2, half: 0.75 * mix(d.width[0], d.width[1], h(4)), m, tread, riser }; // the drop is half way up the face as that turns vertical
}
// Share of its height a shelf keeps where the face is steep or the water squeezed: together they stay below CAP.step. tx, ty: direction of the section. fade: 1 on the wave, 0 at its joints, where the next wave has no such shelf.
export const lower = (q, tx, ty, fade) => { const T = Math.abs(ty) / Math.max(tx, 0.05); return clamp((CAP.step - T) / (1 + CAP.step * T) / (0.577 * q), 0, 1) * ss(0, 0.25, fade); }; // 0.577: the drop's own steepest slope, 1.5 A / riser
// Height of the shelf; with o also its slopes sl, sz and rate sv. Shows from a clock of -2.4 and is gone when the lip reaches the water.
export function shelf(H, label, z, te, td, rate, o) {
  const u = (z - H.z0) / H.half; if (o) o.sl = o.sz = o.sv = 0; if (u <= -1 || u >= 1) return 0; const l = label - H.l0 - H.m * (z - H.z0), b = H.tread + H.riser; if (l <= 0 || l >= b) return 0;
  const e = (1 - u * u) ** 2, on = ss(-2.4, -1, te), off = 1 - ss(0.45 * td, td, te), f = ss(0, H.tread, l) - ss(H.tread, b, l), h = H.A * e * f * on * off;
  if (o) { const fl = H.A * on * off * (dss(0, H.tread, l) - dss(H.tread, b, l)); o.sl = e * fl; o.sz = H.A * on * off * f * -4 * u * (1 - u * u) / H.half - H.m * o.sl; o.sv = H.A * e * f * rate * (dss(-2.4, -1, te) * off - on * dss(0.45 * td, td, te)); } return h;
}
// Water rising off the reef: a smooth dome in a slight ring-shaped dip. x and z are fixed points on the reef. o: bl, bz slopes, bv rate. Returns the height, and in o.calm how much of the ripples is left.
export function boil(R, x, z, t, o) {
  let h = 0; if (o) { o.bl = o.bz = o.bv = 0; o.calm = 1; } for (const b of R.boils) { const u = (x - b[0]) / b[2], v = (z - b[1]) / b[2], d = u * u + v * v; if (d > 16) continue; const e = Math.exp(-d), A = pulse(b, t); h += A * (1 - 0.7 * d) * e; if (o) { const s = A * e * -2 * (1.7 - 0.7 * d) / b[2]; o.bl += s * u; o.bz += s * v; o.bv += b[3] * 0.315 * Math.cos(t * 1.05 + b[0]) * (1 - 0.7 * d) * e; o.calm *= 1 - 0.9 * Math.exp(-d * Math.sqrt(d)); } } return h;
}
