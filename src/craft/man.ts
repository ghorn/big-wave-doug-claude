// Who has come off and floats: a body of `mass` kg that the water carries and drags along. Drawn as a swimmer. It only reads the ocean.
import { G, RHO, clamp } from '../ride/math.js';
import type { Found, Ocean } from '../ride/ocean.js';
export interface Man { mass: number; p: number[]; v: number[]; o: Partial<Found>; deep: number }
const SIDE = 0.45, VOLUME = 1.13; // m2 of a body across the flow times its drag (a man lying across a stream: about 1.0 times 0.45) [T]; litres for each kilogram: a man with air in his lungs about 1.02, a vest of 80 to 100 N lifts as much as 0.11 more [T, A]
export class Man {
  constructor({ mass, p, v }: { mass: number; p: number[]; v: number[] }) { this.mass = mass; this.p = [...p]; this.v = [...v]; this.o = { body: true }; this.deep = 0; }
  step(t: number, h: number, ocean: Ocean) {
    const { p, v, o, mass } = this, w = ocean.water(p[0], p[1], p[2], t, o as Found), wet = clamp(0.5 - w.d / 0.5, 0, 1), rho = RHO * (1 - (w.air || 0)); if (w.wet) this.deep = -w.d; else this.deep = Math.max(0, this.deep - h); if (!wet) { v[1] -= G * h; for (let i = 0; i < 3; i++) p[i] += v[i] * h; return; }
    const x = v[0] - (o.u || 0), y = v[1] - (o.v || 0), z = v[2] - (o.w || 0), l = Math.hypot(x, y, z), k = 0.5 * rho * SIDE * wet * l / (mass * 1.5), f = 1 / (1 + k * h); // half of his mass again is water that goes with him
    v[0] = (o.u || 0) + x * f; v[1] = (o.v || 0) + y * f + (rho * VOLUME / RHO * wet - 1) * G / 1.5 * h; v[2] = (o.w || 0) + z * f; const bed = ocean.bed(p[0], p[2]) + 0.25; for (let i = 0; i < 3; i++) p[i] += v[i] * h; if (p[1] < bed) { p[1] = bed; v[1] = Math.max(0, v[1]); v[0] *= 0.9; v[2] *= 0.9; }
  }
}
