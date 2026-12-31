// A single-handed dinghy of the size of an ILCA 7, for sail.js: her lines, her weights, her sail and foils, and a sailor who is a third of all the weight. [M] measured, [T] textbook, [A] assumed; the sources are in docs/VEHICLES.md.
import { ALLOY, SailCraft } from './sail.js'; import { smooth } from '../ride/math.js';
import type { Boat } from './sail.js';
import type { Setting } from './run.js';
export const LONG = 4.23, WIDE = 1.37, X0 = -LONG / 2;
export const half = (x: number) => { const u = (x - X0) / LONG; return WIDE / 2 * (u < 0.42 ? 1 - 0.20 * ((0.42 - u) / 0.42) ** 2 : Math.max(0.004, 1 - ((u - 0.42) / 0.58) ** 2.3)); }; // half its width [read off drawings]
export const keel = (x: number) => -0.095 + 0.085 * smooth(-0.6, -2.4, x) + 0.40 * Math.max(0, (x - 0.55) / 1.565) ** 3.0, sheer = (x: number) => 0.235 + 0.075 * Math.max(0, x / 2.115) ** 1.6;
export const ring = (x: number) => { const W = half(x), K = keel(x), S = Math.max(sheer(x), K + 0.04), h = S - K, v = 0.07 + 0.35 * smooth(0.6, 2.1, x), s = [[0, K], [0.42 * W, K + 0.42 * v * Math.min(h, W * 0.55)], [0.72 * W, K + 0.75 * v * Math.min(h, W * 0.55) + 0.035 * h], [0.90 * W, K + 0.33 * h], [W, K + 0.80 * h], [0.97 * W, S], [0.5 * W, S + 0.02], [0, S + 0.03]]; return [...s.map(([z, y]) => [x, y, z]), ...s.slice(1, -1).reverse().map(([z, y]) => [x, y, -z])]; };
export const STATIONS = [-2.115, -1.75, -1.35, -0.95, -0.55, -0.15, 0.25, 0.65, 1.0, 1.35, 1.65, 1.9, 2.05, 2.11];
// mass and inertia: hull 59 kg and mast, sail, boom, foils 20.5; the mast is what makes it slow to roll [reckoned from the masses]
export const DINGHY = { mass: 79.5, inertia: [78, 88, 165], at: [-0.05, 0.42, 0] };
export const RIG = { x: 1.20, rake: 0.06, boom: 0.98, luff: 5.10, foot: 2.74, area: 7.06, strips: 4, twist: 0.20, swings: 11, weighs: 6.5, arm: 1.3, least: 0.14, most: 1.55, sheet: { at: 2.45, high: 0.55, falls: 3 }, tube: 0.018 }; // twist: rad from boom to top; swings: kg m2 of boom and sail about the mast; least, most: rad; sheet: as in sail.js, blocks [A]; tube: m3 of the sealed mast [A]
export const BOARD = { x: 0.12, top: -0.08, span: 0.80, area: 0.27, slope: 4.4, stall: 0.27, round: 4.7, parts: 2 }, RUDDER = { x: -2.17, top: -0.02, span: 0.60, area: 0.125, slope: 3.8, stall: 0.33, round: 3.6, parts: 1, most: 0.70, fast: 2.6 }; // areas and slopes [A: not found measured; slopes from span and area, T]
export const SAILOR = { mass: 80, own: [5.5, 4.5, 5.5], at: [-0.30, 0.52, 0], out: 0.96, fore: 0.45, late: 0.22, fast: 1.5, body: { k: [8000, 16000, 8000], c: [800, 1000, 800], grip: [500, 700, 850], press: 0.5, reach: [0.7, 0.6, 0.6], sink: 0.12, legs: 4200 }, swims: 0.8, climbs: 2.6 }; // out: his middle at most that far from the middle line [Day 2017]
export const BAL = { f: 1, slow: 0.6, p: 0.15, d: 0.20, i: 0.20 }; // his own balance: share of the sail's push that he answers as he feels it in sheet and seat; m of weight to the high side per rad of heel, per rad/s, per rad s [A]
export const BOAT: Boat = { shape: () => ({ rings: STATIONS.map(ring), mass: DINGHY.mass, inertia: DINGHY.inertia, at: DINGHY.at, beam: 1.1, long: LONG, rider: { ...SAILOR }, rough: 0.0036, steady: 1, looks: { x: [-1.9, -0.65, 0.65, 1.9], z: [-0.55, 0.55], y: 0 }, keel: [[-1.9, -0.05, 0], [0, -0.1, 0], [0.12, -0.88, 0], [1.6, 0.05, 0]], probes: [{ p: [1.3, 0.34, 0], area: 0.5 }, { p: [-0.6, 0.32, 0], area: 0.6 }] }), rig: RIG, mast: { ...ALLOY, free: 5.2 }, boards: [BOARD], helm: RUDDER, sailor: SAILOR, bal: BAL, deep: 0.3, far: 11, airs: { hull: [0.28, 0.86], rig: [0.06, 0.06], crew: [0.30, 0.50] } };
export class DinghyCraft extends SailCraft {
  static PADS = [{ name: 'Sail and weight', left: 'Lean left', right: 'Lean right', up: 'Sail out', down: 'Sail in' }, { name: 'Steering', left: 'Left', right: 'Right', up: 'Weight forward', down: 'Weight back' }];
  constructor(o: Setting) { super(o, BOAT); }
}
