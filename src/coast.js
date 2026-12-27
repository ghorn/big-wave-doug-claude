// The land behind each break, out to where it leaves the horizon: real heights and real ground colours, baked by tools/coast.py. See docs/COAST.md.
// One grid per break, laid out in rings round the break: columns are compass directions, rows are distances that grow outward, so detail falls off with distance.
// This file turns it into a mesh, joins that to the drawn seafloor map (src/ground.js) and answers heights. src/coast.glsl.js draws it. Nothing here needs WebGL.
import { gunzip } from './atlas.js';
export const DROP = 1 / (2 * 7433e3); // earth's curve with ordinary refraction: a point r metres away sits r^2 * DROP lower
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;

// ---- unpacking: a 9/7 wavelet, coarse bands first, high bytes of everything before low bytes ----
const sizes = (h, w, L) => { const s = [[h, w]]; for (let i = 0; i < L; i++) s.push(s[i].map(n => n + 1 >> 1)); return s; };
function unlift(d, W, H, w, axis, t) { // undoes one level along one axis of the top left H x w corner
  const n = axis ? w : H, m = axis ? H : w, e = n + 1 >> 1, o = n >> 1, A = 1.586134342, B = 0.05298011854, G = -0.8829110762, D = -0.4435068522, K = 1.149604398, at = axis ? (i, c) => c * W + i : (i, c) => i * W + c;
  const st = axis ? 1 : W, sc = axis ? W : 1; for (let c0 = 0; c0 < m; c0 += 32) { const c1 = Math.min(m, c0 + 32), q = c1 - c0; // 32 lines at a time, to stay in cache
    for (let i = 0; i < n; i++) { const k = i < e ? 1 / K : K, r = (i < e ? 2 * i : 2 * (i - e) + 1) * 32; let p = i * st + c0 * sc; for (let c = 0; c < q; c++, p += sc) t[r + c] = d[p] * k; }
    for (const [f, first] of [[D, 0], [G, 1], [B, 0], [A, 1]]) for (let i = first; i < n; i += 2) { const a = (i ? i - 1 : 1) * 32, b = (i < n - 1 ? i + 1 : n - 2) * 32, r = i * 32; for (let c = 0; c < q; c++) t[r + c] += f * (t[a + c] + t[b + c]); }
    for (let i = 0; i < n; i++) { const r = i * 32; let p = i * st + c0 * sc; for (let c = 0; c < q; c++, p += sc) d[p] = t[r + c]; } }
}
function plane(b, at, half, h, w, L, step) { // one plane of coefficients back to values
  const S = sizes(h, w, L), d = new Float32Array(h * w), t = new Float32Array(32 * Math.max(h, w)); let p = at;
  const band = (j0, j1, i0, i1) => { for (let j = j0; j < j1; j++) for (let i = i0, k = j * w + i0; i < i1; i++, k++, p++) { const z = b[p] << 8 | b[p + half]; if (z) d[k] = (z & 1 ? -(z + 1 >> 1) : z >> 1) * step; } };
  band(0, S[L][0], 0, S[L][1]); for (let l = L - 1; l >= 0; l--) { const [H, W] = S[l], [a, c] = S[l + 1]; band(0, a, c, W); band(a, H, 0, c); band(a, H, c, W); }
  for (let l = L - 1; l >= 0; l--) { unlift(d, w, S[l][0], S[l][1], 1, t); unlift(d, w, S[l][0], S[l][1], 0, t); } return d;
}
// Returns { height: metres above the map's zero, colour: rgba bytes, cover: trees and houses near the break, ... }. nap() lets a frame through between the slow parts.
export async function decodeCoast(info, key, buffer, nap = () => {}) {
  const q = info.breaks[key], b = new Uint8Array(buffer), { w, h } = q, n = w * h, W = w + 1 >> 1, H = h + 1 >> 1, m = W * H, half = 2 * n + 2 * m, L = info.levels, cw = q.cover[0]; if (b.length !== 2 * half + 2 * cw * cw) throw new Error('coast size mismatch');
  const height = plane(b, 0, half, h, w, L, q.step[0]), R = Float64Array.from({ length: h }, (_, j) => q.d0 / q.k * (Math.exp(q.k * (q.s0 + (q.s1 - q.s0) * j / (h - 1))) - 1)); for (let j = 0, k = 0; j < h; j++) { const u = q.unit[0] + q.unit[1] * R[j]; for (let i = 0; i < w; i++, k++) height[k] = height[k] * u + q.tide; }
  await nap(); const Y = plane(b, n, half, h, w, L, q.step[1]); await nap(); const O = plane(b, 2 * n, half, H, W, L, q.step[2]), G = plane(b, 2 * n + m, half, H, W, L, q.step[2]), colour = new Uint8Array(n * 4);
  for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) { const a = (j >> 1) * W + (i >> 1), c = a + (i & 1), e = j & 1 ? W : 0, y = Y[k] + q.mean[0], o = (O[a] + O[c] + O[a + e] + O[c + e]) / 4 + q.mean[1], g = (G[a] + G[c] + G[a + e] + G[c + e]) / 4 + q.mean[2], s = y - g / 2; colour[k * 4] = clamp((s + o / 2) * 255 + 0.5, 0, 255); colour[k * 4 + 1] = clamp((y + g / 2) * 255 + 0.5, 0, 255); colour[k * 4 + 2] = clamp((s - o / 2) * 255 + 0.5, 0, 255); colour[k * 4 + 3] = 255; }
  return { ...q, key, max: info.max, height, R, colour, plants: b.slice(2 * half) };
}
let table; export async function loadCoast(key, base = new URL('../data/', import.meta.url), nap = () => new Promise(r => setTimeout(r))) {
  const get = async f => { const r = await fetch(new URL(f, base)); if (!r.ok) throw new Error(`${f}: HTTP ${r.status}`); return r; };
  const [a, b] = await Promise.all([table ||= get('coast.json').then(r => r.json()).catch(e => { table = null; throw e; }), get(`coast-${key}.bin.gz`).then(r => r.arrayBuffer())]); const d = await decodeCoast(a, key, await gunzip(b), nap); await nap(); const see = weights(d); await nap(); errors(d, see); await nap(); return d;
}

