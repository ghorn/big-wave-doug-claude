// What "How the controls work" says (controls-report.js): twelve parts, each one picture first, then at most three lines, the equations and what every sign in them means.
//   PARTS     { id, name, draw(), say: [lines], eq: [], signs: [[sign, unit, what, frame]], table: [head, ...rows], also(): more pictures, at the end }
//   LOOP      part 1 as blocks and arrows; a block opens the part of the same id
// Every number comes from the code that rides or from a recorded ride (report-rides.js, by tools/controls-rides.mjs). Nothing here is typed from a result.
import { INK, eq, svg, text, arrow, line, arc, plot } from './report-draw.js'; import { stack, man, side, camera, vec, poly, ray, ground, n1, D } from './report-pics.js'; import { RODE } from './report-rides.js'; import { lawCards, lawFrame, lawTable, lawSigns } from './report-laws.js';
import { VEER } from '../ride/prone.js';
import { TUNED } from '../ride/rider.js'; import { MOST, TIGHT } from '../ride/laws.js'; import { Ride, RATE, WATER } from '../ride/index.js'; import { LEVEL } from '../ride/reflex.js'; import { smooth, clamp } from '../ride/math.js'; import { curve, DEAD, LIFT, plain } from '../input/touch.js'; import { STEP } from './game.js'; import { ropeDraw } from './report-rope.js'; import { CARDS_F, CHAIN_F } from './report-foil.js';
const { ANSWER, LAG, EDGE, STRIDE, SHUFFLE, SIDLE, MUSCLE } = TUNED, small = { size: 11, ink: INK.dim }, deg = v => `${Math.round(v * D)}°`, cm = v => Math.round(100 * v), b = (ink, o = {}) => ({ ink, bold: true, ...o });
const body = gear => new Ride({ kind: 'surf', gear, ocean: LEVEL, trained: false }), S = body('short'), LONG = body('longboard'); // as they are built for a ride: reach, places, masses
const start=r=>
  'wave '+r.wave+(r.paddle?' · paddle start':' · after tow');
const WAVE='Sunset, shortboard · '+start(RODE.lean);
const sampled='One thumb · '+RODE.assist+' · '+RODE.law+' · hill '+(RODE.hill?'on':'off')+' · '+RODE.input+' · Stock · Lead · Auto · Press first off';
const cmd = curve(RODE.free.thumb), travel = plain(cmd);


export const LOOP = { size: [340, 552], blocks: [
  { id: 'you', name: 'Your thumb', sub: 'p, −1 to 1', at: [96, 6, 148, 40], ink: 'in', card: 'edge' }, { id: 'edge', name: 'Edge law', sub: 'one of the laws in 4', at: [96, 74, 148, 40], ink: 'ask' }, { id: 'judge', name: 'The hill', sub: 'gives as it allows', at: [96, 150, 148, 40], ink: 'less' }, { id: 'lean', name: 'Moving aim', sub: 'eased edge angle', at: [96, 226, 148, 40], ink: 'ref' }, { id: 'feet', name: 'Feet and hips', sub: `press, ${1000 * LAG} ms lag`, at: [96, 294, 148, 40], ink: 'got', card: 'act' },
  { id: 'board', name: 'Board and body', sub: 'roll, lean', at: [96, 362, 148, 40], ink: 'got', card: 'frames' }, { id: 'water', name: 'Water on rail and fins', sub: 'forces', at: [96, 430, 148, 40], ink: 'got', card: 'lean' }, { id: 'path', name: 'Path bends', sub: 'what the ride does', at: [96, 498, 148, 40], ink: 'got', card: 'lean' },
  { id: 'feels', name: 'He feels', sub: `${RATE}/s`, at: [272, 294, 62, 40], ink: 'more', tight: true, card: 'balance' }, { id: 'fore', name: 'Weight', sub: 'x_f', at: [20, 294, 54, 40], ink: 'got', tight: true, card: 'fore' }],
  lines: [[[170, 46], [170, 74], 'in', `p, ${Math.round(1 / STEP)}/s`], [[170, 114], [170, 150], 'ask', 'E, rad', { lab: [145, 137] }], [[170, 190], [170, 226], 'ask', 'E given', { lab: [143, 212] }], [[170, 266], [170, 294], 'ref', `E_aim, ${RATE}/s`], [[170, 334], [170, 362], 'got', 'y_p, m;  M_h, N m'], [[142, 402], [142, 430], 'got', 'ρ, ψ, v'], [[198, 430], [198, 402], 'got', 'F, N'], [[170, 470], [170, 498], 'got', 'a, m/s²'],
    [[244, 382], [303, 382], [303, 334], 'more', 'φ, ρ, rates', { lab: [317, 366], turn: -90 }], [[272, 314], [244, 314], 'more'], [[303, 294], [303, 94], [244, 94], 'more', 'θ, slope across the nose', { lab: [317, 194], turn: -90 }], [[96, 518], [6, 518], [6, 26], [96, 26], 'line', 'watch the turn and adjust', { lab: [20, 424], turn: -90 }], [[96, 36], [47, 36], [47, 294], 'in', 'p_y', { lab: [61, 200] }], [[74, 314], [96, 314], 'got']] };

