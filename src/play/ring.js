// What stands round the picture after a ride, and where: words along the top, the big button under the thumb that steers, the map close to it, the small ones in a column on the other side. The middle, where he is, stays free.
// No page in here, so all of it is tried alone: tests/play/ring.test.mjs. Drawn by after.js.
import { speedText, lengthText, SPEEDS } from './meters.js'; import { degrees } from './turns.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// at: { x, y, d } the thumb's place and its width, edge: { t, r, b, l } what stays free at the edges, words: height of what stands at the top, map: is there one, n: how many small buttons. All in px.
// Returns { left: the thumb is on the left, flat: a phone on its side, big, map (or null), column: { x, y, w, h, step }, room: the free middle [left, top, right, bottom] }
export function ring({ W, H, at, edge, words = 0, map = true, n = 4 }) {
  const left = at.x < W / 2, a = left ? W - at.x : at.x, L = left ? edge.r : edge.l, R = left ? edge.l : edge.r, flat = W > H && H < 561, foot = H - edge.b, d = at.d, wide = Math.min(W, H) > 599 ? 84 : 76; // worked out for a right thumb, mirrored at the end
  const big = { x: clamp(a, d / 2 + 8, W - R - d / 2 + 6) - d / 2, y: clamp(at.y, d / 2, foot - d / 2 + 6) - d / 2, w: d, h: d }, side = W > H; let M = null, low = foot;
  // The map is a card about as wide as high, on the side of the thumb: right above the button, on an upright tablet below it. Where he is stays free: on an upright phone that is the picture above 0.585 of its height.
  if (map) {
    const under = foot - big.y - d - 14, most = big.y - 12 - (side ? words + 10 : 0.585 * H), h = Math.min(most, side ? Math.min(0.42 * H, 260) : 0.34 * W), card = (x, y, w, h) => ({ x, y, w, h });
    if (!side && under >= 150) { const k = Math.min(under, 260); M = card(W - R - 1.3 * k, foot - k, 1.3 * k, k); }
    else if (h >= 96) M = card(W - R - 1.3 * h, big.y - 12 - h, 1.3 * h, h);
    else if (flat) { const k = clamp(0.34 * H, 88, 130); M = card(big.x - 14 - 1.2 * k, foot - k, 1.2 * k, k); } // too low for it above: beside the button
    else { const w = Math.min(big.x - 14 - L, 180), k = clamp(0.75 * w, 88, 136); M = card(L, foot - k, w, k); low = M.y - 14; } // too narrow: in the corner across, below the small buttons
  }
  const free = low - words - 10, step = clamp(free / n, 48, H > 700 ? 74 : side || H > 600 ? 66 : 52), column = { x: L > 20 ? L : L - 12, y: low - n * step, w: wide, h: n * step, step };
  const beside = M && M.y > big.y, room = side ? [column.x + wide, words, Math.min(big.x, M && !beside ? M.x : W), beside ? M.y : foot] : [0, words, W, Math.min(big.y, M ? M.y : foot)], turn = r => r && left ? { ...r, x: W - r.x - r.w } : r;
  return { left, flat, big: turn(big), map: turn(M), column: turn(column), room: left ? [W - room[2], room[1], W - room[0], room[3]] : room };
}

// The few numbers of a ride: [{ value, name, best: his best here, fresh: the best of today }], four at most. N: numbers of the ride and beat: which of them are bests, from score.js; day: from day.js; did: what he did, from turns.js: his hardest turn, and a floater or a turn wider than WIDE if there was one
const WIDE = 2 * Math.PI / 3;
export function few(N, { beat = {}, day = [], units = {}, open = false, did = null } = {}) {
  if (!N || !(N.seconds >= 1)) return []; const today = k => !!day.find(d => d.name === k)?.fresh, one = (k, value, name, of) => ({ value, name: beat[k] ? 'your best' : today(of) ? 'best today' : name, best: !!beat[k], fresh: today(of) }), far = N.along ?? N.metres ?? 0, waves = day.find(d => /today/.test(d.name)), H = did?.hardest, F = did?.moves.reduce((m, q) => q.secs > (m?.secs || 0) ? q : m, null), W = did?.widest, low = s => s[0].toLowerCase() + s.slice(1);
  return [one('seconds', `${Math.round(N.seconds)} s`, open ? 'on the water' : 'on the wave', 'longest'), N.tube >= 0.3 && one('tube', `${N.tube.toFixed(1)} s`, 'in the tube'), H && one('pull', `${H.g.toFixed(1)} g`, low(H.name)), F ? { value: `${F.secs.toFixed(1)} s`, name: 'floater', best: false, fresh: false } : W && W !== H && Math.abs(W.by) >= WIDE && { value: degrees(W.by) + '\u00b0', name: low(W.name), best: false, fresh: false }, far >= 3 && one(N.along != null ? 'along' : 'metres', lengthText(Math.round(far), units.len), 'ridden', 'farthest'), N.speed > 2 && one('speed', `${speedText(N.speed, units.speed)} ${SPEEDS[units.speed || 'kmh'][0]}`, 'top speed', 'fastest'), waves && { value: waves.value, name: open ? 'rides today' : waves.name, best: false, fresh: false }].filter(Boolean).slice(0, 4);
}
