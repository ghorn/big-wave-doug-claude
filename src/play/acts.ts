// What stands between the wish of the law and what comes of it, at Expert too: each limit and each helper that acts, shown in the scene at the place where it acts, and only while it acts. As data: a new one is one line here, one mark in scopescene.js and one line in report-laws.js. RULE of the player: whatever changes his wish or keeps him on his feet can be seen here, and as strong as it acts, never by a switch (tests/play/scope.test.mjs keeps it).
//   ACTS: { id, word, of: c => [how much, of 1; the number that is written beside it] }
// How much: 0 nothing is drawn, 1 it acts fully; it goes from the one to the other between two values and then over FADE s, so nothing blinks. Kept in the log as 'act.ID' and 'act.ID.n' (signals.js, scope.js): in a replay it is the same picture
//   few(w)         of each name, how much of it is written: about four at one time
//   weights(v)     what each is drawn with, 0 to 1: the strongest as it is, the others thinner. It goes over smoothly when another becomes the strongest
import { PRESS, MOST } from '../ride/laws.js'; import { LONG } from '../ride/reflex.js'; import { atEdge } from './lawview.js';
import type { Seen } from './signals.js';
import type { LawId, Told } from '../ride/laws.js';
type R = Seen['R'];
type Much = [much: number, n: number];
// A limit or a helper that acts between the wish and the deed
export interface Act { id: string; word: string; foil?: true; exact?: true /* its number is a time course that is read: not smoothed, or it comes FADE late */; of: (c: Seen) => Much }
export const FADE = 0.12; const D = 180 / Math.PI, up = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, NONE: Much = [0, NaN], hold = (x: number, m: number) => Math.max(-m, Math.min(m, x));
const law = (f: (l: Told, R: R, c: Seen) => Much) => (c: Seen): Much => c.l && c.h?.free && c.R.mode === 'stand' ? f(c.l, c.R, c) : NONE, stands = (f: (R: R, c: Seen) => Much) => (c: Seen): Much => c.R.kind === 'surf' && !c.R.foil && c.R.mode === 'stand' ? f(c.R, c) : NONE, flies = (f: (R: R) => Much) => (c: Seen): Much => c.R.foil && c.R.mode === 'stand' ? f(c.R) : NONE, only = (id: LawId, f: (l: Told, R: R) => Much) => law((l, R) => l.law.id === id ? f(l, R) : NONE);
export const MOST_EDGE = 1.1, LEAD = [0.5, 0.35], PAST = 0.35; // as in edged() and balance() of ../ride/rider.js: EDGE.end; EDGE.lead and how far it goes; how far past the wish he may lean
const lead = (R: R) => hold(LEAD[0] * (R.crossV || 0), LEAD[1]);
// rad of edge: the wish as he follows it at this moment
export const goesFor = (l: Told, R: R): number => R.bankRef - l.c.cross - lead(R);
export const ACTS: Act[] = [
  // On a foil, with a wing or without: no law of the edge, but these come between him and the water
  { id: 'stalls', word: 'foil stalls', foil: true, of: flies(R => { const n = Math.max(R.foil!.stall[0], R.foil!.stall[1]); return [up(0.05, 0.6, n), 100 * n]; }) }, // too slow or too steep: the water leaves the top of it, and it lifts less
  { id: 'airs', word: 'air on the foil', foil: true, of: flies(R => [up(0.05, 0.5, R.info.ventilated), 100 * R.info.ventilated]) }, // it came too near the surface and drew air down: it lets go
  { id: 'pumps', word: 'pumps', foil: true, of: flies(R => [0.7 * up(0.04, 0.15, R.pumping || 0), 100 * (R.pumping || 0)]) }, // strokes of the legs: his balance lets the board heave meanwhile (rider.js, the same two ends)
  { id: 'lets', word: 'lets it out', foil: true, of: flies(R => { const A = R.info.acts; return A ? [A.grip, A.out * D] : NONE; }) }, // the wing pulls harder than his hands will hold: he lets it out by so much, 0 to 1 from 300 to 500 N (18)
  { id: 'gives', word: 'goes with the water', foil: true, of: flies(R => { const A = R.info.acts; return A ? [0.7 * up(0.15, 1.2, Math.abs(A.flow)), A.flow] : NONE; }) }, // under a wave the water goes sideways, and he lets the board go with it rather than lean against it: how fast that is, m/s, + to his right (18)
  // What the law asks for and does not get
  { id: 'holds', word: 'holds', of: law((l, R) => { const o = R.turning.show.law; return [(1 - Math.min(1, R.wise || 0)) * (l.c.a > 0 ? up(0.8, 1, o!.use!) : 0), o!.holds! * D]; }) }, // Expert: nobody stops the wish there, but board and feet hold no more edge than this. From .8 of it on, full at all of it: he sees it before he falls
  { id: 'cap', word: 'no law asks for more edge', of: law(l => [up(1.08, 1.16, Math.abs(l.raw)), MOST_EDGE * D]) },
  { id: 'helped', word: 'without help', exact: true, of: law((l, R) => { const full = l.c.a > 0 ? hold(l.law.law({ ...l.c, helped: 0, most: MOST, other: MOST }), MOST_EDGE) : 0; return [0.7 * Math.min(1, R.wise || 0) * up(3, 8, Math.abs(full - l.edge) * D), l.law.id === 'line' ? full * D : atEdge(l, full)]; }) }, // what the same thumb asks for at Expert. At Expert too in the first seconds on his feet: the help of the start fades out there
  { id: 'grip', word: 'grip', of: law((l, R) => { const g = R.turning.show.law?.grip; if (!g) return NONE; const low = Math.min(g[0], g[1]); return [1 - low, 100 * low]; }) }, // how much water each rail has for the edge he wants, 0 to 1: the hill pulls the board toward its lower rail and takes it away there (17). Only with the setting "Edge as the hill allows"
  { id: 'waits', word: 'given', exact: true, of: law((l, R) => { const { set, feet } = R.turning.show.law || {}; return set === undefined || feet === undefined ? NONE : [1 - set, l.law.id === 'line' ? feet * D : atEdge(l, feet)]; }) }, // the rail he wants is given as the hill across the board allows: so much of his wish his feet carry out now (17)
  // What the law reads, where that changes what a thumb does
  { id: 'light', word: 'weight on the board', of: law((l, R) => { const reads = l.law.id === 'accel' || l.law.id === 'curve'; return [1 - (reads ? up(0.35, 0.75, R.load1) : up(0.2, 0.4, R.load1)), R.load1]; }) }, // light, at the lip: these two then take more edge for the same thumb, and under .3 no rail steers, whatever the law
  { id: 'pressed', word: 'pressed', of: law((l, R) => l.law.id === 'accel' || l.law.id === 'curve' ? [0.7 * up(1.2, 1.7, R.load1), R.load1] : NONE) }, // and the other way: pressed hard into the water, the same thumb is less edge in these two
  { id: 'slow', word: 'slow: from his nose', of: only('tilt', (l, R) => { const v = Math.hypot(R.Vr[0] - R.crestC!, R.Vr[2]); return [R.sight?.on ? 1 - up(1, 4, v) : 0, v]; }) }, // as good as still against the wave: which way he goes his nose tells
  { id: 'low', word: 'no lower is reckoned', of: only('press', l => { const h = l.c.k.ell; return [1 - up(PRESS.low - 0.02, PRESS.low + 0.03, h), 100 * PRESS.low]; }) },
  { id: 'feels', word: 'water now', of: law((l, R, c) => { const n = c.w ? c.w.fall : NaN; return [n === n ? 0.7 * up(1.5, 5, Math.abs(n - l.c.cross) * D) : 0, n * D]; }) }, // he feels how the water lies over 1.5 m of his way, so behind a bump: every law reckons from what he feels
  // How he does it, the same for all the laws
  { id: 'ahead', word: 'leans ahead', of: law((l, R) => { const n = lead(R) * D; return [0.7 * up(3, 7, Math.abs(n)), n]; }) }, // for the slope that comes, half a second ahead
  { id: 'late', word: 'goes for', exact: true, of: law((l, R) => { const now = goesFor(l, R), off = Math.abs(now - l.raw) * D; return [0.6 * up(5, 11, off), l.law.id === 'line' ? now * D : atEdge(l, now)]; }) }, // the wish is not jumped to: this is what he goes for at this moment, in the law's own unit. In it is all that goes on top of the law in small: from one law to another, the thumb that is finer in its middle, how he goes into a lean
  { id: 'past', word: 'leans no further', of: law((l, R) => { const b = R.bankRef, d = Math.sign(b) || 1, most = Math.max(0, (d * l.edge < 0 ? l.c.other : l.c.most) + PAST + d * l.c.cross); return [up(-0.1, -0.02, Math.abs(b) - most), d * most * D]; }) },
  { id: 'aside', word: 'feet over', of: stands(R => { const n = R.aside || 0; return [0.7 * up(0.025, 0.06, Math.abs(n)), 100 * n]; }) }, // he has shuffled them toward a rail
  { id: 'hips', word: 'hips', of: stands(R => { const n = 100 * R.hip[1]; return [0.8 * up(60, 130, Math.abs(n)), n]; }) }, // he throws them against his fall, and gives that back after it
  { id: 'folds', word: 'folds', of: stands(R => { const n = 100 * R.hip[0]; return [0.8 * up(60, 130, Math.abs(n)), n]; }) }, // the same fore and aft, + forward
  { id: 'walks', word: 'weight', of: stands(R => { const n = 100 * R.stride; return [0.7 * up(4, 10, Math.abs(n)), n]; }) }, // forward or back on the deck, as the thumb asks
  { id: 'catch', word: 'catches himself', of: stands(R => { const n = Math.hypot((R.u[0] - R.refs[8] - R.stride) / R.reach, (R.u[1] - R.refs[LONG + 6]) / R.side); return [0.6 * up(0.45, 0.9, n), 100 * n]; }) }, // he presses elsewhere than a steady turn needs: his whole correction, as a share of how far his feet reach
  { id: 'skids', word: 'feet slide', of: stands(R => { const n = 100 * R.slide[1]; return [up(0.5, 3, n), n]; }) }, // on the deck, sideways: they hold no more than their grip
  { id: 'braces', word: 'legs brace', of: stands(R => { const n = 100 * (R.brace || 0) / 9.81; return [0.7 * up(8, 30, Math.abs(n)), n]; }) }, // for the bump he sees coming (eyes.js): so much of his weight more or less in his legs
  { id: 'strokes', word: 'legs', of: stands(R => { const n = 100 * (R.ellRate || 0); return [0.7 * up(15, 60, Math.abs(n)), n]; }) }, // they stretch or fold, cm/s
  { id: 'turns', word: 'shoulders', of: stands(R => { const n = -R.spin.a[1] * D; return [0.7 * up(4, 12, Math.abs(n)), n]; }) }, // turned against the board, + to his right
  { id: 'steps', word: 'steps', of: stands(R => { const n = 100 * (R.tread || 0); return [0.7 * up(12, 26, Math.abs(n)), n]; }) }, // his feet along the deck, cm/s, to where this speed and his thumb want them
  { id: 'hand', word: 'hand', of: stands(R => { const n = R.dipped || 0; return [up(5, 60, n), n]; }) }, // the trailing hand in the wall, a brake, N
  { id: 'reach', word: 'feet at their end', of: stands((R, c) => { const f = c.f; if (!f) return NONE; const mid = (f.left + f.right) / 2, half = (f.right - f.left) / 2, q = (f.az - mid) / Math.max(0.01, half); return [up(0.95, 1.2, Math.abs(q)), Math.sign(q)]; }) }, // they should press further out than they reach
  { id: 'slips', word: 'rail slips', of: stands((R, c) => { const u = c.used / 100; return [u === u ? up(0.92, 1.08, u) : 0, 100 * u]; }) }, // he uses more than what holds him
  { id: 'balance', word: 'balance', of: stands(R => { const u = 1 - R.info.margin; return [u === u ? up(0.6, 0.9, u) : 0, 100 * u]; }) } // of what his feet can catch, so much is used up
];
export const weights = (v: (id: string) => number): number[] => { const a = ACTS.map(q => v(`act.${q.id}`) || 0), m = Math.max(...a, 1e-6); return a.map(s => s * (0.35 + 0.65 * (s / m) ** 3)); };
// The names beside them: no more than FEW at one time, or nobody reads any of them (Mavericks, up to twelve). The marks stay, as thin as they are. No list and no switch: a bar goes up until what stands above it is FEW in all, over a width of SOFT, so a name fades as others grow. The limits come before the help
const FEW = 4, SOFT = 0.25, FIRST = 0.15, LIMITS = new Set(['holds', 'cap', 'past', 'slips', 'balance', 'reach', 'skids', 'stalls', 'airs', 'lets']);
export const few = (w: number[]): number[] => { const s = w.map((x, i) => x + (LIMITS.has(ACTS[i].id) ? FIRST * Math.min(1, x / 0.2) : 0)), over = (b: number) => s.map(x => up(b, b + SOFT, x)), sum = (b: number) => over(b).reduce((a, x, i) => a + x * Math.min(1, w[i] / 0.1) /* what does not act takes no room */, 0); let lo = -SOFT, hi = 1.2; if (sum(lo) <= FEW) return w.map(() => 1); for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (sum(m) > FEW) lo = m; else hi = m; } return over(hi); };
