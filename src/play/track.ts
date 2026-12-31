// Where he went: a point ten times a second with his speed there, and its drawing on a map. The maths of the map is a ChartView (src/chart.js).
const EVERY = 0.1, ROOM = 6000, INK = '#07202b', clamp = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x; // ten minutes; after that the oldest go
export const HEAT = ['#fff6d6', '#ffd479', '#ff9340', '#e8404a', '#8f1550']; // slow to fast. Warm, because the sea on the map is blue
const RGB = HEAT.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
const FINE = 0.5; // pixels: points of the line nearer together than this are one on the map, so that ten minutes cost no more to draw than one
export const BINS = 16, heat = Array.from({ length: BINS }, (_, i) => { const x = i / (BINS - 1) * (RGB.length - 1), k = Math.min(RGB.length - 2, Math.floor(x)); return `rgb(${RGB[k].map((v, c) => Math.round(v + (RGB[k + 1][c] - v) * (x - k))).join(' ')})`; });
import type { ChartView } from '../chart.js';
export interface Mark { x: number; z: number; v: number; up: boolean }
// best: where he was fastest, top: how fast. length: metres stood. d: x, z, speed and whether he stands, for each point
export interface Track { room: number; d: Float32Array; n: number; head: number; t: number; top: number; length: number; best: number[] | null; from: number; count: number }
export class Track {
  constructor(room = ROOM) { this.room = room; this.d = new Float32Array(room * 4); this.clear(); }
  clear() { this.n = this.head = 0; this.t = -Infinity; this.top = this.length = 0; this.best = null; this.from = -1; this.count = 0; }
  // up: he stands. Everything before that is drawn as a thin line, and does not count.
  push(t: number, x: number, z: number, speed: number, up: boolean) {
    if (t < this.t || t - this.t > 1) { if (t < this.t) this.clear(); } else if (t - this.t < EVERY - 1e-3) return false;
    const last = this.n && this.at(this.n - 1), o = this.head * 4; if (last && up && last.up) this.length += Math.hypot(x - last.x, z - last.z); this.d[o] = x; this.d[o + 1] = z; this.d[o + 2] = speed; this.d[o + 3] = up ? 1 : 0; this.head = (this.head + 1) % this.room; this.n = Math.min(this.n + 1, this.room); this.count++; this.t = t; if (up && speed > this.top) { this.top = speed; this.best = [x, z]; } return true;
  }
  at(i: number, o = {} as Mark) { const k = (this.head - this.n + i + this.room) % this.room * 4, d = this.d; o.x = d[k]; o.z = d[k + 1]; o.v = d[k + 2]; o.up = d[k + 3] > 0; return o; }
  get start() { for (let i = 0; i < this.n; i++) if (this.at(i).up) return i; return -1; }
  // The box [x0, x1, z0, z1] of what he rode, or of everything if he never stood.
  box() { const s = this.start, b = [Infinity, -Infinity, Infinity, -Infinity], p = {} as Mark; for (let i = Math.max(0, s); i < this.n; i++) { this.at(i, p); b[0] = Math.min(b[0], p.x); b[1] = Math.max(b[1], p.x); b[2] = Math.min(b[2], p.z); b[3] = Math.max(b[3], p.z); } return this.n ? b : null; }
}
// A box made wide enough: room metres around it, and never smaller than least across.
export function roomy([x0, x1, z0, z1]: number[], room: number, least: number) { const a = Math.max(0, least - (x1 - x0) - 2 * room) / 2 + room, b = Math.max(0, least - (z1 - z0) - 2 * room) / 2 + room; return [x0 - a, x1 + a, z0 - b, z1 + b]; }
// top: speed at the end of the colours, m/s. One path for each run of the same colour, dark edge first.
export function drawTrack(g: CanvasRenderingContext2D, V: ChartView, T: Track, top: number, size = 1) {
  if (T.n < 2) return; const p = {} as Mark, X = (i: number) => V.px(T.at(i, p).x, p.z), run = (from: number, to: number) => { g.beginPath(); let a = 0, b = 0; for (let i = from; i <= to; i++) { const x = X(i), y = V.py(p.x, p.z); if (i === from) g.moveTo(x, y); else if (i === to || Math.abs(x - a) + Math.abs(y - b) > FINE) g.lineTo(x, y); else continue; a = x; b = y; } }; g.save(); g.lineJoin = g.lineCap = 'round'; const s = T.start, first = s < 0 ? T.n - 1 : s;
  if (first > 0) { run(0, first); g.strokeStyle = 'rgb(255 255 255 / .75)'; g.lineWidth = 1.2 * size; g.setLineDash([2 * size, 3 * size]); g.stroke(); g.setLineDash([]); } if (s < 0) return g.restore();
  run(s, T.n - 1); g.strokeStyle = INK; g.globalAlpha = 0.7; g.lineWidth = 4.6 * size; g.stroke(); g.globalAlpha = 1; g.lineWidth = 2.8 * size; const bin = (i: number) => clamp(Math.floor(T.at(i, p).v / top * BINS), 0, BINS - 1); let from = s, k = bin(Math.min(s + 1, T.n - 1));
  for (let i = s + 1; i < T.n; i++) { const q = bin(i); if (q !== k) { run(from, i - 1 > from ? i - 1 : i); g.strokeStyle = heat[k]; g.stroke(); from = Math.max(from, i - 1); k = q; } } run(from, T.n - 1); g.strokeStyle = heat[k]; g.stroke(); g.restore();
}
export function ends(g: CanvasRenderingContext2D, V: ChartView, T: Track, size = 1) { // start: a ring. end: a filled square
  const s = T.start; if (s < 0) return; const a = T.at(s), b = T.at(T.n - 1), ax = V.px(a.x, a.z), ay = V.py(a.x, a.z), bx = V.px(b.x, b.z), by = V.py(b.x, b.z), r = 4 * size; g.lineWidth = 2 * size; g.strokeStyle = INK; g.fillStyle = '#fff'; g.beginPath(); g.arc(ax, ay, r, 0, 6.2832); g.fill(); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(ax, ay, 1.4 * size, 0, 6.2832); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.rect(bx - r * 0.85, by - r * 0.85, r * 1.7, r * 1.7); g.fill(); g.stroke();
}
