// How the racing skiff is drawn: a flat open hull with broad edges to stand on, a sprit for the gennaker, and our second sailor on the wire; the rest is sail-look.js.
import { Solid } from './mesh.js'; import { blade, sailLook } from './sail-look.js'; import { ON } from './paint.js'; import { createFigure } from '../play/doug.js'; import { RIDERS } from '../play/riders.js';
import { ring, half, keel, sheer, LONG, WIDE, RIG, JIB, KITE, BOARD, RUDDER } from './skiff.js';
import type { WaveEngine } from '../engine.js';
import type { Man } from './sail-look.js';
import type { SkiffCraft } from './skiff.js';
const COLOURS = { doug: ['#f0eee6', '#e4552d', '#17324a'], ella: ['#eef2f8', '#8f7fd6', '#3a86bf'], savannah: ['#f4efe4', '#22a39a', '#c93f5b'] }, SPARE = ['#efeee7', '#e0a21c', '#20465c'], TILL = 1.0, HINGE = RUDDER.x + 0.08, FLOOR = 0.10, WELL = 0.35;
const MATES: Record<string, string> = { doug: 'laird' }; // who goes with whom; with everybody else Doug
export function skiffSolid([white, bright, dark]: string[], art?: string | null) {
  const s = new Solid(), X: number[] = []; for (let i = 0; i <= 60; i++) X.push(-LONG / 2 + LONG * i / 60 * 0.999); X.push(WELL - 0.005, WELL + 0.005); X.sort((a, b) => a - b);
  const bottom = (x: number) => { const r = ring(x), n = r.length, k = r.findIndex(p => p[1] >= sheer(x) - 1e-6), l = [...r.slice(n - k), ...r.slice(0, k + 1)], o: number[][] = []; for (let j = 0; j < l.length; j++) { o.push(l[j]); if (l[j + 1]) o.push(l[j].map((v, i) => (v + l[j + 1][i]) / 2)); } return o; };
  s.patch(X.map(bottom), { art: ON.hull, c: (p: number[]) => { const h = (p[1] - keel(p[0])) / Math.max(0.05, sheer(p[0]) - keel(p[0])); return art ? [p[0], h, p[2]] : h > 0.60 ? bright : h > 0.50 ? dark : white; }, rough: 0.2, coat: 1 }); s.lid(bottom(X[0]), { art: ON.stern, c: art ? p => [p[2] / 0.72, (p[1] - 0.14) / 0.16, 0] : white, rough: 0.25, coat: 1 });
  const deck = (x: number) => { const W = half(x), y = sheer(x), open = x < WELL, w = Math.min(0.50, 0.62 * W), d = open ? FLOOR : y + 0.03; return [[-W, y], [-W + 0.02, y + 0.015], [-w - 0.02, y + 0.012], [-w, y], [-w + 0.04, open ? FLOOR + 0.01 : y + 0.02], [0, d], [w - 0.04, open ? FLOOR + 0.01 : y + 0.02], [w, y], [w + 0.02, y + 0.012], [W - 0.02, y + 0.015], [W, y]].map(([z, v]) => [x, v, z]); };
  s.patch(X.map(deck), { art: ON.deck, c: (p: number[]) => { const k = p[1] < 0.2 ? 2 : Math.abs(p[2]) > 0.5 && p[0] < 0.5 ? 1 : 0; return art ? [p[0], p[2], k] : [white, '#3a4046', '#c9ccca'][k]; }, rough: 0.5, coat: 0.4 });
  s.tube([[1.2, 0.40, 0], [2.3, 0.47, 0], [KITE.x, KITE.y - 0.03, 0]], [0.030, 0.030, 0.022], { sides: 8, c: '#23272c', rough: 0.35, coat: 0.5 });
  blade(s, BOARD.x, 0.50, 0.50 + 1.14, 0.31, 0, '#eceae2'); blade(s, -0.04, 0.20, 1.0, 0.21, 1, '#eceae2'); s.tube([[-0.02, 0.10, 0], [-0.02, 0.42, 0]], 0.026, { sides: 6, c: '#24282c', part: 1 }); s.tube([[-0.02, 0.41, 0], [0.45, 0.43, 0], [TILL, 0.44, 0]], 0.016, { sides: 7, c: '#30343a', rough: 0.4, part: 1 });
  const top = RIG.boom + RIG.luff + 0.04, at = (y: number) => [RIG.x - RIG.rake * (y - 0.2), y, 0]; s.tube([at(0.12), at(1.2), at(3.6), at(top)], [0.032, 0.032, 0.028, 0.017], { sides: 10, c: '#2c3035', rough: 0.35, coat: 0.5 }); for (const g of [-1, 1]) s.tube([[0.25, sheer(0.25), g * 0.80], [...at(3.0).slice(0, 2), g * 0.30], [...at(4.6).slice(0, 2), 0.02 * g]], 0.003, { sides: 4, c: '#9aa1a6', ends: false }); s.tube([[...at(3.0).slice(0, 2), -0.30], [...at(3.0).slice(0, 2), 0.30]], 0.010, { sides: 5, c: '#2c3035' }); return s;
}
export async function createLook(engine: WaveEngine, man: Man, craft: SkiffCraft) {
  const two = !!craft.set.kite, name = MATES[man.rider!] || 'doug', mate: Man | undefined = two ? await createFigure(engine.gl, { rider: RIDERS[name] ? name : 'doug', stance: -man.stance }) : undefined;
  return sailLook(engine, man, { art: true, solid: skiffSolid, rig: RIG, cut: { head: 0.30, round: 0.75 }, jib: JIB, kite: two ? KITE : undefined, mate, wire: { rail: [0.83, 0.32], hounds: [0.42, 4.6], share: two ? [1.05 / 1.43, 1.85 / 1.43] : [1, 0], at: 0.62 }, hues: COLOURS, spare: SPARE, long: LONG, wide: WIDE, hinge: HINGE, till: TILL, tillY: 0.44, seat: { low: 0.36, high: 0.44, edge: 0.80, foot: [0.14, 0.32], hikes: [0.60, 1.05] }, sheet: { block: [-0.55, 0.16, 0], mid: 1.2, end: 1.9, car: [-1.9, 0.33, 0.4], vang: 0.40 } });
}
