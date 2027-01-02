// "What the thumb could mean", part 4 of "How the controls work" (report-parts.js): one card for each law of ../ride/laws.js, in their order, all in the same frame, so that only one thing differs: what the thumb sets, in the colour of the thumb.
//   lawCards()     the cards;   lawFrame()   the same picture with everything in it named;   lawTable()   one still thumb in three places, worked out by calling the laws themselves
// The moment in the picture: he goes along the wave to the right, the face rises on his right, and he turns up it. So the lean from straight up and the edge against the water are two angles, and one can see which of them a law means.
// A law that is new and has no drawing yet gets the plain frame and its own words: it is never left out.
import { INK, eq, svg, text, arrow, line, arc } from './report-draw.js'; import { man, ground, n1, D } from './report-pics.js'; import { LAWS, MOST, PULL, TILT, TIGHT, AROUND, LINE, PRESS, SHAPE, shape } from '../ride/laws.js'; import { boatLaw, HILL } from '../input/asks.js'; import { G } from '../ride/math.js'; import { ACTS, MOST_EDGE } from './acts.js'; import { viewOf } from './lawview.js'; import { givenOf, FIRM, hauls, SOON, ROUND } from '../ride/rider.js';
const RISE = 16, LEAN = 22, K = 58, small = { size: 11, ink: INK.dim }, b = (ink, o = {}) => ({ ink, bold: true, size: 13, ...o }), H = 176, BX = 84, BY = 138, TX = 246, TY = 108, NOSE = 52; // degrees: the water under him, his lean; px per m; the feet from behind, the board from above, the way he goes
const up = (deg, r) => [BX + r * Math.sin(deg / D), BY - r * Math.cos(deg / D)], from = (deg, r, x = TX, y = TY) => [x + r * Math.sin(deg / D), y - r * Math.cos(deg / D)], dash = 'stroke-dasharray="3 4"';
// Both views with nothing named. on: what the thumb sets here, one of the parts below
const TURN = 74; // px: the radius of the arc from above
function frame(on, all = false) {
  const P = INK.in, is = n => all || on === n, ink = (n, c) => all ? c : P; let o = ground(340, H) + line(`M168 10V${H - 10}`, '#2d4650', 1); const s = Math.tan(RISE / D), c = Math.cos(RISE / D), S = Math.sin(RISE / D);
  o += `<path d="M8 ${n1(BY + 76 * s)}L160 ${n1(BY - 76 * s)}V${H - 6}H8Z" fill="${INK.sea}"/>` + `<g transform="translate(${BX} ${BY}) rotate(${n1(LEAN * .72)})"><path d="M-17 -2h34l-4 5h-26Z" fill="#f2ead8"/></g>` + line(`M${BX} ${BY}V${BY - 112}`, INK.line, 1.2, dash) + line(`M${BX} ${BY}L${up(-RISE, 112).map(n1).join(' ')}`, INK.line, 1.2, dash) + man(BX, BY - 2, K, LEAN, on && !all ? '#c9d3d4' : INK.word);
  const mid = up(LEAN, .85 * K), foot = up(-RISE, .85 * K * Math.cos((LEAN + RISE) / D)); // his middle, and the same height square over the board
  if (is('edge')) o += arc(BX, BY, 104, -RISE, LEAN, ink('edge', INK.ask), { w: 3.2 }) + text(...up(15, 110), 'E', b(ink('edge', INK.ask), { size: 15, anchor: 'middle' }));
  // the same two pictures as in the ride: Bite is a fan at the board, Lean is poles over him
  if (on === 'fan') {
    // A separate arrow for the water push. The board rolls by a different angle.
    const x = 38, y = BY + (BX - x) * s;
    o += line(`M${x} ${n1(y)}L${from(-RISE, 86, x, y).map(n1).join(' ')}`, INK.ref, 1.6)
      + arrow(x, y, ...from(LEAN, 86, x, y), P, { w: 3, head: 8 })
      + arc(x, y, 56, -RISE, LEAN, P, { w: 3 }) + text(x - 3, y - 64, 'E', b(P))
      + text(x + 35, y - 79, 'P', b(P));
  }
  if (on === 'poles') { const Z = -RISE /* square to the face */; o += line(`M${BX} ${BY}L${up(Z, 118).map(n1).join(' ')}`, INK.word, 2.4) + text(...up(3, 112), 'φ_L', b(P, { size: 15, anchor: 'middle' })) + line(`M${BX} ${BY}L${up(LEAN, 118).map(n1).join(' ')}`, P, 3.4) + arc(BX, BY, 104, Z, LEAN, P, { w: 2.4 }); }
  if (all) o += arc(BX, BY, 60, 0, -RISE, INK.ref, { w: 2, head: 6 }) + text(...up(-RISE - 9, 62), 'θ', b(INK.ref, { size: 14, anchor: 'middle' }));
  if (is('lean')) o += arc(BX, BY, all ? 88 : 104, 0, LEAN, ink('lean', INK.got), { w: 3.2 }) + text(...up(LEAN / 2, all ? 74 : 112), 'φ', b(ink('lean', INK.got), { size: 15, anchor: 'middle' }));
  if (is('pull')) o += arrow(...mid, mid[0] + 46 * c, mid[1] - 46 * S, ink('pull', INK.more), { w: 3.6, head: 10 }) /* in the face, not level */ + text(mid[0] + 48, mid[1] - 46 * S - 9, 'a', b(ink('pull', INK.more), { size: 15, anchor: 'end' }));
  if (is('press')) o += (all ? '' : line(`M${BX} ${BY}L${foot.map(n1).join(' ')}`, INK.line, 1.2)) + arrow(...foot, ...mid, ink('press', INK.less), { w: 3.2, head: 8 }) + text((foot[0] + mid[0]) / 2 - 6, (foot[1] + mid[1]) / 2 - 7, 'd', b(ink('press', INK.less), { size: 15, anchor: 'middle' }));
  o += text(12, 20, 'from behind', small) + text(328, 20, 'shore ↑', { ...small, anchor: 'end' }) + text(176, 20, 'from above', small);
  // from above: the way he came, the arc he is on, the board
  const mc = from(NOSE + 90, TURN), pt = a => [mc[0] + TURN * Math.sin((a - 90) / D), mc[1] - TURN * Math.cos((a - 90) / D)], way = (a, z) => { let d = ''; for (let i = 0; i <= 24; i++) d += `${i ? 'L' : 'M'}${pt(a + (z - a) * i / 24).map(n1).join(' ')}`; return d; }, end = pt(NOSE + 62), last = pt(NOSE + 54);
  o += `<path d="M172 ${H - 22}H336V${H - 6}H172Z" fill="${INK.sea}"/>` + text(178, H - 10, 'crest', { size: 11 }) + line(way(NOSE - 40, NOSE + 56), on === 'curve' ? P : INK.got, on === 'curve' ? 3.4 : 2) + arrow(...last, ...end, on === 'curve' ? P : INK.got, { w: 2, head: 8 }) + `<g transform="translate(${TX} ${TY}) rotate(${NOSE})"><path d="M0-25C7-15 7 6 5 21Q0 24-5 21C-7 6-7-15 0-25Z" fill="#f2ead8" stroke="#223"/></g>`;
  if (is('curve')) o += line(`M${n1(TX)} ${n1(TY)}L${mc.map(n1).join(' ')}`, ink('curve', INK.ref), 1.6, dash) + text((TX + mc[0]) / 2 - 12, (TY + mc[1]) / 2 + 9, 'R', b(ink('curve', INK.ref), { size: 15, anchor: 'middle' }));
  if (is('pull')) { const q = from(NOSE + 90, 40); o += arrow(TX, TY, ...q, ink('pull', INK.more), { w: 3.6, head: 10 }) + (all ? '' : text(q[0] + 9, q[1] + 6, 'a', b(P, { size: 15 }))); }
  if (is('line')) { const to = all ? NOSE : LINE.angle * D, q = from(to, 74); o += line(`M${TX} ${TY}V${TY - 72}`, INK.line, 1.2, dash) + (all ? '' : arrow(TX, TY, ...q, P, { w: 3.6, head: 10 })) + arc(TX, TY, 58, 0, to - 2, ink('line', INK.ask), { w: 3.2 }) + text(...from(to / 2, 68), 'ψ', b(ink('line', INK.ask), { size: 15, anchor: 'middle' })); }
  return o;
}
const words = { fan: 'water push angle from the face normal', poles: 'his lean out of the face, about his way on the wave', pull: 'an arrow to the side, how hard he is pushed', line: 'a way across the wave', curve: 'the turn due to the rail alone', press: 'his weight out over the rail' };
// on: what is drawn in the colour of the thumb; eq: from the thumb to the edge; same: what stays when the thumb stays
const HOW = {
  bite: { on: 'fan', eq: ['E = p dot E_max'], same: 'At Expert with the ordinary pad, half the active travel asks for half the maximum angle. The hill setting can reduce it. Got measures the angle of the water push across the face, which can differ from board roll.' },
  accel: { on: 'pull', eq: ['frac{ a }{ g } = s dot L ~tan E_h', 'E = atan ( s ~tan E_h )'], same: 'Force asks for a share of the available sideways push along s_y, to the right of the nose in the wave face. A dot shows what the water and feet can hold now. The full line uses the edge angle E_h smoothed over 150 ms. Both use the normal load felt over 100 ms, with a 0.1 g minimum. The pale normal arrow and the sideways push marked got use the quicker 20 ms water reading. Gravity along the face can still turn the board with no thumb.' },
  tilt: { on: 'poles', eq: ['phi_L = s ( p ) phi_0', 'tan ~E = tan ~φ_L dot k', 'k = sqrt{ frac{ cos^2 ~χ + 0.04 }{ 1.04 } }'], same: `Full travel asks for ${Math.round(TILT * D)}° of lean before limits. χ measures the nose against the estimated track relative to the wave. At a right angle the factor k still leaves about a fifth of the request. Got converts the water push back to a lean angle. Compare it with Lean from pressure to rider to see how his body moved.` },
  curve: { on: 'curve', eq: ['frac{ 1 }{ R } = frac{ s }{ R_min }', 'E = atan frac{ v^2 }{ g R L }'], same: 'The faster he goes, the more edge he asks for. Fixed Curve counts load between 0.6 and 2.5 g. Got pairs each sideways push with its own contact speed, floored at 3 m/s, then smooths the result over 20 ms. It estimates the rail’s part of the turn. Gravity and slip also change his path.' },
  press: { on: 'press', eq: [`d = p dot ${Math.round(100 * PRESS.reach)} ~cm`, 'E = atan frac{ d }{ l }'], same: 'At Expert the thumb sets a reach d. A shorter leg length l asks for more edge, down to a 40 cm floor. Water equivalent converts the displayed 20 ms push into reach at that reference length. Body measures across the followed face from the moving stance to rider mass. Foot pressure is separate.' },
  line: { on: 'line', eq: [], same: `Measure nose heading from downhill on the face, biased a little toward shore. Your thumb moves the target from a drifting reference toward ${Math.round(LINE.angle * D)}° on your side. From 30° right, half the active travel left targets about ${Math.round((LINE.angle * D - 30) / 2)}° left. The dashed estimate looks ${LINE.sees} s ahead using the sideways water push and gravity across the face. Compare it with the target. Even a target left of zero can lie to the right of the nose. Line can ease the rail to zero but never asks for the rail opposite your thumb.` }
};
const SAY = { 'law.circle': 'the full-thumb radius, fixed in standard Curve and variable in trial B', 'law.speed': 'board speed through the water', 'law.load': 'how hard the water pushes outward from the face', 'law.way': 'how far the board points off his way on the wave', 'law.head': 'where his nose points', 'law.soon': `its estimated heading in ${LINE.sees} s`, 'law.free': 'the drifting reference heading', 'law.high': 'reference leg length in Press', 'law.most': 'how much edge holds now', 'law.holds': 'how much edge holds, smoothed over 150 ms' }, list = a => a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a.at(-1)}` : a[0];
const reads = id => { const r = viewOf(id).reads.filter(q => q[0] !== 'law.most') /* the most is a number here and is not looked up */.map(q => SAY[q[0]] || q[1]); return `<b>Reads</b> ${r.length ? list(['the thumb', ...r]) : 'the thumb alone'}.`; };
// What stands between the wish and what comes of it, in the order of acts.js, which is the list of the live view too: a new one there has no line here until somebody writes it (tests/controls-report.test.mjs)
const deg = v => `${Math.round(v * D)}°`, ACT = {
  holds: ['An end in orange, “holds”', 'An estimate of how much edge the water and feet can hold. You can ask for more.'],
  cap: [`An orange end at ${deg(MOST_EDGE)}`, 'A bigger raw request stops here before the steering blend and hill limit.'],
  helped: ['An orange line, “without help”', 'Only in experiments with a balance limit. This shows the request before the limit. There is no automatic limit at takeoff.'],
  grip: ['Both rails, from green to orange, “grip”', 'How much water each rail has for the edge he wants. On a steep face the hill pulls the board toward its lower rail and takes the water away there. A slow board cannot come round as tight as he leans, and that takes from both. Only while “Edge as speed and hill allow” is on.'],
  waits: ['A rail in outline that fills, an arrow on the water, and “given”', 'The hill across the board still pulls it toward the rail you want, or the board is too slow to turn so tight. His feet are given only this much of your wish, more as the hill lets go or he gets faster. The orange from asked to given is what it holds back; it is drawn from one degree on. Only while “Edge as speed and hill allow” is on.'],
  light: ['The weight at his feet goes orange', 'Light on the board, as at the lip: the rail finds little hold. Standard Curve takes more edge for the same thumb. Trial B limits the extra lean at light load.'],
  pressed: ['The weight at his feet goes green, “pressed”', 'Pressed hard into the water, as at the bottom of a turn. Curve takes less edge for the same thumb.'],
  slow: ['Lean’s zero pole goes orange', 'As he slows relative to the wave, Lean relies more on the nose to estimate his track.'],
  low: ['An orange bar across the Press post', `Press uses a reference leg length of at least ${Math.round(100 * PRESS.low)} cm.`],
  feels: ['A grey line through his feet, “water now”', 'How the water lies across the board at this moment, and thin beside it the slope as he feels it, late: over 1.5 m of his way. His aim and every edge count from what he feels, so the filled gap is what he does not know yet.'],
  late: ['A light blue mark, “goes for”', 'Watch the moving aim follow the limited request. In Line the compass shows nose headings and the small fan shows edge.'],
  aside: ['Green lines on the deck', 'He has stepped toward a rail, to press further out.'],
  hips: ['A green arrow at his hips', 'He throws them against his fall, and gives that back after it.'],
  slope: ['A grey arc and a gold arc near centre', 'Grey estimates how fast gravity turns him down the face. Gold follows his turn over ground.'],
  folds: ['A green arrow at his chest, forward or back', 'He folds at the hips against a fall over nose or tail.'],
  walks: ['A green arrow along the deck', 'Your thumb has sent his weight forward or back. Drawn twice as long.'],
  catch: ['A green dot on the deck and an arrow from it', 'The dot: where a steady turn wants the pressure of his feet. The arrow: where he presses to catch himself, drawn three times as long.'],
  skids: ['Orange strokes beside his feet', 'His feet slide on the deck: they hold no more than their grip.'],
  braces: ['A bar beside his legs, “legs brace”', 'He sees a bump coming and puts more or less push into his legs for it, in percent of his weight.'],
  strokes: ['A green arrow up or down behind his legs', 'His legs stretch or fold.'],
  turns: ['A green line through his shoulders', 'They are turned against the board by so much. The thin line lies straight across his way.'],
  runs: ['A green bar along the low rail, “rail dry”', 'At speed the water stays off the deck. As he slows it closes over the low rail: the bar is as long as what is still dry. It is pale before that, while he slows down to it.'],
  nose: ['A thin line under the tip of the board, “nose”', 'How high the tip stands over the water, as long as it is. It turns orange from 6 cm down. It says how it is now: most falls over the nose come without it.'],
  steps: ['Two green arrows along the deck', 'His feet step to where this speed and your thumb want them.'],
  stalls: ['Foil: its wing under water goes orange, “foil stalls”', 'Too slow or too steep. The water leaves the top of it and it lifts less.'],
  airs: ['Foil: the same, “air on the foil”', 'It came too near the surface and drew air down.'],
  pumps: ['Foil: a green arrow up and down at his legs', 'He pumps with his legs. His balance lets the board heave meanwhile.'],
  beats: ['Wing: a green arrow through the wing, both ways', 'Quick pulls and eases of the thumb: he pumps with the whole wing.'],
  lets: ['Wing: a fan of orange at the wing, “lets it out”', 'It pulls harder than his hands will hold. From 300 N on he lets it out, at 500 N by 46°.'],
  gives: ['Wing: a green arrow across the board, “goes with the water”', 'The way the water under him runs, and how fast. He lets the board go with it, and does not lean against it.'],
  hand: ['A green arrow back from his chest, “hand”', 'His trailing hand is in the wall and brakes him.'],
  reach: ['The rail on that side lights up orange', 'His feet should press further out than they can reach.'],
  slips: ['Orange strokes away from the rail', 'His lean is near or beyond the estimated steady limit.'],
  balance: ['An orange ring around his feet', 'The ring fills as he strains to balance. A separate check decides when he falls.']
};
export const lawActs = () => ACTS.map(q => { const [see, what] = ACT[q.id] || []; return see ? [q.id, q.water ? `In “Board”: ${see[0].toLowerCase()}${see.slice(1)}` : see, what] : [q.id]; }); // what no law and no balance of his works with is not in the picture of the law
const acts = () => `<div class="wide"><p class="cap"><b>Between your wish and what comes of it</b> Each is seen in the ride only while it acts, the strongest most.</p><div class="tab"><table><thead><tr><th>What you see</th><th>What acts</th></tr></thead><tbody>${lawActs().map(q => `<tr><td><b>${q[1]}</b></td><td>${q[2]}</td></tr>`).join('')}</tbody></table></div><p class="cap">A small dead zone surrounds the centre of the pad. His legs can give way under too much load.</p></div>`;
export const lawFrame = () => svg(340, H, frame('', true), 'The same moment from behind and from above, with the edge E, the lean, the push to the side a, the reach d, the radius R and the line across the wave');
// Behind the boat: which laws are left there is asked of the input itself
const boat = () => { const stays = LAWS.filter(l => boatLaw(l.id) === l.id), out = LAWS.filter(l => boatLaw(l.id) !== l.id), all = q => q.map(l => l.name).join(', ').replace(/, ([^,]*)$/, ' and $1'); return `<article class="card wide" id="r-law-boat"><h3>Behind the boat</h3><p>The rope pulls him towards the boat while he is on it. You steer by the law you chose: ${all(stays)} work there as in the sea.</p><p>${all(out)} are not offered there. Both go by the way the waves come in from the sea, and the wave of a boat has none: it runs along with the boat. If you had chosen one of them, he rides by ${LAWS.find(l => l.id === boatLaw(out[0].id)).name}, and the button says so.</p><p>Steer to stay in the pocket. Letting go of the rope releases the pull immediately.</p></article>`; };
// 17's setting: the edge a rail is given. Drawn by the function of the ride itself, for a board whose bottom meets the water at TRIM degrees
const TRIM = 8, FAST = 12, given = () => { const at = [0, 10, 20, 30, 40], row = (name, ink, f) => `<tr><th style="color:${ink}">${name}</th>${at.map(s => `<td>${Math.round(f(s))}°</td>`).join('')}</tr>`, one = e => row('asked', INK.ask, () => e) + row('given', INK.got, s => givenOf(e / D, hauls(s / D, FAST), TRIM / D) * D); return `<div class="tab"><table><thead><tr><th>Falls to the low rail</th>${at.map(s => `<th>${s}°</th>`).join('')}</tr></thead><tbody>${one(37)}${one(15)}</tbody></table></div>`; }; /* asked and given side by side: a full thumb and a small one */ const rail = () => { const X = s => 60 + (s + 20) * 3.4, Y = e => 146 - e * 2.2; let o = line(`M${X(-20)} ${Y(0)}H${X(50)}`, INK.line, 1.2) + line(`M${X(0)} ${Y(0)}V${Y(58)}`, INK.line, 1, dash) + text(X(0), 14, 'level across', { ...small, anchor: 'middle' }) + text(X(50), 180, 'falls to the rail that is down', { ...small, anchor: 'end' });
  for (const e of [15, 26, 37]) { o += line(`M${X(-20)} ${Y(e)}H${X(50)}`, INK.ask, 1.4, dash) + text(X(-20) - 6, Y(e) + 4, `${e}°`, b(INK.ask, { anchor: 'end' })) + line('M' + Array.from({ length: 71 }, (_, i) => { const s = i - 20; return `${n1(X(s))} ${n1(Y(givenOf(e / D, hauls(s / D, FAST), TRIM / D) * D))}`; }).join('L'), INK.got, 2.6); } for (const s of [0, 20, 40]) o += text(X(s), 162, s ? `${s}°` : '0', { ...small, anchor: 'middle' });
  return `<article class="card wide" id="r-law-rail"><h3>Edge as speed and hill allow</h3>
    <p class="says">This setting starts ${HILL ? 'on' : 'off'}. Try the same turn toward the low rail with it on and off. The steeper the drop across the board, the more edge it can hold back.</p>
    ${svg(340, 188, o, 'How the slope across the board changes three rail requests')}${given()}
    <p>Blue is the rail request E. Gold is what gets through, E<sub>g</sub>. The curves and table isolate the slope at ${FAST} m/s with the bottom meeting the water at ${TRIM}°. In a ride, a longer board or a lower speed can also limit how tightly he can turn.</p>
    <p>In 3D the orange segment shows what the hill holds back. “Given” marks the result. The arrow follows the downhill pull. The rail warning and the chatter tell you about strain. They change no forces.</p>
    <p>These equations approximate a turn toward the low rail. Use positive angles. β estimates how far the slope turns him in ${SOON} s. θ is the drop across the board and τ the angle the bottom meets the water. Here L is board length. The curves above leave out the length term κ. The game smooths small angles and low speeds.</p>
    ${eq(`frac{ 1 }{ tan E_g } ≈ sqrt{ frac{ 1 }{ tan^2 E } + κ^2 } + ${FIRM} frac{ β }{ τ }`)}
    ${eq(`κ ≈ ${ROUND} frac{ g ~L }{ v^2 }`)}${eq(`β ≈ ${SOON} ~s dot frac{ g ~sin ~θ }{ v }`)}
  </article>`;
};
const trialCircle = '<p><b>Curve B · Rider speed.</b> Switch under Steering, including while paused. Selecting B starts a fresh filter on the next input. The table uses fixed Curve. In B the two bars measure rider speed in the face relative to the fluid under the board (0.1 m drawn per m/s). The upper dashed full-thumb arc uses current speed. The pale arc uses speed u filtered over 0.30 s. Without contact it holds the last radius, using board speed before first contact. Full radius in metres is 10.5 (√(1 + u²) / 7)<sup>1.5</sup>, with u in m/s. Under light load B limits the extra lean. The two load dots show measured load and the value used for steering. For load L in g the request uses (1 + L + √((1 − L)² + 0.01)) / 2 instead of the fixed clamp. Board speed still converts curvature to edge. These arcs show the rail contribution alone.</p>';
export const lawCards = () => LAWS.map(l => { const q = HOW[l.id]; return `<article class="card law" id="r-law-${l.id}"><h3>${l.name}</h3><p class="says">${l.says}</p>${svg(340, H, frame(q?.on), `${l.name}: ${q ? words[q.on] : l.says}`)}${q ? q.eq.map(e => eq(e)).join('') : ''}<p>${q?.same || ''}</p>${l.id === 'curve' ? trialCircle : ''}<p class="reads">${reads(l.id)}</p></article>`; }).join('') + rail() + boat() + acts();
// A half thumb, Expert, held still: what each law makes of it at once, in a few places. th: the lean of a flat board there; face: how steep, off: the nose off straight in, rad
const PLACES = [['Flat, 6 m/s', { U: 6 }], ['Flat, 12 m/s', { U: 12 }], [`Along a ${20}° face, 12 m/s`, { U: 12, hill: 20 / D, off: 1.3 }]], HALF = 0.5;
const asked = (l, { U, hill = 0, off = 0 }) => { const c = { a: HALF, side: 1, U, h: 1 / 240, head: off, nose: off, most: MOST, other: MOST, helped: 0, carries: 9, free: off, holds: MOST, edge: 0, load: 1, way: 0, clear: 1, circle: TIGHT, path: 0, want: 0, k: { ell: 0.85, U }, I: {} }, E = l.law(c), a = Math.tan(E) - Math.sin(hill) * Math.sin(off); return { E, a, R: U * U / G / Math.abs(a) }; };
export const lawTable = () => [['Half active travel', ...PLACES.map(p => p[0])], ...LAWS.map(l => [l.name, ...PLACES.map(p => { const q = asked(l, p[1]); return `<b>${Math.round(q.E * D)}°</b> ${Math.abs(q.a) < .06 ? 'nearly straight' : `${q.R < 10 ? q.R.toFixed(1) : Math.round(q.R)} m${q.a < 0 ? ', down' : ''}`}`; })])];
export const lawSigns = () => [
  ['p', '−1 to 1', 'active travel, + to his right', 'pad'],
  ['s ( p )', '−1 to 1', `${SHAPE[0]} p + ${SHAPE[1]} p³ gives finer control near centre in Force, Lean and Curve`, 'pad'],
  ['E', 'rad', 'water push angle from the outward normal (−s_z) toward P, about the projected nose (s_x)', 'face'],
  ['E_max', 'rad', `${MOST} (${Math.round(MOST * D)}°) at full travel in Bite`, 'face'],
  ['E_h', 'rad', 'estimated edge the water and feet can hold, smoothed over 150 ms', 'face'],
  ['φ_0', 'rad', `${TILT} (${Math.round(TILT * D)}°), a full thumb in Lean`, 'face'],
  ['R_min', 'm', `${AROUND} s times wave speed, at least ${TIGHT} m, for full travel in standard Curve`, 'face'],
  ['θ', 'rad', 'face tilt across the nose, negative where the water rises on his right', 'face'],
  ['χ', 'rad', 'how far his nose points off his way against the wave', 'face'],
  ['φ', 'rad', 'lean from vertical in the picture, where rider and push line up', 'world'],
  ['φ_L', 'rad', 'Lean requests an angle from the face normal about his track relative to the wave', 'face'],
  ['a / g', '', 'sideways push of the rail in g', 'face'],
  ['L', '', 'water push along −s_z in g', 'face'],
  ['v', 'm/s', 'board speed through the water', 'water'],
  ['R', 'm', 'signed radius due to the rail alone', 'face'],
  ['d, l', 'm', 'requested reach and reference leg length', 'face'],
  ['ψ', 'rad', 'nose heading from downhill with a slight bias toward shore', 'face']
];
