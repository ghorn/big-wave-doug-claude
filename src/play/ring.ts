// What stands round the picture after a ride, and where: the word of the fall at the top, the big button under the thumb that steers, the map in the corner above it, as in the ride, the small ones in a column on the other side, what happened and the numbers along the bottom between them. The middle, where he is, stays free.
// No page in here, so all of it is tried alone: tests/play/ring.test.mjs. Drawn by after.js.
import { speedText, lengthText, SPEEDS } from './meters.js'; import { degrees } from './turns.js';
import type { Best } from './day.js';
import type { Counted } from './score.js';
import type { Move, Moves } from './turns.js';
export interface Rect { x: number; y: number; w: number; h: number; step?: number; pin?: boolean }
export interface Few extends Best { best: boolean; live?: boolean; worth?: number; i?: number }
interface Page { W: number; H: number; at: { x: number; y: number; d: number }; edge: { t: number; r: number; b: number; l: number }; words?: number; map?: boolean; column?: { w: number; h: number }; n?: number; quit?: boolean; slam?: { w: number; h: number; y: number } | null }
type Place = Pick<Page, 'W' | 'H' | 'at' | 'edge' | 'words'>;
// tail: how much further the numbers may reach to the left and to the right; k: how many times as large the big word is there
interface Told extends Rect { tail: number[] }
interface Title extends Rect { k: number }
interface Still extends Place { tops?: number[]; bar?: number; n?: number }
import type { End, Won } from './bests.js';
interface About { beat?: Record<string, boolean>; day?: Best[]; units?: { speed?: string; len?: string }; open?: boolean; did?: Moves | null; end?: End; won?: Won; held?: number | null; live?: boolean; height?: number; fell?: number; most?: number }
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

// Skip, the round button of the first seconds after a fall, before the ring is there: on the side of the same thumb, below the place where Next wave will be, in the middle of what is free there, or beside it at the lower edge where a phone on its side has no room below; never on it, not even with its edge. A thumb on its way to one does not find the other
export const CLEAR = 24; // px between the two
const LIFT = 10, base = (W: number, H: number, edge: Page['edge'], words: number) => H - edge.b - (W < H && words ? words + LIFT : 0); // px. On an upright screen the words take the whole lower edge, and everything else stands above them
// Where the big button is, for a right thumb, a: how far its place is from the left: { x, y, d }. On an upright phone it gives way to the small ones, C wide, and is a little smaller where both have no room
const main_ = ({ W, H, at, edge, foot, C }: Place & { foot: number; C?: { w: number } | null }, a: number, L: number, R: number) => { const up = W < H, near = L + (C?.w ?? -L - 2) + 10, d = up ? Math.min(at.d, Math.max(90, W - R + 6 - near)) : at.d, most = W - R - d / 2 + 6; return { x: clamp(a, up ? Math.min(near + d / 2, most) : d / 2 + 8, most), y: clamp(at.y, d / 2, foot - d / 2 + 6), d }; };
export function skip({ W, H, at, edge, words = 0, column: C = null }: Place & { column?: { w: number } | null }) {
  const left = at.x < W / 2, B = main_({ W, H, at, edge, foot: base(W, H, edge, words), C }, left ? W - at.x : at.x, left ? edge.r : edge.l, left ? edge.l : edge.r), D = B.d,  slab = Math.min(W, H) > 599, foot = base(W, H, edge, words), x = left ? W - B.x : B.x, low = B.y + D / 2, end = H - edge.b, free = end - low, most = slab ? 104 : W < H && H < 620 ? 76 : 88, d = Math.min(most, free - CLEAR);
  // The lower corner on the side of that thumb, wherever it stands clear of the big one: there it covers nothing of him and the wave. On a small phone on its side a little smaller, or at the same edge above the big one
  const R = left ? edge.l : edge.r, corner = (w: number) => ({ x: left ? R : W - R - w, y: end - w, w, h: w }), clear = (w: number) => Math.hypot(W - R - w / 2 - B.x, end - w / 2 - B.y) >= (D + w) / 2 + CLEAR; if (clear(most)) return corner(most);
  if (lite(W, H)) { if (clear(72)) return corner(72); return { ...corner(most), y: Math.max(edge.t, B.y - D / 2 - CLEAR - most) }; }
  if (d < 64) return { x: left ? x + D / 2 + CLEAR : x - D / 2 - CLEAR - most, y: end - most, w: most, h: most };
  return { x: x - d / 2, y: low + Math.max(CLEAR, (free - d) / 2), w: d, h: d };
}

