// What the large map tells about a ride, from the line src/play/earlier.js keeps of it. No page in here.
// A line: { t0, n, d }, five numbers ten times a second: seconds since t0, x, y, z, and 0, 1 or 2 for not up, up, inside the tube.
const K = 5, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const TURN = { least: 0.9, slow: 0.35, over: 0.3 }; // rad he comes round in one turn; rad/s below which he goes straight; s the course is taken over

export function readRide({ t0, n, d } = {}) {
  let from = 0; while (from < n && !(d[from * K + 4] > 0)) from++; if (!(n - from >= 5)) return null;
  const P = []; for (let i = from; i < n; i++) P.push({ t: t0 + d[i * K], s: d[i * K] - d[from * K], x: d[i * K + 1], y: d[i * K + 2], z: d[i * K + 3], tube: d[i * K + 4] === 2, v: 0, a: 0 });
  const N = P.length, near = (i, w) => { let a = i, b = i; while (a > 0 && P[i].s - P[a].s < w) a--; while (b < N - 1 && P[b].s - P[i].s < w) b++; return [P[a], P[b]]; };
  for (let i = 0; i < N; i++) { const [a, b] = near(i, 0.1), [c, e] = near(i, TURN.over / 2 + 0.05), ds = b.s - a.s || 1; P[i].v = Math.hypot(b.x - a.x, b.z - a.z) / ds; P[i].a = Math.atan2(e.z - c.z, e.x - c.x); }
  return { points: P, secs: P[N - 1].s, top: P.reduce((m, p) => p.v > m.v ? p : m), turns: turnsOf(P), tubes: tubesOf(P) };
}
// Turns: he comes round by more than least without going straight in between. at: the middle of it.
function turnsOf(P) {
  const out = []; let sum = 0, from = 0, way = 0; const end = i => { if (Math.abs(sum) >= TURN.least) { let half = 0, k = from; while (k < i && Math.abs(half) < Math.abs(sum) / 2) { k++; half += wrap(P[k].a - P[k - 1].a); } out.push({ at: k, by: sum }); } sum = 0; way = 0; };
  for (let i = 1; i < P.length; i++) { const da = wrap(P[i].a - P[i - 1].a), rate = da / Math.max(1e-3, P[i].s - P[i - 1].s), w = Math.abs(rate) < TURN.slow ? 0 : Math.sign(rate); if (way && w !== way) end(i - 1); if (w) { if (!way) from = i - 1; way = w; sum += da; } } end(P.length - 1); return out;
}
function tubesOf(P) { const out = []; let a = -1; for (let i = 0; i <= P.length; i++) if (P[i]?.tube) { if (a < 0) a = i; } else if (a >= 0) { const secs = P[i - 1].s - P[a].s; if (secs >= 0.3) out.push({ from: a, to: i - 1, secs }); a = -1; } return out; } // from the time on that counts on the card
// Where he was s seconds after he stood up, between the points.
export function rideAt({ points: P }, s, o = {}) { let a = 0, b = P.length - 1; s = clamp(s, 0, P[b].s); while (b - a > 1) { const m = a + b >> 1; if (P[m].s <= s) a = m; else b = m; } const p = P[a], q = P[b], f = clamp((s - p.s) / (q.s - p.s || 1), 0, 1); for (const k of ['t', 's', 'x', 'y', 'z', 'v']) o[k] = p[k] + (q[k] - p[k]) * f; o.a = p.a + wrap(q.a - p.a) * f; o.tube = p.tube; return o; }
// The moments that are marked, whole seconds, no more than most of them.
export function moments(secs, most = 5) { const step = [1, 2, 5, 10, 20, 30, 60, 120, 300].find(k => secs / k < most + 1) || 600, out = []; for (let s = step; s < secs - 0.25 * step; s += step) out.push(s); return out; }
