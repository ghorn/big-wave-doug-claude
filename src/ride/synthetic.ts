// Waters whose motion is known exactly, to test the vehicles on. No file of the wave engine is used here.
// Each is an ocean for createRide(): surface(), water(), bed(). See docs/RIDE.md for what the fields mean.
import { G } from './math.js';
import type { Air, Found, Ocean } from './ocean.js';
type Laws = Pick<Ocean, 'surface' | 'water'>;
const make = (f: Laws, bed: number): Ocean => ({ surface: f.surface, water: f.water, bed: () => bed });
// Still or streaming level water. current = [u, w] m/s.
export const flat = ({ level = 0, current = [0, 0], bed = -50 } = {}) => slope({ level, current, bed });
// Still water frozen in a tilted plane that falls `angle` radians toward +x: a hill of water. Its pressure grows square to the plane, as g cos(angle).
export function slope({ angle = 0, level = 0, current = [0, 0], bed = -1e4 } = {}) {
  const s = Math.sin(angle), c = Math.cos(angle), tan = s / c, [cu, cw] = current;
  return make({
    surface(x, y, z, t, hint, o) { const d = (y - level + tan * x) * c; o.d = d; o.x = x - d * s; o.y = y - d * c; o.z = z; o.nx = s; o.ny = c; o.nz = 0; o.u = cu * c; o.v = -cu * s; o.w = cw; o.ax = o.ay = o.az = 0; o.air = 0; o.rough = 0; return o; },
    water(x, y, z, t, o) { o.d = (y - level + tan * x) * c; o.wet = o.d < 0; o.u = cu * c; o.v = -cu * s; o.w = cw; o.air = 0; return o; },
  }, bed);
}
// One sine wave on deep water, by linear theory: height H crest to trough, period T s, running toward `dir` radians from +x, crest at the origin at t = 0. Second-order small: use gentle steepness.
export function sine({ height = 1, period = 6, dir = 0, bed = -200 } = {}) {
  const a = height / 2, om = 2 * Math.PI / period, k = om * om / G, cx = Math.cos(dir), cz = Math.sin(dir);
  const f: Laws & { speed: number; k: number; length: number } = { speed: om / k, k, length: 2 * Math.PI / k,
    surface(x, y, z, t, hint, o) {
      let X = x, Z = z, eta = 0, sl = 0, n = 1; // foot of the perpendicular, by a few fixed-point steps
      for (let i = 0; i < 4; i++) { const p = k * (X * cx + Z * cz) - om * t; eta = a * Math.cos(p); sl = -a * k * Math.sin(p); n = 1 / Math.sqrt(1 + sl * sl); const d = (y - eta) * n + ((X - x) * cx + (Z - z) * cz) * sl * n; X = x + d * sl * n * cx; Z = z + d * sl * n * cz; }
      const p = k * (X * cx + Z * cz) - om * t; eta = a * Math.cos(p); sl = -a * k * Math.sin(p); n = 1 / Math.sqrt(1 + sl * sl);
      o.nx = -sl * n * cx; o.ny = n; o.nz = -sl * n * cz; o.x = X; o.y = eta; o.z = Z; o.d = (x - X) * o.nx + (y - eta) * n + (z - Z) * o.nz;
      const uh = a * om * Math.cos(p), rate = a * om * Math.sin(p); o.u = uh * cx; o.w = uh * cz; o.v = rate + sl * uh; // rides with the surface exactly
      const ah = a * om * om * Math.sin(p); o.ax = ah * cx; o.az = ah * cz; o.ay = -a * om * om * Math.cos(p); o.air = 0; o.rough = 0; return o;
    },
    water(x, y, z, t, o) { const p = k * (x * cx + z * cz) - om * t, eta = a * Math.cos(p); o.d = y - eta; o.wet = o.d < 0; const e = a * om * Math.exp(k * Math.min(0, y - eta)); o.u = e * Math.cos(p) * cx; o.w = e * Math.cos(p) * cz; o.v = e * Math.sin(p); o.air = 0; return o; } };
  return Object.assign(make(f, bed), { speed: f.speed, k, length: f.length, size: f.length / 4.4, height: (x: number, z: number, t: number) => a * Math.cos(k * (x * cx + z * cz) - om * t) }); // size: so that he rides where the front is steepest
}
// A bore, the white water of a beach: water `depth` deep at rest is overrun by a step of `height`, running toward +x, its foot at the origin at t = 0. Speed and flow by the jump laws of shallow water (mass and momentum): C^2 = g h2 (h1 + h2) / (2 h1), u = C (1 - h1 / h). The front is `front` heights long.
export function bore({ depth = 0.4, height = 0.4, front = 4, foam = 0 } = {}) {
  const h1 = depth, h2 = depth + height, C = Math.sqrt(G * h2 * (h1 + h2) / (2 * h1)), L = front * height, at = (x: number, t: number) => { const q = Math.min(1, Math.max(0, (C * t - x) / L)), y = height * q * q * (3 - 2 * q); return [y, q > 0 && q < 1 ? -height * 6 * q * (1 - q) / L : 0, C * (1 - h1 / (h1 + y))]; };
  const f: Laws = {
    surface(x, y, z, t, hint, o) { let X = x, s = at(X, t); for (let i = 0; i < 6; i++) { const n = 1 / Math.sqrt(1 + s[1] ** 2), d = ((y - s[0]) - (x - X) * s[1]) * n; X += 0.7 * (x + d * s[1] * n - X); s = at(X, t); } const n = 1 / Math.sqrt(1 + s[1] ** 2); o.nx = -s[1] * n; o.ny = n; o.nz = 0; o.x = X; o.y = s[0]; o.z = z; o.d = (x - X) * o.nx + (y - s[0]) * n; o.u = s[2]; o.v = (s[2] - C) * s[1]; o.w = 0; const e = 0.02, b = at(X + e * s[2], t + e); o.ax = (b[2] - s[2]) / e; o.ay = ((b[2] - C) * b[1] - o.v) / e; o.az = 0; o.air = foam * Math.min(1, s[0] / height); o.rough = 0; return o; },
    water(x, y, z, t, o) { const s = at(x, t); o.d = y - s[0]; o.wet = o.d < 0; o.u = s[2]; o.v = (s[2] - C) * s[1] * Math.max(0, (y + h1) / (h1 + s[0])); o.w = 0; o.air = 0; return o; } };
  return Object.assign(make(f, -depth), { speed: C, flow: C * (1 - h1 / h2), length: L, size: height });
}
// Air: steady wind [u, v, w], or one step to `then` at time `at`, or a gust that lasts `last` seconds (ramps 0.3 s long).
export const steady = (u = 0, v = 0, w = 0): Air => (x, y, z, t, o) => { o[0] = u; o[1] = v; o[2] = w; return o; };
export const gust = (from: number[], to: number[], at: number, last = Infinity, ramp = 0.3): Air => (x, y, z, t, o) => { const f = Math.min(1, Math.max(0, (t - at) / ramp)) * Math.min(1, Math.max(0, (at + last + ramp - t) / ramp)); for (let i = 0; i < 3; i++) o[i] = from[i] + (to[i] - from[i]) * f; return o; };
