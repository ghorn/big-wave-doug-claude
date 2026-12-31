// Helpers of the vehicle tests: a ride on a made water, and its total energy.
import { createRide } from '../../src/ride/index.js'; import { flat, steady } from '../../src/ride/synthetic.js';
export const G = 9.81, CRAFT = [['surf', 'short'], ['surf', 'gun'], ['surf', 'tow'], ['surffoil', 'freeride'], ['surffoil', 'fast'], ['wing', 'freeride']];
export function ride({ kind = 'surf', gear = 'short', ocean = flat(), air = steady(), stance = 1, at = {}, time = 5, dt = 1 / 60, intent = {}, watch, frames, through = false }) {
  const r = createRide({ kind, gear, ocean, air, stance }); r.reset({ start: 'stand', speed: 8, ...at }); let t = at.t ?? 0, i = 0; const end = t + time;
  while (t < end - 1e-9 && (through || r.mode !== 'swim')) { const d = Math.min(frames ? frames[i % frames.length] : dt, end - t); r.step(t, d, typeof intent === 'function' ? intent(t, r) : intent); t += d; i++; watch?.(r, t); }
  r.lasted = t - (at.t ?? 0); return r;
}
export function energy(r) { let e = r.mb * G * r.X[1] + r.mr * G * r.Xr[1]; const w = r.W; for (let i = 0; i < 3; i++) e += 0.5 * (r.mb * r.V[i] ** 2 + r.mr * r.Vr[i] ** 2 + r.I[i] * w[i] ** 2); return e - r.Ixy * w[0] * w[1]; }
export const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
