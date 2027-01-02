// Draws the controls at work (scope.js, signals.js) on any plain canvas: over the running game, on a replay, into the shared film. No page in here, and nothing is kept: the same time gives the same picture.
//   drawScope(g, w, h, t, S, { set, k, room, plan, ahead, open  }) => boxes [{ id, x, y, w, h, a, b }]     which plot lies where, and from which second to which it goes, for whoever taps or drags on it. [] when there is nothing at t
//     set: ride, feet, board, chain, fly, all. k: px of one px of the design (a phone: 1). room or plan: what else stands there, or where all goes, see arrange(). ahead: s after t that are shown, when they are known. view: from which second to which, for as long as a finger drags on it. open: the plot whose explanation is shown.
// Colours: the thumb, what is asked, what comes of it; the same three everywhere, in the plots, the bars and the scene. Each has its own line too, so nobody has to tell them apart by colour alone.
import { PLOT, PLOTS, FRAMES, lawPlot } from './signals.js'; import { HZ } from './scope.js'; import { fit } from './fit.js'; import { LAWS, TIGHT } from '../ride/laws.js'; import { viewOf } from './lawview.js';
export const INK = { in: '#d55181', ask: '#3987e5', got: '#c98500', ref: '#b9c4c8', less: '#d95926', more: '#199e70', goes: '#9cc8ff' }, SPAN = 6; // s of a plot
export const SETS = [['ride', 'Ride'], ['feet', 'Feet'], ['board', 'Board'], ['chain', 'Diagram'], ['fly', 'Foil & wing'], ['all', 'All']], SCENE = 'scene', VIEWS = [SETS[0], [SCENE, '3D only'], ...SETS.slice(1)]; // what he can choose: a set of plots, or what is in the scene and no plots
// What each set shows, the most important first. Ride is made for the questions after a fall: what did the thumb do, what did the helper take away, why did he turn so little, how near was he to slipping. All is everything there is: what is not named here comes at its end by itself
// Ride is made from the law he rides (lawview.js): its own quantity, what it reads, and the edge in which all of them end. What he does then is the same for all, and stands in Feet
const LISTS = { ride: ['lean', 'used', 'path', 'turn', 'speed'], feet: ['lean', 'used', 'across', 'along', 'roll', 'hip', 'deck'], board: ['speed', 'path', 'turn', 'pitch', 'nose', 'crest', 'wet', 'legs'], chain: ['chain'], fly: ['depth', 'pitch', 'angle', 'pull', 'sheet', 'lean', 'speed'], all: ['law', 'lean', 'used', 'path', 'turn', 'speed', 'across', 'along', 'roll', 'deck', 'chain'] };
const FLIES = { drive: ['surf'], law: ['surf'], depth: ['surffoil', 'wing'], pull: ['wing'], sheet: ['wing'], angle: ['wing'] };
// kind: what he rides. A plot that means nothing for him now is not put up empty
// law: the number of the law he rides, 0 where there is none, as behind a boat or on a foil
export const listOf = (set, kind, law = 0) => { const V = law && viewOf(LAWS.find(l => l.log === law)?.id), L = V && (set === 'ride' || !LISTS[set]) ? ['law', 'edge', 'slope', ...V.plots] : LISTS[set] || LISTS.ride; return (set === 'all' ? [...new Set([...L, ...PLOTS.map(p => p.id)])] : L).filter(id => !FLIES[id] || !kind || FLIES[id].includes(kind) || set === 'fly'); };
const BRIGHT = { in: '#ec86ab', ask: '#6fb0ff', got: '#f0ab2c', ref: '#cfd8db', more: '#45c79a', less: '#ff8a5c', goes: '#a9d0ff' }; // the same colours, lighter: for writing, which is thinner than a line
const TEXT = '#f4ecdc', DIM = 'rgba(244,236,220,.66)', FAINT = 'rgba(244,236,220,.16)', BACK = 'rgba(7,23,31,.74)', FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif', KEYS = ['in', 'ask', 'goes', 'got', 'more', 'ref'], WORD = { in: 'thumb', ask: 'asked', ref: 'aim', got: 'got', more: 'more', goes: 'goes for', less: 'given' }, DASH = { in: [2, 3], ask: [], ref: [6, 3], got: [], more: [], goes: [], less: [] }, WIDE = { in: 1.75, ask: 2, ref: 1.5, got: 2.5, more: 2, goes: 1.75 }, has = v => v === v;
const SIZE = 12; // px: the writing, on a phone
const fine = (v, unit) => { if (!has(v)) return '\u2013'; const d = unit === 'g' || unit === 'of full' || unit?.startsWith('\u00d7') ? 2 : unit === 'm/s' || unit === 'm' || unit === '\u00b0/m' ? 1 : 0, s = Math.abs(v).toFixed(d); return (v < 0 && +s ? '\u2212' : '') + s; };

