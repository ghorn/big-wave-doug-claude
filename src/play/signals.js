// What the view of the controls can show, as data. A signal is one line here; the plots, the log, the tests and the table follow from it. No page, no drawing, and nothing is ever written into the ride.
//   PLOTS: { id, name, unit, range: [low, high] at least, lines: { in, ask, ref, got, lo, hi }, sym, frame, say, words }     sym: its sign in equations; frame: in what it is measured, one of FRAMES;     words: { got: 'over ground' }, where a line is called something else than usual
//     in: what the thumb alone would ask. ask: what is asked for in the end. ref: what his feet work to now, on the way there. got: what really happens. lo, hi: the limits
//     each line: c => number, in the unit of the plot; NaN where it means nothing now (nothing is drawn then, rather than a zero). + is to his right, up, forward
//   HELPS: every helper on the way from the thumb to the lean he goes for, in the order in which it acts: { id, name, of: c => rad it adds, why: v => words }
//     thumb alone + all of them = the lean asked for, exactly; a test holds it to that
//   c: { R the ride, I what the thumbs say, w what the rider had in his head at this step (rider.js, k.tap), was: v => the value one row before, dt }
import { uncurve, DEAD } from '../input/touch.js'; import { share, CARVE } from '../ride/rider.js'; import { LONG } from '../ride/reflex.js';
export const G = 9.81, DEG = 180 / Math.PI; const mix = (a, b, f) => a + (b - a) * f, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sgn = v => Math.sign(v) || 0, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), has = v => typeof v === 'number' && Number.isFinite(v);
// Where the thumb is, from what the pad made of it (bend and plain in touch.js, backwards): so a ride run again from its log shows the same as the live one
const inverse = (p, a, b) => { const y = Math.min(1, Math.abs(p)); let u = y; for (let i = 0; i < 20; i++) u -= (a * u + b * u ** 3 - y) / (a + 3 * b * u * u); return y ? Math.sign(p) * (DEAD + u * (1 - DEAD)) : 0; };
export const thumbOf = I => I.line === null || I.line === undefined ? uncurve(clamp(I.roll, -1, 1)) : I.asks === 'lean' ? inverse(I.line, 1, 0) : inverse(I.line, 0.6, 0.4);

// The thumb's share, cut by one limit after the other. In the ride they act at once, as the smallest of them; one after the other the cut goes to the one that takes it, and the last sum is the same number
function chain(w, I) {
  const x0 = I.line ?? I.roll, s = sgn(x0), x = w.on || w.foil ? Math.abs(x0) : 0, cut = (W, T) => w.leans ? s * Math.min(x * mix(CARVE.lean[0], CARVE.lean[1], w.g), T) : w.foil ? s * x * T : s * share(x, Math.max(W, 1e-6), Math.max(Math.min(W, T), 1e-6));
  const bend = clamp(w.most + s * w.fall, 0.3 * w.most, 1.6 * w.most), a = [cut(w.full, w.leans ? 9 : w.full), cut(w.most, w.most), cut(bend, bend)]; let W = bend; for (const l of [w.far, w.round]) { W = Math.min(W, l); a.push(cut(W, W)); } let T = W; for (const l of [w.stays, s * (I.line ?? 0) > 0 ? w.steep : 9]) { T = Math.min(T, l); a.push(cut(W, T)); } return a;
}
export function helpsOf(w, I) {
  const a = chain(w, I), L = w.level > 0 ? mix(w.meant, w.toward * Math.min(w.toward * w.meant, w.trim), w.level) : w.meant, d = {}; ['ease', 'slope', 'chop', 'round', 'stays', 'climb'].forEach((k, i) => { d[k] = a[i + 1] - a[i]; });
  const w0 = w.wish0 ?? w.wish, w1 = w.wish0 === undefined ? w.asked : w.wish, w2 = w.wish2 ?? w.asked; /* two more steps on smaller waves, where rider.js has them */ return { thumb: a[0], ...d, line: w.meant - a[6], pocket: L - w.meant, nigh: w0 - L, guard: w1 - w0, near: w2 - w1, back: w.asked - w2 };
}
const n0 = v => Math.round(v) || 0, n1 = v => (Math.round(v * 10) / 10 || 0).toFixed(1);
export const HELPS = [
  { id: 'ease', name: 'Eases off in a long turn', why: v => `long board, ${n1(v('held'))} s in the turn` },
  { id: 'slope', name: 'Slope of the water', why: v => `it falls ${n0(Math.abs(v('slope')))}° to his ${v('slope') < 0 ? 'left' : 'right'}` },
  { id: 'chop', name: 'Leans less in chop', why: v => `limit ${n0(v('most.chop'))}°` },
  { id: 'round', name: 'Most he turns a second', why: v => `limit ${n0(v('most.round'))}° at ${n1(v('speed.got'))} m/s` },
  { id: 'stays', name: 'Flatter once he has turned', why: v => `big wave, limit ${n0(v('most.stays'))}°, held ${n1(v('held'))} s` },
  { id: 'climb', name: 'No steeper climb', why: v => `limit ${n0(v('most.climb'))}°, nose ${n0(Math.abs(v('nose.got')))}° along` },
  { id: 'line', name: 'Keeps his line', why: v => Math.abs(v('thumb.in')) > 0.02 ? 'a small thumb moves the line' : 'no thumb is down' },
  { id: 'pocket', name: 'Back to the line of the wave', why: v => has(v('nose.ask')) ? `after ${n1(v('held'))} s; nose ${n0(Math.abs(v('nose.got')))}°, the wave carries ${n0(Math.abs(v('nose.ask')))}°` : '' },
  { id: 'nigh', name: 'Turns off before the crest', why: v => `the crest is ${n1(v('crest.got'))} m behind him` },
  { id: 'guard', name: 'Not against the thumb', why: () => 'he leans no further to the other side' },
  { id: 'near', name: 'Near the angle he means', why: v => `nose ${n0(Math.abs(v('nose.got')))}°` },
  { id: 'back', name: 'Turns back in time', why: v => `the crest is ${n1(v('crest.got'))} m behind him, ${n1(v('speed.ref'))} m/s` }
];

