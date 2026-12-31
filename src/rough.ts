// Bumps on the water: one list for the CPU (src/field.js) and the GPU (SURFACE and WATER_FS in src/shaders.js). docs/ROUGH.md says what is measured and what is assumed.
// Chop: eight plane waves, 6 to 37 m long, which move the drawn surface and everything on it. Ripples: a 24 m tile of shorter waves sliding downwind, too fine for the mesh; they are felt and shaded.
// Steps: a shelf that climbs the face of some waves, and boils that stay over one spot of the reef. All of it is displaced along the surface normal, in the plane of the section.
import { kelpAt, DAMP } from './kelp.js'; import { surfaceWind, KNOT } from './wind.js'; import { HEX, hexAt } from './hex.js'; import { sin, both, two } from './trig.js'; import { shoreWind } from './shore.js'; import { arm } from './arm.js'; import { makeRelief, HALVES, share, turn, SHIFT, SQUEEZE } from './relief.js';
import type { Arms } from './arm.js';
import type { Break } from './breaks.js';
import type { Settings, Shape } from './field.js';
import type { Relief } from './relief.js';
// What all bumps together do at one place, for sea(), shelf() and boil() to fill in: slopes l z and rates v, u w: speed; r..: ripples of unit strength, s..: shelf, b..: boils; cv, rc: change with the level of the copies; calm: share of the ripples left
export interface Bump { bw: number; cv: number; rc: number; l: number; z: number; v: number; u: number; w: number; rh: number; rl: number; rz: number; rv: number; sl: number; sz: number; sv: number; bl: number; bz: number; bv: number; calm: number }
export interface Gain { g: number; b: number; k: number; q: number }
// A wave of the chop: wave numbers along x and z and in all, height, angular frequency, phase
interface Chopper { kx: number; kz: number; k: number; a: number; om: number; p: number }
// side: the most that chop and boils move a column of the section sideways, metres
export interface Rough { arms: Arms | null; still: boolean; side: number; kelp?: number[][]; hs: number[]; on: boolean; w: Chopper[]; S: number; X: number; k: number; face: number; ripple: number; cos: number; sin: number; limit: number; boils: number[][]; phase: Float64Array; t: number; wind: ReturnType<typeof surfaceWind>; top: number; turned: Float64Array; zt: Float64Array; pack: Float64Array; relief: Relief }
// The shelf of one wave: see shelfOf()
export interface Tread { A: number; z0: number; l0: number; half: number; m: number; tread: number; riser: number }
export const BANDS = [[26, 37], [12, 25], [6, 12], [3, 6], [1.5, 3], [0.8, 1.5]]; // metres
export const CAP = { chop: 0.42, ripple: 0.36, step: 2.6 }; // steepest slope each part may reach, over the face it is on. A sine wave breaks near 0.45. For steps it is face and step together, 69 degrees
export const TILE = { size: 24, n: 256, drift: 1.8, decay: 2.1 }; // metres, samples across, m/s downwind (the speed of a 2 m wave), 1/m below the surface
const clamp = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x, mix = (a: number, b: number, f: number) => a + (b - a) * f, ss = (a: number, b: number, x: number) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, dss = (a: number, b: number, x: number) => { x = (x - a) / (b - a); return x <= 0 || x >= 1 ? 0 : 6 * x * (1 - x) / (b - a); };
const hash = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); }, TAU = 2 * Math.PI;

// The tile: whole-number waves about its own x axis, which the field turns to point downwind. Significant heights of its three bands are 1, 0.47 and 0.275, close to the shares in every row of the table.
export const RIPPLES = [[4, 8, 10, 1], [8, 16, 14, 0.47], [16, 30, 16, 0.275]].flatMap(([lo, hi, n, h], b) => Array.from({ length: n }, (_, i) => {
  const k = lo * (hi / lo) ** ((i + 0.5) / n), a = 2.3 * (((i * 0.618 + 0.31 * b) % 1) - 0.5); let p = Math.round(k * Math.cos(a)), q = Math.round(k * Math.sin(a)), l = Math.hypot(p, q); if (l < lo || l > hi) { p = Math.round((lo + hi) / 2); q = 0; }
  return [p, q, h / 4 * Math.sqrt(2 / n), TAU * hash(i, 60 + b)]; }));