// All of it stands in one column: one axis of time, one line for now, the names at the ends of the curves. How high a part is, px of the design: [while he rides on a phone, on a tablet, standing still]
const HIGH = { law: [108, 142, 132], lean: [108, 142, 132], used: [36, 76, 60], edge: [46, 92, 96], deck: [120, 150, 150], chain: [196, 210, 210] }, ROW = [92, 76, 76], AXIS = 17, PAD = 7;
// others: what else is free to move, fixed: what is not (fit.js). keep: where he is, as shares of the picture [measured: his head and his board over two scenes at four sizes]. page: of those there are, when not all goes in at once
const RIDE = { wide: [0.27, 0.14, 0.75, 0.81], tall: [0, 0.275, 1, 0.58] }; // and while he rides: he, and the wave from its foot to its crest, wherever the camera has him [measured, in all of its settings]; above and below there is only sky and water
const HERE = { wide: [0.4, 0.44, 0.56, 0.8], tall: [0.27, 0.4, 0.6, 0.76] };
// Which parts are on this page. While he rides few, so that each can be read: on a phone one and the gauge of what holds him, on a tablet two and the gauge. n: how many go in
const low1 = list => list[0] === 'law' && list[1] === 'edge' ? 'edge' : list[0] === 'lean' && list.includes('used') ? 'used' : ''; // the one that stays on every page, below the others
export function rowsOf(list, n, page = 0) { const gauge = low1(list), L = gauge ? list.filter(id => id !== gauge) : list, pages = Math.max(1, Math.ceil(L.length / n)), p = page % pages, ids = L.slice(p * n, p * n + n); if (gauge) ids.splice(2, 0, gauge); return { ids, pages, page: p }; }
export function arrange({ w, h, k = Math.min(w, h) / 390, set = 'ride', kind = '', law = 0, still = false, fixed = [], others = [], edge, side = -1, page = 0, was = null, film = false, over = false /* on the page after a fall: he is gone, so any place that is free will do */ }) {
  const tall = !(w > h), slab = Math.min(w, h) >= 600 * (film ? 9 : 1) /* a film is seen on a phone */, E = edge || { t: 8, r: 8, b: 8, l: 8 }, Q = still ? HERE : RIDE, deep = tall && slab && !still && !over /* a tablet that stands upright: he is in its upper half, and beside the pad lies nothing but water */, H = deep ? [0, 0.275, 1, kind === 'surffoil' ? 0.77 /* and the foil under him */ : 0.66] /* his feet are lower there [measured] */ : tall ? Q.tall : slab && !still ? [0.35, ...Q.wide.slice(1)] /* a tablet has water below the wave, for the plots */ : Q.wide, flown = (kind === 'wing' || kind === 'surffoil') && slab && !tall && !still /* two pads: between them stand his board and the foil, and the plots go above the left one */, keep = [Math.max(E.l, (flown && kind !== 'wing' ? 0.27 : H[0]) * w) /* on the surf foil he stands further to the left */, H[1] * h * (still && kind === 'wing' && slab ? 0.55 : 1) /* and what he holds up; a phone has no room for that */, Math.min(w - E.r, H[2] * w), (flown ? kind === 'wing' ? 0.74 : 0.97 /* the mast and what happens at the foil, down to the foot of the picture */ : H[3]) * h], all_ = listOf(set, kind, law), list = over && all_[0] === 'law' ? ['law', 'used', ...all_.filter(q => q !== 'law' && q !== 'used')] /* what he had used up of what holds him: there one reads why */ : all_, sky = tall && !still && !over;
  const both = deep && fixed.filter(f => f.pad).length > 1; // two pads and the tablet upright: his hands hold it at its sides, and between them, at the foot, one plot has room
  const hands = still ? [] : fixed.filter(f => f.pad).map(f => { const west = f.x + f.w / 2 < w / 2; if (both) return { x: west ? 0 : f.x + f.w / 2, y: f.y, w: west ? f.x + f.w / 2 : w - f.x - f.w / 2, h: h - f.y, soft: true }; return { x: west ? 0 : f.x, y: f.y, w: west ? f.x + f.w : w - f.x, h: h - f.y, soft: true }; }); fixed = [...fixed, ...hands]; // below a pad and beside it lies his hand
  const mode = still ? 2 : +slab, full = w - E.l - E.r, wide = deep ? [420, 385, 350, 315].map(q => Math.min(full, q * k)) : tall ? [slab ? Math.min(full, 420 * k) : full] : still ? [0.44 * w, 0.36 * w, 0.29 * w] : flown ? [Math.min((kind === 'wing' ? 0.31 : 0.25) * w, 400 * k), 0.21 * w] /* beside the button above that pad there is less room */ : [slab ? Math.min(0.31 * w, 400 * k) : Math.max(0.27 * w, 216 * k)], tries = [], most = list.length - +!!low1(list);
  // A second width can tuck beneath the view tabs alongside the key.
  // On a small phone it recovers a whole row of otherwise empty space.
  const upright = tall && still && !over && !slab && !film;
  if (upright) {
    const near = fixed.filter(b => b.y < h/3 && b.x > w/2);
    const beside = Math.min(...near.map(b => b.x)) - E.l - Math.round(6 * k);
    if (beside >= 230*k && beside < full) wide.push(beside);
  }
  for (let n = still ? Math.min(6, most) : slab || over ? 2 : 1; n > 0; n--) for (const f of still ? [1.4, 1.15, 1, 0.8, 0.7] : [1, 0.86, 0.76, 0.68]) for (const W of wide) { const r = rowsOf(list, n, page), high = ids => ids.map(id => Math.round((HIGH[id] || ROW)[mode] * f * k)), all = t => Math.round(t.reduce((a, b) => a + b, 0) + (AXIS + PAD) * k), tops = high(r.ids); tries.push({ ...r, tops, W: Math.round(W), own: all(tops), H: Math.max(...Array.from({ length: r.pages }, (_, p) => all(high(rowsOf(list, n, p).ids)))) /* room for the highest of the pages: all have the same number of parts, or one would be passed over */ }); }
  const low = side > 0 ? ['br', 'bl', 'tr', 'tl'] : ['bl', 'br', 'tl', 'tr'], at = still ? ['tl', 'tr', 'bl', 'br'] : tall ? ['tl', 'tr', ...low] : flown ? ['tl', 'tr', ...low] : slab ? [...low] : ['tl', ...low]; let r = null, T = null;
  const put = (t, all, how, water = false) => fit({ w, h, keep, fixed, top: sky && !water ? keep[1] : 0 /* the sky is for the plots */, gap: Math.round(6 * k), least: 0.3, ...(edge && { edge }), was: was?.first, ...how, boxes: [{ id: 'col', sizes: [[t.W, t.H]], at: water ? low : at, must: true, high: sky && !water }, ...(all ? stay : [])] });
  const gauge = (flown || deep && kind !== 'surf') && set !== 'board' ? others.filter(b => b.id === '.ins-gauge:nth-child(1)').map(b => b.id) : [], stay = others.filter(b => !gauge.includes(b.id)); // how deep the foil runs stands at its mast in the scene; the picture of it found no other place than on a button
  // A phone that lies: one column at the edge, the speed, the plots right under it, the button below. All with the same edge, and the plots never away from it: they stood right of the button with the high pages of "All" (user, release 45)
  const lies = !tall && !slab && !still && !over; if (lies) { const g6 = 6 * k, solid = fixed.filter(f => !f.soft || hands.includes(f)); let best = null;
    const plain = solid.filter(f => !f.pad && !hands.includes(f)), high = plain.filter(f => f.y < 0.12 * h), row = Math.max(0, ...high.map(f => f.y + f.h)); /* where nothing stands above the button at the edge (thumb on the left), the column begins as low as the row at the top ends */
    for (const f of [...plain.filter(f => f.y <= 0.25 * h), ...plain.filter(f => f.y > 0.5 * h).map(f => ({ ...f, y: 0, h: row }))]) { const west = f.x + f.w / 2 < w / 2; if (west ? f.x > 0.12 * w + E.l : f.x + f.w < 0.88 * w - E.r) continue; for (const W of [wide[0], 0.9 * wide[0]]) { const x = west ? f.x : f.x + f.w - W, y = f.y + f.h + g6, foot = Math.min(h - E.b, ...solid.filter(q => q !== f && q.y + q.h > y && q.x < x + W && q.x + q.w > x).map(q => q.y - g6)); /* under what stands there, down to the next thing */
      for (const s of [1, 0.92, 0.86, 0.8, 0.76, 0.68, 0.6]) { const q = rowsOf(list, 1, page), tops = q.ids.map(id => Math.round((HIGH[id] || ROW)[mode] * s * k)), own = Math.round(tops.reduce((a, b) => a + b, 0) + (AXIS + PAD) * k); if (own > foot - y) continue; if (!best || own > best.h + 8 * k || own > best.h - 8 * k && west && best.x > w / 2) best = { x: Math.round(x), y: Math.round(y), w: Math.round(W), h: own, t: { ...q, tops, W: Math.round(W), own, H: own } }; break; } } }
    const two = fixed.filter(f => f.pad).sort((a, b) => a.x - b.x); if (!best && two.length === 2) { const x0 = two[0].x + two[0].w + g6, x1 = two[1].x - g6, W = Math.min(wide[0], x1 - x0), q = rowsOf(list, 1, page); if (W > 170 * k) for (const s of [0.76, 0.68, 0.6]) { const tops = q.ids.map(id => Math.round((HIGH[id] || ROW)[mode] * s * k)), own = Math.round(tops.reduce((a, b) => a + b, 0) + (AXIS + PAD) * k); if (own > 0.3 * h && s > 0.6) continue; best = { x: Math.round((x0 + x1 - W) / 2), y: Math.round(h - Math.max(E.b, g6) - own), w: Math.round(W), h: own, t: { ...q, tops, W: Math.round(W), own, H: own } }; break; } } /* two pads leave no column: at the foot between his hands, low, so that he and his wing are free */
    if (best) { const { t, ...c } = best, q = fit({ w, h, keep, fixed: [...fixed, c], gap: Math.round(g6), least: 0.12, ...(edge && { edge }), was: was?.first, boxes: stay }); T = t; r = { ...q, at: { ...q.at, col: { ...c, size: 0 } } }; } }
  // The instruments of the page give way before the plots do. At the worst it stands over a part of the picture: this was asked for
  const few = both ? list.filter(id => (HIGH[id] || ROW)[mode] <= 142) : [], alone = !few.length ? [] : [1, 0.86, 0.76, 0.68, 0.5].flatMap(f => [385, 350, 315, 280].map(q => { const at = page % few.length, high = few.map(id => Math.round((HIGH[id] || ROW)[mode] * f * k)), foot = Math.round((AXIS + PAD) * k); return { ids: [few[at]], pages: few.length, page: at, tops: [high[at]], W: Math.round(q * k), own: high[at] + foot, H: Math.max(...high) + foot }; })); /* the others with a tap; the diagram and the feet from above are too high for it */
  if (deep) for (const t of [...alone, ...tries]) { const q = put(t, true, { was: null }, true), c = q.at.col; if (c && c.y >= keep[3]) { r = q; T = t; break; } } /* there first: in the sky it stood over his head */
  if (upright) {
    // A paused camera can move. Leave it a band across the water before
    // using another plot row. Allow for the tallest page when paging.
    const bottom = Math.min(h - E.b, ...fixed.filter(f => !f.soft && f.y > h/3).map(f => f.y));
    const enough = Math.min(w * .72, h * .35);
    let largest = 0;
    for (const t of tries) {
      const q = put(t, true, {keep:null, was:null}), c = q.at.col;
      if (!c) continue;
      const top = c.y + c.h + 6*k, gap = bottom - 6*k - top;
      if (gap <= largest) continue;
      const band = {x:E.l, y:top, w:full, h:gap};
      if (fixed.some(f => !f.soft && f.y < bottom && f.y + f.h > top)) continue;
      q.free = band;
      q.share = full * gap / (w*h);
      r = q; T = t; largest = gap;
      if (gap >= enough) break;
    }
  }
  if (!r) for (const how of over ? [{ keep: null, was: null }] : [{}, { least: 0.12, was: null }, { keep: null, was: null }]) { for (const t of tries) { const q = put(t, true, how); const c = q.at.col; if (c && (over || how.keep === null || !(c.x < keep[2] && c.x + c.w > keep[0] + 0.03 * w && c.y < keep[3] && c.y + c.h > keep[1]) /* not over him as long as there is another place, if only for a smaller one */)) { r = q; T = t; break; } } if (r) break; } if (!r) return { boxes: [], at: {}, col: null, more: null, page: 0, pages: 1, first: { at: {}, out: others.map(b => b.id), w, h, free: { x: 0, y: 0, w: 0, h: 0 }, worth: 0 }, free: { x: 0, y: 0, w: 0, h: 0 } };
  if (gauge.length) r = { ...r, out: [...r.out, ...gauge] };
  const at0 = r.at.col, col = r.at.col = { ...at0, h: T.own, y: at0.y > h / 2 ? at0.y + at0.h - T.own : at0.y }; let y = col.y + PAD * 0.6 * k; const boxes = T.ids.map((id, i) => { const b = { id, x: col.x, y, w: col.w, h: T.tops[i] }; y += b.h; return b; });
  return { boxes, col, at: r.at, more: T.pages > 1 ? col : null, page: T.page, pages: T.pages, first: r, free: r.free, share: r.share, worth: r.worth, best: r.best };
}
const words = (g, text, x, y, size, c = TEXT, align = 'left', weight = 500) => { g.font = `${weight} ${size}px ${FONT}`; g.fillStyle = c; g.textAlign = align; g.fillText(text, x, y); return g.measureText(text).width; }, fits = (g, text, x, y, size, room, c, weight = 500) => { g.font = `${weight} ${size}px ${FONT}`; return words(g, text, x, y, size * Math.min(1, room / g.measureText(text).width), c, 'left', weight); };
const card = (g, b, k) => { g.beginPath(); g.roundRect ? g.roundRect(b.x, b.y, b.w, b.h, 7 * k) : g.rect(b.x, b.y, b.w, b.h); g.fillStyle = BACK; g.fill(); };
const stroke = (g, c, wide, dash, k) => { g.strokeStyle = c; g.lineWidth = wide * k; g.setLineDash(dash.map(v => v * k)); g.stroke(); g.setLineDash([]); };
const lines = (g, text, x, y, room, size, c) => { g.font = `500 ${size}px ${FONT}`; let l = ''; for (const p of text.split(' ')) { if (l && g.measureText(l + ' ' + p).width > room) { words(g, l, x, y, size, c); y += size * 1.3; l = p; } else l = l ? l + ' ' + p : p; } if (l) words(g, l, x, y, size, c); return y; };

