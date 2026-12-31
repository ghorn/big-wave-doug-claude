// The map: a small one in the corner, a large one on a tap. src/chart.js paints the seafloor once per place, tide and view; this file lays it under a live drawing of the waves, redrawn about 12 times a second.
// Everything live comes from the functions the engine uses: field.crestX, peelZ, wind.gustAt. Off, covered or being benchmarked it does nothing. docs/MAP.md
import { ChartView, chartOf, bounds, paintChart, labelSpots, shorewardOf, compassName, fromCompass, fromMap, niceScale, waterColour, DEPTHS, css } from './chart.js';
import { focusWave } from './cameras.js'; import { edgeZ } from './edge.js'; import { COLS, ROWS, WIDTH } from './layout.js'; import { CH as PER } from './field.js'; import { windFor, KNOT } from './wind.js'; import { MATERIALS, ORIGINS } from './floor.js';
import type { Orbit, Shot } from './cameras.js';
import type { Chart, Contour, Label, Spare } from './chart.js';
import type { Engine } from './bench.js';
import type { Joint, Wave, WaveField } from './field.js';
import type { Lie, SeaFloor } from './floor.js';
import type { OpenSea } from './sea.js';
import type { Wind } from './wind.js';
type Water = WaveField | OpenSea & { floor?: undefined };
type Ctx = CanvasRenderingContext2D;
// How far shoreward of the crest mark the top is, and how high, in wave lengths
interface Summit { dx: number; h: number }
// A place on the water and how fast it moves
export interface Moving { x: number; z: number; u: number; w: number }
interface Path { p: Float32Array; at: number; n: number; max: number; t: number }
export interface Marker { kind: string; x: number; z: number; heading?: number; trail?: number; colour?: string; path?: Path; last?: number }
interface Spot { x: number; z: number }
interface Layers { on: boolean; lines: boolean; gusts: boolean; breaks: boolean }
type Layer = 'lines' | 'gusts' | 'breaks';
interface Name { x: number; y: number; text: string; kind: string }
interface Marks { names: Name[]; spots: Label[] }
interface Job { next: ChartView; floor: SeaFloor; place: Lie; g: Generator<undefined, Chart, undefined>; lines?: Chart; marks?: Marks }
// The page's wave, as far as the map asks of it
interface Page { engine: Engine; state: { t: number; focus?: number }; cam?: Shot | null }
interface Doing { look(): void; save(): void }
interface Drawn { [i: number]: number; t?: number; x?: number; z?: number; m?: number; w?: number; S?: Sheet; f?: object }
type Haze = HTMLCanvasElement & { key?: string };
type Button = HTMLButtonElement & { firstChild: HTMLElement };
type Bar = HTMLElement & { firstChild: HTMLElement; lastChild: HTMLElement };
type Press = PointerEvent & { target: HTMLElement };
type Pane = Omit<HTMLElement, 'onpointerdown' | 'onclick'> & { onpointerdown(e: Press): void; onclick(e: Press): void };
type ChartOf = ReturnType<typeof chartOf>;
// One map: host holds the three canvases; view is wanted now, shown is what the painted ones show, want what is being painted
interface Sheet {
  small: boolean; host: HTMLElement; view: ChartView; shown: ChartView; want: ChartView; site: Lie | null; k: string; id?: string; job: Job | null; spare: Spare & { img?: ImageData }; lines: Chart | null; marks?: Marks; base: HTMLCanvasElement; over: HTMLCanvasElement; live: HTMLCanvasElement; ratio: number; moved?: string; g?: Ctx; held?: boolean; widest?: number;
}
export interface MiniMap {
  wave: Page; go: Doing; prefs: Layers; open: boolean; due: number; last?: number; markers: Marker[]; wind: Wind | null; given?: Wind | null; blow: Wind | null; costs: Float32Array; count: number; spot: Spot | null; look: Spot | null; state: Drawn; stale: boolean; spoke?: number; saying?: string; at?: string;
  made?: object; under?: SeaFloor | null; tracks: Float32Array[] | null; haze?: Haze; mist: ImageData; puffs: Float32Array[]; puff?: Float64Array<ArrayBuffer>; fingers: Map<number, number[]>;
  button: Button; little: Sheet; big: Sheet; swellSmall: HTMLElement; north: HTMLElement; chart: HTMLElement; pane: HTMLElement; said: HTMLElement; lookHere: HTMLButtonElement; tick1: HTMLInputElement;
}
const clamp = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x, mix = (a: number, b: number, f: number) => a + (b - a) * f, smooth = (a: number, b: number, x: number) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, frac = (v: number) => v - Math.floor(v), J = {} as Joint, RIDE = { min: 0, max: 0 }, RAD = Math.PI / 180;
const INK = '#07202b', FOAM = '#ffffff', PEEL = '#ffc53d', RIDER = '#ff5fa2', EVERY = 80, WORK = 3; // ms between live redraws; ms of painting per frame (5 for the large map), or 18% of a slow frame
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, html?: string) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };

