// The land behind each break, out to where it leaves the horizon: real heights and real ground colours, baked by tools/coast.py. See docs/COAST.md.
// One grid per break, laid out in rings round the break: columns are compass directions, rows are distances that grow outward, so detail falls off with distance.
// This file turns it into a mesh, joins that to the drawn seafloor map (src/ground.js) and answers heights. src/coast.glsl.js draws it. Nothing here needs WebGL.
import { BREAKS } from './breaks.js'; import { gunzip } from './atlas.js'; import { pull } from './pull.js'; import { paintPlants } from './plants.js'; import { finish, pace, rests } from './steps.js';
import type { SeaFloor } from './floor.js';
import type { Edge } from './ground.js';
import type { Stand } from './plants.js';
import type { Getting, Tick } from './pull.js';
// One break's grid as the file tells it: columns and rows; direction of the first column and step between them; the rows' law of distance; the break's place on the map; how the numbers were packed
interface CoastInfo { w: number; h: number; a0: number; da: number; d0: number; k: number; s0: number; s1: number; at: number[]; tide: number; cover: number[]; step: number[]; unit: number[]; mean: number[]; isles?: Isle[] }
// The outline of an island out at sea: bearing of its first point and the step between them, degrees; height of each, m, and how far off, km
interface Isle { a: number; da: number; h: number[]; r: number[] }
interface Drawn { v: Float32Array<ArrayBuffer>; index: Uint32Array<ArrayBuffer>; blocks: Sector[]; tris: number }
export interface CoastData extends CoastInfo { key: string; max: number; height: Float32Array<ArrayBuffer>; R: Float64Array; colour: Uint8Array<ArrayBuffer>; plants: Uint8Array; err?: Float32Array; made?: Record<string, { m: CoastMesh; st: Stand }> }
// box: the eight corners of a sector
export interface Sector { start: number; n: number; box: number[] }
export type CoastMesh = ReturnType<typeof coastMesh>;
export interface Coast { data: CoastData; floor: SeaFloor; ds: number; key: string }
export const DROP = 1 / (2 * 7433e3); // earth's curve with ordinary refraction: a point r metres away sits r^2 * DROP lower
const clamp = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x;

