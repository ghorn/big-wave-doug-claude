// What the view of the controls can show, as data. A signal is one line here; the plots, the log, the tests and the table follow from it. No page, no drawing, and nothing is ever written into the ride.
//   PLOTS: { id, name, unit, range: [low, high] at least, lines: { in, ask, ref, got, more, lo, hi }, sym, frame, say, words, limit }     sym: its sign in equations; frame: in what it is measured, one of FRAMES; words: { got: 'over ground' }, where a line is called something else than usual; limit: a line that must not be crossed
//     in: what the thumb alone asks. ask: what is asked for in the end. got: what really happens. ref: what both are measured from, as the slope of the water. more: a second thing that happens. lo, hi: the limits
//     each line: c => number, in the unit of the plot; NaN where it means nothing now (nothing is drawn then, rather than a zero). + is to his right, up, forward
//   c: { R the ride, I what the thumbs say, w what the rider had in his head at this step (rider.js, k.tap), h leanOf() of it, was: v => the value one row before, dt }
import { COURSE, courseKeys } from './watercourse.js';
import { bites } from '../input/asks.js'; import { gripOf, balanceOf, fromFeet } from './grip.js'; export { fromFeet };
import { uncurve, DEAD } from '../input/touch.js'; import { share, CARVE, hauls } from '../ride/rider.js'; import { GAIN, LONG, REFS } from '../ride/reflex.js'; import { rockerAt } from '../ride/hull.js'; import { edgeOf, leanOf as tiltOf, aimOf } from '../ride/frame.js'; import { REASONS } from '../ride/index.js'; import { LAWS, lawOf, DEFAULT, LINE, shape } from '../ride/laws.js'; import { viewOf, rest, limits, unhelped, atEdge } from './lawview.js'; import { ACTS, SLOPE, goesFor, MOST_EDGE } from './acts.js';
import {rollKeys,stopKeys} from './rollbudget.js';
import { legKeys } from './legsolve.js';
import { shoulderKeys } from './shoulder.js';
export const G = 9.81, DEG = 180 / Math.PI, WHYS = Object.keys(REASONS); const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sgn = v => Math.sign(v) || 0, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), has = v => typeof v === 'number' && Number.isFinite(v);
// Where the thumb is, from what the pad made of it: so a ride run again from its log shows the same as the live one
const inverse = (p, a, b) => { const y = Math.min(1, Math.abs(p)); let u = y; for (let i = 0; i < 20; i++) u -= (a * u + b * u ** 3 - y) / (a + 3 * b * u * u); return y ? Math.sign(p) * (DEAD + u * (1 - DEAD)) : 0; }; // of bend() and plain() in touch.js
export const thumbOf = I => I.line === null || I.line === undefined || bites(I.asks) ? uncurve(clamp(I.line ?? I.roll, -1, 1)) : I.asks === 'lean' ? inverse(I.line, 1, 0) : inverse(I.line, 0.6, 0.4);

// "Let go and the board runs free" (ride.free): no thumb, and he stands square to the water, the board flat on it. The thumb adds an edge to that. edgeRaw: the edge it asks for before the helper cuts it, where the ride tells it
export const steers = R => R.mode === 'stand' || R.mode === 'popup' && R.rising > 0; // the law has the thumb: on his feet, and getting up from the moment they take him over (rises() in rider.js)
export const runsFree = (R, I) => !!R.free && R.kind === 'surf' && !R.foil && steers(R) && !R.tow && I.look === null && I.line !== null; // as in rider.js
// The lean he goes for, rad from the upright, + to his right. thumb: what his thumb alone asks. ask: what is asked in the end. lo, hi: the most he may ask for
export function leanOf(R, I, w, rope) {
  if (runsFree(R, I)) return { free: true, thumb: R.cross + (R.edgeRaw ?? R.edge), ask: R.cross + R.edge, lo: R.cross - (I.line < 0 ? R.edgeMost : R.edgeOther ?? R.edgeMost), hi: R.cross + (I.line < 0 ? R.edgeOther ?? R.edgeMost : R.edgeMost) };
  const x = I.line ?? I.roll, on = w.on || w.foil ? Math.abs(x) : 0; return { free: false, thumb: rope || on < 0.02 ? NaN /* on the rope a thumb asks for a place, not for a lean */ : sgn(x) * (w.leans ? on * CARVE.lean[1] : w.foil ? on * w.full : share(on, Math.max(w.full, 1e-6), Math.max(w.full, 1e-6))), ask: w.asked, lo: -w.tops[0], hi: w.tops[1] };
}