// Him to scale, from behind and from the side, with all that he can do
function actors() {
  const k = 74, y = 168, xb = 76, xs = 236, w = S.gear.board.beam, l = S.gear.board.length, dk = S.gear.board.thick * k; let o = ground(340, 392);
  o += text(xb, 18, 'from behind', { ...small, anchor: 'middle' }) + text(xs, 18, 'from the side, nose right', { ...small, anchor: 'middle' });
  o += `<path d="M${xb - w * k / 2} ${y}h${w * k}l-5 ${dk}h${-w * k + 10}Z" fill="#f2ead8"/>` + man(xb, y, k, 0, INK.word) + `<path d="M${xs - l * k / 2} ${y - 4}Q${xs} ${y + 1} ${xs + l * k / 2} ${y - 9}Q${xs + 20} ${y + 6} ${xs - l * k / 2} ${y + dk}Z" fill="#f2ead8"/>`; const at = xs + S.footBase * k; o += side(at, y - 2, k, INK.word);
  o += arrow(xb - S.side * k, y + 22, xb + S.side * k, y + 22, INK.got, { both: true, head: 6 }) + text(xb, y + 38, `y_p  ±${cm(S.side)} cm`, b(INK.got, { size: 12, anchor: 'middle' })) + arrow(at - S.reach * k, y + 22, at + S.reach * k, y + 22, INK.got, { both: true, head: 6 }) + text(at, y + 38, `x_p  ±${cm(S.reach)} cm`, b(INK.got, { size: 12, anchor: 'middle' }));
  o += arc(xb, y - .8 * k, .93 * k, -34, 34, INK.less, { w: 2.6 }) + text(xb + 46, y - 1.42 * k, `M_h`, b(INK.less, { size: 13 })) + arrow(xb + 46, y - 8, xb + 46, y - 50, INK.ask, { w: 3 }) + text(xb + 52, y - 30, 'N', b(INK.ask, { size: 13 })) + arc(at, y - .8 * k, .93 * k, -24, 40, INK.less, { w: 2.6 }) + text(at + 52, y - 1.38 * k, 'M_f', b(INK.less, { size: 13 }));
  // the deck from above, larger: where the pressure can go
  const q = 158, X = v => 172 + v * q, Y = v => 312 + v * q, F = S.footBase; let d = ''; for (const [s, from] of [[-1, 0], [1, 1]]) for (let i = 0; i <= 40; i++) { const t = (from ? 40 - i : i) / 40, x = -l / 2 + l * t, h = w / 2 * Math.min(1, .42 + .58 * smooth(0, .4, t)) * (t > .5 ? Math.max(0, 1 - ((t - .5) / .5) ** 2.4) ** .75 : 1); d += `${d ? 'L' : 'M'}${n1(X(x))} ${n1(Y(s * h))}`; }
  o += `<path d="${d}Z" fill="#f2ead8" opacity=".92"/>` + `<rect x="${n1(X(F - S.reach))}" y="${n1(Y(-S.side))}" width="${n1(2 * S.reach * q)}" height="${n1(2 * S.side * q)}" rx="5" fill="${INK.got}" fill-opacity=".35" stroke="${INK.got}" stroke-width="2"/>` + [-.3, .3].map(v => `<ellipse cx="${n1(X(F + v))}" cy="${n1(Y(0))}" rx="8" ry="${n1(.135 * q)}" fill="none" stroke="#4b3a12" stroke-width="1.6"/>`).join('') + `<circle cx="${n1(X(F))}" cy="${n1(Y(0))}" r="4" fill="#4b3a12"/>`;
  const slip = Math.max(0, w / 2 - SIDLE.rail - S.side); o += text(12, 240, 'from above, the pressure box moves with his feet', small) + arrow(X(F), Y(S.side) + 1, X(F), Y(S.side + slip) + 10, INK.in, { w: 2.2, head: 6 }) + text(12, 384, `feet step ${cm(slip)} cm, ${SHUFFLE.most} m/s`, { size: 11.5, ink: INK.in }) + text(328, 384, `${l} m × ${cm(w)} cm`, { ...small, anchor: 'end' }); return svg(340, 392, o, 'Him to scale from behind, from the side, and the deck from above with the box in which his pressure can lie');
}
const top = MUSCLE.strength, ACT = () => [['What he moves', 'At most', 'How quick', 'What it moves'],
  ['y_p  pressure across', `±${cm(S.side)} cm, then the feet step`, `lag ${1000 * LAG} ms`, 'rolls the board, tips him: the lean'], ['x_p  pressure along', `±${cm(S.reach)} cm`, `lag ${1000 * LAG} ms`, 'pitch, wetted length, drag'], ['x_f  weight, by the thumb', `${cm(STRIDE.short)} cm short, ${cm(STRIDE.long)} cm long board`, `${STRIDE.lag} s, feet ${SHUFFLE.most} m/s`, 'shifts his target along the deck'],
  ['M_h  hips, sideways', `±${100 * MUSCLE.BEND} N m`, `at once, until his trunk (${MUSCLE.TRUNK} kg m²) is bent`, 'a quick catch: board one way, trunk the other'], ['M_f  hips, fore and aft', `±${100 * MUSCLE.FOLD} N m`, 'the same', 'pitch'], ['M_t  twist of the trunk', `±${MUSCLE.SERVO[3]} N m`, `J ${MUSCLE.SERVO[0]} kg m²`, 'nose a little left or right'], ['N  push of the legs', `${top(.55).toFixed(1)} to ${top(.82).toFixed(1)} × weight, bent to long`, `spring ${MUSCLE.STIFF} Hz, damping ${MUSCLE.DAMP}`, 'takes the bumps']];

