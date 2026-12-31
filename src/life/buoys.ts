// Three orange buoys and a moored boat on the flat lagoon: something to ride to and to turn round. Pictures only, nobody can hit them, and nothing is asked of him.
//   const M = moor({ x, z, heading, down });   where they lie, in a line the way he goes by himself, across the wind, a little to leeward: there the picture, which looks past the wing, shows them until he is close. down: where the wind blows to, rad, for a wing; left out behind the ski, who goes straight: M.buoys [[x, z], ...], M.all for crowd.js (Crowd.moor), which floats and draws them
//   const round = createRound();   round.start(M.buoys | null);   round.step(seconds, x, z, free) => 'First buoy, 21 s' once at each, in whatever order; free: false while another line stands there
// A buoy counts when he has come within NEAR of it and moves away again: on which side, how near and how fast is his affair.
import { Mesh } from './figures.js';
export const LINE = { first: 110, gap: 90, aside: 4, rope: 9, boat: [385, 20], falls: 0.19 }, NEAR = 35, LATE = 4; // m ahead of the start, between two, to the side of his way, more behind the ski, where the picture is taken from close by, and the boat: ahead and to the side; falls: rad a wing slips to leeward of the way he points at the start (measured: 60 m to the side on 320, thumb still or swaying); m; s a line waits for its turn
const NAMES = ['First', 'Second', 'Third'], ORANGE = [232, 88, 18], WHITE = [232, 232, 226], round14 = (y: number, r: number, k = 14) => Array.from({ length: k }, (_, j) => { const a = j / k * 2 * Math.PI; return [r * Math.cos(a), y, r * Math.sin(a)]; });
// An inflated race mark, as they are laid out for a day: 2 m across, 2.2 m out of the water, a white band
export const buoy = () => { const m = new Mesh(), k = 1.38, ring = (y: number, r: number) => round14(k * y, k * r); m.loft([[-0.35, 0.60], [-0.2, 0.72], [0.1, 0.75], [0.7, 0.72]].map(([y, r]) => ring(y, r)), ORANGE); m.loft([[0.7, 0.722], [1.0, 0.70]].map(([y, r]) => ring(y, r)), WHITE); m.loft([[1.0, 0.70], [1.35, 0.66], [1.52, 0.54], [1.6, 0.30]].map(([y, r]) => ring(y, r)), ORANGE); return m.tube([[0, 2.14, 0], [0, 2.45, 0]], 0.05, [40, 42, 44], undefined, undefined, 6); };
export function moor({ x, z, heading, down }: { x: number; z: number; heading: number; down?: number }) {
  const lee = Number.isFinite(down) ? Math.sign(Math.sin(down! - heading)) || 1 : 0, way = heading + lee * LINE.falls, side = lee || 1, c = Math.cos(way), s = Math.sin(way), at = (a: number, b: number) => [x + a * c - b * s, z + a * s + b * c], buoys = NAMES.map((_, i) => at(LINE.first + i * LINE.gap, side * (lee ? LINE.aside : LINE.rope))), b = at(LINE.boat[0], side * LINE.boat[1]);
  const one = (p: number[], kind: string, more: Pick<Moored, 'group' | 'soft' | 'wide' | 'seed' | 'yaw'>): Moored => ({ x: p[0], z: p[1], kind, y: NaN, v: 0, nx: 0, nz: 0, d: 0, duck: 0, ...more });
  return { buoys, all: [...buoys.map((p, i) => one(p, 'buoy', { group: 'buoys', soft: 0.18, wide: 1, seed: 0.2 + 0.3 * i, yaw: i })), one(b, 'boat', { group: 'craft', soft: 0.6, wide: 0.55, seed: 0.4, yaw: way + 2.2 })] };
}
const clock = (s: number) => s < 60 ? `${Math.round(s)} s` : `${Math.floor(Math.round(s) / 60)} min ${Math.round(s) % 60} s`;
export function createRound() {
  let L: Mark[] = [], due = '', since = 0;
  return {
    start(buoys?: number[][] | null) { L = (buoys || []).map(p => ({ p, low: Infinity, done: false })); due = ''; since = 0; }, get left() { return L.filter(b => !b.done).length; },
    step(t: number, x: number, z: number, free = true) {
      for (let i = 0; i < L.length; i++) { const b = L[i], d = Math.hypot(x - b.p[0], z - b.p[1]); if (b.done) continue; b.low = Math.min(b.low, d); if (b.low < NEAR && d > b.low + 2) { b.done = true; since = t; due = L.every(q => q.done) ? `All ${['', 'one', 'two', 'three'][L.length]} buoys, ${clock(t)}` : `${NAMES[i]} buoy, ${clock(t)}`; } }
      if (!due) return ''; if (free) { const said = due; due = ''; return said; } if (t - since > LATE) due = ''; return '';
    }
  };
}
import type { Moored } from './crowd.js';
// p: where it lies; low: the nearest he has been to it, m
interface Mark { p: number[]; low: number; done: boolean }
