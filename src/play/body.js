// What every character shares: solid shapes and the mesher that turns them into skin, the skeleton, the pose solver, and the drawing.
// Nothing here touches the page or the GPU until Figure is constructed, so the solver and the mesher run in Node for the tests.
// Rest space: metres, x the way the figure faces, y up, z to its right, soles at y = 0. World: metres, +y up.
import { sub, add, scale, dot, cross, norm, mixv } from '../math.js'; import { AIR, WATER, setAir } from './air.js';
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, len = a => Math.hypot(a[0], a[1], a[2]);

// ---------- quaternions [x, y, z, w]
export const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qconj = q => [-q[0], -q[1], -q[2], q[3]], qnorm = q => { const l = Math.hypot(...q); return l > 1e-9 && l < Infinity ? q.map(v => v / l) : [0, 0, 0, 1]; };
export const qrot = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
export const qaxis = (a, r) => { const s = Math.sin(r / 2); return [a[0] * s, a[1] * s, a[2] * s, Math.cos(r / 2)]; };
export function slerp(a, b, t) { let c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1; if (c < 0) { c = -c; s = -1; } if (c > 0.9995) return qnorm(a.map((v, i) => v + (s * b[i] - v) * t)); const o = Math.acos(c), k = Math.sin(o), u = Math.sin((1 - t) * o) / k, v = s * Math.sin(t * o) / k; return a.map((q, i) => q * u + b[i] * v); }
const anyPerp = d => norm(Math.abs(d[1]) < 0.9 ? cross(d, [0, 1, 0]) : cross(d, [1, 0, 0]));
export function qfrom(X, Y, Z) { // columns of a rotation matrix
  const m = X[0], n = Y[1], o = Z[2], t = m + n + o; let s;
  if (t > 0) { s = Math.sqrt(t + 1) * 2; return [(Y[2] - Z[1]) / s, (Z[0] - X[2]) / s, (X[1] - Y[0]) / s, s / 4]; }
  if (m > n && m > o) { s = Math.sqrt(1 + m - n - o) * 2; return [s / 4, (Y[0] + X[1]) / s, (Z[0] + X[2]) / s, (Y[2] - Z[1]) / s]; }
  if (n > o) { s = Math.sqrt(1 + n - m - o) * 2; return [(Y[0] + X[1]) / s, s / 4, (Z[1] + Y[2]) / s, (Z[0] - X[2]) / s]; }
  s = Math.sqrt(1 + o - m - n) * 2; return [(Z[0] + X[2]) / s, (Z[1] + Y[2]) / s, s / 4, (X[1] - Y[0]) / s];
}
// Rotation whose Y is `up` exactly and whose X is as near `fwd` as it can be.
export function facing(fwd, up) { const Y = norm(up); let X = sub(fwd, scale(Y, dot(fwd, Y))); X = len(X) < 1e-5 ? anyPerp(Y) : norm(X); return qfrom(X, Y, cross(X, Y)); }
export function qbetween(a, b) { const c = dot(a, b); if (c < -0.9999) return qaxis(anyPerp(a), Math.PI); const x = cross(a, b); return qnorm([x[0], x[1], x[2], 1 + c]); }

// ---------- solid shapes. Parts are given for the right side (z > 0) and mirrored.
export class Shape {
  constructor(src) { this.groups = src ? [...src.groups] : []; this.g = null; }
  group(c, r) { this.g = { c, r, p: [] }; this.groups.push(this.g); return this; } // parts further from c than r (plus a margin) are skipped
  put(q) { if (!this.g) this.group([0, 0, 0], 1e9); this.g.p.push(q); return this; }
  cone(a, b, ra, rb, k = 0.02, cut = 0) { const d = sub(b, a); return this.put([0, a[0], a[1], a[2], d[0], d[1], d[2], 1 / dot(d, d), ra, rb - ra, k, cut]); }
  ball(c, r, k = 0.02, cut = 0, turn = null) { const R = typeof r === 'number' ? [r, r, r] : r, m = turn ? [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(v => qrot(turn, v)) : null; return this.put([m ? 2 : 1, c[0], c[1], c[2], 1 / R[0], 1 / R[1], 1 / R[2], 0, 0, 0, k, cut, m]); }
  d(X, Y, Z) {
    const z0 = Z < 0 ? -Z : Z; let D = 1e3;
    for (const g of this.groups) {
      if (Math.hypot(X - g.c[0], Y - g.c[1], z0 - g.c[2]) - g.r > Math.max(D, 0) + 0.07 && D < 1e3) continue;
      for (const q of g.p) {
        let x = X - q[1], y = Y - q[2], z = z0 - q[3], e;
        if (q[0] === 0) { let t = (x * q[4] + y * q[5] + z * q[6]) * q[7]; t = t < 0 ? 0 : t > 1 ? 1 : t; x -= q[4] * t; y -= q[5] * t; z -= q[6] * t; e = Math.sqrt(x * x + y * y + z * z) - q[8] - q[9] * t; }
        else { if (q[0] === 2) { const m = q[12], a = x * m[0][0] + y * m[0][1] + z * m[0][2], b = x * m[1][0] + y * m[1][1] + z * m[1][2]; z = x * m[2][0] + y * m[2][1] + z * m[2][2]; x = a; y = b; } x *= q[4]; y *= q[5]; z *= q[6]; const k0 = Math.sqrt(x * x + y * y + z * z); x *= q[4]; y *= q[5]; z *= q[6]; e = k0 < 1e-6 ? -1 / Math.max(q[4], q[5], q[6]) : k0 * (k0 - 1) / Math.sqrt(x * x + y * y + z * z); }
        const k = q[10]; if (q[11]) { e = -e; const h = Math.max(k - Math.abs(D - e), 0) / k; D = Math.max(D, e) + h * h * k * 0.25; } else { const h = Math.max(k - Math.abs(D - e), 0) / k; D = Math.min(D, e) - h * h * k * 0.25; }
      }
    }
    return D;
  }
}
export function gradient(f, x, y, z, e = 0.0015) { const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l, l / (2 * e)]; }
// Grid lines from a to b whose spacing follows step(v).
export function lines(a, b, step) { const o = [a]; let v = a; while (v < b) { v += typeof step === 'number' ? step : step(v); o.push(v); } return o; }

