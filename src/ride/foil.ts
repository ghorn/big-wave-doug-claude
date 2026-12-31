// Hydrofoil: front wing in two halves, stabiliser, mast. Laws from docs/RIDE.md (attached lift, surface effect, drag rise, stall, ventilation, lift lag, downwash).
import { RHO, clamp, smooth } from './math.js';
import type { Ride } from './index.js';
import type { FoilPart } from './gear.js';
const OSWALD = 0.65, D15 = Math.PI / 12, D5 = Math.PI / 36, D4 = Math.PI / 45;
export const slopeOf = (A: number) => 2 * Math.PI * A / (2 + Math.sqrt(A * A + 4));
export const nearSurface = (h: number) => 1 - 0.45 * Math.exp(-Math.pow(Math.max(0, h), 0.7)); // h in chords
export const dragOf = (cl: number, A: number) => 0.010 + cl * cl / (Math.PI * A * OSWALD) + 0.9 * Math.max(0, Math.abs(cl) - 0.85) ** 2;
// f: its numbers. z: the lagging lift of both halves; stall, vent: 0..1, vent[2] the mast's; old: share under water at the last sub-step, -1 not yet known; eps: downwash at the tail; fresh, quick: no memory of the flow, once or for good. load is not used
export interface Foil { f: FoilPart; at: number[]; tilt: number; tail: number; mastX: number; span: number; c: number; a: number; at2: number; A2: number; c2: number; added: number; z: Float64Array; stall: Float64Array; vent: Float64Array; old: Float64Array; eps: number; quick: boolean; fresh: boolean; lift: number; depth: number; load: number; speed: number; alpha: number; CL: number; side: number }
export class Foil {
  // at: point of the fuselage under the front wing's quarter chord, body axes. tilt: angle of the zero-lift line to the deck; tail: stabiliser angle to the front wing.
  constructor(f: FoilPart, at: number[], { tilt = 0.03, tail = -6 * Math.PI / 180, mastX = -0.1, aspect = 6 } = {}) {
    this.f = f; this.at = at; this.tilt = tilt; this.tail = tail; this.mastX = at[0] + mastX; this.span = Math.sqrt(f.area * f.aspect); this.c = f.area / this.span; this.a = slopeOf(f.aspect); this.at2 = slopeOf(aspect); this.A2 = aspect; this.c2 = Math.sqrt(f.stab / aspect);
    this.added = RHO * Math.PI * this.c * this.c / 4 * this.span; this.z = new Float64Array(4); this.stall = new Float64Array(2); this.vent = new Float64Array(3); this.eps = 0; this.old = new Float64Array(2); this.quick = false; this.reset();
  }
  reset() { this.z.fill(0); this.stall.fill(0); this.vent.fill(0); this.eps = 0; this.lift = 0; this.depth = 0; this.load = 0; this.old.fill(-1); this.fresh = true; this.speed = 0; this.alpha = 0; this.CL = 0; this.side = 0; }
  // k: the body. water: k.wet[0..2] hold velocity at the left half, right half and stabiliser (body axes) and the surface plane is k.sheet (normal, offset).
  apply(k: Ride, dt: number) {
    const { f, at, a, c, span, z, stall, vent } = this, P = k.sheet, V = k.vb, W = k.wb, depth = (x: number, y: number, zz: number) => P[3] - (P[0] * x + P[1] * y + P[2] * zz), quick = this.quick || this.fresh; let total = 0, CL = 0, halves = 0;
    const ct = Math.cos(this.tilt), st = Math.sin(this.tilt), yf = at[1]; this.depth = depth(at[0], yf, 0) / Math.max(0.2, P[1]);
    for (let j = 0; j < 2; j++) {
      const zz = (j ? 1 : -1) * 0.212 * span, u = k.flow[j], h = depth(at[0], yf, zz), wet = clamp(0.5 + h / (0.5 * span * Math.abs(P[2]) + 0.04), 0, 1); if (wet <= 0) { z[j * 2] = z[j * 2 + 1] = 0; stall[j] = 0; vent[j] = 1; this.old[j] = 0; continue; }
      const vx = V[0] + W[1] * zz - W[2] * yf - u[0], vy = V[1] + W[2] * at[0] - W[0] * zz - u[1], U = Math.sqrt(vx * vx + vy * vy) + 1e-6, X = vx * ct + vy * st, Y = -vx * st + vy * ct, alpha = Math.atan2(-Y, X), aa = Math.abs(alpha + (k.flap ? k.flap[j] / 2 : 0)) /* a flap brings the stall nearer by about half its angle */, q = 0.5 * RHO * (1 - u[3]) * U * U * f.area / 2;
      const cl0 = a * (clamp(alpha, -0.7, 0.7) + (k.flap ? k.flap[j] : 0)) * nearSurface(h / c) * wet, r = U / c * 2, s = quick ? 1 : 0; // lift lag: half at once, the rest with two decays in half chords travelled
      z[j * 2] += (0.165 * cl0 - z[j * 2]) * (s || 1 - Math.exp(-0.0455 * r * dt)); z[j * 2 + 1] += (0.335 * cl0 - z[j * 2 + 1]) * (s || 1 - Math.exp(-0.3 * r * dt)); const att = 0.5 * cl0 + z[j * 2] + z[j * 2 + 1];
      const goal = clamp(stall[j], smooth(0.209, 0.279, aa), smooth(0.14, 0.175, aa)); stall[j] += (goal - stall[j]) * (s || 1 - Math.exp(-U / (4 * c) * dt));
      const out = wet < 0.97, air = out && aa > D4 ? 1 : !out && aa < D5 * 1.6 ? 0 : vent[j]; vent[j] += (air - vent[j]) * (s || 1 - Math.exp(-U / (4 * c) * dt));
      const S = stall[j], K = 1 - 0.65 * vent[j], cn = 1.8 * Math.sin(alpha) * wet, cl = ((1 - S) * att + S * cn * Math.cos(alpha)) * K, cd = (1 - S) * dragOf(att, f.aspect) * (0.3 + 0.7 * wet) + S * (Math.abs(cn * Math.sin(alpha)) + 0.01);
      const lx = -vy / U, ly = vx / U, slope = q * a * 0.5 * (1 - S) * K * wet / U + q * S * 1.8 / U; // lift stands square to the flow
      const m = this.added / 2 * wet, was = this.old[j] < 0 ? m : Math.min(m, this.added / 2 * this.old[j]); this.old[j] = wet;
      k.press(at[0], yf, zz, lx, ly, 0, q * cl, slope, 0, 0, 0, 0); k.press(at[0], yf, zz, 0, 1, 0, 0, 0, m, was, vy, u[4]); k.push(at[0], yf, zz, -q * cd * vx / U, -q * cd * vy / U, 0); total += q * cl; CL += att * K / 2; this.speed = halves++ ? (this.speed + U) / 2 : U; // the same from both sides, or a ride and its mirror image would part
      if (j === 0) this.alpha = alpha; else this.alpha = (this.alpha + alpha) / 2;
    }
    this.fresh = false; this.CL = CL; const U = this.speed || 0.1; this.eps += (2 * CL / (Math.PI * f.aspect) - this.eps) * (quick ? 1 : 1 - Math.exp(-U / f.arm * dt));
    { const x = at[0] - f.arm, u = k.flow[2], h = depth(x, yf, 0), wet = clamp(0.5 + h / 0.04, 0, 1); if (wet > 0) { const vx = V[0] - W[2] * yf - u[0], vy = V[1] + W[2] * x - u[1], U = Math.sqrt(vx * vx + vy * vy) + 1e-6, i = this.tilt + this.tail, al = clamp(Math.atan2(-vy, Math.abs(vx)) + i + (k.flap ? k.flap[2] : 0) - this.eps, -1.2, 1.2), s = smooth(0.209, 0.279, Math.abs(al)), cl = ((1 - s) * this.at2 * al * nearSurface(h / this.c2) + s * 1.8 * Math.sin(al)) * wet, cd = (1 - s) * dragOf(Math.min(1.2, Math.abs(cl)), this.A2) + s * 1.8 * Math.sin(al) ** 2, q = 0.5 * RHO * (1 - u[3]) * U * U * f.stab;
      const L = q * cl, D = q * cd + L * this.eps, lx = -vy / U, ly = vx / U; k.press(x, yf, 0, lx, ly, 0, L, q * this.at2 * (1 - s) * wet / U, 0, 0, 0, 0); k.push(x, yf, 0, -D * vx / U, -D * vy / U, 0); total += L;
      const dp = q / f.stab * f.drag * wet; k.push(at[0] - 0.2, yf, 0, -dp * vx / U, -dp * vy / U, 0); } }
    { // mast: a surface-piercing strut from the fuselage up to the water or the board
      const x = this.mastX, h = clamp(depth(x, yf, 0) / Math.max(0.3, P[1]), 0, f.mast); if (h > 0.01) { const y = yf + h / 2, u = k.flow[0], o = k.flow[1], w = V[2] + W[0] * y - W[1] * x - (u[2] + o[2]) / 2, vx = V[0] - W[2] * y - (u[0] + o[0]) / 2, U = Math.sqrt(vx * vx + w * w) + 1e-6, beta = Math.atan2(w, Math.abs(vx)), ab = Math.abs(beta), q = 0.5 * RHO * U * U * f.chord * h, s = smooth(0.24, 0.32, ab), A = 2 * h / f.chord;
        const open = h < f.mast - 0.01, air = open && ab > D15 ? 1 : ab < D5 ? 0 : vent[2]; vent[2] += (air - vent[2]) * (quick ? 1 : 1 - Math.exp(-U / (4 * f.chord) * dt)); const K = 1 - 0.65 * vent[2], sl = slopeOf(A), cl = ((1 - s) * sl * beta + s * 1.5 * Math.sin(beta)) * K, cd = 0.010 + cl * cl / (Math.PI * A * 0.8) + s * 1.5 * Math.sin(beta) ** 2, spray = 0.5 * RHO * U * U * 0.24 * f.thick * f.thick * (open ? 1 : 0);
        k.press(x, y, 0, 0, 0, 1, -q * cl * Math.abs(vx) / U - q * cd * w / U, q * sl * (1 - s) * K / U, 0, 0, 0, 0); k.push(x, y, 0, q * Math.abs(cl * w) / U * Math.sign(vx) - (q * cd + spray) * vx / U, 0, 0); this.side = -q * cl; } else { this.side = 0; vent[2] = 0; } }
    this.lift = total;
  }
}