let tile: { d: Float32Array; top: number } | null = null;
export function ripples() { // slope along x, slope along z, height, for a tile of unit strength; top: its steepest slope
  if (tile) return tile; const N = TILE.n, d = new Float32Array(N * N * 3), w = TAU / N, K = TAU / TILE.size; let top = 0;
  for (const [p, q, a, f] of RIPPLES) { const cx = Math.cos(p * w), sx = Math.sin(p * w); for (let j = 0, i = 0; j < N; j++) { let s = a * Math.sin(q * w * j + f), c = a * Math.cos(q * w * j + f); for (let k = 0; k < N; k++, i += 3) { d[i] += c * p * K; d[i + 1] += c * q * K; d[i + 2] += s; const n = s * cx + c * sx; c = c * cx - s * sx; s = n; } } }
  for (let i = 0; i < d.length; i += 3) top = Math.max(top, d[i] * d[i] + d[i + 1] * d[i + 1]); return tile = { d, top: Math.sqrt(top) };
}

// def.chop: significant heights in metres of the bands 26-37, 12-25, 6-12 and 3-6 m at two wind speeds (knots); between them, and on to 28 knots, the slider follows a straight line. rough: a multiplier, 0 for none.
export function makeRough(def: Break, s: Settings) {
  const c = def.chop, r = s.rough ?? 1, kn = Math.abs(s.wind), air = shoreWind(def, s), f = Math.max(-0.6, (Math.min(air.chop, 28) - c.knots[0]) / (c.knots[1] - c.knots[0])), hs = c.light.map((v, i) => r * Math.max(0.3 * v, mix(v, c.windy[i], f))), W = surfaceWind({ speed: kn * KNOT, dir: (s.windDir ?? 180) + (s.wind < 0 ? 180 : 0) });
  // Waves longer than a few metres need kilometres of open water, so an offshore wind cannot make them: they still come in from the sea. Ripples follow the wind itself.
  const a = W.dir * Math.PI / 180, from = Math.atan2(Math.sin(a), Math.abs(Math.cos(a))), n = c.light[0] ? [2, 3, 3] : [0, 4, 4], spread = [-0.62, 0.33, -0.2, 0.8, 0.5, -0.85, 0.12, -0.42], w: Chopper[] = [];
  n.forEach((m, b) => { for (let i = 0; i < m; i++) { const [lo, hi] = BANDS[b], k = TAU / (lo * (hi / lo) ** ((i + 0.5) / m)), d = from + spread[w.length]; w.push({ kx: k * Math.cos(d), kz: k * Math.sin(d), k, a: hs[b] / 4 * Math.sqrt(2 / m), om: Math.sqrt(9.81 * k), p: TAU * hash(w.length, s.seed + 40) }); } });
  const S = w.reduce((q, m) => q + m.a * m.k, 0), e = w.reduce((q, m) => q + m.a * m.a, 0);
  const R = { hs, on: r > 0, w, S, X: S ? w.reduce((q, m) => q + m.a * m.kx * m.kx / m.k, 0) / S : 0, k: e ? w.reduce((q, m) => q + m.a * m.a * m.k, 0) / e : 1, face: Math.min(1, mix(c.face, 1, clamp(f, 0, 1)) * air.face), ripple: hs[3], cos: Math.cos(a), sin: Math.sin(a), limit: CAP.ripple / (1.1 * ripples().top), // where two patches of the tile meet, their slopes can add up to a little more than the steepest in either
   
    boils: r > 0 && def.boils || [], phase: new Float64Array(8), t: NaN, wind: W } as Rough; // boils: x, z, radius, height
  R.top = 1.5 * w.reduce((q, m) => q + m.a, 0) + 1.6 * hs[3] + R.boils.reduce((q, b) => Math.max(q, b[3]), 0) + (r > 0 && def.shelf ? def.shelf.height[1] : 0); R.turned = new Float64Array(32); R.zt = Float64Array.of(NaN, NaN); R.pack = Float64Array.from(w.flatMap(m => [m.kx, m.kz, m.a, m.om, m.om / m.k])); R.relief = makeRelief([hs[2], hs[3]], R.face, from, { ...def.chop, calm: (c.calm || 0) * (1 - 0.5 * clamp((air.chop - 10) / 18, 0, 1)) }); /* in more wind less of the lumps goes: all of calm at 10 knots, half of it at 28 */ R.top += R.relief.top;
  // The most that chop and boils move a column of the section sideways: both copies of the pattern (1.4143) at the largest gain (1.5 for a rough patch, 2.122 for the most squeeze, or the limit on slope), see gains(). The relief goes straight up.
  { const a = w.reduce((q, m) => q + m.a, 0); R.side = 1.4143 * a * Math.max(1.5, Math.min(1.5 * 2.122, CAP.chop / Math.max(1e-6, S))) + R.boils.reduce((q, b) => q + b[3], 0); } return R;
}
export function phases(R: Rough, t: number) { if (R.t !== t) { R.t = t; for (let i = 0; i < 8; i++) R.phase[i] = (R.w[i].p - R.w[i].om * t) % TAU; } return R.phase; }
export const pulse = (b: number[], t: number) => b[3] * (0.7 + 0.3 * Math.sin(t * 1.05 + b[0])); // a boil swells and sinks