// All five frames in one place, on a face of 40 degrees, seen from behind him, a little from his left
function frames() {
  const s = 40 / D, k = 92, cam = [-52, 48], p = camera(...cam, k, 160, 262), w = camera(...cam, k, 74, 92), n = [Math.sin(s), Math.cos(s), 0], on = a => vec.unit([Math.cos(a), -Math.cos(a) * Math.tan(s), Math.sin(a)]), path = on(88 / D), nose = on(72 / D), deck = vec.turn(n, nose, 18 / D), rail = vec.cross(nose, deck), O = [0, 0, 0], at = (a, l, from = O) => vec.add(from, a, l), down = [Math.cos(s), -Math.sin(s), 0], z = [0, 0, 1], q = (u, v) => p(vec.add(at(down, u), z, v)), C = FRAME_INK; let o = ground(340, 372);
  o += poly([q(-1.2, -.9), q(-1.2, 1.9), q(1.5, 1.9), q(1.5, -.9)], INK.sea); for (let i = -1; i <= 1.5; i += .5) o += line(`M${q(i, -.9).join(' ')}L${q(i, 1.9).join(' ')}`, '#2f7a93', 1); for (let i = -.5; i < 1.9; i += .5) o += line(`M${q(-1.2, i).join(' ')}L${q(1.5, i).join(' ')}`, '#2f7a93', 1);
  const hull = []; for (let i = 0; i < 28; i++) { const a = i / 28 * 2 * Math.PI, c = Math.cos(a); hull.push(p(vec.add(at(nose, .93 * c), rail, .25 * Math.sin(a) * (c > 0 ? 1 - .35 * c : 1)))); } o += poly(hull, '#f2ead8', 'stroke="#223" stroke-width="1"');
  const edge = 23, u = vec.turn(n, nose, edge / D) /* about his nose, from square to the water: so he feels it */, hip = at(u, .8), W = q => q.join(' '); o += line(`M${W(p(at(nose, -.3)))}L${W(p(hip))}L${W(p(at(nose, .3)))}M${W(p(hip))}L${W(p(at(u, 1.3)))}`, INK.word, 7, 'stroke-linecap="round" stroke-linejoin="round" opacity=".4"') + `<circle cx="${p(at(u, 1.48))[0]}" cy="${p(at(u, 1.48))[1]}" r="11" fill="${INK.word}" opacity=".4"/>`;
  const lab = (P, s, ink, dx, dy, anchor) => text(P[0] + dx, P[1] + dy, s, b(ink, { size: 13, anchor })), axis = (a, l, s, ink, dx = 6, dy = 4, anchor = 'start', cam = p) => ray(cam, O, at(a, l), ink) + lab(cam(at(a, l)), s, ink, dx, dy, anchor), sweep = (a, c, l, ink, s, dx, dy) => { let d = ''; for (let i = 0; i <= 10; i++) { const v = vec.unit(a.map((x, j) => x + (c[j] - x) * i / 10)); d += `${i ? 'L' : 'M'}${W(p(at(v, l)))}`; } const m = p(at(vec.unit(a.map((x, j) => x + c[j])), l)); return line(d, ink, 2) + text(m[0] + dx, m[1] + dy, s, b(ink, { size: 15, anchor: 'middle' })); };
  o += axis([1, 0, 0], .5, 'x, shore', C.W, 2, -8, 'middle', w) + axis([0, 1, 0], .5, 'y, up', C.W, 4, -15, 'start', w) + axis(z, .5, 'z, right', C.W, 6, 2, 'start', w);
  o += line(`M${W(p(O))}L${W(p([0, 1, 0]))}`, INK.word, 1.3, 'stroke-dasharray="3 4"') + line(`M${W(p(O))}L${W(p(at(n, 1.75)))}`, C.F, 1.6) + axis(path, 1.75, 'v', C.P, -4, -8, 'end') + axis(vec.unit([-path[2], 0, path[0]]), .8, 'a', C.P, 5, 12) + axis(nose, 1.25, 'b_x = s_x', C.B, 10, 12, 'start') + axis(rail, .62, 'b_y', C.B, 2, 14) + axis(vec.cross(nose, n), 1.05, 's_y', C.F, 4, 4) + axis(deck, .6, '−b_z', C.B, -10, 12, 'end') + axis(n, 1.05, '−s_z', C.F, -6, 0, 'end') + axis(u, 1.95, 'he', C.R, 7, 4) + sweep(n, u, 1.62, C.R, 'φ−θ', 2, -9) + sweep([0, 1, 0], n, .92, C.F, deg(s), -2, -8);
  return svg(340, 372, o, 'The five frames in one drawing, seen from behind him: the world with x to the shore, y up and z to the right; the board nose lies along the face here, the right rail banks below the face, the two upward arrows oppose board down and surface down, and the path and rider lean have their own directions');
}
const FRAME_INK = { W: '#e8efee', F: '#5fd0e6', P: INK.more, B: INK.got, R: INK.ask }, dot = (c, s) => `<i style="background:${c}"></i>${s}`;
const FRAMES = () => [
  ['Frame', 'Axes, what is +', 'Told in it'],
  [dot(FRAME_INK.W, 'World'), 'x toward shore, y up, z right when facing shore', 'Heading ψ in Let go runs from x toward z. Zero points to shore.'],
  [dot(FRAME_INK.F, 'Wave face'), `s_x follows the nose projected onto the face. s_y points right in the face. s_z points into the water, normal to the face followed over ${EDGE.long} m.`, 'Edge E runs from −s_z toward P about s_x. P estimates the water push on the hull. Amber follows it over 20 ms, blue over 100 ms.'],
  [dot(FRAME_INK.P, 'Path'), 'Rider travel over ground seen from above, + to his right', 'Turn rate ω is sideways acceleration divided by speed.'],
  [dot(FRAME_INK.B, 'Board'), 'b_x forward along the hull, b_y out the right rail, b_z down through the bottom. The axes turn with the board.', 'Read pressure x_p forward and y_p right from a fixed deck mark. The feet can move around it.'],
  [dot(FRAME_INK.R, 'Rider'), 'In the wave plots, from foot pressure to rider mass', 'Measure from −s_z about s_x. Add face tilt θ across the nose to get rider lean φ. The torso can bend separately.']
];

