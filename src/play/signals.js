// What the view of the controls can show, as data. A signal is one line here; the plots, the log, the tests and the table follow from it. No page, no drawing, and nothing is ever written into the ride.
//   PLOTS: { id, name, unit, range: [low, high] at least, lines: { in, ask, ref, got, lo, hi }, sym, frame, say, words }     sym: its sign in equations; frame: in what it is measured, one of FRAMES;     words: { got: 'over ground' }, where a line is called something else than usual
//     in: what the thumb alone would ask. ask: what is asked for in the end. ref: what his feet work to now, on the way there. got: what really happens. lo, hi: the limits
//     each line: c => number, in the unit of the plot; NaN where it means nothing now (nothing is drawn then, rather than a zero). + is to his right, up, forward
//   HELPS: every helper on the way from the thumb to the lean he goes for, in the order in which it acts: { id, name, of: c => rad it adds, why: v => words }
//     thumb alone + all of them = the lean asked for, exactly; a test holds it to that
//   c: { R the ride, I what the thumbs say, w what the rider had in his head at this step (rider.js, k.tap), was: v => the value one row before, dt }
import { bites } from '../input/asks.js';
import { uncurve, DEAD } from '../input/touch.js'; import { share, CARVE } from '../ride/rider.js'; import { LONG } from '../ride/reflex.js'; import { UX } from '../ride/limbs.js';
export const G = 9.81, DEG = 180 / Math.PI; const mix = (a, b, f) => a + (b - a) * f, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sgn = v => Math.sign(v) || 0, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), has = v => typeof v === 'number' && Number.isFinite(v);
// Where the thumb is, from what the pad made of it (bend and plain in touch.js, backwards): so a ride run again from its log shows the same as the live one
const inverse = (p, a, b) => { const y = Math.min(1, Math.abs(p)); let u = y; for (let i = 0; i < 20; i++) u -= (a * u + b * u ** 3 - y) / (a + 3 * b * u * u); return y ? Math.sign(p) * (DEAD + u * (1 - DEAD)) : 0; };
export const thumbOf = I => I.line === null || I.line === undefined ? uncurve(clamp(I.roll, -1, 1)) : I.asks !== 'lean' && bites(I.asks) ? uncurve(I.line) : I.asks === 'lean' ? inverse(I.line, 1, 0) : inverse(I.line, 0.6, 0.4);

