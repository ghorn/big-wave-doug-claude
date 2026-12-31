// The chart under the map: which part of each place to show, depth colours, contour lines, and the maths between metres and pixels.
// No page and no canvas here, so all of it runs under Node. src/minimap.js puts it on screen. docs/MAP.md says what is measured and what is chosen.
import { SHOREWARD } from './wind.js'; import * as Ground from './ground.js';
import type { SeaFloor } from './floor.js';
interface ChartInfo { small: number[]; large: number[]; tides: number[]; levels: number[]; few: number[]; credit?: string; names: [x: number, z: number, text: string, kind: string][] }
// A line on the map is x, z, x, z, ... in metres; those of one depth
export interface Contour { depth: number; lines: Float32Array[] }
export interface Chart { shore: Float32Array[] | null; levels: Contour[]; w: number; h: number; m: number }
export interface ChartView { x: number; z: number; mpp: number; w: number; h: number; turn: number; c: number; s: number }
// Arrays kept from one picture to the next
export interface Spare { H?: Float32Array; S?: Float32Array; T?: Float32Array }
export interface Label { x: number; y: number; a: number; text: string; depth: number }
const clamp = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x, mix = (a: number, b: number, f: number) => a + (b - a) * f, RAD = Math.PI / 180;

// Per place. small and large: the area each map must show, [x0, x1, z0, z1] in the wave's axes, metres.
// tides: mean low and high water in the map's own heights; ground between them dries and floods. levels: depths that get a line. Every fifth of index is drawn stronger.
// names: map position (not the wave's axes, so they stay put if the wave is moved), text, kind.
// tides: Pillar Point Harbor and Waialua Bay are NOAA's mean lower low and higher high water (stations 9414131 and 1612668). Teahupo'o and Nazaré are round figures from general knowledge.
export const CHARTS: Record<string, ChartInfo> = {
  teahupoo: { small: [-300, 290, -330, 160], large: [-480, 900, -620, 640], tides: [-0.15, 0.15], levels: [2, 5, 10, 20, 30, 50, 100, 200, 300], few: [10, 50, 200], credit: 'Shom 2023 (Licence Ouverte 2.0)',
    names: [[330, -350, 'Pass', 'water'], [560, 330, 'Lagoon', 'water'], [-560, 60, 'Outer slope', 'water']] },
  pipeline: { small: [-290, 210, -300, 115], large: [-430, 300, -400, 400], tides: [-0.28, 0.31], levels: [1, 2, 3, 4, 5, 6, 8, 10, 12, 14], few: [3, 5, 10], credit: 'USACE',
    names: [[168, 20, "'Ehukai Beach", 'land']] },
  mavericks: { small: [-330, 550, -560, 380], large: [-270, 620, -625, 425], tides: [-0.91, 0.80], levels: [2, 5, 10, 15, 20, 25], few: [5, 10, 20], credit: 'USGS',
    names: [[365, -132, 'Sail Rock', 'rock'], [560, -520, 'Pillar Point', 'land']] },
  jaws: { small: [-200, 820, -420, 520], large: [-300, 1070, -600, 680], tides: [-0.34, 0.35], levels: [2, 5, 10, 15, 20, 25, 30, 35, 40], few: [10, 20, 30], credit: 'USACE, NOAA NCEI',
    names: [[850, 90, "Pe\u02bbahi", 'land']] },
  waimea: { small: [-270, 650, -330, 480], large: [-560, 660, -530, 730], tides: [-0.28, 0.31], levels: [1, 2, 3, 4, 5, 6, 8, 10, 12, 14, 16, 18, 20], few: [5, 10, 20], credit: 'USACE',
    names: [[590, 210, 'Waimea Bay', 'land']] },
  wedge: { small: [-280, 200, -230, 230], large: [-680, 450, -620, 700], tides: [-0.85, 0.80], levels: [1, 2, 3, 4, 5, 6, 8, 10, 12, 14, 16, 18], few: [2, 5, 10], credit: 'NOAA, USACE, CCC',
    names: [[-250, 148, 'West jetty', 'rock'], [75, -170, 'Balboa Peninsula', 'land'], [-140, 270, 'Harbour mouth', 'water']] },
  sunset: { small: [-160, 800, -320, 480], large: [-560, 790, -540, 680], tides: [-0.28, 0.31], levels: [1, 2, 3, 4, 5, 6, 8, 10, 12, 14, 16, 20, 25], few: [5, 10, 20], credit: 'USACE',
    names: [[745, 130, 'Sunset Beach', 'land'], [470, -330, 'Sunset Point', 'land']] },
  rincon: { small: [-150, 470, -260, 380], large: [-370, 620, -440, 720], tides: [-0.85, 0.79], levels: [1, 2, 3, 4, 5, 6, 8, 10, 12, 14], few: [3, 5, 10], credit: 'USGS',
    names: [[60, -130, 'Rincon Point', 'land'], [330, 215, 'The Cove', 'water'], [470, 60, 'Highway 101', 'land']] },
  steamer: { small: [-250, 420, -230, 400], large: [-500, 600, -390, 580], tides: [-0.86, 0.76], levels: [1, 2, 3, 4, 5, 6, 8, 10, 12, 14, 16], few: [3, 5, 10], credit: 'USGS, USACE',
    names: [[235, -120, 'Lighthouse Point', 'land'], [15, -193, 'Seal Rock', 'rock'], [560, 420, "Cowell's", 'water']] },
  nazare: { small: [-420, 1090, -760, 500], large: [-860, 1100, -960, 1160], tides: [0.4, 3.6], levels: [2, 5, 10, 15, 20, 25, 30, 50, 75, 100, 125, 150], few: [10, 20, 50, 100], credit: 'EMODnet Bathymetry 2024 (CC BY 4.0), Direção-Geral do Território (CC BY)',
    names: [[760, -620, 'Praia do Norte', 'land'], [902, 284, 'Fort and lighthouse', 'land'], [120, 860, 'Nazaré Canyon', 'water']] },
};
export const chartOf = (key: string, floor?: SeaFloor | null) => { // a place without its own entry shows its whole seafloor
  if (CHARTS[key]) return CHARTS[key]; const b = floor ? bounds(floor) : [-400, 400, -400, 400]; return { small: b, large: b, tides: [0, 0], levels: [2, 5, 10, 20, 30, 50, 100, 200], few: [10, 50, 200], names: [] };
};
export function bounds(floor: SeaFloor) { // the seafloor map's box in the wave's axes, corners included
  const l = floor.base, o = [1e9, -1e9, 1e9, -1e9]; for (const X of [l.x0, l.x0 + (l.w - 1) * l.cell]) for (const Z of [l.z0, l.z0 + (l.h - 1) * l.cell]) { const [x, z] = fromMap(floor, X, Z); o[0] = Math.min(o[0], x); o[1] = Math.max(o[1], x); o[2] = Math.min(o[2], z); o[3] = Math.max(o[3], z); } return o;
}
export const fromMap = (floor: SeaFloor, X: number, Z: number) => { const x = X - floor.ax, z = Z - floor.az; return [floor.c * x + floor.s * z, floor.c * z - floor.s * x]; }; // inverse of floor.mapX, floor.mapZ

