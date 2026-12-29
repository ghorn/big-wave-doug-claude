// A jet ski, heard: its engine and the water its jet throws. Pure numbers, no browser needed. docs/SOUND.md.
// Four cylinders, four strokes: two firings a turn, rpm / 30 of them in a second. What one hears is no note but a row of dull knocks through water: the exhaust ends under the waterline.
//   Guessed, not measured: every rpm, share and level below.
import { dice, gusts, water } from './surf.js';
export const RATE = 32000, FIRES = 110; // firings a second in the loop as it is made
const TAU = 6.283185307, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const MOTOR = {
  // One knock for each firing. No two alike: the four cylinders differ, each comes a little early or late, and the outlet dips under and comes free.
  *engine(secs = 4.7, seed = 401) {
    const n = Math.round(secs * RATE), x = new Float32Array(n), r = dice(seed), many = 4 * Math.round(secs * FIRES / 4), cyl = [1, 0.74, 0.92, 0.66], dips = gusts(secs, 0.35, r), late = [0, 0.05, -0.03, 0.04]; let l = 0, slow = 0;
    for (let i = 0; i < many; i++) { slow += 0.12 * (2 * r() - 1 - slow); const at = Math.round((i + late[i & 3] + 0.34 * (r() - 0.5) + 0.5 * slow * Math.sin(Math.PI * i / many)) / many * n + n) % n, k = cyl[i & 3] * (0.65 + 0.7 * r()) * dips[Math.floor(at / n * dips.length)], f = 150 + 90 * r(), f2 = 330 + 260 * r(), len = Math.round(0.022 * RATE);
      for (let j = 0, a = 0; j < len; j++) { const t = j / RATE, up = Math.min(1, j / 40); a += 0.3 * (2 * r() - 1 - a); x[(at + j) % n] += k * up * (0.55 * Math.sin(TAU * f * t) * Math.exp(-t / 0.0035) + 0.3 * Math.sin(TAU * f2 * t) * Math.exp(-t / 0.002) + 2.1 * a * Math.exp(-t / 0.004)); } if (i % 20 === 19) yield; }
    for (let q = 0; q < 2; q++) { for (let i = 0; i < n; i++) { l += 0.28 * (x[i] - l); if (q) x[i] = l; } yield; } return even(x);
  },
  // The jet: water full of air, torn to spray, with the hull slapping through it
  *jet() { return even(yield* water({ secs: 5.9, rate: RATE, seed: 419, a: 0.0003, b: 0.003, many: 1300, bed: 0.75, f: 1100, low: 160, deep: 0.5, plumes: 5, plume: [40, 110], damp: 0.45 })); }
};
const even = x => { let s = 0; for (const v of x) s += v * v; const k = 0.2 / Math.sqrt(s / x.length || 1); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * k); return x; };
export function* motors() { const o = {}; for (const k in MOTOR) { o[k] = [yield* MOTOR[k]()]; yield; } return o; }
// One ski from moment to moment. d: m to the ear, side: -1 left to 1, speed: m/s, gas: 0 to 1, air: s since it left the water, 0 on it. In the air the pump has nothing to hold: the engine races, its outlet is free, the jet is gone; back in the water it is caught at once. The engine has weight: it takes a moment to turn faster, and longer to calm down.
export class Ski {
  constructor() { this.rpm = 0; this.d = NaN; this.v = 0; this.t = 0; this.dry = 0; this.bite = 9; this.out = { engine: 0, jet: 0, rate: 1, engineHz: 600, jetHz: 2000, pan: 0 }; }
  step(dt, { d = 20, side = 0, speed = 0, gas = 0, air: up = 0 }) {
    const o = this.out; this.t += dt; const flies = up > 0.1; if (flies) this.bite = 0; else this.bite += dt; this.dry += (flies - this.dry) * (1 - Math.exp(-dt / 0.07)); const want = 1500 + 3900 * clamp(gas, 0, 1) ** 0.7 + (flies ? 2400 * clamp(gas, 0, 1) : 60 * clamp(speed, 0, 25)); this.rpm = this.rpm ? this.rpm + (want - this.rpm) * (1 - Math.exp(-dt / (want > this.rpm ? flies ? 0.15 : 0.3 : this.bite < 0.5 ? 0.15 : 0.6))) : want;
    if (this.d === this.d && dt > 0) this.v += (clamp((d - this.d) / dt, -30, 30) - this.v) * (1 - Math.exp(-dt / 0.2)); this.d = d; // coming nearer it sounds a little higher, going away lower
    const load = 1 + 0.02 * Math.sin(this.t * 5.1) + 0.03 * Math.sin(this.t * 1.7 + 1) + 0.015 * Math.sin(this.t * 11.3), near = 4 / (4 + d), air = Math.exp(-d / 90); // the pump bites, slips and bites again
    o.rate = clamp(this.rpm * load / 30 / FIRES * (1 - this.v / 340), 0.4, 2.2); o.engine = 0.8 * near * (0.3 + 0.7 * clamp(gas, 0, 1)) * (1 + 0.4 * this.dry); o.jet = 1.25 * near * clamp(speed / 14, 0, 1.3) * (0.45 + 0.55 * clamp(gas, 0, 1)) * (1 - 0.92 * this.dry); o.engineHz = 250 + 1100 * air * (0.35 + 0.65 * clamp(gas, 0, 1)) * (1 + 0.6 * this.dry); o.jetHz = 500 + 4500 * air; o.pan = 0.8 * clamp(side, -1, 1) * Math.min(1, d / 3); return o;
  }
}
