// A jet ski, heard: its engine and the water its jet throws. Pure numbers, no browser needed. docs/SOUND.md.
// Four cylinders, four strokes: two firings a turn, rpm / 30 of them in a second. What one hears is no note but a row of dull knocks through water: the exhaust ends under the waterline.
//   Guessed, not measured: every rpm, share and level below.
import { dice, gusts, water } from './surf.js';
import type { Making, Samples } from './surf.js';
export const RATE = 32000, FIRES = 110, FIRES8 = 190, TURNS = 50; // firings a second in the loop as it is made: the ski's, the boat's; and turns a second of the e-foil's motor
const TAU = 6.283185307, clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const MOTOR = {
  // One knock for each firing. No two alike: the four cylinders differ, each comes a little early or late, and the outlet dips under and comes free.
  *engine(secs = 4.7, seed = 401): Making<Samples> {
    const n = Math.round(secs * RATE), x = new Float32Array(n), r = dice(seed), many = 4 * Math.round(secs * FIRES / 4), cyl = [1, 0.74, 0.92, 0.66], dips = gusts(secs, 0.35, r), late = [0, 0.05, -0.03, 0.04]; let l = 0, slow = 0;
    for (let i = 0; i < many; i++) { slow += 0.12 * (2 * r() - 1 - slow); const at = Math.round((i + late[i & 3] + 0.34 * (r() - 0.5) + 0.5 * slow * Math.sin(Math.PI * i / many)) / many * n + n) % n, k = cyl[i & 3] * (0.65 + 0.7 * r()) * dips[Math.floor(at / n * dips.length)], f = 150 + 90 * r(), f2 = 330 + 260 * r(), len = Math.round(0.022 * RATE);
      for (let j = 0, a = 0; j < len; j++) { const t = j / RATE, up = Math.min(1, j / 40); a += 0.3 * (2 * r() - 1 - a); x[(at + j) % n] += k * up * (0.55 * Math.sin(TAU * f * t) * Math.exp(-t / 0.0035) + 0.3 * Math.sin(TAU * f2 * t) * Math.exp(-t / 0.002) + 2.1 * a * Math.exp(-t / 0.004)); } if (i % 20 === 19) yield; }
    for (let q = 0; q < 2; q++) { for (let i = 0; i < n; i++) { l += 0.28 * (x[i] - l); if (q) x[i] = l; } yield; } return yield* even(yield* calm(x));
  },
  // The jet: water full of air, torn to spray, with the hull slapping through it. At a steady gas it is steady: its slow swells, 12 dB from a quarter of a second to the next, were heard as gas given and taken
  *jet(): Making<Samples> { return yield* even(yield* calm(yield* water({ secs: 5.9, rate: RATE, seed: 419, a: 0.0003, b: 0.003, many: 1300, bed: 0.75, f: 1100, low: 160, deep: 0.5, plumes: 5, plume: [40, 110], damp: 0.45 }))); }
};
// A boat for wakesurfing: a big V8 inboard, its two outlets under the stern, and the water it leaves behind. It is only made where there is a boat, by boats() below.
//   Guessed, not measured: 3000 turns a minute at the speed they surf behind it, some 5 m/s; every share and level.
export const BOAT = {
  // Eight cylinders, four firings a turn, but not evenly from one side and the other: it burbles. Heavier and lower than the ski, through more water
  *boat(secs = 5.3, seed = 431): Making<Samples> {
    const n = Math.round(secs * RATE), x = new Float32Array(n), r = dice(seed), many = 8 * Math.round(secs * FIRES8 / 8), cyl = [1.1, 0.66, 0.8, 1, 0.62, 0.95, 1.15, 0.7], late = [0, 0.1, -0.06, 0.05, 0.12, -0.08, 0.03, -0.05], dips = gusts(secs, 0.25, r); let l = 0, slow = 0, a = 0;
    for (let i = 0; i < many; i++) { slow += 0.1 * (2 * r() - 1 - slow); const at = Math.round((i + late[i & 7] + 0.4 * (r() - 0.5) + 0.6 * slow * Math.sin(Math.PI * i / many)) / many * n + n) % n, k = cyl[i & 7] * (0.55 + 0.9 * r()) * dips[Math.floor(at / n * dips.length)], f = 85 + 60 * r(), f2 = 210 + 190 * r(), len = Math.round(0.03 * RATE);
      for (let j = 0; j < len; j++) { const t = j / RATE, up = Math.min(1, j / 50); a += 0.2 * (2 * r() - 1 - a); x[(at + j) % n] += k * up * (0.6 * Math.sin(TAU * f * t) * Math.exp(-t / 0.006) + 0.3 * Math.sin(TAU * f2 * t) * Math.exp(-t / 0.003) + 2.4 * a * Math.exp(-t / 0.006)); } if (i % 16 === 15) yield; }
    for (let q = 0; q < 2; q++) { for (let i = 0; i < n; i++) { l += 0.2 * (x[i] - l); if (q) x[i] = l; } yield; } return yield* even(x);
  },
  // Its wash: a hole in the water that closes behind the stern, heavy and full of air, and the wake that rolls off to the sides. At a steady speed it is steady: surf comes and goes, this does not
  *wash(): Making<Samples> { return yield* even(yield* calm(yield* water({ secs: 7.7, rate: RATE, seed: 443, a: 0.0005, b: 0.006, many: 1500, bed: 0.85, f: 620, low: 110, deep: 0.6, plumes: 7, plume: [30, 80], damp: 0.45 }))); }
};
export function* boats(): Making<Record<string, Samples[]>> { const o: Record<string, Samples[]> = {}; for (const k in BOAT) { o[k] = [yield* BOAT[k as keyof typeof BOAT]()]; yield; } return o; }
// The electric motor of an e-foil, under water at the foot of the mast, and its screw of three blades. It is only made where there is one, by foils() below.
//   From what riders and makers write: with the motor on the shaft hardly anything is heard but water off the mast, and what there is of a whine comes with the load. No measured level was found: orders, shares and levels are guessed.
export const EFOIL = {
  // Made at TURNS a second. Not notes but narrow bands, each a little unsteady, or it would be a tune that slides with the trigger: the blades (3 a turn), the magnets that pass the teeth (12 and 24), and rubbing between them
  *whine(secs = 6.1, seed = 461): Making<Samples> {
    const n = Math.round(secs * RATE), x = new Float32Array(n), r = dice(seed);
    for (const [order, k, wide] of [[3, 0.55, 24], [6, 0.3, 40], [12, 1, 70], [24, 0.42, 120]]) { const m = Math.round(secs * wide), c = Float32Array.from({ length: 2 * m }, () => r() + r() + r() - 1.5), w = TAU * Math.round(order * TURNS * secs) / n; for (let i = 0; i < n; i++) { const u = i / n * m, j = u | 0, f = u - j, s = f * f * (3 - 2 * f), q = (j + 1) % m, a = c[2 * j] * (1 - s) + c[2 * q] * s, b = c[2 * j + 1] * (1 - s) + c[2 * q + 1] * s; x[i] += k * (a * Math.cos(w * i) + b * Math.sin(w * i)); if (i % 40000 === 39999) yield; } yield; }
    return yield* even(yield* calm(x));
  },
  // The water at the screw and off the mast: fine, thin, no surf in it
  *screw(): Making<Samples> { return yield* even(yield* calm(yield* water({ secs: 7.3, rate: RATE, seed: 467, a: 0.0003, b: 0.0018, many: 1200, bed: 0.55, f: 1500, low: 300, deep: 0.2, plumes: 3, plume: [15, 40], damp: 0.4 }))); }
};
export function* foils(): Making<Record<string, Samples[]>> { const o: Record<string, Samples[]> = {}; for (const k in EFOIL) { o[k] = [yield* EFOIL[k as keyof typeof EFOIL]()]; yield; } return o; }
// An old steam locomotive at full work: Doug's Ditch, where one pulls the wave. Only made there, by trains() below, for the speed it runs at: a beat of steam is as long at every speed, only the gaps get shorter.
//   Known: two cylinders blow four times a turn of the driving wheels (trains.com). Shares, colour and levels are guessed: no measurement of one was found that could be read.
export const TRAIN = { turn: 5.34, /* m to a turn of its wheels, 0.85 m from the axle: src/life/ditch-things.js */ step: 1.25 }, paceOf = (speed: number) => TRAIN.step ** Math.round(Math.log(clamp(speed || 9, 3, 30)) / Math.log(TRAIN.step)); // the speed it is made for: the next of a row, 25 % apart
// The blast: the steam of one stroke let out up the chimney. It opens in some ms, pushes, and dies away; the four of a turn are never quite alike, and a wheel turn is told by that
function* blast(speed: number, secs = 5.9, seed = 487): Making<Samples> {
  const many = 4 * Math.round(secs * speed / TRAIN.turn), n = Math.round(many * TRAIN.turn / 4 / speed * RATE), x = new Float32Array(n), r = dice(seed), four = [1, 0.8, 0.93, 0.74], late = [0, 0.03, -0.02, 0.035], gap = n / many, len = Math.round(0.26 * RATE), T = clamp(0.45 * gap / RATE, 0.03, 0.075); let a = 0, b = 0, c = 0;
  for (let i = 0; i < many; i++) { const at = Math.round((i + late[i & 3] + 0.03 * (r() - 0.5)) * gap + n) % n, k = four[i & 3] * (0.88 + 0.24 * r()), f = 62 + 14 * r(), p = 6.28 * r();
    for (let j = 0; j < len; j++) { const t = j / RATE, up = 1 - Math.exp(-t / 0.007), w = 2 * r() - 1; a += 0.16 * (w - a); b += 0.05 * (a - b); c += 0.012 * (w - c); x[(at + j) % n] += k * up * ((a - b) * 1.5 * Math.exp(-t / T) + 5 * (c) * Math.exp(-t / (1.3 * T)) + 0.16 * Math.sin(TAU * f * t + p) * Math.exp(-t / (1.2 * T)) + 0.05 * w * Math.exp(-t / (0.5 * T))); } yield; }
  return yield* even(x);
}
// What it does all the time: heavy wheels on the rails, and steam that gets out where it should not
function* roll(secs = 7.1, seed = 491): Making<Samples> {
  const n = Math.round(secs * RATE), more = 4000, x = new Float32Array(n), r = dice(seed); let a = 0, b = 0, c = 0; for (let i = -more; i < n + more; i++) { const w = 2 * r() - 1; a += 0.035 * (w - a); b += 0.006 * (a - b); c += 0.4 * (w - c); const v = (a - b) + 0.035 * (w - c), k = i < 0 ? 0 : i >= n ? Math.cos(Math.PI / 2 * (i - n) / more) : i < more ? Math.sin(Math.PI / 2 * i / more) : 1; if (k) x[i % n] += k * v; if (i % PIECE === PIECE - 1) yield; } return yield* even(yield* calm(x));
}
export function* trains(speed = 9): Making<Record<string, Samples[]>> { const o: Record<string, Samples[]> = {}; o.blast = [yield* blast(paceOf(speed))]; yield; o.roll = [yield* roll()]; return o; }
// Takes most of the slow swing out of a loop, a third of a second at a time, all the way round so that it still closes
const PIECE = 40000; // so many samples, then a pause, for the frames in between
function* calm(x: Samples): Making<Samples> { const n = x.length, m = Math.round(3 * n / RATE), w = n / m, e = new Float64Array(m); for (let i = 0; i < n; i++) { e[Math.min(m - 1, i / w | 0)] += x[i] * x[i]; if (i % PIECE === PIECE - 1) yield; } for (let i = 0; i < m; i++) e[i] = (e[i] / w + 1e-9) ** -0.4; for (let i = 0; i < n; i++) { const u = i / w - 0.5 + m, k = u | 0, f = u - k; x[i] *= e[k % m] * (1 - f) + e[(k + 1) % m] * f; if (i % PIECE === PIECE - 1) yield; } return x; }
function* even(x: Samples): Making<Samples> { let s = 0; for (let i = 0; i < x.length; i++) { s += x[i] * x[i]; if (i % PIECE === PIECE - 1) yield; } const k = 0.2 / Math.sqrt(s / x.length || 1); for (let i = 0; i < x.length; i++) { x[i] = Math.tanh(x[i] * k); if (i % PIECE === PIECE - 1) yield; } return x; }
export function* motors(): Making<Record<string, Samples[]>> { const o: Record<string, Samples[]> = {}; for (const k in MOTOR) { o[k] = [yield* MOTOR[k as keyof typeof MOTOR]()]; yield; } return o; }
// One ski from moment to moment. d: m to the ear, side: -1 left to 1, speed: m/s, gas: 0 to 1, air: s since it left the water, 0 on it. In the air the pump has nothing to hold: the engine races, its outlet is free, the jet is gone; back in the water it is caught at once. The engine has weight: it takes a moment to turn faster, and longer to calm down.
export class Ski {
  constructor() { this.rpm = 0; this.d = NaN; this.v = 0; this.t = 0; this.dry = 0; this.bite = 9; this.out = { engine: 0, jet: 0, rate: 1, engineHz: 600, jetHz: 2000, pan: 0, of: 'ski' }; }
  step(dt: number, { d = 20, side = 0, speed = 0, gas = 0, air: up = 0 }: Going) {
    const o = this.out; this.t += dt; const flies = up > 0.1; if (flies) this.bite = 0; else this.bite += dt; this.dry += (flies as unknown as number - this.dry) * (1 - Math.exp(-dt / 0.07)); const want = 1500 + 3900 * clamp(gas, 0, 1) ** 0.7 + (flies ? 2400 * clamp(gas, 0, 1) : 60 * clamp(speed, 0, 25)); this.rpm = this.rpm ? this.rpm + (want - this.rpm) * (1 - Math.exp(-dt / (want > this.rpm ? flies ? 0.15 : 0.3 : this.bite < 0.5 ? 0.15 : 0.6))) : want;
    if (this.d === this.d && dt > 0) this.v += (clamp((d - this.d) / dt, -30, 30) - this.v) * (1 - Math.exp(-dt / 0.2)); this.d = d; // coming nearer it sounds a little higher, going away lower
    const load = 1 + 0.02 * Math.sin(this.t * 5.1) + 0.03 * Math.sin(this.t * 1.7 + 1) + 0.015 * Math.sin(this.t * 11.3), near = 4 / (4 + d), air = Math.exp(-d / 90); // the pump bites, slips and bites again
    o.rate = clamp(this.rpm * load / 30 / FIRES * (1 - this.v / 340), 0.4, 2.2); o.engine = 0.64 * near * (0.3 + 0.7 * clamp(gas, 0, 1)) * (1 + 0.4 * this.dry); o.jet = near * clamp(speed / 14, 0, 1.3) * (0.45 + 0.55 * clamp(gas, 0, 1)) * (1 - 0.92 * this.dry); o.engineHz = 250 + 1100 * air * (0.35 + 0.65 * clamp(gas, 0, 1)) * (1 + 0.6 * this.dry); o.jetHz = 500 + 4500 * air; o.pan = 0.8 * clamp(side, -1, 1) * Math.min(1, d / 3); return o;
  }
}
export interface Ski { dry: number; bite: number; rpm: number; d: number; v: number; t: number; out: Heard }
export interface Foil { dry: number; work: number; out: Heard }
export interface Train { out: Heard }
export interface Boat { rpm: number; v: number; d: number; t: number; out: Heard }
// What is told of a ski, and what is heard of it
export interface Going { air?: number; hits?: number; hit?: number; d?: number; side?: number; speed?: number; gas?: number; load?: number; rpm?: number; watts?: number; wet?: number }
export type Heard = Record<'engine' | 'jet' | 'rate' | 'engineHz' | 'jetHz' | 'pan', number> & { of: 'ski' | 'boat' | 'efoil' | 'train' };
// The boat from moment to moment, told as the ski is. d: m from him to its stern. gas may be left out: then the speed says how hard it works. A hull with much water on board drags a big wake: it needs power long before it is fast.
export class Boat {
  constructor() { this.rpm = 0; this.v = 0; this.d = NaN; this.t = 0; this.out = { engine: 0, jet: 0, rate: 1, engineHz: 600, jetHz: 2000, pan: 0, of: 'boat' }; }
  step(dt: number, { d = 6, side = 0, speed = 0, gas = NaN, load: weight = 1.2 }: Going) {
    const o = this.out, heavy = clamp(weight, 0.4, 2) / 1.2 /* its weight against the usual one: at the same speed the engine has that much more to push aside, and leaves a deeper hole */, go = clamp(speed, 0, 14), work = gas === gas ? clamp(gas, 0, 1) : clamp(go / 8 * heavy, 0, 1), want = 700 + 460 * go * (0.7 + 0.3 * work) + 500 * work; this.t += dt; this.rpm = this.rpm ? this.rpm + (want - this.rpm) * (1 - Math.exp(-dt / (want > this.rpm ? 0.6 : 0.9))) : want;
    if (this.d === this.d && dt > 0) this.v = Math.abs(d - this.d) > 5 ? 0 /* put back to its place for the next ride: no movement */ : this.v + (clamp((d - this.d) / dt, -20, 20) - this.v) * (1 - Math.exp(-dt / 0.3)); this.d = d; const load = 1 + 0.012 * Math.sin(this.t * 1.3) + 0.012 * Math.sin(this.t * 3.7 + 1) + 0.008 * Math.sin(this.t * 7.9), near = 9 / (9 + d), air = Math.exp(-d / 110);
    o.rate = clamp(this.rpm * load / 15 / FIRES8 * (1 - this.v / 340), 0.2, 2.1); o.engine = 0.46 * near * (0.35 + 0.65 * work); o.jet = 0.45 * near * clamp(go / 5, 0, 1.5) ** 1.2 * heavy ** 0.7; o.engineHz = 220 + 900 * air * (0.4 + 0.6 * work); o.jetHz = 450 + 3800 * air * clamp(0.3 + go / 7, 0, 1); o.pan = 0.7 * clamp(side, -1, 1) * Math.min(1, d / 5); return o;
  }
}
// The locomotive from moment to moment: it always works, so only its speed and how far off it is count. d: to its chimney. It is as big as a house: it carries farther than a boat, and loses its hiss on the way
export class Train {
  constructor() { this.out = { engine: 0, jet: 0, rate: 1, engineHz: 900, jetHz: 600, pan: 0, of: 'train' }; }
  // load: how many engines pull. A bigger wave needs a longer row of them, 17.4 m from one to the next. The first is heard to beat; those behind it, each with a beat of its own, run together into one roar
  step(dt: number, { d = 45, side = 0, speed = 9, load: many = 1 }: Going) { let rest = 0; for (let i = 1; i < Math.min(many, 40); i++) rest += (25 / (25 + Math.hypot(d, 17.4 * i))) ** 2; const o = this.out, near = 25 / (25 + d), air = Math.exp(-d / 160); o.rate = clamp(speed / paceOf(speed), 0.8, 1.25); o.engine = 0.75 * near; o.jet = Math.hypot(0.12 * near * clamp(speed / 12, 0.4, 1.5), 0.3 * Math.sqrt(rest)); o.engineHz = 350 + 2600 * air; o.jetHz = 300 + 3500 * air; o.pan = 0.7 * clamp(side, -1, 1) * Math.min(1, d / 5); return o; }
}
// The e-foil from moment to moment. rpm, watts: as its motor has them; wet: how much of the screw is in water, 0 to 1. Deep under him next to nothing; when the screw comes up it draws air, races and is heard, and the water at it hisses.
export class Foil {
  constructor() { this.dry = 0; this.work = 0; this.out = { engine: 0, jet: 0, rate: 1, engineHz: 900, jetHz: 1800, pan: 0, of: 'efoil' }; }
  step(dt: number, { d = 1.5, side = 0, speed = 0, rpm = 0, watts = 0, wet = 1 }: Going) {
    const o = this.out, near = 4 / (4 + d), turns = clamp(rpm, 0, 6000) / 60, go = clamp((turns - 5) / 20, 0, 1); this.dry += (1 - clamp(wet, 0, 1) - this.dry) * (1 - Math.exp(-dt / 0.06)); this.work += (clamp(watts / 4500, 0, 1.3) - this.work) * (1 - Math.exp(-dt / 0.1));
    o.rate = clamp(turns / TURNS, 0.25, 1.9); o.engine = near * go * (0.008 + 0.026 * this.work + 0.075 * this.dry); o.jet = near * (0.017 * clamp(speed / 8, 0, 1.2) + go * (0.01 * this.work + 0.08 * this.dry * (1 - 0.6 * this.dry))); o.engineHz = 700 + 900 * this.work + 1500 * this.dry; o.jetHz = 1500 + 3000 * this.dry; o.pan = 0.6 * clamp(side, -1, 1) * Math.min(1, d / 3); return o;
  }
}