// On his feet on a surfboard he feels all this about the board, against the water (`upon` in ../ride/rider.ts). So it is told in the same measure: his angle to the water about his nose, and to that the lean of the water. From the plumb line his own part of it would read 15 percent more with the nose 30 degrees down
const upon = R => R.kind === 'surf' && !R.foil && R.mode === 'stand', AT = new Float64Array(3);
// At the standing reflex tap, after the new aim and before integration.
// upon() observes the rider from the fixed deck centreline. The Lean plot
// instead starts at the moving pressure point. Differencing it would count
// a foot correction as if the rider had tipped.
export function centreError(R, basis = R.frame) {
  const x = R.footX(), M = R.R;
  for (let i = 0; i < 3; i++) AT[i] = R.Xr[i] - R.X[i] - M[3*i]*x - M[3*i+1]*R.deck;
  return DEG * (edgeOf(AT, basis) - R.edgeF);
}
export function against(R) {
  const M=R.R, x=R.footX()+R.u[0], y=R.u[1];
  for(let i=0;i<3;i++){
    const bx=M[3*i], deckUp=M[3*i+1], by=M[3*i+2];
    AT[i]=R.Xr[i]-R.X[i]-bx*x-deckUp*R.deck-by*y;
  }
  return R.cross+edgeOf(AT,R.frame);
}

// ZERO: from where a plot counts, said beside its name, for lean and edge are both degrees
export const ZERO = { lean: 'from straight up', path: 'off straight in', edge: 'here all six laws meet' };
const P = (id, name, unit, range, lines, sym, frame, say, words = {}, limit = null) => ({ id, name, unit, range, lines, sym, frame, say, words, limit, zero: ZERO[id] }), stands = f => c => c.R.mode === 'stand' ? f(c) : NaN, leads = f => c => steers(c.R) ? f(c) : NaN, thinks = f => c => c.h ? f(c) : NaN, feet = f => c => c.f && c.R.mode === 'stand' ? f(c.f, c.R) : NaN;
const over = c => { const V = c.R.Vr, v = Math.hypot(V[0], V[2]); return v > 0.5 ? v : NaN; };
const water = c => c.R.kind === 'surf' && !c.R.foil ? c.h?.free || upon(c.R) ? c.R.cross : c.R.lieF : NaN, lean = c => upon(c.R) ? against(c.R) : fromFeet(c.R, c.R.info.bank, c.R.u[1], c.R.lat[2] + c.R.lean0, c.R.u[0]); // rad from the upright: he with no edge, square to the water across his way; and as he really stands
// In what a signal is measured. The report on the controllers reads the same table
export const FRAMES = { pad: 'the pad under the thumb: right and up are +', path: 'his path from above: + is to the right of the way he goes', face: 'the face of the wave, across his way: + is to his right', upright: 'the world: from straight up, + to the right of the board. On his feet on a surfboard: from square to the water, about his nose, and the lean of the water added', water: 'the water he meets, along the board: nose up is +', deck: 'the deck: right and noseward are +', feet: 'the push between feet and deck', air: 'the wind he feels: 0 is edge on to it', ground: 'the world, over the ground; or the water that moves under him', wave: 'the wave: 0 is straight to the shore, + to the right' };
// What his thumb means at the moment, in its own quantity: as the ride tells it (edged() in rider.js), with the law it came from
const told = f => c => { const L = c.h?.free && steers(c.R) ? c.R.turning?.show.law : null; return L ? f(L, c) : NaN; }, UNITS = { deg: '°' };
// And what the law looked at in that step, from the same place: { law, c, raw, edge }, see lawview.js. thumbless: no thumb asks for nothing
const law = f => c => c.l && c.h?.free && steers(c.R) ? f(c.l, c.l.c, c) : NaN, thumbs = c => Math.abs(c.I.line) > 0; // same condition as edged(), including a tiny live correction
// The first plot as it is for one law: name, unit, scale and words are the law's. n: its number, as in signal 'law.n'
const MADE = new Map(); export const lawPlot = n => { const l = LAWS.find(l => l.log === n); if (!l) return PLOT.law; if (!MADE.has(n)) { const v = viewOf(l.id); MADE.set(n, { ...PLOT.law, fixed: l.id === 'bite', zero: '', nought: v.zero, words: { ref: v.ref }, name: l.name, unit: UNITS[l.unit] || l.unit, range: [-v.range, v.range], say: `${l.says}. 0: ${v.zero}. ${v.note ? v.note + ' ' : ''}${PLOT.law.say}` }); } return MADE.get(n); };
// Logged controller sample, before the integrator advances the nose again.
const veer = f => ({ R }) =>
  R.veer && (R.mode === 'prone' || R.mode === 'popup') && R.veer.share > 0 ? f(R.veer) : NaN;
const drive = f =>
  law((_l,_input,c) => upon(c.R) && c.w?.response ? f(c.w.response) : NaN);
