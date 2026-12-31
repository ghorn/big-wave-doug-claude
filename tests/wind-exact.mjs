// Still air pushed aside by the moving section, solved exactly in 2D (potential flow, one source panel per piece of the outline), to judge src/wind.js by. It has no separation, so compare ahead of the crest only.
// node tests/wind-exact.mjs prints the comparison for whatever waves are in data/. Taken at the peak, where a wave without lumps (src/lineup.js) does not change along the reef: the exact answer is for one slice.
import { field, KEYS } from './helpers.mjs'; import { makeWind } from '../src/wind.js'; import { COLS } from '../src/layout.js';
function solve(A, b, n) { // Gaussian elimination with pivoting
  for (let k = 0; k < n; k++) { let p = k; for (let i = k + 1; i < n; i++) if (Math.abs(A[i * n + k]) > Math.abs(A[p * n + k])) p = i; if (p !== k) { for (let j = k; j < n; j++) [A[k * n + j], A[p * n + j]] = [A[p * n + j], A[k * n + j]]; [b[k], b[p]] = [b[p], b[k]]; }
    for (let i = k + 1; i < n; i++) { const f = A[i * n + k] / A[k * n + k]; for (let j = k; j < n; j++) A[i * n + j] -= f * A[k * n + j]; b[i] -= f * b[k]; } }
  for (let i = n - 1; i >= 0; i--) { for (let j = i + 1; j < n; j++) b[i] -= A[i * n + j] * b[j]; b[i] /= A[i * n + i]; } return b;
}
const push = (x, y, p) => { const dx = x - p.x, dy = y - p.y, X = dx * p.tx + dy * p.ty, Y = dy * p.tx - dx * p.ty, a = Math.log((X * X + Y * Y) / ((X - p.l) ** 2 + Y * Y)) / (4 * Math.PI), b = (Math.atan2(Y, X - p.l) - Math.atan2(Y, X)) / (2 * Math.PI); return [a * p.tx - b * p.ty, a * p.ty + b * p.tx]; };
export function exactAir(f, w, z, t) { // returns (x, y) => [u, v]. The field must have no chop
  const L = w.L, e = 0.01 * w.tu, line = T => { const j = f.joints(w, z, T); return Array.from({ length: COLS }, (_, c) => { const q = f.point(w, j, c, z, T, {}, 0); return [q.x, q.y]; }); }, a = line(t - e), b = line(t + e), m = line(t), pts = [];
  m.forEach((q, c) => { const p = pts.at(-1); if (!p || Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.004 * L) pts.push([...q, (b[c][0] - a[c][0]) / (2 * e), (b[c][1] - a[c][1]) / (2 * e)]); });
  const far = i => 0.1 * L * (1.35 ** i - 1) / 0.35, x0 = pts[0][0], x1 = pts.at(-1)[0]; for (let i = 1; i < 15; i++) { pts.unshift([x0 - far(i), 0, 0, 0]); pts.push([x1 + far(i), 0, 0, 0]); } // flat sea well past both ends
  const P = pts.slice(1).map((q, i) => { const p = pts[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]), tx = (q[0] - p[0]) / l, ty = (q[1] - p[1]) / l; return { x: p[0], y: p[1], l, tx, ty, vn: (tx * (p[3] + q[3]) - ty * (p[2] + q[2])) / 2 }; }), n = P.length, A = new Float64Array(n * n);
  P.forEach((p, i) => { const x = p.x + p.tx * p.l / 2, y = p.y + p.ty * p.l / 2; P.forEach((q, j) => { const v = push(x, y, q); A[i * n + j] = i === j ? 0.5 : v[1] * p.tx - v[0] * p.ty; }); }); const s = solve(A, Float64Array.from(P, p => p.vn), n);
  return (x, y) => P.reduce((o, p, i) => { const v = push(x, y, p); o[0] += s[i] * v[0]; o[1] += s[i] * v[1]; return o; }, [0, 0]);
}
// Root-mean-square error of wind.js in a calm, as a share of the exact air speed, from the crest to three wave units ahead, 2 m to 1.5 units above the water; and the updraught 0.15 units above the lip.
export function compare(key, tau) {
  const f = field(key, { sets: 0, rough: 0, uneven: 0 }), w = f.wave(3), z = w.zp, L = w.L, t = w.T + (tau - f.clock(w, z, w.T).tau) * w.tu, j = f.joints(w, z, t), W = makeWind({ speed: 0, gust: 0 }, f), E = exactAir(f, w, z, t), at = (q, h) => { const x = j.crest + q * L, y = f.layers(x, z, t)[0].y + h; return [E(x, y), W(x, y, z, t)]; };
  let err = 0, all = 0; for (let q = 0; q <= 3; q += 0.1) for (const h of [2, 0.2 * L, 0.4 * L, 0.8 * L, 1.5 * L]) { const [e, v] = at(q, h); err += (e[0] - v[0]) ** 2 + (e[1] - v[1]) ** 2; all += e[0] ** 2 + e[1] ** 2; } const [e, v] = at(0.1, 0.15 * L); return { error: Math.sqrt(err / all), exact: e, wind: v };
}
if (process.argv[1]?.endsWith('wind-exact.mjs')) for (const k of KEYS) for (const tau of [-3, -1.5, -0.5, 0, 0.5]) { const c = compare(k, tau); console.log(`${k.padEnd(10)} clock ${String(tau).padStart(4)}: error ${(100 * c.error).toFixed(0)}% ahead of the crest; over the lip exact ${[...c.exact].map(v => v.toFixed(1))}, wind.js ${[...c.wind].slice(0, 2).map(v => v.toFixed(1))} m/s`); }
