// Where the boxes over the picture go: so that none lies on another, and the largest empty rectangle about the surfer is as large as it can be. Numbers only, no page
//   fit({ w, h, edge: { t, r, b, l }, gap, keep: [x0, y0, x1, y1], fixed: [{ x, y, w, h, soft }], boxes: [{ id, sizes: [[w, h], ...], at: ['tl', 'tr', 'bl', 'br'] }], was })
//     keep: where he is; the empty rectangle always holds it. null: no rectangle, only places. fixed: what stays where it is; soft: boxes keep clear of it, the rectangle need not, as for a line that comes and goes
//     boxes: the most important first. sizes: the best first, the last is the least. at: the corners it may begin from, the best first. was: what came out last time: it stays, unless the new one is clearly better
//     high: as near to the top or the foot as it goes, how far in does not matter
//     must: a box that comes in even when not all do; for it the last of the others goes
//     top: what is free above this line, px, counts for nothing
//     least: of the largest rectangle there could be, what the boxes must leave
//   gives { at: { id: { x, y, w, h, size } }, out: [ids with no room], free: { x, y, w, h }, share: of the screen that is free, best: what it would be with no boxes at all }
// How: not the boxes are tried, but the empty rectangle. The largest first; the first that leaves room for all boxes about it is the best there is, for boxes that are put in one after the other
const GOOD = 0.65, LEAST = 0.55, STAY = 0.9, TRIES = 40; // of the largest rectangle without any boxes: with this much left the larger sizes are kept; no box is worth more than this; and how much of the best one a place found before may lack and still stay [T, all three]; how many rectangles are tried of one size
const hits = (a: Rect, x: number, y: number, w: number, h: number) => a.x < x + w && a.x + a.w > x && a.y < y + h && a.y + a.h > y;
export interface Rect { x: number; y: number; w: number; h: number }
export interface Fixed extends Rect { soft?: boolean; pad?: boolean; said?: boolean /* words in the picture: no name goes over them (scopeview.js) */ }
export interface Part { id: string; sizes: number[][]; at?: string[]; high?: boolean; must?: boolean }
export interface Placed extends Rect { size: number }
export interface Edge { t: number; r: number; b: number; l: number }
// at, out, free, share, best: see above; w, h: of the picture it is for
export interface Fitted { at: Record<string, Placed>; out: string[]; free: Rect; share: number; worth?: number; best: number; w: number; h: number; bare?: boolean }
interface Whole { w: number; h: number; keep: number[] | null; boxes: Part[]; gap: number; edge: Edge; fixed: Fixed[]; was?: Fitted | null; least: number; top: number }
export type Asked = Pick<Whole, 'w' | 'h' | 'keep' | 'boxes'> & Partial<Whole>;

