// What stands round the picture after a ride, and where: the word of the fall at the top, the big button under the thumb that steers, the map close to it, the small ones in a column on the other side, what happened and the numbers along the bottom between them. The middle, where he is, stays free.
// No page in here, so all of it is tried alone: tests/play/ring.test.mjs. Drawn by after.js.
import { speedText, lengthText, SPEEDS } from './meters.js'; import { degrees } from './turns.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const APART = 22; // px between the red button that leaves and the small ones; to the big one it is the width of the screen
const QUIT = (W, H) => Math.min(W, H) > 599 ? 84 : Math.min(W, H) < 340 ? 58 : 66;

// Skip, the round button of the first seconds after a fall, before the ring is there: on the side of the same thumb, right above the place where Next wave will be, and never on it, not even with its edge. A thumb on its way to one does not find the other
export const CLEAR = 24; // px between the two
const LIFT = 10, base = (W, H, edge, words) => H - edge.b - (W < H && words ? words + LIFT : 0); // px. On an upright screen the words take the whole lower edge, and everything else stands above them
export function skip({ W, H, at, edge, words = 0 }) {
  const D = at.d, slab = Math.min(W, H) > 599, foot = base(W, H, edge, words), x = clamp(at.x, edge.l + D / 2 - 6, W - edge.r - D / 2 + 6), top = clamp(at.y, D / 2, foot - D / 2 + 6) - D / 2, d = Math.min(slab ? 104 : W < H && H < 620 ? 76 : 88, top - CLEAR - edge.t + 6);
  return { x: x - d / 2, y: top - CLEAR - d, w: d, h: d };
}

// at: { x, y, d } the thumb's place and its width, edge: { t, r, b, l } what stays free at the edges, words: height of what is told at the bottom, map: is there one, n: how many small buttons, slam: { w, h, y } the big word of the fall as it stood alone, or null, quit: is there a red button that leaves. All in px.
// Returns { left: the thumb is on the left, flat: a phone on its side, big, map (or null), column: { x, y, w, h, step, cols }, quit (or null): the corner across from the big button, words: { x, y, w, h, tail: how much further the numbers under the text may reach, to the red button and to the big one }, title (or null): { x, y, w, h, k } where the big word goes when the rest comes, k times as large, room: the free middle [left, top, right, bottom] }
export function ring({ W, H, at, edge, words = 0, map = true, n = 4, quit = false, slam = null }) {
  const left = at.x < W / 2, a = left ? W - at.x : at.x, L = left ? edge.r : edge.l, R = left ? edge.l : edge.r, flat = W > H && H < 561, foot = base(W, H, edge, words), d = at.d, slab = Math.min(W, H) > 599, wide = slab ? 100 : 86; // worked out for a right thumb, mirrored at the end
  const big = { x: clamp(a, d / 2 + 8, W - R - d / 2 + 6) - d / 2, y: clamp(at.y, d / 2, foot - d / 2 + 6) - d / 2, w: d, h: d }, side = W > H, q = QUIT(W, H), Q = quit ? { x: L, y: foot - q, w: q, h: q } : null; let M = null, low = foot - (quit ? q + APART : 0);
  const small = slam ? Math.min(0.62, (slab ? 0.11 : flat ? 0.17 : 0.09) * H / slam.h) : 0, top = edge.t + (slam && !side ? slam.h * small + 8 : 0); // on its side a phone has the word beside the small buttons, not above them
  // The map is a card about as wide as high, on the side of the thumb: right above the button, on an upright tablet below it. Where he is stays free: on an upright phone that is the picture above the middle.
  if (map) {
    const under = foot - big.y - d - 14, most = big.y - 12 - (side ? edge.t : 0.5 * H), h = Math.min(most, side ? Math.min(0.42 * H, 260) : 0.34 * W), card = (x, y, w, h) => ({ x, y, w, h });
    if (!side && under >= 150) { const k = Math.min(under, 260); M = card(W - R - 1.3 * k, foot - k, 1.3 * k, k); }
    else if (h >= 96) M = card(W - R - 1.3 * h, big.y - 12 - h, 1.3 * h, h);
    else if (flat) { const k = clamp(0.34 * H, 88, 130); M = card(big.x - 14 - 1.2 * k, foot - k, 1.2 * k, k); } // too low for it above: beside the button
    else { const w = Math.min(big.x - 14 - L, 180), k = clamp(0.75 * w, 88, 136); M = card(L, low - k + (quit ? 6 : 0), w, k); low = M.y - 14; } // too narrow: in the corner across, below the small buttons
  }
  const pair = Math.ceil(n / 2), two = () => !side && L + 2 * wide > big.x - 8 ? Math.min(low, big.y - 8) : low; // two columns reach over to the big button of a small upright phone: they end above it
  if (M && low < foot - (quit ? q + APART : 0) && two() - top - 10 < 48 * pair) { M = null; low = foot - (quit ? q + APART : 0); } // the smallest: no room for map and buttons
  const cols = (low - top - 10) / n < 48 ? 2 : 1, rows = Math.ceil(n / cols); if (cols === 2) low = two(); const free = low - top - 10, step = clamp(free / rows, 48, H > 700 ? 74 : side || H > 600 ? 66 : 52), column = { x: L > 20 ? L : L - 12, y: low - rows * step, w: cols * wide, h: rows * step, step, cols };
  const beside = M && M.y > big.y, mini = flat && W < 700, from = Math.max(column.x + column.w, quit ? L + q : 0) + 14, to = Math.min(big.x, M && (beside || mini) ? M.x : W) - (mini ? 8 : 14), half = Math.min(W / 2 - from, to - W / 2, 380), T = !side ? { x: L, w: W - L - R } : half >= 230 ? { x: W / 2 - half, w: 2 * half } : { x: from, w: Math.min(to - from, 760) }; T.h = words; T.y = H - edge.b - words; T.tail = mini && quit ? [Math.max(0, from - L - q - 12), Math.max(0, big.x - 10 - to)] : [0, 0]; // in the middle of the picture if that leaves enough, else in the middle of what is free
  let N = null; if (slam) { const l = side ? column.x + column.w + 10 : L, r = side ? Math.min(W - R, M && !beside ? M.x - 10 : W) : W - R, k = Math.min(small, (r - l) / slam.w), w = slam.w * k; N = { x: clamp(W / 2 - w / 2, l, r - w), y: edge.t, w, h: slam.h * k, k }; }
  const high = N ? N.y + N.h : edge.t, room = side ? [column.x + column.w, high, Math.min(big.x, M ? M.x : W), T.y - 8] : [0, high, W, Math.min(big.y, M ? M.y : foot)], turn = r => r && left ? { ...r, x: W - r.x - r.w } : r;
  return { left, flat, big: turn(big), map: turn(M), column: turn(column), quit: turn(Q), words: turn(T), title: turn(N), room: left ? [W - room[2], room[1], W - room[0], room[3]] : room };
}