// The thumb's share, cut by one limit after the other. In the ride they act at once, as the smallest of them; one after the other the cut goes to the one that takes it, and the last sum is the same number
function chain(w, I) {
  const x0 = I.line ?? I.roll, s = sgn(x0), x = w.on || w.foil ? Math.abs(x0) : 0, cut = (W, T) => w.leans ? s * Math.min(x * mix(CARVE.lean[0], CARVE.lean[1], w.g), T) : w.foil ? s * x * T : s * share(x, Math.max(W, 1e-6), Math.max(Math.min(W, T), 1e-6));
  const bend = clamp(w.most + s * w.fall, 0.3 * w.most, 1.6 * w.most), a = [cut(w.full, w.leans ? 9 : w.full), cut(w.most, w.most), cut(bend, bend)]; let W = bend; for (const l of [w.far, w.round]) { W = Math.min(W, l); a.push(cut(W, W)); } a.push(cut(W, Math.min(W, w.stays))); return a;
}
export function helpsOf(w, I, rope = null) { // rope: scope.js. Then what comes as the thumb is the way to his place beside the ski
  const a = chain(w, I), L = w.level > 0 ? mix(w.meant, w.toward * Math.min(w.toward * w.meant, w.trim), w.level) : w.meant, d = {}; ['ease', 'slope', 'chop', 'round', 'stays'].forEach((k, i) => { d[k] = a[i + 1] - a[i]; });
  const w0 = w.wish0 ?? w.wish, w1 = w.wish0 === undefined ? w.asked : w.wish, w2 = w.wish2 ?? w.asked; /* two more steps on smaller waves, where rider.js has them */ return { rope: !!rope, thumb: rope ? 0 : a[0], 'r.place': rope ? a[0] : 0, ...d, line: w.meant - a[5], pocket: L - w.meant, nigh: w0 - L, guard: w1 - w0, near: w2 - w1, back: w.asked - w2 };
}
// Lean is told from where his feet press to his weight, from the upright: only of that line it is true that in a steady turn tan(lean) = a / g. What the ride keeps (info.bank, refs, and all that rider C works with) goes from the MIDDLE of the board to his weight, and with the feet 5 to 10 cm to one side that is 3 to 10 degrees more. bank, roll: from the upright, rad; press: m to the right of the middle; fore: m forward of his feet, for with the nose up a foot far back also stands lower
export function fromFeet(R, bank, press, roll, fore) { const h = R.Xr[1] - R.X[1] - R.deck * R.R[4] - R.footX() * R.R[3]; return h > 0.2 ? Math.atan2(Math.tan(bank) * h - press * Math.cos(roll), h + press * Math.sin(roll) - fore * R.R[3]) : bank; }
// The same for a lean that rider C has in mind: where his feet press in the steady turn with it, by his own table. On a copy, for steady() leaves its numbers in him
export function toFeet(M) { const k = M.k, own = Object.create(M), o = new Float64Array(M.now.length), load = clamp(k.gload, 0.4, 2), U = Math.max(1.5, k.U) / Math.sqrt(load); own.n1 = new Float64Array(M.n1.length); own.n2 = new Float64Array(M.n2.length); own.s = 0; return b => { own.steady(U, b, k.lieF, load, o); return fromFeet(k, o[10] + k.lean0, o[UX + 1], o[12] + k.lean0, o[UX]); }; }
// Rider C (mind.js) thinks in shares of the most he can hold. The wish after each of his steps, as a lean; a step he did not take now gives nothing
export function helpsOfC(m, M) {
  const to = toFeet(M), lean = x => to((x < 0 ? -1 : 1) * Math.atan(Math.abs(x) * Math.tan(x < 0 ? M.mostL : M.mostR))), line = m.line, over = m.over ?? line, high = m.high ?? over, nigh = m.nigh ?? high, a = [m.thumb, line, over, high, nigh, m.want].map(x => to(M.lean(x))) /* each as he can use it now, with what a climb leaves him: counted without that, two helpers swelled together and cancelled out */, end = a[5], thumb = m.thumb ? lean(m.thumb) : 0; if (!m.thumb) a[0] = 0; /* on water that slopes even his level stand is a degree or two: that is not the thumb's */ return { thumb, 'c.flat': m.thumb && !M.k.tow ? a[1] - a[0] : 0, 'c.line': m.thumb && !M.k.tow ? 0 : a[1] - a[0] /* with the thumb down what the line of a small thumb adds or takes is c.steady */, 'c.over': a[2] - a[1], 'c.high': a[3] - a[2], 'c.nigh': a[4] - a[3], 'c.steady': a[5] - a[4], 'c.climb': a[0] - thumb, ask: end, aim: to(M.b), lo: to(-M.mostL), hi: to(M.mostR) };
}
// "Let go and the board runs free" (ride.free): another law, for both riders. None of the helpers above has a say. No thumb: he stands square to the water, the board lies flat on it. The thumb adds an edge to that, a share of the most he can hold. So here the sum has two parts, and a third with rider C, who feels that he comes to stand short of what he meant and leans on by it
export const runsFree = (R, I) => !!R.free && R.kind === 'surf' && !R.foil && R.mode === 'stand' && !R.tow && I.look === null && I.line !== null; // as in rider.js
export const freeOf = R => ({ free: true, thumb: R.edge, 'f.flat': R.cross, 'f.trim': 0, ask: R.cross + R.edge, lo: R.cross - R.edgeMost, hi: R.cross + R.edgeMost });
export function freeOfC(M) { const to = toFeet(M), fall = M.k.lieF, L = -Math.max(M.mostL, -fall), H = Math.max(M.mostR, fall), flat = to(fall), meant = to(M.meant), ask = to(clamp(M.meant + M.trim, L, H)); return { free: true, thumb: M.edge ? meant - flat : 0, 'f.flat': flat, 'f.trim': ask - (M.edge ? meant : flat), ask, aim: to(M.b), lo: to(L), hi: to(H) }; }
const n0 = v => Math.round(v) || 0, n1 = v => (Math.round(v * 10) / 10 || 0).toFixed(1);
export const HELPS = [
  { id: 'ease', name: 'Eases off in a long turn', why: v => `long board, ${n1(v('held'))} s in the turn` },
  { id: 'slope', name: 'Slope of the water', why: v => `it falls ${n0(Math.abs(v('slope')))}° to his ${v('slope') < 0 ? 'left' : 'right'}` },
  { id: 'chop', name: 'Leans less in chop', why: v => `limit ${n0(v('most.chop'))}°` },
  { id: 'round', name: 'Most he turns a second', why: v => `limit ${n0(v('most.round'))}° at ${n1(v('speed.got'))} m/s` },
  { id: 'stays', name: 'Flatter once he has turned', why: v => `big wave, limit ${n0(v('most.stays'))}°, held ${n1(v('held'))} s` },
  { id: 'line', name: 'Keeps his line', why: v => Math.abs(v('thumb.in')) > 0.02 ? 'a small thumb moves the line' : 'no thumb is down' },
  { id: 'pocket', name: 'Back to the line of the wave', why: v => has(v('nose.ask')) ? `after ${n1(v('held'))} s; nose ${n0(Math.abs(v('nose.got')))}°, the wave carries ${n0(Math.abs(v('nose.ask')))}°` : '' },
  { id: 'nigh', name: 'Turns off before the crest', why: v => `the crest is ${n1(v('crest.got'))} m behind him` },
  { id: 'guard', name: 'Not against the thumb', why: () => 'he leans no further to the other side' },
  { id: 'near', name: 'Near the angle he means', why: v => `nose ${n0(Math.abs(v('nose.got')))}°` },
  { id: 'back', name: 'Turns back in time', why: v => `the crest is ${n1(v('crest.got'))} m behind him, ${n1(v('speed.ref'))} m/s` }
];