// The ripple tile at X, Z, in tiles, through the hexagons of hexes() in src/hex.js: height, and slopes in metres per metre. Written out as one loop with nothing but local numbers, as every contact does this once or twice.
const felt = new Float64Array(3), NT = TILE.n, MT = NT - 1, KX = HEX.cells, KS = 0.57735027 * KX, KZ = 1.15470054 * KX;
function ripplesAt(T: Float32Array, X: number, Z: number) {
  const p = KX * (X - 0.57735027 * Z), q = KX * 1.15470054 * Z, I = Math.floor(p), J = Math.floor(q), f = p - I, g = q - J, up = f + g < 1; let s = 0, sx = 0, sz = 0, h = 0, x = 0, z = 0, a = 0, b = 0;
  for (let k = 0; k < 3; k++) {
    // corner: cell, weight and how the weight grows along x and z
    let i = I, j = J, l, wx, wz; if (k === 0) { if (up) { l = 1 - f - g; wx = -KX; wz = KS - KZ; } else { i++; j++; l = f + g - 1; wx = KX; wz = KZ - KS; } } else if (k === 1 === up) { i++; l = up ? f : 1 - g; wx = up ? KX : 0; wz = up ? -KS : -KZ; } else { j++; l = up ? g : 1 - f; wx = up ? 0 : -KX; wz = up ? KZ : KS; }
    l -= HEX.cut; if (l <= 0) continue; const w = l * l; wx *= 2 * l; wz *= 2 * l; s += w * w; sx += w * wx; sz += w * wz;
    const n = hexAt(i, j), u = (X + (n & 65535) / 65536) * NT, v = (Z + (n >>> 16) / 65536) * NT, U = Math.floor(u), V = Math.floor(v), e = u - U, c = v - V, r0 = (V & MT) * NT, r1 = (V + 1 & MT) * NT, c0 = U & MT, c1 = U + 1 & MT, A = (r0 + c0) * 3, B = (r0 + c1) * 3, C = (r1 + c0) * 3, D = (r1 + c1) * 3, p0 = (1 - e) * (1 - c), p1 = e * (1 - c), p2 = (1 - e) * c, p3 = e * c;
    const y = p0 * T[A + 2] + p1 * T[B + 2] + p2 * T[C + 2] + p3 * T[D + 2]; h += w * y; a += wx * y; b += wz * y; x += w * (p0 * T[A] + p1 * T[B] + p2 * T[C] + p3 * T[D]); z += w * (p0 * T[A + 1] + p1 * T[B + 1] + p2 * T[C + 1] + p3 * T[D + 1]);
  }
  const l = 1 / Math.sqrt(s), m = l * l * h, o = 1 / TILE.size; felt[0] = l * h; felt[1] = l * (x + (a - sx * m) * o); felt[2] = l * (z + (b - sz * m) * o);
}
// Sine and cosine of the part of each chop wave's angle that comes from z and t, for copy 0 and, turned on by 2.1 i + 1, for copy 1. The columns beside a hit share it.
const ON = Float64Array.from({ length: 16 }, (_, i) => (i & 1 ? Math.cos : Math.sin)(2.1 * (i >> 1) + 1));
function turned(R: Rough, z: number, t: number) { const T = R.turned; if (R.zt[0] === z && R.zt[1] === t) return T; R.zt[0] = z; R.zt[1] = t; const P = phases(R, t); for (let i = 0; i < 8; i++) { both(R.pack[i * 5 + 1] * z + P[i]); const s = two[0], c = two[1], a = ON[2 * i], b = ON[2 * i + 1], m = 4 * i; T[m] = s; T[m + 1] = c; T[m + 2] = s * b + c * a; T[m + 3] = c * b - s * a; } return T; }
// Of the ripples at a place, the share that rides with the wave, f as from fade(). A shorter stretch than for the chop, so that most places have one kind: WATER_FS mixes the picture the same way (kr there).
export const riding = (f: number) => ss(0.35, 0.65, f);
// w times the chop at (x, z). o, if given, collects: slope l along x (or along the label) and z, rate of rise v, orbital speed u and w; and the same for the ripples of unit strength: rh rl rz rv.
export function sea(R: Rough, x: number, z: number, t: number, w: number, o: Bump | null | undefined, v = 0, W = w) { // W: weight of the ripples, where it is not that of the chop. v: which copies of the pattern, where the water is squeezed (src/relief.js); cv, rc: change of height with v. The chop changes copies half as fast: it is high, and a quick change would fold the surface where columns lie close
  // Copy 1 is laid half as densely as copy 0, so the angle of copy 0 along x is twice that of copy 1: one sine and cosine of the half angle serve both. The rest of the angle, from z and t, is kept in R.turned.
  const M = R.pack, T = turned(R, z, t), c1 = (both(share(v / 2)), two[0]), c0 = two[1], a0 = v < 2 && c0 >= 1e-6 ? c0 : 0, a1 = v >= 2 ? 1 : c1 >= 1e-6 ? c1 : 0; let h0 = 0, h1 = 0;
  if (!o) { for (let i = 0, m = 0; i < 40; i += 5, m += 4) { both(0.5 * M[i] * x); const s = two[0], c = two[1]; h0 += M[i + 2] * (2 * s * c * T[m + 1] + (1 - 2 * s * s) * T[m]); h1 += M[i + 2] * (s * T[m + 3] + c * T[m + 2]); } return w * (a0 * h0 + a1 * h1); }
  let l = 0, zs = 0, r = 0, u = 0, n = 0; const w0 = w * a0, w1 = w * a1;
  for (let i = 0, m = 0; i < 40; i += 5, m += 4) {
    const kx = M[i], kz = M[i + 1], a = M[i + 2]; both(0.5 * kx * x); const s = two[0], c = two[1], s2 = 2 * s * c, c2 = 1 - 2 * s * s, S0 = a * (s2 * T[m + 1] + c2 * T[m]), S1 = a * (s * T[m + 3] + c * T[m + 2]), C0 = w0 * a * (c2 * T[m + 1] - s2 * T[m]), C1 = w1 * a * (c * T[m + 3] - s * T[m + 2]), C = C0 + C1, g = (w0 * S0 + w1 * S1) * M[i + 4];
    h0 += S0; h1 += S1; l += kx * (C0 + 0.5 * C1); zs += kz * C; r += M[i + 3] * C; u += g * kx; n += g * kz;
  }
  const h = w0 * h0 + w1 * h1; o.cv += a0 && a1 ? turn(v / 2) / 2 * w * (a0 * h1 - a1 * h0) : 0; o.l += l; o.z += zs; o.v -= r; o.u += u; o.w += n;
  if (W <= 0) return h; const S = TILE.size, d = Math.floor(v), b1 = (both(share(v - d)), two[0]), b0 = two[1], dE = turn(v - d);
  for (let q = 0; q < 2; q++) {
    const p = q ? b1 : b0; if (p < 1e-6) continue; const n = d + q, k = HALVES[n], l = k * x; ripplesAt(ripples().d, (R.cos * l + R.sin * z - TILE.drift * t) / S, (R.cos * z - R.sin * l) / S + SHIFT * n); const fh = W * felt[0], sx = p * W * felt[1], sz = p * W * felt[2];
    o.rh += p * fh; o.rc += (q ? dE * b0 : -dE * b1) * fh; o.rl += k * (R.cos * sx - R.sin * sz); o.rz += R.sin * sx + R.cos * sz; o.rv -= TILE.drift * sx;
  }
  return h;
}