// A closed skin over f = 0 on a grid with any spacing (surface nets), with every corner then moved onto the surface.
export function skin(f, X, Y, Z, relax = 2) {
  const nx = X.length, ny = Y.length, nz = Z.length, V = new Float32Array(nx * ny * nz).fill(NaN), at = (i, j, k) => (k * ny + j) * nx + i, B = 4, live = [];
  for (let k = 0; k < nz - 1; k += B) for (let j = 0; j < ny - 1; j += B) for (let i = 0; i < nx - 1; i += B) {
    const I = Math.min(i + B, nx - 1), J = Math.min(j + B, ny - 1), K = Math.min(k + B, nz - 1), r = Math.hypot(X[I] - X[i], Y[J] - Y[j], Z[K] - Z[k]) / 2, d = f((X[I] + X[i]) / 2, (Y[J] + Y[j]) / 2, (Z[K] + Z[k]) / 2);
    if (Math.abs(d) > r * 1.7) continue; live.push([i, j, k, I, J, K]); for (let c = k; c <= K; c++) for (let b = j; b <= J; b++) for (let a = i; a <= I; a++) { const o = at(a, b, c); if (V[o] !== V[o]) V[o] = f(X[a], Y[b], Z[c]) || 1e-7; }
  }
  const id = new Map(), pos = [], tri = [];
  for (const [i0, j0, k0, I, J, K] of live) for (let k = k0; k < K; k++) for (let j = j0; j < J; j++) for (let i = i0; i < I; i++) {
    let n = 0, x = 0, y = 0, z = 0; const c = []; for (let m = 0; m < 8; m++) c.push(V[at(i + (m & 1), j + (m >> 1 & 1), k + (m >> 2))]);
    for (const [a, b] of EDGES) if (c[a] < 0 !== c[b] < 0) { const t = c[a] / (c[a] - c[b]), g = (m, s) => m >> s & 1, l = s => g(a, s) + (g(b, s) - g(a, s)) * t; x += X[i] + (X[i + 1] - X[i]) * l(0); y += Y[j] + (Y[j + 1] - Y[j]) * l(1); z += Z[k] + (Z[k + 1] - Z[k]) * l(2); n++; }
    if (n) { id.set(at(i, j, k), pos.length / 3); pos.push(x / n, y / n, z / n); }
  }
  const quad = (a, b, c, d, flip) => { const p = [a, b, c, d].map(o => id.get(o)); if (p.some(v => v === undefined)) return; if (flip) p.reverse(); const L = (u, v) => Math.hypot(pos[3 * u] - pos[3 * v], pos[3 * u + 1] - pos[3 * v + 1], pos[3 * u + 2] - pos[3 * v + 2]); L(p[0], p[2]) < L(p[1], p[3]) ? tri.push(p[0], p[1], p[2], p[0], p[2], p[3]) : tri.push(p[0], p[1], p[3], p[1], p[2], p[3]); };
  for (const o of id.keys()) { const i = o % nx, j = Math.floor(o / nx) % ny, k = Math.floor(o / nx / ny), s = V[o] < 0;
    if (j && k && V[at(i + 1, j, k)] < 0 !== s) quad(at(i, j - 1, k - 1), at(i, j, k - 1), o, at(i, j - 1, k), !s); if (i && k && V[at(i, j + 1, k)] < 0 !== s) quad(at(i - 1, j, k - 1), at(i - 1, j, k), o, at(i, j, k - 1), !s); if (i && j && V[at(i, j, k + 1)] < 0 !== s) quad(at(i - 1, j - 1, k), at(i, j - 1, k), o, at(i - 1, j, k), !s); }
  const m = { pos, tri }; for (let r = 0; r <= relax; r++) { if (r) smooth(m, 0.5); settle(m, f); } return m;
}
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
function smooth(m, k) { const { pos: p, tri: t } = m, s = new Float64Array(p.length), n = new Uint16Array(p.length / 3); for (let i = 0; i < t.length; i += 3) for (let a = 0; a < 3; a++) { const u = t[i + a], v = t[i + (a + 1) % 3]; for (let c = 0; c < 3; c++) { s[3 * u + c] += p[3 * v + c]; s[3 * v + c] += p[3 * u + c]; } n[u]++; n[v]++; } for (let i = 0; i < n.length; i++) if (n[i]) for (let c = 0; c < 3; c++) p[3 * i + c] += k * (s[3 * i + c] / n[i] - p[3 * i + c]); }
export function settle(m, f) { const p = m.pos; for (let i = 0; i < p.length; i += 3) for (let r = 0; r < 2; r++) { const d = f(p[i], p[i + 1], p[i + 2]), g = gradient(f, p[i], p[i + 1], p[i + 2]), s = clamp(d / Math.max(g[3], 0.35), -0.01, 0.01); p[i] -= g[0] * s; p[i + 1] -= g[1] * s; p[i + 2] -= g[2] * s; } return m; }
// Keep the part where keep(x, y, z) > 0. The cut runs through triangles, so its edge is smooth.
export function clip(m, keep) {
  const { pos: p, tri: t } = m, v = []; for (let i = 0; i < p.length; i += 3) v.push(keep(p[i], p[i + 1], p[i + 2]) || 1e-9); const pos = [], map = new Map(), tri = [];
  const own = i => { let o = map.get(i); if (o === undefined) { map.set(i, o = pos.length / 3); pos.push(p[3 * i], p[3 * i + 1], p[3 * i + 2]); } return o; };
  const mid = (a, b) => { if (a > b) [a, b] = [b, a]; const key = a + ':' + b; let o = map.get(key); if (o === undefined) { map.set(key, o = pos.length / 3); let q, lo = 0, hi = 1; for (let r = 0; r < 9; r++) { const s = (lo + hi) / 2; q = [0, 1, 2].map(c => p[3 * a + c] + (p[3 * b + c] - p[3 * a + c]) * s); if (keep(...q) > 0 === v[a] > 0) lo = s; else hi = s; } pos.push(...q); } return o; };
  for (let i = 0; i < t.length; i += 3) { const T = [t[i], t[i + 1], t[i + 2]], q = []; for (let a = 0; a < 3; a++) { const A = T[a], B = T[(a + 1) % 3]; if (v[A] > 0) q.push(own(A)); if (v[A] > 0 !== v[B] > 0) q.push(mid(A, B)); } for (let a = 2; a < q.length; a++) tri.push(q[0], q[a - 1], q[a]); }
  return { pos, tri };
}
// Fewer triangles where the surface is flat: joins the ends of short, straight edges until at most `most` are left. Cut edges stay as they are, and no edge grows beyond `long`.
export function thin(m, f, most, long) {
  const p = m.pos, n = p.length / 3, N = new Float32Array(p.length), lock = new Uint8Array(n); let t = m.tri; for (const [a, b] of rim(m)) lock[a] = lock[b] = 1; const normal = i => { const g = gradient(f, p[3 * i], p[3 * i + 1], p[3 * i + 2], 0.002); N[3 * i] = g[0]; N[3 * i + 1] = g[1]; N[3 * i + 2] = g[2]; }; for (let i = 0; i < n; i++) normal(i);
  const area = (a, b, c) => { const ux = p[3 * b] - p[3 * a], uy = p[3 * b + 1] - p[3 * a + 1], uz = p[3 * b + 2] - p[3 * a + 2], vx = p[3 * c] - p[3 * a], vy = p[3 * c + 1] - p[3 * a + 1], vz = p[3 * c + 2] - p[3 * a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; return (x * N[3 * a] + y * N[3 * a + 1] + z * N[3 * a + 2]) / (Math.hypot(ux, uy, uz) * Math.hypot(vx, vy, vz) + 1e-12); };
  for (let pass = 0, tol = long * 0.05; pass < 14 && t.length / 3 > most; pass++, tol *= 1.35) {
    const ring = Array.from({ length: n }, () => []), E = []; for (let i = 0; i < t.length; i += 3) for (let k = 0; k < 3; k++) { ring[t[i + k]].push(i); const a = t[i + k], b = t[i + (k + 1) % 3]; if (a < b && !(lock[a] && lock[b])) { const L = Math.hypot(p[3 * a] - p[3 * b], p[3 * a + 1] - p[3 * b + 1], p[3 * a + 2] - p[3 * b + 2]), c = N[3 * a] * N[3 * b] + N[3 * a + 1] * N[3 * b + 1] + N[3 * a + 2] * N[3 * b + 2], cost = L * (0.06 + 2.2 * Math.sqrt(Math.max(0, 1 - c))); if (cost < tol && L < long * 0.75) E.push([cost, a, b]); } }
    E.sort((a, b) => a[0] - b[0]); const busy = new Uint8Array(n), dead = new Uint8Array(t.length / 3); let left = t.length / 3;
    for (let [, a, b] of E) { if (left <= most) break; if (busy[a] || busy[b]) continue; if (lock[b]) [a, b] = [b, a]; // b goes into a
      const near = new Set(), both = new Set(); for (const i of ring[a]) for (let k = 0; k < 3; k++) near.add(t[i + k]); for (const i of ring[b]) for (let k = 0; k < 3; k++) if (near.has(t[i + k])) both.add(t[i + k]); if (both.size !== 4) continue; // a and b, and the two corners across the edge
      const old = [p[3 * a], p[3 * a + 1], p[3 * a + 2]], was = [N[3 * a], N[3 * a + 1], N[3 * a + 2]], ob = [p[3 * b], p[3 * b + 1], p[3 * b + 2]]; if (!lock[a]) { for (let k = 0; k < 3; k++) p[3 * a + k] = (old[k] + ob[k]) / 2; const o = 3 * a, d = f(p[o], p[o + 1], p[o + 2]); normal(a); for (let k = 0; k < 3; k++) p[o + k] -= clamp(d, -0.004, 0.004) * N[o + k]; } for (let k = 0; k < 3; k++) p[3 * b + k] = p[3 * a + k];
      let ok = true; for (const i of [...ring[a], ...ring[b]]) { const v = [t[i], t[i + 1], t[i + 2]]; if (v.includes(a) && v.includes(b)) continue; if (area(...v) < 0.22 || v.some(c => c !== a && c !== b && Math.hypot(p[3 * c] - p[3 * a], p[3 * c + 1] - p[3 * a + 1], p[3 * c + 2] - p[3 * a + 2]) > long)) { ok = false; break; } }
      if (!ok) { for (let k = 0; k < 3; k++) { p[3 * a + k] = old[k]; N[3 * a + k] = was[k]; p[3 * b + k] = ob[k]; } continue; } for (const i of [...ring[a], ...ring[b]]) for (let k = 0; k < 3; k++) busy[t[i + k]] = 1; for (const i of ring[b]) { const v = [t[i], t[i + 1], t[i + 2]]; if (v.includes(a)) { if (!dead[i / 3]) { dead[i / 3] = 1; left--; } } else for (let k = 0; k < 3; k++) if (t[i + k] === b) t[i + k] = a; } }
    t = t.filter((_, i) => !dead[Math.floor(i / 3)]);
  }
  const map = new Int32Array(n).fill(-1), pos = []; t = t.map(i => { if (map[i] < 0) { map[i] = pos.length / 3; pos.push(p[3 * i], p[3 * i + 1], p[3 * i + 2]); } return map[i]; }); m.pos = pos; m.tri = t; return settle(m, f);
}
// Edges used by one triangle only, as [from, to] in the winding of that triangle.
export function rim(m) { const s = new Map(), t = m.tri; for (let i = 0; i < t.length; i += 3) for (let a = 0; a < 3; a++) { const u = t[i + a], v = t[i + (a + 1) % 3]; if (s.has(v + ':' + u)) s.delete(v + ':' + u); else s.set(u + ':' + v, [u, v]); } return [...s.values()]; }

// ---------- skeleton
export const BONES = ['pelvis', 'waist', 'chest', 'neck', 'head', 'jaw', 'clavR', 'clavL', ...['R', 'L'].flatMap(s => ['up', 'upx', 'fore', 'forex', 'hand', 'fing', 'tip', 'thumb', 'thigh', 'thighx', 'shin', 'foot', 'toe'].map(b => b + s))];
export const BI = Object.fromEntries(BONES.map((b, i) => [b, i]));
const flip = p => [p[0], p[1], -p[2]];
// A skeleton from its joints. Everything is for the right side; the left is its mirror image.
export function makeRig(o) {
  const J = { hip: [0, 0.93, 0.095], knee: [0.012, 0.51, 0.118], ankle: [-0.02, 0.088, 0.135], sole: [0.045, 0, 0.144], ball: [0.115, 0.022, 0.152], waist: [-0.015, 1.02, 0], chest: [-0.02, 1.17, 0], neck: [-0.022, 1.475, 0], head: [-0.002, 1.562, 0], jaw: [0.012, 1.60, 0], clav: [0.0, 1.43, 0.03], shoulder: [-0.012, 1.42, 0.186], elbow: [-0.018, 1.201, 0.380], wrist: [0.018, 1.028, 0.562], knuckle: [0.034, 0.955, 0.630], bend: [0.040, 0.921, 0.655], ...o };
  const hd = norm(sub(J.knuckle, J.wrist)), hf = norm(sub([1, 0, 0], scale(hd, hd[0]))), hn = norm(cross(hf, hd)); J.thumb ||= add(J.wrist, add(scale(hd, 0.030), add(scale(hf, 0.032), scale(hn, 0.010)))); const thumb = { rest: norm(add(scale(hd, 0.72), add(scale(hf, 0.62), scale(hn, 0.22)))), shut: norm(add(scale(hd, 0.62), add(scale(hf, -0.12), scale(hn, 0.80)))), grip: add(J.wrist, add(scale(hd, 0.085), scale(hn, 0.028))) };
  const L = { thigh: len(sub(J.knee, J.hip)), shin: len(sub(J.ankle, J.knee)), up: len(sub(J.elbow, J.shoulder)), fore: len(sub(J.wrist, J.elbow)) }, hips = [J.hip[0], J.hip[1], 0];
  const rest = {}, side = (n, f, u) => { rest[n + 'R'] = facing(f, u); rest[n + 'L'] = facing(flip(f), flip(u)); };
  side('thigh', [1, 0, 0], sub(J.hip, J.knee)); side('shin', [1, 0, 0], sub(J.knee, J.ankle)); side('up', [1, 0, 0], sub(J.shoulder, J.elbow)); side('fore', [1, 0, 0], sub(J.elbow, J.wrist)); // x: the way the joint folds toward (elbow) or points (knee)
  const org = {}, both = (n, p) => { org[n + 'R'] = p; org[n + 'L'] = flip(p); }; Object.assign(org, { pelvis: hips, waist: J.waist, chest: J.chest, neck: J.neck, head: J.head, jaw: J.jaw });
  both('clav', J.clav); for (const n of ['up', 'upx']) both(n, J.shoulder); for (const n of ['fore', 'forex']) both(n, J.elbow); both('hand', J.wrist); both('fing', J.knuckle); both('tip', J.bend); both('thumb', J.thumb); for (const n of ['thigh', 'thighx']) both(n, J.hip); both('shin', J.knee); both('foot', J.ankle); both('toe', J.ball);
  return { J, L, hips, rest, thumb, dir: hd, org: BONES.map(b => org[b]), foot: sub(J.ankle, J.sole) };
}
// Which bones carry a point of the rest body: up to four [bone, share]. Smooth in space, so skin and the clothes over it move together.
export function weigh(rig, x, y, z, part = '') {
  const J = rig.J, S = z < 0 ? 'L' : 'R', Z = Math.abs(z), p = [x, y, Z], w = {}, put = (b, v) => { if (v > 0.004) w[b] = (w[b] || 0) + v; };
  if (part === 'head') return [[BI.head, 1]]; if (part === 'chest') return [[BI.chest, 1]];
  const da = norm(sub(J.elbow, J.shoulder)), r = sub(p, J.shoulder), a = dot(r, da), off = len(sub(r, scale(da, a)));
  let arm = part === 'arm' ? 1 : y < J.hip[1] - 0.15 && Z < 0.35 ? 0 : ss(-0.035, 0.075, a) * (1 - ss(0.085, 0.135, off)); if (Z > 0.34) arm = 1;
  if (arm > 0) { const df = norm(sub(J.wrist, J.elbow)), e = dot(sub(p, J.elbow), norm(add(da, df))), f = ss(-0.045, 0.045, e), t = dot(sub(p, J.elbow), df) / rig.L.fore, h = ss(0.93, 1.06, t), up = arm * (1 - f), q = ss(0.1, 0.75, a / rig.L.up), fx = ss(0.35, 0.92, t);
    put('up' + S, up * (1 - q)); put('upx' + S, up * q); put('fore' + S, arm * f * (1 - h) * (1 - fx)); put('forex' + S, arm * f * (1 - h) * fx);
    if (h > 0) { const dh = norm(sub(J.knuckle, J.wrist)), u = dot(sub(p, J.knuckle), dh), thumb = part === 'thumb', g = thumb ? 0 : ss(-0.012, 0.012, u), v = dot(sub(p, J.bend), dh), k = ss(-0.009, 0.009, v); const tb = thumb ? ss(0, 0.022, dot(sub(p, J.thumb), rig.thumb.rest)) : 0; put('thumb' + S, arm * f * h * tb); put('hand' + S, arm * f * h * (1 - g) * (1 - tb)); put('fing' + S, arm * f * h * g * (1 - k)); put('tip' + S, arm * f * h * g * k); } }
  const b = 1 - arm; if (b > 0) {
    const lo = J.hip[1] + 0.035 - 0.9 * clamp(-x, -0.03, 0.09), leg = 1 - ss(lo - 0.15, lo, y), t = b * (1 - leg), l = b * leg;
    if (t > 0) { const c1 = ss(J.waist[1] - 0.05, J.waist[1] + 0.055, y), c2 = ss(J.chest[1] - 0.055, J.chest[1] + 0.085, y), n1 = ss(J.neck[1] - 0.035, J.neck[1] + 0.035, y + 0.25 * x) * (1 - ss(0.075, 0.12, Z)), n2 = ss(J.head[1] - 0.04, J.head[1] + 0.03, y + 0.9 * Math.max(0, x)), cl = ss(0.05, 0.15, Z) * ss(J.clav[1] - 0.14, J.clav[1] - 0.01, y) * 0.8 * (1 - n1);
      put('pelvis', t * (1 - c1)); put('waist', t * c1 * (1 - c2)); put('chest', t * c2 * (1 - n1) * (1 - cl)); put('clav' + S, t * c2 * cl); put('neck', t * c2 * n1 * (1 - n2)); put('head', t * c2 * n1 * n2); }
    if (l > 0) { const k = 1 - ss(J.knee[1] - 0.055, J.knee[1] + 0.05, y), f = 1 - ss(J.ankle[1] - 0.012, J.ankle[1] + 0.05, y - 0.35 * Math.max(0, x - J.ankle[0])), toe = f * ss(J.ball[0] - 0.012, J.ball[0] + 0.018, x), q = 1 - ss(J.knee[1] + 0.08, J.hip[1] - 0.05, y), s = 0.5 + 0.5 * ss(0, 0.03, Z), O = S === 'R' ? 'L' : 'R';
      for (const [T, m] of [[S, s], [O, 1 - s]]) { const v = l * m * (1 - k); put('thigh' + T, v * (1 - q)); put('thighx' + T, v * q); } put('shin' + S, l * k * (1 - f)); put('foot' + S, l * k * (f - toe)); put('toe' + S, l * k * toe); }
  }
  let o = Object.entries(w).sort((p, q) => q[1] - p[1]).slice(0, 4); const sum = o.reduce((s, e) => s + e[1], 0) || 1; return o.map(([n, v]) => [BI[n], v / sum]);
}

// ---------- pose
const finite = (v, d) => Array.isArray(v) || ArrayBuffer.isView(v) ? d.map((e, i) => Number.isFinite(v[i]) && Math.abs(v[i]) < 1e7 ? v[i] : e) : d, num = (v, d) => Number.isFinite(v) ? v : d;
const wave = (t, f, p = 0) => Math.sin(t * f + p) * 0.6 + Math.sin(t * f * 1.73 + 2.1 * p + 1) * 0.4; // slow, never quite repeating
// First half: what the few given points ask of the trunk, feet and hands. All of it can be blended between two modes.
// A rider's own bearing, laid over what the game asks; the feet stay where they are put. tall: how much of the stoop is taken back, back: chest thrown out, out, high, fwd: hands further from the body, up, ahead (m), knees: turned out, low: hips lower (m), lie: hips higher when lying on a belly (m), pace: of his swaying, chin: up.
export const WAY = { tall: 0, back: 0, out: 0, high: 0, fwd: 0, knees: 0, low: 0, lie: 0.035, pace: 1, chin: 0 };
const rise = (y, mode) => mode === 'prone' ? y.lie : mode === 'stand' || mode === 'tow' ? -y.low : 0;
// pose.style, for standing: 'tube' (low, back hand to the wall; backside, the front hand, with the back one on the rail), 'trim' (tall and easy), 'cheer' (both arms up). pose.touch: the place on the water his hand goes to in the tube, from air.hand(); without one it reaches uphill.
const mix1 = (a, b, f) => a + (b - a) * f;
export const STYLES = ['tube', 'trim', 'cheer'];
// pose.look: -1 to 1, where the player steers, + to the right of a rider looking along the board. Eyes, head and shoulders turn there at once; hips, feet and the place of everything stay. On the rope the shoulders stay too. In radians at full look, and the time constant (s) of two smoothings one after the other: nine tenths after 0.1 s, starting and ending gently.
export const LOOK = { head: 0.60, chest: 0.24, eyes: 0.30, quick: 0.025 };
export function aim(rig, pose, stance = 1) {
  const y0 = { ...WAY, ...rig.way }, mode = pose.mode || 'stand', q0 = qnorm(finite(pose.q, [0, 0, 0, 1])), hips = add(finite(pose.hips, [0, 0.9, 0]), scale(qrot(q0, [0, 1, 0]), num(pose.rise, rise(y0, mode)))), q = qnorm(finite(pose.q, [0, 0, 0, 1])), t = num(pose.t, 0), eff = clamp(num(pose.effort, 0), 0, 1), cr = clamp(num(pose.crouch, 0.3), 0, 1), tw = clamp(num(pose.twist, 0), -1.4, 1.4), s = stance < 0 ? -1 : 1;
  const X = qrot(q, [1, 0, 0]), Y = qrot(q, [0, 1, 0]), Z = qrot(q, [0, 0, 1]), F = scale(Z, s), front = s > 0 ? 'L' : 'R', rear = s > 0 ? 'R' : 'L', at = (o, x, y, z) => add(o, add(scale(X, x), add(scale(Y, y), scale(Z, z)))), yaw = a => add(scale(F, Math.cos(a)), scale(X, Math.sin(a))); // yaw 0: across the board, pi/2: to the nose
  const A = { hips, t, eff, R: {}, L: {} }, foot = [0, 1].map(i => pose.feet && pose.feet[i] ? finite(pose.feet[i], hips) : null), hand = [0, 1].map(i => pose.hands && pose.hands[i] ? finite(pose.hands[i], hips) : null), breath = Math.sin(t * 1.5) * (0.012 + 0.012 * eff);
  for (const i of [0, 1]) A[i ? rear : front].set = !!foot[i];
  const legs = (i, o) => Object.assign(A[i ? rear : front], o), arms = (i, o) => Object.assign(A[i ? rear : front], o);
  if (mode === 'stand' || mode === 'tow' || mode === 'fallen') {
    const fall = mode === 'fallen', tow = mode === 'tow', [tu, tr, ch] = STYLES.map(k => fall || tow ? 0 : clamp(num(pose.styles ? pose.styles[k] : +(pose.style === k), 0), 0, 1)), up = fall ? Y : norm(Y[1] < 0.05 ? Y : mixv([0, 1, 0], Y, 0.62)), mid = foot[0] && foot[1] ? mixv(foot[0], foot[1], 0.5) : at(hips, 0, -0.8, 0);
    const e = sub(hips, mid), off = sub(e, scale(up, dot(e, up))), fold = fall ? 0.35 + 0.35 * cr + 0.2 * wave(t, 3.1) : (tow ? 0.05 + 0.35 * cr : 0.13 + 0.72 * cr) * (1 - y0.tall) * (1 - 0.6 * tr - 0.75 * ch) - y0.back + 0.20 * tu - 0.10 * ch, yp = (tow ? 0.75 : 0.5) + 0.35 * tw, yc = (tow ? 1.42 + 0.3 * tw : 0.82 + tw + 0.22 * tu + 0.18 * tr + 0.15 * ch) - (fall || tow ? 0 : s * LOOK.chest * clamp(num(pose.look, 0), -1, 1) * (1 - tu)), fp = yaw(yp), fc = yaw(yc);
    let nose = tow ? -0.10 : 0.05 + 0.13 * cr, wall = 0; const uphill = pose.wall ? pose.wall.up : sub([0, 1, 0], scale(Y, Y[1])), behind = tu > 0 && len(uphill) > 0.12 && dot(norm(uphill), F) < -0.15, bh = pose.wall ? pose.wall.behind : +behind, near = pose.wall ? pose.wall.near : 1, reachTo = tu > 0 && !hand[0] && !hand[1] && (pose.wall ? near > 0 : pose.touch) ? pose.wall ? add(hips, pose.wall.to) : finite(pose.touch, hips) : null, /* with the wall at his back the front hand trails in it and the back one holds the far rail */ toWall = reachTo ? norm(sub(sub(reachTo, hips), scale(up, dot(sub(reachTo, hips), up)))) : F; const bal = fall ? [0, 0, 0] : scale(off, -1.05 / Math.max(1, len(off) / 0.32)), sway = fall ? 0 : 0.018, w = add(scale(X, sway * wave(t, 0.9 * y0.pace)), scale(F, sway * wave(t, 1.13 * y0.pace, 2)));
    const tilt = (k, f) => norm(add(up, add(scale(f, Math.tan(Math.min(1.1, fold * k))), add(scale(bal, k), add(add(scale(X, nose * k), scale(toWall, wall * k)), w))))); // the trunk leans back over the feet when the hips are out to one side
    const trunk = () => { A.pelvis = facing(fp, tilt(0.5, fp)); A.chest = facing(fc, tilt(1.12, fc)); }; trunk();
    if (reachTo) { const J = rig.J, short = () => len(sub(reachTo, add(add(hips, qrot(A.pelvis, sub(J.waist, rig.hips))), add(qrot(slerp(A.pelvis, A.chest, 0.5), sub(J.chest, J.waist)), qrot(A.chest, sub([J.shoulder[0], J.shoulder[1], (rear === 'R' ? 1 : -1) * (1 - 2 * bh) * J.shoulder[2]], J.chest)))))) - (rig.L.up + rig.L.fore) * 0.95; if (short() > 0) { let lo = 0, hi = 0.8; for (let i = 0; i < 8; i++) { wall = (lo + hi) / 2; trunk(); if (short() > 0) lo = wall; else hi = wall; } wall = hi * tu * near; trunk(); } } // he leans in until his arm is long enough
    if (tow && hand[0] && hand[1]) { if (dot(sub(hand[0], hand[1]), F) > 0) hand.reverse(); for (const i of [0, 1]) { A[i ? rear : front].grip = hand[i]; hand[i] = add(hand[i], add(scale(norm(sub(hand[i], add(hips, scale(up, 0.45)))), -0.085), scale(up, 0.028))); } // arms never cross; the bar lies in the palm, a little beyond the wrist; whoever holds a handle further away leans toward it
      const J = rig.J, short = () => { const p = add(add(hips, qrot(A.pelvis, sub(J.waist, rig.hips))), qrot(slerp(A.pelvis, A.chest, 0.5), sub(J.chest, J.waist))), sh = z => add(p, qrot(A.chest, sub([J.shoulder[0], J.shoulder[1], z * J.shoulder[2]], J.chest))); return Math.max(len(sub(hand[0], sh(-s))), len(sub(hand[1], sh(s)))) - (rig.L.up + rig.L.fore) * 0.91; };
      if (short() > 0) { let lo = nose, hi = 0.75; for (let i = 0; i < 9; i++) { nose = (lo + hi) / 2; trunk(); if (short() > 0) lo = nose; else hi = nose; } } } if (breath) A.chest = qmul(A.chest, qaxis([0, 0, 1], breath));
    const sink = clamp(1 - dot(e, up) / 0.86, 0, 1);
    for (const i of [0, 1]) { const y = i ? 0.06 : 0.55, d = yaw(y), k = i ? 0.42 : 0.12, S = i ? rear : front; legs(i, { foot: foot[i], footQ: facing(d, Y), knee: norm(add(d, add(scale(X, k * (i ? 1 : 0.4) + (i ? -1 : 1) * y0.knees), scale(Y, 0.12)))), flex: 0 });
      if (!foot[i]) legs(i, { foot: at(hips, (i ? -0.25 : 0.25) + (fall ? 0.12 * wave(t, 4.1, i * 2) : 0), -0.72 + (fall ? 0.14 * wave(t, 3.7, i * 3) : 0), 0.1 * s), footQ: facing(d, norm(add(Y, scale(d, 0.5)))) }); }
    const lean = clamp(dot([0, 1, 0], F), -0.8, 0.8), lift = clamp(num(pose.arms, 0), 0, 1.4), busy = 0.35 + 0.65 * eff + Math.abs(lean) * 0.6; // hands higher when the board is on its rail
    if (tow) { const g = add(add(hips, scale(up, 0.42)), scale(X, 0.50)); for (const i of [0, 1]) arms(i, { hand: hand[i] || add(g, scale(F, i ? 0.055 : -0.055)), elbow: norm(add(scale(up, -1), scale(F, i ? 0.7 : -0.7))), palm: scale(up, -1), curl: 1 }); }
    else { const cq = A.chest, loc = (x, y, z) => add(hips, add(qrot(A.pelvis, [0, 0.1, 0]), qrot(cq, [x, y, z]))), sg = i => (i ? rear : front) === 'R' ? 1 : -1, n = (i, f) => 0.022 * wave(t, (1.1 + f) * y0.pace, i * 2 + f);
      const T = fall ? [[0.22, 0.52, 0.52], [0.05, 0.62, 0.50]] : [[0.30 + 0.05 * cr + y0.fwd, 0.16 + 0.16 * busy + 0.34 * lift + y0.high, 0.42 + 0.05 * busy - 0.04 * lift + y0.out], [0.12 + y0.fwd, 0.13 + 0.26 * busy + 0.36 * lift + y0.high, 0.50 - 0.05 * lift + y0.out]];
      const to = (i, v, k) => { if (k > 0) T[i] = mixv(T[i], v, k); }; to(0, [0.20, 0.20, 0.55], tu); to(0, [0.20, 0.02, 0.36], tr); to(1, [0.06, -0.02, 0.40], tr); to(0, [0.07, 0.86 + y0.high * 0.2, 0.36], ch); to(1, [0.02, 0.86 + y0.high * 0.2, 0.38], ch);
      if (tu > 0 && !hand[0] && !hand[1]) { const l = len(uphill), W = norm(add(uphill, scale(F, -Math.max(0.001, 0.12 - l)))), own = i => loc(T[i][0], T[i][1], sg(i) * T[i][2]), idle = add(hips, add(scale(W, 0.62), add(scale(X, -0.22 + 0.44 * bh), scale(up, 0.30)))), to = reachTo ? mixv(idle, reachTo, near) : idle; hand[1] = mixv(own(1), mixv(to, add(mid, add(scale(F, 0.25), add(scale(X, 0.04), scale(Y, 0.05)))), bh), tu); if (bh > 0) hand[0] = mixv(own(0), to, tu * bh); } // uphill: against the way the board leans off the level
      for (const i of [0, 1]) { const [a, b, c] = T[i], k = fall ? 0.13 : 1; arms(i, { hand: hand[i] || loc(a + (fall ? k * wave(t, 5.3, i) : n(i, 0)), b + (fall ? k * wave(t, 4.7, i + 4) : n(i, 0.2) - (i ? -1 : 1) * 0.12 * lean), sg(i) * (c + n(i, 0.5))), elbow: norm(add(qrot(cq, [-0.55, -0.75, sg(i) * 0.35]), [0, 0, 0])), palm: qrot(cq, [0.18 + 1.1 * lift, -1 + 0.8 * lift, -sg(i) * 0.1]), curl: mix1(0.18 + 0.12 * n(i, 1), 0.55, hand[i] ? tu > 0 && pose.style !== undefined || pose.styles ? (i ? bh * tu : 0) : 1 : 0) + (0.75 - 0.18) * ch }); } }
    if (fall && pose.limbs) { const l = pose.limbs, v = (p, d) => finite(p, d), side = i => (i ? rear : front) === 'R' ? 1 : -1; A.pelvis = q; A.chest = qmul(q, qmul(qaxis([0, 1, 0], -s * num(l.twist, 0)), qaxis([0, 0, 1], -clamp(num(l.fold, 0.3), -0.7, 1.3)))); A.shrug = num(l.shrug, 0);
      for (const i of [0, 1]) { const S = i ? rear : front, g = side(i), h = v(l.hand && l.hand[i], [0.25, 0.4, 0.5]), f = v(l.foot && l.foot[i], [0.1, -0.75, 0.15]), sh = add(hips, add(qrot(q, [-0.015, 0.09, 0]), qrot(A.chest, [0, 0.38, g * 0.186]))); arms(i, { hand: hand[i] || add(sh, qrot(A.chest, [h[0], h[1], g * h[2]])), elbow: qrot(A.chest, norm([-0.7, -0.5, g * 0.5])), palm: qrot(A.chest, norm(v(Array.isArray(l.palm && l.palm[0]) ? l.palm[i] : l.palm, [0.5, -1, 0]))), curl: num(l.curl, 0.15) });
        legs(i, { foot: add(hips, qrot(q, [f[0], f[1], g * f[2]])), footQ: qmul(q, qaxis([0, 0, 1], num(l.toes, -0.5))), knee: qrot(q, norm([1, 0.15, g * 0.25])), set: false }); } } // l.hand: from the shoulder, l.foot: from the hips; x the way he faces, y to his head, z outward; the front one first
    A.gaze = fall ? qrot(A.chest, pose.limbs && pose.limbs.look || [1, 0.1, 0]) : norm(add(X, add(scale(up, -0.10 - 0.1 * cr + 0.14 * tr + 0.30 * ch), scale(F, 0.12))));
  } else {
    const kneel = mode === 'kneel', swim = mode === 'swim', w = t * 4.4, kick = swim ? 1 : 0;
    if (kneel) { const up = norm(mixv([0, 1, 0], Y, 0.7)), f = 0.35 + 0.6 * cr; A.pelvis = facing(X, norm(add(up, scale(X, 0.35 * f)))); A.chest = facing(X, norm(add(up, scale(X, Math.tan(Math.min(f, 1)))))); }
    else { const roll = 0.16 * eff * Math.sin(w), side = norm(add(Y, scale(Z, roll))), arch = swim ? 0.10 : 0.30 + 0.05 * Math.sin(t * 1.5); A.pelvis = facing(scale(side, -1), norm(add(X, scale(Y, 0.03)))); A.chest = facing(scale(side, -1), norm(add(X, scale(Y, arch)))); }
    for (const i of [0, 1]) { const S = i ? rear : front, g = S === 'R' ? 1 : -1, W = (g > 0 ? 0 : Math.PI) - w; // forward above the water, back below it
      if (kneel) legs(i, { foot: foot[i] || at(hips, -0.36, -0.36, g * 0.12), footQ: facing(norm(sub(scale(X, -1), scale(Y, 0.25))), norm(sub(scale(X, 0.25), Y))), knee: norm(add(X, scale(Y, -0.35))), flex: 1 });
      else { const f = foot[i] || at(hips, -0.88, 0.03 + kick * 0.11 * Math.sin(3 * W), g * 0.10); legs(i, { foot: f, footQ: facing(norm(sub(scale(X, -1), scale(Y, 0.3))), norm(sub(scale(X, 0.3), Y))), knee: norm(add(scale(Y, -1), scale(Z, g * 0.15))), flex: 1 }); }
      // Crawl stroke: reach, pull below the board's rail, lift the elbow and swing forward. Without effort the hands rest under the shoulders.
      const c = Math.cos(W), n = Math.sin(W), stroke = at(hips, 0.52 + 0.46 * c, 0.10 + (n > 0 ? 0.25 : 0.34) * n, g * (0.34 + (n > 0 ? 0.06 : 0.06) * n)), calm = kneel ? at(hips, 0.36, -0.12, g * 0.2) : at(hips, 0.42, -0.06, g * 0.27), k = kneel ? 0.0 : ss(0.02, 0.3, swim ? Math.max(eff, 0.35) : eff);
      arms(i, { hand: hand[i] || mixv(calm, stroke, k), elbow: norm(add(scale(Y, 0.3), add(scale(Z, g * 0.9), scale(X, -0.6)))), palm: norm(add(scale(Y, -1), scale(X, -0.6 * k * Math.max(0, -n)))), curl: hand[i] ? 0.4 : 0.12 }); }
    A.gaze = norm(add(X, scale(Y, kneel ? -0.1 : 0.12)));
  }
  if (pose.bar && mode !== 'tow') { const b = norm(finite(pose.bar, [1, 0, 0])); for (const i of [0, 1]) if (hand[i]) Object.assign(A[i ? rear : front], { grip: hand[i], hand: add(hand[i], scale(norm(sub(hand[i], at(hips, 0, 0.45, 0))), -0.085)), bar: b, over: norm(sub(F, Y)), elbow: norm(add(scale(Y, -1), add(scale(X, i ? -0.35 : 0.35), scale(F, -0.25)))), curl: 0.95 }); } // pose.bar: which way the bar runs that both hands hold
  if (mode !== 'fallen' && mode !== 'swim') { const f = foot.filter(Boolean).map(p => dot(p, Y)); A.deck = { Y, h: f.length ? f.reduce((p, v) => p + v, 0) / f.length - (mode === 'prone' ? 0.07 : mode === 'kneel' ? 0.05 : 0) : dot(finite(pose.hips, hips), Y) - (mode === 'prone' ? 0.13 : mode === 'kneel' ? 0.42 : 0.8) }; } // where the board is, so that no knee or toe goes through it on the way
  A.gaze = norm(add(A.gaze, scale(mode === 'fallen' ? qrot(A.chest, [0, 1, 0]) : Y, num(pose.chin, 0) + y0.chin)));
  A.up = mode === 'prone' || mode === 'swim' || mode === 'kneel' ? Y : norm(mixv([0, 1, 0], qrot(A.chest, [0, 1, 0]), 0.45)); A.look = pose.head ? finite(pose.head, add(hips, scale(X, 5))) : null; A.shrug = 0.05 * eff + 0.6 * breath; A.turn = mode === 'fallen' ? 0 : LOOK.head * clamp(num(pose.look, 0), -1, 1); return A;
}
export function blend(a, b, s) { // from aim a to aim b
  const d = (p, q) => { const m = mixv(p, q, s); return len(m) < 1e-3 ? q : norm(m); }, o = { ...b, hips: b.hips, pelvis: slerp(a.pelvis, b.pelvis, s), chest: slerp(a.chest, b.chest, s), gaze: d(a.gaze, b.gaze), up: d(a.up, b.up) };
  const turn = (h, H, Q) => h && qrot(o.chest, qrot(qconj(Q), sub(h, H))), arm = (p, q, g) => { const x = turn(p.hand, a.hips, a.chest), y = turn(q.hand, b.hips, b.chest); if (!x || !y) return q.hand; let m = mixv(x, y, s); const far = len(x) + (len(y) - len(x)) * s, l = len(m); if (l > 1e-3) m = scale(m, 1 + (far / l - 1) * 0.8); return add(o.hips, add(m, qrot(o.chest, [0.10 * 4 * s * (1 - s), 0, g * 0.20 * 4 * s * (1 - s)]))); }; // hands swing with the trunk, round it and not through it
  if (a.deck && b.deck) o.over = { ...b.deck, h: b.deck.h - 0.10 * (1 - ss(0, 0.14, Math.min(s, 1 - s))) };
  for (const S of ['R', 'L']) { const p = a[S], q = b[S]; const stay = p.flex === 0 && q.flex === 0 && p.set && q.set; o[S] = { set: q.set, foot: stay ? q.foot : add(o.hips, mixv(sub(p.foot, a.hips), sub(q.foot, b.hips), s)), footQ: slerp(p.footQ, q.footQ, s), knee: d(p.knee, q.knee), flex: p.flex + (q.flex - p.flex) * s, hand: arm(p, q, S === 'R' ? 1 : -1), grip: q.grip && (!p.grip || s > 0.5) ? q.grip : p.grip, bar: q.bar || p.bar, over: q.over || p.over, round: q.bar ? p.bar ? 1 : s : 1 - s, hold: q.grip ? p.grip ? ss(0.1, 0.5, Math.abs(s - 0.5)) : s : 1 - s, /* from one handle to another: let go, then take hold */ elbow: d(turn(p.elbow, [0, 0, 0], a.chest), turn(q.elbow, [0, 0, 0], b.chest)), palm: d(p.palm, q.palm), curl: p.curl + (q.curl - p.curl) * s }; } return o;
}
// Two bones from A toward T with the joint out along `pole`. Lengths never change; a point out of reach is approached as far as the limb goes.
// was, most: the side the joint was on before, and how far it may swing round the limb since (radians), so that it never flips over.
export function bend(A, T, l1, l2, pole, fold = 0.42, straight = 0.9985, was = null, most = 0) {
  let d = sub(T, A), D = len(d), u = D > 1e-6 ? scale(d, 1 / D) : scale(pole, -1); D = clamp(D, Math.sqrt(l1 * l1 + l2 * l2 - 2 * l1 * l2 * Math.cos(fold)), (l1 + l2) * straight); let p = sub(pole, scale(u, dot(pole, u))); p = len(p) < 1e-4 ? anyPerp(u) : norm(p); if (was) { const b = sub(was, scale(u, dot(was, u))); if (len(b) > 0.05) { const c = norm(b), a = Math.atan2(dot(cross(c, p), u), dot(c, p)); if (Math.abs(a) > most) p = qrot(qaxis(u, Math.sign(a) * most), c); } }
  const c = clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1), J = add(A, add(scale(u, l1 * c), scale(p, l1 * Math.sqrt(1 - c * c)))); return { J, E: add(A, scale(u, D)), p };
}
// A joint that would dip under the deck is swung round the line of its limb until it clears it, by the shortest way; from straight below, to the outside.
function above(k, A, T, deck, room, side, was, most) { const u = norm(sub(k.E, A)), c = add(A, scale(u, dot(sub(k.J, A), u))), r = len(sub(k.J, c)), v = deck.h + room - dot(c, deck.Y), e = sub(deck.Y, scale(u, dot(deck.Y, u))), w = len(e); if (r < 1e-3 || w < 0.05 || r * dot(k.p, deck.Y) >= v) return k; const y = scale(e, 1 / w), x = cross(u, y), cs = clamp(v / (r * w), -1, 1), sn = Math.sqrt(1 - cs * cs), at = dot(k.p, x), g = Math.abs(at) > 0.15 || Math.abs(at) > 0.01 && dot(k.p, y) > 0 ? Math.sign(at) : Math.sign(dot(side, x)) || 1, b = was && sub(was, scale(u, dot(was, u))); let p = add(scale(y, cs), scale(x, g * sn)); if (b && len(b) > 0.05) { const f = norm(b), a = Math.atan2(dot(cross(f, p), u), dot(f, p)); if (Math.abs(a) > most) p = qrot(qaxis(u, Math.sign(a) * most), f); } return { ...k, J: add(c, scale(p, r)), p }; }
const limit = (q, r, max) => { const w = Math.abs(qmul(qconj(r), q)[3]), a = 2 * Math.acos(Math.min(1, w)); return a > max ? slerp(r, q, max / a) : q; };
// Second half: joints and bones. Limbs keep their length, knees and elbows fold one way only.
export function solve(rig, A) {
  const { J, L, rest, hips: H0 } = rig, q = new Array(BONES.length), o = new Array(BONES.length), set = (b, Q, p) => { q[BI[b]] = Q; o[BI[b]] = p; }, J2 = { R: {}, L: {} };
  const lim = A.chest = limit(A.chest, A.pelvis, 1.25); let hips = A.hips; const ank = {}, hipAt = (S, h) => add(h, qrot(A.pelvis, [0, 0, S === 'R' ? J.hip[2] : -J.hip[2]]));
  for (const S of ['R', 'L']) { const l = A[S]; ank[S] = l.flex > 0.5 ? l.foot : add(l.foot, qrot(l.footQ, [rig.foot[0], rig.foot[1], 0])); if (l.flex > 0 && l.flex <= 1) ank[S] = mixv(add(l.foot, qrot(l.footQ, [rig.foot[0], rig.foot[1], 0])), add(l.foot, qrot(l.footQ, [0.02, 0.03, 0])), l.flex); }
  if (A.over) for (const S of ['R', 'L']) { const l = A[S], m = p => S === 'R' ? p : flip(p), low = Math.min(...[[0.19, 0.004, J.ball[2]], [-0.075, 0.004, J.ankle[2]]].map(p => dot(add(ank[S], qrot(l.footQ, sub(m(p), m(J.ankle)))), A.over.Y))) - A.over.h; if (low < 0) ank[S] = add(ank[S], scale(A.over.Y, -low)); }
  const reach = (L.thigh + L.shin) * 0.997; for (let r = 0; r < 12; r++) for (const S of ['R', 'L']) { const d = sub(ank[S], hipAt(S, hips)), D = len(d); if (D > reach && len(sub(ank.R, ank.L)) < 1.9 * reach) hips = add(hips, scale(d, (D - reach) / D)); } // hips that are too far from the feet come closer; feet stay planted
  const mid = slerp(A.pelvis, lim, 0.5), from = (p, Q, a, b) => add(p, qrot(Q, sub(b, a))); set('pelvis', A.pelvis, hips); const wp = from(hips, A.pelvis, H0, J.waist); set('waist', mid, wp); const cp = from(wp, mid, J.waist, J.chest); set('chest', lim, cp); const np = from(cp, lim, J.chest, J.neck);
  let g = A.gaze; if (A.look) { const e = sub(A.look, add(np, scale(A.up, 0.16))); if (len(e) > 0.05) g = norm(e); } if (A.turn) g = qrot(qaxis(A.up, -A.turn), g); { const l = qrot(qconj(lim), g), y = clamp(Math.atan2(l[2], l[0] + 2.5 * Math.max(0, l[1] - 0.8)), -1.25, 1.25), p = clamp(Math.asin(clamp(l[1], -1, 1)), -0.8, 1.15); g = qrot(lim, [Math.cos(p) * Math.cos(y), Math.sin(p), Math.cos(p) * Math.sin(y)]); } // looking straight up from the chest, as a swimmer does, has no sideways: there it fades to straight ahead
  { const Z = cross(g, A.up); const upv = len(Z) < 0.15 ? qrot(lim, [0, 1, 0]) : cross(norm(Z), g), hq = limit(facing(g, len(upv) < 1e-4 ? [0, 1, 0] : upv), lim, 1.35), nq = slerp(lim, hq, 0.42), h = facing(qrot(hq, [1, 0, 0]), qrot(hq, [0, 1, 0])); set('neck', nq, np); const hp = from(np, nq, J.neck, J.head); set('head', h, hp); set('jaw', qmul(h, qaxis([0, 0, 1], -(A.jaw || 0))), from(hp, h, J.head, J.jaw)); }
  for (const S of ['R', 'L']) {
    const l = A[S], s = S === 'R' ? 1 : -1, m = p => s > 0 ? p : flip(p), hp = hipAt(S, hips);
    let k = bend(hp, ank[S], L.thigh, L.shin, l.knee, 0.5, 0.9985, A.was && qrot(A.pelvis, A.was[S].knee), A.most); if (A.over) k = above(k, hp, ank[S], A.over, 0.065, scale(cross(qrot(A.pelvis, [1, 0, 0]), qrot(A.pelvis, [0, 1, 0])), s), A.was && qrot(A.pelvis, A.was[S].knee), 1.6 * A.most); const thigh = norm(sub(hp, k.J)), shin = norm(sub(k.J, k.E));
    const twist = (Q, prev, r0, dir) => { const base = qmul(prev, qconj([0, 0, 0, 1])), sw = qmul(qbetween(qrot(base, r0), dir), base); return [sw, Q]; };
    const tq = qmul(facing(k.p, thigh), qconj(rest['thigh' + S])), [ts] = twist(tq, A.pelvis, m(norm(sub(J.hip, J.knee))), thigh); set('thigh' + S, slerp(ts, tq, 0.4), hp); set('thighx' + S, tq, hp);
    const sq = qmul(facing(k.p, shin), qconj(rest['shin' + S])); set('shin' + S, sq, k.J); const fq = l.footQ; set('foot' + S, fq, k.E); set('toe' + S, qmul(fq, qaxis([0, 0, 1], l.flex * -0.25)), from(k.E, fq, m(J.ankle), m(J.ball)));
    // Arm. The collarbone follows a raised hand a little, as shoulders do.
    let T = l.hand; for (let left = l.grip && T ? 5 : 1; left--;) { // a handle has to lie in the palm: the wrist is moved until it does
    const c0 = from(cp, lim, J.chest, m(J.clav)), s0 = from(cp, lim, J.chest, m(J.shoulder)), want = T ? norm(sub(T, s0)) : [0, -1, 0], lc = qrot(qconj(lim), want), cq = qmul(lim, qmul(qaxis([0, 1, 0], -s * 0.28 * clamp(lc[0], -0.4, 1) * 1), qaxis([1, 0, 0], -s * (0.10 + 0.34 * clamp(lc[1] + 0.25, 0, 1) + (A.shrug || 0))))); set('clav' + S, cq, c0);
    const sh = from(c0, cq, m(J.clav), m(J.shoulder)), a = bend(sh, T || add(sh, [0, -0.5, 0]), L.up, L.fore, l.elbow, 0.6, 0.992, A.was && qrot(lim, A.was[S].elbow), A.most), up = norm(sub(sh, a.J)), fo = norm(sub(a.J, a.E)), uq = qmul(facing(scale(a.p, -1), up), qconj(rest['up' + S])), us = qmul(qbetween(qrot(cq, m(norm(sub(J.shoulder, J.elbow)))), up), cq);
    set('up' + S, slerp(us, uq, 0.35), sh); set('upx' + S, uq, sh); const f0 = qmul(facing(scale(a.p, -1), fo), qconj(rest['fore' + S])); set('fore' + S, f0, a.J);
    // Palm: turn the hand about the forearm until the palm looks the way it was asked, as far as a wrist can.
    const pr = m(norm(cross([1, 0, 0], sub(J.knuckle, J.wrist)))), pn = qrot(f0, scale(pr, s * s)), ax = scale(fo, -1), b0 = l.bar && cross(l.bar, ax), face = b0 && len(b0) > 0.2 ? mixv(l.palm, scale(norm(b0), dot(b0, l.over) < 0 ? -1 : 1), l.round ?? 1) : l.palm, flat = v => { const e = sub(v, scale(ax, dot(v, ax))); return len(e) < 1e-3 ? null : norm(e); }, u = flat(pn), v = flat(face); let roll = 0; if (u && v) roll = clamp(Math.atan2(dot(cross(u, v), ax), dot(u, v)), -1.7, 1.7);
    set('forex' + S, qmul(qaxis(ax, roll * 0.6), f0), a.J); let hq = qmul(qaxis(ax, roll), f0); const pw = qrot(hq, pr), wr = clamp(dot(ax, face), -0.6, 0.6); hq = qmul(qaxis(norm(cross(ax, pw)), -0.5 * wr), hq); set('hand' + S, hq, a.E);
    const k0 = a.E, curl = l.curl, cx = norm(cross(sub(J.knuckle, J.wrist), pr)), fx = s > 0 ? cx : scale(flip(cx), -1), kx = m(J.knuckle), axl = norm(cross(m(sub(J.knuckle, J.wrist)), pr)), kp = from(a.E, hq, m(J.wrist), kx), kq = qmul(hq, qaxis(axl, curl * 1.25)); set('fing' + S, kq, kp); set('tip' + S, qmul(kq, qaxis(axl, curl * 1.35)), from(kp, kq, kx, m(J.bend))); { const a = m(rig.thumb.rest), b = m(rig.thumb.shut), full = qbetween(a, b); set('thumb' + S, qmul(hq, slerp([0, 0, 0, 1], full, clamp(curl, 0, 1))), from(k0, hq, m(J.wrist), m(J.thumb))); }
    J2[S] = { hip: hp, knee: k.J, ankle: k.E, sole: add(k.E, qrot(fq, l.flex > 0.5 ? [-0.02, -0.03, 0] : scale([rig.foot[0], rig.foot[1], 0], -1))), shoulder: sh, elbow: a.J, wrist: a.E, grip: from(a.E, hq, m(J.wrist), m(rig.thumb.grip)), kneePole: k.p, elbowPole: a.p, side: { knee: qrot(qconj(A.pelvis), k.p), elbow: qrot(qconj(lim), a.p) } }; if (l.grip && T) { T = add(T, sub(l.grip, J2[S].grip)); if (left === 1) T = mixv(l.hand, T, l.hold ?? 1); } }
  }
  return { q, o, joints: J2, hips, head: o[BI.head], neck: np, chest: cp };
}
export function matrices(rig, s, out) { // three rows of four per bone: world = M * rest
  for (let b = 0; b < BONES.length; b++) { const [x, y, z, w] = s.q[b], o = s.o[b], r = rig.org[b], k = b * 12, m = [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x), 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]; for (let i = 0; i < 3; i++) { const a = m[3 * i], c = m[3 * i + 1], e = m[3 * i + 2]; out[k + 4 * i] = a; out[k + 4 * i + 1] = c; out[k + 4 * i + 2] = e; out[k + 4 * i + 3] = o[i] - a * r[0] - c * r[1] - e * r[2]; } } return out;
}