// at: { x, y, d } the thumb's place and its width, edge: { t, r, b, l } what stays free at the edges, words: height of what is told at the bottom, map: is there one, column: { w, h } of the small buttons as they are (kit.css), slam: { w, h, y } the big word of the fall as it stood alone, or null. All in px.
// Returns { left: the thumb is on the left, flat: a phone on its side, big, map (or null), column: { x, y, w, h } across from the big button, mini: the smallest phone on its side, words: { x, y, w, h }, title (or null): { x, y, w, h, k } where the big word goes when the rest comes, k times as large, room: the free part where he is seen, clear of all of these [left, top, right, bottom] }
export function ring({ W, H, at, edge, words = 0, map = true, column: C = { w: 170, h: 320 }, slam = null }: Page) {
  const left = at.x < W / 2, a = left ? W - at.x : at.x, L = left ? edge.r : edge.l, R = left ? edge.l : edge.r, flat = W > H && H < 561, foot = base(W, H, edge, words), B = main_({ W, H, at, edge, foot, C }, a, L, R), d = B.d, slab = Math.min(W, H) > 599, mini = flat && W < 700; // worked out for a right thumb, mirrored at the end
  const big = { x: B.x - d / 2, y: B.y - d / 2, w: d, h: d }, side = W > H, col = { x: L, y: foot - C.h, w: C.w, h: C.h }; let M = null as Rect | null;
  const small = slam ? Math.min(0.62, (slab ? 0.11 : flat ? 0.17 : 0.09) * H / slam.h) : 0, top = edge.t + (slam && !side ? slam.h * small + 8 : 0); // on its side a phone has the word beside the small buttons, not above them
  // The map is a card in the upper corner on the side of the thumb, where it is during the ride. A phone on its side that comes here has it by the button, for its corner is too low for one.
  if (map) {
    const card = (x: number, y: number, w: number, h: number) => ({ x, y, w, h }), h = side ? Math.min(0.3 * H, 240, big.y - 12 - edge.t) : Math.min(0.17 * H, 0.36 * W / 1.3, 240);
    if (!flat) M = h >= 72 ? card(W - R - 1.3 * h, edge.t, 1.3 * h, h) : null;
    else { const k = clamp(0.34 * H, 88, 130); M = big.y - 12 - edge.t >= 96 ? card(W - R - 1.3 * (big.y - 12 - edge.t), edge.t, 1.3 * (big.y - 12 - edge.t), big.y - 12 - edge.t) : card(big.x - 14 - 1.2 * k, foot - k, 1.2 * k, k); }
    if (M && (M.x < col.x + C.w + 6 && M.y + M.h > col.y || mini && M.x - 8 - (col.x + C.w + 14) < 150)) M = null; // no room beside the small buttons and the words: no map
    if (!M && !side && W - R - 92 > col.x + C.w + 6) M = { ...card(W - R - 92, edge.t, 92, 44), pin: true }; // where there is no room for the card: a button that opens the large one
  }
  const beside = M && M.y > big.y, from = col.x + C.w + 14, to = Math.min(big.x, M && (beside || mini) ? M.x : W) - (mini ? 8 : 14), half = Math.min(W / 2 - from, to - W / 2, 380), T = !side ? { x: L, w: W - L - R } as Told : half >= 275 ? { x: W / 2 - half, w: 2 * half } as Told : { x: from, w: Math.min(to - from, 760) } as Told; T.h = words; T.y = H - edge.b - words; // in the middle of the picture if that leaves enough, else in the middle of what is free
  let N = null as Title | null; if (slam) { const l = side ? col.x + C.w + 10 : L, r = Math.min(W - R, M && !beside ? M!.x - 10 : W), k = Math.min(small, (r - l) / slam.w), w = slam.w * k; N = { x: clamp(W / 2 - w / 2, l, r - w), y: edge.t, w, h: slam.h * k, k }; }
  const high = Math.max(N ? N.y + N.h : edge.t, !side && M ? M.y + M.h : 0), low = Math.min(big.y, foot), over = Math.min(low, col.y) - high, next = col.x + C.w; // on an upright page he has the full width above the small buttons, or the strip beside them: whichever is larger the short way, for that is what the camera fits him by (free in plunge.js)
  const room = side ? [col.x + C.w, high, Math.min(big.x, M ? M.x : W), T.y - 8] : Math.min(W, over) >= Math.min(W - next, low - high) ? [0, high, W, high + over] : [next, high, W, low], turn = <T extends Rect | null>(r: T) => r && left ? { ...r, x: W - r.x - r.w } : r;
  return { left, flat, mini, big: turn(big), map: turn(M), column: turn(col), words: turn(T), title: turn(N), room: left ? [W - room[2], room[1], W - room[0], room[3]] : room };
}

