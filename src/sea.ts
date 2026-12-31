// Open sea: a wind sea that follows wind speed and fetch, up to three swells, and ripples, as sums of travelling waves. The CPU below and the GPU (src/open.glsl.js) add up the same list. docs/SEA.md.
// Each wave moves the water in circles, as real ones do: a point of water that rests at X is found at x = X - sum(a e sin q), y = sum(a cos q), q = k X - w t + p. Crests come out sharp and troughs flat, and the
// water's speed is exactly the motion of the surface. Everything is a pure function of time.
import { gustOf, sin, cos } from './gust.js'; import { OPEN } from './places.js'; import { Breakers } from './caps.js';
import { CONTACT, FLOW } from './field.js'; import { hexes } from './hex.js';
import type { Surface, Water } from './field.js';
import type { Felt, Gust } from './gust.js';
import type { OpenPlace, Train } from './places.js';
type Growth = ReturnType<typeof growth> & { kept: number };
export interface SeaSettings { ms: number; windDir: number; gust: number; slow: number; fetch: number; swellH: number; swellT: number; rough: number; seed: number; wind: number; windSeed?: number }
// The water of one resting place X, Z: where it is, its speed and normal, how the place changes with X and Z, long: height without ripples; ax ay az: how far it has moved, see shift()
export interface Rest { x: number; y: number; z: number; nx: number; ny: number; nz: number; u: number; v: number; w: number; X: number; Z: number; Xx: number; Yx: number; Zx: number; Xz: number; Yz: number; Zz: number; ax: number; ay: number; az: number; long: number; lv: number }
export interface Under { h: number; x: number; z: number; t: number }
type Sheet = Omit<Surface, 'l'>;
const G = 9.81, TAU = 2 * Math.PI, KNOT = 0.514444, clamp = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x, mix = (a: number, b: number, f: number) => a + (b - a) * f;
const hash = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
export const NW = 48, NS = 8, NT = NW - NS - 12, SHORT = 2.5; // waves in all, those kept for swell, and the shortest one that moves the drawn surface, m
export const TILE = { size: 16, n: 28, long: 2.5, short: 0.4, turn: 0.31 }; // ripples: a square of moving waves, shown through the hexagons of src/hex.js, each from a random place. Its waves head to either side of the wind, by this angle and a spread of their own. Laid twice as a grid it came back every 16 m (docs/TILING.md)
export const DRIFT = 0.03; // foam and the top few centimetres of water go this share of the wind speed faster than the water below (common rule; assumed here)

// ---- how big a sea the wind makes ----
// JONSWAP growth with fetch: variance 1.6e-7 U^2 X / g, peak 22 (g^2 / U X)^(1/3), until the sea is fully grown (Pierson-Moskowitz, peak at 0.855 g / U).
export const FULL = (22 / 0.855) ** 3;
export function growth(U: number, X: number) { if (!(U > 0.2 && X > 0)) return { m0: 0, wp: 99, Hs: 0, Tp: 0, Lp: 0 }; const x = Math.min(FULL, G * X / (U * U)), m0 = 1.6e-7 * x * U ** 4 / (G * G), wp = 22 * G / U * x ** (-1 / 3); return { m0, wp, Hs: 4 * Math.sqrt(m0), Tp: TAU / wp, Lp: TAU * G / (wp * wp) }; }
const jonswap = (w: number, wp: number) => { const r = wp / w, s = w > wp ? 0.09 : 0.07; return w ** -5 * Math.exp(-1.25 * r ** 4) * 3.3 ** Math.exp(-0.5 * ((w / wp - 1) / s) ** 2); };
// Mean square slope of the whole surface, and of the part longer than about 30 cm, which oil slicks leave (Wu 1990; Hwang and Wang 2001). Both go to nothing with the wind.
export const mssAll = (U: number) => 0.00512 * U + 0.003 * Math.min(1, U / 2), mssLong = (U: number) => Math.min(0.008 + 0.00156 * U, 0.0072 * U);
// A wave of frequency w (rad/s, on still water) that meets a stream of speed u along its heading: number and height change so that what it carries is kept. A stream of a quarter of its speed against it stops it: null.
export function onStream(w: number, u: number) { const c0 = G / w, q = 1 + 4 * u / c0; if (q <= 0.02) return null; const c = c0 / 2 * (1 + Math.sqrt(q)); return { k: w / (c + u), gain: c0 / Math.sqrt(c * (c + 2 * u)) }; }