// ---- compass -----------------------------------------------------------------------------------
// Bearing of the wave's +x. The survey's own axes are known exactly (def.x), and place.turn turns the wave on them; wind.js has a rougher figure read off best-wind reports, used only without a seafloor.
export const shorewardOf = (key: string, floor?: SeaFloor | null) => floor ? wrap(floor.def.x + floor.place.turn) : SHOREWARD[key] ?? 0;
export const wrap = (d: number) => ((d % 360) + 360) % 360;
const POINTS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
export const compassName = (deg: number) => POINTS[Math.round(wrap(deg) / 22.5) % 16];
export const fromCompass = (dir: number, shoreward: number) => wrap(dir + 180 + shoreward); // where air or swell going along dir comes from; the inverse of dirFromCompass() in wind.js

// ---- metres to pixels --------------------------------------------------------------------------
// Centre x, z of the picture, metres per pixel, size in pixels. turn: compass-wise degrees that +x is turned from straight up; 0 keeps the shore at the top.
export class ChartView {
  constructor(w = 100, h = 100) { this.x = this.z = 0; this.mpp = 1; this.w = w; this.h = h; this.turn = 0; this.c = 1; this.s = 0; }
  set(x: number, z: number, mpp: number, turn = this.turn) { this.x = x; this.z = z; this.mpp = mpp; this.turn = turn; this.c = Math.cos(turn * RAD); this.s = Math.sin(turn * RAD); return this; }
  fit([x0, x1, z0, z1]: number[], top = 0) { // top: pixels at the top edge covered by buttons, which the area should clear
    const c = Math.abs(this.c), s = Math.abs(this.s), a = x1 - x0, b = z1 - z0, m = Math.max((b * c + a * s) / this.w, (a * c + b * s) / (this.h - top)); return this.set((x0 + x1) / 2 + this.c * m * top / 2, (z0 + z1) / 2 - this.s * m * top / 2, m);
  }
  px(x: number, z: number) { return this.w / 2 + (this.c * (z - this.z) + this.s * (x - this.x)) / this.mpp; }
  py(x: number, z: number) { return this.h / 2 - (this.c * (x - this.x) - this.s * (z - this.z)) / this.mpp; }
  wx(px: number, py: number) { return this.x + this.mpp * (this.s * (px - this.w / 2) - this.c * (py - this.h / 2)); }
  wz(px: number, py: number) { return this.z + this.mpp * (this.c * (px - this.w / 2) + this.s * (py - this.h / 2)); }
  copy(v: ChartView) { this.w = v.w; this.h = v.h; return this.set(v.x, v.z, v.mpp, v.turn); }
}
export function niceScale(mpp: number, max: number) { const m = mpp * max, p = 10 ** Math.floor(Math.log10(m)); for (const k of [5, 2, 1]) if (k * p <= m) return k * p; return p; } // longest round length that fits in max pixels

