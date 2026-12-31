// A foiling dinghy for one, for sail.js: a narrow hull with wings to sit on, a T-foil under the daggerboard and one under the rudder, and a wand at the bow that trails on the water and sets the flap of the main foil. Of the size of the foiling one-design classes; her lines, colours and name are ours. [M] measured, [T] textbook, [A] assumed; the sources are in docs/VEHICLES.md.
// Nothing holds her up but the foils, and nothing holds the height but the wand: a stick of so many centimetres, that feels the water where it touches it.
import { ALLOY, SailCraft } from './sail.js'; import { G, RHO, clamp, smooth, toBody } from '../ride/math.js';
import type { Boat, SailPose } from './sail.js';
import type { Setting, Start, Thumb } from './run.js';
import type { Deed } from '../ride/index.js';
import type { Found } from '../ride/ocean.js';
export const LONG = 3.35, WIDE = 0.50, WING = 1.12, X0 = -LONG / 2; // WING: from the middle line to the edge of a wing [M]; WIDE [A]
export const half = (x: number) => { const u = (x - X0) / LONG; return WIDE / 2 * (u < 0.45 ? 1 - 0.12 * ((0.45 - u) / 0.45) ** 2 : Math.max(0.01, 1 - ((u - 0.45) / 0.55) ** 2.2)); };
export const keel = (x: number) => -0.135 + 0.06 * smooth(-0.5, -1.675, x) + 0.16 * Math.max(0, (x - 0.5) / 1.175) ** 3, sheer = (x: number) => 0.20 + 0.05 * Math.max(0, x / 1.675) ** 1.5;
export const ring = (x: number) => { const W = half(x), K = keel(x), S = Math.max(sheer(x), K + 0.04), h = S - K, s = [[0, K], [0.55 * W, K + 0.03 * h], [0.86 * W, K + 0.16 * h], [0.97 * W, K + 0.45 * h], [W, K + 0.80 * h], [0.95 * W, S], [0.5 * W, S + 0.015], [0, S + 0.02]]; return [...s.map(([z, y]) => [x, y, z]), ...s.slice(1, -1).reverse().map(([z, y]) => [x, y, -z])]; };
export const STATIONS = [-1.674, -1.35, -1.0, -0.6, -0.2, 0.2, 0.6, 0.95, 1.25, 1.48, 1.62, 1.67];
// One T-foil. lift0, slope, flap: lift over 1/2 rho V2 A with no angle at all, per rad of its own angle, per rad of flap; least, grows: drag, and how it grows with the square of the lift, both without the strut [M: towing tank, Day 2019]; sits: rad, how it is set in the boat; most: lift at which it stalls [A]
export interface Foil { x: number; y: number; span: number; chord: number; area: number; lift0: number; slope: number; flap: number; least: number; grows: number; sits: number; most: number }
export const MAIN: Foil = { x: 0.22, y: -1.13, span: 1.0, chord: 0.105, area: 0.105, lift0: 0.38, slope: 4.67, flap: 1.35, least: 0.011, grows: 0.068, sits: 0.005, most: 1.15 }, TAIL: Foil = { x: -2.02, y: -1.08, span: 0.80, chord: 0.095, area: 0.076, lift0: 0.20, slope: 4.4, flap: 0, least: 0.011, grows: 0.075, sits: -0.05, most: 1.05 }; // sizes [A: the makers give none], those of the tank's foil or near it
// The wand: at the bow, long m; rad from upright: from `up` on the flap is as far up as it goes, at `flat` as far down. lag: s that water and rubber let it be late [A]
export const WAND = { x: 1.72, y: 0.24, long: 1.15, up: 0.50, flat: 1.02, high: -0.20, low: 0.24, lag: 0.04 };
export const RIG = { starts: 0.3, x: 0.62, rake: 0.10, boom: 0.80, luff: 4.80, foot: 2.20, area: 8.2, strips: 4, twist: 0.16, swings: 8, weighs: 4.5, arm: 1.0, least: 0.05, most: 1.45, sheet: { at: 1.6, high: 0.55, falls: 2, pays: 1 }, tube: 0.012 }; // area [M]
export const BOARD = { x: 0.22, top: -0.13, span: 1.0, area: 0.116, slope: 4.3, stall: 0.22, round: 5, parts: 4 }, RUDDER = { x: -2.02, top: -0.10, span: 0.98, area: 0.098, slope: 4.3, stall: 0.24, round: 5, parts: 4, most: 0.45, fast: 2.2 };
export const SAILOR = { mass: 78, own: [5.5, 4.5, 5.5], at: [-0.45, 0.72, 0], out: 1.32, fore: 0.45, late: 0.22, fast: 1.8, body: { k: [8000, 16000, 8000], c: [800, 1000, 800], grip: [500, 700, 850], press: 0.5, reach: [0.7, 0.6, 0.6], sink: 0.12, legs: 4200 }, swims: 0.8, climbs: 2.6, aboard: { x: -1.95, hold: 0, from: 0, to: 0.75, ends: -0.6, along: { side: 0.45, reach: 0.6, bow: 1.5, hands: 0.5 } } };
export const BAL = { turn: 3, eases: { most: 1, from: -0.1, to: 0.25, d: 0.3, late: 0.12 }, f: 0.72, slow: 0.19, p: 1.26, d: 0.38, i: 0.26, calm: 0.7, rests: 0.2, aloft: { p: 0.88, d: 0.19 }, tilt: 0.12 };
export const BOAT: Boat = { shape: () => ({ rings: STATIONS.map(ring), mass: 48, inertia: [42, 52, 78], at: [-0.10, 0.45, 0], beam: 0.42, long: LONG, rider: { ...SAILOR }, rough: 0.0036, steady: 1, waves: 0.3, looks: { x: [-1.7, -0.5, 0.6, 1.7], z: [-0.8, 0.8], y: 0 }, keel: [[-2.02, -1.1, 0], [0.22, -1.15, 0], [1.5, 0, 0]], probes: [{ p: [1.0, 0.25, 0], area: 0.25 }, { p: [-0.5, 0.35, 0], area: 0.5 }] }), rig: RIG, mast: { ...ALLOY, free: 4.7 } /* carbon on some, which snaps instead [A: as stiff] */, boards: [BOARD], helm: RUDDER, sailor: SAILOR, bal: BAL, deep: 0.75, far: 10, airs: { hull: [0.28, 0.75], rig: [0.12, 0.12], crew: [0.30, 0.50] },
  floats: [[0.35, 0.36, 1.0], [-0.95, 0.36, 1.0], [0.35, 0.36, -1.0], [-0.95, 0.36, -1.0]].map(p => ({ p, vol: 0.014, tall: 0.2, area: 0.05 })) }; // the wings are blown up at their edges [A: how much]