// ---- the live drawing ----------------------------------------------------------------------------
// Crest lines of every wave in view at time t. Thin where the wave has not broken, thick white where it has, with the foam it leaves behind.
const TRAIL = new Float64Array(400), CX = new Float64Array(100), CM = new Float64Array(100), CD = new Float64Array(100), CZ = new Float64Array(100), CH = new Float64Array(100), CB = new Float64Array(100); // per point along one crest: x, z, height; CM, CD: x of the mark and how far before it the top is; CB: seconds of clock since the lip landed, -1 not broken, -2 out of view or, once broken, less than 0.25 m high
// The highest point of the section at each moment, from the solved shapes: how far shoreward of the crest mark, and how high, in wave lengths L. On smooth swell the mark, a piece of water that later becomes the lip, is up to 0.6 L behind it.
const summits = new WeakMap<object, Uint8Array[]>(), TOPS = new Uint8Array(4);
export function summit(F: WaveField, w: Joint, row: number, out: Summit) {
  const D = F.atlas.data, S = F.atlas.stride; let T = summits.get(D); if (!T) summits.set(D, T = []);
  const of = (i: number) => { let q = T[i]; if (!q) { q = T[i] = new Uint8Array(ROWS); for (let r = 0; r < ROWS; r++) for (let c = 0, y = -1e9; c < COLS; c++) { const v = D[i * S + (r * WIDTH + c) * PER + 1]; if (v > y) { y = v; q[r] = c; } } } return q; };
  // A broken wave can have two tops, the old crest and the splash, and the two sections and moments blended here may each have another one. The mean of both would lie in the dip between: take the higher in the blend, and the mean of those near it.
  const A = of(F.ia), B = of(F.ib), r = Math.min(ROWS - 2, Math.floor(row)), f = row - r, m = w.m; TOPS[0] = A[r]; TOPS[1] = A[r + 1]; TOPS[2] = B[r]; TOPS[3] = B[r + 1]; let top = 0, y = -1e9, sum = 0; out.dx = out.h = 0;
  for (let k = 0; k < 4; k++) { const v = F.fetch(TOPS[k], row, w, 1); if (v > y) { y = v; top = TOPS[k]; } }
  for (let k = 0; k < 4; k++) if (Math.abs(TOPS[k] - top) < 14) { const g = (k & 1 ? f : 1 - f) * (k & 2 ? m : 1 - m) + 1e-6, o = (k & 2 ? F.ib : F.ia) * S + ((r + (k & 1)) * WIDTH + TOPS[k]) * PER; sum += g; out.dx += g * D[o]; out.h += g * D[o + 1]; }
  out.dx /= sum; out.h /= sum; return out;
}
const SUM = {} as Summit;
export function drawWaves(g: CanvasRenderingContext2D, V: ChartView, F: WaveField, t: number, size: number, round = false) { // round: no square corners in the line, src/play/bigmap.js
  const b = F.def, reach = b.reach + 1.5 * b.channel, P = F.s.period; let z0 = Infinity, z1 = -Infinity, far = Infinity, near = -Infinity; for (let c = 0; c < 4; c++) { const X = c & 1 ? V.w : 0, Y = c & 2 ? V.h : 0, x = V.wx(X, Y), z = V.wz(X, Y); if (x < far) far = x; if (x > near) near = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  z0 = Math.max(z0, -2.2 * reach); z1 = Math.min(z1, 2.2 * reach); if (z1 <= z0) return; const N = Math.round(clamp((z1 - z0) / V.mpp / 3.6, 24, 99)), dz = (z1 - z0) / N;
  g.lineJoin = g.lineCap = 'round';
  for (let i = Math.floor(t / P) - F.before - 1, last = Math.ceil(t / P - far / (F.C * P)) + 3; i <= last; i++) {
    const w = F.wave(i), tail = b.foamLife * 0.7 / w.tu; let seen = false, bin = -1, x = 0, y = 0, from = 0, n = 0;
    for (let k = 0; k <= N; k++) { const z = CZ[k] = z0 + k * dz, m = CM[k] = F.crestX(w, z, t, J), c = CX[k] = m + (CD[k] = w.L * summit(F, J, J.row, SUM).dx), H = J.amp * w.L * SUM.h, here = c > far - 40 && c < near + 40 && J.life > 0.03; CH[k] = J.amp * w.L / F.L; CB[k] = !here || J.te >= w.td && H < 0.25 ? -2 : J.te >= w.td ? J.te - w.td : -1; if (CB[k] > -2) seen = true; } if (!seen) continue;
    // Along the crest the highest water leaps from the old crest to the splash before it, most of a wave length at once. Drawn so it has square corners: over that same length the line goes across instead.
    if (round) { const r = Math.min(N, Math.round(0.4 * w.L / dz)); for (let p = 0; p < 2 && r; p++) { let sum = 0; for (let k = -r; k <= r; k++) sum += CD[clamp(k, 0, N)]; for (let k = 0; k <= N; k++) { CX[k] = sum / (2 * r + 1); sum += CD[Math.min(N, k + r + 1)] - CD[Math.max(0, k - r)]; } CD.set(CX); } for (let k = 0; k <= N; k++) CX[k] = CM[k] + CD[k]; }
    for (let k = 0; k <= N; k++) { // foam first, crests over it
      const on = CB[k] >= 0; if (on) { const back = F.C * w.tu * Math.min(tail, CB[k]) * 0.75; TRAIL[n * 4] = V.px(CX[k], CZ[k]); TRAIL[n * 4 + 1] = V.py(CX[k], CZ[k]); TRAIL[n * 4 + 2] = V.px(CX[k] - back, CZ[k]); TRAIL[n * 4 + 3] = V.py(CX[k] - back, CZ[k]); n++; } if (n && (!on || k === N)) { if (n > 1) foam(g, n, 0.34 * clamp(CH[k] * 1.6, 0.3, 1)); n = 0; }
    }
    for (let k = 0; k <= N; k++) {
      const h = CH[k], X = V.px(CX[k], CZ[k]), Y = V.py(CX[k], CZ[k]), edge = smooth(0, 0.22, k / N) * smooth(0, 0.22, 1 - k / N), q = CB[k] === -2 ? -1 : CB[k] >= 0 ? (h > 0.35 ? 5 : h > 0.2 ? 4 : 6) : Math.min(3, Math.floor(4 * clamp(1.15 * h, 0, 0.99) * (0.25 + 0.75 * edge)));
      if (q !== bin) { if (bin >= 0 && from > 0) stroke(g, bin, size); if (q >= 0) { g.beginPath(); if (bin >= 0) { g.moveTo(x, y); g.lineTo(X, Y); } else g.moveTo(X, Y); } from = q >= 0 && bin >= 0 ? 1 : 0; bin = q; } else if (q >= 0) { g.lineTo(X, Y); from++; }
      x = X; y = Y; if (k === N && bin >= 0 && from) stroke(g, bin, size);
    }
  }
}
function foam(g: CanvasRenderingContext2D, n: number, a: number) { g.globalAlpha = a; g.fillStyle = FOAM; g.beginPath(); g.moveTo(TRAIL[0], TRAIL[1]); for (let i = 1; i < n; i++) g.lineTo(TRAIL[i * 4], TRAIL[i * 4 + 1]); for (let i = n - 1; i >= 0; i--) g.lineTo(TRAIL[i * 4 + 2], TRAIL[i * 4 + 3]); g.closePath(); g.fill(); g.globalAlpha = 1; }
const FAINT = [0.18, 0.36, 0.6, 0.85];
function stroke(g: CanvasRenderingContext2D, bin: number, size: number) {
  const broken = bin > 3, w = broken ? (bin === 5 ? 3 : 2) * size : 1.1 * size; g.strokeStyle = INK; g.globalAlpha = bin === 6 ? 0.25 : broken ? 0.45 : 0.4 * FAINT[bin]; g.lineWidth = w + 1.6; g.stroke(); g.strokeStyle = broken ? FOAM : '#dff3f6'; g.globalAlpha = bin === 6 ? 0.55 : broken ? 1 : FAINT[bin]; g.lineWidth = w; g.stroke(); g.globalAlpha = 1;
}
// Where the lip is being thrown on wave w, and how that place moves: out gets x, z and the speed along each. False when the wave is not being ridden there.
export function peelPoint(F: WaveField, w: Wave, t: number, out: Moving) {
  RIDE.max = F.def.reach; const tau = 0.5 * w.td; if (t < w.T + tau * w.tu) return false; const z = edgeZ(F, w, t, tau, RIDE), d = Math.abs(z - w.zp); if (d >= F.def.reach * 0.98) return false;
  const e = 0.25, z2 = edgeZ(F, w, t + e, tau, RIDE); out.x = F.crestX(w, z, t, J); out.z = z; out.u = (F.crestX(w, z2, t + e, J) - out.x) / e; out.w = (z2 - z) / e; return true;
}
// The line along which each wave of one set throws its lip, for the settings in use: x, z, x, z, ... per wave.
export function breakLines(F: WaveField) {
  const out: Float32Array[] = []; for (let i = 0; i < F.def.setSize; i++) { const w = F.wave(i), l: number[] = [], p = {} as Moving, T = F.breakSeconds(w) * 1.25; for (let k = 0; k <= 48; k++) if (peelPoint(F, w, w.T + 0.51 * w.td * w.tu + T * k / 48, p)) l.push(p.x, p.z); if (l.length > 4) out.push(Float32Array.from(l)); } return out;
}
const at = {} as Moving;
function arrow(g: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number, len: number, w: number, fill: string) { // from x, y along dx, dy; pixels
  const l = Math.hypot(dx, dy) || 1, a = dx / l, b = dy / l, h = Math.min(len * 0.55, 3.2 * w); g.beginPath(); g.moveTo(x, y); g.lineTo(x + a * (len - h), y + b * (len - h)); g.lineCap = 'butt'; g.strokeStyle = INK; g.lineWidth = w + 2; g.stroke(); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  g.beginPath(); g.moveTo(x + a * len, y + b * len); g.lineTo(x + a * (len - h) - b * h * 0.62, y + b * (len - h) + a * h * 0.62); g.lineTo(x + a * (len - h) + b * h * 0.62, y + b * (len - h) - a * h * 0.62); g.closePath(); g.fillStyle = fill; g.strokeStyle = INK; g.lineWidth = 1; g.fill(); g.stroke();
}
function dot(g: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) { g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fillStyle = fill; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke(); }
function drawPeels(g: CanvasRenderingContext2D, V: ChartView, F: WaveField, t: number, focus: number | undefined, size: number) {
  const P = F.s.period; for (let i = Math.floor(t / P) - F.before - 1; i <= t / P + 1; i++) if (i !== focus && peelPoint(F, F.wave(i), t, at)) dot(g, V.px(at.x, at.z), V.py(at.x, at.z), 2.2 * size, PEEL);
  if (focus === undefined || !peelPoint(F, F.wave(focus), t, at)) return; const x = V.px(at.x, at.z), y = V.py(at.x, at.z), k = 60; arrow(g, x, y, V.px(at.x + at.u * k, at.z + at.w * k) - x, V.py(at.x + at.u * k, at.z + at.w * k) - y, 17 * size, 2 * size, PEEL); dot(g, x, y, 3.2 * size, PEEL);
}
// The camera: a white wedge as wide as the picture is, and a pointer. Off the map it waits at the edge, pointing the way.
function drawCamera(g: CanvasRenderingContext2D, V: ChartView, cam: Shot, aspect: number, size: number) {
  const e = cam.eye, c = cam.target, x = V.px(e[0], e[2]), y = V.py(e[0], e[2]), dx = V.px(c[0], c[2]) - x, dy = V.py(c[0], c[2]) - y, d = Math.hypot(dx, dy) || 1, a = Math.atan2(dy, dx), half = Math.min(1.3, Math.atan(Math.tan(cam.fov * RAD / 2) * aspect)), len = clamp(d * 1.25, 26 * size, 0.8 * Math.max(V.w, V.h) + Math.max(0, -x, -y, x - V.w, y - V.h));
  g.beginPath(); g.moveTo(x, y); g.arc(x, y, len, a - half, a + half); g.closePath(); g.fillStyle = '#ffffff'; g.globalAlpha = 0.17; g.fill(); g.beginPath(); for (const s of [-1, 1]) { g.moveTo(x, y); g.lineTo(x + len * Math.cos(a + s * half), y + len * Math.sin(a + s * half)); } g.globalAlpha = 0.7; g.strokeStyle = '#ffffff'; g.lineWidth = size; g.stroke(); g.globalAlpha = 1;
  const m = 9 * size, X = clamp(x, m, V.w - m), Y = clamp(y, m, V.h - m), off = Math.hypot(X - x, Y - y) > 1, b = off ? Math.atan2(y - Y, x - X) : a, r = 5.5 * size, C = Math.cos(b), S = Math.sin(b);
  g.beginPath(); g.moveTo(X + r * C, Y + r * S); g.lineTo(X - r * 0.8 * C - r * 0.75 * S, Y - r * 0.8 * S + r * 0.75 * C); if (!off) g.lineTo(X - r * 0.35 * C, Y - r * 0.35 * S); g.lineTo(X - r * 0.8 * C + r * 0.75 * S, Y - r * 0.8 * S - r * 0.75 * C); g.closePath(); g.fillStyle = '#ffffff'; g.strokeStyle = INK; g.lineWidth = 1.5; g.fill(); g.stroke();
}
// Riders, foils, wings and buoys. heading: degrees as in src/wind.js, 0 along +x, 90 along +z.
function drawMarker(g: CanvasRenderingContext2D, V: ChartView, m: Marker, size: number) {
  const x = V.px(m.x, m.z), y = V.py(m.x, m.z), T = m.path, fill = m.colour || RIDER; if (T && T.n > 1) { g.beginPath(); g.moveTo(x, y); for (let k = 1; k <= T.n; k++) { const o = (T.at - k + T.max) % T.max * 2; g.lineTo(V.px(T.p[o], T.p[o + 1]), V.py(T.p[o], T.p[o + 1])); } g.strokeStyle = fill; g.globalAlpha = 0.7; g.lineWidth = 1.6 * size; g.lineJoin = 'round'; g.stroke(); g.globalAlpha = 1; }
  const r = 5 * size, a = ((m.heading || 0) + V.turn - 90) * RAD, C = Math.cos(a), S = Math.sin(a), put = (u: number, v: number, first?: number) => first ? g.moveTo(x + r * (u * C - v * S), y + r * (u * S + v * C)) : g.lineTo(x + r * (u * C - v * S), y + r * (u * S + v * C));
  g.beginPath(); if (m.kind === 'buoy') { g.moveTo(x, y - r); g.lineTo(x + r * 0.8, y); g.lineTo(x, y + r); g.lineTo(x - r * 0.8, y); } else { put(1.5, 0, 1); put(-0.9, 0.85); put(-0.4, 0); put(-0.9, -0.85); } g.closePath(); g.fillStyle = fill; g.strokeStyle = INK; g.lineWidth = 1.5; g.fill(); g.stroke();
  if (m.kind === 'wing' || m.kind === 'foil') { g.beginPath(); if (m.kind === 'wing') { put(0.9, -1.7, 1); put(0.1, -2.1); put(-1.1, -1.8); } else { put(-0.1, -1.5, 1); put(-0.1, 1.5); } g.strokeStyle = INK; g.lineWidth = 4 * size; g.stroke(); g.strokeStyle = m.kind === 'wing' ? FOAM : fill; g.lineWidth = 2 * size; g.stroke(); } // a wing held beside the rider; a foil's wing across the board
}

// ---- one map on the page ---------------------------------------------------------------------------
class Sheet { // three canvases on top of each other: seafloor, lines and names, live. The first two are drawn only when the place, tide, size or view changes.
  constructor(host: HTMLElement, small: boolean) { this.small = small; this.host = host; this.view = new ChartView(); this.shown = new ChartView(); this.want = new ChartView(); this.site = null; this.k = ''; this.job = null; this.spare = {}; this.lines = null; [this.base, this.over, this.live] = ['', '', ''].map(() => host.appendChild(document.createElement('canvas'))); }
  size(w: number, h: number) { const d = Math.min(devicePixelRatio || 1, this.small ? 3 : 2); if (this.view.w === w && this.view.h === h && this.ratio === d) return false; this.view.w = w; this.view.h = h; this.ratio = d; this.live.width = Math.round(w * d); this.live.height = Math.round(h * d); this.site = null; return true; }
  drop() { this.job = this.lines = null; this.spare = {}; this.site = null; for (const c of [this.base, this.over, this.live]) c.width = c.height = 0; this.view.w = 0; } // gives the memory back
  ask(floor: SeaFloor) { // starts painting if what is on screen is not what is wanted
    const v = this.view, q = this.want; if (floor.place === this.site && v.x === q.x && v.z === q.z && v.mpp === q.mpp && v.turn === q.turn && v.w === q.w && v.h === q.h) return; q.copy(v); this.site = floor.place; const id = `${floor.key} ${floor.tide} ${floor.ax} ${floor.az} ${floor.place.turn}`;
    if (this.id !== id) { this.host.classList.remove('ready'); this.id = id; this.lines = null; } const w = Math.round(v.w * this.ratio), h = Math.round(v.h * this.ratio), next = new ChartView().copy(v), pixels = this.spare.img?.width === w && this.spare.img.height === h ? this.spare.img : (this.spare.img = new ImageData(w, h));
    this.job = { next, floor, place: floor.place, g: paintChart(floor, next, this.ratio, pixels.data, { marks: !this.small, few: this.small, spare: this.spare }) };
  }
  work(ms: number, layers: Partial<Layers>) { // a little of the painting; true when it has just finished
    const j = this.job; if (!j) return false; if (j.floor.place !== j.place) { this.job = null; return false; } const end = performance.now() + ms; if (j.marks) { this.job = null; this.shown.copy(j.next); this.lines = j.lines!; this.marks = j.marks; for (const c of [this.base, this.over]) { c.width = this.spare.img!.width; c.height = this.spare.img!.height; c.style.width = `${j.next.w}px`; c.style.height = `${j.next.h}px`; } this.base.getContext('2d')!.putImageData(this.spare.img!, 0, 0); this.ink(j.floor, layers); this.place(); this.host.classList.add('ready'); if (this.small) this.spare = {}; return true; }
    do { const r = j.g.next(); if (r.done) { j.lines = r.value; j.marks = marksOf(j.floor, j.next, r.value.levels, this.small); break; } } while (performance.now() < end); return false; // it goes up in the next frame, so that no frame does both
  }
  place() { // while a finger drags or pinches, the picture already drawn is moved and stretched to match
    const a = this.shown, b = this.view, k = a.mpp / b.mpp, X = b.px(a.wx(0, 0), a.wz(0, 0)), Y = b.py(a.wx(0, 0), a.wz(0, 0)), s = Math.abs(k - 1) < 1e-6 && Math.hypot(X, Y) < 0.01 ? '' : `translate(${X}px,${Y}px) scale(${k})`; if (s !== this.moved) { this.moved = s; this.base.style.transform = this.over.style.transform = s; }
  }
  ink(floor: SeaFloor, { lines = true }: Partial<Layers> = {}) { // shoreline, contours, figures, names
    const g = this.over.getContext('2d')!, v = this.shown, L = this.lines, d = this.ratio, S = this.small; if (!L) return; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, v.w, v.h); g.lineJoin = 'round';
    const path = (list: Float32Array[]) => { g.beginPath(); for (const l of list) { g.moveTo(v.px(l[0], l[1]), v.py(l[0], l[1])); for (let i = 2; i < l.length; i += 2) g.lineTo(v.px(l[i], l[i + 1]), v.py(l[i], l[i + 1])); } };
    const C = chartOf(floor.key, floor); if (lines) for (const { depth, lines: l } of L.levels) { path(l); const main = C.few.includes(depth); g.strokeStyle = depth < 15 ? '#06303f' : '#d5eef5'; g.globalAlpha = (depth < 15 ? 0.42 : 0.34) * (S ? 0.85 : main ? 1.35 : 1); g.lineWidth = main && !S ? 1.1 : 0.8; g.stroke(); }
    g.globalAlpha = 0.85; path(L.shore!); g.strokeStyle = '#3b3121'; g.lineWidth = S ? 0.9 : 1.2; g.stroke(); g.globalAlpha = 1; if (S) return;
    g.textAlign = 'center'; g.textBaseline = 'middle'; const { names, spots } = this.marks!; if (lines) { g.font = '600 10.5px system-ui, sans-serif'; for (const l of spots) { waterColour(l.depth, tint); g.save(); g.translate(l.x, l.y); g.rotate(l.a); g.lineWidth = 4; g.strokeStyle = css(tint); g.strokeText(l.text, 0, 0); g.fillStyle = l.depth < 15 ? '#06303f' : '#e6f6fa'; g.fillText(l.text, 0, 0); g.restore(); } }
    for (const n of names) { const water = n.kind === 'water'; g.font = `${water ? 'italic 500' : '600'} 12px system-ui, sans-serif`; const half = g.measureText(n.text).width / 2 + 6, x = clamp(n.x + (n.kind === 'rock' ? half + 8 : 0), half, v.w - half), y = n.y; g.lineWidth = 3; g.strokeStyle = water ? 'rgba(8,40,55,.55)' : 'rgba(255,246,220,.75)'; g.strokeText(n.text, x, y); g.fillStyle = water ? '#eaf8fa' : '#2b2416'; g.fillText(n.text, x, y); }
  }
}
function marksOf(floor: SeaFloor, v: ChartView, levels: Contour[], small: boolean): Marks { // names and depth figures, and where they go
  if (small) return { names: [], spots: [] }; const names = chartOf(floor.key, floor).names.map(([X, Z, text, kind]) => { const [x, z] = fromMap(floor, X, Z); return { x: v.px(x, z), y: v.py(x, z), text, kind }; }).filter(n => n.x > 30 && n.y > 14 && n.x < v.w - 30 && n.y < v.h - 14); return { names, spots: labelSpots(levels, v, { taken: [[v.w - 40, 60, 90], [70, 20, 80], [55, v.h - 12, 62], [v.w / 2, v.h - 22, 36], ...names.map(n => [n.x, n.y, 44])] }) };
}
const tint = [0, 0, 0], TOP = 54; // TOP: height of the row of buttons over the large map
// A pane of another shape than the area would leave wide empty bands. Go half way to filling it, and crop on the side away from the waves.
function frame(V: ChartView, C: ChartOf) {
  const [x0, x1, z0, z1] = C.large, [a0, a1, b0, b1] = C.small, rows = V.h - TOP, all = V.mpp, full = Math.min((x1 - x0) / rows, (z1 - z0) / V.w); if (V.turn || full >= all) return; const m = Math.sqrt(all * full), keep = (lo: number, hi: number, mid: number, span: number) => span >= hi - lo ? (lo + hi) / 2 : clamp(mid, lo + span / 2, hi - span / 2);
  V.set(keep(x0, x1, (a0 + a1) / 2, rows * m) + m * TOP / 2, keep(z0, z1, (b0 + b1) / 2, V.w * m), m);
}