// On the rope behind the ski, helped, the thumb asks for a place and for no lean (ropeline.js); the lean that takes him there goes through the same limits
export const HELPSR = [{ id: 'r.place', name: 'To his place beside the ski', why: v => `the thumb wants him ${n0(v('place.in'))}° beside the ski, he is at ${n0(v('place.got'))}°` }, ...HELPS];
// Behind the wakeboard boat too (pocket.js), and with no thumb he has a place there, at the foot of the face
export const HELPSB = [{ id: 'r.place', name: 'To his place behind the boat', why: v => `he makes for about ${n1(v('place.in'))} m out from the line of the boat, he is at ${n1(v('place.got'))} m` }, ...HELPS];
export const HELPSC = [
  { id: 'c.flat', name: 'From square to the water', why: () => 'the thumb counts from there, not from upright' },
  { id: 'c.line', name: 'Keeps his line', why: v => Math.abs(v('thumb.in')) > 0.05 ? 'a small thumb moves the line' : `no thumb is down; the line is ${n0(v('nose.ask'))}°` },
  { id: 'c.over', name: 'Thumb in the corner', why: () => 'there the helpers let go' },
  { id: 'c.high', name: 'Room below the crest', why: v => `big wave or long board: nose ${n0(v('nose.got'))}°, he is led to ${n0(v('nose.ask'))}°` },
  { id: 'c.nigh', name: 'Minds the crest', why: v => `the crest is ${n1(v('crest.got'))} m behind him` },
  { id: 'c.steady', name: 'Line of a small thumb', why: () => 'a small thumb also moves the line he keeps' },
  { id: 'c.climb', name: 'No steeper climb', why: v => `nose ${n0(Math.abs(v('nose.got')))}° along` }
];
export const HELPSF = [
  { id: 'f.flat', name: 'Square to the water', why: v => `the water climbs ${n0(Math.abs(Math.atan(v('tilt')) * DEG))}° to his ${v('tilt') < 0 ? 'left' : 'right'}, he follows it a little late` },
  { id: 'f.trim', name: 'Leans on by what is missing', why: () => 'he feels that he stands short of the lean he meant' }
];

