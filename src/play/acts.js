// What stands between the wish of the law and what comes of it, at Expert too: each limit and each helper that acts, shown in the scene at the place where it acts, and only while it acts. As data: a new one is one line here, one mark in scopescene.js and one line in report-laws.js. RULE of the player: whatever changes his wish or keeps him on his feet can be seen here, and as strong as it acts, never by a switch (tests/play/scope.test.mjs keeps it).
//   ACTS: { id, word, of: c => [how much, of 1; the number that is written beside it] }
// How much: 0 nothing is drawn, 1 it acts fully; it goes from the one to the other between two values and then over FADE s, so nothing blinks. Kept in the log as 'act.ID' and 'act.ID.n' (signals.js, scope.js): in a replay it is the same picture
// by: the laws that work with it, where not all do. water: no controller works with it, it tells what the water does with him; it is drawn in the set Board and never with a law (player: the picture is the controller that acts, nothing more and nothing less)
//   shown(q, law, set)   is it in the picture of this law, in this set?
//   few(w)         of each name, how much of it is written: about four at one time
//   weights(v)     what each is drawn with, 0 to 1: the strongest as it is, the others thinner. It goes over smoothly when another becomes the strongest
import { PRESS, MOST } from '../ride/laws.js'; import { LONG } from '../ride/reflex.js'; import { atEdge } from './lawview.js'; import { slopeOf } from '../ride/frame.js'; import { edgeOf } from '../ride/frame.js';
export const FADE = 0.12; export const up = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; const D = 180 / Math.PI, NONE = [0, NaN], hold = (x, m) => Math.max(-m, Math.min(m, x));
const law = f => c => c.l && c.h?.free && (c.R.mode === 'stand' || c.R.mode === 'popup' && c.R.rising > 0) ? f(c.l, c.R, c) : NONE, stands = f => c => c.R.kind === 'surf' && !c.R.foil && c.R.mode === 'stand' ? f(c.R, c) : NONE, flies = f => c => c.R.foil && c.R.mode === 'stand' ? f(c.R) : NONE, only = (id, f) => law((l, R) => l.law.id === id ? f(l, R) : NONE);
export const MOST_EDGE = 1.1; // EDGE.end in edged() of ../ride/rider.js
// The slope across the board, rad from the plumb line at which it lies flat, + falls to his right. water: as it lies at this moment, no filter; felt: as he feels it, by which law and balance count. In the frame no number of a law has it in it: it is for the plot, and in the scene the gap between the two
export const SLOPE = { water: R => R.cross + edgeOf(R.frame.now, R.frame), felt: R => R.cross };
// rad of edge: the wish as he follows it at this moment
export const goesFor = (l, R) => R.edgeF;
// the same for the ring of the pad, in the unit of ride.info.carve: the push of the rail that this edge would give at the load there is now. Not a number where no edge is followed
export const goesTurn = R => { const c = R.info.carve; return c && R.aimed ? c.full * Math.tan(R.edgeF) / Math.tan(Math.max(0.02, R.edgeFull)) : NaN; };
// A valid reading of zero may change on the next stroke. An unavailable aid or
// unselected control strategy cannot. Apply the same test to marks and toggles.
export function shown(q, law, set, v) {
  if (q.foil) return false;
  if (set === 'board') return !!q.water;
  if (q.water || (q.by && !q.by.includes(law))) return false;
  if (v) {
    // The split ruler already shows the entire filtered stride. A single
    // 'weight' arrow would mislabel its stepping portion as pressure.
    if (q.id === 'walks' && Number.isFinite(v('press.stride'))) return false;
    if (q.id === 'helped' && !(v('law.helped') > 0)) return false;
    if (q.id === 'cap' && !Number.isFinite(v('law.cap'))) return false;
    if (q.id === 'grip' || q.id === 'waits') {
      if (v('law.transfer') === 0 && !(q.id === 'waits' && Number.isFinite(v('fr.onFeet')))) return false;
    }
  }
  return true;
}
export const ACTS = [
  // On a foil, with a wing or without: no law of the edge, but these come between him and the water
  { id: 'stalls', word: 'foil stalls', foil: true, of: flies(R => { const n = Math.max(R.foil.stall[0], R.foil.stall[1]); return [up(0.05, 0.6, n), 100 * n]; }) }, // too slow or too steep: the water leaves the top of it, and it lifts less
  { id: 'airs', word: 'air on the foil', foil: true, of: flies(R => [up(0.05, 0.5, R.info.ventilated), 100 * R.info.ventilated]) }, // it came too near the surface and drew air down: it lets go
  { id: 'pumps', word: 'pumps', foil: true, of: flies(R => [0.7 * up(0.04, 0.15, R.pumping || 0), 100 * (R.pumping || 0)]) }, // strokes of the legs: his balance lets the board heave meanwhile (rider.js, the same two ends)
  { id: 'beats', word: 'pumps the wing', foil: true, of: flies(R => { const b = R.info.acts?.beats || 0; return [0.7 * b, 100 * b]; }) }, // quick pulls and eases that lift him: he swings the whole wing (18)
  { id: 'lets', word: 'lets it out', foil: true, of: flies(R => { const A = R.info.acts; return A ? [A.grip, A.out * D] : NONE; }) }, // the wing pulls harder than his hands will hold: he lets it out by so much, 0 to 1 from 300 to 500 N (18)
  { id: 'gives', word: 'goes with the water', foil: true, of: flies(R => { const A = R.info.acts; return A ? [0.7 * up(0.15, 1.2, Math.abs(A.flow)), A.flow] : NONE; }) }, // under a wave the water goes sideways, and he lets the board go with it rather than lean against it: how fast that is, m/s, + to his right (18)
  // What the law asks for and does not get
  { id: 'holds', word: 'holds', by: ['accel'], of: law((l, R) => { const o = R.turning.show.law; return [(1 - Math.min(1, R.wise || 0)) * (l.c.a > 0 ? up(0.8, 1, o.use) : 0), o.holds * D]; }) }, // Expert: nobody stops the wish there, but board and feet hold no more edge than this. From .8 of it on, full at all of it: he sees it before he falls
  { id: 'cap', word: 'no law asks for more edge', of: law(l => [up(1.08, 1.16, Math.abs(l.raw)), MOST_EDGE * D]) },
  { id: 'helped', word: 'without help', exact: true, of: law((l, R) => { const full = l.c.a > 0 ? hold(l.law.law({ ...l.c, helped: 0, most: MOST, other: MOST }), MOST_EDGE) : 0; return [0.7 * Math.min(1, R.wise || 0) * up(3, 8, Math.abs(full - l.edge) * D), l.law.id === 'line' ? full * D : atEdge(l, full)]; }) }, // what the same thumb asks for at Expert. At Expert too in the first seconds on his feet: the help of the start fades out there
  { id: 'grip', word: 'grip', of: law((l, R) => { const g = R.turning.show.law?.grip; if (!g) return NONE; const low = Math.min(g[0], g[1]); return [1 - low, 100 * low]; }) }, // how much water each rail has for the edge he wants, 0 to 1: the hill pulls the board toward its lower rail and takes it away there (17). Only with the setting "Edge as speed and hill allow"
  { id: 'waits', word: 'given', exact: true, of: law((l, R) => { const { set, feet } = R.turning.show.law || {}; return set === undefined || feet === undefined ? NONE : [Math.max(1 - set, 0.8 * up(1, 5, Math.abs(l.edge) * (1 - set) * D)), l.law.id === 'line' ? feet * D : atEdge(l, feet)]; }) }, // the rail he wants is given as the hill across the board allows: so much of his wish his feet carry out now (17). By degrees and not by the share alone: a tenth of a full thumb is 4 deg, and was next to nothing to see
  // What the law reads, where that changes what a thumb does
  { id: 'light', word: 'weight on the board', by: ['accel', 'curve'], of: law(l => { const n = l.c.load; return [1 - (l.law.id === 'curve' ? up(0.35, 0.75, n) : up(0.2, 0.4, n)), n]; }) }, // light, at the lip: Curve then takes more edge for the same thumb, and under .3 no rail steers, whatever the law
  { id: 'pressed', word: 'pressed', by: ['curve'], of: law(l => l.law.id === 'curve' ? [0.7 * up(1.2, 1.7, l.c.load), l.c.load] : NONE) }, // and the other way: pressed hard into the water, the same thumb is less edge in Curve
  { id: 'slow', word: 'slow: from his nose', by: ['tilt'], of: only('tilt', (l, R) => { return [up(0.2, 0.6, 1 - l.c.clear), 100 * l.c.clear]; }) }, // as good as still against the wave: which way he goes his nose tells, the more so the slower he is; %, how far his way counts
  { id: 'low', word: 'no lower is reckoned', by: ['press'], of: only('press', l => { const h = l.c.k.ell; return [1 - up(PRESS.low - 0.02, PRESS.low + 0.03, h), 100 * PRESS.low]; }) },
  { id: 'feels', word: 'water now', exact: true, of: law((l, R) => { const n = edgeOf(R.frame.now, R.frame); return [0.8 * up(1, 5, Math.abs(n) * D), n * D]; }) }, // how far the water leans now from what he feels of it: that is late, over 1.5 m of his way, and every law and his balance count from it. So the gap is the controller's (user)
  { id: 'slope', word: 'slope turns him', water: true, of: law((l, R) => { const n = 9.81 * slopeOf(R.frame) / Math.max(3, R.U) * D; return [0.6 * up(3, 9, Math.abs(n)) * (1 - up(0.02, 0.15, l.c.a)), n]; }) }, // with no thumb: down the wave, so fast, deg/s, + to his right, as a weathervane that is pushed sideways: g.b / speed, the share of his weight that lies across his way in the face (../ride/frame.js)
  // How he does it, the same for all the laws
  { id: 'late', word: 'goes for', exact: true, of: law((l, R) => { const now = goesFor(l, R), off = Math.abs(now - l.raw) * D; return [0.7 * up(1.5, 8, off), l.law.id === 'line' ? now * D : atEdge(l, now)]; }) }, // the wish is not jumped to: this is what he goes for at this moment, in the law's own unit. In it is all that goes on top of the law in small: from one law to another, the thumb that is finer in its middle, how he goes into a lean
  { id: 'aside', word: 'feet over', of: stands(R => { const n = R.aside || 0; return [0.7 * up(0.025, 0.06, Math.abs(n)), 100 * n]; }) }, // he has shuffled them toward a rail
  { id: 'hips', word: 'hips', of: stands(R => { const n = 100 * R.hip[1]; return [0.8 * up(60, 130, Math.abs(n)), n]; }) }, // he throws them against his fall, and gives that back after it
  { id: 'folds', word: 'folds', of: stands(R => { const n = 100 * R.hip[0]; return [0.8 * up(60, 130, Math.abs(n)), n]; }) }, // the same fore and aft, + forward
  { id: 'walks', word: 'weight', of: stands(R => { const n = 100 * R.stride; return [0.7 * up(4, 10, Math.abs(n)), n]; }) }, // forward or back on the deck, as the thumb asks
  { id: 'catch', word: 'catches himself', of: stands(R => { const n = Math.hypot((R.u[0] - R.refs[8] - R.stride) / R.reach, (R.u[1] - R.refs[LONG + 6]) / R.side); return [0.6 * up(0.45, 0.9, n), 100 * n]; }) }, // he presses elsewhere than a steady turn needs: his whole correction, as a share of how far his feet reach
  { id: 'skids', word: 'feet slide', water: true, of: stands(R => { const n = 100 * R.slide[1]; return [up(0.5, 3, n), n]; }) }, // on the deck, sideways: they hold no more than their grip
  { id: 'braces', word: 'legs brace', of: stands(R => { const n = 100 * (R.brace || 0) / 9.81; return [0.7 * up(8, 30, Math.abs(n)), n]; }) }, // for the bump he sees coming (eyes.js): so much of his weight more or less in his legs
  { id: 'strokes', word: 'legs', of: stands(R => { const n = 100 * (R.ellRate || 0); return [0.7 * up(15, 60, Math.abs(n)), n]; }) }, // they stretch or fold, cm/s
  { id: 'turns', word: 'shoulders', of: stands(R => { const n = -R.spin.a[1] * D; return [0.7 * up(4, 12, Math.abs(n)), n]; }) }, // turned against the board, + to his right
  { id: 'steps', word: 'steps', of: stands(R => { const n = 100 * (R.tread || 0); return [0.7 * up(12, 26, Math.abs(n)), n]; }) }, // his feet along the deck, cm/s, to where this speed and his thumb want them
  { id: 'hand', word: 'hand', of: stands(R => { const n = R.dipped || 0; return [up(5, 60, n), n]; }) }, // the trailing hand in the wall, a brake, N
  { id: 'reach', word: 'feet at their end', of: stands((R, c) => { const f = c.f; if (!f) return NONE; const mid = (f.left + f.right) / 2, half = (f.right - f.left) / 2, q = (f.az - mid) / Math.max(0.01, half); return [up(0.95, 1.2, Math.abs(q)), Math.sign(q)]; }) }, // they should press further out than they reach
  { id: 'runs', word: 'rail dry', water: true, of: stands(R => { const n = R.info.runs; return n === null || n === undefined ? NONE : [1 - up(1.8, 5, n), n]; }) }, // his speed over that of a wave as long as the board lies deep: from 2.5 on the water stays off the deck, under it it closes over the low rail, at 1.5 it has (9)
  { id: 'nose', word: 'nose', water: true, of: stands(R => { const n = R.info.nose; return n === null || n === undefined ? NONE : [1 - up(0, 0.06, n), 100 * n]; }) }, // how high the deck at the tip stands over the water, cm. It is always drawn. What it tells is how it is, not what will come: over 210 rides it was low before one of 14 falls over the nose
  { id: 'slips', word: 'rail slips', water: true, of: stands((R, c) => { const u = c.used / 100; return [u === u ? up(0.92, 1.08, u) : 0, 100 * u]; }) }, // he uses more than what holds him
  { id: 'balance', word: 'balance', water: true, of: stands(R => { const u = 1 - R.info.margin; return [u === u ? up(0.6, 0.9, u) : 0, 100 * u]; }) } // of what his feet can catch, so much is used up
];
export const weights = v => { const a = ACTS.map(q => v(`act.${q.id}`) || 0), m = Math.max(...a, 1e-6); return a.map(s => s * (0.35 + 0.65 * (s / m) ** 3)); };
// The names beside them: no more than FEW at one time, or nobody reads any of them (Mavericks, up to twelve). The marks stay, as thin as they are. No list and no switch: a bar goes up until what stands above it is FEW in all, over a width of SOFT, so a name fades as others grow. The limits come before the help
const FEW = 4, SOFT = 0.25, FIRST = 0.15, LIMITS = new Set(['holds', 'cap', 'slips', 'balance', 'reach', 'skids', 'stalls', 'airs', 'lets', 'runs', 'nose']);
export const few = w => { const s = w.map((x, i) => x + (LIMITS.has(ACTS[i].id) ? FIRST * Math.min(1, x / 0.2) : 0)), over = b => s.map(x => up(b, b + SOFT, x)), sum = b => over(b).reduce((a, x, i) => a + x * Math.min(1, w[i] / 0.1) /* what does not act takes no room */, 0); let lo = -SOFT, hi = 1.2; if (sum(lo) <= FEW) return w.map(() => 1); for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (sum(m) > FEW) lo = m; else hi = m; } return over(hi); };