export const PLOTS = [
  P('law', 'What the thumb asks', '', [-1, 1], { ask: told((L, c) => L.id === 'line' && !thumbs(c) ? NaN /* no thumb asks for no line */ : L.asked), ref: law(l => rest(l)), goes: law((l, q, c) => l.law.id === 'line' ? NaN /* a line is not an edge: see Edge */ : c.acts.late[1]) /* the wish as he follows it: he does not jump to it */, got: told(L => L.got), lo: law(l => limits(l)[0]), hi: law(l => limits(l)[1]) }, 'p', 'path', 'Asked: what your thumb asks for. Goes for: the same as he lets it come, for he does not jump to it. Got: what the board does. From asked to goes for is the controller, from there to got is his body. + is to his right. Band: where the law stops. How long got takes to follow, and how far it goes past, is what the controller is worth.'),
  P('edge', 'Edge', '°', [-45, 45], { in: thinks(c => c.h.free ? DEG * (c.l ? unhelped(c.l) : c.h.thumb - c.R.cross) : NaN), ask: thinks(c => c.h.free ? DEG * (c.h.ask - c.R.cross) : NaN), goes: law((l, q, c) => DEG * goesFor(l, c.R)), got: told(L => DEG * L.edge) /* the push of the water now; what a law feels of it comes .1 s later and is not this */ }, 'E', 'face', 'What every law ends in: the angle about the nose between square to the water (n) and the push of the water (P). 0: the board only pushes square to the water, however steep it is. Asked: what the law makes of his thumb. Orange: what the hill across the board holds back of it. Goes for: what is given, as he lets it come. Got: the push of the water now, over 0.02 s. From here on all six laws are the same: his feet, his weight and the water. See Feet.', { in: 'thumb' }),
  P('drive', 'Aim acceleration', 'rad/s²', [-20,20], {
    goes: drive(a=>a.spring), more: drive(a=>a.damping),
    ask: drive(a=>a.spring+a.damping), got: drive(a=>a.applied),
    lo: drive(a=>-a.limit), hi: drive(a=>a.limit)
  }, 'α', 'face', 'How quickly the aim changes its rate about the projected nose. Right is positive. Pull plus damping asks for acceleration. The stops cap it. An orange tick marks the biggest cut since the last sample, even if it ended between samples.',
    {goes:'pull', more:'damping', ask:'sum', got:'applied'}),
  P('holds', 'Most edge', '°', [0, 40], { got: law((l, c) => DEG * (l.law.id === 'accel' ? c.holds : c.most)) }, 'E_max', 'face', 'The law reads this. Always the same, but in Force, where a thumb is a share of what holds now.'),
  { ...P('slope', 'Slope across the board', '°', [-25, 25], { got: law((l, c, q) => DEG * SLOPE.felt(q.R)), ref: law((l, c, q) => DEG * SLOPE.water(q.R)) }, 'θ', 'upright', 'The lean from the plumb line at which the board lies flat on the water, + is a face that falls to his right. Water: at this moment. Feels: the same as he has it, late, over 1.5 m of his way. In the frame it is the zero of every edge: no law reckons with it, but the slope alone already turns him down the wave. The gap is what he does not know yet.', { ref: 'water', got: 'feels' }), fixed: true },
  P('off', 'Nose off his way on the wave', '°', [-90, 90], { got: law((l, c) => -DEG * c.way) }, 'χ', 'face', 'The law reads this: how far the nose of the board points off the way he goes against the wave, counted in the face, + to his right. He leans about that way. Along it the lean is all edge; the further off, the less of it is edge and the more is weight on nose or tail.'),
  P('load', 'Load on the board', 'g', [0, 2], { got: law((l, c) => l.law.heavy ? l.law.heavy(c) / G : c.load) }, 'L', 'deck', 'The law reads this, over 0.1 s: the push of the water outward along −s_z, in g for him and the board. Pressed hard, less edge gives the same push; light at the lip, more.'),
  P('high', 'Reference leg length', 'cm', [0, 120], { got: law((l, c) => l.law.high ? 100 * l.law.high(c) : NaN) }, 'l', 'deck', 'Press uses the target leg length, with a 40 cm minimum. A shorter reference asks for more edge at the same reach.'),
  P('flow', 'Speed through the water', 'm/s', [0, 15], { got: law((l, c) => c.U) }, 'U', 'water', 'The law reads this: twice the speed takes four times the push for the same curve.'),
  P('lean', 'Lean', '°', [-20, 20], { in: thinks(c => DEG * (c.l && c.h.free ? c.R.cross + unhelped(c.l) : c.h.thumb)), ask: thinks(c => DEG * c.h.ask), goes: thinks(c => DEG * c.R.bankRef), ref: stands(c => DEG * water(c)), got: leads(c => DEG * lean(c)), lo: thinks(c => DEG * c.h.lo), hi: thinks(c => DEG * c.h.hi) }, 'φ', 'upright', 'From his feet to his weight: the lean of the water across his way, and his angle to the water about his board. From straight up, on a level board. Zero: his path is straight. The further from it, the harder he turns. Grey dashes: square to the water, no edge. From there to him: his edge, tinted. Goes for: where he aims his body at this moment, the edge he follows on the water as he feels it; from asked to it is the controller, from it to got is his body. Orange: what the hill holds back. Band: the most he may ask for. Pale bar: too light for his feet to do anything.', { ref: 'water' }),
  P('path', 'Path', '\u00b0', [-90, 90], { got: c => c.fall === c.fall ? DEG * Math.atan2(c.R.Vr[2], c.R.Vr[0]) : NaN }, '\u03c8', 'ground', 'Which way he goes over the ground, not against the wave: 0 straight to the shore, + to his right, on the map.'),
  P('turn', 'Turn rate', '°/s', [-20, 20], { ask: thinks(c => DEG * G * Math.tan(c.h.ask) / over(c)), got: c => DEG * c.swing / over(c) }, 'ω = g tan φ / v', 'path', 'How fast the direction of his path turns, seen from above. Asked: what the lean he goes for gives at this speed. Got: what his path does, over 0.1 s. Twice the speed, half the turn.'),
  P('used', 'Used of what holds him', '%', [0, 125], { got: c => 100 * gripOf(c.R), more: c => 100 * balanceOf(c.R) }, '|φ − θ| / φ_max', 'feet', 'Edge: his lean against the water, as a share of the most that board and feet hold at this speed. Balance: how far he is off his balance, as a share of what his feet can catch. Past 100 it goes.', { got: 'edge', more: 'balance' }, 100),
  P('speed', 'Speed', 'm/s', [0, 20], { ref: c => c.R.info.waterSpeed, got: c => c.R.info.speed }, 'v, U', 'ground', 'Over the ground, and through the water that moves under him.', { ref: 'in the water', got: 'over ground' }),
  P('across', 'Pressure, side to side', 'cm', [-20, 20], { ask: feet(f => 100 * f.az), got: leads(c => 100 * c.R.u[1]), ref: feet((_f, r) => 100 * r.aside), lo: feet(f => 100 * f.left), hi: feet(f => 100 * f.right) }, 'y_p', 'deck', 'Sideways pressure from the deck centreline, positive toward b_y. The centre of the band follows his feet. To lean right he first presses left of his weight. The band is how far his feet reach.'),
  P('along', 'Pressure along the deck', 'cm', [-40, 40], { ask: feet(f => 100 * f.ax), got: leads(c => 100 * c.R.u[0]), ref: feet((_f, r) => 100 * r.shift), lo: feet(f => 100 * f.back), hi: feet(f => 100 * f.front) }, 'x_p', 'deck', 'Forward pressure along b_x from a fixed deck mark. Read from the moving stance line to see where he presses between his feet.'),
  P('roll', 'Board roll', '°', [-20, 20], { ask: stands(c => DEG * (c.R.refs[LONG + 2] + c.R.lean0)), got: leads(c => DEG * (c.R.lat[2] + c.R.lean0)) }, 'ρ', 'upright', 'Right rail down is +, counted as his lean: the lean of the water and the angle of the board to it. Asked: the roll that goes with this lean in a steady turn.'),
  P('hip', 'Counter-swing of the hips', 'N m', [-200, 200], {
    ask: stands(c => 100 * c.R.hip[1]),
    got: stands(({R}) => R.T.M[0]*R.T.f[0] + R.T.M[1]*R.T.f[1] + R.T.M[2]*R.T.f[2])
  }, 'M_h', 'upright', 'Torque about the level nose axis. Asked is the hip command. Got is the torque on the trunk after the limits on bending and the load through his legs.'),
  P('step', 'Feet stepped across', 'cm', [-20, 20], { got: stands(c => 100 * c.R.aside) }, 'z_f', 'deck', 'His feet move slowly toward the rail he presses.'),
  P('legs', 'Push of the legs', '× weight', [0, 2], { got: stands(c => c.R.info.loads.legs) }, 'N / m g', 'feet', '1 is standing still. Grey: under 0.3 he is so light that nothing he does with his feet turns the board.'),
  P('pitch', 'Board pitch on the water', '°', [-5, 15], { ask: stands(c => DEG * c.R.refs[2]), got: stands(c => DEG * c.R.long[2]) }, 'β', 'water', 'Nose up from the water he meets.'),
  P('veer', 'Nose on the face', '°', [-8, 8], {
    ask: veer(s => DEG * s.ask), got: veer(s => DEG * s.got)
  }, 'δ', 'face', 'Nose angle from its recent direction, carried with the face. Positive to the right. The 3D view enlarges both angles sixfold.'),
  P('nose', 'Nose from straight down the face', '°', [-90, 90], { got: c => DEG * wrap(c.R.info.heading) }, 'ψ', 'wave', '0 is straight to the shore, 90 along the crest, more is back up.'),
  P('crest', 'Ahead of the steep water', 'm', [0, 20], { got: c => c.R.sight?.on ? (c.R.sight.ahead - c.R.sight.band) * (c.R.ocean.size || 10) : NaN }, 'd', 'wave', 'How far he is ahead of the steepest part of the wave.'),
  P('wet', 'Wetted length', '% of the board', [0, 100], { got: c => 100 * c.R.hull.wetted }, 'λ', 'water', 'How much of the board is in the water. Less: faster, and quicker to turn.'),
  P('depth', 'Depth of the foil', 'm', [0, 1], { ask: stands(c => c.R.foil ? -c.R.refs[0] : NaN), got: c => c.R.foil ? c.R.info.foilDepth : NaN }, 'd_f', 'water', 'From the water down to the wing under the board. 0: it comes out, and he drops.'),
  P('pull', 'Pull of the wing', 'N', [0, 300], { got: c => c.R.wing ? c.R.info.loads.wing : NaN }, 'F_w', 'feet', 'How hard the wing in his hands pulls.'),
  P('angle', 'Wing angle to the wind', '°', [-15, 50], { ask: c => c.R.wing ? DEG * (c.R.wing.want ?? NaN) : NaN, ref: c => c.R.wing ? DEG * (c.R.wing.drawn ?? NaN) : NaN, got: c => c.R.wing ? DEG * (c.R.wing.alpha ?? NaN) : NaN }, 'α', 'air', 'Pull draws his back hand in and turns the wing across the wind he feels: more angle, more pull, until it stalls, somewhere above 25°. Ease lets it out, down to where it flaps. While he pumps to get up, asked follows the strokes and not the thumb.', { ref: 'hand' }),
  P('sheet', 'Wing let out', '°', [0, 180], { got: c => c.R.wing ? DEG * c.R.wing.open : NaN }, 'δ', 'upright', 'From drawn in along the board to let out with the wind. The thumb draws it in.'),
];
// Single numbers for the diagram and for the marks in the scene; kept with the rest, so that they are there in a replay too
const MORE = {
  'veer.rate': veer(s => DEG * s.rate), 'veer.raw': veer(s => s.raw),
  'veer.act': veer(s => s.act), 'veer.arm': veer(s => s.arm),
  'veer.on': veer(s => s.share * s.gain),
  'veer.contact': veer(s => s.contact), 'veer.projection': veer(s => s.projection),
  'thumb.in': c => c.rope ? NaN : 100 * thumbOf(c.I), 'edge.in': thinks(c => c.h.free ? DEG * (c.h.thumb - c.R.cross) : NaN), 'edge.ask': thinks(c => c.h.free ? DEG * (c.h.ask - c.R.cross) : NaN), most: stands(c => DEG * c.R.top), fell: c => c.R.mode === 'swim' ? Math.max(0, WHYS.indexOf(c.R.why())) : 0,
  rope: c => c.rope?.on ?? 0, 'rope.turns': c => c.rope?.turns ?? 0, 'place.in': c => c.rope?.to ?? NaN, 'place.got': c => c.rope?.off ?? NaN, 'place.x': c => c.rope?.x ?? NaN, 'place.z': c => c.rope?.z ?? NaN, /* only behind the boat: from him to that place, m in the world */ // behind the ski: the place beside it that the thumb means, and where he is, degrees off its way; behind the boat: m out from its line (scope.js)
  'tip.x': c => c.R.hull ? c.R.hull.at[0] + c.R.hull.b.length / 2 - 0.02 - c.R.org[0] : NaN, 'tip.y': c => c.R.hull ? c.R.hull.at[1] + rockerAt(c.R.hull.b, c.R.hull.b.length - 0.02) - c.R.org[1] : NaN, // the tip of the deck, in the board
  'law.n': c => c.R.kind === 'surf' && !c.R.foil && !c.R.gear?.lies && bites(c.I.asks) ? lawOf(c.I.asks === 'edge' ? DEFAULT : c.I.asks)?.log ?? NaN : NaN /* from the first stroke on: the plot has its name before he stands (user, release 40) */, 'lean.given': told((L, c) => L.feet === undefined ? NaN : DEG * tiltOf(aimOf(c.R.frame, L.feet), c.R.frame.right)) /* the lean of the edge that the hill gives him */, 'law.set': told(L => L.set ?? NaN) /* so much of his wish the hill lets his feet carry out, 0 to 1 */, 'edge.given': told(L => L.feet === undefined ? NaN : DEG * L.feet), 'law.hill': told((L, c) => DEG * hauls(c.R.cross ?? 0, c.R.U)) /* how far the hill turns the way of the board toward its lower rail in SOON s, + to his right: by this a rail gets its edge (17) */, 'law.grip.l': told(L => L.grip ? L.grip[0] : 1), 'law.grip.r': told(L => L.grip ? L.grip[1] : 1) /* how much water each rail has for the edge he wants, 0 to 1 (17) */, 'foil.x': c => c.R.foil ? c.R.foilX : NaN, 'foil.y': c => c.R.foil ? -c.R.gear.foil.mast : NaN /* m, the front wing of the foil in the frame of the board */, 'wing.x': c => c.R.wing ? c.R.wing.F[0] : NaN, 'wing.y': c => c.R.wing ? c.R.wing.F[1] : NaN, 'wing.z': c => c.R.wing ? c.R.wing.F[2] : NaN /* N, the pull of the wing in his hands, in the world */, 'step.x': stands(c => 100 * (c.R.refs[8] + c.R.stride)), 'step.z': stands(c => 100 * c.R.refs[LONG + 6]) /* where a steady turn wants the pressure of his feet, cm from the middle of his stance */, 'law.use': told((L, c) => c.R.wise < 0.5 ? L.use : NaN), 'law.near': told((L, c) => c.R.wise < 0.5 ? L.near : NaN) /* Expert: how near he is to asking for more than water and feet hold, 0 to 1, .5 is all of it; Helped stops there by itself */, 'law.id': c => c.R.kind === 'surf' && !c.R.foil && !c.R.tow && bites(c.I.asks) ? (LAWS.find(l => l.id === c.I.asks) || lawOf()).log : 0 /* the law that is chosen, also while he does not stand; none on the rope, there the thumb asks for a place */, 'law.a': law((l, c) => c.side * c.a), 'law.speed': law((l, c) => c.U), 'law.load': law((l, c) => l.law.heavy ? l.law.heavy(c) / G : c.load), 'law.soon': law((l, c) => DEG * c.head + (LINE.sees * c.path * G / Math.max(3, c.U)) * DEG), 'law.cross': law((l, c, q) => DEG * q.R.cross), 'law.holds': law((l, c) => DEG * c.holds) /* the most edge that holds now, at Expert too: Force asks for a share of it */, 'law.free': law((l, c) => DEG * c.free) /* where he would point by now without the thumb: Line counts from there */, 'law.way': law((l, c) => DEG * c.way) /* his way against the wave, off his nose, in the face: Lean is about it */, 'law.hold': law((l, c, q) => l.law.id === 'line' ? NaN : atEdge(l, c.side * q.R.turning.show.law.holds)) /* what holds now, in the law's own unit, at Expert too where nobody stops him there */, 'law.cap': law((l, c) => l.law.id === 'line' ? NaN : atEdge(l, c.side * MOST_EDGE)), 'law.rail': law((l, c) => DEG * l.edge) /* the edge that comes out of the law */, 'law.full': law((l, c) => c.a > 0 ? Math.min(1, Math.abs(l.raw) / Math.max(0.02, c.most * c.a)) : 0) /* Line: how much of the hardest rail this thumb may lay down */, 'law.head': law((l, c) => DEG * c.head), 'law.most': law((l, c) => DEG * c.most), 'law.circle': law((l, c) => l.law.id === 'curve' ? c.circle : NaN), 'law.high': law((l, c) => l.law.high ? 100 * l.law.high(c) : NaN), 'law.helped': law((l, c) => c.helped), free: c => c.h?.free ? 1 : 0, vx: c => c.R.Vr[0], vy: c => c.R.Vr[1], vz: c => c.R.Vr[2], swing: c => c.swing, rise: c => c.rise, tilt: c => c.tilt, fall: c => c.fall, push: stands(c => (c.swing / G + (1 + c.rise / G) * c.tilt) / Math.hypot(1, c.tilt)), footX: c => c.R.footX(), deck: c => c.R.deck - c.R.org[1], orgX: c => c.R.org[0] // push: g, how hard the water pushes him across his way in the face, through rail and fins: his acceleration less gravity, along the line across his way that lies in the face
};
// A fully available rail and a disabled transfer both report 100% grip.
// The solver supplies both the working bound before the step and the
// absolute reach afterwards. Read them from the very same feet sample.
MORE['stance.x'] = feet((_f, r) => r.kind === 'surf' && !r.gear.straps && !r.gear.lies &&
  !r.cmd && !r.tow && r.free ? r.shift : NaN);