// ---------- drawing
// Moods move a few parts of the face and, a little, the body: jaw (radians, below 0 shut), brows inner and outer end, corners of the mouth, upper lids (below 0 wide open).
export const MOODS = { calm: { jaw: -0.055, in: 0.10, out: -0.10, smile: 0.22, lid: 0.27, arms: 0, chin: 0 }, effort: { jaw: 0.13, in: -1.5, out: -0.35, smile: 0.45, lid: 0.55, arms: 0, chin: -0.12 }, joy: { jaw: 0.40, in: 0.55, out: 0.8, smile: 1.3, lid: 0.42, arms: 0.95, chin: 0.16 }, panic: { jaw: 0.46, in: 1.4, out: 0.6, smile: -0.7, lid: -0.36, arms: 1.25, chin: 0.05 } }; // arms: free hands go up; chin: up, too, for they can be seen from further away than a face
const linear = c => [1, 3, 5].map(i => Math.pow(parseInt(c.slice(i, i + 2), 16) / 255, 2.2).toFixed(4));
export const paintCode = s => s.replace(/#([0-9a-f]{6})\b/g, m => `vec3(${linear(m)})`);
const CAPS = [['chest', [-0.01, 1.36, 0], 'waist', [0.01, 1.08, 0], 0.135], ['pelvis', [-0.02, 0.95, 0.05], 'pelvis', [-0.02, 0.95, -0.05], 0.12], ['head', [0.012, 1.66, 0], 'head', [0.03, 1.57, 0], 0.074], ...['R', 'L'].flatMap(s => { const m = p => s === 'R' ? p : flip(p); return [['upx' + s, m([-0.012, 1.41, 0.19]), 'fore' + s, m([-0.018, 1.201, 0.38]), 0.046], ['fore' + s, m([-0.018, 1.201, 0.38]), 'hand' + s, m([0.028, 0.98, 0.605]), 0.031], ['thigh' + s, m([0, 0.9, 0.1]), 'shin' + s, m([0.012, 0.51, 0.118]), 0.078], ['shin' + s, m([0.0, 0.5, 0.118]), 'foot' + s, m([-0.015, 0.10, 0.134]), 0.042]]; })];
export const NC = CAPS.length;
// For anything he stands on: declare SHADOW_IN and SHADOW in its shader, set the capsules with figure.shadow(gl, u) after figure.draw(), and use shade(place, toSun) for the sun and near(place, normal) for the light of the sky.
export const SHADOW_IN = `uniform vec4 uCA[${NC}];uniform vec3 uCB[${NC}];`;
export const SHADOW = `float shade(vec3 ro,vec3 rd){float s=1.;for(int i=0;i<${NC};i++){vec3 a=uCA[i].xyz,ba=uCB[i]-a,oa=ro-a;float r=uCA[i].w,bard=dot(ba,rd),baoa=dot(ba,oa),rdoa=dot(rd,oa),bb=dot(ba,ba),oaoa=dot(oa,oa),th=clamp((bard*-rdoa+baoa)/max(bb-bard*bard,1e-4),0.,1.);
  float t=max(dot(ba*th-oa,rd),0.);float h=clamp(dot(oa+rd*t,ba)/bb,0.,1.);t=max(dot(ba*h-oa,rd),0.);float d=length(oa+rd*t-ba*h)-r;if(t>.02)s=min(s,smoothstep(-.5,.5,d/(.018+.07*t)));}return s;}
float near(vec3 p,vec3 n){float s=1.;for(int i=0;i<${NC};i++){vec3 a=uCA[i].xyz,ba=uCB[i]-a,pa=p-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);vec3 d=ba*h-pa;float l=length(d),r=uCA[i].w;if(l>r*1.12)s*=1.-.75*max(0.,dot(n,d)/l)*r*r/(l*l);}return s;}`;
const VS = `#version 300 es
precision highp float;layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in uvec4 aJ;layout(location=3)in vec4 aW;layout(location=4)in vec4 aF;layout(location=5)in uvec4 aM;
uniform mat4 uVP;uniform vec4 uB[${BONES.length * 3}];uniform vec4 uFace;uniform float uLid;uniform vec3 uEyeAt,uEye;uniform vec3 uWind;uniform vec3 uSag;uniform float uT;uniform vec4 uCA[${NC}];uniform vec3 uCB[${NC}];
out vec3 vP,vR,vN,vRN;out float vAO;flat out int vM;
${WATER}
void main(){vec3 p=aP,n=aN.xyz;float sg=p.z<0.?-1.:1.;
 p.y+=.0095*uFace.x*aF.x+.0085*uFace.y*aF.y;p.z-=sg*.0035*aF.x*max(0.,-uFace.x);p+=vec3(-.005,.0075,.0055*sg)*uFace.z*aF.z*(aM.x==3u?2.1:1.);if(aM.x==3u&&aP.y<uEyeAt.y&&aP.x>uEyeAt.x-.03){p.y+=.0065*max(0.,uFace.z);p.z*=1.+.10*max(0.,uFace.z);}p+=vec3(.0035,.0085,.003*sg)*max(0.,uFace.z)*float(aM.w)/255.; // brows, corners of the mouth with the moustache, cheeks
 if(aF.w>0.){vec3 e=vec3(uEyeAt.xy,uEyeAt.z*sg),d=p-e;float a=-aF.w*uLid,c=cos(a),s=sin(a);p=e+vec3(c*d.x-s*d.y,s*d.x+c*d.y,d.z);}
 vec4 r0=vec4(0),r1=r0,r2=r0;for(int i=0;i<4;i++){int b=int(aJ[i])*3;float w=aW[i];r0+=uB[b]*w;r1+=uB[b+1]*w;r2+=uB[b+2]*w;}
 vec4 q=vec4(p,1);vec3 P=vec3(dot(r0,q),dot(r1,q),dot(r2,q)),N=normalize(vec3(dot(r0.xyz,n),dot(r1.xyz,n),dot(r2.xyz,n)));
 float loose=float(aM.y)/255.;if(loose>0.){float v=length(uWind),A=loose*loose*(.085*v/(v+7.));vec3 W=uWind/max(v,.01);
  float w=sin(dot(aP,vec3(9,13,11))-uT)*.6+sin(dot(aP,vec3(-17,21,8))-uT*1.37+1.)*.4;vec3 d=W*A*(.75+.35*w)+N*A*.42*w*clamp(v/5.,0.,1.)+uSag*loose*loose;d-=N*min(0.,dot(d,N)+.004)*.92;P+=d; // blown out on the lee side, held by the body on the other
  if(aM.x==1u)for(int s=5;s<=9;s+=4){vec3 a=uCA[s].xyz,ab=uCB[s]-a;float t=clamp(dot(P-a,ab)/dot(ab,ab),0.,1.);vec3 o=P-a-ab*t;float l=length(o),R=.112*smoothstep(0.,.25,t);if(l<R)P+=o/max(l,.001)*(R-l);}} // the hem rides up over raised thighs
 vP=P;vN=N;vR=aP;vRN=aN.xyz;vAO=aN.w;vM=int(aM.x);gl_Position=seen(uVP,P,uEye,0.);}`;
const FS = (paint) => `#version 300 es
precision highp float;precision highp int;in vec3 vP,vR,vN,vRN;in float vAO;flat in int vM;out vec4 o;
uniform vec4 uFace;uniform vec3 uEye,uSun,uSunCol,uSky,uGround,uGaze,uEyeAt;uniform float uExp,uWet,uT;uniform vec4 uCA[${NC}];uniform vec3 uCB[${NC}];uniform sampler2D uPrint;
struct Surf{vec3 col;float rough,f0,h,soft,hair,ao;vec3 comb;}; // colour, roughness, mirror strength, height in metres, how far light travels under the surface, hair, own shade, direction of the hair in rest space
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
${paintCode(paint)}
vec3 tone(vec3 c){c*=uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
${SHADOW}
${AIR}
void main(){vec3 N=normalize(vN),V=normalize(uEye-vP),px=dFdx(vP),py=dFdy(vP),rx=dFdx(vR),ry=dFdy(vR);if(!gl_FrontFacing&&(vM==1||vM==2))N=-N;
 Surf s=Surf(vec3(.5),.6,.04,0.,0.,0.,1.,vec3(0,-1,0));look(vM,vR,normalize(vRN),length(fwidth(vR)),gl_FrontFacing,s);vec3 SC=uSunCol,SK=uSky,GR=uGround;light(vP,SC,SK,GR);float dp=damp(vP),wt=max(uWet,dp);s.col*=1.-.28*dp;
 vec3 G=N;{float hx=dFdx(s.h),hy=dFdy(s.h);vec3 a=cross(py,N),b=cross(N,px);float det=dot(px,a);G=normalize(abs(det)*N-sign(det)*(hx*a+hy*b)+1e-12);if(dot(G,V)<0.)G=normalize(G-V*dot(G,V)*1.02);}
 float sh=shade(vP+N*.012,uSun),nl=dot(G,uSun),ng=dot(N,uSun);sh*=ss(-.12,.12,ng);float ao=vAO*s.ao*near(vP,N);
 vec3 wrap=s.soft*vec3(.26,.11,.07),dif=clamp((nl+wrap)/(1.+wrap),0.,1.);dif*=mix(vec3(sh),pow(vec3(sh),vec3(.78,1.03,1.1)),s.soft);
 vec3 amb=mix(GR,SK,.5+.5*G.y)*mix(vec3(ao),pow(vec3(ao),vec3(.82,1.,1.05)),s.soft);vec3 c=s.col*(SC*dif+amb);
 vec3 H=normalize(uSun+V);float nv=max(dot(G,V),.02),nh=max(dot(G,H),0.),vh=max(dot(V,H),0.),R=mix(s.rough,min(s.rough,.24),wt),a2=R*R*R*R,dd=nh*nh*(a2-1.)+1.,D=a2/(3.1416*dd*dd),k=R*R*.5,vis=1./(4.*(max(nl,0.)*(1.-k)+k)*(nv*(1.-k)+k)),F=s.f0+(1.-s.f0)*pow(1.-vh,5.),Fe=s.f0+(max(1.-R,s.f0)-s.f0)*pow(1.-nv,5.);
 if(s.hair>0.){vec3 T=s.comb;float A=dot(rx,rx),B=dot(rx,ry),C=dot(ry,ry),d=A*C-B*B,u=dot(rx,T),w=dot(ry,T);vec3 t=normalize(px*(u*C-w*B)+py*(w*A-u*B)+1e-12*V)*sign(d+1e-30);float th=dot(t,H),tl=dot(t,uSun),st=sqrt(max(0.,1.-tl*tl));c=s.col*(SC*(mix(dif,vec3(st),.45)*sh*.85)+amb)+SC*sh*ss(-.3,.3,ng)*(.05*pow(sqrt(max(0.,1.-th*th)),70.)+s.col*.22*pow(sqrt(max(0.,1.-(th+.12)*(th+.12))),18.))*s.ao;}
 else c+=SC*sh*max(nl,0.)*D*vis*F;
 vec3 r=reflect(-V,G);c+=mix(GR,SK,ss(-.25,.35,r.y))*Fe*ao;
 o=vec4(tone(far(shore(c,vP,vR,SK*1.1+SC*(.26+.62*max(ng,0.))),vP,uEye)),1);}`;

// Shaders are handed over first and asked for later, so that the browser can compile them beside the page: compile() waits, compileLater() lets the page run on.
function begin(gl, vs, fs) { const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); return h; }); gl.linkProgram(p); return { p, sh }; }
function finish(gl, { p, sh }) { if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(sh.map(h => gl.getShaderInfoLog(h)).join('') + gl.getProgramInfoLog(p)); sh.forEach(h => gl.deleteShader(h)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, k); } return { p, u }; }
export const compile = (gl, vs, fs) => finish(gl, begin(gl, vs, fs));
export async function compileLater(gl, vs, fs) { const e = gl.getExtension('KHR_parallel_shader_compile'), b = begin(gl, vs, fs); do await new Promise(r => setTimeout(r, 4)); while (e && !gl.isContextLost() && !gl.getProgramParameter(b.p, e.COMPLETION_STATUS_KHR)); return finish(gl, b); }
// One vertex buffer from all parts. 32 bytes a corner: place, normal and own shade, bones, shares, face, material and looseness.
export function pack(rig, parts, face, solid) {
  let nv = 0, nt = 0; for (const p of parts) { nv += p.mesh.pos.length / 3; nt += p.mesh.tri.length; } const buf = new ArrayBuffer(nv * 32), F = new Float32Array(buf), B = new Uint8Array(buf), S = new Int8Array(buf), idx = nv < 65536 ? new Uint16Array(nt) : new Uint32Array(nt); let v = 0, t = 0;
  for (const p of parts) { const { pos, tri } = p.mesh, n = pos.length / 3, N = new Float64Array(n * 3);
    for (let i = 0; i < tri.length; i += 3) { const [a, b, c] = [tri[i], tri[i + 1], tri[i + 2]].map(k => [pos[3 * k], pos[3 * k + 1], pos[3 * k + 2]]), m = cross(sub(b, a), sub(c, a)); for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) N[3 * tri[i + k] + j] += m[j]; idx[t++] = v + tri[i]; idx[t++] = v + tri[i + 1]; idx[t++] = v + tri[i + 2]; }
    for (let i = 0; i < n; i++, v++) { const x = pos[3 * i], y = pos[3 * i + 1], z = pos[3 * i + 2], q = [x, y, z], o = v * 32; let m = norm([N[3 * i], N[3 * i + 1], N[3 * i + 2]]); if (p.f) { const g = gradient(p.f, x, y, z, 0.0012); m = [g[0], g[1], g[2]]; }
      F[v * 8] = x; F[v * 8 + 1] = y; F[v * 8 + 2] = z; let ao = 1; if (p.f && solid) for (const [d, k] of [[0.005, 0.30], [0.015, 0.32], [0.04, 0.22], [0.09, 0.14]]) ao *= 1 - k * clamp(1 - Math.max(0, solid(x + m[0] * d, y + m[1] * d, z + m[2] * d)) / d, 0, 1); for (let k = 0; k < 3; k++) S[o + 12 + k] = Math.round(127 * m[k]); S[o + 15] = Math.round(127 * clamp(ao, 0, 1));
      let w = weigh(rig, x, y, z, p.tag ? p.tag(q) : ''); const f = p.face && face ? face(q) : null; if (f && f.jaw > 0 && !p.still) w = [...w.map(([b, s]) => [b, s * (1 - f.jaw)]), [BI.jaw, f.jaw]].sort((a, b) => b[1] - a[1]).slice(0, 4);
      let left = 255; w.forEach(([b, s], k) => { const e = k === w.length - 1 ? left : Math.min(left, Math.round(255 * s)); left -= e; B[o + 16 + k] = b; B[o + 20 + k] = e; }); if (f) for (let k = 0; k < 4; k++) B[o + 24 + k] = Math.round(255 * clamp(f.w[k], 0, 1)); B[o + 28] = p.mat; B[o + 29] = p.loose ? Math.round(255 * clamp(p.loose(q), 0, 1)) : 0; B[o + 31] = f ? Math.round(255 * clamp(f.cheek || 0, 0, 1)) : 0; } }
  return { buf, idx, nv, nt };
}
// Finished meshes in a file: numbers of a kind side by side, which packs better. Places are whole numbers of 16 bits over 4 m (0.06 mm), the rest of a corner is bytes already.
const MAGIC = 0x31474946, REACH = 2;
export function bake(levels) { const size = levels.reduce((s, l) => s + 8 + l.nv * 26 + l.nt * 2 + 2, 8), out = new Uint8Array(size), D = new DataView(out.buffer); D.setUint32(0, MAGIC, true); D.setUint32(4, levels.length, true); let o = 8;
  for (const { buf, idx, nv, nt } of levels) { if (nv > 65535) throw new Error('too many corners for 16 bits'); D.setUint32(o, nv, true); D.setUint32(o + 4, nt, true); o += 8; const F = new Float32Array(buf), B = new Uint8Array(buf); for (let k = 0; k < 3; k++) for (let i = 0; i < nv; i++, o += 2) D.setInt16(o, Math.round(clamp(F[8 * i + k] / REACH, -1, 1) * 32767), true); for (let k = 0; k < 20; k++) for (let i = 0; i < nv; i++) out[o++] = B[32 * i + 12 + k]; let was = 0; for (let i = 0; i < nt; i++, o += 2) { D.setInt16(o, idx[i] - was << 16 >> 16, true); was = idx[i]; } }
  return out.subarray(0, o); }