// A phone on its side has no room for a ring: the picture comes first. The word and one line at the top left, three numbers at the top right with the chips below them, one row of small buttons, bar high, along the bottom beside the big one; everything between is his. line: height of the one line
// Returns the same as ring() where it applies, and head: where the line begins below the word.
export const LITE = 3, lite = (W: number, H: number) => W > H && H < 561; // how many numbers there
export function strip({ W, H, at, edge, bar = 52, line = 22, slam = null }: Pick<Page, 'W' | 'H' | 'at' | 'edge' | 'slam'> & { bar?: number; line?: number }) {
  const left = at.x < W / 2, B = main_({ W, H, at, edge, foot: H - edge.b, C: null }, left ? W - at.x : at.x, left ? edge.r : edge.l, left ? edge.l : edge.r), d = B.d, x = (left ? W - B.x : B.x) - d / 2;
  const k = slam ? Math.min(0.62, 0.15 * H / slam.h, 0.4 * W / slam.w) : 0, title = slam && { x: edge.l, y: edge.t, w: slam.w * k, h: slam.h * k, k }, head = title ? title.h + 4 : 0, high = edge.t + head + line, foot = H - edge.b - bar, under = foot - B.y - d / 2 >= 14 ? Math.round(d * 0.6) : 0; // under: so far the row at the foot may run on below the big button, where that is well above it
  return { left, big: { x, y: B.y - d / 2, w: d, h: d }, column: left ? { x: x + d + 16 - under, w: W - edge.r - x - d - 16 + under, y: foot } : { x: edge.l, w: x - 16 - edge.l + under, y: foot }, words: { x: edge.l, y: edge.t, w: W - edge.l - edge.r }, title, head, room: left ? [x + d, high, W, foot - 8] : [0, high, x, foot - 8] };
}