const A = RODE.lean, LINES = { lean: { name: 'Lean φ', unit: '°', y: [-20, 40], ticks: [-20, 0, 20, 40], lines: [['lean.ask', INK.ask, 'rail'], ['lean.ref', INK.ref, 'face', 2], ['lean.got', INK.got, 'rider']], h: 92 } };
const leaning = () => stack(A, [
  { name: 'Thumb', unit: 'pad radius, %', y: [0, 100], ticks: [0, 100], h: 30, lines: [['thumb.in', INK.in, '']] },
  LINES.lean,
  { name: 'Feet press y_p', unit: 'cm, right +', y: [-35, 40], ticks: [-30, 0, 40], band: ['across.lo', 'across.hi'], lines: [['across.ask', INK.ask, 'asked', 1.6], ['across.got', INK.got, 'got']] },
  { name: 'Deck tilt', unit: '°, right rail down +', y: [-30, 40], ticks: [-30, 0, 40], lines: [['roll.got', INK.got, '']], h: 62 },
  { name: 'Ground turn ω', unit: '°/s, R +', y: [-20, 60], ticks: [-20, 0, 30, 60], lines: [['turn.ask', INK.ask, 'estimate'], ['turn.got', INK.got, 'rider']], h: 80 }
], { to: 1.4, press: 'pad step', words: 'A recorded turn. The right rail rises before it drops.' });
const least = id => Math.min(...A.sig[id].slice(Math.round(-A.from * A.hz), Math.round((.8 - A.from) * A.hz)));
const when = () => { const i = A.sig['turn.got'].findIndex((v, i) => i >= Math.round(-A.from * A.hz) && v > 5); return i < 0 ? 'The turn stays below 5°/s to the right.' : `The first reading above 5°/s to the right comes at ${(A.from + i / A.hz).toFixed(2)} s.`; };

const judged = () => { const q = RODE.judge.expert; return `<p class="cap">${WAVE}, ${100 * q.thumb}% of pad radius held right${q.end ? ` · ride ends at ${q.end.at.toFixed(1)} s` : ''} · ${sampled}</p>` + stack(q, [{ ...LINES.lean, y: [-30, 60], ticks: [-30, 0, 30, 60] }, { name: 'Estimated strain', unit: '%', y: [0, 150], ticks: [0, 100], h: 56, lines: [['used.got', INK.got, 'lean'], ['used.more', INK.more, 'balance']] }], { to: 2.6, press: 'pad step' }); };