// The same round a ride that stands still. Its instruments stay where they are, at the top, so everything here is below them: the big button under the thumb, the red one that leaves in the lower corner across, the small ones above that, speed and switches as a bar at the lower edge. No pads then: their corners are free.
// tops: how far down the instruments reach on the left and on the right, bar: how high the bar turned out (0: not known yet, then only its place and width count), n: how many small buttons
// Returns { left, big, quit, bar: { x, y, w }, column: { x, y, w, h, step, cols }, word: where Paused stands }
export function halted({ W, H, at, edge, tops = [0, 0], bar = 0, n = 8 }) {
  const left = at.x < W / 2, a = left ? W - at.x : at.x, L = left ? edge.r : edge.l, R = left ? edge.l : edge.r, slab = Math.min(W, H) > 599, up = W < H && !slab, q = QUIT(W, H), foot = H - edge.b, d = up && H < 620 ? Math.min(at.d, 104) : at.d, top = left ? tops[1] : tops[0], put = (x, y, w, h) => ({ x, y, w, h });
  const base = up ? foot - bar - 10 : foot, big = put(clamp(a, d / 2 + 8, W - R - d / 2 + 6) - d / 2, clamp(at.y, d / 2, (up ? base : foot + 6) - d / 2) - d / 2, d, d), Q = put(L, base - q, q, q); // on an upright phone the bar takes the whole edge and both stand above it
  const from = up ? L : L + q + APART, to = up || slab ? W - R : big.x - 12, B = put(from, foot - bar, to - from, bar); let C;
  if (up) { const w = Math.min(96, (W - L - R) / 4), step = clamp((big.y - 8 - top - 8) / 2, 48, 64); C = { ...put(L, big.y - 8 - 2 * step, 4 * w, 2 * step), step, cols: 4 }; } // two rows right across, above both
  else { const low = Q.y - (slab ? 34 : H < 340 ? 6 : 12), free = low - top - 10, cols = slab ? free / n >= 62 ? 1 : 2 : 4, rows = Math.ceil(n / cols), step = clamp(free / rows, slab ? 58 : 44, slab ? 78 : 64), w = slab ? 88 : 76; C = { ...put(slab ? L - 2 : L - 6, low - rows * step, cols * w, rows * step), step, cols }; }
  const word = up ? put(Q.x + q, Q.y, big.x - Q.x - q, q) : put(big.x, big.y - 30, d, 24), turn = r => left ? { ...r, x: W - r.x - r.w } : r;
  return { left, big: turn(big), quit: turn(Q), bar: turn(B), column: turn(C), word: turn(word) };
}

