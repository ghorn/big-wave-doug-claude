import { railCurve } from './laws.js';
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const frame = () => ({ n: new Float64Array([0, 1, 0]), t: new Float64Array([1, 0, 0]), b: new Float64Array([0, 0, 1]) });
// n: a normal, of any length; nose: a direction, need not lie in the surface. Straight up along n there is no such way: then the frame stays as it was
export function lay(n, nose, o = frame()) {
  tryLay(n, nose, o);
  return o;
}
// A held basis is intentional for continuity. Measurements must be able
// to distinguish it from a newly defined direction on the current face.
export function tryLay(n, nose, o) {
  const l = Math.hypot(n[0], n[1], n[2]), N = o.n, t = o.t, b = o.b; if (!(l > 1e-9)) return false; const x = n[0] / l, y = n[1] / l, z = n[2] / l, d = nose[0] * x + nose[1] * y + nose[2] * z, tx = nose[0] - d * x, ty = nose[1] - d * y, tz = nose[2] - d * z, m = Math.hypot(tx, ty, tz); if (!(m > 1e-6)) return false;
  N[0] = x; N[1] = y; N[2] = z; t[0] = tx / m; t[1] = ty / m; t[2] = tz / m; b[0] = t[1] * z - t[2] * y; b[1] = t[2] * x - t[0] * z; b[2] = t[0] * y - t[1] * x; return true;
}
// Signed nose turn on the face, radians toward b. Carry the previous tangent
// by the shortest rotation between normals, with no extra spin around n.
// The carried vector is t0 - a*(n0+n). Its n component drops out below.
// An antipodal pair has no unique shortest rotation.
export function faceTurn(n0, t0, { n, t, b }) {
  const d = 1 + dot(n0, n);
  if (d < 1e-8) return NaN;
  const a = dot(t0, n) / d;
  return Math.atan2(a * dot(n0, b) - dot(t0, b), dot(t0, t) - a * dot(n0, t));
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

// The hull solve finishes AFTER reflex(). Its force belongs to the previous sample's
// face and heading. Resolve there first. Averaging world vectors and projecting onto a
// slower normal invents rail force when the wave pitches or the board changes course.
export function pushSense() {
  return {
    hands: NaN, feet: NaN, blended: NaN, onFeet: NaN,
    bendRaw: NaN, bendLimited: NaN, gapRate: NaN, vertical: NaN, gapFelt: NaN, contact: frame(), ready: false, valid: false, running: false,
    contactSpeed: 0, curveSpeed: NaN, rawCurve: 0, shownCurve: 0,
    raw: new Float64Array(3), normal: new Float64Array(3),
    felt: new Float64Array(3), shown: new Float64Array(3)
  };
}
function resolve(out, axes, v) {
  for (let i = 0; i < 3; i++) out[i] = v[0] * axes.t[i] + v[1] * axes.n[i] + v[2] * axes.b[i];
}
export function losePush(F) {
  const s = F.sense;
  s.ready = s.valid = s.running = false;
  s.curveSpeed = NaN;
  s.contactSpeed = s.rawCurve = s.shownCurve = 0;
  s.felt.fill(0);
  s.shown.fill(0);
  for (let i = 0; i < 3; i++) F.P[i] = F.Q[i] = 0;
}
export function followPush(F, water,
  nose, force, felt, shown, speed = 0) {
  const s = F.sense, at = s.contact;
  s.valid = s.ready;
  s.curveSpeed = s.valid ? s.contactSpeed : NaN;
  s.contactSpeed = speed;
  if (s.valid) {
    s.raw.set(force);
    s.normal.set(at.n);
  }
  // While dry the actual hull force is zero. Age both filters continuously
  // through a flight, so the first impact cannot bypass their time constants.
  if (s.valid || s.running) {
    const drag = s.valid ? dot(force, at.t) : 0, load = s.valid ? dot(force, at.n) : 0, rail = s.valid ? dot(force, at.b) : 0;
    for (let i = 0; i < 3; i++) {
      const x = i === 0 ? drag : i === 1 ? load : rail;
      s.felt[i] = s.running ? s.felt[i] + felt * (x - s.felt[i]) : x;
      s.shown[i] = s.running ? s.shown[i] + shown * (x - s.shown[i]) : x;
    }
    // Form curvature before smoothing. A filtered push divided by today's
    // U² misreads even a constant radius under acceleration or braking.
    s.rawCurve = s.valid ? railCurve(rail, s.curveSpeed) : 0;
    s.shownCurve = s.running ? s.shownCurve + shown * (s.rawCurve - s.shownCurve) : s.rawCurve;
    s.running = true;
  }
  // Keep world-space endpoints for the existing controller and 3D view, but both
  // filters now describe forces along the same three axes the rider actually uses.
  resolve(F.P, F, s.felt);
  resolve(F.Q, F, s.shown);
  const aligned = !!water && tryLay(water, nose, at);
  s.ready = !!water;
  return aligned;
}