// The few numbers of a ride, FEW at most: those worth telling of this one, a record before everything. [{ value, name, best: a record of all days, or his longest or farthest here, fresh: the best of today, worth: how much it is worth telling }]
// N: numbers of the ride and beat: which of them are bests here, from score.js; day: from day.js; did: what he did, from turns.js; end and won: how the wave ended for him and which records he set, held: s without a breath so far, from bests.js, null while it is not known (then it is not told), 0 if he was not under (live: it is still running, after.live() counts it on); most: how many there is room for; height: of the wave, m; fell: how fast he was when he fell, m/s, 0 if he did not
// His speed is told only when it is a best: it says more about the place than about him. How hard each turn was stands on the big map.
export const FEW = 6; const WIDE = 2 * Math.PI / 3, FAST = 50 / 3.6; // rad: a turn worth telling; m/s: a fall at this speed is worth more than how long he rode
export function few(N: Counted | null | undefined, { beat = {}, day = [], units = {}, open = false, did = null, end = '', won = {}, held = 0, live = false, height = 0, fell = 0, most = FEW }: About = {}): Few[] {
  if (!N || !(N.seconds >= 1) && !end && !(fell > 0)) return []; const L: { worth: number; i: number; value: string; name?: string; best: boolean; fresh: boolean; live?: boolean }[] = [], low = (s: string) => s[0].toLowerCase() + s.slice(1), today = (k?: string) => !!day.find(d => d.name === k)?.fresh;
  const add = (worth: number, value: string, name: string, best?: boolean, record?: string, of?: string) => { const fresh = !best && today(of); L.push({ worth: worth + (best ? 100 : fresh ? 20 : 0), i: L.length, value, name: best ? record : fresh ? 'best today' : name, best: !!best, fresh }); };
  const far = N.along ?? N.metres ?? 0, waves = day.find(d => /today/.test(d.name)), H = did?.felt, F = did?.moves.reduce((m, q) => q.secs! > (m?.secs || 0) ? q : m, null as Move | null), W = did?.widest;
  if (height > 0) { if (end === 'wiped') add(60, lengthText(height, units.len), 'ate him', won.wiped, 'biggest bite'); else add(50, lengthText(height, units.len), end ? 'wave ridden' : 'wave', won.ridden, 'biggest ridden'); }
  if (N.seconds >= 1) add(45, `${Math.round(N.seconds)} s`, open ? 'on the water' : 'on the wave', beat.seconds, 'longest here', 'longest');
  if (N.tube >= 0.3) add(58, `${N.tube.toFixed(1)} s`, 'in the tube', won.tube || beat.tube, won.tube ? 'longest tube' : 'best here');
  if (held! > 0) add(70, live ? held!.toFixed(1) + ' s' : `${Math.max(1, Math.round(held!))} s`, 'without air', won.held, 'longest under'), L.at(-1)!.live = live; // not there while it is not known: another number has its place until then, so nothing on the page moves
  if (H) add(30, `${H.g.toFixed(1)} g`, H.land ? 'hardest landing' : 'most felt', won.felt || beat.felt, won.felt ? 'most ever felt' : 'most here');
  if (fell > 3 && !(beat.speed && Math.abs(N.speed - fell) < 1)) add(fell >= FAST ? 55 : 28, `${speedText(fell, units.speed)} ${SPEEDS[units.speed || 'kmh'][0]}`, 'speed over ground');
  if (F) add(36, `${F.secs!.toFixed(1)} s`, 'floater'); else if (W && Math.abs(W.by) >= WIDE) add(34, degrees(W.by) + '\u00b0', low(W.name));
  if (far >= 3) add(25, lengthText(Math.round(far), units.len), Number.isFinite(N.along) ? 'along the wave' : 'ridden', beat.along || beat.metres, 'farthest here', 'farthest');
  if (N.speed > 2 && beat.speed) add(-50, `${speedText(N.speed, units.speed)} ${SPEEDS[units.speed || 'kmh'][0]}`, '', true, 'fastest here'); if (waves) add(10, waves.value, open ? 'rides today' : waves.name);
  return choice(L as Few[], most).map(({ i, live, ...q }) => ({ ...q, ...(live && { live }) }));
}
// The n of them that are worth most, in the order they had: where there is less room, or no more than there was
export function choice<T extends Few>(L: T[], n: number): T[] { const w = (q: T) => q.worth ?? (q.best ? 100 : q.fresh ? 20 : 0); return L.map((q, i): [T, number] => [q, i]).sort((a, b) => w(b[0]) - w(a[0]) || a[1] - b[1]).slice(0, n).sort((a, b) => a[1] - b[1]).map(q => q[0]); }
