// A hand wing: lift and drag of an inflatable wing held at a sheet angle. The polar is a kite's, adjusted: no measured hand-wing polar was found (docs/RIDE.md).
import { AIR, clamp, dot, cross, set, smooth, type Vec } from './math.js';
const D = Math.PI / 180; export const BEST = 14 * D, POWER = 18 * D;
// Lift and drag coefficients against the angle from zero lift, radians. Past 18 degrees lift stays flat and drag climbs; from about 40 degrees both follow a flat plate square to the wind.
// mean: the same angle as the flow over the wing knows it, some chords late; stall goes by it, lift by the angle of the moment. sweep: how fast the trailing edge beats to and fro over the wind speed, as the Strouhal number f A / U of a steady beat. A beating wing stalls later and at more lift: PUMP holds the measured means (docs/RIDE.md).
export const PUMP = { lift: 2.45, drag: 0.15, from: 0.02, full: 0.06, most: 0.27, last: 4 }, SLOPE = 3.2;
// The flow over a wing that is worked: chord, m; mean: the angle it knows, null before the first look; beat: of the edge over the wind, squared; edge: speed of the trailing edge, m/s
export interface Stream { chord: number; mean: number | null; beat: number; edge: number }
export const ceiling = (sweep: number) => 1 + PUMP.lift * Math.min(sweep, PUMP.most);
export function polar(alpha: number, mean = alpha, sweep = 0) {
  const s = mean < 0 ? -1 : 1, m = Math.abs(mean), a = m + clamp(s * alpha - m, -0.3, 0.3), top = ceiling(sweep), late = (top - 1) / SLOPE, f = smooth(27 * D + late, 50 * D + late, m), cl = Math.min(SLOPE * m, top) + SLOPE * (a - m) * (1 - f);
  const cd = 0.05 + 0.145 * cl * cl + PUMP.drag * smooth(PUMP.from, PUMP.full, sweep) + 0.255 * smooth(18 * D + late, 27 * D + late, m), n = 1.2 * Math.sin(Math.min(m, Math.PI - Math.min(m, Math.PI))); return [s * mix2(cl, n * Math.cos(m), f), mix2(cd, 0.05 + n * Math.sin(m), f)];
}
const mix2 = (a: number, b: number, f: number) => a + (b - a) * f;
// chord: unit vector from trailing to leading edge (level). normal: unit vector square to it, the way the wing pulls. wind: air velocity relative to the wing. Writes the force, returns the angle of attack.
const span = [0, 0, 0], w = [0, 0, 0];
export function wingForce(area: number, chord: Vec, normal: Vec, wind: Vec, out: Vec, air: Stream | null = null, h = 0): number {
  cross(chord, normal, span); const s = dot(wind, span); set(w, wind[0] - s * span[0], wind[1] - s * span[1], wind[2] - s * span[2]); const n = dot(w, normal), c = -dot(w, chord), V = Math.sqrt(n * n + c * c); if (V < 1e-6) { set(out, 0, 0, 0); return 0; }
  const alpha = Math.atan2(n, c); if (air) { const f = 1 - Math.exp(-h * V / (PUMP.last * air.chord)); air.mean! += (alpha - (air.mean ??= alpha)) * f; air.beat += ((air.edge / V) ** 2 - air.beat) * f; } const [cl, cd] = air ? polar(alpha, air.mean!, Math.sqrt(air.beat) / 2.22) : polar(alpha), q = 0.5 * AIR * V * area, L = q * cl, d = q * cd; // L times (square to the flow) times V, D along the flow
  for (let i = 0; i < 3; i++) out[i] = L * (c * normal[i] + n * chord[i]) + d * w[i]; return alpha;
}
