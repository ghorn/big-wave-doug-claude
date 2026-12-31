// A small racing skiff of the size of a 29er, for sail.js: a light flat hull that planes, a sail with a full head, a jib that goes over by itself, and one or two sailors, of whom one hangs in the trapeze. [M] measured, [T] textbook, [A] assumed; the sources are in docs/VEHICLES.md.
import { SailCraft } from './sail.js'; import { smooth } from '../ride/math.js';
import type { Boat } from './sail.js';
import type { Setting } from './run.js';
export const LONG = 4.45, WIDE = 1.70, X0 = -LONG / 2;
export const half = (x: number) => { const u = (x - X0) / LONG; return WIDE / 2 * (u < 0.40 ? 1 - 0.10 * ((0.40 - u) / 0.40) ** 2 : Math.max(0.006, 1 - ((u - 0.40) / 0.60) ** 2.0)); }; // half its width at the edge
export const keel = (x: number) => -0.105 + 0.095 * smooth(-0.3, -2.4, x) + 0.09 * Math.max(0, (x - 0.9) / 1.325) ** 3, sheer = (x: number) => 0.30 + 0.12 * Math.max(0, x / 2.225) ** 1.5; // the bow is nearly plumb
export const ring = (x: number) => { const W = half(x), w = W * (0.74 + 0.16 * smooth(0.6, 2.2, x)) /* the bottom is narrower than the edge he sits on */, K = keel(x), S = sheer(x), h = S - K, v = 0.10 + 0.75 * smooth(0.2, 2.2, x), s = [[0, K], [0.5 * w, K + 0.5 * v * Math.min(h, w * 0.6)], [0.85 * w, K + 0.85 * v * Math.min(h, w * 0.6) + 0.02 * h], [w, K + 0.36 * h], [W, S - 0.07], [W, S], [0.5 * W, S - 0.02], [0, S - 0.02]]; return [...s.map(([z, y]) => [x, y, z]), ...s.slice(1, -1).reverse().map(([z, y]) => [x, y, -z])]; };
export const STATIONS = [-2.225, -1.85, -1.45, -1.05, -0.6, -0.15, 0.3, 0.7, 1.1, 1.45, 1.75, 1.98, 2.14, 2.22];
export const RIG = { x: 0.62, rake: 0.05, boom: 0.92, luff: 5.35, foot: 2.15, area: 8.9, strips: 4, twist: 0.20, swings: 9, weighs: 6.5, arm: 1.1, least: 0.10, most: 1.35, haul: 0.9, eases: 1.9, purchase: 3, pull: 260, tube: 0.016 };
export const JIB = { x: 2.10, y: 0.42, rake: 0.34, luff: 4.2, foot: 1.65, area: 3.7, strips: 2, sits: 0.20, follows: 0.75, twist: 0.12 };
export const KITE = { x: 3.55, y: 0.55, rake: 0.62, luff: 4.9, foot: 3.6, area: 15.5, strips: 3, most: 1.15, draws: 0.42, from: [1.85, 2.15], hoist: 3.5, lower: 2.5, robs: 0.6, twist: 0.10 }; // most [T: near the ORC table for one on a sprit]
export const BOARD = { x: 0.10, top: -0.09, span: 1.05, area: 0.30, slope: 4.7, stall: 0.27, round: 6.2, parts: 2 }, RUDDER = { x: -2.38, top: -0.02, span: 0.78, area: 0.15, slope: 4.2, stall: 0.33, round: 4.6, parts: 1, most: 0.70, fast: 2.6 }; // [A: areas not found]
const HELD = { k: [9000, 18000, 9000], c: [900, 1100, 900], grip: [700, 900, 1100], press: 0.5, reach: [0.7, 0.6, 0.7], sink: 0.12, legs: 4200 };
// Two of them go as one weight, 72 kg at the helm and 66 at the trapeze: hiking he brings his middle 1.05 m out, the other hers or his 1.85, together 1.43. Alone he hangs in the trapeze himself, and holds the tiller by a longer stick
export const CREW = { 2: { mass: 138, own: [14, 14, 14], at: [-0.35, 0.72, 0], out: 1.43, fore: 0.5, late: 0.22, fast: 1.6, body: HELD, swims: 0.8, climbs: 2.6 }, 1: { mass: 78, own: [6, 5, 6], at: [-0.45, 0.72, 0], out: 1.80, fore: 0.5, late: 0.22, fast: 1.8, body: HELD, swims: 0.8, climbs: 2.6 } };
export const BAL = { f: 1, slow: 0.4, p: 0.5, d: 0.3, i: 0.2, calm: 0.7 };
export const boatFor = (crew: 1 | 2): Boat => ({ shape: () => ({ rings: STATIONS.map(ring), mass: 94, inertia: [80, 105, 190], at: [-0.05, 0.50, 0], beam: 1.2, long: LONG, rider: { ...CREW[crew] }, rough: 0.0036, steady: 1, looks: { x: [-2.0, -0.7, 0.7, 2.0], z: [-0.6, 0.6], y: 0 }, keel: [[-2.0, -0.05, 0], [0, -0.1, 0], [0.10, -1.14, 0], [1.7, 0.0, 0]], probes: [{ p: [1.3, 0.34, 0], area: 0.5 }, { p: [-0.6, 0.32, 0], area: 0.7 }] }), rig: RIG, jib: JIB, kite: crew === 1 ? undefined : KITE, boards: [BOARD], helm: RUDDER, sailor: CREW[crew], bal: BAL, deep: 0.45, far: 12, airs: { hull: [0.40, 1.06], rig: [0.14, 0.14], crew: crew === 1 ? [0.36, 0.60] : [0.62, 1.0] } });
export class SkiffCraft extends SailCraft {
  static PADS = [{ name: 'Sheet and weight', left: 'Out to the left', right: 'Out to the right', up: 'Sheet in', down: 'Sheet out' }, { name: 'Tiller', left: 'Steer left', right: 'Steer right', up: 'Weight forward', down: 'Weight back' }];
  constructor(o: Setting & { crew?: number }) { super(o, boatFor(o.crew === 1 ? 1 : 2)); }
}
