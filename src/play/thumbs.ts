// The thumbs in a shared film: small and see-through in the lower corners, the same round pads as on the screen, so that one sees what he asked for and what came of it. It only writes down and draws.
//   const T = new ThumbLog();   each picture of the ride: T.push(t, readThumbs(input, game, T))      T.at(t) => what was kept nearest before t, or null
//   drawThumbs(g, w, h, t, T, { two, west, till, foot })     two: both pads; west: the one pad stands left; till: when the ride ended, there they fade; foot: px that are taken below
//   settingsLine(g, w, h, parts, from) writes the settings beside the seconds and gives the height it took
import { FIELDS } from './game.js'; import { DEEDS, NAMES } from '../input/deed.js'; import { gauge } from '../input/pads.js'; import { uncurve, DEAD } from '../input/touch.js'; import { eases } from './ropeline.js'; import { RIM } from '../input/controls.js';
import type { Input } from '../input/index.js';
import type { Intent } from '../input/intent.js';
import type { Game } from './game.js';
import type { Turn } from '../input/pads.js';
// One thumb: whether it is on the screen, and where, right and down +. Both of them, the left one first; flip: -1 while left on the glass was his right
export type Spot = [on: boolean, x: number, y: number];
export interface Two extends Array<Spot> { flip?: number }
type Rim = ReturnType<typeof gauge>;
// What is kept of one picture; G: the rim of the pad, pads.js; word: a place in WORDS
export interface Read { P: Two | null; G?: Rim | false; word?: number; over?: number }
// The same as it is drawn; way: x, y and age of where the thumb was before
interface Drawn { on: boolean; x: number; y: number; way: [number, number, number][] }
export interface Kept { P: Drawn[]; G: Rim; over: number; word: string; since: number }
export interface Laid { two?: boolean; west?: boolean; till?: number; foot?: number }
const N = 13, F = Object.fromEntries(FIELDS.map((k, i) => [k, i])), WORDS = ['', ...DEEDS.slice(1).map(k => k === 'bail' ? 'Bail' : NAMES[k!])], num = (v: number) => Number.isFinite(v) ? v : 0, lim = (v: number) => Math.max(-1, Math.min(1, num(v)));
export const TRAIL = 0.5, SAID = 1.1, FADE = 0.4; // s: the way of the thumb that is still seen; how long the word of a button stays; how fast they go when the ride is over
// A ride run again from its log has no fingers: the log says where they were, ten times a second, see short below
const EVERY = 12 /* steps */, FINE = 50, NONE = 99;
export function fromLog(his: number[][] | null | undefined, count: number): Two | null { if (!his) return null; const P = [0, 1].map((j): Spot => { const a = his[j] || [], i = Math.min(Math.floor(count / EVERY), a.length / 2 - 1), n = Math.min(i + 1, a.length / 2 - 1), f = count / EVERY - i; if (i < 0 || a[2 * i] === NONE) return [false, 0, 0]; const v = (k: number) => (a[2 * i + k] + (a[2 * n] === NONE || f > 1 ? 0 : f * (a[2 * n + k] - a[2 * i + k]))) / FINE; return [true, v(0), v(1)]; }) as Two, S = his[2] || []; P.flip = 1; for (let i = 0; i < S.length && S[i] <= count / EVERY; i += 2) P.flip = S[i + 1]; return P; }
// Where they are now: fingers, or the keys, whose thumbs move on the pads as well
export const fingersOf = (a: { on?: boolean; m: { v: number }[] }[], ends: ArrayLike<{ on?: boolean; x: number; y: number }> | null | undefined): Two => [0, 1].map((i): Spot => { const f = a[i], v = ends?.[i]; return f?.on ? [true, f.m[0].v, lim(-f.m[1].v)] /* a finger counts up, a canvas down */ : [!!v?.on, uncurve(v?.x || 0), lim(-uncurve(v?.y || 0))]; });
export function readThumbs(input: Input, game: Game, log: ThumbLog): Read {
  const two = !input.thumbs.one, again = !!game.replay, I = game.hold, P: Two | null = again ? fromLog(log.his, game.count) : fingersOf(input.thumbs.a, input.ends); const flip = again ? P?.flip ?? 1 : input.flip; if (P) log.write(game.count, P, flip); // flip: -1 while left on the glass is his right, see picture() in input/index.js
  let word = 0; const n = Math.min(game.count, Math.floor(game.log.length / FIELDS.length)); for (let i = Math.max(0, log.count > n ? n : log.count); i < n; i++) word = game.log[i * FIELDS.length + F.deed] || word; log.count = n; // a press lasts one step of the ride, and a picture may stand for several
  const c: Turn | null | undefined = game.gauge ?? game.ride?.info.carve; if (c?.least && log.his && !two) { const x = P![0][0] ? P![0][1] : 0, u = Math.max(0, Math.min(1, (Math.abs(x) - DEAD) / (1 - DEAD))); c.ask = flip * Math.sign(x) * u * eases(game.plan!.release - game.t, game.beside_) * c.full; } // on the rope, where the lean says too little: from where the finger was, ten times a second
  const G = game.state === 'ride' && gauge(c, I.asks === 'lean', flip); return { P, G, word: game.state === 'over' && game.reason === 'bail' && !log.bailed ? (log.bailed = true, DEEDS.indexOf('bail')) : word, over: G && I.line !== null ? (I.over || 0) * (Math.sign(I.line) || 1) * flip : 0 };
}
// d: N numbers for each picture, in a ring; short: what goes into the log of the ride; his: the same out of a log that is run again; turns: see write(); mirrored: said of an older log, in which they were turned round
export interface ThumbLog { room: number; d: Float64Array; n: number; head: number; count: number; bailed: boolean; last: number; short: number[][]; turns: number[]; mirrored?: boolean; his?: number[][] | null }
export class ThumbLog {
  constructor(room = 120 * 60 + 2) { this.room = room; this.d = new Float64Array(room * N); this.clear(); }
  clear(count = 0) { this.n = this.head = 0; this.count = count; this.bailed = false; this.last = -Infinity; const keep = 2 * Math.floor(count / EVERY); this.short = [0, 1].map(j => this.short?.[j].slice(0, keep) || []); const S = this.turns || [], n = S.findIndex((v, i) => i % 2 === 0 && 2 * v >= keep); this.turns = n < 0 ? S : S.slice(0, n); } // from the middle of a ride: what he did before it stays in the log
  write(count: number, P: Two, flip = 1) { const i = Math.floor(count / EVERY); if ((this.turns.at(-1) ?? 1) !== flip) this.turns.push(i, flip); P.forEach(([on, x, y], j) => { const a = this.short[j], v = on ? [Math.round(x * FINE), Math.round(y * FINE)] : [NONE, 0]; while (a.length < 2 * i) a.push(...(a.length ? a.slice(-2) : [NONE, 0])); if (a.length === 2 * i) a.push(...v); }); } // for the ride's log: x, y of each thumb in fiftieths of the pad, right and down +; 99: not on the screen. turns: from which of them on left and right are turned round, [i, -1, k, 1, ...]
  get told(): number[][] { const S = this.turns; return S.length ? [...this.short, S] : this.short[1].some((v, i) => i % 2 === 0 && v !== NONE) ? this.short : [this.short[0]]; }
  push(t: number, { P, G, word = 0, over = 0 }: Read) { if (t <= this.last || !P) return; const d = this.d, o = this.head * N; d[o] = this.last = t; for (let i = 0; i < 2; i++) { d[o + 1 + 3 * i] = P[i][0] ? 1 : 0; d[o + 2 + 3 * i] = P[i][1]; d[o + 3 + 3 * i] = P[i][2]; } d[o + 7] = G ? G.got : NaN; d[o + 8] = G ? G.ask : 0; d[o + 9] = G && G.hold !== null ? G.hold : NaN; d[o + 10] = G && G.there ? 1 : 0; d[o + 11] = over; d[o + 12] = word; this.head = (this.head + 1) % this.room; this.n = Math.min(this.n + 1, this.room); }
  slot(i: number) { return (this.head - this.n + i + this.room) % this.room * N; }
  find(t: number) { let a = 0, b = this.n; while (a < b) { const m = a + b >> 1; if (this.d[this.slot(m)] <= t + 1e-9) a = m + 1; else b = m; } return a - 1; }
  at(t: number): Kept | null { const i = this.find(t); if (i < 0) return null; const d = this.d, o = this.slot(i), way: Drawn['way'][] = [[], []]; let word = 0, since = 0; for (let k = i; k >= 0; k--) { const q = this.slot(k), age = t - d[q]; if (age > Math.max(TRAIL, SAID)) break; if (!word && d[q + 12] && age <= SAID) { word = d[q + 12]; since = age; } if (age <= TRAIL) for (const j of [0, 1]) if (d[q + 1 + 3 * j]) way[j].push([d[q + 2 + 3 * j], d[q + 3 + 3 * j], age]); }
    return { P: [0, 1].map(j => ({ on: !!d[o + 1 + 3 * j], x: d[o + 2 + 3 * j], y: d[o + 3 + 3 * j], way: way[j] })), G: d[o + 7] === d[o + 7] ? { got: d[o + 7], ask: d[o + 8], hold: d[o + 9] === d[o + 9] ? d[o + 9] : null, there: !!d[o + 10] } : null, over: d[o + 11], word: WORDS[word] || '', since }; }
}
const CREAM = '244,236,220', GOLD = '255,212,121', DARK = '0,18,28', FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif', turn = (a: number) => (a - 90) * Math.PI / 180;
function pad(g: CanvasRenderingContext2D, X: number, Y: number, r: number, k: number, p: Drawn, G: Rim, over: number) {
  const ring = (R: number, a: number, b: number, c: string, wide: number) => { g.beginPath(); g.arc(X, Y, R, a, b); g.lineWidth = wide * k; g.strokeStyle = c; g.stroke(); }, mark = (a: number, c: string, wide: number) => { const q = turn(a); g.beginPath(); g.moveTo(X + Math.cos(q) * r * 0.88, Y + Math.sin(q) * r * 0.88); g.lineTo(X + Math.cos(q) * r * 1.12, Y + Math.sin(q) * r * 1.12); g.lineWidth = wide * k; g.strokeStyle = c; g.stroke(); };
  g.beginPath(); g.arc(X, Y, r, 0, 7); g.fillStyle = 'rgba(7,23,31,.34)'; g.fill(); ring(r, 0, 7, `rgba(${DARK},.35)`, 3.2); ring(r, 0, 7, `rgba(${p.on ? GOLD : CREAM},${p.on ? 0.75 : 0.5})`, 1.4); g.beginPath(); g.arc(X, Y, 1.8 * k, 0, 7); g.fillStyle = `rgba(${CREAM},.55)`; g.fill();
  if (G) { const side = Math.sign(over), out = Math.abs(over) > 0.5; if (out) ring(r, turn(side > 0 ? RIM[0] : -RIM[1]), turn(side > 0 ? RIM[1] : -RIM[0]), `rgba(${GOLD},1)`, 5); if (Math.abs(G.got) > 1) { const a = turn(Math.min(0, G.got)), b = turn(Math.max(0, G.got)); ring(r, a, b, `rgba(${DARK},.5)`, 6); ring(r, a, b, `rgba(${G.there ? GOLD : CREAM},${p.on ? 1 : 0.6})`, 3.6); } if (p.on) { if (G.hold !== null) mark(G.hold, '#ff7a4d', 2.4); const q = turn(out ? side * (RIM[0] + RIM[1]) / 2 : G.ask); g.beginPath(); g.arc(X + Math.cos(q) * r, Y + Math.sin(q) * r, 4 * k, 0, 7); g.fillStyle = `rgb(${GOLD})`; g.fill(); g.lineWidth = k; g.strokeStyle = `rgba(${DARK},.7)`; g.stroke(); } }
  for (let i = p.way.length - 1; i > 0; i--) { const [a, b, s] = p.way[i], [c, d, s2] = p.way[i - 1]; if (s - s2 > 0.12) continue; g.beginPath(); g.moveTo(X + a * r, Y + b * r); g.lineTo(X + c * r, Y + d * r); g.lineWidth = (2.5 + 5 * (1 - s / TRAIL)) * k; g.strokeStyle = `rgba(${GOLD},${(0.9 * (1 - s / TRAIL)).toFixed(3)})`; g.stroke(); }
  g.beginPath(); g.arc(X + p.x * r, Y + p.y * r, 8.5 * k, 0, 7); if (p.on) { g.fillStyle = `rgba(${GOLD},.95)`; g.fill(); } g.lineWidth = 1.8 * k; g.strokeStyle = p.on ? `rgba(${DARK},.6)` : `rgba(${CREAM},.8)`; g.stroke();
}
const ink = (g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number) => { g.lineWidth = size * 0.22; g.lineJoin = 'round'; g.strokeStyle = 'rgba(3,17,25,.65)'; g.strokeText(text, x, y); g.fillText(text, x, y); };
export function drawThumbs(g: CanvasRenderingContext2D, w: number, h: number, t: number, log: ThumbLog, { two = false, west = false, till = NaN, foot = 0 }: Laid = {}): boolean {
  const gone = t > till ? (t - till) / FADE : 0, s = log.at(t); if (!s || gone >= 1 && !(s.word && s.since < SAID)) return false; const k = Math.min(w, h) / 390, r = 43 * k, m = 16 * k, Y = h - foot - m - r, L = m + r, R = w - m - r; g.save(); g.lineCap = 'round'; const see = Math.max(0, 1 - gone);
  if (see > 0) { g.globalAlpha = see; if (two) { pad(g, L, Y, r, k, s.P[0], west ? null : s.G, s.over); pad(g, R, Y, r, k, s.P[1], west ? s.G : null, s.over); } else pad(g, west ? L : R, Y, r, k, s.P[0], s.G, s.over); }
  if (s.word) { const right = two || !west, size = 15 * k; g.globalAlpha = Math.min(1, (SAID - s.since) / 0.35); g.font = `700 ${size}px ${FONT}`; g.textBaseline = 'alphabetic'; g.textAlign = right ? 'right' : 'left'; g.fillStyle = `rgb(${GOLD})`; ink(g, s.word, right ? R - r - 8 * k : L + r + 8 * k, Y + size * 0.35, size); }
  g.restore(); return true;
}
// In as few lines as fit beside the seconds; what is one thing stays on one line
export function settingsLine(g: CanvasRenderingContext2D, w: number, h: number, parts: unknown[], from: number): number {
  const s = Math.min(w, h) * 0.032, size = s * 0.9, room = w - s - from; g.save(); g.font = `550 ${size}px ${FONT}`; g.textBaseline = 'alphabetic'; g.fillStyle = 'rgba(255,255,255,.88)'; const L = ['']; for (const p of parts.filter(Boolean) as string[]) { const next = L.at(-1) ? `${L.at(-1)}, ${p}` : p; if (g.measureText(next).width > room && L.at(-1)) L.push(p); else L[L.length - 1] = next; }
  L.forEach((l, i) => ink(g, l + (i < L.length - 1 ? ',' : ''), from, h - s - (L.length - 1 - i) * size * 1.3, size)); g.restore(); return s + L.length * size * 1.3;
}