for (const key of ['trim', 'raw', 'stride', 'pressure', 'step', 'stepTrim', 'stepTarget',
  'shiftBefore', 'previousSpeed', 'speed', 'speedLimit', 'accelLimit', 'soft',
  'goal', 'lo', 'hi', 'base', 'limited', 'actual'])
  MORE['press.' + key] = feet(f => f.pressFirst?.[key] ?? NaN);
MORE['law.transfer'] = told(L => L.grip ? 1 : 0);
MORE['fr.railRaw'] = c => c.railRaw;
MORE['fr.railCue'] = c => c.railCue;
courseKeys.forEach((key,i) => {
  MORE[COURSE+'.'+key] = law((_l,_input,c) => c.w?.free && c.R.mode === 'stand' ? c.course?.[i] ?? NaN : NaN);
});
// The exact last force sample and its own contact normal, before smoothing.
for (const [axis, i] of ['x','y','z'].map((a,i) => [a,i])) {
  for (const name of ['raw','normal']) MORE['fr.' + name + axis] = law((_l, _input, {R}) =>
    R.frame.sense.valid ? R.frame.sense[name][i] : NaN);
}
for (const key of ['hands','feet','blended','onFeet']) MORE['fr.'+key] = law((_l,_input,{R}) =>
  R.mode === 'popup' && Number.isFinite(R.frame.sense.onFeet) ? R.frame.sense[key] : NaN);