// How many columns to each side the squeeze and the normal are measured over. At the crest columns are a few centimetres apart, as fine as the steps the atlas is stored in, and closer neighbours would make bumps jagged.
export const span = (c: number) => { const d = 20 - Math.abs(c - 56); return d > 0 ? 1 + Math.min(7, d >> 1) : 1; };
// In a tube that has closed, columns lie on top of each other and have no direction of their own: 0 there, 1 where the section between the neighbours is long enough (metres) to give one. Below it bumps go straight up. The limit has to lie under the length between neighbours beside the lip of a small wave, 5 cm, or two columns there lean differently and cross. The same at a joint and
// on a wave that has died away (fade near 0), where nothing may depend on the column.
export const spread = (l: number, fade: number) => ss(0.01, 0.06, l) * ss(0.015, 0.1, fade);
// The water beyond the first and last column has no section to be squeezed by, so the squeeze starts from nothing there: whoever works out q takes ends(c) times it. Otherwise the chop would have a step.
export const ends = (c: number) => c < 10 ? ss(0, 10, c) : c > 189 ? ss(0, 10, 199 - c) : 1;
// The share W of gains() alone: tx = 1 for the most it can be whatever the direction. fade as there, or less.
export function weight(c: number, te: number, td: number, tx: number, fade: number) { let W = tx < 1 ? ss(0.05, 0.5 + .5 * ss(-1.6, -0.6, te), tx) : 1; const own = ss(0, 0.015, fade), th = ss(-0.5, -0.1, te); if (th && own) { const s = 20 * ss(td - 0.3, td + 0.2, te) - 5 + 13 * ss(-0.4, 0.3, te); W *= 1 - own * th * ss(46, 60, c) * (1 - ss(131 + s, 145 + s, c)); } return W; }
// How strong the bumps are at one place. q: metres of label per metre along the section (water squeezed together makes them shorter and steeper), tx: how level the surface is, fade: 1 on the wave, 0 at its joints.
// o.g chop, o.b ripples, o.k steps. All vanish where the face is close to vertical, and from the lip through the tube once it throws, so no bump can fold the surface.
export function gains(R: Rough, x: number, z: number, c: number, te: number, td: number, q: number, tx: number, fade: number, o: Gain) {
  let W = ss(0.05, 0.5 + .5 * ss(-1.6, -0.6, te), tx); if (W <= 0) { o.g = o.b = o.k = 0; o.q = mix(1, q, fade); return o; }
  const p = (1 + 0.25 * (sin(0.083 * x + 0.031 * z + 1) + sin(0.052 * z - 0.049 * x + 4))) * (1 - DAMP * kelpAt(R.kelp, x, z)); // rough and calm patches, and beds of kelp
  const own = ss(0, 0.015, fade); // at a joint what depends on the column must be gone, as the next wave has another column there
  const th = ss(-0.5, -0.1, te); if (th && own) { const s = 20 * ss(td - 0.3, td + 0.2, te) - 5 + 13 * ss(-0.4, 0.3, te); W *= 1 - own * th * ss(46, 60, c) * (1 - ss(131 + s, 145 + s, c)); }
  q = mix(1, q, fade); const e = Math.min(q, 2), on = own * ss(-3, -1, te) * ss(46, 62, c) * (1 - ss(160, 182, c)), G = p * Math.sqrt(q) * mix(1, R.face, on);
  o.g = W * Math.min(G, CAP.chop / Math.max(1e-6, R.S * Math.sqrt(e * e * R.X + 1 - R.X))); o.b = W * Math.min(G * R.ripple, R.limit / clamp(q, 1, SQUEEZE)); o.k = W; o.q = q; return o;
}

