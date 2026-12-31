// The debug views: what the water, air, meshes and seafloor are doing, drawn into the scene with src/draw.js. Loaded the first time one is switched on. See docs/DEBUG.md.
// Every arrow is exactly what field.contactMany(), field.water() or wind() returned, times one length scale: no smoothing, no limit. Colours stop at the top of the scale and anything faster is white and counted.
import { CONTACT, FLOW, G } from './field.js'; import { COLS } from './layout.js'; import { windOf } from './windviz.js'; import { focusWave, ridge } from './cameras.js'; import { edgeZ } from './edge.js'; import { breath, slice as holeAt } from './spit.js'; import { boxSeen } from './ground.js'; import { WATER_VS } from './shaders.js'; import { nearer, Steady, ease } from './draw.js'; import { seaFrame, dropSea, SEA_VIEWS } from './seaviews.js'; // open water has views of its own
import type { Shot } from './cameras.js';
import type { Batch, BreakGpu, Draw, Prog, Target, Unit } from './draw.js';
import type { Water, Wave, WaveField } from './field.js';
import type { SeaFloor } from './floor.js';
import type { OpenView } from './open.js';
import type { OpenSea } from './sea.js';
import type { SeaSkin } from './skin.js';
import type { Slice } from './spit.js';
export type Vec = [number, number, number];
// A mesh, or the lines of one
interface Mesh { vao: WebGLVertexArrayObject; bufs: WebGLBuffer[]; n: number }
type Lines = Mesh | null;
interface Block { x0: number; y0: number; z0: number; x1: number; y1: number; z1: number }
// A stream of air out of an open end of the tube, from src/spit.js
interface Jet { z: number; v: number; run: number; area: number; of: { lost: number; leak: number } }
// One wave as it was drawn
interface Drawn { wv: Wave; m: Mesh; runs: { start: number; n: number }[]; grid: number[]; outer: number[] }
// The engine, with what it leaves for these views. boxes: x0 y0 z0 x1 y1 z1 of each block of water, and whether it was drawn; cullVp: the view to leave out by, in place of the real one
export interface DebugGpu extends Omit<BreakGpu, 'field'> {
  field: WaveField; debug: Draw; floor?: SeaFloor | null; cam: Shot; cullVp: Float32Array | null; boxes: [...Vec, ...Vec, boolean][] | null; meshes: Mesh[]; land: Omit<Mesh, 'n'> & { tris: number; blocks: Block[] }; patch: { n: number; vao: WebGLVertexArrayObject }; drawn: Drawn[]; under: boolean; openView?: OpenView;
}
export type View = 'surface' | 'slice' | 'air' | 'wires' | 'ground' | 'boxes' | 'probe' | 'error' | 'gusts';
// One place on the drawn surface, and how fast it leaves its water
interface Gap { x: number; y: number; z: number; col: number; nx: number; ny: number; nz: number; surface: number; water: number; error: number; tau: number }
export type Probe = ReturnType<typeof probeAt> & { fast?: number[]; gust?: { g: number; r: number; b: number }; local?: number };
// The map of gusts from above: its bytes, its size, metres to its edge, metres to where whitecaps are single ones, top of the scale, and which way one looks
export interface GustMap { px: Uint8Array; size: number; reach: number; caps: number; top: number; look: number[]; x: number; z: number; id: number }
interface Count { n: number; over: number; top?: number }
// What each view has to say about itself
interface Notes {
  surface?: Count; slice?: Count & { z?: number; deep: number }; sliceAir?: Count; air?: Count & { wet: number; lo?: number; hi?: number; spit?: { z: number; out: number; run: number; area: number; lost: number; leak: number }[] };
  error?: { n: number; over: number; half: number; p95: number; worst: Gap | null }; probe?: Probe | null; wires?: { tris: number[]; na?: number; nr?: number }; ground?: { land: number; cell: number; under: number } | null; boxes?: { kept: number; all: number }; gusts?: GustMap;
}
interface Options { frame: string; seconds: number; height: number; where: number; sliceAir: boolean; hold: boolean; follow: boolean; long?: number; reach?: number }
// Everything of these views that lives on the GPU
interface Store {
  cut?: { vao?: WebGLVertexArrayObject; bufs: WebGLBuffer[] } | null; wires?: Mesh[] | null; of?: Mesh[]; land?: Lines; landOf?: object; bed?: Lines; bedKey?: string; patch?: Lines; wireP?: Prog; lineP?: Prog; fillP?: Prog;
  sea?: Lines; seaOf?: object | null; seaP?: Prog; skin?: SeaSkin | null; top?: Target | null; topP?: Prog | null; topKey?: string | null; topAt?: number; topPx?: Uint8Array; topId?: number;
}
interface Pin { x: number; z: number; low: boolean; of?: string; off?: number[] | null }
// What putting an arrow needs, and what every view of a breaking wave is given
export interface Scale { V: number[]; max: number; over: number; top: number }
interface Look extends Scale { F: WaveField; D: Draw; t: number; w: Wave; zp: number; L: number; s: number }
export interface SeaLook extends Scale { F: OpenSea; D: Draw; t: number; c: number; s: number; cell: number; ia: number; ib: number; fa: number; fb: number; gust: number; sw: number; sa: number; past: number; lo: number; hi: number; at(a: number, b: number): number[] }
// One hue per thing, light for fast: orange is water, violet is air. Surface error: blue and red either side of grey. Mesh levels: three hues. Checked for colour blindness with the dataviz validator.
const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) as Vec, ramp = (...s: string[]) => { const c = s.map(hex), N = 64; return Array.from({ length: N + 1 }, (_, i) => { const x = i / N * (c.length - 1), k = Math.min(c.length - 2, x | 0); return [...c[k].map((v, j) => v + (c[k + 1][j] - v) * (x - k)), 1]; }); };
export const STOPS = { water: ['#7d3410', '#b84c16', '#e76624', '#f79a5c', '#ffd2a8'], air: ['#4a3a9e', '#6f5fd0', '#9887ef', '#bdb1fa', '#e4deff'], error: ['#338ced', '#7fb2e8', '#8b9196', '#e6928f', '#eb4a4c'], beyond: ['#0b3f87', '#7d0d12'], mesh: ['#e76624', '#00a888', '#338ced'] };
export const RAMP = { water: ramp(...STOPS.water), air: ramp(...STOPS.air), error: ramp(...STOPS.error).map((c, i) => [c[0], c[1], c[2], 0.55 + 0.45 * Math.min(1, Math.abs(i - 32) / 10)]) }, OVER = [1, 1, 1, 1], BEYOND = [hex(STOPS.beyond[0]), hex(STOPS.beyond[1])], INK = [0.94, 0.95, 0.95, 1], MESH = STOPS.mesh.map(hex);
const round = (v: number) => [2, 5, 10, 15, 20, 25, 30, 40, 50, 60, 80, 100].find(q => q >= v) || Math.ceil(v / 50) * 50;
const hyp = (a: number, b: number, c: number) => Math.sqrt(a * a + b * b + c * c);