const CSS = `
#map{position:absolute;left:0;top:calc(100% + 10px);width:118px;padding:0;border:1px solid rgba(255,255,255,.28);border-radius:12px;overflow:hidden;background:#10262f;color:#f4f7f6;cursor:pointer;touch-action:none;box-shadow:0 2px 14px rgba(0,16,24,.35);display:block;text-align:left;-webkit-touch-callout:none}
#map[hidden],#chart[hidden]{display:none}#map .sheet{height:120px}
.sheet{position:relative;overflow:hidden;background:#1d5875;display:block}.sheet canvas{position:absolute;left:0;top:0;width:100%;height:100%;transform-origin:0 0;pointer-events:none}.sheet canvas:nth-child(-n+2){opacity:0;transition:opacity .25s}.sheet.ready canvas:nth-child(-n+2){opacity:1}
.sheet .swell,.sheet .north,.sheet .rose,.scale{position:absolute;pointer-events:none}.swell{right:5px;bottom:3px;width:20px;height:20px}#chart .swell{right:auto;left:50%;bottom:8px;width:28px;height:28px;margin-left:-14px}.north{right:4px;top:4px;width:26px;height:26px}
#map .strip{display:flex;align-items:center;gap:4px;height:25px;padding:0 7px 0 5px;font-size:11.5px;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}#map .strip svg{width:16px;height:16px;flex:none}
.scale{font-size:10.5px;font-weight:600;line-height:1;text-align:center;color:#fff;text-shadow:0 0 3px #07202b,0 0 3px #07202b}.scale i{display:block;height:5px;margin-top:2px;border:1.5px solid #fff;border-top:0;filter:drop-shadow(0 0 1px #07202b)}#map .scale{left:6px;bottom:5px}
#chart{position:fixed;left:max(10px,env(safe-area-inset-left));right:max(10px,env(safe-area-inset-right));display:grid;grid-template:minmax(0,1fr) auto/minmax(0,1fr);background:rgba(9,24,32,.94);border:1px solid rgba(255,255,255,.2);border-radius:16px;overflow:hidden;box-shadow:0 6px 40px rgba(0,16,24,.5);-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;font-size:13px}
#chart .sheet{touch-action:none;cursor:crosshair}#chart .sheet:focus-visible{outline-offset:-3px}#chart .tools{position:absolute;left:8px;right:8px;top:8px;display:flex;gap:6px;pointer-events:none}#chart .tools>*{pointer-events:auto}#chart .tools button{min-height:44px;border-radius:9px;border:1px solid rgba(255,255,255,.2);background:rgba(9,24,32,.78);padding:0 11px;cursor:pointer;font-size:13px}#chart .tools button[aria-pressed=true]{background:var(--on);color:#14232a}#chart .tools .shut{margin-left:auto;width:44px;padding:0}
.rose{right:8px;top:58px;width:76px;height:76px}#chart .scale{left:12px;bottom:10px}
#chart .side{padding:7px 12px 8px;display:grid;gap:7px;align-content:start;grid-auto-rows:max-content;overflow:auto;max-height:46vh;touch-action:pan-y}#chart .spot{display:flex;align-items:center;gap:8px;min-height:48px}#chart .spot p{margin:0;flex:1;line-height:1.2}#chart .spot b{font-size:16px;font-weight:650;margin-right:2px}#chart .spot small,#chart .note{color:var(--dim);font-size:12px;margin:0}#chart .spot small{display:block}#chart .spot button{min-height:44px;padding:0 12px}
#chart .air{display:flex;flex-wrap:wrap;gap:2px 16px;margin:0}#chart .air span{white-space:nowrap}#chart .air svg{width:15px;height:15px;vertical-align:-3px;margin-right:4px}
#chart .ramp{height:9px;border-radius:3px}#chart .ticks{display:flex;justify-content:space-between;font-size:11px;color:var(--dim);font-variant-numeric:tabular-nums;margin-top:2px}#chart details{margin:-3px 0 -4px}#chart summary{position:relative;min-height:30px;line-height:30px;cursor:pointer;color:var(--dim);font-size:12.5px}#chart summary::after{content:'';position:absolute;inset:-7px 0 -6px} #chart details .note{margin-top:7px}#chart .keys{display:flex;flex-wrap:wrap;gap:3px 13px;font-size:12px;color:var(--dim)}#chart .keys span{white-space:nowrap}#chart .keys i{display:inline-block;width:15px;height:10px;border-radius:2px;margin-right:5px;vertical-align:-1px}
@media (max-height:600px) and (max-aspect-ratio:1/1){#chart .air,#chart .depths{display:none}#chart .side{gap:2px;padding:5px 11px}#chart details{margin:-2px 0 -5px}#chart .spot small{line-height:1.2}}
@media (max-width:350px){#chart .tools{gap:4px}#chart .tools button{padding:0 8px;white-space:nowrap}}
@media (min-width:480px) and (min-aspect-ratio:1/1){#chart{grid-template:minmax(0,1fr)/minmax(0,1fr) min(236px,38%)}#chart .side{max-height:none;gap:9px;padding:12px}#chart .air{flex-direction:column}#chart .spot{flex-wrap:wrap}#chart .spot p{flex:1 0 100%}#chart .spot button{flex:1}}
@media (min-width:1081px){#map{width:150px}#map .sheet{height:152px}}
@media (max-height:460px){#chart .rose{top:56px;width:64px;height:64px}#chart .side{gap:6px;padding:8px 11px}}
@media (max-width:480px) and (min-height:600px) and (orientation:portrait){#chart .tools{top:auto;bottom:8px}#chart .scale{bottom:62px}#chart .swell{bottom:62px}#chart .rose{top:8px}}
@media (max-height:350px){#map{width:104px}#map .sheet{height:92px}}
#chart details{margin:-7px 0 -8px}#chart summary{min-height:44px;line-height:44px}@media (max-height:600px) and (max-aspect-ratio:1/1){#chart details{margin:-2px 0 -5px}}
@media (hover:hover){#map:hover{border-color:rgba(255,255,255,.6)}}
@media (prefers-reduced-motion:reduce){.sheet canvas:nth-child(-n+2){transition:none}}
.measuring #chart{display:none}`;
const windIcon = (deg: number) => `<svg viewBox="-10 -10 20 20" aria-hidden="true"><path d="M0-9 6 7 0 3.6-6 7Z" fill="#9be7ff" stroke="${INK}" transform="rotate(${deg.toFixed(1)})"/></svg>`, chevrons = (deg: number) => `<g transform="rotate(${deg.toFixed(1)})" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M-6 7 0 2 6 7M-6 1 0-4 6 1" stroke="${INK}" stroke-width="4.5"/><path d="M-6 7 0 2 6 7M-6 1 0-4 6 1" stroke="#fff" stroke-width="2"/></g>`;
const swellIcon = (deg: number) => `<svg viewBox="-10 -10 20 20" aria-hidden="true">${chevrons(deg)}</svg>`;