// mark: water mark, in L from the reef's zero, of the water 43% up the face as that turns vertical. It belongs to the solved sections: measure it again when they change.
// A shelf belongs to one wave and to one patch of water, so it climbs the face as the water does: a tread that stands out from the face, then a drop of about its own height.
// A height, z0 middle, l0 label at its upper edge there, half half-width along the wave, m how much it follows the crest line, tread and riser in metres of label.
export function shelfOf(R: Rough, def: Break, s: Settings, { i, L, zp, dir, reach, limit }: Pick<Shape, 'dir' | 'reach' | 'limit'> & { i: number; L: number; zp: number }, at: (z: number) => number): Tread | null {
  const d = limit < 2 ? null : def.shelf; if (!d || !R.on || hash(i, s.seed + 13) >= d.share * clamp(s.sets, 0, 1) * (s.shelves ?? 1) * mix(1, d.windy, clamp((Math.abs(s.wind) - def.chop.knots[0]) / (def.chop.knots[1] - def.chop.knots[0]), 0, 1))) return null;
  const h = (k: number) => hash(i, s.seed + 13 + k), z0 = zp + dir * reach * mix(0.12, 0.6, h(1)), A = mix(d.height[0], d.height[1], h(2) ** 1.6) * L / def.scale, e = at(z0), m = d.skew * mix(0.5, 1.5, h(3)) * (at(z0 + 1) - e);
  const tread = 1.5 + 3.5 * A, riser = 2.6 * A; return { A, z0, l0: e + d.mark * L - tread - riser / 2, half: 0.75 * mix(d.width[0], d.width[1], h(4)), m, tread, riser }; // the drop is half way up the face as that turns vertical
}
// Share of its height a shelf keeps where the face is steep or the water squeezed: together they stay below CAP.step. tx, ty: direction of the section. fade: 1 on the wave, 0 at its joints, where the next wave has no such shelf.
export const lower = (q: number, tx: number, ty: number, fade: number) => { const T = Math.abs(ty) / Math.max(tx, 0.05); return clamp((CAP.step - T) / (1 + CAP.step * T) / (0.577 * q), 0, 1) * ss(0, 0.25, fade); }; // 0.577: the drop's own steepest slope, 1.5 A / riser
// Height of the shelf; with o also its slopes sl, sz and rate sv. Shows from a clock of -2.4 and is gone when the lip reaches the water.
export function shelf(H: Tread, label: number, z: number, te: number, td: number, rate: number, o?: Bump | null) {
  const u = (z - H.z0) / H.half; if (o) o.sl = o.sz = o.sv = 0; if (u <= -1 || u >= 1) return 0; const l = label - H.l0 - H.m * (z - H.z0), b = H.tread + H.riser; if (l <= 0 || l >= b) return 0;
  const e = (1 - u * u) ** 2, on = ss(-2.4, -1, te), off = 1 - ss(0.45 * td, td, te), f = ss(0, H.tread, l) - ss(H.tread, b, l), h = H.A * e * f * on * off;
  if (o) { const fl = H.A * on * off * (dss(0, H.tread, l) - dss(H.tread, b, l)); o.sl = e * fl; o.sz = H.A * on * off * f * -4 * u * (1 - u * u) / H.half - H.m * o.sl; o.sv = H.A * e * f * rate * (dss(-2.4, -1, te) * off - on * dss(0.45 * td, td, te)); } return h;
}
// Water rising off the reef: a smooth dome in a slight ring-shaped dip. x and z are fixed points on the reef. o: bl, bz slopes, bv rate. Returns the height, and in o.calm how much of the ripples is left.
export function boil(R: Rough, x: number, z: number, t: number, o?: Bump | null) {
  let h = 0; if (o) { o.bl = o.bz = o.bv = o.bw = 0; o.calm = 1; } if (R.arms) h = arm(R.arms, x, z, t, o); for (const b of R.boils) { const u = (x - b[0]) / b[2], v = (z - b[1]) / b[2], d = u * u + v * v; if (d > 16) continue; const e = Math.exp(-d), A = pulse(b, t); h += A * (1 - 0.7 * d) * e; if (o) { const s = A * e * -2 * (1.7 - 0.7 * d) / b[2]; o.bl += s * u; o.bz += s * v; o.bv += b[3] * 0.315 * Math.cos(t * 1.05 + b[0]) * (1 - 0.7 * d) * e; o.calm *= 1 - 0.9 * Math.exp(-d * Math.sqrt(d)); } } return h;
}