// The few numbers of a ride, FEW at most: those worth telling of this one, a record before everything. [{ value, name, best: a record of all days, or his longest or farthest here, fresh: the best of today }]
// N: numbers of the ride and beat: which of them are bests here, from score.js; day: from day.js; did: what he did, from turns.js; end and won: how the wave ended for him and which records he set, held: s without a breath so far, from bests.js, null while it is not known, 0 if he was not under; most: how many there is room for; height: of the wave, m
// His speed is told only when it is a best: it says more about the place than about him.
export const FEW = 6; const WIDE = 2 * Math.PI / 3;
export function few(N, { beat = {}, day = [], units = {}, open = false, did = null, end = '', won = {}, held = 0, height = 0, most = FEW } = {}) {
  if (!N || !(N.seconds >= 1) && !end) return []; const L = [], low = s => s[0].toLowerCase() + s.slice(1), today = k => !!day.find(d => d.name === k)?.fresh;
  const add = (worth, value, name, best, record, of) => { const fresh = !best && today(of); L.push({ worth: worth + (best ? 100 : fresh ? 20 : 0), i: L.length, value, name: best ? record : fresh ? 'best today' : name, best: !!best, fresh }); };
  const far = N.along ?? N.metres ?? 0, waves = day.find(d => /today/.test(d.name)), H = did?.hardest, F = did?.moves.reduce((m, q) => q.secs > (m?.secs || 0) ? q : m, null), W = did?.widest;
  if (height > 0) { if (end === 'wiped') add(60, lengthText(height, units.len), 'ate him', won.wiped, 'biggest bite'); else add(50, lengthText(height, units.len), end ? 'wave ridden' : 'wave', won.ridden, 'biggest ridden'); }
  if (N.seconds >= 1) add(45, `${Math.round(N.seconds)} s`, open ? 'on the water' : 'on the wave', beat.seconds, 'longest here', 'longest');
  if (N.tube >= 0.3) add(58, `${N.tube.toFixed(1)} s`, 'in the tube', won.tube || beat.tube, won.tube ? 'longest tube' : 'best here');
  if (held === null || held > 0) add(70, held === null ? '\u2026' : `${Math.max(1, Math.round(held))} s`, 'without air', won.held, 'longest under'); // it keeps its place while it is not known yet, so that nothing on the page moves when it is
  if (H) add(30, `${H.g.toFixed(1)} g`, low(H.name), won.g || beat.pull, won.g ? 'hardest turn' : 'hardest here');
  if (F) add(36, `${F.secs.toFixed(1)} s`, 'floater'); else if (W && W !== H && Math.abs(W.by) >= WIDE) add(34, degrees(W.by) + '\u00b0', low(W.name));
  if (far >= 3) add(25, lengthText(Math.round(far), units.len), 'ridden', beat.along || beat.metres, 'farthest here', 'farthest');
  if (N.speed > 2 && beat.speed) add(-50, `${speedText(N.speed, units.speed)} ${SPEEDS[units.speed || 'kmh'][0]}`, '', true, 'fastest here'); if (waves) add(10, waves.value, open ? 'rides today' : waves.name);
  return L.sort((a, b) => b.worth - a.worth || a.i - b.i).slice(0, most).sort((a, b) => a.i - b.i).map(({ value, name, best, fresh }) => ({ value, name, best, fresh }));
}
