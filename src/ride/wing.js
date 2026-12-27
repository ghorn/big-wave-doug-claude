// A hand wing: lift and drag of an inflatable wing held at a sheet angle. The polar is a kite's, adjusted: no measured hand-wing polar was found (docs/RIDE.md).
import { AIR, clamp, dot, cross, set, smooth } from './math.js';
const D = Math.PI / 180; export const BEST = 14 * D, POWER = 18 * D;
// Lift and drag coefficients against the angle from zero lift, radians. Past 18 degrees lift stays flat and drag climbs; from about 40 degrees both follow a flat plate square to the wind.
export function polar(alpha) {
  const s = alpha < 0 ? -1 : 1, a = Math.abs(alpha), cl = Math.min(3.2 * a, 1), cd = 0.05 + 0.145 * cl * cl + 0.255 * smooth(18 * D, 27 * D, a), f = smooth(27 * D, 50 * D, a), n = 1.2 * Math.sin(Math.min(a, Math.PI - Math.min(a, Math.PI))); return [s * mix2(cl, n * Math.cos(a), f), mix2(cd, 0.05 + n * Math.sin(a), f)];
}
const mix2 = (a, b, f) => a + (b - a) * f;
// chord: unit vector from trailing to leading edge (level). normal: unit vector square to it, the way the wing pulls. wind: air velocity relative to the wing. Writes the force, returns the angle of attack.
const span = [0, 0, 0], w = [0, 0, 0];
export function wingForce(area, chord, normal, wind, out) {
  cross(chord, normal, span); const s = dot(wind, span); set(w, wind[0] - s * span[0], wind[1] - s * span[1], wind[2] - s * span[2]); const n = dot(w, normal), c = -dot(w, chord), V = Math.sqrt(n * n + c * c); if (V < 1e-6) { set(out, 0, 0, 0); return 0; }
  const alpha = Math.atan2(n, c), [cl, cd] = polar(alpha), q = 0.5 * AIR * V * area, L = q * cl, d = q * cd; // L times (square to the flow) times V, D along the flow
  for (let i = 0; i < 3; i++) out[i] = L * (c * normal[i] + n * chord[i]) + d * w[i]; return alpha;
}