const worth = (r: Rect, top: number) => r.w * Math.max(0, r.y + r.h - Math.max(r.y, top));
const LESS = Array.from({ length: 121 }, (_, i) => [i % 11 / 10, Math.floor(i / 11) / 10]).sort((a, b) => (1 - b[0]) * (1 - b[1]) - (1 - a[0]) * (1 - a[1]) || a[1] - b[1]); // how much less of him in width and height, the most of him first
// The empty rectangles there may be, each with room for whole boxes or up to something that is fixed at its sides
function rectangles({ w, h, edge, gap, fixed, boxes, keep, top }: Whole): Rect[] {
  if (!keep) return [{ x: -99, y: -99, w: 0, h: 0 }];
  const [X0, Y0, X1, Y1] = [edge.l, edge.t, w - edge.r, h - edge.b], hard = fixed.filter(f => !f.soft), wide = new Set<number>(), high = new Set<number>(); for (const b of boxes) for (const [bw, bh] of b.sizes) { wide.add(Math.round(bw)); high.add(Math.round(bh)); }
  const pick = (all: number[], a: number, b: number, n: number) => { const L = [...new Set(all.map(Math.round))].filter(v => v >= a && v <= b).sort((p, q) => p - q); while (L.length > n) { let at = 1, d = 1e9; for (let i = 1; i < L.length - 1; i++) if (L[i + 1] - L[i - 1] < d) { d = L[i + 1] - L[i - 1]; at = i; } L.splice(at, 1); } return L; }, sides = [...wide].flatMap(v => [v, 2 * v + gap]), rows = [...high].flatMap(v => [v, 2 * v + gap, 3 * v + 2 * gap]);
  for (const [sx, sy] of LESS) { // he may stand behind a pad or a button: then as much of him as goes, his head last
    const cx = (keep[0] + keep[2]) / 2, cy = keep[1], K = [keep[0] + (cx - keep[0]) * sx, cy, keep[2] + (cx - keep[2]) * sx, keep[3] + (cy - keep[3]) * sy].map(Math.round);
    const xa = pick([X0, K[0], ...sides.map(v => X0 + v + gap), ...hard.map(f => f.x + f.w + gap)], X0, K[0], 8), xb = pick([X1, K[2], ...sides.map(v => X1 - v - gap), ...hard.map(f => f.x - gap)], K[2], X1, 8), ya = pick([Y0, K[1], ...rows.map(v => Y0 + v + gap), ...hard.map(f => f.y + f.h + gap)], Y0, K[1], 8), yb = pick([Y1, K[3], ...rows.map(v => Y1 - v - gap), ...hard.map(f => f.y - gap)], K[3], Y1, 7), L: Rect[] = [];
    for (const x of xa) for (const r of xb) for (const y of ya) for (const b of yb) if (r > x && b > y && !hard.some(f => hits(f, x, y, r - x, b - y))) L.push({ x, y, w: r - x, h: b - y }); if (L.length) return L.sort((a, b) => worth(b, top) - worth(a, top) || b.w * b.h - a.w * a.h);
  } return [];
}

// One box after the other goes to the first place from its corner: along the edge first, then further in. miss: go on without those that find none
function pack({ w, h, edge, gap, fixed, boxes }: Whole, R: Rect, level: number, miss: boolean) {
  const on: Rect[] = [...fixed, R], at: Record<string, Placed> = {}, out: string[] = [], X0 = edge.l, Y0 = edge.t, X1 = w - edge.r, Y1 = h - edge.b;
  for (const b of boxes) { const size = Math.min(level, b.sizes.length - 1), [bw, bh] = b.sizes[size]; let found = null as Placed | null;
    for (const c of b.at || ['tl', 'tr', 'bl', 'br']) { const top = c[0] === 't', left = c[1] === 'l', xs = [0]; for (const o of on) if (o !== R) xs.push(left ? o.x + o.w + gap - X0 : X1 - o.x + gap); xs.sort((p, q) => p - q); let last = -1;
      for (const d of xs) { if (d < 0 || d === last) continue; last = d; const x = left ? X0 + d : X1 - d - bw; if (x < X0 - 0.5 || x + bw > X1 + 0.5) break; let y = top ? Y0 : Y1 - bh;
        for (let n = 0; n <= on.length && y >= Y0 - 0.5 && y + bh <= Y1 + 0.5; n++) { let o = null as Rect | null; for (const q of on) if (hits(q, x - gap + 0.5, y - gap + 0.5, bw + 2 * gap - 1, bh + 2 * gap - 1)) { o = q; break; } if (!o) { if (!found || (top ? y < found.y - 0.5 : y > found.y + 0.5)) found = { x, y, w: bw, h: bh, size }; break; } y = top ? o.y + o.h + gap : o.y - gap - bh; } if (found && !b.high) break; } if (found) break; }
    if (found) { at[b.id] = found; on.push(found); } else if (miss) out.push(b.id); else return null; }
  return { at, out };
}