export class MiniMap {
  // host: what the small map hangs under. wave: { engine, state, cam }. go: { look(), save() }.
  constructor(wave: Page, { host, panel, prefs = {}, go }: { host: HTMLElement; panel?: HTMLElement | null; prefs?: Partial<Layers>; go: Doing }) {
    this.wave = wave; this.go = go; this.prefs = { on: prefs.on !== false, lines: prefs.lines !== false, gusts: !!prefs.gusts, breaks: !!prefs.breaks }; this.open = false; this.due = 0; this.markers = []; /* wind: a makeWind() to show in place of the slider's */ this.wind = null; this.costs = new Float32Array(120); this.count = 0; this.spot = null; this.look = null; this.state = {};
    document.head.append(el('style', '', CSS)); const b = this.button = el('button', '', '<span class="sheet"></span><span class="strip"><span class="w"></span><b></b></span>') as Button; b.id = 'map'; b.type = 'button'; host.append(b); b.onclick = () => this.show(true);
    this.little = new Sheet(b.firstChild, true); b.firstChild.append(this.swellSmall = el('span', 'swell'), this.north = el('span', 'north'), el('span', 'scale', '<span></span><i></i>'));
    const c = this.chart = el('section', '', `<div class="sheet" tabindex="0" role="application"><span class="swell"></span><span class="rose"></span><span class="scale"><span></span><i></i></span><div class="tools"><button data-l="lines">Contours</button><button data-l="gusts">Wind</button><button data-l="breaks">Break line</button><button class="shut" aria-label="Close map">✕</button></div></div>
<div class="side"><div class="spot"><p role="status"></p><button class="btn" hidden>Look from here</button></div><p class="air"></p><div class="depths"><div class="ramp" role="img"></div><div class="ticks">${DEPTHS.map((d, i) => `<span>${d}${i === DEPTHS.length - 1 ? ' m' : ''}</span>`).join('')}</div></div><details><summary>Key and survey</summary><div class="keys"></div><p class="note"></p></details></div>`);
    c.id = 'chart'; c.hidden = true; c.setAttribute('role', 'dialog'); document.body.insertBefore(c, document.getElementById('lab')); this.pane = c.firstChild as HTMLElement; this.big = new Sheet(this.pane, false); for (const e of [...this.pane.children].slice(0, 4)) if (e.tagName !== 'CANVAS') this.pane.append(e); // canvases underneath
    const steps = DEPTHS.map((d, i) => `${css(waterColour(d))} ${(100 * i / (DEPTHS.length - 1)).toFixed(1)}%`); c.querySelector<HTMLElement>('.ramp')!.style.background = `linear-gradient(90deg, ${steps})`; c.querySelector('.ramp')!.setAttribute('aria-label', 'Water depth, light is shallow, dark is deep, in metres');
    c.querySelector('.keys')!.innerHTML = `<span><i style="background:#b3a878"></i>Dries at low water</span><span><i style="background:repeating-linear-gradient(135deg,#2a769a 0 3px,#9cc6d6 3px 4px)"></i>Estimated or by hand</span><span><i style="background:radial-gradient(circle,#9cc6d6 1px,#2a769a 1.4px) 0 0/5px 5px"></i>Interpolated</span><span><i style="background:${PEEL};border-radius:50%;width:9px;height:9px"></i>Lip throwing</span><span><i style="background:#fff;height:3px;vertical-align:3px"></i>Broken</span><span><i style="background:${PEEL};height:2px;vertical-align:4px"></i>Where a set breaks</span><span><i style="background:linear-gradient(90deg,#9cc6d6,#2a769a 50%,#123a50)"></i>Gust, lull</span>`;
    this.said = c.querySelector<HTMLElement>('.spot p')!; this.lookHere = c.querySelector<HTMLButtonElement>('.spot button')!; this.lookHere.onclick = () => { this.look = { x: this.spot!.x, z: this.spot!.z }; this.show(false); go.look(); };
    c.querySelector<HTMLElement>('.shut')!.onclick = () => this.show(false); for (const q of c.querySelectorAll<HTMLElement>('[data-l]')) { const k = q.dataset.l as Layer; q.setAttribute('aria-pressed', this.prefs[k] as unknown as string); q.onclick = () => { this.prefs[k] = !this.prefs[k]; q.setAttribute('aria-pressed', this.prefs[k] as unknown as string); if (k === 'lines' && this.big.lines) this.big.ink(this.floor!, this.prefs); this.stale = true; go.save(); }; }
    const row = el('label', 'row pick', 'Small map <input id="mapOn" type="checkbox">'); this.tick1 = row.lastChild as HTMLInputElement; this.tick1.checked = this.prefs.on; this.tick1.onchange = () => this.enable(this.tick1.checked); panel?.querySelector('#reset')?.before(row);
    this.touch(); addEventListener('resize', () => { this.due = 0; if (this.open) this.fit(); }); if (window.ResizeObserver) { const o = new ResizeObserver(() => { if (this.open) this.fit(); }); for (const q of ['header', 'footer']) { const n = document.querySelector(q); if (n) o.observe(n); } } addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || document.body.classList.contains('measuring')) return; if (e.key === 'Escape' && this.open) this.show(false); else if (e.key.toLowerCase() === 'm') this.show(!this.open); });
    document.getElementById('tune')?.addEventListener('click', () => { if (this.open && this.crowded()) this.show(false, true); }); this.button.hidden = !this.prefs.on;
  }
  get field() { return this.wave.engine.field; } get floor() { return this.wave.engine.floor; }
  enable(on: boolean) { this.prefs.on = on; this.tick1.checked = on; this.button.hidden = !on || this.open; if (!on) this.little.drop(); this.due = 0; this.go.save(); }
  // The large map takes the room between the buttons at the top and those at the bottom, and leaves the open panel alone when both fit.
  crowded() { return innerWidth < 1000; }
  show(on: boolean, quiet?: boolean) {
    if (on === this.open) return; this.open = on; this.chart.hidden = !on; this.button.hidden = on || !this.prefs.on; this.fingers.clear(); this.due = 0; this.stale = true;
    if (on) { const p = document.getElementById('panel'); if (p && !p.hidden && this.crowded()) document.getElementById('closePanel')!.click(); this.chart.querySelector('details')!.open = innerWidth >= 640 && innerHeight > 460; this.pick(null); this.big.k = ''; this.big.held = false; this.fit(); this.pane.focus({ preventScroll: true }); } else { this.big.drop(); if (!quiet) (this.button.hidden ? document.getElementById('tune') : this.button)?.focus({ preventScroll: true }); }
  }
  fit() { // sits between header and footer, whatever height they have on this screen
    const h = document.querySelector('header')?.getBoundingClientRect(), low = (q: string) => document.querySelector(q)?.getBoundingClientRect(), k = low('#breaks'), f = k && k.top > innerHeight / 2 ? k : low('footer'), s = this.chart.style; /* the places lie above the footer on a phone held upright */ s.top = `${Math.round((h?.bottom || 4) + 8)}px`; s.bottom = `${Math.round(innerHeight - (f?.top || innerHeight - 4) + 8)}px`; s.right = this.crowded() ? '' : `calc(${Math.max(16, 0)}px + 340px)`;
  }
  halt() { this.tick = () => {}; this.open = false; this.button.hidden = this.chart.hidden = true; } // after an error: gone, and the wave goes on
  viewFrom(F: Water, t: number, orbit: Orbit, hint?: number) { return lookFrom(F, this.look!, t, orbit, hint); }
  // ---- per frame. The app calls this after drawing a frame; it is not called while a benchmark holds the app.
  tick(now: number) {
    if (!this.open && !this.prefs.on || document.hidden || document.body.classList.contains('measuring')) return; const S = this.open ? this.big : this.little, F = this.field, floor = this.floor; if (F?.s !== this.made) this.due = 0;
    const gap = now - (this.last || now); this.last = now; if (S.job && S.work(clamp(gap * 0.18, S.small ? WORK : 5, 40), this.prefs)) this.due = 0; if (now < this.due) return; this.due = now + EVERY;
    const box = S.host, w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; const fresh = S.size(w, h), key = floor?.key || F?.key, C = chartOf(key, floor); if (fresh || S.k !== key) { const kept = S.k === key && S.held; S.k = key; if (S.small) S.view.fit(C.small); else if (!kept) { S.held = false; S.view.fit(C.large, TOP); S.widest = S.view.mpp * 1.35; frame(S.view, C); } this.dress(S, key, C); }
    if (F?.s !== this.made || floor !== this.under || this.wind !== this.given) { this.given = this.wind; this.made = F?.s; this.under = floor; this.blow = this.wind || (F ? windFor(F, { waves: false }) : null); this.tracks = null; if (this.at !== key) { this.at = key; this.pick(null); } else if (this.spot) this.pick(this.spot.x, this.spot.z); this.dress(this.little, key, C); this.dress(this.big, key, C); }
    if (floor && !this.fingers.size) S.ask(floor); S.place(); this.draw(S, now);
  }
  draw(S: Sheet, now: number) {
    const { state: s, cam, engine: e } = this.wave, t = s.t, c0 = performance.now(), V = S.view, P = this.state; let moving = this.stale || P.t !== t || P.x !== V.x || P.z !== V.z || P.m !== V.mpp || P.S !== S || P.w !== V.w || P.f !== this.made; if (cam) for (let i = 0; i < 3; i++) { if (P[i] !== cam.eye[i] || P[i + 3] !== cam.target[i]) moving = true; P[i] = cam.eye[i]; P[i + 3] = cam.target[i]; }
    for (const m of this.markers) { if (m.path) this.record(m, t); const q = m.x * 7 + m.z * 13 + (m.heading || 0); if (q !== m.last) { m.last = q; moving = true; } } if (!moving) return; // paused and nothing has moved
    P.t = t; P.x = V.x; P.z = V.z; P.m = V.mpp; P.S = S; P.w = V.w; P.f = this.made; this.stale = false; const g = S.g || (S.g = S.live.getContext('2d')!), d = S.ratio, F = this.field, size = S.small ? 0.92 : 1.25; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, V.w, V.h);
    if (!S.small && this.prefs.gusts && this.blow) this.drawWind(g, V, t);
    if (F?.def?.reach) { if (!S.small && this.prefs.breaks) this.drawTracks(g, V, F); drawWaves(g, V, F, t, size); }
    if (cam) drawCamera(g, V, cam, e.canvas.clientWidth / e.canvas.clientHeight, size); if (F?.def?.reach) drawPeels(g, V, F, t, s.focus, size); for (const m of this.markers) drawMarker(g, V, m, size);
    if (!S.small && this.spot) { const x = V.px(this.spot.x, this.spot.z), y = V.py(this.spot.x, this.spot.z); for (const [c, w] of [[INK, 4], [FOAM, 1.8]] as [string, number][]) { g.beginPath(); g.arc(x, y, 8, 0, 6.2832); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(x + 5 * a, y + 5 * b); g.lineTo(x + 13 * a, y + 13 * b); } g.strokeStyle = c; g.lineWidth = w; g.stroke(); } if (now - (this.spoke || 0) > 1000) { this.spoke = now; this.say(); } }
    this.costs[this.count++ % 120] = performance.now() - c0;
  }
  // Gusts as pale patches and lulls as dark ones, 3 m up, with streaks that run with the air: longer where it blows harder. The patches are redone four times a second.
  drawWind(g: CanvasRenderingContext2D, V: ChartView, t: number) {
    const W = this.blow!, D = this.haze ||= Object.assign(document.createElement('canvas'), { width: 0 }) as Haze, U = W.surface.u, Q = W.surface.w, sp = Math.hypot(U, Q); if (!(sp > 0.05)) return; const nx = Math.ceil(V.w / 8), ny = Math.ceil(V.h / 8), sig = Math.max(W.sigma, 0.05), key = `${Math.round(t * 4)} ${V.x} ${V.z} ${V.mpp} ${nx}`;
    if (D.width !== nx || D.height !== ny) { D.width = nx; D.height = ny; this.mist = new ImageData(nx, ny); this.puffs = [0, 0].map(() => new Float32Array(nx * ny)); D.key = ''; }
    if (D.key !== key) { // smoothed over about 30 pixels: a dot of the picture cannot show the many small gusts inside it, only their average
      D.key = key; const p = this.mist.data; let [A, B] = this.puffs; for (let j = 0, o = 0; j < ny; j++) for (let i = 0; i < nx; i++, o++) { const x = (i + 0.5) * V.w / nx, y = (j + 0.5) * V.h / ny, a = W.gustAt(V.wx(x, y), 3, V.wz(x, y), t, this.puff ||= new Float64Array(3)); A[o] = (a[0] * U + a[2] * Q) / sp / sig; }
      for (const st of [1, nx, 1, nx]) { for (let o = 0, n = nx * ny; o < n; o++) { const i = st === 1 ? o % nx : (o / nx) | 0, m = st === 1 ? nx : ny; B[o] = 0.5 * A[o] + 0.25 * (A[i ? o - st : o] + A[i < m - 1 ? o + st : o]); } const q = A; A = B; B = q; }
      for (let k = 0, o = 0; k < A.length; k++, o += 4) { const q = A[k], up = q > 0; p[o] = up ? 226 : 4; p[o + 1] = up ? 246 : 22; p[o + 2] = up ? 255 : 38; p[o + 3] = 255 * Math.min(0.45, (up ? 0.26 : 0.2) * Math.abs(q)); } D.getContext('2d')!.putImageData(this.mist, 0, 0);
    }
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'medium'; g.drawImage(D, 0, 0, V.w, V.h);
    const n = Math.round(V.w * V.h / 1500), sx = (V.c * Q + V.s * U) / V.mpp, sy = -(V.c * U - V.s * Q) / V.mpp; g.strokeStyle = '#ffffff'; g.lineWidth = 1.1; g.lineCap = 'round';
    for (let b = 0; b < 3; b++) { g.beginPath(); for (let i = b; i < n; i += 3) { const x = V.w * frac(i * 0.754877666 + sx * t / V.w), y = V.h * frac(i * 0.569840296 + sy * t / V.h), a = W.gustAt(V.wx(x, y), 3, V.wz(x, y), t, this.puff), u = U * 0.85 + a[0], w = Q * 0.85 + a[2], q = Math.hypot(u, w) / sp, l = clamp(13 * q * q, 2, 34) / (sp * V.mpp || 1), X = (V.c * w + V.s * u) * V.mpp * l, Y = -(V.c * u - V.s * w) * V.mpp * l; g.moveTo(x - X / 2, y - Y / 2); g.lineTo(x + X / 2, y + Y / 2); } g.globalAlpha = 0.35 + 0.15 * b; g.stroke(); } g.globalAlpha = 1;
  }
  drawTracks(g: CanvasRenderingContext2D, V: ChartView, F: WaveField) { const T = this.tracks ||= breakLines(F); g.lineJoin = g.lineCap = 'round'; for (const [c, a, w] of [[INK, 0.35, 3], [PEEL, 0.85, 1.3]] as [string, number, number][]) { g.beginPath(); for (const l of T) { g.moveTo(V.px(l[0], l[1]), V.py(l[0], l[1])); for (let i = 2; i < l.length; i += 2) g.lineTo(V.px(l[i], l[i + 1]), V.py(l[i], l[i + 1])); } g.strokeStyle = c; g.globalAlpha = a; g.lineWidth = w; g.stroke(); } g.globalAlpha = 1; }
  // ---- words and symbols that change only with the place, the wind or the scale
  dress(S: Sheet, key: string, C: ChartOf) {
    if (!S.view.w) return; const V = S.view, floor = this.floor, F = this.field, B = shorewardOf(key, floor), up = V.turn, W = this.blow?.surface, from = W ? fromCompass(W.dir, B) : 0, kt = W ? Math.round(W.knots) : 0, calm = kt < 1, arrow = W ? W.dir + up : 0, swell = up, name = F?.def?.name || key, len = niceScale(V.mpp, S.small ? 40 : 90), bar = S.small ? this.button.querySelector<Bar>('.scale')! : this.chart.querySelector<Bar>('.scale')!;
    bar.firstChild.textContent = len >= 1000 ? `${len / 1000} km` : `${len} m`; bar.lastChild.style.width = `${(len / V.mpp).toFixed(1)}px`; const N = up - B, says = calm ? 'calm' : `${compassName(from)} ${kt} knots`;
    if (S.small) { this.north.innerHTML = `<svg viewBox="-13 -13 26 26" aria-hidden="true"><circle r="11.5" fill="rgba(9,24,32,.6)"/><g transform="rotate(${N.toFixed(1)})"><path d="M0-11 3-5.5-3-5.5Z" fill="#fff"/></g><text transform="translate(${(-1.6 * Math.sin(N * RAD)).toFixed(1)} ${(1.6 * Math.cos(N * RAD) + 3.2).toFixed(1)})" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fff">N</text></svg>`; this.swellSmall.innerHTML = F?.def?.reach ? swellIcon(swell) : ''; this.button.querySelector('.w')!.innerHTML = calm ? '' : windIcon(arrow); this.button.querySelector('b')!.textContent = says; this.button.setAttribute('aria-label', `Map of ${name}. Wind ${calm ? 'calm' : `from ${compassName(from)}, ${kt} knots`}. Open the large map`); return; }
    const spoke = (d: number, t: string) => { const a = (d + N) * RAD; return `<text x="${(26 * Math.sin(a)).toFixed(1)}" y="${(-26 * Math.cos(a) + 3.6).toFixed(1)}" text-anchor="middle" font-size="${t === 'N' ? 11.5 : 10}" font-weight="${t === 'N' ? 750 : 600}" fill="${t === 'N' ? '#fff' : '#b9ccd2'}">${t}</text>`; };
    this.chart.querySelector('.rose')!.innerHTML = `<svg viewBox="-38 -38 76 76" role="img" aria-label="Compass: up is ${compassName(wrapB(B - up))}"><circle r="36" fill="rgba(9,24,32,.66)" stroke="rgba(255,255,255,.25)"/>${Array.from({ length: 16 }, (_, i) => `<path d="M0-35V-${i % 4 ? 33 : 31}" stroke="#fff" stroke-opacity=".6" transform="rotate(${(i * 22.5 + N).toFixed(1)})"/>`).join('')}${[[0, 'N'], [90, 'E'], [180, 'S'], [270, 'W']].map(a => spoke(...a as [number, string])).join('')}${calm ? '' : `<path d="M0-17 6-4 2-6V16H-2V-6L-6-4Z" fill="#9be7ff" stroke="${INK}" transform="rotate(${arrow.toFixed(1)})"/>`}</svg>`;
    this.pane.querySelector('.swell')!.innerHTML = F?.def?.reach ? swellIcon(swell) : ''; this.chart.setAttribute('aria-label', `Map of ${name}`); this.pane.setAttribute('aria-label', `Map of ${name}, ${compassName(B - up)} at the top. Arrow keys move it, plus and minus zoom, Enter reads the middle.`);
    this.chart.querySelector('.air')!.innerHTML = `<span>${calm ? 'No wind' : `${windIcon(arrow)}Wind from ${says}`}</span>` + (F?.def?.reach ? `<span>${swellIcon(swell)}Swell from ${compassName(B + 180)}, ${+F.s.period.toFixed(1)} s</span>` : ''); const t = floor?.tide || 0;
    this.chart.querySelector('.note')!.textContent = floor ? `Survey: ${floor.def.cell}. Depths from still water${t ? `, ${t} m above ${floor.def.zero}` : ` at ${floor.def.zero}`}. ${C.credit ? `Data, edited: ${C.credit}. ` : ''}Not for navigation.` : 'No seafloor loaded.'; this.say();
  }
  pick(x: number | null, z?: number) { this.spot = x === null ? null : { x, z } as Spot; this.lookHere.hidden = !this.spot; this.stale = true; this.say(); }
  say() { // what is under the chosen point
    const p = this.spot, f = this.floor; let s: string; if (!p) s = '<small>Tap to read the depth. Drag to move, pinch to zoom.</small>'; else {
      const d = f?.inside(p.x, p.z) ? f.depth(p.x, p.z) : null, t = this.wave.state.t; s = d === null ? '<b>No survey here</b>' : `<b>${Math.abs(d) < 10 ? Math.abs(d).toFixed(1) : Math.abs(d).toFixed(0)} m</b> ${d >= 0 ? 'deep' : 'above water'} <small>${NAMES[f!.material(p.x, p.z)]}, ${ORIGINS[f!.origin(p.x, p.z)]}`; if (this.blow && this.blow.surface.speed > 0.05) { const W = this.blow, g = W.gustAt(p.x, 3, p.z, t), m = W.mean(3) / W.surface.speed; s += `${d === null ? '<small>Wind' : ', wind'} ${(Math.hypot(W.surface.u * m + g[0], W.surface.w * m + g[2]) / KNOT).toFixed(0)} knots`; } if (d !== null || s.includes('<small>')) s += '</small>'; }
    if (s !== this.saying) { this.saying = s; this.said.innerHTML = s; }
  }
  // ---- fingers on the large map. iOS can swallow the end of a touch, so the first finger of a new touch clears anything left behind, as in app.js.
  touch() {
    const p = this.pane as unknown as Pane, pts = this.fingers = new Map(); let far = 0, start: number[] | null = null, tapping = false, heard = -1e9; const xy = (e: MouseEvent): [number, number] => { const r = p.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, end = (e: PointerEvent) => { pts.delete(e.pointerId); far = 0; this.due = 0; };
    p.onpointerdown = e => { if (e.target.closest('button')) return; heard = performance.now(); if (e.isPrimary) pts.clear(); pts.set(e.pointerId, xy(e)); far = 0; tapping = pts.size === 1; start = xy(e); try { p.setPointerCapture(e.pointerId); } catch { /* already released */ } };
    p.onpointermove = e => { const o = pts.get(e.pointerId); if (!o) return; if (e.pointerType === 'mouse' && !e.buttons) return end(e); const n = xy(e); if (tapping && Math.hypot(n[0] - start![0], n[1] - start![1]) < 8) return; tapping = false; pts.set(e.pointerId, n); if (pts.size === 1) this.move(o[0] - n[0], o[1] - n[1]); else { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (far && d) this.zoom(far / d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); far = d; } this.due = 0; };
    p.onpointerup = e => { const hit = tapping && pts.size === 1 && pts.has(e.pointerId); end(e); tapping = false; if (hit) { const [x, y] = xy(e), V = this.big.view; this.pick(V.wx(x, y), V.wz(x, y)); } }; p.onpointercancel = p.onlostpointercapture = end; addEventListener('blur', () => pts.clear());
    p.onclick = e => { if (e.target.closest('button') || performance.now() - heard < 3000) return; const [x, y] = xy(e), V = this.big.view; this.pick(V.wx(x, y), V.wz(x, y)); }; // a browser that is too busy may drop the touch and send only the click
    p.addEventListener('wheel', e => { e.preventDefault(); this.zoom(Math.exp(e.deltaY * 0.0015), ...xy(e)); this.due = 0; }, { passive: false });
    p.addEventListener('keydown', e => { if (e.target !== p) return; const V = this.big.view, k = { ArrowLeft: [-40, 0], ArrowRight: [40, 0], ArrowUp: [0, -40], ArrowDown: [0, 40] }[e.key]; if (k) this.move(...k as [number, number]); else if (e.key === '+' || e.key === '=') this.zoom(0.8, V.w / 2, V.h / 2); else if (e.key === '-') this.zoom(1.25, V.w / 2, V.h / 2); else if (e.key === 'Enter') this.pick(V.x, V.z); else return; e.preventDefault(); e.stopPropagation(); this.due = 0; });
  }
  move(px: number, py: number) { const V = this.big.view; this.hold(V, V.x + V.wx(px, py) - V.wx(0, 0), V.z + V.wz(px, py) - V.wz(0, 0), V.mpp); }
  zoom(f: number, px: number, py: number) { const S = this.big, V = S.view, x = V.wx(px, py), z = V.wz(px, py), m = clamp(V.mpp * f, 0.12, S.widest || 20), k = m / V.mpp; this.hold(V, x + (V.x - x) * k, z + (V.z - z) * k, m); }
  hold(V: ChartView, x: number, z: number, m: number) { const b = this.floor ? bounds(this.floor) : [-1e4, 1e4, -1e4, 1e4]; V.set(clamp(x, b[0], b[1]), clamp(z, b[2], b[3]), m); const S = this.big; S.held = true; const len = niceScale(m, 90), bar = this.chart.querySelector<Bar>('.scale')!; bar.firstChild.textContent = len >= 1000 ? `${len / 1000} km` : `${len} m`; bar.lastChild.style.width = `${(len / m).toFixed(1)}px`; S.place(); }
  // ---- things to show, for later: add({ kind: 'rider' | 'foil' | 'wing' | 'buoy', x, z, heading, trail, colour }). Move it by writing x, z and heading. trail: how many points of its path to keep.
  add(m: Marker) { if (m.trail) m.path = { p: new Float32Array(2 * m.trail), at: 0, n: 0, max: m.trail, t: -1e9 }; this.markers.push(m); this.stale = true; return m; }
  remove(m: Marker) { const i = this.markers.indexOf(m); if (i >= 0) this.markers.splice(i, 1); this.stale = true; }
  record(m: Marker, t: number) { const T = m.path!; if (t < T.t || t > T.t + 10) T.n = 0; T.t = t; const o = (T.at + T.max - 1) % T.max * 2; if (T.n && Math.hypot(T.p[o] - m.x, T.p[o + 1] - m.z) < 2) return; T.p[T.at * 2] = m.x; T.p[T.at * 2 + 1] = m.z; T.at = (T.at + 1) % T.max; T.n = Math.min(T.max, T.n + 1); }
  get cost() { const n = Math.min(120, this.count), a = [...this.costs.subarray(0, n)].sort((x, y) => x - y); return { redraws: this.count, median: a[n >> 1] || 0, p95: a[Math.floor(0.95 * (n - 1))] || 0 }; } // ms of script per live redraw
}
const NAMES = MATERIALS.map(m => ({ sand: 'Sand', rock: 'Rock', algae: 'Algae on rock', coral: 'Coral' })[m] || m), wrapB = (d: number) => ((d % 360) + 360) % 360;