// ---- unpacking: a 9/7 wavelet, coarse bands first, high bytes of everything before low bytes ----
const sizes = (h: number, w: number, L: number) => { const s = [[h, w]]; for (let i = 0; i < L; i++) s.push(s[i].map(n => n + 1 >> 1)); return s; };
const A = 1.586134342, B = 0.05298011854, G = -0.8829110762, D = -0.4435068522, K = 1.149604398, BAND = 64; // columns at a time, to stay in cache
// Both undo one level of the top left H x w corner, along rows or down columns: spread the two halves out to even and odd places, then four steps that each add neighbours.
function unliftRows(d: Float32Array, W: number, H: number, w: number, t: Float32Array) {
  const e = w + 1 >> 1, o = w >> 1, step = (f: number, i: number) => { if (!i) { t[0] += f * (t[1] + t[1]); i = 2; } for (; i < w - 1; i += 2) t[i] += f * (t[i - 1] + t[i + 1]); if (i === w - 1) t[i] += f * (t[i - 1] + t[i - 1]); };
  for (let j = 0, p = 0; j < H; j++, p += W) { for (let i = 0; i < e; i++) t[2 * i] = d[p + i] * (1 / K); for (let i = 0; i < o; i++) t[2 * i + 1] = d[p + e + i] * K; step(D, 0); step(G, 1); step(B, 0); step(A, 1); for (let i = 0; i < w; i++) d[p + i] = t[i]; }
}
function unliftColumns(d: Float32Array, W: number, H: number, w: number, t: Float32Array) {
  const e = H + 1 >> 1; for (let c0 = 0; c0 < w; c0 += BAND) { const q = Math.min(BAND, w - c0), step = (f: number, i: number) => { for (; i < H; i += 2) { const a = (i ? i - 1 : 1) * BAND, b = (i < H - 1 ? i + 1 : H - 2) * BAND, r = i * BAND; for (let c = 0; c < q; c++) t[r + c] += f * (t[a + c] + t[b + c]); } };
    for (let i = 0; i < H; i++) { const k = i < e ? 1 / K : K, r = (i < e ? 2 * i : 2 * (i - e) + 1) * BAND, p = i * W + c0; for (let c = 0; c < q; c++) t[r + c] = d[p + c] * k; }
    step(D, 0); step(G, 1); step(B, 0); step(A, 1); for (let i = 0; i < H; i++) { const r = i * BAND, p = i * W + c0; for (let c = 0; c < q; c++) d[p + c] = t[r + c]; } }
}
function* plane(b: Uint8Array, at: number, half: number, h: number, w: number, L: number, step: number) { // one plane of coefficients back to values
  const S = sizes(h, w, L), d = new Float32Array(h * w), t = new Float32Array(Math.max(BAND * h, w)); let p = at;
  const band = (j0: number, j1: number, i0: number, i1: number) => { for (let j = j0; j < j1; j++) for (let i = i0, k = j * w + i0; i < i1; i++, k++, p++) { const z = b[p] << 8 | b[p + half]; if (z) d[k] = (z & 1 ? -(z + 1 >> 1) : z >> 1) * step; } };
  band(0, S[L][0], 0, S[L][1]); for (let l = L - 1; l >= 0; l--) { const [H, W] = S[l], [a, c] = S[l + 1]; band(0, a, c, W); band(a, H, 0, c); band(a, H, c, W); } yield;
  for (let l = L - 1; l >= 0; l--) { unliftRows(d, w, S[l][0], S[l][1], t); if (l < 2) yield; unliftColumns(d, w, S[l][0], S[l][1], t); if (l < 2) yield; } return d;
}
// Returns { height: metres above the map's zero, colour: rgba bytes, cover: trees and houses near the break, ... }. nap() lets a frame through between the slow parts.
export async function decodeCoast(info: { levels: number; max: number; breaks: Record<string, CoastInfo> }, key: string, buffer: ArrayBuffer, nap: () => Promise<unknown> | null | void = () => {}): Promise<CoastData> {
  const read = (...a: [at: number, half: number, h: number, w: number, L: number, step: number]) => pace(plane(b, ...a), nap), q = info.breaks[key], b = new Uint8Array(buffer), { w, h } = q, n = w * h, W = w + 1 >> 1, H = h + 1 >> 1, m = W * H, half = 2 * n + 2 * m, L = info.levels, cw = q.cover[0]; if (b.length !== 2 * half + 2 * cw * cw) throw new Error('coast size mismatch');
  const height = await read(0, half, h, w, L, q.step[0]), R = Float64Array.from({ length: h }, (_, j) => q.d0 / q.k * (Math.exp(q.k * (q.s0 + (q.s1 - q.s0) * j / (h - 1))) - 1)); for (let j = 0, k = 0; j < h; j++) { const u = q.unit[0] + q.unit[1] * R[j]; for (let i = 0; i < w; i++, k++) height[k] = height[k] * u + q.tide; }
  await nap(); const Y = await read(n, half, h, w, L, q.step[1]); await nap(); const O = await read(2 * n, half, H, W, L, q.step[2]), G = await read(2 * n + m, half, H, W, L, q.step[2]), colour = new Uint8Array(n * 4);
  const o2 = new Float64Array(W), g2 = new Float64Array(W), byte = (x: number) => (x = x * 255 + 0.5) < 0 ? 0 : x > 255 ? 255 : x; // hues come at half size: twice the middle of two rows, then of two columns
  for (let j = 0, k = 0, p = 0; j < h; j++) { if (!(j & 63)) await nap(); const r = (j >> 1) * W, e = r + (j & 1 ? W : 0); for (let i = 0; i < W; i++) { o2[i] = O[r + i] + O[e + i]; g2[i] = G[r + i] + G[e + i]; }
    for (let i = 0; i < w; i++, k++, p += 4) { const a = i >> 1, c = a + (i & 1), y = Y[k] + q.mean[0], o = (o2[a] + o2[c]) / 4 + q.mean[1], g = (g2[a] + g2[c]) / 4 + q.mean[2], s = y - g / 2; colour[p] = byte(s + o / 2); colour[p + 1] = byte(y + g / 2); colour[p + 2] = byte(s - o / 2); colour[p + 3] = 255; } }
  return { ...q, key, max: info.max, height, R, colour, plants: b.slice(2 * half) };
}
let table: Promise<Parameters<typeof decodeCoast>[0]> | null; export async function loadCoast(key: string, base = new URL('../data/', import.meta.url), nap?: () => Promise<unknown>, { tick, signal }: Getting = {}) {
  if (BREAKS[key]?.made) return null as unknown as CoastData; // made by a machine on flat ground: no survey, no hills
  const get = async (f: string, tick?: Tick) => new Response(await pull(new URL(f, base), { tick, signal }));
  const files = Promise.all([table ||= get('coast.json').then(r => r.json()).catch(e => { table = null; throw e; }), get(`coast-${key}.bin.gz`, tick).then(r => r.arrayBuffer())]); files.catch(() => {}); // a failure is met below
  const rest = rests(nap); while (paintPlants()) await rest(); // the tree pictures, while the files are on their way
  const [a, b] = await files, d = await decodeCoast(a, key, await gunzip(b), rest); await rest(); await pace(errors(d), rest); return d;
}