for (const key of ['gapRate','vertical','gapFelt']) MORE['fr.'+key] = law((_l,_input,{R}) =>
  R.dry ? NaN : R.frame.sense[key]);
// Trial B only. Missing rider speed means a held radius or no first contact yet.
for (const key of ['speed','mean']) MORE['circle.'+key] = law((l,_input,{R}) =>
  l.law.id === 'curve' ? R.riderCircle?.[key] ?? NaN : NaN);
MORE['circle.trial'] = law((l,_input,{R}) => l.law.id === 'curve' && R.riderCircle ? 1 : NaN);
MORE['fr.bend'] = law((_l, _input, {R}) => R.frame.sense.bendRaw);
MORE['fr.bound'] = law((_l, _input, {R}) => R.frame.sense.bendLimited);
MORE['fr.filtered'] = law((_l, _input, {R}) => R.gload);
MORE['fr.before'] = law((_l, _input, {R}) => R.pa[R.SHEET].normalSpeed);
MORE['fr.after'] = law((_l, _input, {R}) => R.pb[R.SHEET].normalSpeed);
MORE['fr.current'] = law((_l, _input, {R}) => {
  const q = R.pa[R.SHEET];
  return q.u[0]*q.n[0] + q.u[1]*q.n[1] + q.u[2]*q.n[2];
});
for (const key of ['curveSpeed','rawCurve']) MORE['fr.'+key] = law((l,_input,{R}) =>
  l.law.id === 'curve' && R.frame.sense.valid ? R.frame.sense[key] : NaN);