export class Coast {
  constructor(data, floor) { this.data = data; this.floor = floor; this.ds = (data.s1 - data.s0) / (data.h - 1); this.key = data.key; }
  // Row and column of a map position, as fractions. Outside the grid the edge goes on.
  row(r) { const d = this.data; return (Math.log(1 + d.k * r / d.d0) / d.k - d.s0) / this.ds; }
  at(X, Z) { const d = this.data, x = X - d.at[0], z = Z - d.at[1], u = clamp((Math.atan2(z, x) - d.a0) / d.da, 0, d.w - 1), v = clamp(this.row(Math.hypot(x, z)), 0, d.h - 1), i = Math.min(u | 0, d.w - 2), j = Math.min(v | 0, d.h - 2), f = u - i, g = v - j, k = j * d.w + i, h = d.height; return (h[k] * (1 - f) + h[k + 1] * f) * (1 - g) + (h[k + d.w] * (1 - f) + h[k + d.w + 1] * f) * g; }
  // Ground above still water in the wave's axes, without the earth's curve. Sea is a few metres below zero: this grid does not know the depth.
  height(x, z) { const F = this.floor; return this.at(F.mapX(x, z), F.mapZ(x, z)) - F.tide; }
  inside(x, z) { const d = this.data, X = this.floor.mapX(x, z) - d.at[0], Z = this.floor.mapZ(x, z) - d.at[1], a = (Math.atan2(Z, X) - d.a0) / d.da, r = Math.hypot(X, Z); return a >= 0 && a <= d.w - 1 && r >= d.R[0] && r <= d.R[d.h - 1]; }
}