export class Coast {
  constructor(data: CoastData, floor: SeaFloor) { this.data = data; this.floor = floor; this.ds = (data.s1 - data.s0) / (data.h - 1); this.key = data.key; }
  // Row and column of a map position, as fractions. Outside the grid the edge goes on.
  row(r: number) { const d = this.data; return (Math.log(1 + d.k * r / d.d0) / d.k - d.s0) / this.ds; }
  at(X: number, Z: number) { const d = this.data, x = X - d.at[0], z = Z - d.at[1], u = clamp((Math.atan2(z, x) - d.a0) / d.da, 0, d.w - 1), v = clamp(this.row(Math.hypot(x, z)), 0, d.h - 1), i = Math.min(u | 0, d.w - 2), j = Math.min(v | 0, d.h - 2), f = u - i, g = v - j, k = j * d.w + i, h = d.height; return (h[k] * (1 - f) + h[k + 1] * f) * (1 - g) + (h[k + d.w] * (1 - f) + h[k + d.w + 1] * f) * g; }
  // Ground above still water in the wave's axes, without the earth's curve. Sea is a few metres below zero: this grid does not know the depth.
  height(x: number, z: number) { const F = this.floor; return this.at(F.mapX(x, z), F.mapZ(x, z)) - F.tide; }
  inside(x: number, z: number) { const d = this.data, X = this.floor.mapX(x, z) - d.at[0], Z = this.floor.mapZ(x, z) - d.at[1], a = (Math.atan2(Z, X) - d.a0) / d.da, r = Math.hypot(X, Z); return a >= 0 && a <= d.w - 1 && r >= d.R[0] && r <= d.R[d.h - 1]; }
}