// ---- colour --------------------------------------------------------------------------------------
// Water: one run from light to dark, hue from turquoise to navy, lightness falling all the way so it still reads in grey. Spaced so the first ten metres, where waves break, get half of it.
export const DEPTHS = [0, 2, 5, 10, 20, 50, 100, 250];
const WATER = ['#a8d9d3', '#86c8c9', '#5fb0bd', '#3f94ae', '#2a769a', '#1c557c', '#143c5e', '#0c2540'].map(hex);
const SHORE = hex('#b3a878'), SAND = hex('#ddcda2'), ROCK = hex('#9a8b78'), GREEN = hex('#76875a'); export const NONE = hex('#10262f');
function hex(s: string) { return [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); }
export function waterColour(d: number, o = [0, 0, 0]) { let i = 0; while (i < DEPTHS.length - 2 && d > DEPTHS[i + 1]) i++; const f = clamp((d - DEPTHS[i]) / (DEPTHS[i + 1] - DEPTHS[i]), 0, 1), a = WATER[i], b = WATER[i + 1]; for (let k = 0; k < 3; k++) o[k] = mix(a[k], b[k], f); return o; }
export const css = (c: number[]) => `rgb(${c.map(Math.round).join(' ')})`;

// ---- painting ------------------------------------------------------------------------------------
// Fills pixels (RGBA, w x h) with the seafloor seen in view. ratio: pixels of the picture per pixel of the view. A generator: it stops after every few rows, so the caller decides how much to do per frame.
// It returns the lines: { shore, levels: [{ depth, lines }] }, each line a Float32Array x, z, x, z, ... in metres.
// marks: hatch what is not surveyed. few: only the main contours.
export function* paintChart(floor: SeaFloor, view: ChartView, ratio: number, pixels: Uint8ClampedArray, { marks = false, few = false, spare = {} }: { marks?: boolean; few?: boolean; spare?: Spare } = {}): Generator<undefined, Chart, undefined> {
  const w = Math.round(view.w * ratio), h = Math.round(view.h * ratio), n = w * h, m = view.mpp / ratio, C = chartOf(floor.key, floor), G = Ground.GROUNDS?.[floor.key as 'nazare']?.green || [-1e4, 5], tide = floor.tide, low = C.tides[0] - tide, high = Math.max(C.tides[1] - tide, 0.05), col = [0, 0, 0];
  const H = spare.H?.length! >= n ? spare.H! : (spare.H = new Float32Array(n)), dx = { x: view.wx(1 / ratio, 0) - view.wx(0, 0), z: view.wz(1 / ratio, 0) - view.wz(0, 0) }, dy = { x: view.wx(0, 1 / ratio) - view.wx(0, 0), z: view.wz(0, 1 / ratio) - view.wz(0, 0) };
  const x0 = view.wx(0.5 / ratio, 0.5 / ratio), z0 = view.wz(0.5 / ratio, 0.5 / ratio), at = (i: number, j: number) => [x0 + i * dx.x + j * dy.x, z0 + i * dx.z + j * dy.z];
  for (let j = 0, k = 0; j < h; j++) { let x = x0 + j * dy.x, z = z0 + j * dy.z; for (let i = 0; i < w; i++, k++, x += dx.x, z += dx.z) H[k] = floor.height(x, z); if (j % 6 === 5) yield; }
  // Anything finer than about one survey cell is invented (docs/FLOOR.md), so under water the shading and the contours use heights smoothed over that length: S. T is scratch.
  const S = spare.S?.length! >= n ? spare.S! : (spare.S = new Float32Array(n)), T = spare.T?.length! >= n ? spare.T! : (spare.T = new Float32Array(n)), rad = clamp(Math.round(0.8 * floor.base.cell / m), 1, 400);
  yield* blurRows(H, T, w, h, rad); yield* blurRows(T, S, h, w, rad); // each pass turns the grid over, so two make it whole again
  // Light from the top left, as maps have it. Heights are exaggerated for the shading only, more on the nearly level seafloor than on land.
  const boost = (few ? 5 : 4) * Math.sqrt(clamp(m, 1, 4)), hatch = Math.round(7 * ratio), wide = Math.max(1, Math.round(0.8 * ratio));
  for (let j = 0, k = 0; j < h; j++) {
    let x = x0 + j * dy.x, z = z0 + j * dy.z;
    for (let i = 0; i < w; i++, k++, x += dx.x, z += dx.z) {
      const o = k * 4; pixels[o + 3] = 255; if (!floor.inside(x, z)) { pixels[o] = NONE[0]; pixels[o + 1] = NONE[1]; pixels[o + 2] = NONE[2]; continue; }
      const y = H[k], D = y > 0 ? H : S, gx = (D[i < w - 1 ? k + 1 : k] - D[i ? k - 1 : k]) / ((i && i < w - 1 ? 2 : 1) * m), gy = (D[j < h - 1 ? k + w : k] - D[j ? k - w : k]) / ((j && j < h - 1 ? 2 : 1) * m), kind = floor.kind(x, z), e = y > 0 ? 1.6 : boost * (1 - 0.6 * clamp((Math.abs(gx) + Math.abs(gy)) * 2, 0, 1)), s = (gx + gy) * 0.707 * e, lit = s / Math.sqrt(1 + s * s); // ground rising to the lower right faces the light
      if (y <= 0) { waterColour(-y, col); if (y > low) { const q = 0.55 * smooth(low, 0, y); for (let c = 0; c < 3; c++) col[c] = mix(col[c], SHORE[c], q); } }
      else { const base = (kind & 3) === 0 ? SAND : ROCK, X = floor.mapX(x, z), g = smooth(0, 5, X - G[0]) * smooth(-0.8, 1.6, y - G[1]) * (1 - smooth(0.7, 1.3, Math.hypot(gx, gy))), f = smooth(high * 0.7, high * 1.3, y); for (let c = 0; c < 3; c++) col[c] = mix(SHORE[c], mix(base[c], GREEN[c], g), f); }
      const shade = 1 + (y > 0 ? 0.38 : 0.30) * lit; let r = col[0] * shade, g = col[1] * shade, b = col[2] * shade;
      if (marks && (kind >> 2)) { const p = kind >> 2 === 1 ? (i % hatch < wide + 1 && j % hatch < wide + 1) : (i + j) % hatch < wide; if (p) { const t = y < -12 ? 0.16 : 0.13, v = y < -12 ? 255 : 0; r = mix(r, v, t); g = mix(g, v, t); b = mix(b, v, t); } }
      pixels[o] = r; pixels[o + 1] = g; pixels[o + 2] = b;
    }
    if (j % 6 === 5) yield;
  }
  const out: Chart = { shore: null, levels: [], w, h, m }; out.shore = yield* trace(H, w, h, 0, 1, at, floor); yield;
  const step = Math.max(1, Math.round(2.5 * ratio)), cw = Math.floor((w - 1) / step) + 1, ch = Math.floor((h - 1) / step) + 1; for (let j = 0, k = 0; j < ch; j++) for (let i = 0; i < cw; i++, k++) T[k] = S[j * step * w + i * step];
  yield* blurRows(T, S, cw, ch, 1); yield* blurRows(S, T, ch, cw, 1); // a little more, so lines run smoothly at the size they are drawn
  const coarse = (i: number, j: number) => at(i * step, j * step); for (const depth of few ? C.few : C.levels) { const lines = yield* trace(T, cw, ch, -depth, 6, coarse, floor); if (lines.length) out.levels.push({ depth, lines }); yield; }
  return out;
}
const smooth = (a: number, b: number, x: number) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
function* blurRows(A: Float32Array, B: Float32Array, w: number, h: number, r: number): Generator<undefined, void, undefined> { // running mean along rows of A (w x h) into B turned over (h x w)
  for (let j = 0; j < h; j++) { const o = j * w; let s = 0; for (let i = -r; i <= r; i++) s += A[o + clamp(i, 0, w - 1)]; for (let i = 0; i < w; i++) { B[i * h + j] = s / (2 * r + 1); s += A[o + Math.min(w - 1, i + r + 1)] - A[o + Math.max(0, i - r)]; } if (j % 24 === 23) yield; }
}
// Lines where the grid crosses level, joined end to end. Two crossings share a cell edge, and that edge is what joins them. Lines of fewer than least points are dropped.
function* trace(H: Float32Array, w: number, h: number, level: number, least: number, at: (i: number, j: number) => number[], floor: SeaFloor): Generator<undefined, Float32Array[], undefined> {
  const next = new Map<number, number[]>(), out: Float32Array[] = [], point = (e: number) => { const k = e >> 1, a = H[k] - level, b = H[e & 1 ? k + w : k + 1] - level, f = a / (a - b), i = k % w, j = (k - i) / w; return e & 1 ? at(i, j + f) : at(i + f, j); };
  const join = (a: number, b: number) => { (next.get(a) || next.set(a, []).get(a)!).push(b); (next.get(b) || next.set(b, []).get(b)!).push(a); };
  for (let j = 0; j < h - 1; j++) { for (let i = 0; i < w - 1; i++) {
    const k = j * w + i, a = H[k] > level, b = H[k + 1] > level, c = H[k + w] > level, d = H[k + w + 1] > level; if (a === b && a === c && a === d) continue;
    const T = k * 2, B = (k + w) * 2, L = k * 2 + 1, R = (k + 1) * 2 + 1, e: number[] = []; if (a !== b) e.push(T); if (b !== d) e.push(R); if (c !== d) e.push(B); if (a !== c) e.push(L);
    if (e.length === 2) join(e[0], e[1]); else if (a) { join(T, R); join(B, L); } else { join(T, L); join(B, R); }
  } if (j % 24 === 23) yield; }
  const walk = (from: number) => { const l: number[] = []; let e: number | undefined = from, p = -1; while (e !== undefined) { l.push(e); const n = next.get(e); next.delete(e); const q = n?.find(v => v !== p && next.has(v)); p = e; e = q; } return l; };
  const emit = (l: number[]) => { if (l.length < least) return; let run: number[] = []; const flush = () => { if (run.length >= 2 * Math.min(least, 4)) out.push(Float32Array.from(run)); run = []; }; for (const e of l) { const [x, z] = point(e); if (floor.inside(x, z)) run.push(x, z); else flush(); } flush(); };
  let n = 0; for (const [e, l] of next) if (l.length === 1) { emit(walk(e)); if (++n % 40 === 0) yield; } for (const e of [...next.keys()]) if (next.has(e)) { const l = walk(e); l.push(l[0]); emit(l); if (++n % 40 === 0) yield; }
  return out;
}
export const finish = <T>(g: Generator<unknown, T>) => { for (;;) { const r = g.next(); if (r.done) return r.value; } };

