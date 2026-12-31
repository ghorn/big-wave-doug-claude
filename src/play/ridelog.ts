// What the large map tells about a ride, from the line src/play/earlier.js keeps of it. No page in here.
// A line: { t0, n, d }, five numbers ten times a second: seconds since t0, x, y, z, and 0, 1 or 2 for not up, up, inside the tube.
import { CONTACT } from '../field.js';
const K = 5, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x;
import type { WaveField } from '../field.js';
export interface Point { t: number; s: number; x: number; y: number; z: number; tube: boolean; v: number; a: number }
interface Kept { t0: number; n: number; d: ArrayLike<number> }
// How high up the face, see faceOf()
export interface Face { up: number; of: number; part: number }
type Faced = Pick<WaveField, 'contactMany'> & { open?: boolean; def?: object & { reach?: number } };
export type Read = NonNullable<ReturnType<typeof readRide>>;
const OVER = 0.3; // s the course is taken over. His turns are found in turns.js

export function readRide({ t0, n, d }: Kept = {} as Kept) {
  let from = 0; while (from < n && !(d[from * K + 4] > 0)) from++; if (!(n - from >= 5)) return null;
  const P: Point[] = []; for (let i = from; i < n; i++) P.push({ t: t0 + d[i * K], s: d[i * K] - d[from * K], x: d[i * K + 1], y: d[i * K + 2], z: d[i * K + 3], tube: d[i * K + 4] === 2, v: 0, a: 0 });
  const N = P.length, near = (i: number, w: number) => { let a = i, b = i; while (a > 0 && P[i].s - P[a].s < w) a--; while (b < N - 1 && P[b].s - P[i].s < w) b++; return [P[a], P[b]]; };
  for (let i = 0; i < N; i++) { const [a, b] = near(i, 0.1), [c, e] = near(i, OVER / 2 + 0.05), ds = b.s - a.s || 1; P[i].v = Math.hypot(b.x - a.x, b.z - a.z) / ds; P[i].a = Math.atan2(e.z - c.z, e.x - c.x); }
  return { points: P, secs: P[N - 1].s, top: P.reduce((m, p) => p.v > m.v ? p : m), tubes: tubesOf(P) };
}
function tubesOf(P: Point[]) { const out = []; let a = -1; for (let i = 0; i <= P.length; i++) if (P[i]?.tube) { if (a < 0) a = i; } else if (a >= 0) { const secs = P[i - 1].s - P[a].s; if (secs >= 0.3) out.push({ from: a, to: i - 1, secs }); a = -1; } return out; } // from the time on that counts on the card
// Where he was s seconds after he stood up, between the points.
export function rideAt({ points: P }: { points: Point[] }, s: number, o = {} as Point) { let a = 0, b = P.length - 1; s = clamp(s, 0, P[b].s); while (b - a > 1) { const m = a + b >> 1; if (P[m].s <= s) a = m; else b = m; } const p = P[a], q = P[b], f = clamp((s - p.s) / (q.s - p.s || 1), 0, 1); for (const k of ['t', 's', 'x', 'y', 'z', 'v'] as const) o[k] = p[k] + (q[k] - p[k]) * f; o.a = p.a + wrap(q.a - p.a) * f; o.tube = p.tube; return o; }
// The moments that are marked, whole seconds, no more than most of them.
export function moments(secs: number, most = 5) { const step = [1, 2, 5, 10, 20, 30, 60, 120, 300].find(k => secs / k < most + 1) || 600, out = []; for (let s = step; s < secs - 0.25 * step; s += step) out.push(s); return out; }

// How high up the face: the water ahead of him down to the trough and behind him up to the crest, asked of the sea itself at that moment. L: size of the wave there. { up: m above the trough, of: m from trough to crest, part: 0 to 1 }, null where there is no face.
const SIDE = 13, MANY = 2 * SIDE + 1, pts = new Float64Array(MANY * 3), got = new Float64Array(MANY * CONTACT.stride); // the places lie closer together near him
export function faceOf(field: Faced, t: number, x: number, y: number, z: number, L = 20, o = {} as Face): Face | null {
  if (field.open || !field.def?.reach) return null; const reach = Math.max(20, 3 * L); for (let i = 0; i < MANY; i++) { const u = i / SIDE - 1; pts[i * 3] = x + u * Math.abs(u) ** 0.6 * reach; pts[i * 3 + 1] = 99; pts[i * 3 + 2] = z; } field.contactMany(pts, t, got, MANY);
  const h = (i: number) => got[i * CONTACT.stride]; let low = h(SIDE), high = Math.max(low, y); for (let i = SIDE + 1; i < MANY; i++) low = Math.min(low, h(i)); for (let i = SIDE - 1; i >= 0; i--) high = Math.max(high, h(i)); if (!(high - low > 0.3)) return null; o.up = Math.max(0, y - low); o.of = high - low; o.part = Math.min(1, o.up / o.of); return o;
}