// Energy (m2) that waves between wave numbers a and b have at least, well past the peak of the wind sea: omnidirectional spectrum B k^-3, where B rises as the root of k and levels off at .007 from k = .015 g / u*^2 on
// (Lenain and Melville 2017, lidar, winds to 11 m/s; their constant is .01 to .025). u*: friction velocity, with a drag of (.75 + .067 U) / 1000 (Garratt 1977). The growth laws alone leave the waves of 2 to 10 m too low, most of all in an old sea.
export const satB = (k: number, U: number) => 0.007 * Math.min(1, Math.sqrt(k * U * U * (0.75 + 0.067 * U) * 1e-3 / (0.015 * G)));
export const saturated = (a: number, b: number, U: number) => satB(Math.sqrt(a * b), U) / 2 * (a ** -2 - b ** -2);

// ---- the list of waves ----
// Rows of w: kx kz k a sigma (rad/s, felt by the water) omega (at a fixed place) phase. The first NS are swell, then twelve about the peak of the wind sea with equal energy, then NT shorter ones down to SHORT.
export function makeWaves({ U, dir, fetch, swell, current: [cu, cw], seed }: { U: number; dir: number; fetch: number; swell: Train[]; current: number[]; seed: number }) {
  const w = new Float64Array(NW * 7), at = (i: number, k: number, d: number, a: number, s: number, p: number) => { const x = k * Math.cos(d), z = k * Math.sin(d); w.set([x, z, k, a, s, s + x * cu + z * cw, p], i * 7); }, trains = swell.filter(s => s.h > 0).slice(0, 3), head = dir * Math.PI / 180;
  for (let i = 0; i < NW; i++) at(i, 1, 0, 0, Math.sqrt(G), 0); // unused rows too: the shader divides by k
  trains.forEach((s, q) => { const own = Array.from({ length: NS }, (_, i) => i).filter(i => i % trains.length === q), n = own.length; own.forEach((i, j) => { // a narrow band: waves come in groups, and their crests are long
    const f = TAU / s.T * (1 + 0.15 * ((j + 0.5) / n - 0.5) + 0.012 * (hash(i, seed + 90) - 0.5)), d = (s.dir + 13 * (((j * 0.618 + 0.3) % 1) - 0.5)) * Math.PI / 180, r = onStream(f, cu * Math.cos(d) + cw * Math.sin(d)); if (r) at(i, r.k, d, s.h / 4 * Math.sqrt(2 / n) * r.gain, Math.sqrt(G * r.k), TAU * hash(i, seed + 91)); }); });
  const top = Math.sqrt(G * TAU / SHORT), run = cu * Math.cos(head) + cw * Math.sin(head), Ur = Math.max(0, U - run); let g = growth(Ur, fetch) as Growth; for (let i = 0; i < 8 && run && g.m0; i++) { const cg = G / (2 * g.wp); g = growth(Ur, fetch * clamp(cg / Math.max(cg + run, 0.01), 0.4, 4)) as Growth; } // on a stream the sea grows in the moving water: it feels the wind over the water, and for longer if the stream holds it back
  const wp = g.wp, n = 12; g.kept = 0; if (g.m0 && wp < top) {
    const N = 1500, lo = 0.6 * wp, hi = Math.max(top, wp * 6), dw = (hi - lo) / N, S = Float64Array.from({ length: N }, (_, i) => jonswap(lo + (i + 0.5) * dw, wp)), all = S.reduce((a, b) => a + b, 0), cum = new Float64Array(N + 1); for (let i = 0; i < N; i++) cum[i + 1] = cum[i] + S[i] / all * g.m0;
    const E = (f: number) => { const x = clamp((f - lo) / dw, 0, N), i = Math.min(N - 1, Math.floor(x)); return mix(cum[i], cum[i + 1], x - i); }, find = (e: number) => { let i = 0; while (i < N - 1 && cum[i + 1] < e) i++; return lo + dw * (i + (e - cum[i]) / Math.max(1e-30, cum[i + 1] - cum[i])); };
    const cut = Math.min(top, 1.75 * wp), Ec = E(cut); // wave i of the peak stands for one twelfth of the energy below cut
    const put = (i: number, a: number, b: number, j: number, wide: number, share: number, least: number) => { const own = E(b) - E(a), e = Math.max(own * share, least); if (!(e > 0)) return; let f = find(E(a) + own * (0.1 + 0.8 * hash(i, seed + 92))); const u = (j * 0.618034 + 0.35 * hash(i, seed + 93) + hash(7, seed + 93)) % 1, v = 2 * u - 1, d = head + wide * v * (0.45 + 0.55 * v * v), k = f * f / G; at(i, k, d, Math.min(Math.sqrt(2 * e), 0.3 / k), f, TAU * hash(i, seed + 94)); g.kept += e; }; // v: more waves near the wind's own heading
    const edge = (j: number) => (cut * (top / cut) ** (j / NT)) ** 2 / G, floor = (j: number) => saturated(edge(j), edge(j + 1), Ur); let more = 0; if (cut < top) for (let j = 0; j < NT; j++) more += Math.max(0, floor(j) - E(cut * (top / cut) ** ((j + 1) / NT)) + E(cut * (top / cut) ** (j / NT))); const less = Math.max(0.5, 1 - more / Ec); // what the short waves have more, those about the peak have less: the whole stays what the law of growth says
    for (let j = 0; j < n; j++) put(NS + j, find(Ec * j / n + 1e-12), find(Ec * (j + 1) / n), j, 0.85, less, 0);
    if (cut < top) for (let j = 0; j < NT; j++) put(NS + n + j, cut * (top / cut) ** (j / NT), cut * (top / cut) ** ((j + 1) / NT), j, 1.15, 1, floor(j)); // headings widen from the peak to the short waves
  }
  return { w, g, head, trains };
}
// Ripples: whole numbers of waves across the tile, log-spaced, about its own x axis. Rows of 6: p q (waves across), kx kz, height for a mean square slope of 1, angular frequency; then phase.
export function makeRipples(seed: number) {
  const r: number[][] = [], n = TILE.n; for (let i = 0; i < n; i++) { const m = TILE.size / (TILE.long * (TILE.short / TILE.long) ** ((i + 0.5) / n)), u = 2 * ((i * 0.618034 + 0.13) % 1) - 1, d = u * (0.5 + 0.55 * u * u) + (i & 1 ? TILE.turn : -TILE.turn); let p = Math.round(m * Math.cos(d)), q = Math.round(m * Math.sin(d)); if (!p && !q) p = 1; const k = TAU / TILE.size, l = Math.hypot(p, q) * k; r.push([p, q, p * k, q * k, Math.sqrt(2 / n) / l, Math.sqrt(G * l * (1 + (l / 370) ** 2)), TAU * hash(i, seed + 95)]); }
  return r;
}

