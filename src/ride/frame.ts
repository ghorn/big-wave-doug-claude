// The frame of a path on a surface (Darboux: a Frenet frame that knows the surface), made here and nowhere else. Everything in it is a vector in the WORLD, x toward the shore, y up, or a number along one of its axes. Pure: no memory, no smoothing; who calls it keeps those (`feels` in rider.js). docs/FRAME.md; which feature uses which frame: docs/CONTROLS.md.
//   n   square to the water, out of it.      t   the way of the board's nose, in the water's surface.      b = t x n   to his right, in the surface
//       b is to the RIGHT. In textbooks the third axis is n x t, to the left: there the bend of the path in the surface and its twist have the other sign
//       t is the nose and not the way through the water: it stays known when he is slow, and the edge is an angle about the board. Between the two lies the slip, 2 to 7 degrees; the turn, across the way, comes out less than 1 percent wrong by it
//   P   what the water pushes with through the board, over the mass it moves (rider and board), in g. Pn = P.n the load, Pb = P.b the push of the rail to the side, Pt = P.t drag, less than 0
//       edge got = atan2(Pb, Pn): 0 wherever the board pushes square to the water, however steep the slope and however light or heavy he is
//   turn on the face = Pb + slope, in g, + to his right: what the rail turns and what the slope turns. slope = g.b = -b[1]: with no thumb this alone turns him down the wave
//   aim  where his body should stand for a wished edge: n turned by the edge about t. No plumb line in it
//   lean(v, right)  only here does an angle from the plumb line come out again: the way to say a direction to the table of reflexes, which knows no other. The same measure as lat[0] and bankRef
import type { Vec } from './math.js';
const dot = (a: ArrayLike<number>, b: ArrayLike<number>) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export interface Frame { n: Vec; t: Vec; b: Vec }
export const frame = (): Frame => ({ n: new Float64Array([0, 1, 0]), t: new Float64Array([1, 0, 0]), b: new Float64Array([0, 0, 1]) });
// n: a normal, of any length; nose: a direction, need not lie in the surface. Straight up along n there is no such way: then the frame stays as it was
export function lay(n: ArrayLike<number>, nose: ArrayLike<number>, o: Frame = frame()): Frame {
  const l = Math.hypot(n[0], n[1], n[2]), N = o.n, t = o.t, b = o.b; if (!(l > 1e-9)) return o; const x = n[0] / l, y = n[1] / l, z = n[2] / l, d = nose[0] * x + nose[1] * y + nose[2] * z, tx = nose[0] - d * x, ty = nose[1] - d * y, tz = nose[2] - d * z, m = Math.hypot(tx, ty, tz); if (!(m > 1e-6)) return o;
  N[0] = x; N[1] = y; N[2] = z; t[0] = tx / m; t[1] = ty / m; t[2] = tz / m; b[0] = t[1] * z - t[2] * y; b[1] = t[2] * x - t[0] * z; b[2] = t[0] * y - t[1] * x; return o;
}
export const edgeOf = (P: ArrayLike<number>, F: Frame): number => Math.atan2(dot(P, F.b), dot(P, F.n)); // rad, + to his right; P: of any length
export const slopeOf = (F: Frame): number => -F.b[1]; // g along b: how hard the slope turns him, + to his right. The sine of the lean of a flat board, whatever the load
export const aimOf = (F: Frame, edge: number, o: Vec = new Float64Array(3)): Vec => { const c = Math.cos(edge), s = Math.sin(edge); for (let i = 0; i < 3; i++) o[i] = c * F.n[i] + s * F.b[i]; return o; };
export const along = dot; // of a vector, the part along an axis: along(P, F.n) is the load
export const leanOf = (v: ArrayLike<number>, right: ArrayLike<number> /* level, to his right */): number => Math.atan2(dot(v, right), v[1]);
export const swing = (F: Frame, a: number, o: Vec = new Float64Array(3)): Vec => { const c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < 3; i++) o[i] = c * F.t[i] + s * F.b[i]; return o; }; // the way in the surface that lies a rad to the right of his nose
export const swingOf = (v: ArrayLike<number>, F: Frame): number => Math.atan2(dot(v, F.b), dot(v, F.t)); // and back: how far to the right of his nose a way lies, once it is laid in the surface
// Straight down the face, laid in the surface. Level water has no such way, so a little of `toward shore` is always in it: on 14 degrees of slope it is a quarter, on level water it is all. No switch between them
const SHORE = 0.06;
export const downOf = (F: Frame, o: Vec = new Float64Array(3)): Vec => { const x = SHORE, y = -1, d = x * F.n[0] + y * F.n[1]; o[0] = x - d * F.n[0]; o[1] = y - d * F.n[1]; o[2] = -d * F.n[2]; return o; };
export const pitchOf = (v: ArrayLike<number>, ahead: ArrayLike<number> /* level, toward the nose */): number => Math.atan2(dot(v, ahead), v[1]);