// Standing drag model. Keep its virtual entry separate from the visible skin.
MORE['hand.raw'] = stands(c => c.I.hand);
MORE['hand.on'] = stands(c => c.R.arm.on);
MORE['hand.wet'] = stands(c => c.R.arm.wet);
// Load point in world metres. Zero moment arm while unloaded.
for (const [j, axis] of ['x', 'y', 'z'].entries()) MORE['hand.' + axis] = stands(({ R }) =>
  R.Xr[j] + (R.dipped > 0 ? R.arm.at[j] - R.arm.d[j] * R.arm.deep : 0));
// Scalar terms of the actual lateral feedback sum, before reach, lag
// or the trunk's stops and load multiplier. Pressure in cm, hip in N m.
const rateTerm = (R, row) =>
  -100 * R.skill * R.refs[REFS + row*GAIN + LONG+1] * R.miss[LONG+1];
MORE['fr.ratePress'] = law((_l,_c,{R}) => upon(R) ? rateTerm(R,1) : NaN);
MORE['fr.rateHip'] = law((_l,_c,{R}) => upon(R) ? rateTerm(R,3) : NaN);
MORE['fr.balanceRate'] = law((_l,_c,{R}) => upon(R) ? DEG * R.miss[LONG+1] : NaN);
MORE['fr.leanRate'] = law((_l,_c,{R}) => upon(R) ? DEG * R.lat[1] : NaN);
MORE['fr.targetRate'] = law((_l,_c,{R}) => upon(R) ? DEG * R.bankRate : NaN);
// Read-only standing measurements. First two are signed degrees per second.
MORE['fr.frameDelta'] = law((_l,_c,c) => upon(c.R) ? c.frameDelta ?? NaN : NaN);
MORE['fr.seenRate'] = law((_l,_c,c) => upon(c.R) ? c.seenRate ?? NaN : NaN);
MORE['fr.legSolved'] = law((_l,_c,{R}) => upon(R) ? R.lastN/(R.mr*G) : NaN);
MORE['fr.centreError'] = law((_l,_c,c) => upon(c.R) ? c.centreError ?? NaN : NaN);
MORE['fr.hipWeight'] = law((_l,_c,c) => upon(c.R) ? c.hipWeight ?? NaN : NaN);
// Geometry at the feet tap, trailing rates in m/s and loads from the
// matching solve. The two loads have different denominators (see Scope).
export const motionKeys = ['cx','cy','cz','qx','qy','qz','offset','rate','stance','plane','leg','water'];
for (const [i,key] of motionKeys.entries())
  MORE['motion.' + key] = law((_l,_input,c) => c.motion?.[i] ?? NaN);
