// His balance on the bench, for "How the controls work" (tools/controls-rides.mjs): the ride itself on flat water, kicked, tripped over a bump, and its trained matrices taken apart.
//   poles(gear, U)     { open, closed, zero }: roots in 1/s of the motion across, running straight at the trained speed nearest to U, without and with his feedback; zero: that of the way from the foot pressure to the turn rate
//   kick(gear, U, dv, level)     a sideways knock that changes his speed by dv m/s in 0.05 s: { lean, feet: his answer, 60 rows/s, fell }
//   bump(gear, U, h, level)      a ridge h m high and 2 m long that he meets at 45 degrees
//   largest(f)         the largest number for which f(number).fell is still false, to 2 %
import { Ride } from '../src/ride/index.js'; import { LEVEL, LONG, LAT, FEEL, REFS, GAIN, EASE } from '../src/ride/reflex.js'; import { PRESETS } from '../src/input/assist.js'; import { neutral } from '../src/input/intent.js';
const D = 180 / Math.PI;
// Eigenvalues of a small real matrix: QR steps with a shift, on complex numbers [re, im], from the last row up
export function roots(A) {
  let n = A.length; const M = A.map(r => r.map(v => [v, 0])), mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], sub = (a, b) => [a[0] - b[0], a[1] - b[1]], conj = a => [a[0], -a[1]], abs = a => Math.hypot(...a), out = [];
  for (let it = 0; n > 0 && it < 20000; it++) { let small = 0; for (let j = 0; j < n - 1; j++) small += abs(M[n - 1][j]); if (n === 1 || small < 1e-12 * (abs(M[n - 1][n - 1]) + 1e-9)) { out.push(M[n - 1][n - 1]); n--; continue; }
    const s = it % 17 === 16 ? [M[n - 1][n - 1][0] + small, small / 2] : [M[n - 1][n - 1][0] + 1e-7, M[n - 1][n - 1][1] + (it < 3 ? 1e-3 : 1e-9)]; for (let i = 0; i < n; i++) M[i][i] = sub(M[i][i], s); const Q = [], R = Array.from({ length: n }, () => Array.from({ length: n }, () => [0, 0]));
    for (let j = 0; j < n; j++) { const v = Array.from({ length: n }, (_, i) => [...M[i][j]]); for (let twice = 0; twice < 2; twice++) for (let q = 0; q < j; q++) { let r = [0, 0]; for (let i = 0; i < n; i++) { const m = mul(conj(Q[q][i]), v[i]); r[0] += m[0]; r[1] += m[1]; } R[q][j][0] += r[0]; R[q][j][1] += r[1]; for (let i = 0; i < n; i++) v[i] = sub(v[i], mul(r, Q[q][i])); } const l = Math.sqrt(v.reduce((a, c) => a + c[0] ** 2 + c[1] ** 2, 0)); R[j][j] = [l, 0]; Q.push(v.map(c => [c[0] / (l || 1), c[1] / (l || 1)])); }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const c = [0, 0]; for (let q = i; q < n; q++) { const m = mul(R[i][q], Q[j][q]); c[0] += m[0]; c[1] += m[1]; } M[i][j] = c; } for (let i = 0; i < n; i++) M[i][i] = [M[i][i][0] + s[0], M[i][i][1] + s[1]]; }
  return out;
}
const made = {}, ride = gear => made[gear] ||= new Ride({ kind: 'surf', gear, ocean: LEVEL });
export function poles(gear, U) {
  const k = ride(gear), e = k.table.reduce((a, b) => Math.abs(b.U - U) < Math.abs(a.U - U) ? b : a), T = e.at[0], step = k.every * k.h, L = [...Array(LAT).keys()].map(i => LONG + i), I = [...L, FEEL + 1], A = I.map(i => I.map(j => T.A[i][j])), B = I.map(i => [1, 3].map(u => T.B[i][u])), K = [1, 3].map(u => I.map(j => T[REFS + u * GAIN + j]));
  const s = z => { const r = Math.hypot(...z); return r < 1e-6 ? null : [Math.log(r) / step, Math.abs(Math.atan2(z[1], z[0])) / step]; }, list = M => roots(M).map(s).filter(v => v && v[0] > -30).sort((a, b) => b[0] - a[0]), closed = A.map((r, i) => r.map((v, j) => v - B[i][0] * K[0][j] - B[i][1] * K[1][j]));
  const l = L.length, F = A.slice(0, l).map(r => r.slice(0, l)), b = B.slice(0, l).map(r => r[0]), c = 5, cb = b[c], Z = F.map((r, i) => r.map((v, j) => v - b[i] * F[c][j] / cb)); // zeros of b -> turn rate: the roots left when the pressure is always the one that keeps the turn rate at nothing
  return { U: e.U, open: list(F), closed: list(closed), zero: roots(Z).map(s).filter(v => v && v[0] > 0.05 && v[0] < 40).sort((a, b) => a[0] - b[0]), gains: { lean: K[0][0], leanRate: K[0][1], roll: K[0][2], rollRate: K[0][3], turn: K[0][5] } };
}
const ridge = (h, x0, z0, a) => { const c = Math.cos(a), s = Math.sin(a), y = (x, z) => { const d = ((x - x0) * c + (z - z0) * s); return Math.abs(d) < 1 ? h * (0.5 + 0.5 * Math.cos(Math.PI * d)) : 0; }, dy = (x, z) => { const d = ((x - x0) * c + (z - z0) * s); return Math.abs(d) < 1 ? -h * 0.5 * Math.PI * Math.sin(Math.PI * d) : 0; }; return { ...LEVEL, surface(x, yy, z, t, hint, o) { const g = dy(x, z), l = Math.hypot(1, g), H = y(x, z); o.x = x; o.y = H; o.z = z; o.nx = -g * c / l; o.nz = -g * s / l; o.ny = 1 / l; o.d = (yy - H) / l; o.u = o.v = o.w = o.ax = o.ay = o.az = o.air = o.rough = 0; return o; }, water(x, yy, z, t, o) { o.d = yy - y(x, z); o.wet = o.d < 0; o.u = o.v = o.w = o.air = 0; return o; } }; };
function run(gear, U, level, ocean, push, secs = 3) {
  const k = new Ride({ kind: 'surf', gear, ocean }), I = neutral(), P = PRESETS[level], lean = [], feet = []; Object.assign(I.assist, { G: P.G, B: P.B, H: P.H, S: P.T }); I.line = 0; I.asks = 'edge'; k.reset({ start: 'stand', speed: U, t: 0 }); let t = 0; const dt = 1 / 60, drag = k.K.drag;
  for (; t < 1 + secs && k.mode === 'stand'; t += dt) { k.ext[0] = drag + 400 * (U - k.V[0]) * 0.2; k.ext[2] = push(t - 1, k); k.step(t, dt, I); if (t > 0.8) { lean.push(+(k.info.bank * D).toFixed(2)); feet.push(+(100 * k.u[1]).toFixed(2)); } } return { lean, feet, fell: k.mode !== 'stand', why: k.reason };
}
export const kick = (gear, U, dv, level = 'ride', secs) => run(gear, U, level, LEVEL, (t, k) => t >= 0 && t < 0.05 ? dv * k.mr / 0.05 : 0, secs);
export const bump = (gear, U, h, level = 'ride', secs) => run(gear, U, level, ridge(h, U + 1.5, 0, Math.PI / 4), () => 0, secs);
export function largest(f, hi = 4) { let lo = 0; while (!f(hi).fell && hi < 8) hi *= 1.5; while (hi - lo > 0.02 * hi) { const m = (lo + hi) / 2; if (f(m).fell) hi = m; else lo = m; } return lo; }