// As many as go in, and those that must
function most_(q: Whole, R: Rect, level: number) {
  for (let boxes = q.boxes, off: string[] = [];;) { const p = pack({ ...q, boxes }, R, level, true)!; if (!p.out.some(id => boxes.find(b => b.id === id)!.must)) return { at: p.at, out: [...p.out, ...off] }; const last = boxes.findLast(b => !b.must && p.at[b.id]); if (!last) return { at: p.at, out: [...p.out, ...off] }; off = [...off, last.id]; boxes = boxes.filter(b => b !== last); }
}
export function fit(q: Asked): Fitted {
  q = { gap: 6, edge: { t: 8, r: 8, b: 8, l: 8 }, fixed: [], was: null, top: 0, ...q, least: q.least || LEAST }; const all = q.w * q.h, L = rectangles(q as Whole), area: (r: Rect) => number = r => worth(r, q.top!); if (!L.length) return { at: {}, out: q.boxes.map(b => b.id), free: { x: 0, y: 0, w: 0, h: 0 }, share: 0, best: 0, w: q.w, h: q.h };
  const best = area(L[0]), deep = Math.max(1, ...q.boxes.map(b => b.sizes.length)), need: (l: number) => number = l => q.boxes.reduce((s, b) => { const z = b.sizes[Math.min(l, b.sizes.length - 1)]; return s + z[0] * z[1]; }, 0), tight = all - q.fixed!.filter(f => !f.soft).reduce((s, f) => s + f.w * f.h, 0); let r = null as Fitted | null;
  // The smaller the rectangle, the more goes in about it, nearly always, but not quite: so first some all over the list, then those between the last that failed and the first that went, by halving
  const till: (part: number) => number = part => { let n = L.length; while (n && area(L[n - 1]) < best * part) n--; return n; }, all_ = (n: number, l: number) => {
    const go: (i: number) => ReturnType<typeof pack> = i => area(L[i]) + need(l) > tight ? null : pack(q as Whole, L[i], l, false), step = Math.max(1, n * Math.max(1, q.boxes.length / 8) / TRIES) /* many boxes: each try costs more */; let i = -1, lo = 0, p = null as ReturnType<typeof pack>; for (let j = 0; j < n && !p; j += step) { const m = Math.floor(j); p = go(m); if (p) i = m; else lo = m + 1; } if (!p && n) { p = go(n - 1); i = n - 1; } if (!p) return null;
    while (lo < i) { const m = lo + i >> 1, t = go(m); if (t) { p = t; i = m; } else lo = m + 1; } return { ...p, free: L[i] } as Fitted; };
  for (let l = 0; l < deep && !r; l++) r = all_(till(l < deep - 1 ? Math.max(GOOD, q.least!) : q.least!), l);
  if (!r) { let most = -1; const n = till(q.least!), step = Math.max(1, (n - 1) / 11), tries = []; for (let j = 0; j < n; j += step) tries.push(L[Math.round(j)]); if (q.top) { const all = L.slice(0, n), y = Math.max(...all.map(r => r.y)); tries.unshift(...all.filter(r => r.y === y).slice(0, 9)); } /* those that leave all of the sky */ for (const R of tries) { const p = most_(q as Whole, R, deep - 1)!, v = q.boxes.reduce((s, b, i) => s + (p.at[b.id] ? 1 + 1 / (i + 1) : 0), 0); if (v > most + 1e-9) { most = v; r = { ...p, free: R } as Fitted; } } } // not all go in: as many as can, the first ones before the others; and of the same number the largest rectangle
  r!.w = q.w; r!.h = q.h; r!.share = r!.free.w * r!.free.h / all; r!.worth = area(r!.free) / all; r!.best = best / all; return q.keep && stays(q as Whole, r!) || r!;
}
// What stood so before stays, if it is still right and not much worse: or a word that grows would throw everything about
function stays(q: Whole, r: Fitted) {
  const { was, boxes, fixed, keep } = q; if (!was || was.w !== q.w || was.h !== q.h || was.out.length > r.out.length || was.out.length + Object.keys(was.at).length !== boxes.length) return null; const on = Object.values(was.at), F = was.free;
  for (const b of boxes) { const p = was.at[b.id]; if (!p) { if (!was.out.includes(b.id)) return null; continue; } const z = b.sizes[p.size]; if (!z || z[0] > p.w + 0.5 || z[1] > p.h + 0.5 || p.size > (r.at[b.id]?.size ?? 9)) return null; if (fixed.some(f => hits(f, p.x, p.y, p.w, p.h))) return null; }
  if (fixed.some(f => !f.soft && hits(f, F.x, F.y, F.w, F.h)) || on.some(p => hits(p, F.x, F.y, F.w, F.h)) || was.worth! < r.worth! * STAY || !(F.x < (keep![0] + keep![2]) / 2 && F.x + F.w > (keep![0] + keep![2]) / 2)) return null; return was;
}