// Balance: the roots of the motion across, with his feedback and without; right of the line it grows by itself
const ROOTS = RODE.roots.find(r => r.U === 10), SHADES = ['#7fb6f5', INK.ask, '#1f5fae'];
function roots() {
  const X = v => 252 + v * 9.6, Y = v => 104 - v * 5.6, H = 214, cross = (x, y, ink) => line(`M${n1(x - 5)} ${n1(y - 5)}l10 10m0-10l-10 10`, ink, 2.6), ring = (x, y, ink) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="5.5" fill="none" stroke="${ink}" stroke-width="2.6"/>`; let o = ground(340, H) + `<rect x="${X(0)}" y="8" width="${332 - X(0)}" height="${H - 34}" fill="${INK.less}" opacity=".16"/>` + line(`M8 ${Y(0)}H332M${X(0)} 8V${H - 26}`, '#7f949b', 1); for (const v of [-20, -10, 5]) o += text(X(v), H - 10, minus(v), { ...small, anchor: 'middle' }) + line(`M${X(v)} 8V${H - 26}`, '#2d4650', 1); o += text(X(0), H - 10, '0', { ...small, anchor: 'middle' });
  const put = (list, ink) => { for (const [a, w] of list) if (a > -25) for (const s of w ? [1, -1] : [0]) o += cross(X(a), Y(s * w), ink); }; put(ROOTS.open.filter(v => v[0] || v[1]), INK.less); put(ROOTS.closed, INK.got); for (const [a] of ROOTS.zero.slice(0, 1)) o += ring(X(a), Y(0), INK.ask);
  const p = ROOTS.open[0][0], z = ROOTS.zero[0][0]; o += text(X(p), Y(0) - 12, `+${p}`, b(INK.less, { size: 12.5, anchor: 'middle' })) + text(X(z), Y(0) + 22, `+${z}`, b(INK.ask, { size: 12.5, anchor: 'middle' })) + text(14, 20, '× without him', b(INK.less, { size: 12 })) + text(14, 34, '× feet and hips', b(INK.got, { size: 12 })) + text(14, 48, '○ zero, feet to turn', b(INK.ask, { size: 12 })) + text(326, 22, 'grows', { ...small, anchor: 'end' }) + text(14, H - 32, 'real part, 1/s; upward: rad/s', small); return svg(340, H, o, `Roots at 10 m/s: alone he falls over with ${p} per second; with his feet and hips every root lies left of zero; the way from the feet to the turn rate has a zero at plus ${z}`);
}
const minus = v => String(v).replace('-', '−'), one = (rides, key, name, unit, y, ticks) => { const r = { from: RODE.knock.from, hz: RODE.knock.hz, end: null, sig: Object.fromEntries(rides.map((q, i) => ['u' + i, q.sig[key]])) }; return [r, { name, unit, y, ticks, h: 84, lines: rides.map((q, i) => ['u' + i, SHADES[i], `${q.U} m/s`, 2.2]) }]; };
const knocks = () => { const [r, a] = one(RODE.knock.rides, 'lean', 'Lean (fixed)', '°', [-10, 5], [-10, -5, 0, 5]), [q, f] = one(RODE.knock.rides, 'feet', 'Feet press y_p', 'cm', [-10, 10]); f.lines = f.lines.map(([k, i]) => ['f' + k, i]); r.sig = { ...r.sig, ...Object.fromEntries(Object.entries(q.sig).map(([k, v]) => ['f' + k, v])) }; return `<div><p class="cap"><b>A knock from the left</b> A sideways impulse equivalent to ${RODE.knock.dv} m/s. Flat water · shortboard · Expert · no thumb · hill off · speed supported. Lean starts at the deck mark.</p>${stack(r, [a, f], { press: 'knock' })}</div>`; };
const series = (rows, i) => U => { let j = 0; while (j < rows.length - 2 && U > rows[j + 1][0]) j++; const [a, c] = [rows[j], rows[j + 1]]; return a[i] + (c[i] - a[i]) * clamp((U - a[0]) / (c[0] - a[0]), 0, 1); };
const gains = () => plot({ x: [3, 17], y: [-3, 7], xl: 'U, m/s', yl: 'k, cm of foot pressure for each degree, or 10 °/s', h: 190, lines: [{ f: U => -series(RODE.gains, 1)(U), ink: INK.got, name: 'lean φ', at: 13, under: true }, { f: U => -10 * series(RODE.gains, 2)(U), ink: INK.ask, name: 'lean rate, 10 °/s', at: 13 }, { f: U => -series(RODE.gains, 3)(U), ink: INK.ref, name: 'roll ρ', at: 12.6, under: true }] });
const bumps = () => plot({ x: [5, 16], y: [0, 1.25], xl: 'U, m/s', yl: 'h, largest bump he stands, m', h: 190, lines: [{ f: series(RODE.bumps.rows, 1), ink: INK.ask, name: 'Expert', at: 12.6 }] });

// Weight: the same ride three times
const FORE = RODE.fore, three = () => { const r = { ...FORE.none, end: null, sig: {} }; for (const [k, v] of Object.entries(FORE)) for (const [id, a] of Object.entries(v.sig)) r.sig[`${k}:${id}`] = a; const L = id => [['back', INK.less], ['none', INK.ref], ['forward', INK.ask]].map(([k, ink]) => [`${k}:${id}`, ink, id === 'pitch.got' ? { back: 'back', none: 'no thumb', forward: 'forward' }[k] : '']), all = id => Object.values(FORE).flatMap(v => v.sig[id].filter(x => x !== null)), y = (id, s) => { const a = all(id); return [Math.floor(Math.min(...a) / s) * s, Math.ceil(Math.max(...a) / s) * s]; }, Y = (id, s) => { const [p, q] = y(id, s); return { y: [p, q], ticks: [p, (p + q) / 2, q] }; }; return stack(r, [{ name: 'Nose up', unit: '°', ...Y('pitch.got', 10), lines: L('pitch.got') }, { name: 'Board speed through water', unit: 'm/s', ...Y('speed.ref', 2), lines: L('speed.ref') }], { press: 'pad step' }); };
function weighing() {
  const k = 62, l = LONG.gear.board.length, f = LONG.footBase, w = STRIDE.long; let o = ground(340, 176); const x = 158, y = 142; o += `<rect x="6" y="${y + 3}" width="328" height="26" rx="4" fill="${INK.sea}"/>` + `<path d="M${x - l * k / 2} ${y - 5}Q${x} ${y + 1} ${x + l * k / 2} ${y - 11}Q${x + 20} ${y + 6} ${x - l * k / 2} ${y + 3}Z" fill="#f2ead8"/>` + [-w, 0, w].map((d, i) => `<g opacity="${i === 1 ? 1 : .35}">${side(x + (f + d) * k, y - 3, k, INK.word)}</g>`).join('') + arrow(x + f * k, y + 16, x + (f - w) * k, y + 16, INK.less, { head: 7 }) + arrow(x + f * k, y + 16, x + (f + w) * k, y + 16, INK.ask, { head: 7 }) + text(x + (f - w) * k - 6, y + 20, `−${cm(w)} cm`, b(INK.word, { size: 12, anchor: 'end' })) + text(x + (f + w) * k + 6, y + 20, `+${cm(w)} cm`, b(INK.word, { size: 12 })) + text(330, 18, `longboard ${l} m; short board ±${cm(STRIDE.short)} cm`, { ...small, anchor: 'end' }); return svg(340, 176, o, `Full travel requests a weight shift of ${cm(w)} cm back or forward on a longboard`);
}

// Let go: the fins turn the nose into the way the board goes, gravity turns that way down the face
function vane() {
  const x = 170, y = 96, path = 34, nose = 62, P = (a, r) => [x + r * Math.sin(a / D), y - r * Math.cos(a / D)], fin = P(nose + 180, 52); let o = ground(340, 226) + `<rect y="190" width="340" height="36" fill="${INK.sea}"/>` + text(10, 212, 'steep water, crest', { size: 12 }) + text(330, 18, 'shore ↑', { ...small, anchor: 'end' });
  o += `<g transform="translate(${x} ${y}) rotate(${nose})"><path d="M0-60C16-36 18 14 11 50Q0 58-11 50C-18 14-16-36 0-60Z" fill="#f2ead8" stroke="#223"/><path d="M0-52V44" stroke="#998"/><path d="M-3 40h6l-3 12Z" fill="#4b3a12"/></g>` + arrow(x, y, ...P(path, 92), INK.more, { w: 3 }) + text(P(path, 98)[0] - 4, P(path, 98)[1] + 4, 'v', b(INK.more, { size: 15, anchor: 'end' })) + line(`M${P(nose, 62).map(n1).join(' ')}L${P(nose, 116).map(n1).join(' ')}`, INK.got, 1.6, 'stroke-dasharray="4 4"') + text(P(nose, 120)[0] + 4, P(nose, 120)[1] + 4, 'nose', b(INK.got, { size: 12.5 }));
  o += arrow(...fin, fin[0] + 44 * Math.cos(nose / D), fin[1] + 44 * Math.sin(nose / D), INK.got, { w: 3 }) + text(fin[0] + 30, fin[1] + 48, 'F fins', b(INK.got, { size: 12.5 })) + arc(x, y, 80, nose - 4, path + 5, INK.got, { w: 2.4 }) + arrow(x, y, x, y - 62, INK.less, { w: 3 }) + text(x - 6, y - 56, 'g sin θ', b(INK.less, { size: 12.5, anchor: 'end' })) + text(12, 26, 'from above', small); return svg(340, 226, o, 'From above: the board points further along the wave than it goes; the water pushes the fins at the tail and turns the nose into the path, while gravity bends the path down the face to the shore');
}
const freed = () => stack(RODE.free, [{ name: 'Thumb', unit: 'pad radius, %', y: [0, 100], ticks: [0, 100], h: 26, lines: [['thumb.in', INK.in, '']] }, { ...LINES.lean, y: [-30, 30], ticks: [-30, 0, 30] }, { name: 'Heading ψ', unit: '°, 0 straight in, 90 along', y: [-10, 90], ticks: [0, 45, 90], lines: [['nose.got', INK.got, '']] }], { press: 'pad step', marks: [{ t: 1 }] });


const card = c => `<article class="card" id="r-${c.id.replace('.', '-')}"><h3>${c.name}</h3>${c.draw()}${c.eq || ''}<p>${c.words.replace(/_(\w+)/g, '<sub>$1</sub>')}</p></article>`;

export const PARTS = [
  { id: 'loop', name: 'The whole loop', signs: [
    ['p', '−1 to 1', 'active thumb travel across the pad'], ['E', 'rad', 'angle of the water push across the face'],
    ['φ', 'rad', 'rider lean including face tilt'], ['θ', 'rad', 'tilt of the face across the projected nose'],
    ['y_p, x_p', 'm', 'where his feet press, across and along'], ['M_h', 'N m', 'hips, sideways'],
    ['ρ, ψ', 'rad', 'roll and heading of the board'], ['v, a', 'm/s, m/s²', 'speed and sideways acceleration']
  ], say: [
    'Your thumb asks for a turn. He shifts pressure and moves his hips to balance. The water and gravity bend his path.',
    `The rider updates ${RATE} times a second and samples the water ${RATE / WATER} times. Tap a block to follow the turn.`
  ] },
  { id: 'act', name: 'What he can move', draw: actors, table: ACT, say: [
    'He can press, step, bend and twist. The forces decide how the board moves.',
    'In One thumb on a surfboard without straps, try Shoulders. Follow uses pad position. Lead also uses how fast you sweep across the pad.'
  ] },
  { id: 'frames', name: 'Frames', draw: frames, table: FRAMES, say: [
    'In 3D only, the white Surface frame follows the face and the projected nose. The deck can roll and his torso can lean. Travel over ground and motion through water can each point elsewhere.',
    'Compare Board frame with Surface frame. Positive pitch lifts the nose. Positive roll lowers the right rail. Bank in Balance only uses a slice across the current contact plane.',
    '<b>Lean from pressure to rider</b> starts where his feet press. Its ray disappears when the legs unload. Aim can remain. <b>Lean from fixed point and aim</b> uses the deck mark. <b>Balance only</b> uses the moving stance.'
  ] },
  { id: 'edge', name: 'What the thumb could mean', draw: lawFrame, say: [
    'Bite asks for a water push angle. Press asks for reach. Force asks for a share of the available sideways push. Lean uses his track relative to the wave, Line the nose heading and Curve the turn per metre due to the rail.',
    `In 3D only, open the coloured key. Under <b>Rail response</b>, turn on <b>Rail request → aim</b>. Read cmd as the curved input and law as travel beyond the ${100 * DEAD}% dead zone. Force, Lean and Curve show a further shaped value.`,
    'Read the raw angle first. Look for “rail” if a cap or steering switch changes that reading. A pale ray marks it if it also differs from what speed and hill allow. Aim follows over time.'
  ], signs: lawSigns(), also: () => lawCards() + `<div class="wide"><p class="cap"><b>Half the active travel to the right</b> About ${Math.round(50 * (1 + DEAD))}% of the pad radius. These estimates assume Expert before the hill limit, 1 g load, 85 cm reference legs, no slip and instant response. Force has ${deg(MOST)} available here. Standard Curve uses a ${TIGHT} m full-travel radius. Gravity also bends the path downhill.</p></div>`, after: lawTable },
  { id: 'lean', name: 'Leaning in: first the other way', draw: leaning, say: [
    `He is already turning left when you ask for right. In the first 0.8 s the pressure point reaches ${Math.abs(least('across.got')).toFixed(1)} cm left and deck tilt reaches ${Math.abs(least('roll.got')).toFixed(1)}° left. ${when()}`,
    'The face line shows the tilt he feels. Measure from it to rail for the request before the hill limit, or to rider for lean from foot pressure. Deck tilt also includes face tilt. Shading shows where his feet can press.',
    'Ground turn compares an estimate from requested lean with the rider’s turn over ground, smoothed over 100 ms. This pad step skips touch timing.'
  ], eq: [eq('alpha = w^2 ( E_given minus E_aim ) minus 2 w dott{ E }_aim')], signs: [
    ['α', 'rad/s²', 'aim acceleration before its limit'], ['E_given, E_aim', 'rad', 'edge after speed and hill, and the moving aim'],
    ['w', 'rad/s', `Bite response sets how quickly aim follows. Stock switches from ${ANSWER.board} to ${ANSWER.rail} when cmd passes 5% in either direction. Smooth blends the two. Steady keeps ${ANSWER.board}.`]
  ], foot: `${WAVE}, ${sampled}, ${100 * A.thumb}% of pad radius held right from 0 s. Ridden ${RODE.date}` },
  { id: 'judge', name: 'The judgment', draw: judged, say: [
    'The lower plot compares lean from foot pressure, measured from the face normal, with the estimated limit for a steady turn.',
    'Balance estimates how far his weight is drifting out of reach. It tops out at 98% while standing. Neither gauge predicts a fall.'
  ] },
  { id: 'balance', name: 'Balance', draw: roots, say: [`In the flat-water model at 10 m/s an unchecked lean error doubles in about ${(Math.LN2 / ROOTS.open[0][0]).toFixed(2)} s. The rider updates foot and hip effort ${RATE} times a second.`, `The zero at +${ROOTS.zero[0][0]} describes an initial opposite response in this model. A moving face and a change of speed can change the response.`], eq: [eq('y_p = y_ref + Sigma ~ k_i ( x_i minus x_i,ref )')], signs: [['x_i', '', 'what he feels: lean φ, roll ρ, slip, turn rate, their rates, where he presses'], ['k_i', '', 'gains, worked out for each board from its own answers (linear-quadratic regulator), for each speed and lean'], ['y_ref', 'm', 'pressure of the steady turn at this lean']], also: () => knocks() + `<div>${gains()}${bumps()}<p class="src">A ridge ${RODE.bumps.long} m long, met at 45° on flat water, no thumb</p></div>` },
  { id: 'fore', name: 'Weight fore and aft', draw: weighing, say: [
    'The arrows show the requested weight shift. Here the nose rises farther above the water with weight back. His crouch changes too. Compare speed separately.',
    'On a board without straps, Press first uses smaller steps for small shifts. It works with any steering choice, including Press.',
    'With Pump on Auto a quick push forward also extends his legs and a quick pull back folds them. Separate gives the stroke its own pad.'
  ], eq: [eq('x_f = p_y dot x_max')], signs: [
    ['p_y', '−1 to 1', 'weight command, + forward', 'pad'], ['x_max', 'm', 'full shift for this board', 'board'],
    ['x_f', 'm', 'requested weight shift from trim, + toward the nose', 'board']
  ], also: () => `<div><p class="cap"><b>The same wave three times</b> Steamer Lane, longboard · ${start(FORE.none)} · full back, neutral or full forward · ${sampled}</p>${three()}</div>` },
  { id: 'free', name: 'Let go', draw: vane, say: [
    `Here ${100 * RODE.free.thumb}% of the pad radius gives cmd ${(100 * cmd).toFixed(1)}% and law ${(100 * travel).toFixed(1)}%. Bite asks for ${(MOST * travel * D).toFixed(1)}° before limits.`,
    'At 1 s this example jumps to centre and asks for zero edge. Watch the nose keep turning as his lean unwinds.',
    `With One thumb and Bite a real lift takes ${1000 * LIFT} ms to return. Even return spreads the change in edge evenly over that time. Try lifting, then try sliding to centre.`
  ], also: () => `<div><p class="cap"><b>Let go after 1 s</b> ${WAVE}, ${sampled}</p>${freed()}</div>` },
  { id: 'rope', name: 'Paddling in, and on the rope', draw: ropeDraw, say: [
    `Expert balance stays the same as he paddles, stands and rides. Full thumb asks for ${(VEER.most * D).toFixed(1)}° from the recent nose direction. This direction follows the tilting face and tracks the nose over ${VEER.keeps}–${VEER.follows} s. The 3D view enlarges both angles sixfold.`,
    `The dot shows ${VEER.calm} s of turn ahead. The bar shows the correction. The arrow shows effort on your side, fading with contact and nose projection. He shifts up to ${cm(VEER.lean)} cm and widens the outside pull by up to ${cm(VEER.wide)} cm. As he rises your edge law takes over.`,
    'The rope pulls towards the ski. You steer out against that pull. Release the rope and its pull is gone.'
  ] },
  { id: 'foil', name: 'Wing and foils', chain: CHAIN_F, say: ['The board thumb controls lean and pitch. Use the wing thumb to change the pull and steer. Tap a block.'], also: () => CARDS_F.map(card).join('') },
  { id: 'state', name: 'Compare steering', draw: () => '', say: [
    'All six steering choices are still up for comparison. As speed changes, what should the same thumb movement preserve?',
    'From the title, open <b>Lessons → Compare steering</b>. Choose a six-second loop from the paddle at Steamer Lane or Sunset, or off the rope at Pipeline. Pick a spot to aim for. Lift both thumbs before each restart.',
    'Try lifting, then reversing gently on another pass. Can a small second push place the exit? Keep weight shifts and settings alike. Tap the steering name to switch. The change blends in, so compare the next full pass. In 3D only try <b>Path & speed → Last vs now</b>.'
  ] },
];