// The velocity of the wave itself. crest: how fast the crest crosses the reef at z. pocket: of the breaking point, which also runs along the reef; what a surfer staying in the pocket keeps up with.
export function waveVelocity(F: WaveField, w: Wave, z: number, t: number, kind: string) {
  const e = 0.02; if (kind === 'crest') return [(F.crestX(w, z, t + e) - F.crestX(w, z, t - e)) / (2 * e), 0, 0]; if (kind !== 'pocket') return [0, 0, 0];
  const at = (s: number) => { const Z = edgeZ(F, w, s, w.td * 0.5, { min: -F.def.reach, max: F.def.reach }); return [ridge(F, w, Z, s), Z]; }, a = at(t - e), b = at(t + e); return [(b[0] - a[0]) / (2 * e), 0, (b[1] - a[1]) / (2 * e)];
}
// The slice of the lab's section view: z for a slider that runs from the whitewater (0) to the open face (1).
export const sliceZ = (F: WaveField, w: Wave, t: number, v: number) => edgeZ(F, w, t, w.td * 0.72 + 3.2 * (0.5 - v) * 2, { min: 0, max: F.def.reach });
// How fast the drawn surface moves outward, less how fast the water at it does, m/s, at columns of the section at z. More than 0: the surface runs away from its water. Less: water comes out through the surface.
// The surface is field.point(), the same shape the GPU draws, the lumps on whitewater included. The water is what field.contact() reports there. Chop is in the first and not in the second.
export function surfaceError(F: WaveField, w: Wave, z: number, t: number, cols: number[], out: Gap[] = []) {
  const e = 0.02, h = 0.002, J = [[z, t], [z + e, t], [z - e, t], [z, t + h], [z, t - h]].map(([a, b]) => F.joints(w, a, b)); let n = 0;
  for (const c of cols) {
    const [p, a, b, q, r] = J.map((j, i) => F.point(w, j, c, i === 1 ? z + e : i === 2 ? z - e : z, i === 3 ? t + h : i === 4 ? t - h : t)), l = F.point(w, J[0], Math.max(0, c - 1), z, t), m = F.point(w, J[0], Math.min(COLS - 1, c + 1), z, t); if (p.x <= J[0].rear + 0.01 || p.x >= J[0].front - 0.01) continue;
    const tx = m.x - l.x, ty = m.y - l.y, zx = (a.x - b.x) / (2 * e), zy = (a.y - b.y) / (2 * e); let nx = -ty, ny = tx, nz = ty * zx - tx * zy; const s = hyp(nx, ny, nz); if (!(s > 1e-3 * w.L)) continue; // where columns coincide, as in a tube that has closed, there is no direction to measure across
    nx /= s; ny /= s; nz /= s;
    let best = null, d = 2; for (const L of F.contact(p.x, p.y, z, t).layers) { const g = Math.abs(L.col - c); if (g < d) { d = g; best = L; } } if (!best) continue; // the sheet this column belongs to
    const surface = ((q.x - r.x) * nx + (q.y - r.y) * ny) / (2 * h), water = best.u * nx + best.v * ny + best.w * nz; out[n++] = { x: p.x, y: p.y, z, col: c, nx, ny, nz, surface, water, error: surface - water, tau: J[0].te - w.td };
  }
  out.length = n; return out;
}
// Everything known about the water and air at one place. low: the lowest sheet, for a place under the lip.
export function probeAt(e: { field: WaveField | OpenSea; floor?: SeaFloor | null }, x: number, z: number, t: number, low = false) {
  const F = e.field as WaveField, c = F.contact(x, low ? -1e3 : 1e3, z, t), s = c.surface, f = e.floor, air = [...windOf(F)(x, s.y + 2, z, t)], bed = f ? f.height(x, z) : null, o = F.water(x, s.y - 0.02, z, t);
  return { x, y: s.y, z, n: [s.nx, s.ny, s.nz ?? 0], v: [s.u, s.v, s.w], turbulence: s.turbulence, bed, depth: bed === null ? null : s.y - bed, flowBed: o.bed, air, roof: c.roof ? c.roof.y : null, tau: s.tau, col: s.col };
}
// Where a line of sight first meets water, or null. dir has length 1.
export function castToWater(F: WaveField, eye: number[], dir: number[], t: number, far = 900) {
  const o = {} as Water, wet = (d: number) => !F.water(eye[0] + dir[0] * d, eye[1] + dir[1] * d, eye[2] + dir[2] * d, t, o).air; let a = 0.3; if (wet(a)) return null;
  for (let b = a; a < far; a = b) { b = a + 0.05 + 0.008 * a; if (!wet(b)) continue; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (wet(m)) b = m; else a = m; } return [0, 1, 2].map(i => eye[i] + dir[i] * b); } return null;
}
export const VIEWS: View[] = ['surface', 'slice', 'air', 'wires', 'ground', 'boxes', 'probe', 'error', 'gusts']; // sliceAir belongs to slice; gusts is for open water only