// Q in world metres, angles in radians relative to the followed face,
// contributions to the signed gap rate in rad/s (positive to the right).
// Availability is a property of the selected controller. A moment with
// no supported measurement should blank the mark, not move the button.
MORE['mass.active'] = law((_l,_input,c) => c.w?.free && upon(c.R) && !c.R.gear.straps ? 1 : NaN);
export const leanKeys = ['qx','qy','qz','body','aim','relative','frame','aimShift','rx','ry','rz','nx','ny','nz','fx','fy','fz'];
// Snapshot on the same substep as mass.q. The sign of a rightward foot
// load alone does not determine the sign of board roll acceleration.
for (const [i,key] of stopKeys.entries())
  MORE['stop.' + key] = law((_l,_input,c) => c.stop?.[i] ?? NaN);
// Preserve actual calculated twist even in a packed ride with no raw pad
// history. The thumb display is specific to the one-thumb trial.
export const thumbKeys = ['on','x','rate','capped','filtered','steady','lead','raw','bound','blend'];
// Keep the raw motion and the final request separate. The latter also
// exists on a compact replay, with neither a touch nor a filter invented.
for (const key of legKeys)
  MORE['leg.'+key] = law((_l,_input,c) => c.leg?.[key] ?? NaN);
MORE['leg.unload'] = law((_l,_input,c) => c.leg ? c.unload ?? NaN : NaN);
MORE['leg.clip'] = law((_l,_input,c) => c.leg ? c.clip ?? NaN : NaN);
MORE['stroke.separate'] = law((_l,_input,c) => c.leg ? Number(c.pump) : NaN);
for (const key of ['on','weight','y','mean','delta','crouch','blend'])
  MORE['stroke.'+key] = law((_l,_input,c) => c.leg && c.stroke ? Number(c.stroke[key]) : NaN);