// Height, slopes and rise of the ripples at p, q metres along and across the wind, at unit strength: the patches there, up to three, as src/open.glsl.js draws them.
const got = new Float64Array(4); let T = 0, D = 0, R = null as unknown as Float64Array;
const add = (sx: number, sz: number, w: number, wx: number, wz: number, dx: number, dz: number) => { const p = (sx + dx) * TILE.size, q = (sz + dz) * TILE.size; let h = 0, a = 0, b = 0, v = 0; for (let j = 0; j < R.length; j += 7) { const kx = R[j + 2], kz = R[j + 3], m = R[j + 5], f = kx * p + kz * q - m * T + R[j + 6], e = D ? R[j + 4] * Math.exp(-D * Math.sqrt(kx * kx + kz * kz)) : R[j + 4], n = e * sin(f); h += e * cos(f); a -= n * kx; b -= n * kz; v += n * m; } got[0] += w * h; got[1] += w * a + h * wx / TILE.size; got[2] += w * b + h * wz / TILE.size; got[3] += w * v; };
const patches = (list: Float64Array, p: number, q: number, t: number, deep: number) => { R = list; T = t; D = deep; got.fill(0); hexes(p / TILE.size, q / TILE.size, add); };

const scratch = () => ({ x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0, u: 0, v: 0, w: 0, X: 0, Z: 0, Xx: 1, Yx: 0, Zx: 0, Xz: 0, Yz: 0, Zz: 1, ax: 0, long: 0, lv: 0 } as Rest), s0 = scratch(), g0 = {} as Felt;
export interface OpenSea {
  open: true; s: SeaSettings; key: string; def: OpenPlace; L: number; current: number[]; w: Float64Array; sea: Growth; head: number; trains: Train[]; gust: Gust; used: number[]; lift: number; hs: number; top: number; kmean: number;
  slope: number; ripples: number[][]; felt: Float64Array; mss: { all: number; ripple: number; fine: number }; rip: { c: number; s: number; o: number }[]; caps: Breakers;
}
export class OpenSea {
  constructor(key = 'open', settings: Partial<SeaSettings> = {}) { this.open = true; this.set(key, settings); }
  // settings: ms (wind, m/s), windDir, gust, slow, fetch (km), swellH and swellT (of the first swell), rough (0 leaves out the ripples), seed
  set(key: string, settings: Partial<SeaSettings> = {}) {
    const b = OPEN[key]; if (!b) throw new Error('unknown place ' + key); const s = this.s = { ms: b.wind, windDir: b.windDir, gust: b.gust, slow: 1, fetch: b.fetch, swellH: b.swell[0]?.h ?? 0, swellT: b.swell[0]?.T ?? 10, rough: 1, seed: 1, ...settings } as SeaSettings; s.wind = s.ms / KNOT; this.key = key; this.def = b; this.L = 8; this.current = b.current; // wind is in knots here as it is at the breaks
    const swell = b.swell.length ? b.swell.map((q, i) => i ? q : { ...q, h: s.swellH, T: s.swellT }) : [{ h: s.swellH, T: s.swellT, dir: 0 }], { w, g, head, trains } = makeWaves({ U: s.ms, dir: s.windDir, fetch: s.fetch * 1000, swell, current: b.current, seed: s.seed }); this.w = w; this.sea = g; this.head = head; this.trains = trains; this.gust = gustOf(this);
    let slope = 0, lift = 0, e = 0, ek = 0; this.used = []; for (let i = 0; i < NW; i++) { const k = w[i * 7 + 2], a = w[i * 7 + 3]; if (a) this.used.push(i); lift += k * a * a / 2; if (i >= NS) slope += k * k * a * a / 2; e += a * a / 2; ek += a * a / 2 * k; }
    this.lift = lift; this.hs = 4 * Math.sqrt(e); this.top = 3.2 * this.hs + 0.3; this.kmean = e ? ek / e : 1; // lift: circles would leave the mean level this much low
    this.slope = slope; this.ripples = makeRipples(s.seed); this.felt = Float64Array.from(this.ripples.flat()); this.mss = { all: mssAll(s.ms), ripple: s.rough * Math.max(0.12 * mssLong(s.ms), mssLong(s.ms) - slope) } as OpenSea['mss']; this.mss.fine = Math.max(0, this.mss.all - slope - this.mss.ripple);
     this.caps = new Breakers({ w: w.subarray(NS * 7), gust: this.gust, head, U: s.ms, seed: s.seed, peak: g.Lp, current: b.current }); return this;
  }
  // How much steeper short waves are under the wind there and then: their mean square slope goes with the 2.6th power of the wind. Radar returns go with powers of about 1.4 to 2.6 (published range); the top of it is chosen, so that gusts show.
  // In light air it goes faster still: no ripples form below about a metre a second, so gusts show as cat's paws.
  gain(r: number) { const U = this.s.ms, up = (u: number) => clamp((u - 0.8) / 2.2, 0.05, 1); return U ? clamp(1 + r / U, 0.15, 2) ** 1.3 * up(U + r) / up(U) : 0; }
  // Water that rests at (X, Z), found at time t. deep: metres below the surface at rest. Fills o with where it is, how it moves and how the surface lies there.
  rest(X: number, Z: number, t: number, o: Rest, deep = 0, fine = true) {
    const w = this.w; let x = 0, y = 0, z = 0, u = 0, v = 0, q = 0, Xx = 1, Yx = 0, Zx = 0, Yz = 0, Zz = 1;
    for (const i of this.used) { const j = i * 7, kx = w[j], kz = w[j + 1], k = w[j + 2], p = kx * X + kz * Z - w[j + 5] * t + w[j + 6], a = deep ? w[j + 3] * Math.exp(-k * deep) : w[j + 3], s = a * sin(p), c = a * cos(p), ex = kx / k, ez = kz / k, m = w[j + 4]; x -= ex * s; z -= ez * s; y += c; u += m * ex * c; q += m * ez * c; v += m * s; Xx -= kx * ex * c; Zx -= kx * ez * c; Zz -= kz * ez * c; Yx -= kx * s; Yz -= kz * s; }
    o.X = X; o.Z = Z; o.long = y + this.lift; if (fine && this.mss.ripple && deep < 2) { const A = Math.sqrt(this.mss.ripple) * this.gain(this.gust.at(X, Z, t, g0).r); const c = Math.cos(this.head), s = Math.sin(this.head); patches(this.felt, c * X + s * Z, c * Z - s * X, t, deep); const [h, a, b, ht] = got, hx = c * a - s * b, hz = s * a + c * b; y += A * h; v += A * ht; Yx += A * hx; Yz += A * hz; }
    // The skin of the sea drifts downwind on top of all this, along the surface.
    const [cu, cw] = this.current, D = DRIFT * this.s.ms * Math.exp(-deep / 0.12), du = D * Math.cos(this.head), dw = D * Math.sin(this.head); // e-folding depth assumed
    o.x = X + x; o.y = y + this.lift; o.z = Z + z; o.u = cu + u + du * Xx + dw * Zx; o.v = v + du * Yx + dw * Yz; o.w = cw + q + du * Zx + dw * Zz; o.Xx = Xx; o.Yx = Yx; o.Zx = Zx; o.Xz = Zx; o.Yz = Yz; o.Zz = Zz; // the change of x with Z and of z with X are the same sum
    const nx = Zx * Yz - Yx * Zz, ny = Xx * Zz - Zx * Zx, nz = Yx * Zx - Xx * Yz, l = Math.sqrt(nx * nx + ny * ny + nz * nz); o.nx = nx / l; o.ny = ny / l; o.nz = nz / l; return o;
  }
  // Sideways motion alone, and height without ripples
  shift(X: number, Z: number, t: number, deep: number, o: Rest) { const w = this.w; let x = 0, z = 0, y = 0; for (const i of this.used) { const j = i * 7, k = w[j + 2], p = w[j] * X + w[j + 1] * Z - w[j + 5] * t + w[j + 6], a = deep ? w[j + 3] * Math.exp(-k * deep) : w[j + 3], s = a * sin(p) / k; x -= w[j] * s; z -= w[j + 1] * s; y += a * cos(p); } o.ax = x; o.az = z; o.ay = y + this.lift; }
  // The water at the fixed place (x, z): the point of rest is found by going back and forth until it no longer moves.
  at(x: number, z: number, t: number, o = scratch(), fine = true) { let X = x, Z = z; for (let i = 0; i < 12; i++) { this.shift(X, Z, t, 0, o); const nx = x - o.ax, nz = z - o.az, d = Math.abs(nx - X) + Math.abs(nz - Z); X = nx; Z = nz; if (d < 2e-5) break; } this.rest(X, Z, t, o, 0, fine); o.x = x; o.z = z; return o; }
  chop(x: number, z: number, t: number) { this.at(x, z, t, s0, false); return s0.long; }
  // For the wind just above: height without ripples, its slopes along x and z and its rate of rise at a fixed place.
  under(x: number, z: number, t: number, o: Under) { this.at(x, z, t, s0, false); o.h = s0.long; o.x = -s0.nx / s0.ny; o.z = -s0.nz / s0.ny; o.t = s0.v - s0.u * o.x - s0.w * o.z; return o; }
  bottom() { return -this.def.bed; }
  // ---- the same questions as WaveField answers, with the same answers' shape ----
  layers(x: number, z: number, t: number): Sheet[] { const o = this.at(x, z, t); return [{ y: o.y, nx: o.nx, ny: o.ny, nz: o.nz, u: o.u, v: o.v, w: o.w, turbulence: 0, col: -1, tau: -99, td: 1, wave: null, up: true }]; }
  sheets(x: number, z: number, t: number) { return [{ y: this.at(x, z, t).y }]; } // its height alone, as in field.ts
  contact(x: number, y: number, z: number, t: number) { const layers = this.layers(x, z, t), s = layers[0]; s.depth = s.y - this.bottom(); return { surface: s, roof: null, layers, inside: false }; }
  contactMany(points: ArrayLike<number>, t: number, out = new Float64Array(Math.floor(points.length / 3) * CONTACT.stride), count = Math.floor(points.length / 3), slack = 0.5, flow: Float64Array | null = null) {
    if (count * 3 > points.length || count * CONTACT.stride > out.length || flow && count * FLOW.stride > flow.length) throw new RangeError('contactMany: array too short for ' + count + ' points');
    for (let i = 0, k = 0; i < count; i++, k += CONTACT.stride) { const o = this.at(points[i * 3], points[i * 3 + 2], t, s0); out[k] = o.y; out[k + 1] = o.nx; out[k + 2] = o.ny; out[k + 3] = o.u; out[k + 4] = o.v; out[k + 5] = Infinity; out[k + 6] = -99; out[k + 7] = -1; out[k + 8] = o.nz; out[k + 9] = o.y + this.def.bed; if (flow) { flow[i * 2] = o.w; flow[i * 2 + 1] = 0; } }
    return out;
  }
  // Water at any point. In the air: air is true, speeds are 0 and depth is minus the height above the water.
  water(x: number, y: number, z: number, t: number, o = {} as Water) {
    const s = this.at(x, z, t, s0); o.bed = -this.def.bed; o.depth = s.y - y; o.air = o.depth < 0; o.u = o.v = o.w = o.turbulence = 0; if (o.air) return o;
    let X = s.X, Z = s.Z, D = o.depth; const rip = s.y - s.long; for (let i = 0; i < 30; i++) { this.shift(X, Z, t, D, s); const nx = x - s.ax, nz = z - s.az, nd = Math.max(0, s.ay + rip - y), d = Math.abs(nx - X) + Math.abs(nz - Z) + Math.abs(nd - D); X = nx; Z = nz; D = i < 3 ? nd : 0.5 * (D + nd); if (d < 1e-6) break; } // where this water would rest
    this.rest(X, Z, t, s, D); o.u = s.u; o.v = s.v; o.w = s.w; return o;
  }
  crestX(w: { x: number }) { return w.x || 0; } fade() { return 0; }
  // ---- what the app asks about "the wave in view" ----
  wave(i = 0) { return { i, x: 0, T: 0, tu: 1, L: this.L, dir: 1, name: '', zp: 0, reach: 200, shelf: null, T0: 0 }; }
  local(x: number, z: number, t: number) { return this.s.ms + this.gust.at(x, z, t, g0).g; } // wind along its own heading at 10 m, m/s
  // The next (or, with dir -1, the last) time from t on that a gust front comes through (x, z): the lagged wind crosses from below its mean to well above it.
  front(x: number, z: number, t: number, dir = 1) { const G = this.gust, U = this.s.ms; if (!(U * this.s.gust)) return t + dir * 20; const need = 0.7 * G.sigma, w = (T: number) => { let q = 0; for (let j = -3; j <= 3; j++) q += G.at(x, z, T + j * 2, g0).g; return q / 7; }; let low = false; for (let i = 0, T = t + dir * 6; i < 1200; i++, T += dir) { const v = w(T); if (dir > 0 ? v < 0.1 * need : v > need) low = true; else if (low && (dir > 0 ? v > need : v < 0.1 * need)) return T; } return t + dir * 60; }
}
