// The rider's balance: one inverted pendulum per axis over a foot base, a delayed reflex, and a target lean from the thumb.
// Pure state and arithmetic, no page and no water. Used by the stand-in ride; docs/CONTROLS.md explains the law and what was changed from the notes.
import { clamp, mix } from './intent.js';
export const G0 = 9.81;
export const ease = (x: number): number => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

// Reflex gain corrected for load n (in g) and mass height h: the same legs, a harder pendulum.
export const gainNow = (G: number, h: number, n: number): number => 1 + (G - 1) * h / Math.max(n, 0.8);
// How far the foot point moves for a full thumb. Above G = 1.4 a held thumb settles at 80% of the base; below 1 the thumb is a push.
export function reach(G: number, Ge: number, um: number): number {
  const high = 0.8 * um * (Ge - 1), low = PUSH.low * um;
  return G >= 1.4 ? high : G <= 1 ? low : mix(low, high, (G - 1) / 0.4);
}

export const PUSH = { low: 0.6 }; // share of the foot base that a full thumb pushes when he cannot stand by himself
export const HIP = { reach: 0.06, time: 0.3 }; // metres of extra foot point, seconds out and then seconds repaid

export interface Step { h: number; hWas?: number; ax?: number; shove?: number; az?: number; target?: number; seek?: number; G?: number; hip?: number; deck?: number | null; arms?: number }
// um: half the foot base, m. lean, v: angle, and speed of the mass over the feet. xi: where he falls to, m. u, push: the foot point, and all he pushes with. r: how far the mass is out, m. n: load, g
export interface Axis { um: number; delay: number; past: Float64Array; lean: number; lean0: number; v: number; xi: number; u: number; push: number; r: number; n: number; felt: number; i: number; seen: number; throwAt: number; throwBy: number; ready: boolean }
export class Axis {
  constructor(um: number, delay = 0.1) { this.um = um; this.delay = delay; this.past = new Float64Array(256); this.reset(); }
  reset(lean = 0) { this.lean = this.lean0 = lean; this.v = 0; this.xi = 0; this.u = 0; this.push = 0; this.r = 0; this.felt = 0; this.i = 0; this.seen = 0; this.throwAt = 0; this.throwBy = 0; this.ready = true; }
  // lean: angle of the body from world up, positive to starboard (or forward). ax: acceleration of the feet that his own board makes, m/s2;
  // shove: any other push on the body, as an acceleration of it (a gust in the wing); az: gravity plus the upward acceleration of the feet.
  // All three tilt and stretch the gravity he balances against. seek: metres the feet move to throw the body the other way, from the bank hold; arms: metres that a swing of the upper body can add when the feet run out; target -1..1; deck: tilt of the deck from world up.
  step(dt: number, { h, hWas = h, ax = 0, shove = 0, az = G0, target = 0, seek = 0, G = 2, hip = 0, deck = null, arms = 0 }: Step): number {
    // He knows what his own board is doing, but a shove reaches the reflex blurred over 0.1 s, and his own lean is 0.1 s old.
    this.felt += (shove - this.felt) * (1 - Math.exp(-dt / 0.1)); const across = ax - shove;
    const g = Math.max(Math.hypot(across, az), 0.05 * G0), n = g / G0, down = Math.atan2(across, az), feltDown = Math.atan2(ax - this.felt, az), w = Math.sqrt(g / h);
    this.v *= hWas / h; // angular momentum about the feet is kept when the legs change length
    const r = h * Math.sin(this.lean - down);
    this.past[this.i & 255] = h * this.lean + this.v / w; const back = Math.min(this.delay / dt, 254), k = Math.floor(back), have = Math.min(this.i, 255); // read back between two stored steps
    const at = (b: number) => b > have ? h * this.lean0 : this.past[(this.i - b) & 255], xiLate = mix(at(k), at(k + 1), back - k) - h * feltDown; this.i++;
    if (Math.abs(hip) < 0.2) this.ready = true;
    if (Math.abs(hip) > 0.35 && this.ready && this.throwAt <= 0) { this.throwAt = 2 * HIP.time; this.throwBy = clamp(hip); this.ready = false; }
    let extra = 0; if (this.throwAt > 0) { extra = -HIP.reach * this.throwBy * (this.throwAt > HIP.time ? 1 : -1); this.throwAt -= dt; }
    const um = this.um, Ge = gainNow(G, h, n); let ask = Ge * xiLate - reach(G, Ge, um) * clamp(target) - seek;
    if (deck !== null) { const off = deck - down, over = Math.abs(off) - 0.35; if (over > 0) ask += Math.sign(off) * over * 3 * um; } // ankles run out past 20 degrees: weight runs to the low edge
    const foot = az < 0.05 * G0 ? 0 : clamp(ask, -um, um), u = foot + extra + (az < 0.05 * G0 ? 0 : clamp(ask - foot, -arms, arms));
    // Exact for u and gravity held over the step.
    const a = (r + this.v / w - u) * Math.exp(w * dt), b = (r - this.v / w - u) * Math.exp(-w * dt), r1 = u + (a + b) / 2;
    this.v = w * (a - b) / 2; this.lean = down + Math.asin(clamp(r1 / h, -0.999, 0.999));
    this.u = foot; this.push = u; this.r = r1; this.n = n; this.xi = r1 + this.v / w; return u;
  }
  get spare() { return 1 - Math.abs(this.xi) / this.um; } // under 0: the feet alone can no longer save him
}