// ---- mesh ----
// Right-angled triangles halved until the ground between their corners is off by less than tol, seen as an angle from the break. Neighbours always share whole edges.
// Corner points of the grid carry, in err, the worst error of any triangle that would be lost with them, so one test per point keeps the mesh free of gaps.
// How much an error at each grid point would show, seen from 5 and from 150 m above the break: all of it where a ridge stands against what is behind, little on a slope whose shape the light shows anyway, next to nothing where a hill hides it.
function weights({ w, h, height, R, tide }) {
  const o = new Uint8Array(w * h).fill(8), mark = (i, j, v) => { const k = j * w + i; if (o[k] < v) o[k] = v; };
  for (const eye of [5, 150]) for (let i = 0; i < w; i++) { let m = -9; for (let j = 0; j < h; j++) { const y = height[j * w + i] - tide - R[j] * R[j] * DROP, e = (y - eye) / R[j]; if (e < m - 0.004) continue; mark(i, j, 50); if (e > m) m = e;
    let last = true; for (let n = 1; n < 5 && j + n < h; n++) if ((height[(j + n) * w + i] - tide - eye) / R[j + n] > e + 1e-4) last = false; if (last && y > 1) for (let b = -2; b <= 1; b++) for (let a = -1; a <= 1; a++) if (i + a >= 0 && i + a < w && j + b >= 0 && j + b < h) mark(i + a, j + b, 255); } }
  return o;
}
const WIDE = 32; // no triangle spans more than 2 * WIDE columns
function errors(data, see = weights(data)) {
  if (data.err) return data.err; const { w, h, height, R, tide } = data, err = new Float32Array(w * h), n = h - 1, H = (i, j) => height[j * w + i], own = (i, j, a, b, c, d) => { const p = H(i, j), q = (H(a, b) + H(c, d)) / 2, t = tide - 3; if (p < t && q < t) return 0; const m = Math.abs(p - tide) < 4 && R[j] < 5000 ? 1 : see[j * w + i] / 255; return m * Math.abs(p - q) / R[j]; };
  const up = (k, i, j) => { if (i >= 0 && j >= 0 && i < w && j < h) { const v = err[j * w + i]; if (v > err[k]) err[k] = v; } };
  for (let s = 1; s <= n / 2; s *= 2) {
    for (let j = 0; j < h; j += s) for (let i = (j / s & 1) ? 0 : s; i < w; i += 2 * s) { const k = j * w + i, f = i / s & 1; err[k] = s >= WIDE ? 9 : f ? own(i, j, i - s, j, i + s, j) : own(i, j, i, j - s, i, j + s); if (s > 1) { const t = s / 2; up(k, i - t, j - t); up(k, i + t, j - t); up(k, i - t, j + t); up(k, i + t, j + t); } }
    for (let j = s; j < h; j += 2 * s) for (let i = s; i < w; i += 2 * s) { const k = j * w + i, e = ((i - s) / (2 * s) + (j - s) / (2 * s)) & 1 ? 1 : -1; err[k] = s >= WIDE ? 9 : own(i, j, i - s, j + e * s, i + s, j - e * s); up(k, i - s, j); up(k, i + s, j); up(k, i, j - s); up(k, i, j + s); }
  }
  return data.err = err;
}
function halve(coast, tol) { // triples of grid points
  const { w, h } = coast.data, err = errors(coast.data), n = h - 1, out = [], go = (ax, ay, bx, by, cx, cy) => { const mx = ax + bx >> 1, my = ay + by >> 1; if (Math.abs(ax - cx) + Math.abs(ay - cy) > 1 && err[my * w + mx] > tol) { go(cx, cy, ax, ay, mx, my); go(bx, by, cx, cy, mx, my); } else out.push(ay * w + ax, by * w + bx, cy * w + cx); };
  for (let i = 0; i < (w - 1) / n; i++) { const x = i * n, X = x + n; if (i & 1) { go(x, n, X, 0, X, n); go(X, 0, x, n, x, 0); } else { go(x, 0, X, n, X, 0); go(X, n, x, 0, x, n); } } return out;
}
// The hole in the middle is the seafloor map's own mesh (rect, in map metres, and the points along its edge), so the two meet point for point.
export function coastMesh(coast, tol, near, sectors = 24) {
  const { data: d, floor: F } = coast, { w, h, R, height, at } = d, tide = F.tide, pos = [], uv = [], id = new Map(), cut = new Map(), LOW = tide - 2.5;
  const put = (X, Y, Z, u, v) => { pos.push(X, Y, Z); uv.push(u, v); return pos.length / 3 - 1; }; // map x, height, map z
  const grid = k => { let v = id.get(k); if (v === undefined) { const i = k % w, j = (k - i) / w, a = d.a0 + d.da * i; id.set(k, v = put(at[0] + R[j] * Math.cos(a), height[k], at[1] + R[j] * Math.sin(a), i / (w - 1), j / (h - 1))); } return v; };
  const tris = [], raw = halve(coast, tol), rim = new Map(), [x0, z0, x1, z1] = near ? near.rect : [];
  const uvAt = (X, Z) => [(Math.atan2(Z - at[1], X - at[0]) - d.a0) / d.da / (w - 1), coast.row(Math.hypot(X - at[0], Z - at[1])) / (h - 1)];
  // Points along the hole, by side: 0 x = x0, 1 x = x1 (sorted by z), 2 z = z0, 3 z = z1 (sorted by x)
  const sides = near ? near.sides.map(l => l.map(([X, Y, Z]) => { const k = X + ',' + Z; let v = rim.get(k); if (v === undefined) rim.set(k, v = put(X, Y, Z, ...uvAt(X, Z))); return v; })) : [];
  const val = (v, ax) => pos[v * 3 + ax], snap = (l, ax, t) => { let b = l[0]; for (const v of l) if (Math.abs(val(v, ax) - t) < Math.abs(val(b, ax) - t)) b = v; return b; };
  const cross = (a, b, side) => { if (a > b) [a, b] = [b, a]; const key = a + ',' + b + ',' + side; let v = cut.get(key); if (v !== undefined) return v; const ax = side < 2 ? 0 : 2, o = 2 - ax, L = [x0, x1, z0, z1][side], t = (L - val(a, ax)) / (val(b, ax) - val(a, ax)), q = val(a, o) + t * (val(b, o) - val(a, o)), lo = side < 2 ? z0 : x0, hi = side < 2 ? z1 : x1;
    if (q >= lo - 0.5 && q <= hi + 0.5) v = snap(sides[side], o, q); else { const p = [0, 0, 0]; p[ax] = L; p[o] = q; p[1] = val(a, 1) + t * (val(b, 1) - val(a, 1)); v = put(...p, uv[a * 2] + t * (uv[b * 2] - uv[a * 2]), uv[a * 2 + 1] + t * (uv[b * 2 + 1] - uv[a * 2 + 1])); } cut.set(key, v); return v; };
  const half = (P, side, sign) => { const ax = side < 2 ? 0 : 2, L = [x0, x1, z0, z1][side], o = []; P.forEach((a, i) => { const b = P[(i + 1) % P.length], p = sign * (val(a, ax) - L), q = sign * (val(b, ax) - L); if (p >= 0) o.push(a); if (p > 0 && q < 0 || p < 0 && q > 0) o.push(cross(a, b, side)); }); return o.filter((v, i) => v !== o[(i + 1) % o.length]); };
  const add = (P, side) => { // a piece that may lie against the hole along one side
    if (P.length < 3) return; const ax = side < 2 ? 0 : 2, o = 2 - ax, L = [x0, x1, z0, z1][side], on = v => val(v, ax) === L, Q = []; P.forEach((a, i) => { Q.push(a); const b = P[(i + 1) % P.length]; if (on(a) && on(b)) { const s = val(a, o), t = val(b, o), l = sides[side].filter(v => (val(v, o) - s) * (val(v, o) - t) < 0); if (s > t) l.reverse(); Q.push(...l); } });
    const k = Q.findIndex(v => !on(v)); if (k < 0) return; for (let i = 1; i < Q.length - 1; i++) tris.push(Q[k], Q[(k + i) % Q.length], Q[(k + i + 1) % Q.length]); };
  for (let t = 0; t < raw.length; t += 3) { if (height[raw[t]] < LOW && height[raw[t + 1]] < LOW && height[raw[t + 2]] < LOW) continue; const P = [grid(raw[t]), grid(raw[t + 1]), grid(raw[t + 2])]; if (!near) { tris.push(...P); continue; }
    const X = P.map(v => val(v, 0)), a = Math.min(...X), b = Math.max(...X); if (b <= x0 || a >= x1) { tris.push(...P); continue; }
    add(half(P, 0, -1), 0); add(half(P, 1, 1), 1); const M = a < x0 || b > x1 ? half(half(P, 0, 1), 1, -1) : P; if (M.length > 2) { add(half(M, 2, -1), 2); add(half(M, 3, 1), 3); } }
  // To the wave's axes, lowered for the earth's curve; then into sectors of the compass, nearest first inside each, so that hidden hills are not shaded.
  const n = pos.length / 3, v = new Float32Array(n * 5), c = F.c, s = F.s; for (let i = 0; i < n; i++) { const X = pos[i * 3] - F.ax, Z = pos[i * 3 + 2] - F.az, r = Math.hypot(pos[i * 3] - at[0], pos[i * 3 + 2] - at[1]), fix = near && i >= 0 && near.world.get(pos[i * 3] + ',' + pos[i * 3 + 2]); if (fix) v.set(fix, i * 5); else { v[i * 5] = c * X + s * Z; v[i * 5 + 1] = pos[i * 3 + 1] - tide - r * r * DROP; v[i * 5 + 2] = -s * X + c * Z; } v[i * 5 + 3] = uv[i * 2]; v[i * 5 + 4] = uv[i * 2 + 1]; }
  const bins = Array.from({ length: sectors }, () => []); for (let t = 0; t < tris.length; t += 3) { const [a, b, e] = [tris[t], tris[t + 1], tris[t + 2]]; if (a === b || b === e || a === e) continue; bins[clamp(((uv[a * 2] + uv[b * 2] + uv[e * 2]) / 3 * sectors) | 0, 0, sectors - 1)].push([uv[a * 2 + 1] + uv[b * 2 + 1] + uv[e * 2 + 1], a, b, e]); }
  const index = [], blocks = []; for (const B of bins) { if (!B.length) continue; B.sort((p, q) => p[0] - q[0]); let u0 = 1, u1 = 0, r0 = 1e9, r1 = 0, y0 = 1e9, y1 = -1e9; const start = index.length; for (const [, ...T] of B) for (const k of T) { index.push(k); const r = Math.hypot(pos[k * 3] - at[0], pos[k * 3 + 2] - at[1]), y = v[k * 5 + 1], u = uv[k * 2]; u0 = Math.min(u0, u); u1 = Math.max(u1, u); r0 = Math.min(r0, r); r1 = Math.max(r1, r); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const X = at[0] - F.ax, Z = at[1] - F.az, far = (r1 + 1) / Math.cos((u1 - u0) * (w - 1) * d.da / 2), box = []; for (const u of [u0, u1]) for (const r of [r0 - 1, far]) for (const y of [y0 - 1, y1 + 1]) { const a = d.a0 + u * (w - 1) * d.da - Math.atan2(s, c); box.push(c * X + s * Z + r * Math.cos(a), y, c * Z - s * X + r * Math.sin(a)); } blocks.push({ start, n: index.length - start, box }); }
  return { v, index: new Uint32Array(index), blocks, tris: index.length / 3 };
}
// Whether any of a sector can be in view: its eight corners are not all beyond one side of the picture. m: projection times view.
export function sectorSeen(m, { box: b }) { let out = 31; for (let c = 0; c < 24 && out; c += 3) { const x = b[c], y = b[c + 1], z = b[c + 2], X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13], W = m[3] * x + m[7] * y + m[11] * z + m[15]; out &= (X < -W) | (X > W) << 1 | (Y < -W) << 2 | (Y > W) << 3 | (W < 0) << 4; } return !out; }