// The least and the most of a plot: as declared, and in steps of it where the ride goes beyond, so that it does not breathe
function reach(p, S, i0, i1, n = null) { let [a, b] = p.range; if (p.fixed || p.id === 'edge') return [a, b]; const mine = j => n === null || S.v(j, 'law.n') === n; /* the first plot: only while this law was his */ let j = i1; while (j > i0 && !mine(j)) j--; const wide = S.v(j, 'law.circle'), base = p.id === 'law' && wide === wide ? p.range.map(x => Math.round(10 * x * TIGHT / wide) / 10) : p.range; [a, b] = base; /* Curve: on a faster wave a full thumb is a larger circle, so fewer degrees in a metre. It fills the plot all the same */ for (const n of Object.keys(p.lines)) if (n !== 'lo' && n !== 'hi' && !(n === 'ask' && p.lines.lo && !(S.v(i1, 'law.helped') < 0.5) /* at Expert nobody cuts it off */) /* what is asked beyond the limit for a moment is cut off, or it makes all the rest flat */) for (let i = i0; i <= i1; i++) { if (!mine(i)) continue; const v = S.v(i, `${p.id}.${n}`); if (v < a || v > b) { const f = [1.5, 2, 3, 5, 10].find(f => (base[0] === 0 || v >= base[0] * f) && v <= base[1] * f) || 10; [a, b] = [base[0] * f, base[1] * f]; } } return [a, b]; }
// The rows from which on another law was his
const changes = (S, i0, i1) => { const o = []; let was = NaN; for (let j = i0; j <= i1; j++) { const n = S.v(j, 'law.n'); if (!has(n)) continue; if (has(was) && n !== was) o.push(j); was = n; } return o; };
// The row in which he fell, in the last seconds before row i, or -1
export const fell = (S, i) => { for (let j = Math.min(i, S.n); j > Math.max(S.from, i - 2 * SPAN * HZ); j--) if (S.v(j, 'fell') > 0 && !(S.v(j - 1, 'fell') > 0)) return j; return -1; };
// What went before it: the first line that passed its limit in the last LOOK s, and how long before
const LOOK = 2.5, SIGNS = [['Edge past what holds', (S, j) => S.v(j, 'used.got') >= 100], ['Off his balance', (S, j) => S.v(j, 'used.more') >= 90], ['Too slow', (S, j) => S.v(j, 'speed.ref') < 3], ['No weight on the board', (S, j) => S.v(j, 'legs.got') < 0.3]];
export function before(S, f) { let best = null, up = f - 1; while (up > S.from && !has(S.v(up, 'lean.got'))) up--; while (up > Math.max(S.from, f - (LOOK + 1) * HZ) && has(S.v(up - 1, 'lean.got'))) up--; /* since then he stands. As he jumps to his feet he hardly weighs on the board, and that is no cause */ for (const [name, is] of SIGNS) { let n = 0, c = 0; for (let j = f - 1; j > Math.max(S.from, f - LOOK * HZ, up + 0.5 * HZ); j--) if (is(S, j)) { n = f - j; c++; } else if (f - j - n > HZ) break; /* over for a second, and he rode on: that was not it */ if (c >= 3 && (!best || n > best[1])) best = [name, n]; } return best && { name: best[0], s: best[1] / HZ }; }
// What the law looks at just now, besides the thumb
const lawAt = (S, i) => LAWS.find(l => l.log === S.v(i, 'law.n'));
export function reads(S, i) { const l = lawAt(S, i); if (!l) return ''; const L = viewOf(l.id).reads.filter(q => has(S.v(i, q[0]))); return L.length ? `reads ${L.map(([id, name, unit]) => `${name} ${fine(S.v(i, id), unit)}${unit === '\u00b0' ? unit : ' ' + unit}`).join(', ')}` : 'reads only the thumb'; }
// One line about now: [colour, words]. What it says of the thumb is settled every HOLD rows, .4 s, from the most of the .4 s before: it was changed twice in .13 s, and nobody can read that. The mark in the scene does not wait
const HOLD = 24;
export function said(S, i, set = 'ride') {
  const f = fell(S, i); if (f > 0) { const b = before(S, f); return b ? [INK.less, `Just before: ${b.name[0].toLowerCase()}${b.name.slice(1)}, ${b.s.toFixed(1)} s`] : ['', '']; } /* only what the numbers show. Why he fell the page says, and two reasons at once contradict each other (docs/audit/shown.md, 10) */ if (!has(S.v(i, 'lean.got'))) return ['', has(S.v(i, 'veer.got')) ? 'Paddling' : 'He is not standing now'];
  if (set === 'board') { const k = i - i % HOLD; let near = 0; for (let j = Math.max(S.from, k - HOLD); j <= k; j++) near = Math.max(near, S.v(j, 'law.near') || 0); return near > 0.15 ? [INK.less, near > 0.5 ? 'Asks more than the water holds' : 'Asks nearly all the water holds'] : ['', '']; } // a warning of the water: at Expert no law stops there, so it is not told in Ride
  const rope = S.v(i, 'rope'), cut = S.v(i, 'law.helped') > 0 ? Math.abs(S.v(i, 'edge.in')) - Math.abs(S.v(i, 'edge.ask')) : 0; if (rope > 0) return ['', rope === 2 ? 'Behind the boat: the thumb asks for a place' : 'On the rope: the thumb asks for a place']; if (S.v(i, 'free') !== 1) return ['', S.kind && S.kind !== 'surf' ? 'More lean, more turn' : 'No thumb'];
  if (cut >= 0.75 && !lawAt(S, i)) return [INK.less, `The helper takes ${Math.round(cut)}\u00b0 of edge`]; const k = i - i % HOLD; return ['', !(Math.abs([k, i].map(j => S.v(j, 'thumb.in')).find(has)) >= 5) ? 'No thumb: no edge' : reads(S, i)]; /* what is asked and got stands at the curves, and only there */
}
// One part of the column. head: its name on a line of its own; in a low one it lies in the plot. The curves are named at their right ends, in their own colours: nobody has to look anything up
const NAMES = 78, WARM = 85, SHORT = { used: 'Used' };
function plot(g, B, S, t, i, k, open) {
  const last = i; if (S.v(i, 'fell') > 0) while (i > S.from && !has(S.v(i, 'lean.got'))) i--; // after the fall: the numbers of the last moment on the board
  const prone = B.id === 'law' && has(S.v(i,'veer.got')) && !has(S.v(i,'law.got'));
  const law = B.id === 'law' && !prone, now = law ? S.v(i, 'law.n') : 0, p = prone ? PLOT.veer : law ? lawPlot(now) : PLOT[B.id], s = SIZE * k, X = B.x + PAD * k, W = B.w - 2 * PAD * k, w = W - NAMES * k, i0 = Math.max(S.from, Math.floor((B.a - S.t0) * HZ)), i1 = Math.min(S.n, Math.ceil((B.b - S.t0) * HZ)), low = !open && B.h < 52 * k, took = B.id === 'edge' && S.v(i, 'law.helped') > 0 ? Math.abs(S.v(i, 'edge.in')) - Math.abs(S.v(i, 'edge.ask')) : 0, name = (low ? SHORT[p.id] || p.name : p.name) + (low && took >= 0.75 ? `: The start helps: ${Math.round(took)}\u00b0` : ''); let T = B.y + 3 * k; B.X = X; B.W = w;
  if (!low) { const y = B.y + s * 1.05, tell = B.top1 && !open ? said(S, last, B.water ? 'board' : 'ride') : null; let more = ''; if (tell && B.same && !tell[0] && lawAt(S, i)) tell[1] = 'the same for all six laws'; g.font = `650 ${s}px ${FONT}`; const x = X + fits(g, name, X, y, s, tell ? W : W - 34 * k, TEXT, 650) + 5 * k; g.font = `500 ${s}px ${FONT}`; const u = g.measureText(p.unit).width; words(g, p.unit, x, y, s, DIM); const z = took >= 0.75 ? `The start helps: ${Math.round(took)}\u00b0` : p.zero && !tell?.[1] ? p.zero : ''; if (z) fits(g, z, x + u + (p.unit === '\u00b0' ? 3 : 6) * k, y, s, X + W - x - u - 40 * k, DIM); if (tell?.[1]) { const at = x + u + 12 * k; if (!tell[0]) while (tell[1].includes(', ') && g.measureText(tell[1].replace(/\u2212?\d+/g, q => q.length < 3 ? '\u221288' : q)).width * 0.85 > X + W - at - 12 * k) { const q = tell[1].lastIndexOf(', '); more = tell[1].slice(q + 2) + (more && `, ${more}`); tell[1] = tell[1].slice(0, q); } /* what does not go in stands on a second line. Measured with room for longer numbers, or the plot would jump as they change */ if (tell[2] && g.measureText(tell[1]).width * 0.9 > X + W - at - 24 * k) tell[1] = tell[2]; if (tell[0]) { g.fillStyle = tell[0]; g.fillRect(at, y - s * 0.72, 8 * k, 8 * k); } fits(g, tell[1], at + (tell[0] ? 12 * k : 0), y, s, X + W - at - 12 * k, tell[0] ? TEXT : DIM); } if (more) fits(g, more, X, y + s * 1.15, s, W, DIM); T = y + 5 * k + (more ? s * 1.15 : 0); }
  if (open) { T = lines(g, p.say, X, T + s * 1.2, W, s, TEXT); T = lines(g, `${p.sym} \u2013 ${FRAMES[p.frame]}`, X, T + s * 1.4, W, s, DIM) + 8 * k; }
  B.top = T; const H = B.y + B.h - 4 * k - T, [lo, hi] = reach(p, S, i0, i1, law ? now : null), at = v => T + H * (1 - (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)), to = i => X + w * ((i / HZ + S.t0) - B.a) / (B.b - B.a); if (H < 8 * k) return;
  // He may take another law in the middle of a ride: what was asked before is drawn too, each in its own scale, with its name where it ends
  const own = {}, put = law ? (v, j) => { const n = S.v(j, 'law.n'); if (n === now) return at(v); const [a, b] = own[n] ||= reach(lawPlot(n), S, i0, i1, n); return T + H * (1 - (v - a) / (b - a)); } : at, turns = law ? changes(S, i0, i1) : [];
  g.save(); g.beginPath(); g.rect(X, T - 1.5 * k, w + 1, H + 3 * k); g.clip(); const across = (v, c, wide, dash) => { g.beginPath(); g.moveTo(X, at(v)); g.lineTo(X + w, at(v)); stroke(g, c, wide, dash, k); };
  if (p.lines.lo) { let on = false; const back = [], shut = () => { for (const q of back.reverse()) g.lineTo(...q); g.closePath(); back.length = 0; on = false; }; g.beginPath(); for (let j = i0; j <= i1; j++) { const a = S.v(j, `${p.id}.lo`), b = S.v(j, `${p.id}.hi`); if (!has(a) || !has(b)) { if (on) shut(); continue; } const q = to(j); on ? g.lineTo(q, put(b, j)) : g.moveTo(q, put(b, j)); on = true; back.push([q, put(a, j)]); } if (on) shut(); g.fillStyle = 'rgba(244,236,220,.09)'; g.fill(); }
  // His edge: from the water to him. And what the helper takes from the thumb. In the gauge: how much is used, warm when it is near the end
  const between = (a, b, c, how) => { g.fillStyle = c; g.globalAlpha = how; for (let j = i0; j < i1; j++) { const p0 = typeof a === 'string' ? S.v(j, a) : a(j), p1 = S.v(j, b); if (!has(p0) || !has(p1) || Math.abs(p1 - p0) < 0.3) continue; const y0 = at(p0), y1 = at(p1); g.fillRect(to(j), Math.min(y0, y1), to(j + 1) - to(j) + 0.3, Math.abs(y1 - y0)); } g.globalAlpha = 1; }; if (B.id === 'slope') between('slope.ref', 'slope.got', INK.ref, 0.35); const from = (given, ask) => j => { const v = S.v(j, given); return has(v) ? v : S.v(j, ask); }; if (p.id === 'veer') between('veer.ask', 'veer.got', INK.ask, 0.3); /* the hill holds a part of the wish back, orange; only from what is given on is it he who waits */ if (B.id === 'edge') { between('edge.ask', 'edge.given', INK.less, 0.5); between(from('edge.given', 'edge.ask'), 'edge.goes', INK.goes, 0.42); } if (law && LAWS.find(l => l.log === now)?.id !== 'line') { between('law.ask', 'act.waits.n', INK.less, 0.5); between(from('act.waits.n', 'law.ask'), 'law.goes', INK.goes, 0.42); } /* what is still to come */ if (B.id === 'lean') { between('lean.ask', 'lean.given', INK.less, 0.5); between(from('lean.given', 'lean.ask'), 'lean.goes', INK.goes, 0.42); between('lean.ref', 'lean.got', INK.got, 0.22); between('lean.ask', 'lean.in', INK.less, 0.65); } if (B.id === 'edge') between('edge.ask', 'edge.in', INK.less, 0.65);
  if (B.id === 'used') for (let j = i0; j < i1; j++) { const a = S.v(j, 'used.got'), v = Math.max(a, S.v(j, 'used.more')); if (!has(v)) continue; g.globalAlpha = v > WARM ? 0.75 : 0.3; g.fillStyle = v > WARM ? INK.less : a >= v ? INK.got : INK.more; g.fillRect(to(j), at(v), to(j + 1) - to(j) + 0.3, at(0) - at(v)); g.globalAlpha = 1; }
  { let from = -1; for (let j = i0; j <= i1 + 1; j++) { const light = j <= i1 && S.v(j, 'legs.got') < 0.3; if (light && from < 0) from = j; if (!light && from >= 0) { g.fillStyle = 'rgba(244,236,220,.16)'; g.fillRect(to(from), T, Math.max(k, to(j) - to(from)), H); from = -1; } } } // so light that his feet can do nothing
  if (B.id === 'drive') {
    for (let j=i0; j<=i1; j++) {
      const age=S.v(j,'release.ago');
      if (!has(age)) continue;
      const x=to(j-age*HZ/1000), y=at(S.v(j,'release.peak')), z=at(S.v(j,'release.cut'));
      g.fillStyle=INK.less;
      g.fillRect(x-k,Math.min(y,z),2*k,Math.max(3*k,Math.abs(y-z)));
    }
  } else if (p.lines.lo && p.lines.ask) for (let j = i0; j <= i1; j++) { const v = S.v(j, `${p.id}.ask`); if (v < S.v(j, `${p.id}.lo`) - 0.05 || v > S.v(j, `${p.id}.hi`) + 0.05) { g.fillStyle = INK.less; g.fillRect(to(j), T + H - 2.5 * k, Math.max(k, to(j + 1) - to(j)), 2.5 * k); } } // asked for more than the limit: a bar along the foot
  for (let q = Math.ceil(B.a - t); q <= B.b - t; q++) { const x = X + w * (q + t - B.a) / (B.b - B.a); g.beginPath(); g.moveTo(x, T); g.lineTo(x, T + H); stroke(g, 'rgba(244,236,220,.08)', 1, [], k); } if (lo <= 0 && hi > 0) across(0, 'rgba(244,236,220,.42)', 1, []); if (p.limit !== null) across(p.limit, INK.less, 1.5, [4, 3]);
  for (const [q, j] of turns.entries()) { const left = q ? to(turns[q - 1]) : X + 34 * k; g.beginPath(); g.moveTo(to(j), T); g.lineTo(to(j), T + H); stroke(g, BRIGHT.in, 1.5, [2, 3], k); const was = lawPlot(S.v(j - 1, 'law.n')).name; g.font = `500 ${s * 0.9}px ${FONT}`; if (g.measureText(was).width + 8 * k < to(j) - left) words(g, was, to(j) - 4 * k, T + s * 0.9, s * 0.9, DIM, 'right'); }
  for (const n of ['ref', 'more', 'got', 'goes', 'ask', 'in']) { if (!p.lines[n]) continue; let on = false, was = 0; g.beginPath(); for (let j = i0; j <= i1; j++) { const v = S.v(j, `${p.id}.${n}`); if (turns.includes(j)) on = false; if (!has(v) || n === 'in' && Math.abs(v - S.v(j, `${p.id}.ask`)) < 0.5 /* the thumb and what is asked are one: one line */) { on = false; continue; } on && !(p.id === 'path' && Math.abs(v - was) > 90) ? g.lineTo(to(j), put(v, j)) : g.moveTo(to(j), put(v, j)); on = true; was = v; } g.lineJoin = 'round'; stroke(g, INK[n], WIDE[n], DASH[n], k); }
  if (p.fixed) { let top = -1; for (let j = i0; j <= i1 + 1; j++) { const v = j <= i1 ? S.v(j, `${p.id}.got`) : NaN, out = v > hi || v < lo; if (out && (top < 0 || Math.abs(v) > Math.abs(S.v(top, `${p.id}.got`)))) top = j; if (!out && top >= 0) { const u = S.v(top, `${p.id}.got`) > hi, x = Math.min(to(top), X + w - 4 * k), y = u ? T : T + H, d = u ? 5 * k : -5 * k; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 3.5 * k, y + d); g.lineTo(x + 3.5 * k, y + d); g.closePath(); g.fillStyle = INK.got; g.fill(); top = -1; } } } // a fixed scale cuts the peaks: an arrow at each says that it went on
  { const f = fell(S, i1); if (f >= i0 && f > 0) { g.beginPath(); g.moveTo(to(f), T); g.lineTo(to(f), T + H); stroke(g, INK.less, 2, [], k); } } g.restore();
  // The numbers of the scale, in the plot at its left; the names at the right
  const z = s * 0.9, num = v => (v > 0 && lo < 0 ? '+' : '') + fine(v, p.unit === 'm/s' ? '' : p.unit), tag = (v, y, x = X + 2 * k, how = 'left') => { g.lineWidth = 3 * k; g.lineJoin = 'round'; g.strokeStyle = 'rgba(7,23,31,.8)'; g.font = `500 ${z}px ${FONT}`; g.textAlign = how; g.strokeText(v, x, y); words(g, v, x, y, z, DIM, how); };
  if (low) tag(name, T + z * 0.9); else { if (p.limit === null) tag(num(hi), T + z * 0.8); if (lo < 0 || H > 40 * k) tag(num(lo), T + H - 2 * k); const nought = B.id === 'lean' && H > 56 * k ? '0: no turn' : law && p.nought && H > 44 * k ? `0: ${p.nought}` : ''; if (nought) { let j = i0; const of = Object.keys(p.lines); while (j < i1 && !of.some(n => has(S.v(j, `${p.id}.${n}`)))) j++; g.font = `500 ${z}px ${FONT}`; const a = Math.min(1, Math.max(0, (to(j) - X - g.measureText(nought).width) / (8 * k))); if (a > 0) { g.save(); g.globalAlpha *= a; tag(nought, at(0) - 3 * k); g.restore(); } } /* only where no curve runs yet: it was written across them (user, release 45). It goes as they come */ } if (p.limit !== null) { const l = p.id === 'used' ? low ? 'slips' : '100: slips' : num(p.limit); low ? tag(l, at(p.limit) + z * 0.95, X + 0.36 * w) : tag(l, at(p.limit) + z * 1.05); }
  const step = s * 1.12, names = KEYS.filter(n => p.lines[n] && has(S.v(i, `${p.id}.${n}`)) && !(n === 'in' && p.lines.ask && Math.abs(S.v(i, `${p.id}.in`) - S.v(i, `${p.id}.ask`)) < (ROWS.get(p.id)?.includes('in') ? 0.4 : 0.9))).map(n => { const v = S.v(i, `${p.id}.${n}`); return { n, y: Math.max(T, Math.min(T + H, at(v))), l: `${list1(p) ? '' : (p.words[n] || WORD[n]) + ' '}${fine(v, p.unit)}${p.unit === '\u00b0' || p.unit === '%' ? p.unit : ''}` }; }), L = steady(p.id, names, q => q.n, q => q.y, 0.7 * step); while (low && step * L.length > H + 2 * k && L.some(q => q.n === 'goes')) L.splice(L.findIndex(q => q.n === 'goes'), 1); /* no room for three names here: this one stands in the plot of the law */
  if (L.length) { const top = Math.min(T, B.y + B.h - 3 * k - step * L.length) + step / 2, foot = Math.max(top + step * (L.length - 1), T + H - step / 2); L.forEach((q, j) => { q.y = Math.max(q.y, j ? L[j - 1].y + step : top); }); for (let j = L.length - 1; j >= 0; j--) L[j].y = Math.min(L[j].y, j < L.length - 1 ? L[j + 1].y - step : foot); for (const q of L) fits(g, q.l, X + w + 7 * k, q.y + s * 0.36, s, NAMES * k - 7 * k, BRIGHT[q.n], 650); }
}
const list1 = p => Object.keys(p.lines).filter(l => l !== 'lo' && l !== 'hi').length === 1;
// His feet from above, nose up: how far they reach, where the pressure should be and where it is
function deck(g, B, S, i, k) {
  const pad = 7 * k, s = SIZE * k, X = B.x + pad, W = B.w - 2 * pad; words(g, 'Pressure under his feet', X, B.y + pad + s * 0.75, s, TEXT, 'left', 650); words(g, 'from above, nose up', X + W, B.y + pad + s * 0.75, s, DIM, 'right'); const v = id => S.v(i, id); if (!has(v('across.lo'))) { words(g, 'He is not standing on the board now', X, B.y + pad + s * 2.4, s, DIM); return; }
  const T = B.y + pad + s * 2.6, H = B.y + B.h - pad - s * 0.9 - T, cx = B.x + B.w / 2, z = Math.min(H / 80, W / 90), cy = T + H / 2 + z * (v('along.lo') + v('along.hi')) / 2, at = (a, f) => [cx + z * a, cy - z * f], [x0, y0] = at(v('across.lo'), v('along.hi')), [x1, y1] = at(v('across.hi'), v('along.lo')); g.fillStyle = 'rgba(244,236,220,.12)'; g.fillRect(x0, y0, x1 - x0, y1 - y0); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); stroke(g, DIM, 1, [], k); g.beginPath(); g.moveTo(cx, T); g.lineTo(cx, T + H); stroke(g, FAINT, 1, [4, 4], k);
  g.beginPath(); let on = false; for (let j = Math.max(S.from, i - 30); j <= i; j++) { const a = S.v(j, 'across.got'), f = S.v(j, 'along.got'); if (!has(a)) continue; const q = at(a, f); on ? g.lineTo(...q) : g.moveTo(...q); on = true; } stroke(g, INK.got, 1.5, [], k); const keep = (a, f) => { const q = at(a, f); return [Math.min(X + W - 5 * k, Math.max(X + 5 * k, q[0])), Math.min(T + H, Math.max(T, q[1]))]; }, A = keep(v('across.ask'), v('along.ask')), O = keep(v('across.got'), v('along.got')); g.beginPath(); g.arc(...A, 6 * k, 0, 7); stroke(g, INK.ask, 2, [], k); g.beginPath(); g.arc(...O, 4 * k, 0, 7); g.fillStyle = INK.got; g.fill();
  words(g, `right ${fine(v('across.got') - v('across.ref'))}, fore ${fine(v('along.got') - v('along.ref'))} cm`, X, B.y + pad + s * 2.1, s, TEXT); words(g, `balance used ${fine(v('used.more'))} %`, X + W, B.y + pad + s * 2.1, s, TEXT, 'right'); g.beginPath(); g.moveTo(X, B.y + B.h - pad); g.lineTo(X + 20 * z, B.y + B.h - pad); stroke(g, DIM, 2, [], k); words(g, '20 cm', X + 20 * z + 4 * k, B.y + B.h - pad + s * 0.3, s * 0.9, DIM);
}
// The whole way as a diagram: each block takes what the one above gives. asked and got stand in it, now. The last word of each is its part in "How the controls work" (report-parts.js), for whoever taps the block. The line at the side: what he feels of his lean and of the board goes back to his feet
const WAY = [['Thumb asks', '%', 'thumb.in', 'edge.ask', 'in', 'ask', 'edge'], ['The hill gives', '\u00b0', 'edge.ask', 'edge.given', 'ask', 'less', 'judge'], ['Water \u2192 lean', '\u00b0', 'lean.ref', 'lean.given', 'ref', 'less', 'frames'], ['Lets it come', '\u00b0', 'lean.given', 'lean.goes', 'less', 'goes', 'balance'], ['Feet press', 'cm', 'across.ask', 'across.got', 'ask', 'got', 'act'], ['Board rolls', '\u00b0', 'roll.ask', 'roll.got', 'ask', 'got', 'lean'], ['Body leans', '\u00b0', 'lean.goes', 'lean.got', 'goes', 'got', 'balance'], ['Path bends', '\u00b0/s', 'turn.ask', 'turn.got', 'ask', 'got', 'edge']];
function chain(g, B, S, i, k, marks, still) {
  const pad = 7 * k, s = SIZE * k, X = B.x + pad, back = 16 * k, W = B.w - 2 * pad - back, T = B.y + pad + s * 1.6, row = (B.y + B.h - pad * 0.6 - T) / WAY.length, box = Math.min(row * 0.76, 24 * k), z = Math.min(s, box * 0.86), c1 = X + W - 74 * k, c2 = X + W - 28 * k; { const x = X + words(g, W < 230 * k ? 'Thumb to path' : 'From the thumb to the path', X, B.y + pad + s * 0.75, s, TEXT, 'left', 650) + 8 * k, said = 'tap a block'; g.font = `500 ${s}px ${FONT}`; if (still && x + g.measureText(said).width < c1 - 16 * k) words(g, said, x, B.y + pad + s * 0.75, s, DIM); } words(g, 'in', c1, B.y + pad + s * 0.75, s, DIM, 'right'); words(g, 'out', c2, B.y + pad + s * 0.75, s, DIM, 'right');
  WAY.forEach(([name, unit, a, b, inkA, inkB, told], n) => { const y = T + n * row, by = y + box / 2 + z * 0.35; g.beginPath(); g.rect(X, y, W, box); stroke(g, FAINT, 1, [], k); words(g, name, X + 5 * k, by, z, TEXT); words(g, fine(S.v(i, a)) + (unit === '%' ? ' %' : ''), c1, by, z, TEXT, 'right'); words(g, fine(S.v(i, b)), c2, by, z, TEXT, 'right', 650); words(g, unit === '%' ? '\u00b0' : unit, c2 + 3 * k, by, z, DIM); for (const [q, x, wide] of [[inkA, c1, unit === '%' ? 46 : 32], [inkB, c2, 32]]) { g.fillStyle = INK[q]; g.fillRect(x - wide * k, y + box * 0.3, 3 * k, box * 0.4); }
    marks.push({ id: a.split('.')[0], card: told, x: X, y, w: W, h: row }); if (n < WAY.length - 1) { const x = X + 14 * k, e = y + row; g.beginPath(); g.moveTo(x, y + box); g.lineTo(x, e); g.moveTo(x - 2.5 * k, e - 3 * k); g.lineTo(x, e); g.lineTo(x + 2.5 * k, e - 3 * k); stroke(g, DIM, 1, [], k); } });
  const mid = n => T + n * row + box / 2, x = X + W, e = x + back * 0.7; g.beginPath(); for (const n of [5, 6]) { g.moveTo(x, mid(n)); g.lineTo(e, mid(n)); } g.moveTo(e, mid(6)); g.lineTo(e, mid(4)); g.lineTo(x, mid(4)); g.moveTo(x + 3.5 * k, mid(4) - 2.5 * k); g.lineTo(x, mid(4)); g.lineTo(x + 3.5 * k, mid(4) + 2.5 * k); /* what board and body do goes back to his feet */ stroke(g, DIM, 1, [], k);
}
// Names side by side keep their order from picture to picture. Two marks that lie almost on each other change places many times a second, and their names flickered with them (user, release 40). Now one goes past the other only when it is `slack` px beyond it. what: which row of names, by itself
const ROWS = new Map();
export function steady(what, list, name, at, slack, rows = ROWS) {
  const was = rows.get(what) || [], old = list.filter(q => was.includes(name(q))).sort((a, b) => was.indexOf(name(a)) - was.indexOf(name(b)));
  for (const q of list.filter(q => !was.includes(name(q))).sort((a, b) => at(a) - at(b))) { const n = old.findIndex(o => at(o) > at(q)); old.splice(n < 0 ? old.length : n, 0, q); }
  for (let go = true; go;) { go = false; for (let j = 1; j < old.length; j++) if (at(old[j - 1]) > at(old[j]) + slack) { [old[j - 1], old[j]] = [old[j], old[j - 1]]; go = true; } }
  rows.set(what, old.map(name)); return old;
}
// The names of the marks in the scene (scopescene.js), each at its end. vp: the camera, as of the picture they stand on
// A name stays where it stood in the picture before, on that side, at that height and at that place of a long line, as long as there is room: SPOT, by what it names. Where it must go elsewhere it glides there, in about .2 s of the time that whoever looks sees go by, however many pictures that are.
// Each view has its own spots(), or a film that is made while the ride goes on would push the names of both about. now: s, by the clock of that view; after a pause or a jump they stand where they belong at once
export const spots = () => ({ at: new Map(), rows: new Map(), now: NaN }), GLIDE = 0.058;
const SPOTS = spots(), keyOf = q => q.track || q.act || (q.mark || '') + (q.rail || '') + q.text.split(' ')[0], blend = (a, b, t) => `rgb(${[1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t)).join()})`;
export function drawNames(g, w, h, k, names, vp, C = null, keep = [], { kept = SPOTS, now: clock = NaN, given = null } = {}) { // given: where they stood on the screen at this moment, for the film of what he saw: they are not placed anew, for with half the pictures one goes another way round; a name that had no place there (null) has none here; C: the column, no name goes over it; keep: the buttons, neither
  const gone = clock - kept.now, dt = clock === clock && kept.now === kept.now ? gone >= 0 && gone < 0.4 ? gone : Infinity : 1 / 60, part = 1 - Math.exp(-dt / GLIDE); kept.now = clock; if (given) for (const [row, r] of given.rows) kept.rows.set(row, r); const SPOT = kept.at, s = SIZE * k, on = [], put = [], now = new Map(), rank = q => q.act ? 2 : q.ink === 'ask' || q.ink === 'got' ? 0 : 1, gap = 6 * k;
  const hid = [], wide = C && C.w > 0.6 * w /* the card right across the top: a pole may end behind it, its name stands below */, seen = (p, pole) => { const W = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15]; if (!(W > 0.1)) return null; const x = w * (0.5 + 0.5 * (vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12]) / W), y = h * (0.5 - 0.5 * (vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13]) / W); return x < 0 || x > w || y < (pole ? -h : s) || y > h || C && !(pole && wide) && x > C.x - 20 * k && x < C.x + C.w + 20 * k && y > C.y && y < C.y + C.h + 18 * k ? null : { x, y }; };
  // A wide chart can cover the top of a scale. Keep the nearest
  // reading below its lower edge, never on top of the plotted lines.
  const reading = p => {
    const e = seen(p,true);
    return e && C && e.y >= C.y && e.y <= C.y + C.h + 18*k
      ? {x:e.x, y:C.y + C.h + s*1.5} : null;
  };
  const edge = (from, p) => { let a = 0, b = 1, e = null; for (let i = 0; i < 9; i++) { const m = (a + b) / 2, q = seen(from.map((u, j) => u + (p[j] - u) * m)); if (q) { e = q; a = m; } else b = m; } return e; }; // the tip lies outside the picture, as a fan beside him on an upright phone: the name stands where its line leaves it
  // Inside the picture, and beside a button rather than over it; where there is no place, no name
  const free = (x, y, w) => !keep.some(f => (!f.soft || f.said) && x + w / 2 > f.x - 4 && x - w / 2 < f.x + f.w + 4 && y > f.y - 4 && y - s < f.y + f.h + 4), open = (x, y, w) => free(x, y, w) && !(C && x + w / 2 > C.x - 4 && x - w / 2 < C.x + C.w + 4 && y > C.y - 4 && y - s < C.y + C.h + 4) /* and beside the plots: over them it was read as one of their own names. The poles have a row of their own, which keeps clear by itself */, side = (x, r) => Math.max(r / 2 + gap, Math.min(w - r / 2 - gap, x)), hits = (x, y, r, near = 1) => put.some(o => Math.abs(o.x - x) < (o.w + r) / 2 + 3 * k * near && Math.abs(o.y - y) < s * 1.05 * near), UPS = [0, -1, 1, -2, 2, -3, 3, -4, 4, -5, 5, -6, 6], glide = (was, at, e, x, y) => { const [a, b] = !('X' in was) || Math.hypot(was.X - x, was.Y - y) > 130 * k /* that is another place, or another picture */ ? [x - e.x, y - e.y] : was.at === at ? was.off : [was.X - e.x, was.Y - e.y], off = [a + (x - e.x - a) * part, b + (y - e.y - b) * part]; return { X: e.x + off[0], Y: e.y + off[1], off, at }; }, first = (was, list) => list.includes(was) ? [was, ...list] : list;
  // Keep the angle legs readable when a pad forces a caption back
  // over its own ray. Test the two screen axes and the segment normal.
  const rays=[];
  for (const q of names || []) {
    if (!(q.guide || q.mark === 'fan') || !q.from || (q.a ?? 1)<.05) continue;
    const a=seen(q.from), b=seen(q.p);
    if (!a || !b) continue;
    const dx=(b.x-a.x)/2, dy=(b.y-a.y)/2;
    rays.push({dx,dy,cx:a.x+dx,cy:a.y+dy});
  }
  const coversRay=(x,y,r,near)=>{
    const rx=r/2+3*k*near, ry=s/2+3*k*near;
    return rays.some(({cx,cy,dx,dy})=>{
      const u=x-cx, v=y-.38*s-cy;
      return Math.abs(u)<=rx+Math.abs(dx) && Math.abs(v)<=ry+Math.abs(dy)
          && Math.abs(dy*u-dx*v)<=rx*Math.abs(dy)+ry*Math.abs(dx);
    });
  };
  for (const q of [...names || []].sort((a, b) => rank(a) - rank(b)) /* asked and got first, where there is no room for all */) {
    if ((q.a ?? 1) < 0.05) continue; const key = keyOf(q), there = given?.at.get(key); if (there === null) continue; const was = SPOT.get(key) || {}; g.font = `650 ${s}px ${FONT}`; const r = g.measureText(q.text).width, o = q.from && seen(q.from); if (!q.to) { const e = seen(q.p, true); if (e && wide && e.y < C.y + C.h) e.y = C.y + C.h; if (e) on.push({ ...q, ...e, x0: e.x, y0: e.y, key, w: r }); continue; }
    const at = q.way ? first(was.at, q.way.map((_, i) => q.way.length - 1 - i).filter(i => i > 1 && !(i % 2))) : q.from ? first(was.at, [-1, -2, -3, -4]) /* its tip, or where that lies under a pad further in on its line */ : [-1]; let done = false;
    const under = p => { const W = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15]; if (!C || wide || !(W > 0.1)) return null; const x = w * (0.5 + 0.5 * (vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12]) / W), y = h * (0.5 - 0.5 * (vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13]) / W); return x > C.x - 20 * k && x < C.x + C.w + 20 * k && y > C.y && y < C.y + C.h + 18 * k ? { x, y } : null; }, tip0 = q.from && under(q.p), foot = tip0 && under(q.from), aside = foot ? { x: C.x + C.w / 2 < w / 2 ? C.x + C.w + gap : C.x - gap, y: tip0.y } : null; /* he and his marks are behind the plots: the names stand beside them, at the height of their marks */ if (tip0) { const o = under(q.from) || seen(q.from); if (o) hid.push([o, tip0, BRIGHT[q.ink] || TEXT, q.a ?? 1]); }
    for (const i of there ? [there.at, ...at] : at) { const tip = i < 0 ? q.p : q.way[i], e = i < -1 ? seen(q.from.map((u, j) => u + (tip[j] - u) * (1 + 0.22 * (i + 1)))) : seen(tip) || (q.beside && wide && !q.from && reading(tip)) || (i < 0 && o && q.from ? edge(q.from, tip) : i === -1 ? aside : null); if (!e) continue; let to = q.to; if (o && Math.abs(to) === 1) { const d = e.x - o.x; to = was.to && Math.abs(d) < 14 * k ? was.to : Math.abs(d) > 4 ? Math.sign(d) : to; } if (e === aside) to = C.x + C.w / 2 < w / 2 ? 1 : -1; const as = there && i === there.at && there.n !== undefined ? there : null; if (as) to = as.to; // A scale across the torso needs room for the rider and for its
      // bars. If a chart leaves only one side clear, use it for both.
      const space = gap + (q.beside ? 14*k : 0), y0 = e.y + s * 0.35;
      if (q.beside && !as) {
        const clear = sign => {
          const centre = e.x + sign * (r / 2 + space);
          return centre >= r/2+gap && centre <= w-r/2-gap && open(centre,y0,r);
        };
        if (!clear(to) && clear(-to)) to = -to;
      }
      const x0 = side(e.x + to * (r / 2 + space), r), xs = first(was.dx, [0, ...[0.25, 0.5, 0.75, 1, 1.25].flatMap(f => [-to * f, to * f])]);
      // A clear spot from the last frame may travel beyond the viewport
      // as the rail changes. Reposition the label before accepting it again.
      let fallback = null;
      const ok = (dx, n, near = 1) => {
        const x = side(x0 + dx * 90 * k, r), y = y0 + n * s * 0.55;
        if (!(y >= s+gap && y <= h-gap && open(x,y,r) && !hits(x,y,r,near))) return false;
        if (!rays.length || !coversRay(x,y,r,near)) return true;
        fallback ??= [dx,n];
        return false;
      }, home = (dx, n) => Math.hypot(dx * 90 * k, n * s * 0.55), far = (dx, n) => was.n === undefined || was.dx === undefined ? 0 : Math.hypot((dx - was.dx) * 90 * k, (n - was.n) * s * 0.55) + 0.3 * Math.hypot(dx * 90 * k, n * s * 0.55); let spot = as && [as.dx, as.n], least = Infinity;
      const stays = !spot && was.n !== undefined && was.dx !== undefined && ok(was.dx, was.n, 0.7) /* where it stood it may be touched a little, before it goes elsewhere */, out = stays ? home(was.dx, was.n) : 0; if (stays) spot = [was.dx, was.n]; if (stays && out > 2.5 * s && (was.rest || 0) > 0.6 /* s: it is read before it goes again, or it went back and forth */) { /* it had to go far from its mark: back, when there is a place much nearer, with room about it */ let near = out - 1.8 * s; for (const dx of xs) for (const n of UPS) { const d = home(dx, n); if (d < near && ok(dx, n, 1.4)) { spot = [dx, n]; near = d; } } } if (!stays && !as) for (const dx of xs) { for (const n of UPS) { const d = far(dx, n); if (d < least && ok(dx, n)) { spot = [dx, n]; least = d; } } if (spot && was.n === undefined) break; } // the nearest free place from where it stands, up or aside: only up or down, a name bounced over and under the others as they went past
      // An anchored pair can be exactly under a coaching hint on a narrow
      // phone. Try just past its edges before dropping either measurement.
      if (!spot && !as && (fallback || q.beside && keep.some(f => f.said))) {
        for (const n of [-7,7,-8,8,-9,9,-10,10,-11,11,-12,12]) {
          const dx = xs.find(dx => ok(dx,n));
          if (dx !== undefined) { spot=[dx,n]; break; }
        }
      }
      // On a short phone the key can occupy one half of the picture and
      // the thumb the other. A label can straddle the pad even if the
      // measured point is clear. Try the nearest free strip for readings
      // that otherwise disappear behind the pad and coaching text.
      if (!spot && !as && q.readout) {
        for (const pad of keep) {
          if(!pad.pad || e.x+r/2 < pad.x || e.x-r/2>pad.x+pad.w) continue;
          if (pad.w > .7*w) {
            // Portrait. Only a strip above the pad can be free. Try the
            // near edge of each obstacle so a narrow row can still fit.
            const xs=[side(e.x,r),gap+r/2,w-gap-r/2];
            for (const f of keep) {
              if(f.pad) continue;
              xs.push(f.x-gap-r/2,f.x+f.w+gap+r/2);
            }
            for(let y=pad.y-gap;y>s+gap;y-=s*1.2){
              const n=(y-y0)/(s*.55);
              const x=xs.find(x=>x>=gap+r/2 && x<=w-r/2-gap && ok((x-x0)/(90*k),n));
              if (x!==undefined){spot=[(x-x0)/(90*k),n];break;}
            }
            if(spot) break;
            continue;
          }
          const x=pad.x+pad.w/2 < w/2 ? pad.x+pad.w+gap+r/2 : pad.x-gap-r/2;
          if(x<r/2+gap || x>w-r/2-gap)continue;
          const dx=(x-x0)/(90*k);
          for(let j=0; j<=Math.ceil(h/s); j++){
            const n=2.5*(j%2 ? -(j+1)/2 : j/2), y=y0+n*s*.55;
            if (y>s+gap && y<h-gap && ok(dx,n)) {spot=[dx,n];break;}
          }
          if(spot) break;
        }
      }
      // A ray can pass under text if it is the only way to retain a reading.
      if (!as) spot ??= fallback;
      if (spot) { const [dx, n] = spot, x = side(x0 + dx * 90 * k, r), y = y0 + n * s * 0.55, G = glide(was, i, e, x, y); put.push({ ...q, key, x, y, X: side(G.X, r), Y: G.Y, w: r }); now.set(key, { to, dx, n, rest: was.dx === dx && was.n === n && was.to === to ? (was.rest || 0) + (dt < 1 ? dt : 0) : 0, ...G }); done = true; break; } if (done) break; }
  }
  const across = p => w * (0.5 + 0.5 * (vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12]) / Math.max(0.1, vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15])); // where the poles stood when they were last clearly apart, so that ride, replay and film say it in one order
  // The poles: their names side by side above them, no two in one place. What he asks and has in one row, what they are told from in the row above: these stand still, and the others swing past below
  let high = Infinity; const least = C && C.y + C.h / 2 < Math.min(...on.map(q => q.y)) && on.some(q => q.x > C.x - 60 * k && q.x < C.x + C.w + 60 * k) ? C.y + C.h + s * 2.6 : s * 2.4; /* not over the plots, where these are above him; with the plots below him, at the lower left, there is nothing to keep clear of: until release 42 the names fell out of the picture there */ for (const [row, list] of [['poles', on.filter(q => rank(q) === 0)], ['zeros', on.filter(q => rank(q) === 1)]]) { const tips = steady(row, list, q => q.key, q => list.every(o => o.as) ? across(q.as) : q.x, (!list.every(o => o.as) ? 16 : list.every(o => o.ink === 'ask' || o.ink === 'got') ? 0 /* these two stand as the ride last had them clearly apart, by its log: that alone is their order, or a picture that comes first has another one than those before it, where the camera looks along between them */ : 2) * k, kept.rows); if (!tips.length) continue; const gap = 9 * k, all = tips.reduce((a, q) => a + q.w + gap, -gap); let x = side(tips.reduce((a, q) => a + q.x, 0) / tips.length, all) - all / 2, y = Math.max(high < Infinity ? least - s * 1.25 : least, Math.min(high - s * 1.25, Math.min(...on.map(q => q.y)) - gap)); for (let n = 0; n < 6 && !free(x + all / 2, y, all); n++) y -= s * 0.6; high = y; for (const q of tips) { const G = glide(SPOT.get(q.key) || {}, -1, q, x + q.w / 2, y); put.push({ ...q, x: x + q.w / 2, y, X: G.X, Y: G.Y }); now.set(q.key, G); x += q.w + gap; } }
  // Where they are drawn, on their way, no name covers another: the less important one goes up or down by what is needed, stays on that side, and has to be well past before it comes back. Where there is no room for that it fades
  const set = [], order = q => q.act ? 2 : q.ink === 'ask' || q.ink === 'got' ? 0 : 1; for (const q of [...put].sort((a, b) => order(a) - order(b))) { const G = now.get(q.key), old = SPOT.get(q.key), there = given?.at.get(q.key), was = there ? there.push || 0 : old?.push || 0, room = (was ? 10 : 2) * k, sign = Math.sign(was) || 1, ok = y => y > s && y < h && ((q.to ? open : free)(q.X, y, q.w) || !(q.to ? open : free)(q.X, q.Y, q.w)) && !set.some(o => Math.abs(o.X - q.X) < (o.w + q.w) / 2 + room && Math.abs(o.Y - y) < s * 1.08); let n = there ? there.fits === false ? NaN : was : ok(q.Y) ? 0 : NaN; for (let i = 1; n !== n && !there && i <= 26; i++) for (const v of [sign * i, -sign * i]) if (n !== n && ok(q.Y + v * 0.1 * s)) n = v * 0.1; G.push = n === n ? n : was; G.fits = n === n; G.seen = n === n ? Math.min(1, (old ? old.seen ?? 1 : q.rail && SPOT.size ? 0 /* the fan has changed sides */ : 1) + dt / 0.15) : Math.max(0, (old ? old.seen ?? 1 : 0) - dt / 0.15); q.a = (q.a ?? 1) * G.seen; q.Y += G.push * s; if (n === n) set.push(q); }
  // Unplaced names fade at their former offset. A moving projection
  // can take that offset across a current reading before the fade ends.
  // Keep the fade only where there is room at the final paint position.
  for (const q of put) {
    if (now.get(q.key)?.fits !== false) continue;
    if (set.some(o => Math.abs(o.X-q.X) < (o.w+q.w)/2+2*k &&
        Math.abs(o.Y-q.Y) < s*1.08)) q.a=0;
  }
  SPOT.clear(); for (const [a, b] of now) SPOT.set(a, b);
  if (hid.length) { g.save(); g.beginPath(); g.rect(C.x, C.y, C.w, C.h); g.clip(); for (const [o, e, c, a] of hid) { g.globalAlpha = 0.7 * Math.min(1, a); g.beginPath(); g.moveTo(o.x, o.y); g.lineTo(e.x, e.y); stroke(g, c, 1.6, [], k); } g.restore(); } // the lines of the scene lie under the plots and could not be seen there: thin, over them
  for (const q of [...put.filter(q => !set.includes(q)), ...set]) { if (q.a < 0.02) continue; const c = q.tint > 0.02 ? blend(TEXT, BRIGHT.less, Math.min(1, q.tint)) : BRIGHT[q.ink] || TEXT; g.save(); g.globalAlpha *= Math.min(1, (q.a ?? 1) * 3); if (!q.to) { g.beginPath(); g.moveTo(q.x0, q.y0); g.lineTo(q.X, q.Y + 3 * k); stroke(g, c, 1, [], k); } g.font = `650 ${s}px ${FONT}`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 3.5 * k; g.strokeStyle = 'rgba(7,23,31,.85)'; g.strokeText(q.text, q.X, q.Y); words(g, q.text, q.X, q.Y, s, c, 'center', 650); g.restore(); }
  return put;
}
// room: what arrange() needs to know of the picture: { fixed, others, edge, side, page, was }. boxes.plan is what came of it
export function drawScope(g, w, h, t, S, { set = 'ride', k = Math.min(w, h) / 390, room = {}, plan = null, ahead = 0, view = null, open = null, still = false } = {}) {
  const i = S.at(t); if (i < 0) return []; const end = Math.min(t + ahead, S.time(S.n)), b = Math.max(t, end); plan ||= arrange({ w, h, k, set, kind: S.kind, law: S.v(i, 'law.id'), still, ...room }); const C = plan.col, marks = [], span = B => { B.a = view ? view[0] : b - SPAN; B.b = view ? view[1] : b; return B; }; let boxes = plan.boxes.map(B => span({ ...B })); if (!C) return boxes; g.save(); g.textBaseline = 'alphabetic'; g.lineCap = 'butt'; let back = C;
  if (PLOT[open]) { const high = Math.max(C.h, 236 * k), W = Math.min(w - 16, Math.max(C.w, 400 * k)); back = { x: Math.min(C.x, w - 8 - W), y: Math.max(8, Math.min(C.y, h - 8 - high)), w: W, h: high }; boxes = [span({ id: open, x: back.x, y: back.y + PAD * 0.6 * k, w: W, h: high - (AXIS + PAD) * k })]; } card(g, back, k);
  boxes.forEach((B, n) => { B.top1 = !n && (B.id === 'law' || B.id === 'lean' || set === 'board'); B.water = set === 'board'; B.same = set === 'feet'; if (n) { g.beginPath(); g.moveTo(B.x + PAD * k, B.y); g.lineTo(B.x + B.w - PAD * k, B.y); stroke(g, FAINT, 1, [], k); } if (B.id === 'deck') deck(g, B, S, i, k); else if (B.id === 'chain') chain(g, { ...B, h: B.h + (boxes.length > 1 ? 0 : AXIS * k) },  S, i, k, marks, still); else plot(g, B, S, t, i, k, B.id === open); });
  // One axis of time for all, and one line for now
  const P = boxes.filter(B => B.W), s = SIZE * k * 0.92, y = back.y + back.h - 5 * k; if (P.length) { const { X, W, a, b } = P[0], at = q => X + W * (q - a) / (b - a), x = at(t); if (x <= X + W + 1) { g.beginPath(); for (const B of P) { g.moveTo(x, B.top); g.lineTo(x, B.y + B.h); } stroke(g, TEXT, 1.5, [], k); } for (const j of changes(S, Math.max(S.from, Math.floor((a - S.t0) * HZ)), Math.min(S.n, Math.ceil((b - S.t0) * HZ)))) { const x = at(S.time(j)), y0 = back.y + back.h - AXIS * k; if (x < X || x > X + W) continue; g.beginPath(); g.moveTo(x - 4 * k, y0 + 5 * k); g.lineTo(x + 4 * k, y0 + 5 * k); g.lineTo(x, y0 - 1 * k); g.fillStyle = BRIGHT.in; g.fill(); } /* there he took another law */ for (let q = -20; q < 20; q += 2) { const x = at(t + q); if (x < X + 9 * k || x > X + W + 1) continue; words(g, q ? `${q < 0 ? '\u2212' : '+'}${Math.abs(q)} s` : S.v(i, 'fell') > 0 ? 'fell' : 'now', x, y, s, q ? DIM : TEXT, 'center', q ? 500 : 650); } }
  if (plan.pages > 6 && !open) words(g, `${plan.page + 1} of ${plan.pages}`, back.x + back.w - PAD * k, y, s, TEXT, 'right'); else if (plan.pages > 1 && !open) { const n = plan.pages, z = 3 * k, x0 = back.x + back.w - PAD * k - (n - 1) * 3.4 * z - z; for (let q = 0; q < n; q++) { g.beginPath(); g.arc(x0 + q * 3.4 * z, y - s * 0.32, z * 0.9, 0, 7); g.fillStyle = q === plan.page ? TEXT : 'rgba(244,236,220,.35)'; g.fill(); } }
  g.restore(); boxes.marks = marks; boxes.plan = plan; return boxes;
}
