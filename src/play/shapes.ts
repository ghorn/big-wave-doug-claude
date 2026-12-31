// The shapes of the surfboards, from the numbers a shaper writes on the stringer. Only the shape: the paint is in boards.js, what the board does in the water in src/ride.
// shape({ length, width, thick, rocker: [nose, tail, how late the nose rises, lowest place], wide, nose, tail, end, fins, straps, look }) gives what boards.js, leash.js, marks.js and sea.js read. All in metres:
//   wide: where it is widest, ahead of the middle; nose: width a foot from the nose, or [width, how pointed]; tail: 'pin', 'round', 'squash' or 'swallow'; end: width a foot from the tail
//   fins: 'single', 'twin', 'thruster', 'quad' or a list of [x, z, depth, base, rake]; straps: [[x, turn], ...], front and back foot; look: which paint. The leash: cordOf() of src/ride/gear.js
import { cordOf, gearFor } from './parts.js';
const FOOT = 0.3048, clamp = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v, ss = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
import type { Board as Parts, FoilPart } from '../ride/gear.js';
// A board as the shaper writes it down
export interface Asked { length: number; width: number; thick: number; rocker?: number[]; wide?: number; nose: number | number[]; tail?: string; end: number; fins?: string | number[][]; straps?: number[][] | null; leash?: number | null; look?: string | null }
// What is made of it. half: half the width; rock: rise of nose and tail; mast: where one stands under a foil board; raft: a lounger
export interface Board { L: number; half: number; thick: number; wide: number; nose: number[]; tail: number[]; cut: number; rock: number[]; fins: number[][]; notch?: number; leash?: number; look?: string | null; straps?: number[][]; cutTo?: number[]; mast?: number; raft?: boolean; deep?: number; chord?: number; stout?: number; front?: Blade; back?: Blade }
// A wing of the foil: how far ahead of the middle, half its span, its chord in the middle and at the tip
export interface Blade { x: number; half: number; root: number; tip: number }
interface Hung { board: Parts; foil: FoilPart | null }
// tail: [how pointed it runs out, width left at the very end, depth of the notch]
const TAILS: Record<string, [sharp: number, left: number, notch: number]> = { pin: [0.92, 0.012, 0], round: [0.52, 0, 0], squash: [0.80, 0.135, 0], swallow: [0.75, 0.225, 0.105] };
// Half the width at u, -1 at the tail and 1 at the nose
export const halfAt = (s: Pick<Board, 'half' | 'wide' | 'nose' | 'tail' | 'cut'>, u: number) => { const c = s.wide, front = u > c, t = front ? (u - c) / (1 - c) : (c - u) / (1 + c), [p, k] = front ? s.nose : s.tail; let w = Math.max(0, 1 - t ** p) ** k; if (!front && s.cut) w = s.cut + (1 - s.cut) * w - 0.22 * s.cut * ss(0.955, 1, t); return s.half * Math.max(0.001, w); };
// How far the bottom rises above its lowest place at u, -1 at the tail and 1 at the nose; and how thick the board is there. The same curves as the water has (rockerAt and Hull in src/ride/hull.js); boards without a third number are drawn by an older one.
export const rise = ({ rock: [nose, tail, lift, low = 0.5] }: Pick<Board, 'rock'>, u: number) => { if (!lift) return nose * Math.max(0, u) ** 2.6 + tail * Math.max(0, -u) ** 2.8; const x = (u + 1) / 2; return x < low ? tail * ((low - x) / low) ** 2 : nose * ((x - low) / (1 - low)) ** lift; };
export const thickAt = (s: Pick<Board, 'rock' | 'thick'>, u: number) => s.thick * (s.rock[2] ? 1 - 0.55 * u * u : 0.30 + 0.70 * (1 - Math.abs(u) ** 2.6));
// Height of the deck and of the bottom on the stringer over the middle of the deck
export const deckAt = (s: Pick<Board, 'rock' | 'thick'>, u: number) => s.rock[2] ? rise(s, u) - s.thick + thickAt(s, u) : rise(s, u) - (s.thick - thickAt(s, u)) / 2, soleAt = (s: Pick<Board, 'rock' | 'thick'>, u: number) => deckAt(s, u) - thickAt(s, u);
export function shape({ length: L, width, thick, rocker, wide = 0, nose, tail = 'squash', end, fins = 'thruster', straps = null, look = null }: Asked) {
  const half = width / 2, H = L / 2, c = wide / H, [sharp, left, notch] = TAILS[tail], cut = left / width, [nw, point] = Array.isArray(nose) ? nose : [nose, 0.72];
  // the curve (1 - t^p)^k passes through the given width a foot from the end
  const bend = (w: number, k: number, t: number) => clamp(Math.log(1 - clamp(w, 0.05, 0.98) ** (1 / k)) / Math.log(t), 1.6, 9), a = (H - FOOT - wide) / (H - wide), b = (H - FOOT + wide) / (H + wide);
  const s: Board = { L, half, thick, wide: c, nose: [bend(nw / width, point, a), point], tail: [bend((end / width - cut) / (1 - cut), sharp, b), sharp], cut, notch, rock: rocker!, fins: [], leash: cordOf({ length: L }).long, look };
  const side = (x: number, k: number) => halfAt(s, x / H) * k, at = (d: number) => -H + d, big = 0.9 + 0.1 * L / 1.85, set = (x: number, k: number, deep: number, base: number, rake: number) => { const z = side(x, k); s.fins.push([x, z, deep * big, base * big, rake * big], [x, -z, deep * big, base * big, rake * big]); };
  if (typeof fins !== 'string') s.fins = fins; else if (fins === 'single') s.fins.push([at(0.34), 0, 0.225, 0.20, 0.13]); else if (fins === 'twin') set(at(0.27), 0.80, 0.125, 0.185, 0.075); // keels
  else if (fins === 'quad') { set(at(0.345), 0.80, 0.114, 0.110, 0.062); set(at(0.205), 0.60, 0.098, 0.095, 0.052); } else { s.fins.push([at(0.145), 0, 0.112, 0.110, 0.062]); set(at(0.34), 0.80, 0.114, 0.112, 0.062); }
  if (straps) s.straps = straps; return s;
}
// A foil board with what hangs under it, from the parts of the ride (gearFor in src/ride/gear.js): sizes and places are those that the water has. x is ahead of the middle of the board, y from its deck.
const PLAN = ((tip: number) => { let s = 0; const n = 400; for (let i = 0; i < n; i++) s += planform((i + 0.5) / n, tip) / n; return s; }), STAB = 6; // mean chord as a share of the middle one; aspect of the stabiliser, as in src/ride/foil.js
export function planform(a: number, tip: number) { return (1 + (tip - 1) * a ** 1.4) * Math.sqrt(Math.max(0.02, 1 - a ** 7)); } // chord at a, 0 in the middle and 1 at the tip
export function foilShape({ board: b, foil: f }: Hung) {
  const L = b.length, at = -0.17 * L, blade = (area: number, aspect: number, tip: number) => { const span = Math.sqrt(area * aspect), root = area / span / PLAN(tip); return { half: span / 2, root, tip: root * tip }; };
  return { L, half: b.beam / 2, thick: b.thick, wide: 0.02, nose: [3.0, 0.62], tail: [3.6, 1], cut: 0.62, rock: [b.nose, b.tail], fins: [], leash: cordOf(b).long,
    mast: at - 0.1, deep: b.thick + f!.mast, chord: f!.chord, stout: f!.thick, front: { x: at, ...blade(f!.area, f!.aspect, 0.415) }, back: { x: at - f!.arm, ...blade(f!.stab, STAB, 0.56) } };
}
// Length, width, thickness and straps as in src/ride/gear.js, where the water has them; the bend is taken from there. The family, in feet and inches: 9'2, 7'6, 5'8, 6'8, 7'6, 9'0, 10'0, and two to be towed on, 6'0 and 7'0, narrow and heavy. The 6'1 is 'short' in boards.js.
export const FAMILY: Record<string, Asked> = {
  longboard: { length: 2.79, width: 0.572, thick: 0.073, nose: [0.462, 0.50], tail: 'round', end: 0.395, fins: 'single', look: 'long' },
  funboard: { length: 2.29, width: 0.559, thick: 0.073, wide: 0.02, nose: [0.405, 0.56], tail: 'round', end: 0.385, look: 'fun' },
  fish: { length: 1.73, width: 0.521, thick: 0.059, wide: 0.05, nose: [0.395, 0.64], tail: 'swallow', end: 0.410, fins: 'twin', look: 'fish' },
  stepup: { length: 2.03, width: 0.495, thick: 0.067, wide: 0.02, nose: 0.295, tail: 'round', end: 0.345, look: 'step' },
  semigun: { length: 2.29, width: 0.508, thick: 0.070, wide: 0.05, nose: 0.295, tail: 'pin', end: 0.315, look: 'semi' },
  gun9: { length: 2.74, width: 0.525, thick: 0.081, wide: 0.10, nose: 0.292, tail: 'pin', end: 0.290, fins: 'quad', look: 'gun9' },
  gun: { length: 3.05, width: 0.52, thick: 0.082, wide: 0.13, nose: 0.295, tail: 'pin', end: 0.285, look: 'gun' },
  tow: { length: 1.83, width: 0.42, thick: 0.045, wide: 0.02, nose: 0.255, tail: 'squash', end: 0.290, straps: [[0.055, 0.35], [-0.645, 0.05]], look: 'tow' },
  wake: { length: 1.52, width: 0.53, thick: 0.050, wide: 0.02, nose: [0.42, 0.62], tail: 'squash', end: 0.43, look: 'fun' },
  tow7: { length: 2.13, width: 0.43, thick: 0.050, wide: 0.05, nose: 0.240, tail: 'pin', end: 0.269, fins: 'quad', straps: [[-0.04, 0.35], [-0.74, 0.05]], look: 'tow' },
};
export const bendOf = (key: string) => { const b = gearFor('surf', key).board; return [b.nose, b.tail, b.lift!, b.low]; };
for (const k in FAMILY) FAMILY[k].rocker = bendOf(k);