// Where depth figures go: on the straighter parts of long lines, away from the edge and from each other. Returns [{ x, y, a, text }] in view pixels, a in radians and never upside down.
export function labelSpots(levels: Contour[], view: ChartView, { gap = 58, edge = 16, taken = [] }: { gap?: number; edge?: number; taken?: number[][] } = {}) {
  const out: Label[] = [], far = (x: number, y: number, d: number) => out.every(o => Math.hypot(o.x - x, o.y - y) > d) && taken.every(([a, b, r]) => Math.hypot(a - x, b - y) > (r || 40));
  for (const { depth, lines } of levels) for (const l of [...lines].sort((a, b) => b.length - a.length).slice(0, 5)) {
    const n = l.length / 2, P = new Float64Array(n), X = (i: number) => view.px(l[i * 2], l[i * 2 + 1]), Y = (i: number) => view.py(l[i * 2], l[i * 2 + 1]); for (let i = 1; i < n; i++) P[i] = P[i - 1] + Math.hypot(X(i) - X(i - 1), Y(i) - Y(i - 1)); if (P[n - 1] < 70) continue; const best: number[][] = [];
    for (let i = 0, j = 0, q = 0; i < n; i += 2) { while (j < n - 1 && P[j] < P[i] + 11) j++; while (P[q] < P[i] - 11) q++; const x = X(i), y = Y(i), ax = X(j) - X(q), ay = Y(j) - Y(q), run = P[j] - P[q]; if (run < 18 || x < edge || y < edge || x > view.w - edge || y > view.h - edge) continue; best.push([Math.hypot(ax, ay) / run - 0.12 * Math.abs(ay) / (Math.hypot(ax, ay) || 1) - 0.1 * Math.abs(x / view.w - 0.5), x, y, Math.atan2(ay, ax)]); }
    best.sort((a, b) => b[0] - a[0]); let put = 0; for (const [s, x, y, a] of best) { if (s < 0.72 || put >= 2) break; if (!far(x, y, gap) || out.some(o => o.depth === depth && Math.hypot(o.x - x, o.y - y) < 190)) continue; out.push({ x, y, a: a > Math.PI / 2 ? a - Math.PI : a < -Math.PI / 2 ? a + Math.PI : a, text: String(depth), depth }); put++; }
  }
  return out;
}