export function unbake(data) { const u8 = data instanceof ArrayBuffer ? new Uint8Array(data) : data, D = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), levels = []; if (D.getUint32(0, true) !== MAGIC) throw new Error('not a figure file'); let o = 8;
  for (let n = D.getUint32(4, true); n--;) { const nv = D.getUint32(o, true), nt = D.getUint32(o + 4, true), buf = new ArrayBuffer(nv * 32), F = new Float32Array(buf), B = new Uint8Array(buf), idx = new Uint16Array(nt); o += 8; if (o + nv * 26 + nt * 2 > u8.length) throw new Error('figure file cut short'); for (let k = 0; k < 3; k++) for (let i = 0; i < nv; i++, o += 2) F[8 * i + k] = D.getInt16(o, true) / 32767 * REACH; for (let k = 0; k < 20; k++) for (let i = 0; i < nv; i++) B[32 * i + 12 + k] = u8[o++]; let was = 0; for (let i = 0; i < nt; i++, o += 2) idx[i] = was = was + D.getInt16(o, true) & 65535; levels.push({ buf, idx, nv, nt }); }
  return levels; }
// Which mesh: by how large he is in the picture, told in metres through a lens of 42 degrees. A wide lens makes him smaller, so there the lighter mesh comes sooner: at 66 degrees from 7.7 m on instead of 13. The lens is read from the matrix.
export const levelAt = (dist, vp, far = 13) => { const f = vp ? Math.hypot(vp[1], vp[5], vp[9]) : NaN, d = dist * (f > 0.1 ? 2.605 / f : 1); return d > far * 3.4 ? 2 : d > far ? 1 : 0; };
export class Figure {
  // levels: packed meshes, nearest first; paint: GLSL with look(); eye: place of the right eye at rest
  constructor(gl, { rig, levels, paint, eye, stance = 1, print = null, far = 13, program = null, way = null, moods = null }) {
    Object.assign(this, { gl, rig: way ? { ...rig, way } : rig, moods: { ...MOODS, ...moods }, eye, stance, far, calls: 0, triangles: 0 }); this.P = program || compile(gl, VS, FS(paint)); this.m = new Float32Array(BONES.length * 12); this.ca = new Float32Array(NC * 4); this.cb = new Float32Array(NC * 3); this.mood = { ...this.moods.calm }; this.last = null; this.wet = 0;
    this.levels = levels.map(l => { const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, l.buf, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, l.idx, gl.STATIC_DRAW); for (const [i, n, ty, nm, at, int] of [[0, 3, gl.FLOAT, false, 0], [1, 4, gl.BYTE, true, 12], [2, 4, gl.UNSIGNED_BYTE, false, 16, 1], [3, 4, gl.UNSIGNED_BYTE, true, 20], [4, 4, gl.UNSIGNED_BYTE, true, 24], [5, 4, gl.UNSIGNED_BYTE, false, 28, 1]]) { gl.enableVertexAttribArray(i); int ? gl.vertexAttribIPointer(i, n, ty, 32, at) : gl.vertexAttribPointer(i, n, ty, nm, 32, at); } gl.bindVertexArray(null); return { vao, vb, ib, n: l.nt, type: l.idx.BYTES_PER_ELEMENT === 2 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT }; });
    this.print = gl.createTexture(); this.setPrint(print);
  }
  setPrint(canvas) { const gl = this.gl, unit = gl.getParameter(gl.ACTIVE_TEXTURE); gl.activeTexture(gl.TEXTURE0); const was = gl.getParameter(gl.TEXTURE_BINDING_2D); gl.bindTexture(gl.TEXTURE_2D, this.print); if (canvas) gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([200, 60, 30, 255])); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 4); gl.bindTexture(gl.TEXTURE_2D, was); gl.activeTexture(unit); }
  // Joints for a pose. Changes of mode are blended over 0.36 to 0.65 s of pose.t, longer when the trunk has further to turn.
  pose(pose) {
    const mode = pose.mode || 'stand', t = num(pose.t, 0), L = this.last, kind = mode + (pose.hands ? ' holds' : ''); const dt = L ? t - L.t : 0, on = L && dt >= 0 && dt < 0.5;
    const want = typeof pose.mood === 'object' && pose.mood ? { ...(this.moods || MOODS).calm, ...pose.mood } : (this.moods || MOODS)[pose.mood] || (this.moods || MOODS).calm, k = on ? 1 - Math.exp(-dt * 9) : 1; for (const n in want) this.mood[n] += (want[n] - this.mood[n]) * k; const air = finite(pose.wind, [0, 0, 0]), kw = on ? 1 - Math.exp(-dt * 5) : 1; this.wind = this.wind && on ? mixv(this.wind, air, kw) : air; this.flap = ((this.flap || 0) + (on ? dt : 0) * (7 + 1.1 * Math.min(len(this.wind), 30))) % (200 * Math.PI); /* the flutter is added up step by step, so a change of wind never makes the cloth jump */ const up = rise({ ...WAY, ...this.rig.way }, mode); this.rise = on ? this.rise + (up - this.rise) * (1 - Math.exp(-dt * 7)) : up; const hard = clamp(num(pose.effort, 0), 0, 1); this.hard = on ? this.hard + (hard - this.hard) * (1 - Math.exp(-dt * 2.5)) : hard; const go = this.styleAt ||= { tube: 0, trim: 0, cheer: 0 }, st = {}; for (const n of STYLES) { go[n] = clamp(+(pose.style === n), on ? go[n] - 2.4 * dt : -1, on ? go[n] + 2.4 * dt : 2); st[n] = ss(0, 1, go[n]); } /* 0.4 s from one to the other, starting and ending gently */ const wall = st.tube > 0 ? this.lean(pose, on ? dt : 1) : this.tube = null; const to = mode === 'fallen' ? 0 : clamp(num(pose.look, 0), -1, 1), lk = this.glance ||= [to, to], kl = on ? 1 - Math.exp(-dt / LOOK.quick) : 1; lk[0] += (to - lk[0]) * kl; lk[1] += (lk[0] - lk[1]) * kl; let a = aim(this.rig, { ...pose, look: lk[1], styles: st, wall, effort: this.hard, arms: this.mood.arms, chin: this.mood.chin, rise: this.rise }, this.stance);
    if (!on) this.from = null; else if (L.kind !== kind) { const w = Math.abs(qmul(qconj(L.a.chest), a.chest)[3]); this.from = { a: L.a, prone: L.kind === 'prone', t: L.t, long: clamp(0.3 + 0.28 * Math.acos(Math.min(1, w)), 0.36, 0.65) + (kind === 'stand holds' || L.kind === 'stand holds' ? 0.25 : mode === 'prone' || mode === 'kneel' ? 0.12 : 0) + (L.kind === 'stand holds' && mode === 'prone' ? 0.12 : 0) - (pose.limbs ? 0.12 : 0) }; } if (this.from) { const s = (t - this.from.t) / this.from.long; if (s >= 1) this.from = null; else { if (a.deck && this.from.a.deck && (mode === 'prone' || this.from.prone)) a = { ...a, hips: add(a.hips, scale(a.deck.Y, 0.14 * Math.sin(Math.PI * ss(0, 1, s)))) }; const F = this.from.a, m = sub(a.hips, F.hips), moved = { ...F, hips: a.hips, R: { ...F.R, foot: add(F.R.foot, m), hand: F.R.hand && add(F.R.hand, m), grip: F.R.grip && add(F.R.grip, m) }, L: { ...F.L, foot: add(F.L.foot, m), hand: F.L.hand && add(F.L.hand, m), grip: F.L.grip && add(F.L.grip, m) } }; a = blend(moved, a, ss(0, 1, s)); } }
    const was = on && L.was, s = solve(this.rig, { ...a, was, most: 0.01 + 11 * dt, jaw: this.mood.jaw + 0.012 * Math.max(0, Math.sin(t * 1.6)) * a.eff }); this.last = { a, t, kind, was: { R: s.joints.R.side, L: s.joints.L.side } }; return s;
  }
  // What the hand in the tube remembers: the way up the slope, which side of him the wall is on, and where he touches it. All of it changes over a few frames, so a wall that passes behind him or gets out of reach moves his hands, and never throws them.
  lean(pose, dt) { const q = qnorm(finite(pose.q, [0, 0, 0, 1])), hips = finite(pose.hips, [0, 0, 0]), Y = qrot(q, [0, 1, 0]), up = sub([0, 1, 0], scale(Y, Y[1])), F = qrot(q, [0, 0, this.stance < 0 ? -1 : 1]), m = this.tube, to = pose.touch ? sub(finite(pose.touch, hips), hips) : null, side = v => len(v) > 0.12 ? dot(norm(v), F) : 0; if (!m) this.tube = { up, b: +(side(up) < -0.15), n: to ? 1 : 0, to: to || [0, 0, 0] }; else { m.up = mixv(m.up, up, 1 - Math.exp(-dt * 10)); const s = side(m.up); m.way = s < -0.22 ? 1 : s > -0.08 ? 0 : m.way ?? Math.round(m.b); m.b = clamp(m.b + (m.way ? 1 : -1) * dt / 0.4, 0, 1); if (to) m.to = m.n > 0 ? mixv(m.to, to, 1 - Math.exp(-dt * 16)) : to; m.n = clamp(m.n + (to ? 1 : -1) * dt / 0.3, 0, 1); } const w = this.tube; return { up: w.up, behind: ss(0, 1, w.b), near: ss(0, 1, w.n), to: w.to }; }
  // Solves a pose ahead of draw(), for what is drawn before him and needs to know where his limbs are. draw() with the same object does not solve it again.
  place(pose) { const s = this.solved = this.pose(pose); matrices(this.rig, s, this.m); CAPS.forEach(([a, p, b, q, r], i) => { this.ca.set([...this.at(a, p), r], 4 * i); this.cb.set(this.at(b, q), 3 * i); }); this.placed = pose; return s; }
  at(b, p) { const M = this.m, k = BI[b] * 12; return [0, 1, 2].map(i => M[k + 4 * i] * p[0] + M[k + 4 * i + 1] * p[1] + M[k + 4 * i + 2] * p[2] + M[k + 4 * i + 3]); }
  // Where a leash is tied: just over the ankle of the back foot. up: along the shin.
  ankle(rear = true) { const S = this.stance > 0 === rear ? 'R' : 'L', j = this.solved.joints[S], up = norm(sub(j.knee, j.ankle)); return { p: add(j.ankle, scale(up, 0.045)), up }; }
  draw(view, pose) {
    const gl = this.gl, P = this.P, u = P.u, t = num(pose.t, 0); if (this.placed !== pose) this.place(pose); this.placed = null; const s = this.solved, M = this.m, put = (b, p) => this.at(b, p);
    const eye = finite(view.eye, [0, 0, 0]), dist = len(sub(eye, s.hips)), want = pose.far === true ? 1 : pose.far >= 0 ? pose.far : levelAt(dist, view.vp, this.far), l = this.levels[Math.min(want, this.levels.length - 1)];
    gl.useProgram(P.p); gl.uniformMatrix4fv(u.uVP, false, view.vp); gl.uniform4fv(u.uB, M); gl.uniform4fv(u.uCA, this.ca); gl.uniform3fv(u.uCB, this.cb); const f = this.mood, blink = (t % 3.7) < 0.13 && f.lid > -0.2 ? 0.75 : 0; gl.uniform4f(u.uFace, f.in, f.out, f.smile, 0); gl.uniform1f(u.uLid, Math.max(f.lid, blink)); gl.uniform3fv(u.uEyeAt, this.eye);
    const wind = this.wind, down = qrot(s.q[BI.chest], [0, 1, 0])[1]; gl.uniform3fv(u.uWind, wind); const sg = 0.05 * (1 - clamp(down, 0, 1)); gl.uniform3f(u.uSag, 0, -sg, 0); gl.uniform1f(u.uT, this.flap); let g = [1, 0, 0]; if (pose.head) { g = qrot(qconj(s.q[BI.head]), norm(sub(finite(pose.head, [0, 0, 0]), put('head', [this.eye[0], this.eye[1], 0])))); g = [1, clamp(g[1] / Math.max(0.3, g[0]), -0.3, 0.3), clamp(g[2] / Math.max(0.3, g[0]), -0.4, 0.4)]; } const lk = this.glance; if (lk && (lk[0] || lk[1])) g = [g[0], g[1], clamp(g[2] + LOOK.eyes * lk[0], -0.45, 0.45)]; /* the eyes are there first */ gl.uniform3fv(u.uGaze, norm(g));
    gl.uniform3fv(u.uEye, eye); gl.uniform3fv(u.uSun, norm(view.sun)); gl.uniform3fv(u.uSunCol, view.sunCol); gl.uniform3fv(u.uSky, view.sky); gl.uniform3fv(u.uGround, view.ground); gl.uniform1f(u.uExp, view.exposure ?? 0.92); setAir(gl, u, view); gl.uniform1f(u.uWet, clamp(num(pose.wet, 0), 0, 1));
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.print); gl.uniform1i(u.uPrint, 0); gl.disable(gl.CULL_FACE); gl.bindVertexArray(l.vao); gl.drawElements(gl.TRIANGLES, l.n, l.type, 0); gl.bindVertexArray(null); this.calls = 1; this.triangles = l.n / 3; return s;
  }
  shadow(gl, u) { gl.uniform4fv(u.uCA, this.ca); gl.uniform3fv(u.uCB, this.cb); }
  dispose() { const gl = this.gl; for (const l of this.levels) { gl.deleteVertexArray(l.vao); gl.deleteBuffer(l.vb); gl.deleteBuffer(l.ib); } gl.deleteTexture(this.print); gl.deleteProgram(this.P.p); this.levels = []; }
}
export const figureProgram = (gl, paint) => compileLater(gl, VS, FS(paint));
