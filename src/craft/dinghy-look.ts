// How the dinghy is drawn: hull and cockpit from the lines the physics has (dinghy.js); the rest is sail-look.js.
import { Solid } from './mesh.js'; import { blade, sailLook } from './sail-look.js'; import { ON } from './paint.js';
import { ring, half, keel, sheer, LONG, RIG, BOARD, RUDDER } from './dinghy.js'; import { clamp, mix, smooth } from '../ride/math.js';
type Engine = import('../engine.js').WaveEngine;
type Man = import('./sail-look.js').Man;
const SPARE = ['#ecebe4', '#e3a51f', '#24465c'];
const WELL = [-1.72, -0.02], FLOOR = 0.06, HINGE = -2.13, TILL = 1.05;
// The hull as it is seen: the same rings, but with a cockpit let into the deck
export function dinghySolid([white, bright, dark]: string[], art?: string | null) {
  const s = new Solid(), X = []; for (let i = 0; i <= 60; i++) X.push(-LONG / 2 + LONG * i / 60 * 0.999); for (const e of WELL) X.push(e - 0.004, e + 0.004); X.sort((a, b) => a - b); const S = (x: number) => Math.max(sheer(x), keel(x) + 0.04), fine = (r: number[][]) => { const o: number[][] = []; for (let j = 0; j < r.length; j++) { const a = r[j], b = r[(j + 1) % r.length]; o.push(a, a.map((v, i) => (v + b[i]) / 2)); } return o; };
  const bottom = (x: number) => { const r = ring(x), n = r.length, k = r.findIndex(p => p[1] >= S(x) - 1e-6), up = r.slice(0, k + 1), down = r.slice(n - k); return fine([...down, ...up]).slice(0, -1); }, paint = (p: number[]) => { const h = (p[1] - keel(p[0])) / Math.max(0.05, S(p[0]) - keel(p[0])); return art ? [p[0], h, p[2]] : h > 0.80 ? bright : h > 0.70 ? dark : white; };
  s.patch(X.map(bottom), { art: ON.hull, c: paint, rough: 0.22, coat: 1 }); { const r = bottom(X[0]); s.lid(r, { art: ON.stern, c: art ? p => [p[2] / 0.55, (p[1] - 0.12) / 0.14, 0] : white, rough: 0.25, coat: 1 }); }
  const inside = (x: number) => x > WELL[0] && x < WELL[1], deck = (x: number) => { const W = 0.97 * half(x), y = S(x), w = Math.min(0.40, 0.62 * W), d = inside(x) ? FLOOR : y + 0.028, e = inside(x) ? FLOOR : y + 0.02; return [[-W, y], [-0.8 * W, y + 0.014], [-w - 0.02, y + 0.018], [-w, y + 0.012], [-w + 0.03, e], [0, d], [w - 0.03, e], [w, y + 0.012], [w + 0.02, y + 0.018], [0.8 * W, y + 0.014], [W, y]].map(([z, v]) => [x, v, z]); };
  s.patch(X.map(deck), { art: ON.deck, c: (p: number[]) => { const k = p[1] < 0.12 ? 2 : inside(p[0]) ? 1 : 0; return art ? [p[0], p[2], k] : k > 1 ? '#d3d5d2' : white; }, rough: 0.4, coat: 0.6 }); s.tube([[-1.55, 0.13, 0], [-0.8, 0.17, 0], [-0.1, 0.13, 0]], 0.012, { sides: 6, wide: 3, c: '#1b1e22', rough: 0.8 });
  blade(s, BOARD.x, 0.52, 1.40, 0.36, 0, '#e9e6dc'); // the board goes through the deck: a head of it stands out of the trunk
  blade(s, -0.07, 0.10, 0.72, 0.21, 1, '#e9e6dc'); s.tube([[-0.06, 0.05, 0], [-0.06, 0.34, 0]], 0.025, { sides: 6, c: '#24282c', part: 1 }); s.tube([[-0.05, 0.33, 0], [0.45, 0.36, 0], [TILL, 0.37, 0]], 0.016, { sides: 7, c: '#30343a', rough: 0.4, part: 1 });
  s.tube([[RIG.x, 0.2, 0], [RIG.x - RIG.rake * 0.8, 1.0, 0], [RIG.x - RIG.rake * RIG.luff * 0.5, RIG.boom + 0.5 * RIG.luff, 0], [RIG.x - RIG.rake * RIG.luff, RIG.boom + RIG.luff + 0.04, 0]], [0.033, 0.032, 0.029, 0.017], { sides: 10, c: '#aab0b4', rough: 0.35, coat: 0.4 }); return s;
}
export const createLook = (engine: Engine, man: Man) => sailLook(engine, man, { art: true, solid: dinghySolid, rig: RIG, cut: { head: 0.04, round: 0.9 }, spare: SPARE, long: 4.2, wide: 1.36, hinge: HINGE, till: TILL, tillY: 0.37, seat: { low: 0.26, high: 0.37, edge: 0.62, foot: [0.10, -0.06], hikes: [0.45, 0.98] }, sheet: { block: [-0.62, 0.12, 0], mid: 1.55, end: 2.62, car: [-1.98, 0.31, 0.5], vang: 0.42 } });