const P = (id, name, unit, range, lines, sym, frame, say, words = {}) => ({ id, name, unit, range, lines, sym, frame, say, words }), stands = f => c => c.R.mode === 'stand' ? f(c) : NaN, mind = f => c => c.w ? f(c.w, c) : NaN, feet = f => c => c.f && c.R.mode === 'stand' ? f(c.f, c.R) : NaN;
// Rider C decides in another way (mind.js) and has no tap: what he says of himself is read. His helpers are not in here yet
const C = c => !c.w && c.R.mode === 'stand' && c.R.mind && has(c.R.mind.b) ? c.R.mind : null;
const over = c => { const V = c.R.Vr, v = Math.hypot(V[0], V[2]); return v > 0.5 ? v : NaN; };
// In what a signal is measured. The report on the controllers reads the same table
export const FRAMES = { pad: 'the pad under the thumb: right and up are +', path: 'his path from above: + is to the right of the way he goes', upright: 'the world: from straight up, + to the right of the board', water: 'the water he meets, along the board: nose up is +', deck: 'the deck: from the middle of his stance, right and forward are +', feet: 'the push between feet and deck', ground: 'the world, over the ground; or the water that moves under him', wave: 'the wave: 0 is straight to the shore, + to the right' };
export const PLOTS = [
  P('thumb', 'Thumb', 'of full', [-1, 1], { in: c => thumbOf(c.I), got: c => c.I.line ?? c.I.roll }, 'x', 'pad', 'Where the thumb is on the pad, to the side, and what the pad makes of it: nothing in the middle, then a curve that is finer for small ways.', { got: 'pad gives' }),
  P('fore', 'Thumb, forward and back', 'of full', [-1, 1], { got: c => c.I.fore }, 'y', 'pad', 'Weight forward (+) or back.'),
  P('turn', 'Sideways acceleration', 'g', [-0.4, 0.4], { in: mind((w, c) => Math.tan(c.h.thumb)), ask: c => c.w ? Math.tan(c.w.asked) : C(c) ? c.R.turning.show.ask / G : NaN, got: c => c.swing / G }, 'a', 'path', 'How hard his path bends to the side. Thumb: what it alone would ask. Asked: what is left after the helpers. Got: what his path does, over 0.1 s.'),
  P('lean', 'Lean', '°', [-20, 20], { in: mind((w, c) => DEG * c.h.thumb), ask: c => c.w ? DEG * c.w.asked : C(c) ? DEG * Math.atan(c.R.turning.show.ask / G) : NaN, ref: stands(c => DEG * ((C(c) ? c.R.mind.b : c.R.refs[LONG]) + c.R.lean0)), got: stands(c => DEG * c.R.info.bank), lo: c => c.w ? -DEG * c.w.tops[0] : C(c) ? -DEG * c.R.mind.mostL : NaN, hi: c => c.w ? DEG * c.w.tops[1] : C(c) ? DEG * c.R.mind.mostR : NaN }, 'φ', 'upright', 'From his feet to his weight, from the upright. Asked goes with the acceleration: tan(lean) = a / g. Aim: what his feet work to, the asked lean eased so that his legs can follow, and more or less of it where the water slopes to the side. The band is what he may ask for now.'),
  P('err', 'Lean off the aim', '°', [-5, 5], { got: stands(c => DEG * (c.R.info.bank - (C(c) ? c.R.mind.b : c.R.refs[LONG]) - c.R.lean0)) }, 'φ \u2212 φ*', 'upright', 'Got less aim: + is too far to his right. His feet work to bring it to 0.'),
  P('leanRate', 'Lean rate', '°/s', [-60, 60], { ref: stands(c => DEG * c.R.bankRate), got: stands(c => DEG * c.R.lat[1]) }, 'dφ/dt', 'upright', 'How fast he goes over.'),
  P('rate', 'Turn rate', '°/s', [-20, 20], { ask: c => c.w ? DEG * G * Math.tan(c.w.asked) / over(c) : C(c) ? DEG * c.R.turning.show.ask / over(c) : NaN, got: c => DEG * c.swing / over(c) }, 'ω = a / v', 'path', 'How fast the direction of his path turns: acceleration / speed.'),
  P('across', 'Pressure, side to side', 'cm', [-20, 20], { ask: feet(f => 100 * f.az), got: stands(c => 100 * c.R.u[1]), lo: feet(f => 100 * f.left), hi: feet(f => 100 * f.right) }, 'z_p', 'deck', 'Where his feet press on the deck. To lean right he first presses left of his weight. The band is how far his feet reach.'),
  P('along', 'Pressure, nose to tail', 'cm', [-40, 40], { ask: feet(f => 100 * f.ax), got: stands(c => 100 * c.R.u[0]), lo: feet(f => 100 * f.back), hi: feet(f => 100 * f.front) }, 'x_p', 'deck', 'The same along the board, from the middle of his stance.'),
  P('margin', 'Balance in hand', '%', [0, 100], { got: stands(c => 100 * c.R.info.margin) }, 'm', 'feet', 'How far he is from the end of what his feet can catch. 0: he falls.'),
  P('legs', 'Push of the legs', '× weight', [0, 2], { got: stands(c => c.R.info.loads.legs) }, 'N / m g', 'feet', '1 is standing still. Grey: under 0.3 he is so light that nothing he does with his feet turns the board.'),
  P('wet', 'Wetted length', '% of the board', [0, 100], { got: c => 100 * c.R.hull.wetted }, 'λ', 'water', 'How much of the board is in the water. Less: faster, and quicker to turn.'),
  P('hip', 'Counter-swing of the hips', '× 100 N m', [-2, 2], { ask: stands(c => c.R.hip[1]) }, 'M_h', 'upright', 'To catch himself he bends to the side at the hips, + to the right: that pushes the board over the other way, for a moment.'),
  P('step', 'Feet stepped across', 'cm', [-20, 20], { got: stands(c => 100 * c.R.aside) }, 'z_f', 'deck', 'His feet move slowly toward the rail he presses.'),
  P('roll', 'Board roll', '°', [-20, 20], { ask: stands(c => DEG * (c.R.refs[LONG + 2] + c.R.lean0)), got: stands(c => DEG * (c.R.lat[2] + c.R.lean0)) }, 'ρ', 'upright', 'Right rail down is +. Asked: the roll that goes with this lean in a steady turn.'),
  P('pitch', 'Board pitch on the water', '°', [-5, 15], { ask: stands(c => DEG * c.R.refs[2]), got: stands(c => DEG * c.R.long[2]) }, 'θ', 'water', 'Nose up from the water he meets.'),
  P('speed', 'Speed', 'm/s', [0, 20], { ref: c => c.R.info.waterSpeed, got: c => c.R.info.speed }, 'v, U', 'ground', 'Over the ground, and through the water that moves under him.', { ref: 'in the water', got: 'over ground' }),
  P('nose', 'Nose from straight down the face', '°', [-90, 90], { ask: c => has(c.R.level) && c.w ? DEG * c.R.level * sgn(c.w.toward) : NaN, got: c => DEG * wrap(c.R.info.heading) }, 'ψ', 'wave', '0 is straight to the shore, 90 along the crest, more is back up. Asked: how far along the wave can carry him from where he is, while a thumb is held.'),
  P('crest', 'Ahead of the steep water', 'm', [0, 20], { got: c => c.R.sight?.on ? (c.R.sight.ahead - c.R.sight.band) * (c.R.ocean.size || 10) : NaN }, 'd', 'wave', 'How far he is ahead of the steepest part of the wave.'),
];
// Single numbers for the words beside a helper, and for the arrows in the scene; kept with the rest, so that they are there in a replay too
const MORE = {
  eased: stands(c => DEG * c.R.bankRef), held: c => c.R.sided || 0, slope: mind(w => DEG * w.fall), 'most.chop': mind(w => DEG * Math.min(9, w.far)), 'most.round': mind(w => DEG * Math.min(9, w.round)), 'most.stays': mind(w => DEG * Math.min(9, w.stays)), 'most.climb': mind(w => DEG * Math.min(9, w.steep)),
  vx: c => c.R.Vr[0], vy: c => c.R.Vr[1], vz: c => c.R.Vr[2], swing: c => c.swing, footX: c => c.R.footX(), deck: c => c.R.deck - c.R.org[1], orgX: c => c.R.org[0]
};
const all = [...PLOTS.flatMap(p => Object.entries(p.lines).map(([k, of]) => ({ id: `${p.id}.${k}`, plot: p, line: k, of }))), { id: 'help.thumb', of: c => c.h ? DEG * c.h.thumb : NaN }, ...HELPS.map(h => ({ id: 'help.' + h.id, of: c => c.h ? DEG * c.h[h.id] : NaN })), ...Object.entries(MORE).map(([id, of]) => ({ id, of }))];
export const SIGNALS = all, INDEX = Object.fromEntries(all.map((s, i) => [s.id, i])), PLOT = Object.fromEntries(PLOTS.map(p => [p.id, p]));
