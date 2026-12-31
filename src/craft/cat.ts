// A racing catamaran for the beach of the size of an F18, for sail.js: two slender hulls far apart, a tall rig, both sailors on trapezes. Nothing tells her to lift a hull: she does when the wind on her sails is more than the two of them hold down. [M] measured, [T] textbook, [A] assumed; the sources are in docs/VEHICLES.md.
import { SailCraft } from './sail.js'; import { smooth } from '../ride/math.js';
import type { Boat } from './sail.js';
import type { Setting } from './run.js';
export const LONG = 5.52, WIDE = 2.60, APART = 1.13, X0 = -LONG / 2, DECK = 0.44; // APART: of each hull from the middle line
export const half = (x: number) => { const u = (x - X0) / LONG; return 0.165 * (u < 0.45 ? 1 - 0.35 * ((0.45 - u) / 0.45) ** 2 : Math.max(0.03, 1 - ((u - 0.45) / 0.55) ** 2.2)); };
export const keel = (x: number) => -0.185 + 0.165 * smooth(-0.6, -2.75, x) + 0.10 * Math.max(0, (x - 1.4) / 1.36) ** 2.5, sheer = (x: number) => DECK - 0.03 * smooth(0.5, -2.7, x);
export const ring = (x: number) => { const W = half(x), K = keel(x), S = sheer(x), h = S - K, s = [[0, K], [0.55 * W, K + 0.05 * h], [0.88 * W, K + 0.17 * h], [W, K + 0.36 * h], [0.97 * W, K + 0.68 * h], [0.72 * W, S - 0.02], [0, S]]; return [...s.map(([z, y]) => [x, y, z]), ...s.slice(1, -1).reverse().map(([z, y]) => [x, y, -z])]; };
export const STATIONS = [-2.75, -2.3, -1.8, -1.3, -0.75, -0.2, 0.35, 0.9, 1.4, 1.85, 2.2, 2.48, 2.66, 2.75];
export const RIG = { x: 0.45, rake: 0.07, boom: 1.10, luff: 8.30, foot: 2.55, area: 17, strips: 4, twist: 0.20, swings: 24, weighs: 11, arm: 1.3, least: 0.05, most: 1.30, sheet: { at: 2.3, high: 0.6, falls: 10, car: [1.1, 3] }, tube: 0.040 }; // area [M]
export const JIB = { x: 1.95, y: 0.95, rake: 0.27, luff: 5.4, foot: 1.35, area: 4.15, strips: 2, sits: 0.16, follows: 0.7, twist: 0.10 };
export const KITE = { x: 3.65, y: 0.75, rake: 0.42, luff: 7.6, foot: 3.7, area: 20, strips: 3, most: 1.05, draws: 0.36, from: [1.85, 2.15], hoist: 5, lower: 3.5, robs: 0.6, twist: 0.10 };
const board = (z: number) => ({ x: 0.10, top: -0.17, span: 1.08, area: 0.19, slope: 5.0, stall: 0.25, round: 7.5, parts: 3, z }); // [A: areas not found; draught 1.40 T, less here for the hull's own]
export const BOARDS = [board(APART), board(-APART)], RUDDER = { x: -2.80, top: -0.02, span: 0.72, area: 0.115, slope: 4.5, stall: 0.30, round: 5.4, parts: 1, most: 0.60, fast: 2.2 };
// Two sailors, 150 kg, as one weight: both on the wire their middle is 2.15 m out
export const CREW = { mass: 150, own: [16, 16, 16], at: [-0.75, 0.88, 0], out: 2.15, fore: 0.7, late: 0.25, fast: 1.7, body: { k: [9000, 18000, 9000], c: [900, 1100, 900], grip: [800, 1000, 1200], press: 0.5, reach: [0.8, 0.6, 0.8], sink: 0.12, legs: 7500 }, swims: 0.8, climbs: 3.2, aft: 0.95, braced: [0.45, 500, 1000], aboard: { x: -2.6, hold: 0, from: 0, to: 0.6, ends: -0.9 } };
export const BAL = { eases: { most: 1, from: 0.1, to: 0.35, d: 0.3, late: 0.12 }, f: 1, slow: 0.45, p: 0.8, d: 0.5, i: 0.1 };
export const BOAT: Boat = { shape: () => ({ rings: STATIONS.map(ring), twin: APART, mass: 182, inertia: [330, 480, 560], at: [-0.10, 0.72, 0], beam: 0.33, long: LONG, rider: { ...CREW }, rough: 0.0029 /* skin friction by the ITTC line at 14 knots, 0.00245, and a sixth more for form and roughness [T, the sixth A] */, steady: 1, waves: 0.12, looks: { x: [-2.5, -0.85, 0.85, 2.5], z: [-APART, APART], y: 0 }, keel: [[-2.4, -0.03, APART], [-2.4, -0.03, -APART], [0.1, -1.25, APART], [0.1, -1.25, -APART], [2.3, -0.1, APART], [2.3, -0.1, -APART]], probes: [{ p: [0.45, 0.40, 0], area: 0.35 }, { p: [-0.5, 0.42, 0.5], area: 0.4 }, { p: [-0.5, 0.42, -0.5], area: 0.4 }, { p: [-1.4, 0.40, 0], area: 0.35 }] }), rig: RIG, mast: { free: 2.3, held: 6.8, stiff: 42000, kinks: 4400 } /* I = 60 cm4 for its big section [A] */, jib: JIB, kite: KITE, boards: BOARDS, helm: RUDDER, helms: [APART, -APART], sailor: CREW, bal: BAL, deep: 0.6, far: 19, turtle: { edge: APART, out: 0.85, high: 0.5, along: 2.4, line: 0.55, secs: 90 }, airs: { hull: [0.40, 1.60], rig: [0.22, 0.22], crew: [0.68, 1.1] } };
export class CatCraft extends SailCraft {
  static PADS = [{ name: 'Sail and weight', left: 'Lean left', right: 'Lean right', up: 'Sail out', down: 'Sail in' }, { name: 'Steering', left: 'Left', right: 'Right', up: 'Weight forward', down: 'Weight back' }];
  constructor(o: Setting) { super(o, BOAT); }
}