export { SEA_VIEWS };
export interface Views { ink?: number[]; level?: Steady[]; net?: number;
  engine: DebugGpu; on: Partial<Record<View, boolean>>; o: Options; stamp: number; notes: Notes; key: string; gl: Store; pin: Pin | null; first?: [px: number, py: number] | null; ms: number; open?: boolean; held?: Float32Array | null; s?: object; w: Wave; V: number[]; max: number; errorTop: number; deep: number; lead: number[]; ref?: { v: number; from: number[]; to: number[] } | null;
  P?: Float64Array<ArrayBuffer>; C?: Float64Array<ArrayBuffer>; E?: Float64Array<ArrayBuffer>; T?: Float64Array; z: number; q?: Water; v?: Float64Array<ArrayBuffer>; cols?: number[]; fill: Float32Array<ArrayBuffer>; fresh: boolean; sea?: SeaLook; gustTop: number;
}
export class Views { // an engine.extras entry
  constructor(engine: DebugGpu) { this.engine = engine; this.on = {}; this.o = { frame: 'still', seconds: 0, height: 5, where: 0.5, sliceAir: true, hold: false, follow: false }; this.stamp = 0; this.notes = {}; this.key = ''; this.gl = {}; this.pin = null; this.ms = 0; }
  set(o: Partial<Options>) { Object.assign(this.o, o); this.stamp++; }
  toggle(k: View, v: boolean) { this.on[k] = v; this.stamp++; if (!v) this.drop(k); if (k === 'boxes') { this.engine.boxes = v ? [] : null; if (!v) { this.o.hold = false; this.engine.cullVp = null; } } }
  get any() { return VIEWS.some(k => this.on[k]); }
  drop(k: View) { const D = this.engine.debug; for (const n of { surface: ['v:surface'], slice: ['v:slice', 'v:sliceAir', 'v:cut'], air: ['v:air', 'v:spit'], ground: [], boxes: ['v:boxes'], probe: ['v:probe', 'v:probeAir'], error: ['v:error'] }[k as 'surface'] || []) D.clear(n); delete this.notes[k]; if (k === 'slice') delete this.notes.sliceAir; if (!['surface', 'slice', 'air'].some(q => this.on[q as View])) { D.clear('v:ref'); this.ref = null; }
    dropSea(this, k); const free = (m: Store['cut']) => this.free(m); if (k === 'wires') { this.gl.wires?.forEach(free); this.gl.wires = null; } if (k === 'ground') { for (const q of ['land', 'bed', 'patch'] as ('land' | 'bed' | 'patch')[]) { free(this.gl[q]); this.gl[q] = null; } } if (k === 'slice') { free(this.gl.cut); this.gl.cut = null; } }
  free(m: Store['cut']) { if (!m) return; const gl = this.engine.gl; gl.deleteVertexArray(m.vao!); m.bufs.forEach(b => gl.deleteBuffer(b)); }
  // Top of the colour scale for a break: fixed, so that colours can be compared from moment to moment.
  top(F: WaveField, V: number[]) { const s = Math.sqrt(G * F.L), v = hyp(...V as Vec); return round(v ? v + 0.9 * s : 1.45 * s); }
  get seconds() { return this.o.seconds || Math.round(4 * Math.sqrt(this.engine.field.L / 10)) / 20; } // arrows on a bigger wave are longer, unless a length was chosen
  frame(e: DebugGpu, t: number, cam: Shot, vp: Float32Array) {
    if (!!e.field.open !== !!this.open) { this.open = !!e.field.open; for (const k of VIEWS) this.drop(k); e.debug.clear('v:ref'); this.key = ''; this.ref = e.cullVp = this.held = null; } // from a break to open water or back: nothing of the one stays in the other
    if (!this.any) return; const c0 = performance.now(); if (this.open) { e.cam = cam; seaFrame(this, e, t, cam, vp); this.ms = performance.now() - c0; return; } const F = e.field, D = e.debug, on = this.on, o = this.o, w = cam.wave || focusWave(F, t).w, zp = cam.focus ?? F.peelZ(w, t, w.td * 0.5), L = F.L; e.cullVp = on.boxes && o.hold ? this.held ||= new Float32Array(vp) : this.held = null;
    e.cam = cam; if (this.first) { const p = this.first; this.first = null; this.tap(t, ...p); }
    if (on.wires) this.wires(e, t, cam, vp); if (on.ground) this.ground(e, cam, vp, w, zp, t);
    if (F.s !== this.s) this.stamp++; const key = [t, this.stamp, w.i, zp.toFixed(3), !!e.floor].join(); if (this.pin && this.pin.of !== F.key) this.pin = this.pin.of ? null : { ...this.pin, of: F.key }; this.s = F.s; this.w = w; // a pin belongs to its break
    if (key !== this.key) { // while time stands still nothing is worked out again
      this.key = key; const V = this.V = waveVelocity(F, w, zp, t, o.frame), max = this.max = this.top(F, V), k = { F, D, t, w, zp, L, V, max, s: this.seconds } as Look;
      if (on.surface) this.surface(k); if (on.slice) this.slice(k); if (on.air) this.air(k); if (on.error) this.error(k); if (on.probe) this.probe(k); this.lead = [F.crestX(w, zp, t), zp];
    }
    if (this.gl.cut && on.slice) this.cut(e, cam, vp); if (on.boxes) this.boxes(e, vp); if (on.surface || on.slice || on.air) this.reference(D, F, cam, t, L); this.ms = performance.now() - c0;
  }
  // Arrow in colour by speed. seen: how strong; at the edge of a net that goes along with the wave they come and go by fading.
  // V is the wave's own velocity, taken off when asked for.
  put(b: Batch, kind: 'water' | 'air', k: Scale, x: number, y: number, z: number, u: number, v: number, w: number, seen = 1) { u -= k.V[0]; v -= k.V[1]; w -= k.V[2]; const s = hyp(u, v, w), over = s > k.max; let c = over ? OVER : RAMP[kind][Math.min(64, Math.round(s / k.max * 64))]; if (seen < 1) { const q = this.ink ||= [0, 0, 0, 1]; q[0] = c[0]; q[1] = c[1]; q[2] = c[2]; q[3] = seen; c = q; } b.arrow(x, y, z, u, v, w, c); if (over) k.over++; k.top = Math.max(k.top, s); }
  begin(k: Pick<Look, 'D' | 's' | 'over' | 'top'>, name: string, o: Parameters<Draw['batch']>[1]) { k.over = 0; k.top = 0; return k.D.batch(name, { scale: k.s, ...o }).reset(); }
  // Rows of points across the wave, each following the crest line; two answers for each: the highest sheet and the lowest, which differ under the lip.
  surface(k: Look) {
    const { F, w, L, t, zp } = k, b = this.begin(k, 'v:surface', { width: 0.007 * L, through: 0.4, max: 4 }), dz = 0.28 * L, dx = 0.15 * L, nx = 25, nz = 21, n = nx * nz, P = this.P ||= new Float64Array(n * 3), C = this.C?.length === n * CONTACT.stride ? this.C : this.C = new Float64Array(n * CONTACT.stride), E = this.E ||= new Float64Array(n * FLOW.stride), top = this.T ||= new Float64Array(n), z0 = Math.round(zp / dz) - (nz >> 1), level = (this.level ||= [new Steady(n), new Steady(n)]).map(q => q.at(t));
    for (let j = 0, i = 0; j < nz; j++) { const z = (z0 + j) * dz, c = F.crestX(w, z, t); for (let q = 0; q < nx; q++, i++) { P[i * 3] = c + (q - 10) * dx; P[i * 3 + 2] = z; } }
    for (const low of [false, true]) { for (let i = 0; i < n; i++) P[i * 3 + 1] = low ? -1e3 : 1e3; F.contactMany(P, t, C, n, 0, E); for (let i = 0; i < n; i++) { const o = i * CONTACT.stride, y = C[o + CONTACT.y]; if (!low) top[i] = y; else if (y > top[i] - 1e-6) continue; const row = z0 + (i / nx | 0), at = ((row % nz + nz) % nz) * nx + i % nx; this.put(b, 'water', k, P[i * 3], level[+low].of(at, row + 1e5 * w.i, y, 0.1 * L), P[i * 3 + 2], C[o + CONTACT.u], C[o + CONTACT.v], E[i * FLOW.stride + FLOW.w], ease((10.5 - Math.abs(row - zp / dz)) / 2.5)); } }
    this.notes.surface = { n: b.n, over: k.over, top: k.top };
  }
  slice(k: Look) {
    const { F, w, L, t } = k, z = this.z = sliceZ(F, w, t, this.o.where), W = this.begin(k, 'v:slice', { width: 0.008 * L, through: 0.85, max: 4 }), f = this.engine.floor, d = 0.1 * L, dy = 0.075 * L, j = F.joints(w, z, t), x0 = j.crest - 1.75 * L, x1 = j.crest + 2.3 * L, o = this.q ||= {} as Water; let deep = 0;
    // The cut: water filled in between its sheets and the ground, so the arrows have a plain ground to stand on.
    const N = 220, tri: number[] = [], bed = (x: number) => f ? f.height(x, z) : F.water(x, -1e3, z, t, o).bed, line = k.D.batch('v:cut', { width: 0.012 * L, through: 0.8, max: 2.2, casing: 0.4 }).reset(); let last = null;
    const quad = (a: number, b: number, y0: number, y1: number, Y0: number, Y1: number) => tri.push(a, y0, z, b, Y0, z, b, Y1, z, a, y0, z, b, Y1, z, a, y1, z);
    for (let i = 0; i <= N; i++) { const x = x0 + (x1 - x0) * i / N, h = F.layers(x, z, t), g = bed(x), c = { x, g, h }, dash = i & 2; if (last) { const a = last.h, m = last.x; if (a.length === h.length) { for (let q = 0; q < h.length; q += 2) quad(m, x, a[q + 1]?.y ?? last.g, a[q].y, h[q + 1]?.y ?? g, h[q].y); } else for (let q = 0; q < h.length; q += 2) quad(m, x, h[q + 1]?.y ?? g, h[q].y, h[q + 1]?.y ?? g, h[q].y);
      line.line(m, last.g, z, x, g, z, [0.86, 0.74, 0.52, 1]); if (dash && w) { const p = F.water(m, -1e3, z, t, o).bed, r = F.water(x, -1e3, z, t, o).bed; if (Math.abs(p - r) < 0.5 * L) line.line(m, p, z, x, r, z, [0.62, 0.66, 0.68, 1]); } } last = c; }
    let p = null; for (let c = 0; c < COLS; c++) { const q = F.point(w, j, c, z, t); if (p && q.x > x0 && q.x < x1) line.line(p.x, p.y, z, q.x, q.y, z, INK); p = q; } this.fill = new Float32Array(tri); this.fresh = true; this.gl.cut ||= { bufs: [] };
    // Arrows on a level grid, wherever field.water() says there is water; and a row on the surface itself from contact().
    for (let x = x0; x <= x1; x += d) { for (const s of F.layers(x, z, t)) this.put(W, 'water', k, x, s.y, z, s.u, s.v, s.w); for (let y = Math.ceil(-1.1 * L / dy) * dy; y < 1.2 * L; y += dy) { F.water(x, y, z, t, o); if (o.air) continue; if (y < o.bed || f && y < f.height(x, z)) { deep++; continue; } if (o.depth > 0.3 * dy) this.put(W, 'water', k, x, y, z, o.u, o.v, o.w); } }
    this.notes.slice = { n: W.n, over: k.over, top: k.top, z, deep };
    if (this.o.sliceAir) { const A = this.begin(k, 'v:sliceAir', { width: 0.008 * L, through: 0.6, max: 4 }), wind = windOf(F), v = this.v ||= new Float64Array(3); for (let x = x0; x <= x1; x += 1.6 * d) for (let y = Math.ceil(-0.4 * L / dy) * dy; y < 1.25 * L; y += 1.9 * dy) { F.water(x, y, z, t, o); if (!o.air || -o.depth < 0.12 * dy || f && y < f.height(x, z)) continue; wind(x, y, z, t, v); this.put(A, 'air', k, x, y, z, ...v as unknown as Vec); } this.notes.sliceAir = { n: A.n, over: k.over, top: k.top }; }
    else { k.D.clear('v:sliceAir'); delete this.notes.sliceAir; }
  }
  // Air on a level grid. A point that is under water at this moment has no answer: it is a grey dot, and counted.
  air(k: Look) {
    const { F, w, L, t, zp } = k, b = this.begin(k, 'v:air', { width: 0.008 * L, through: 0.35, max: 3.6 }), y = this.o.height, d = Math.max(1, Math.round(0.36 * L)), wind = windOf(F), v = this.v ||= new Float64Array(3), o = this.q ||= {} as Water, f = this.engine.floor, xm = (F.crestX(w, zp, t) + 0.25 * L) / d, xc = Math.round(xm), zc = Math.round(zp / d); let wet = 0;
    for (let j = -7; j <= 7; j++) for (let i = -6; i <= 7; i++) { const x = (xc + i) * d, z = (zc + j) * d; F.water(x, y, z, t, o); if (!o.air || f && y < f.height(x, z)) { wet++; b.dot(x, y, z, [0.6, 0.63, 0.66, 0.9]); continue; } wind(x, y, z, t, v); this.put(b, 'air', k, x, y, z, ...v as unknown as Vec, ease((6.5 - Math.abs(xc + i - xm)) / 2) * ease((7.5 - Math.abs(zc + j - zp / d)) / 2)); }
    this.notes.air = { n: b.n - wet, over: k.over, top: k.top, wet };
    // The tube's open ends: a thick arrow for the air that is driven out, and for the wave as a whole what leaves and what leaks.
    const q = breath(F, w), S = q.step(Math.max(0, Math.floor((t - w.T) / q.dt))), a = this.begin(k, 'v:spit', { width: 0.022 * L, through: 0.7, max: 9 }), c = {} as Slice; for (const e of S.ends) { holeAt(F, w, e.z, t, c, true); this.put(a, 'air', k, c.hx, c.hy, e.z, 0, 0, e.side * e.v); } this.notes.air.spit = S.ends.map((e: Jet) => ({ z: e.z, out: e.v, run: e.run, area: e.area, lost: e.of.lost, leak: e.of.leak }));
  }
  error(k: Look) {
    const { F, w, L, t, zp } = k, b = k.D.batch('v:error', { width: 0.075 * L, through: 0, min: 3, max: 12, casing: 0 }).reset(), cols = this.cols ||= Array.from({ length: 34 }, (_, i) => 10 + Math.round(i * 5.3)), all: number[] = [], out: Gap[] = [], dz = 0.22 * L, z0 = Math.round(zp / dz), top = this.errorTop = round(0.25 * Math.sqrt(G * L)); let over = 0, worst: Gap | null = null;
    for (let j = -12; j <= 12; j++) for (const p of surfaceError(F, w, (z0 + j) * dz, t, cols, out)) { const v = p.error, c = Math.abs(v) > top ? (over++, BEYOND[+(v > 0)]) : RAMP.error[Math.round(32 + 32 * v / top)]; b.dot(p.x, p.y, p.z, c); all.push(Math.abs(v)); if (!worst || Math.abs(v) > Math.abs(worst.error)) worst = p; }
    all.sort((a, b) => a - b); const at = (q: number) => all[Math.floor(q * (all.length - 1))] || 0; this.notes.error = { n: all.length, over, half: at(0.5), p95: at(0.95), worst };
  }
  // ---- the pinned probe ----
  tap(t: number, px: number, py: number) { // CSS pixels on the canvas
    const c = this.engine.cam, C = this.engine.canvas, W = C.clientWidth, H = C.clientHeight, ty = Math.tan(c.fov * Math.PI / 360), nm = (a: number[]) => { const l = Math.hypot(...a); return a.map(v => v / l); }, f = nm(c.target.map((v, i) => v - c.eye[i])), r = nm([-f[2], 0, f[0]]), u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], X = (2 * px / W - 1) * ty * W / H, Y = (1 - 2 * py / H) * ty, d = nm(f.map((v, i) => v + X * r[i] + Y * u[i])), F = this.engine.field;
    const p = castToWater(F, c.eye, d, t, F.open ? 6000 : 900); if (!p) return false; const s = F.contact(p[0], p[1], p[2], t, 0.05), low = s.layers.length > 1 && s.surface === s.layers.at(-1); this.pin = { x: p[0], z: p[2], low }; this.stamp++; return true;
  }
  pocketAt(t: number) { const F = this.engine.field, w = this.w, z = edgeZ(F, w, t, w.td * 0.5, { min: -F.def.reach, max: F.def.reach }); return [F.crestX(w, z, t), z]; }
  // Kept beside the pocket, the probe holds its distance from it from the moment that was switched on, and goes over to the next wave with the camera. Switched off, it stays where it is.
  anchor(t: number) { const p = this.pin!; if (this.o.follow === !!p.off) return; const [x, z] = this.pocketAt(t); if (p.off) { p.x = x + p.off[0]; p.z = z + p.off[1]; p.off = null; } else p.off = [p.x - x, p.z - z]; }
  pinAt(t: number) { const p = this.pin!; if (!p.off) return p; const [x, z] = this.pocketAt(t); return { ...p, x: x + p.off[0], z: z + p.off[1] }; }
  probe(k: Look) {
    const b = k.D.batch('v:probe', { top: 1, through: 0.7, width: 0.012 * k.L, max: 5, min: 2.2, scale: k.s }).reset(); k.over = k.top = 0; if (!this.pin) { this.notes.probe = null; return; }
    this.anchor(k.t); const p = this.pinAt(k.t), q: Probe = this.notes.probe = probeAt(this.engine, p.x, p.z, k.t, p.low), { x, y, z } = q; b.dot(x, y, z, INK, 0.03 * k.L); this.put(b, 'water', k, x, y, z, ...q.v as Vec); q.fast = [k.over]; b.line(x, y, z, x, y + 2, z, [0.75, 0.79, 0.8, 0.8], 0.004 * k.L); this.put(b, 'air', k, x, y + 2, z, ...q.air as unknown as Vec); const s = 0.12 * k.L / k.s; b.arrow(x, y, z, q.n[0] * s, q.n[1] * s, q.n[2] * s, INK); q.fast[1] = k.over - q.fast[0]; // the normal has no speed: drawn 0.12 L long
  }
  history(t: number, n = 90, span = 6) { const p = []; for (let i = 0; i <= n; i++) { const s = t + (i / n - 0.75) * span, a = this.pinAt(s), c = this.engine.field.contact(a.x, a.low ? -1e3 : 1e3, a.z, s).surface; p.push({ t: s - t, y: c.y, v: hyp(c.u, c.v, c.w) }); } return p; } // exact at any time, past or to come: the wave needs no recording
  // ---- meshes ----
  // The water mesh as lines: the same vertex shader, the same vertex buffer and the same index ranges as the frame just drawn. Two triangles share a diagonal, so six indices become three edges.
  wires(e: DebugGpu, t: number, cam: Shot, vp: Float32Array) {
    const gl = e.gl; if (!this.gl.wires || this.gl.of !== e.meshes) { this.gl.wires?.forEach(m => { gl.deleteVertexArray(m.vao); m.bufs.forEach(b => gl.deleteBuffer(b)); }); this.gl.of = e.meshes; this.gl.wires = e.meshes.map((m: Mesh) => { const ix = new Uint32Array(m.n); gl.bindVertexArray(m.vao); gl.getBufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, ix); gl.bindVertexArray(null); return this.lines(edges(ix), m.bufs[0], 2); }); }
    const P = this.gl.wireP ||= e.program(WATER_VS, WIRE_FS, ['aG']), u = P.u; gl.useProgram(P.p); e.bind(P, [['uA0', e.tex.a0, 1]]); gl.uniformMatrix4fv(u.uVP, false, nearer(vp, cam.eye, 0.997)); gl.uniform3fv(u.uEye, cam.eye); e.breakUniforms(u, t); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); const tris = [0, 0, 0];
    for (const { wv, m, runs, grid, outer } of e.drawn) { if (!runs.length) continue; const i = e.meshes.indexOf(m), q = this.gl.wires[i]; e.waveUniforms(u, wv, t); gl.uniform4fv(u.uGrid, grid); gl.uniform2fv(u.uOuter, outer); gl.uniform4f(u.uInk, ...MESH[i], 0.4); gl.uniform1f(u.uFar, 26 * e.field.L); gl.bindVertexArray(q.vao); for (const r of runs) { gl.drawElements(gl.LINES, r.n, gl.UNSIGNED_INT, r.start * 4); tris[i] += r.n / 3; } }
    gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null); this.notes.wires = { tris };
  }
  lines(index: Uint32Array<ArrayBuffer>, buffer: WebGLBuffer, size: number, bufs: WebGLBuffer[] = []) { const gl = this.engine.gl, vao = gl.createVertexArray(), ib = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, size, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); gl.bindVertexArray(null); return { vao, bufs: [ib, ...bufs], n: index.length }; }
  // The drawn ground's own triangles, and under water, where the bottom is shaded and not meshed, a grid read from floor.height() every few metres, coloured by depth.
  ground(e: DebugGpu, cam: Shot, vp: Float32Array, w: Wave, zp: number, t: number) {
    const gl = e.gl, F = e.field, f = e.floor; if (!f) { this.notes.ground = null; return; } const P = this.gl.lineP ||= e.program(LINE_VS, LINE_FS, []), u = P.u, L = F.L, cell = Math.max(2, Math.round(0.2 * L)), N = 72, near = [Math.round((F.crestX(w, zp, t) + 0.8 * L) / cell / 9) * 9, Math.round(zp / cell / 9) * 9];
    if (this.gl.landOf !== e.land) { this.gl.landOf = e.land; const m = this.gl.land; if (m) { gl.deleteVertexArray(m.vao); m.bufs.forEach(b => gl.deleteBuffer(b)); } this.gl.land = null; } if (!this.gl.land) { const ix = new Uint32Array(e.land.tris * 3); gl.bindVertexArray(e.land.vao); gl.getBufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, ix); gl.bindVertexArray(null); this.gl.land = this.lines(allEdges(ix), e.land.bufs[0], 3); }
    const key = f.key + near + cell; if (!this.gl.bed || this.gl.bedKey !== key) { const m = this.gl.bed; if (m) { gl.deleteVertexArray(m.vao); m.bufs.forEach(b => gl.deleteBuffer(b)); } this.gl.bedKey = key; const v = new Float32Array((N + 1) ** 2 * 3), ix: number[] = []; for (let j = 0, k = 0; j <= N; j++) for (let i = 0; i <= N; i++, k++) { const x = (near[0] + i - N / 2) * cell, z = (near[1] + j - N / 2) * cell; v[k * 3] = x; v[k * 3 + 1] = f.height(x, z); v[k * 3 + 2] = z; if (i < N) ix.push(k, k + 1); if (j < N) ix.push(k, k + N + 1); } const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); this.gl.bed = this.lines(new Uint32Array(ix), b, 3, [b]); }
    gl.useProgram(P.p); gl.uniformMatrix4fv(u.uVP, false, nearer(vp, cam.eye, 0.997)); gl.uniform3fv(u.uEye, cam.eye); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); this.deep = round(F.def.bed * 2);
    const go = (m: Mesh, far: number, land: number) => { gl.bindVertexArray(m.vao); gl.uniform4f(u.uK, far, land, this.deep, 0); for (const [fn, a] of [[gl.GREATER, 0.5], [gl.LEQUAL, 0.85]]) { gl.depthFunc(fn); gl.uniform1f(u.uA, land && fn === gl.GREATER ? 0.12 : a); gl.drawElements(gl.LINES, m.n, gl.UNSIGNED_INT, 0); } }; go(this.gl.bed!, 30 * L, 0); go(this.gl.land!, 900, 1);
    gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null); this.notes.ground = { land: e.land.tris, cell, under: e.under ? e.patch.n / 3 : 0 };
  }
  boxes(e: DebugGpu, vp: Float32Array) {
    const b = e.debug.batch('v:boxes', { width: 0.03, through: 0.3, min: 1, max: 1.6, casing: 0.2 }).reset(), KEPT = [...hex('#e76624'), 0.8], CUT = [...hex('#338ced'), 0.8], far = 30 * e.field.L; let kept = 0, all = 0, C = e.cam.eye;
    const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, on: boolean) => { all++; kept += +on; const c = on ? KEPT : CUT, P = (i: number) => [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0]; for (let i = 0; i < 8; i++) for (const k of [1, 2, 4]) if (!(i & k)) { const a = P(i), q = P(i | k); b.line(...a as Vec, ...q as Vec, c); } };
    for (const a of e.boxes!) if (a[2] < C[2] + far && a[5] > C[2] - far) box(Math.max(a[0], C[0] - far), a[1], Math.max(a[2], C[2] - far), Math.min(a[3], C[0] + far), a[4], Math.min(a[5], C[2] + far), a[6]); else { all++; kept += +a[6]; }
    e.boxes!.length = 0; if (e.land) for (const l of e.land.blocks) box(l.x0, l.y0, l.z0, l.x1, l.y1, l.z1, boxSeen(e.cullVp || vp, l)); this.notes.boxes = { kept, all };
  }
  cut(e: DebugGpu, cam: Shot, vp: Float32Array) { // the filled slice, faint, through the water
    const gl = e.gl, P = this.gl.fillP ||= e.program(FILL_VS, FILL_FS, []), C = this.gl.cut!; let m = C; if (!m.vao) { const b = gl.createBuffer(); m = this.gl.cut = { vao: gl.createVertexArray(), bufs: [b] }; gl.bindVertexArray(m.vao!); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); }
    gl.bindVertexArray(m.vao!); if (this.fresh) { gl.bindBuffer(gl.ARRAY_BUFFER, m.bufs[0]); gl.bufferData(gl.ARRAY_BUFFER, this.fill, gl.DYNAMIC_DRAW); this.fresh = false; } gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, vp); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.DEPTH_TEST); gl.drawArrays(gl.TRIANGLES, 0, this.fill.length / 3); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }
  // A white arrow of a round speed, square to the line of sight beside the pocket, at the same scale as the rest. The page puts its number next to it.
  reference(D: Draw, F: WaveField, cam: Shot, t: number, L: number) {
    const [x, z] = this.lead, dx = cam.eye[0] - x, dz = cam.eye[2] - z, l = Math.hypot(dx, dz) || 1, r = [dz / l, 0, -dx / l], v = round(this.max * 0.35), k = v * this.seconds, d = Math.min(0.9 * L, 0.4 * l), X = x + dx / l * d - r[0] * k / 2, Z = z + dz / l * d - r[2] * k / 2, Y = Math.max(F.layers(X, Z, t)[0].y, F.layers(X + r[0] * k, Z + r[2] * k, t)[0].y) + 0.1 * L;
    D.batch('v:ref', { top: 2, width: 0.014 * L, through: 0.8, scale: this.seconds, min: 2.5, max: 5 }).reset().arrow(X, Y, Z, r[0] * v, 0, r[2] * v, INK); this.ref = { v, from: [X, Y, Z], to: [X + r[0] * k, Y, Z + r[2] * k] };
  }
}
// The three different edges of each pair of triangles that the engine writes as a b c, b d c.
export function edges(ix: Uint32Array) { const o = new Uint32Array(ix.length); for (let k = 0; k < ix.length; k += 6) { if (ix[k + 1] !== ix[k + 3] || ix[k + 2] !== ix[k + 5]) throw new Error('debug: the water mesh is no longer made of quads split b-c'); o[k] = ix[k]; o[k + 1] = ix[k + 1]; o[k + 2] = ix[k]; o[k + 3] = ix[k + 2]; o[k + 4] = ix[k + 1]; o[k + 5] = ix[k + 2]; } return o; }
export function allEdges(ix: Uint32Array) { const seen = new Set(), o: number[] = []; for (let k = 0; k < ix.length; k += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const p = Math.min(ix[k + a], ix[k + b]), q = Math.max(ix[k + a], ix[k + b]), id = p * 1048576 + q; if (!seen.has(id)) { seen.add(id); o.push(p, q); } } return new Uint32Array(o); }
export const WIRE_FS = `#version 300 es
precision highp float;precision highp int;in vec3 vPos;uniform vec3 uEye;uniform vec4 uInk;uniform float uFar;out vec4 o;void main(){float a=uInk.a*exp(-pow(length(vPos-uEye)/uFar,2.));if(a<.01)discard;o=vec4(uInk.rgb*a,a);}`;
const LINE_VS = `#version 300 es
layout(location=0)in vec3 aP;uniform mat4 uVP;out vec3 vP;void main(){vP=aP;gl_Position=uVP*vec4(aP,1);}`;
const LINE_FS = `#version 300 es
precision highp float;in vec3 vP;uniform vec3 uEye;uniform vec4 uK;uniform float uA;out vec4 o; // haze distance, 1 for dry ground, depth at the dark end
void main(){float a=uA*exp(-pow(length(vP-uEye)/uK.x,2.));if(a<.01)discard;float d=clamp(-vP.y/uK.z,0.,1.);vec3 c=uK.y>.5?vec3(.93,.90,.80):vP.y>0.?vec3(.86,.74,.52):mix(vec3(.80,.89,.99),vec3(.09,.34,.67),d);o=vec4(c*a,a);}`;
const FILL_VS = `#version 300 es
layout(location=0)in vec3 aP;uniform mat4 uVP;void main(){gl_Position=uVP*vec4(aP,1);}`;
const FILL_FS = `#version 300 es
precision mediump float;out vec4 o;void main(){o=vec4(vec3(.03,.10,.14)*.55,.55);}`;