const P = (id, name, unit, range, lines, sym, frame, say, words = {}) => ({ id, name, unit, range, lines, sym, frame, say, words }), stands = f => c => c.R.mode === 'stand' ? f(c) : NaN, thinks = f => c => c.h ? f(c) : NaN, thumbs = f => c => c.h && !c.h.rope ? f(c) : NaN /* on the rope a thumb asks for no lean */, old = f => c => C(c) ? NaN : stands(f)(c) /* rider A's way there; C has none of it */, mind = f => c => c.w ? f(c.w, c) : NaN, feet = f => c => c.f && c.R.mode === 'stand' ? f(c.f, c.R) : NaN;
// Rider C decides in another way (mind.js), what he is at stands in his mind
const C = c => !c.w && c.R.mode === 'stand' && c.R.mind && has(c.R.mind.b) ? c.R.mind : null;
// The edge: the part of the push of the water that goes across his way, in the face. Gravity pulls him down the face; what the water gives beside that bends his path. So water = his acceleration less gravity, both along the line across his way that lies in the face
const down = c => c.tilt / Math.hypot(1, c.tilt), edge = (c, a, up = 0) => (a + up * c.tilt) / Math.hypot(1, c.tilt) + down(c); // g; down: the share of gravity along that line
const over = c => { const V = c.R.Vr, v = Math.hypot(V[0], V[2]); return v > 0.5 ? v : NaN; };
// In what a signal is measured. The report on the controllers reads the same table
export const FRAMES = { pad: 'the pad under the thumb: right and up are +', path: 'his path from above: + is to the right of the way he goes', face: 'the face of the wave, across his way: + is to his right', upright: 'the world: from straight up, + to the right of the board', water: 'the water he meets, along the board: nose up is +', deck: 'the deck: from the middle of his stance, right and forward are +', feet: 'the push between feet and deck', air: 'the wind he feels: 0 is edge on to it', ground: 'the world, over the ground; or the water that moves under him', wave: 'the wave: 0 is straight to the shore, + to the right' };
export const PLOTS = [
  P('thumb', 'Thumb', 'of full', [-1, 1], { in: c => c.rope ? NaN : thumbOf(c.I), got: c => c.rope ? NaN : c.I.line ?? c.I.roll }, 'x', 'pad', 'Where the thumb is on the pad, to the side, and what the pad makes of it: nothing in the middle, then a curve that is finer for small ways.', { got: 'pad gives' }),
  P('fore', 'Thumb, forward and back', 'of full', [-1, 1], { got: c => c.rope?.on === 2 ? NaN /* there he sees to his weight himself, and the thumb's part is not told apart */ : c.I.fore }, 'y', 'pad', 'Weight forward (+) or back.'),
  P('turn', 'Sideways acceleration', 'g', [-0.4, 0.4], { in: thumbs(c => Math.tan(c.h.thumb)), ask: thinks(c => Math.tan(c.h.ask)), got: c => c.swing / G }, 'a', 'path', 'How hard his path bends to the side. Thumb: what it alone would ask. Asked: what is left after the helpers. Got: what his path does, over 0.1 s.'),
  P('edge', 'Edge', 'g', [-0.4, 0.4], { in: thumbs(c => (c.h.free ? Math.tan(c.h['f.flat'] + c.h.thumb) - Math.tan(c.h['f.flat']) : Math.tan(c.h.thumb)) / Math.hypot(1, c.tilt)), ask: thinks(c => edge(c, Math.tan(c.h.ask))), lo: thinks(c => c.h.free ? edge(c, Math.tan(c.h.lo)) : NaN), hi: thinks(c => c.h.free ? edge(c, Math.tan(c.h.hi)) : NaN), got: stands(c => edge(c, c.swing / G, c.rise / G)) }, 'E', 'face', 'How hard the water pushes him across his way, through rail and fins, for each kg. It holds him against gravity, which pulls him down the face, and what is left bends his path. Thumb: the part that his thumb asks for. All the rest of the asked is held for him by the helpers. With "the board runs free" nothing is: no thumb, no edge, and the band is the most he can hold. With a wing its pull is in got too.'),
  P('lean', 'Lean', '°', [-20, 20], { in: thumbs(c => DEG * c.h.thumb), ask: thinks(c => DEG * c.h.ask), ref: stands(c => DEG * (C(c) ? c.h?.aim ?? NaN : fromFeet(c.R, c.R.refs[LONG] + c.R.lean0, c.R.refs[LONG + 6], c.R.refs[LONG + 2] + c.R.lean0, c.R.refs[8]))), got: stands(c => DEG * fromFeet(c.R, c.R.info.bank, c.R.u[1], c.R.lat[2] + c.R.lean0, c.R.u[0])), lo: c => has(c.h?.lo) ? DEG * c.h.lo : c.w ? -DEG * c.w.tops[0] : NaN, hi: c => has(c.h?.hi) ? DEG * c.h.hi : c.w ? DEG * c.w.tops[1] : NaN }, 'φ', 'upright', 'From where his feet press to his weight, from the upright. Asked goes with the acceleration: tan(lean) = a / g. Aim: what his feet work to, the asked lean eased so that his legs can follow, and more or less of it where the water slopes to the side. The band is what he may ask for now.'),
  P('err', 'Lean off the aim', '°', [-5, 5], { got: stands(c => DEG * (c.R.info.bank - (C(c) ? c.R.mind.now[10] : c.R.refs[LONG]) - c.R.lean0)) }, 'φ \u2212 φ*', 'upright', 'Too far to his right is +. His feet work to bring it to 0. Here from the middle of the board, as he feels it himself; so it is not quite got less aim of the plot of the lean.'),
  P('leanRate', 'Lean rate', '°/s', [-60, 60], { ref: old(c => DEG * c.R.bankRate), got: stands(c => DEG * c.R.lat[1]) }, 'dφ/dt', 'upright', 'How fast he goes over.'),
  P('rate', 'Turn rate', '°/s', [-20, 20], { ask: thinks(c => DEG * G * Math.tan(c.h.ask) / over(c)), got: c => DEG * c.swing / over(c) }, 'ω = a / v', 'path', 'How fast the direction of his path turns: acceleration / speed.'),
  P('across', 'Pressure, side to side', 'cm', [-20, 20], { ask: c => C(c) ? 100 * c.R.man.u[1] : feet(f => 100 * f.az)(c), got: stands(c => 100 * c.R.u[1]), lo: c => C(c) ? -100 * c.R.side : feet(f => 100 * f.left)(c), hi: c => C(c) ? 100 * c.R.side : feet(f => 100 * f.right)(c) }, 'z_p', 'deck', 'Where his feet press on the deck. To lean right he first presses left of his weight. The band is how far his feet reach.'),
  P('along', 'Pressure, nose to tail', 'cm', [-40, 40], { ask: c => C(c) ? 100 * c.R.man.u[0] : feet(f => 100 * f.ax)(c), got: stands(c => 100 * c.R.u[0]), lo: c => C(c) ? 100 * (c.R.shift - c.R.reach) : feet(f => 100 * f.back)(c), hi: c => C(c) ? 100 * (c.R.shift + c.R.reach) : feet(f => 100 * f.front)(c) }, 'x_p', 'deck', 'The same along the board, from the middle of his stance.'),
  P('margin', 'Balance in hand', '%', [0, 100], { got: stands(c => 100 * c.R.info.margin) }, 'm', 'feet', 'How far he is from the end of what his feet can catch. 0: he falls.'),
  P('legs', 'Push of the legs', '× weight', [0, 2], { got: stands(c => c.R.info.loads.legs) }, 'N / m g', 'feet', '1 is standing still. Grey: under 0.3 he is so light that nothing he does with his feet turns the board.'),
  P('wet', 'Wetted length', '% of the board', [0, 100], { got: c => 100 * c.R.hull.wetted }, 'λ', 'water', 'How much of the board is in the water. Less: faster, and quicker to turn.'),
  P('hip', 'Counter-swing of the hips', 'N m', [-200, 200], { ask: stands(c => C(c) ? c.R.man.u[2] : 100 * c.R.hip[1]), got: stands(c => C(c) ? c.R.man.act[2] : NaN) }, 'M_h', 'upright', 'To catch himself he bends to the side at the hips, + to the right: that pushes the board over the other way, for a moment. Got, the muscles that follow the order, is there for Calm only.'),
  P('arms', 'Swing of the arms', 'N m', [-20, 20], { ask: stands(c => C(c) ? c.R.man.u[6] : NaN), got: stands(c => C(c) ? c.R.man.act[6] : NaN) }, 'M_a', 'upright', 'Calm only. His arms turn to the right, +, and that turns the rest of him to the left. It is little beside his hips.'),
  P('step', 'Feet stepped across', 'cm', [-20, 20], { got: stands(c => 100 * c.R.aside) }, 'z_f', 'deck', 'His feet move slowly toward the rail he presses.'),
  P('roll', 'Board roll', '°', [-20, 20], { ask: old(c => DEG * (c.R.refs[LONG + 2] + c.R.lean0)), got: stands(c => DEG * (c.R.lat[2] + c.R.lean0)) }, 'ρ', 'upright', 'Right rail down is +. Asked: the roll that goes with this lean in a steady turn.'),
  P('pitch', 'Board pitch on the water', '°', [-5, 15], { ask: old(c => DEG * c.R.refs[2]), got: stands(c => DEG * c.R.long[2]) }, 'θ', 'water', 'Nose up from the water he meets.'),
  P('speed', 'Speed', 'm/s', [0, 20], { ref: c => c.R.info.waterSpeed, got: c => c.R.info.speed }, 'v, U', 'ground', 'Over the ground, and through the water that moves under him.', { ref: 'in the water', got: 'over ground' }),
  P('nose', 'Nose from straight down the face', '°', [-90, 90], { ask: c => c.h?.free ? NaN /* no line is kept for him */ : c.m ? DEG * (c.m.goal ?? c.R.mind.course ?? NaN) : has(c.R.level) && c.w ? DEG * c.R.level * sgn(c.w.toward) : NaN, got: c => DEG * wrap(c.R.info.heading) }, 'ψ', 'wave', '0 is straight to the shore, 90 along the crest, more is back up. Asked: how far along the wave can carry him from where he is, while a thumb is held.'),
  P('depth', 'Depth of the foil', 'm', [0, 1], { ask: old(c => c.R.foil ? -c.R.refs[0] : NaN), got: c => c.R.foil ? c.R.info.foilDepth : NaN }, 'd_f', 'water', 'From the water down to the wing under the board. 0: it comes out, and he drops.'),
  P('pull', 'Pull of the wing', 'N', [0, 300], { got: c => c.R.wing ? c.R.info.loads.wing : NaN }, 'F_w', 'feet', 'How hard the wing in his hands pulls.'),
  P('angle', 'Wing angle to the wind', '°', [-15, 50], { ask: c => c.R.wing ? DEG * (c.R.wing.want ?? NaN) : NaN, ref: c => c.R.wing ? DEG * (c.R.wing.drawn ?? NaN) : NaN, got: c => c.R.wing ? DEG * (c.R.wing.alpha ?? NaN) : NaN }, 'α', 'air', 'Pull draws his back hand in and turns the wing across the wind he feels: more angle, more pull, until it stalls, somewhere above 25°. Ease lets it out, down to where it flaps. While he pumps to get up, asked follows the strokes and not the thumb.', { ref: 'hand' }),
  P('sheet', 'Wing let out', '°', [0, 180], { got: c => c.R.wing ? DEG * c.R.wing.open : NaN }, 'δ', 'upright', 'From drawn in along the board to let out with the wind. The thumb draws it in.'),
  P('crest', 'Ahead of the steep water', 'm', [0, 20], { got: c => c.R.sight?.on ? (c.R.sight.ahead - c.R.sight.band) * (c.R.ocean.size || 10) : NaN }, 'd', 'wave', 'How far he is ahead of the steepest part of the wave.'),
];
// Single numbers for the words beside a helper, and for the arrows in the scene; kept with the rest, so that they are there in a replay too
const MORE = {
  rope: c => c.rope?.on ?? 0, 'rope.turns': c => c.rope?.turns ?? 0, 'place.in': c => c.rope?.to ?? NaN, 'place.got': c => c.rope?.off ?? NaN, // behind the ski: the place beside it that the thumb means, and where he is, degrees off its way; behind the boat: m out from its line (scope.js)
  line: c => c.w && !c.w.on && !c.h?.free && !c.w.foil && c.R.mode === 'stand' && has(c.R.aim) ? DEG * wrap(c.R.aim) : NaN, // the heading that rider A steers to with no thumb down; while one is held it is nose.ask
  eased: stands(c => DEG * (C(c) ? c.h?.aim ?? NaN : c.R.bankRef)), who: c => C(c) ? 1 : 0, free: c => c.h?.free ? 1 : 0, held: c => c.R.sided || 0, slope: mind(w => DEG * w.fall), 'most.chop': mind(w => DEG * Math.min(9, w.far)), 'most.round': mind(w => DEG * Math.min(9, w.round)), 'most.stays': mind(w => DEG * Math.min(9, w.stays)),
  vx: c => c.R.Vr[0], vy: c => c.R.Vr[1], vz: c => c.R.Vr[2], swing: c => c.swing, rise: c => c.rise, tilt: c => c.tilt, 'edge.down': stands(c => -down(c)), footX: c => c.R.footX(), deck: c => c.R.deck - c.R.org[1], orgX: c => c.R.org[0]
};
const all = [...PLOTS.flatMap(p => Object.entries(p.lines).map(([k, of]) => ({ id: `${p.id}.${k}`, plot: p, line: k, of }))), { id: 'help.thumb', of: c => c.h ? DEG * c.h.thumb : NaN }, ...[...HELPSR, ...HELPSC, ...HELPSF].map(h => ({ id: 'help.' + h.id, of: c => c.h ? DEG * (c.h[h.id] ?? NaN) : NaN })), ...Object.entries(MORE).map(([id, of]) => ({ id, of }))];
export const SIGNALS = all, INDEX = Object.fromEntries(all.map((s, i) => [s.id, i])), PLOT = Object.fromEntries(PLOTS.map(p => [p.id, p]));
