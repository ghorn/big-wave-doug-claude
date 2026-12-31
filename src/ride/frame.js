const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const frame = () => ({ n: new Float64Array([0, 1, 0]), t: new Float64Array([1, 0, 0]), b: new Float64Array([0, 0, 1]) });
// n: a normal, of any length; nose: a direction, need not lie in the surface. Straight up along n there is no such way: then the frame stays as it was
export function lay(n, nose, o = frame()) {
  const l = Math.hypot(n[0], n[1], n[2]), N = o.n, t = o.t, b = o.b; if (!(l > 1e-9)) return o; const x = n[0] / l, y = n[1] / l, z = n[2] / l, d = nose[0] * x + nose[1] * y + nose[2] * z, tx = nose[0] - d * x, ty = nose[1] - d * y, tz = nose[2] - d * z, m = Math.hypot(tx, ty, tz); if (!(m > 1e-6)) return o;
  N[0] = x; N[1] = y; N[2] = z; t[0] = tx / m; t[1] = ty / m; t[2] = tz / m; b[0] = t[1] * z - t[2] * y; b[1] = t[2] * x - t[0] * z; b[2] = t[0] * y - t[1] * x; return o;
}
export const edgeOf = (P, F) => Math.atan2(dot(P, F.b), dot(P, F.n)); // rad, + to his right; P: of any length
export const slopeOf = F => -F.b[1]; // g along b: how hard the slope turns him, + to his right. The sine of the lean of a flat board, whatever the load
export const aimOf = (F, edge, o = new Float64Array(3)) => { const c = Math.cos(edge), s = Math.sin(edge); for (let i = 0; i < 3; i++) o[i] = c * F.n[i] + s * F.b[i]; return o; };
export const along = dot; // of a vector, the part along an axis: along(P, F.n) is the load
export const leanOf = (v, right /* level, to his right */) => Math.atan2(dot(v, right), v[1]);
export const swing = (F, a, o = new Float64Array(3)) => { const c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < 3; i++) o[i] = c * F.t[i] + s * F.b[i]; return o; }; // the way in the surface that lies a rad to the right of his nose
export const swingOf = (v, F) => Math.atan2(dot(v, F.b), dot(v, F.t)); // and back: how far to the right of his nose a way lies, once it is laid in the surface
// Straight down the face, laid in the surface. Level water has no such way, so a little of `toward shore` is always in it: on 14 degrees of slope it is a quarter, on level water it is all. No switch between them
const SHORE = 0.06;
export const downOf = (F, o = new Float64Array(3)) => { const x = SHORE, y = -1, d = x * F.n[0] + y * F.n[1]; o[0] = x - d * F.n[0]; o[1] = y - d * F.n[1]; o[2] = -d * F.n[2]; return o; };
export const pitchOf = (v, ahead /* level, toward the nose */) => Math.atan2(dot(v, ahead), v[1]);