// ---- mesh ----
// Right-angled triangles halved until the ground between their corners is off by less than tol, seen as an angle from the break. Neighbours always share whole edges.
// Corner points of the grid carry, in err, the worst error of any triangle that would be lost with them, so one test per point keeps the mesh free of gaps.
// How much an error at each grid point would show, seen from 5 and from 150 m above the break: all of it where a ridge stands against what is behind, little on a slope whose shape the light shows anyway, next to nothing where a hill hides it.
function* weights({ w, h, height, R, tide }: CoastData) {
  const o = new Uint8Array(w * h).fill(8), top = new Float64Array(w); // top: steepest line of sight so far in each direction
  for (const eye of [5, 150]) { top.fill(-9); for (let j = 0, k = 0; j < h; j++) { if (!(j & 63)) yield; const r = R[j], low = r * r * DROP, ahead = Math.min(5, h - j); for (let i = 0; i < w; i++, k++) { const y = height[k] - tide - low, e = (y - eye) / r; if (e < top[i] - 0.004) continue; if (o[k] < 50) o[k] = 50; if (e > top[i]) top[i] = e;
    if (!(y > 1)) continue; let n = 1; while (n < ahead && !((height[k + n * w] - tide - eye) / R[j + n] > e + 1e-4)) n++; if (n < ahead) continue; // the next rings are all lower: a crest
    for (let b = Math.max(-2, -j), b1 = Math.min(1, h - 1 - j); b <= b1; b++) for (let a = i ? -1 : 0, a1 = i < w - 1 ? 1 : 0; a <= a1; a++) o[k + b * w + a] = 255; } } }
  return o;
}
const SPARE: Record<string, number> = { steamer: 1.06 }; // rougher hills than the other places: a little more error, for the same number of triangles
const WIDE = 32; // no triangle spans more than 2 * WIDE columns
function* errors(data: CoastData) {
  if (data.err) return data.err; const see = yield* weights(data), { w, h, height, R, tide } = data, err = new Float32Array(w * h), n = h - 1, t = tide - 3;
  for (let s = 1; s <= n / 2; s *= 2) { const c = s / 2, wide = s >= WIDE;
    for (let j = 0; j < h; j += s) { if (!(j & 63)) yield; const r = R[j], shore = r < 5000, up = j >= c, down = j + c < h; for (let i = (j / s & 1) ? 0 : s, k = j * w + i; i < w; i += 2 * s, k += 2 * s) { let e = 9; // edges along rows and columns
      if (!wide) { const d = i / s & 1 ? s : s * w, p = height[k], q = (height[k - d] + height[k + d]) / 2; e = p < t && q < t ? 0 : (shore && Math.abs(p - tide) < 4 ? 1 : see[k] / 255) * Math.abs(p - q) / r; }
      if (s > 1) { const a = i >= c, b = i + c < w, u = k - c * w, v = k + c * w; if (up) { if (a && err[u - c] > e) e = err[u - c]; if (b && err[u + c] > e) e = err[u + c]; } if (down) { if (a && err[v - c] > e) e = err[v - c]; if (b && err[v + c] > e) e = err[v + c]; } } err[k] = e; } }
    for (let j = s; j < h; j += 2 * s) { if (!(j - s & 63)) yield; const r = R[j], shore = r < 5000; for (let i = s, k = j * w + i; i < w; i += 2 * s, k += 2 * s) { let e = 9, v; // diagonals
      if (!wide) { const d = (((i - s) / (2 * s) + (j - s) / (2 * s)) & 1 ? s : -s) * w - s, p = height[k], q = (height[k + d] + height[k - d]) / 2; e = p < t && q < t ? 0 : (shore && Math.abs(p - tide) < 4 ? 1 : see[k] / 255) * Math.abs(p - q) / r; }
      if ((v = err[k - s]) > e) e = v; if ((v = err[k + s]) > e) e = v; if ((v = err[k - s * w]) > e) e = v; if ((v = err[k + s * w]) > e) e = v; err[k] = e; } }
  }
  return data.err = err;
}
const grown = <T extends { set(a: T): void }>(a: T, b: T) => { b.set(a); return b; };
function* halve(coast: Coast, tol: number) { // triples of grid points
  const { w, h } = coast.data, err = yield* errors(coast.data), n = h - 1; let out = new Uint32Array(3 << 16), m = 0;
  const go = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number) => { const mx = ax + bx >> 1, my = ay + by >> 1; if (Math.abs(ax - cx) + Math.abs(ay - cy) > 1 && err[my * w + mx] > tol) { go(cx, cy, ax, ay, mx, my); go(bx, by, cx, cy, mx, my); return; } if (m + 3 > out.length) out = grown(out, new Uint32Array(2 * m)); out[m] = ay * w + ax; out[m + 1] = by * w + bx; out[m + 2] = cy * w + cx; m += 3; };
  for (let i = 0; i < (w - 1) / n; i++) { yield; const x = i * n, X = x + n; if (i & 1) { go(x, n, X, 0, X, n); go(X, 0, x, n, x, 0); } else { go(x, 0, X, n, X, 0); go(X, n, x, 0, x, n); } } return out.subarray(0, m);
}
// The hole in the middle is the seafloor map's own mesh (rect, in map metres, and the points along its edge), so the two meet point for point.
export const coastMesh = (...a: Parameters<typeof coastMeshSteps>) => finish(coastMeshSteps(...a));
export function* coastMeshSteps(coast: Coast, tol: number, near?: Edge | null, sectors = 24) {
  const { data: d, floor: F } = coast, { w, h, R, height, at } = d, tide = F.tide, raw = yield* halve(coast, tol * (SPARE[d.key] || 1)), LOW = tide - 2.5; let P5 = new Float64Array(raw.length + 4096), np = 0, tris = new Uint32Array(raw.length + 4096), nt = 0; // P5: map x, height, map z, u, v
  const put = (X: number, Y: number, Z: number, u: number, v: number) => { if (np + 5 > P5.length) P5 = grown(P5, new Float64Array(2 * np)); P5[np] = X; P5[np + 1] = Y; P5[np + 2] = Z; P5[np + 3] = u; P5[np + 4] = v; return (np += 5) / 5 - 1; }, tri = (a: number, b: number, c: number) => { if (nt + 3 > tris.length) tris = grown(tris, new Uint32Array(2 * nt)); tris[nt] = a; tris[nt + 1] = b; tris[nt + 2] = c; nt += 3; };
  const id = new Int32Array(w * h).fill(-1), grid = (k: number) => { if (id[k] >= 0) return id[k]; const i = k % w, j = (k - i) / w, a = d.a0 + d.da * i; return id[k] = put(at[0] + R[j] * Math.cos(a), height[k], at[1] + R[j] * Math.sin(a), i / (w - 1), j / (h - 1)); };
  const rim = new Map<string, number>(), cut = new Map<string, number>(), [x0, z0, x1, z1] = near ? near.rect : [];
  const uvAt = (X: number, Z: number) => [(Math.atan2(Z - at[1], X - at[0]) - d.a0) / d.da / (w - 1), coast.row(Math.hypot(X - at[0], Z - at[1])) / (h - 1)] as [u: number, v: number];
  // Points along the hole, by side: 0 x = x0, 1 x = x1 (sorted by z), 2 z = z0, 3 z = z1 (sorted by x). They come first in the list of corners.
  const sides = near ? near.sides.map(l => l.map(([X, Y, Z]) => { const k = X + ',' + Z; let v = rim.get(k); if (v === undefined) rim.set(k, v = put(X, Y, Z, ...uvAt(X, Z))); return v; })) : [], rims = np / 5;
  const val = (v: number, ax: number) => P5[v * 5 + ax], snap = (l: number[], ax: number, t: number) => { let b = l[0]; for (const v of l) if (Math.abs(val(v, ax) - t) < Math.abs(val(b, ax) - t)) b = v; return b; };
  const cross = (a: number, b: number, side: number) => { if (a > b) [a, b] = [b, a]; const key = a + ',' + b + ',' + side; let v = cut.get(key); if (v !== undefined) return v; const ax = side < 2 ? 0 : 2, o = 2 - ax, L = [x0, x1, z0, z1][side], t = (L - val(a, ax)) / (val(b, ax) - val(a, ax)), q = val(a, o) + t * (val(b, o) - val(a, o)), lo = side < 2 ? z0 : x0, hi = side < 2 ? z1 : x1;
    if (q >= lo - 0.5 && q <= hi + 0.5) v = snap(sides[side], o, q); else { const p = [0, 0, 0]; p[ax] = L; p[o] = q; p[1] = val(a, 1) + t * (val(b, 1) - val(a, 1)); v = put(...p as [number, number, number], val(a, 3) + t * (val(b, 3) - val(a, 3)), val(a, 4) + t * (val(b, 4) - val(a, 4))); } cut.set(key, v); return v; };
  const half = (P: number[], side: number, sign: number) => { const ax = side < 2 ? 0 : 2, L = [x0, x1, z0, z1][side], o: number[] = []; P.forEach((a, i) => { const b = P[(i + 1) % P.length], p = sign * (val(a, ax) - L), q = sign * (val(b, ax) - L); if (p >= 0) o.push(a); if (p > 0 && q < 0 || p < 0 && q > 0) o.push(cross(a, b, side)); }); return o.filter((v, i) => v !== o[(i + 1) % o.length]); };
  const add = (P: number[], side: number) => { // a piece that may lie against the hole along one side
    if (P.length < 3) return; const ax = side < 2 ? 0 : 2, o = 2 - ax, L = [x0, x1, z0, z1][side], on = (v: number) => val(v, ax) === L, Q: number[] = []; P.forEach((a, i) => { Q.push(a); const b = P[(i + 1) % P.length]; if (on(a) && on(b)) { const s = val(a, o), t = val(b, o), l = sides[side].filter(v => (val(v, o) - s) * (val(v, o) - t) < 0); if (s > t) l.reverse(); Q.push(...l); } });
    const k = Q.findIndex(v => !on(v)); if (k < 0) return; for (let i = 1; i < Q.length - 1; i++) tri(Q[k], Q[(k + i) % Q.length], Q[(k + i + 1) % Q.length]); };
  for (let t = 0; t < raw.length; t += 3) { if (t % 12288 === 0) yield; if (height[raw[t]] < LOW && height[raw[t + 1]] < LOW && height[raw[t + 2]] < LOW) continue; const p = grid(raw[t]), q = grid(raw[t + 1]), r = grid(raw[t + 2]); if (!near) { tri(p, q, r); continue; }
    const X = val(p, 0), Y = val(q, 0), W = val(r, 0), a = Math.min(X, Y, W), b = Math.max(X, Y, W); if (b <= x0 || a >= x1) { tri(p, q, r); continue; }
    if (a > x0 && b < x1) { const X = val(p, 2), Y = val(q, 2), W = val(r, 2); if (Math.max(X, Y, W) < z0 || Math.min(X, Y, W) > z1) { tri(p, q, r); continue; } } // clear of the hole and of the lines along its sides
    const P = [p, q, r]; add(half(P, 0, -1), 0); add(half(P, 1, 1), 1); const M = a < x0 || b > x1 ? half(half(P, 0, 1), 1, -1) : P; if (M.length > 2) { add(half(M, 2, -1), 2); add(half(M, 3, 1), 3); } }
  // To the wave's axes, lowered for the earth's curve; then into sectors of the compass, nearest first inside each, so that hidden hills are not shaded.
  const n = np / 5, v = new Float32Array(np), away = new Float64Array(n), c = F.c, s = F.s; for (let i = 0, k = 0; i < n; i++, k += 5) { if (!(i & 8191)) yield; const X = P5[k] - F.ax, Z = P5[k + 2] - F.az, r = away[i] = Math.hypot(P5[k] - at[0], P5[k + 2] - at[1]), fix = i < rims && near!.world.get(P5[k] + ',' + P5[k + 2]); if (fix) v.set(fix, k); else { v[k] = c * X + s * Z; v[k + 1] = P5[k + 1] - tide - r * r * DROP; v[k + 2] = -s * X + c * Z; } v[k + 3] = P5[k + 3]; v[k + 4] = P5[k + 4]; }
  // Sorted by sector and distance: first into narrow bins, then the few in each bin against each other. Equal ones keep their order.
  const T = nt / 3, FINE = 1024, far = new Float64Array(T), bin = new Int32Array(T).fill(-1), first = new Uint32Array(sectors * FINE + 1); let kept = 0;
  for (let t = 0; t < T; t++) { if (!(t & 16383)) yield; const a = tris[t * 3], b = tris[t * 3 + 1], e = tris[t * 3 + 2]; if (a === b || b === e || a === e) continue; const q = far[t] = P5[a * 5 + 4] + P5[b * 5 + 4] + P5[e * 5 + 4]; first[(bin[t] = clamp(((P5[a * 5 + 3] + P5[b * 5 + 3] + P5[e * 5 + 3]) / 3 * sectors) | 0, 0, sectors - 1) * FINE + clamp(q / 3 * FINE | 0, 0, FINE - 1)) + 1]++; kept++; }
  for (let i = 0; i < first.length - 1; i++) first[i + 1] += first[i]; const order = new Uint32Array(kept), fill = first.slice(); yield; for (let t = 0; t < T; t++) if (bin[t] >= 0) { let i = fill[bin[t]]++; const i0 = first[bin[t]]; while (i > i0 && far[order[i - 1]] > far[t]) { order[i] = order[i - 1]; i--; } order[i] = t; }
  const index = new Uint32Array(kept * 3), blocks: Sector[] = []; for (let b = 0; b < sectors; b++) { yield; const t0 = first[b * FINE], t1 = first[(b + 1) * FINE]; if (t0 === t1) continue; let u0 = 1, u1 = 0, r0 = 1e9, r1 = 0, y0 = 1e9, y1 = -1e9; for (let i = t0 * 3; i < t1 * 3; i++) { const k = index[i] = tris[order[i / 3 | 0] * 3 + i % 3], r = away[k], y = v[k * 5 + 1], u = P5[k * 5 + 3]; if (u < u0) u0 = u; if (u > u1) u1 = u; if (r < r0) r0 = r; if (r > r1) r1 = r; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const X = at[0] - F.ax, Z = at[1] - F.az, end = (r1 + 1) / Math.cos((u1 - u0) * (w - 1) * d.da / 2), box: number[] = []; for (const u of [u0, u1]) for (const r of [r0 - 1, end]) for (const y of [y0 - 1, y1 + 1]) { const a = d.a0 + u * (w - 1) * d.da - Math.atan2(s, c); box.push(c * X + s * Z + r * Math.cos(a), y, c * Z - s * X + r * Math.sin(a)); } blocks.push({ start: t0 * 3, n: (t1 - t0) * 3, box }); }
  return isles({ v, index, blocks, tris: kept }, d, F);
}
// Islands out at sea, behind the grid's back: their outline against the sky as a row of points, each at its true bearing and height above the horizon. They are drawn at NEARER of their distance, which looks the same but for the haze: through all of it, 40 km and more, nothing was left of what a clear morning shows. They are not in the picture that the water mirrors (tris counts the grid's own).
const NEARER = 0.25;
function isles(m: Drawn, d: CoastData, F: SeaFloor): Drawn {
  if (!d.isles) return m; const k = d.height.findIndex((h, i) => h > 60 && h < 200 && i % d.w > 40), u = (k % d.w) / (d.w - 1), t = Math.floor(k / d.w) / (d.h - 1), v: number[] = [], ix: number[] = [], n0 = m.v.length / 5, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; // all of one dry hillside's colour; the haze does the rest
  for (const row of d.isles) row.h.forEach((h, i) => { const a = (row.a + row.da * i) * Math.PI / 180, r = row.r[i] * 1e3, q = r * NEARER, X = d.at[0] + q * Math.cos(a) - F.ax, Z = d.at[1] + q * Math.sin(a) - F.az, x = F.c * X + F.s * Z, z = F.c * Z - F.s * X; for (const y of [-60, (h - r * r * DROP) * NEARER]) { const p = [x, y, z]; v.push(...p, u, t); p.forEach((q, c) => { lo[c] = Math.min(lo[c], q); hi[c] = Math.max(hi[c], q); }); } if (i) { const q = n0 + v.length / 5 - 4; ix.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } });
  const V = new Float32Array(m.v.length + v.length), I = new Uint32Array(m.index.length + ix.length), box: number[] = []; V.set(m.v); V.set(v, m.v.length); I.set(m.index); I.set(ix, m.index.length); for (const x of [lo[0], hi[0]]) for (const y of [lo[1], hi[1]]) for (const z of [lo[2], hi[2]]) box.push(x, y, z);
  return { v: V, index: I, blocks: [...m.blocks, { start: m.index.length, n: ix.length, box }], tris: m.tris };
}
// Whether any of a sector can be in view: its eight corners are not all beyond one side of the picture. m: projection times view.
export function sectorSeen(m: ArrayLike<number>, { box: b }: { box: number[] }) { let out = 31; for (let c = 0; c < 24 && out; c += 3) { const x = b[c], y = b[c + 1], z = b[c + 2], X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13], W = m[3] * x + m[7] * y + m[11] * z + m[15]; out &= +(X < -W) | +(X > W) << 1 | +(Y < -W) << 2 | +(Y > W) << 3 | +(W < 0) << 4; } return !out; }