for (const [i,key] of shoulderKeys.entries())
  MORE['turn.'+key] = law((_l,_input,c) => c.follow === undefined ? NaN : c.shoulder?.[i] ?? NaN);
MORE['turn.peak'] = law((_l,_input,c) => c.follow === undefined ? NaN : c.turnPeak ?? NaN);
MORE['thumbTurn.rateHit'] = law((_l,_input,c) => c.rateHit ?? NaN);
MORE['thumbTurn.aimHit'] = law((_l,_input,c) => c.aimHit ?? NaN);
MORE['thumbTurn.follow'] = law((_l,_input,c) => c.follow === undefined ? NaN : Number(c.follow));
for (const key of thumbKeys)
  MORE['thumbTurn.'+key] = law((_l,_input,c) => c.thumbTurn ? Number(c.thumbTurn[key]) : NaN);
for (const [i,key] of rollKeys.entries())
  MORE['roll.' + key] = law((_l,_input,c) => c.roll?.[i] ?? NaN);
for (const [i,key] of leanKeys.entries())
  MORE['mass.' + key] = law((_l,_input,c) => c.massLean?.[i] ?? NaN);
// Unknown is not centred. Keep a genuine up distinct from a sliding thumb.
MORE['release.even'] = law((l,_input,c) => l.law.id === 'bite' && c.w?.response && c.returnMode !== undefined ? +c.returnMode : NaN);
MORE['release.lift'] = law((l,input,c) => l.law.id === 'bite' && c.w?.response && c.liftStart !== undefined ? c.liftStart * input.most : NaN);
MORE['release.left'] = law((l,_input,c) => l.law.id === 'bite' && c.w?.response && c.lift ? c.lift[1] : NaN);
// Read the exact free-standing solution. Include live zeros after release.
for (const key of ['line','smooth','one','frequency','start','velocity','spring','damping','limit','applied','rate','aim','raw','requested'])
  MORE['release.' + key] = law((l,_input,c) =>
    (key!=='smooth' && key!=='one' || l.law.id==='bite') && upon(c.R) && c.w?.free ? c.w.response?.[key] ?? NaN : NaN);
for (const [i, key] of ['ox','oy','oz','fx','fy','fz','rx','ry','rz','wet'].entries())
  MORE['release.' + key] = law((l,_input,c) =>
    upon(c.R) && c.w?.response ? c.responsePose?.[i] ?? NaN : NaN);
for (const [i,key] of ['peak','cut','ago'].entries())
  MORE['release.'+key] = law((_l,_input,c) =>
    upon(c.R) && c.w?.response ? c.aimStop?.[i] ?? NaN : NaN);
MORE['fr.feltLoad'] = law((_l, _input, {R}) => R.frame.sense.valid ? R.frame.sense.felt[1] : NaN);
for (const [k, f] of Object.entries({ aim: R => R.frame.aim, n: R => R.frame.n, t: R => R.frame.t, P: R => R.frame.Q /* now, as edge.got */, S: R => R.frame.P /* the same over .1 s, as he feels it: where its name stands */ })) for (const j of [0, 1, 2]) MORE[`fr.${k}${'xyz'[j]}`] = (c => upon(c.R) || c.l || (k === 'n' || k === 't') && c.R.veer && (c.R.mode === 'prone' || c.R.mode === 'popup') ? f(c.R)[j] : NaN); MORE.flat = c => upon(c.R) ? DEG * c.R.cross : NaN; /* the lean of a flat board, from which his own is counted about the nose: only on his feet */ MORE.aim = told((L, c) => DEG * c.R.bankRef); // the frame he steers in (../ride/frame.js), in the world, and where he aims his body, deg, as his balance gets it: the lean of the water, and from there about his nose
for (const q of ACTS) { MORE[`act.${q.id}`] = c => c.acts[q.id][0]; MORE[`act.${q.id}.n`] = c => c.acts[q.id][1]; } // what acts between wish and deed
const all = [...PLOTS.flatMap(p => Object.entries(p.lines).map(([k, of]) => ({ id: `${p.id}.${k}`, plot: p, line: k, of }))), ...Object.entries(MORE).map(([id, of]) => ({ id, of }))];
export const SIGNALS = all, INDEX = Object.fromEntries(all.map((s, i) => [s.id, i])), PLOT = Object.fromEntries(PLOTS.map(p => [p.id, p]));