// The camera left standing at a point of the map: at eye height above ground or water, turned to where the lip is throwing. Dragging turns the head, pinching zooms.
export function lookFrom(F: Water, spot: Spot, t: number, orbit: Orbit, hint?: number): Shot {
  const { w, next, f } = focusWave(F, t, hint), aim: (v: Wave) => number[] = F.open ? () => [spot.x - 90 * Math.cos(F.head), 0, spot.z - 90 * Math.sin(F.head)] : v => { /* on open water: upwind */ RIDE.max = F.def.reach * 0.9; const z = F.peelZ(v, t, v.td * 0.5, RIDE); return [F.crestX(v, z, t, J), 0.25 * v.L, z]; }, a = aim(w), b = f > 0 ? aim(next) : a, c = a.map((q, i) => mix(q, b[i], f)), ground = F.floor ? F.floor.height(spot.x, spot.z) : -F.def.bed, y = Math.max(ground, F.layers(spot.x, spot.z, t)[0].y) + 1.7;
  const dx = c[0] - spot.x, dz = c[2] - spot.z, r = Math.max(20, Math.hypot(dx, dz)), yaw = Math.atan2(dz, dx) + orbit.yaw, pitch = clamp(Math.atan2(c[1] - y, r) - orbit.pitch, -1.4, 1.4); // the far side of a drag moves the view as it does in the Inside camera
  return { eye: [spot.x, y, spot.z], target: [spot.x + r * Math.cos(pitch) * Math.cos(yaw), y + r * Math.sin(pitch), spot.z + r * Math.cos(pitch) * Math.sin(yaw)], fov: clamp(40 * orbit.zoom, 6, 95), near: 0.1, focus: F.open ? spot.z : F.peelZ(w, t, w.td * 0.5, { min: -F.def.reach, max: F.def.reach }), wave: w };
}