// Lift and drag of a foil over 1/2 rho V2 A at the angle a, with the flap so far down, h m under the water, at the speed V: near the surface it lifts less and drags more, and makes a wave (Daskovsky 2000, as Day has it). At the surface it lets air in and is done
export function tfoil(F: Foil, a: number, flap: number, h: number, V: number, o: { l: number; d: number }) {
  const ar = F.span / F.chord, n = Math.max(0, h) / F.chord, K = (16 * n * n + 1) / (16 * n * n + 2), s = 1 / (1 + 12 * Math.max(0, h) / F.span), near = (1 + 2 / ar) / (1 + 2 * K * (1 + s) / ar) * smooth(0, 0.7, n), raw = (F.lift0 + F.slope * a + F.flap * flap), l = raw / (1 + Math.max(0, Math.abs(raw) / F.most) ** 8) ** 0.125, lost = Math.abs(raw - l), fr = V / Math.sqrt(G * F.chord), wave = l * l / (2 * Math.max(0.3, fr * fr)) * Math.exp(-((2 * n) ** 2) / Math.max(0.1, fr * fr));
  o.l = l * near; o.d = (F.least + F.grows * l * l * (1 + s) / 1.15 + wave * near + 0.9 * lost * Math.min(1, Math.abs(a) + 0.1)) * smooth(-0.2, 0.3, n); return o;
}
export interface FoilerCraft extends Record<'flap' | 'stick' | 'flies' | 'deep' | 'ran' | 'lee' | 'blame', number> { hint: number[]; on: boolean; dumped: boolean; lo: { l: number; d: number } }
export class FoilerCraft extends SailCraft {
  static PADS = [{ name: 'Sail and weight', left: 'Lean left', right: 'Lean right', up: 'Sail out', down: 'Sail in' }, { name: 'Steering', left: 'Left', right: 'Right', up: 'Weight forward', down: 'Weight back' }];
  constructor(o: Setting) { super(o, BOAT); }
  begin(s: Start) { this.flap = WAND.low; this.stick = WAND.flat; this.flies = this.deep = 0; this.hint = [0, 1, 0]; this.on = false; this.lo = { l: 0, d: 0 }; this.ran = this.blame = 0; this.lee = 1; this.dumped = false; super.begin(s); }
  // He let the sail out, its push went while he hung out, and she tipped to windward; from there she goes on over, or, with him gone across to hold her, back and over the other way. What the words after such a fall go by. ran: m of sheet let out lately, forgotten in 1.5 s; lee: the side the sail was on while she stood; blame: 1 as she tips, forgotten in 4 s
  tells(dt: number) { const H = this.hull; if (this.does !== 'sail') return; this.ran = Math.max(0, this.ran - Math.min(0, this.runs) * dt) * Math.exp(-dt / 1.5); this.blame *= Math.exp(-dt / 4); if (H.R[4] > 0.85 && Math.abs(this.boom) > 0.05) this.lee = Math.sign(this.boom); if (this.ran > 0.2 && H.R[5] * this.lee > 0.26) this.blame = 1; }
  falls(why: string) { this.dumped = why === 'heel' && this.blame > 0.3; this.ran = this.blame = 0; super.falls(why); }
  get advice(): string | null { return this.dumped && this.does === 'swim' && this.wait < 6 ? 'dumped' : super.advice; }
  step(t: number, dt: number, thumbs: Thumb[], deed: Deed | null, help = 1) { this.wand(t, dt); this.tilts = smooth(1.5, 4, this.hull.Vo[0]); this.light = this.flies; this.tells(dt); super.step(t, dt, thumbs, deed, help); this.info.flap = this.flap * 57.3; this.info.height = this.flies ? Math.max(0, -MAIN.y - this.deep - 0.135) : 0; this.info.foilDepth = Math.max(0, -MAIN.y - 0.135 - this.info.height); }
  // Where the stick meets the water it trails: the higher the bow, the more it hangs down
  wand(t: number, dt: number) {
    const H = this.hull, W = WAND, p = H.world([W.x, W.y, 0], H.t1), q = this.ocean.surface(p[0], p[1], p[2], t, this.on ? this.hint : null, this.o as Found); this.on = true; this.hint[0] = q.nx; this.hint[1] = q.ny; this.hint[2] = q.nz; const along = Math.max(0.2, H.R[4]), a = Math.acos(clamp(q.d / along / W.long, 0, 1)) - Math.asin(clamp(H.R[3], -1, 1));
    this.stick += (a - this.stick) * (dt ? 1 - Math.exp(-dt / W.lag) : 1); this.flap = W.high + (W.low - W.high) * clamp((this.stick - W.up) / (W.flat - W.up), 0, 1);
  }
  foils() {
    super.foils(); const H = this.hull, o = this.lo; let deep = 0; for (const F of [MAIN, TAIL]) {
      let near = H.look0[0], m = 1e9; for (const s of H.look0) { const d = (s.p[0] - F.x) ** 2 + 0.01 * (s.p[2] - Math.sign(H.R[5]) * 0.8) ** 2; if (d < m) { m = d; near = s; } } const p = [F.x, F.y, 0], P = H.world(p, H.t1), h = near.n[0] * (near.s[0] - P[0]) + near.n[1] * (near.s[1] - P[1]) + near.n[2] * (near.s[2] - P[2]); if (F === MAIN) deep = h; if (h < -0.05) continue;
      const u = toBody(H.R, near.u, this.wf ||= [0, 0, 0]), v = H.speed(p, H.t2), x = v[0] - u[0], y = v[1] - u[1], V = Math.hypot(x, y); if (V < 0.05) continue; const a = Math.atan2(-y, Math.max(0.05, x)) + F.sits; tfoil(F, clamp(a, -0.5, 0.5), this.flap, h, V, o); const k = 0.5 * RHO * (1 - near.air) * F.area * V * (x > 0 ? 1 : 0.3); const px = k * (-o.d * x - o.l * y), py = k * (o.l * Math.abs(x) - o.d * y); H.push(F.x, F.y, 0, px, py, 0); this.feel(F === MAIN ? 'foil' : 'tail foil', F.x, F.y, 0, px, py, 0);
    } this.deep = deep; this.flies = 1 - smooth(0, 0.6, H.wetArea / 0.9);
  }
  pose(o: Partial<SailPose>) { super.pose(o); o.stick = this.stick; return o; }
}
