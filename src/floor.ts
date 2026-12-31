// The seafloor and rocks: depth, normal, material and solid ground at any (x, z).
// Same axes as the wave: +x shoreward, +y up, +z right facing shore, y = 0 is still water. Where the data comes from: docs/FLOOR.md.
// The wave does not feel this floor. src/floor.glsl.js reads the same arrays on the GPU.
import { gunzip } from './atlas.js'; import { pull, together } from './pull.js'; import { finish, pace, rests } from './steps.js';
import type { Tick } from './pull.js';
export interface Lie { at: number[]; turn: number; tide: number }
type Style = 'ledges' | 'grooves' | 'pits' | 'ripples';
interface TileAsk { style: Style; grain?: number; seed?: number }
interface LayerInfo { w: number; h: number; x0: number; z0: number; cell: number; step: number; blend: number }
// A map: height, detail strength, sand and growth for each cell; kind: material + 4 * origin
export interface Layer extends LayerInfo { data: Float32Array; kind: Uint8Array; top: number }
interface FloorInfo { coarse: number; detail: number; breaks: Record<string, { x: number; cell: string; zero: string; tile: TileAsk; layers: LayerInfo[] }> }
export type FloorData = ReturnType<typeof decodeFloor>;

// Where the break sits on its map. at: map position (x, z) of the wave's origin. turn: degrees the wave's axes are turned on the map, + from +x toward +z,
// which is clockwise on a compass. tide: still water above the map's zero, metres (mean sea level, but lowest tide at Nazaré).
export const FLOORS: Record<string, Lie> = {
  teahupoo: { at: [-41, -8], turn: 12, tide: 0 },
  pipeline: { at: [-38, 12], turn: -17, tide: 0 }, // 40 m seaward of the first estimate of First Reef, which no survey gives; our choice, see docs/FLOOR.md
  mavericks: { at: [-53, 35], turn: 0, tide: 0 }, // over the ledge, where the bottom climbs from 16 to 9 metres; 150 m further in than until release 48, see docs/FLOOR.md
  nazare: { at: [0, 0], turn: 0, tide: 2 },
  jaws: { at: [-378, -159], turn: 10.03, tide: 0 }, // the eastern corner of the ridge's end, in 15 metres, where the biggest waves break first; the wave runs toward 150
  waimea: { at: [-25, -20], turn: 0, tide: 0 }, // over the ledge off the point, in 11 metres, where the big waves break first; the wave runs toward 125, along the map
  sunset: { at: [0, 0], turn: 6, tide: 0 }, // on the corner of the reef off the point, in 6 metres; the wave runs toward 156
  wedge: { at: [-65, -75], turn: 0, tide: 0 }, // some 110 m left of the jetty, in 4.5 metres, where the reflected crest meets the next wave in our calculation, see docs/WEDGE.md; the wave runs toward 9.5, square to the beach
  steamer: { at: [70, 0], turn: 0, tide: 0 }, // off the lighthouse, where the bottom has risen to 3.3 m
  rincon: { at: [-88, -30], turn: 0, tide: 0 }, // off the mouth of the creek, on the 3 m line
};
export const MATERIALS = ['sand', 'rock', 'algae', 'coral'];                       // what material() returns indexes this
export const ORIGINS = ['surveyed', 'interpolated', 'estimated', 'handmade'];      // and origin() this
export const FLOOR_CH = 4, TILE = 128;                                             // per cell: height, detail strength, share of sand, share of growth
const clamp = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x, unzig = (v: number) => (v >>> 1) ^ -(v & 1);

// Bytes per layer: height differences (high bytes, then low bytes), kind (material + 4 * origin), detail strength on every info.coarse-th cell.
export const decodeFloor = (info: FloorInfo, buffer: ArrayBuffer) => finish(decodeFloorSteps(info, buffer));
export function* decodeFloorSteps(info: FloorInfo, buffer: ArrayBuffer) {
  const b = new Uint8Array(buffer), breaks: Record<string, { x: number; cell: string; zero: string; tile: TileAsk; layers: Layer[] }> = {}; let p = 0;
  for (const [key, def] of Object.entries(info.breaks)) { const layers = []; for (const l of def.layers) {
    const { w, h } = l, n = w * h, K = info.coarse, rw = Math.ceil((w - 1) / K) + 1, rh = Math.ceil((h - 1) / K) + 1, q = new Int32Array(n), data = new Float32Array(n * FLOOR_CH);
    if (p + 3 * n + rw * rh > b.length) throw new Error('seafloor size mismatch');
    const lo = p + n, kind = b.slice(p + 2 * n, p + 3 * n), ro = p + 3 * n; let top = -Infinity;
    for (let j = 0, i = 0; j < h; j++) { if (!(j & 31)) yield; for (let k = 0; k < w; k++, i++) {
      const d = unzig(b[p + i] << 8 | b[lo + i]); q[i] = d + (k ? q[i - 1] : 0) + (j ? q[i - w] : 0) - (k && j ? q[i - w - 1] : 0);
      const u = k / K, v = j / K, a = Math.min(u | 0, rw - 2), c = Math.min(v | 0, rh - 2), f = u - a, g = v - c, r = ro + c * rw + a, m = kind[i] & 3, o = i * FLOOR_CH;
      data[o] = q[i] * l.step; data[o + 1] = info.detail * (-128 + (b[r] * (1 - f) + b[r + 1] * f) * (1 - g) + (b[r + rw] * (1 - f) + b[r + rw + 1] * f) * g); data[o + 2] = m === 0 ? 1 : 0; data[o + 3] = m > 1 ? 1 : 0;
      top = Math.max(top, data[o] + 4 * Math.abs(data[o + 1]));
    } }
    p = ro + rw * rh; layers.push({ ...l, data, kind, top });
  } breaks[key] = { ...def, layers }; }
  if (p !== b.length) throw new Error('seafloor size mismatch');
  return { info, breaks, tiles: {} as Record<string, Float32Array> };
}
export async function loadFloor(base = new URL('../data/', import.meta.url), { tick, signal }: { tick?: Tick; signal?: AbortSignal } = {}) {
  const names = ['floor.json', 'floor.bin.gz'], of = tick && together(names, tick);
  const [a, b] = await Promise.all(names.map(f => pull(new URL(f, base), { tick: of?.(f), signal })));
  return pace(decodeFloorSteps(JSON.parse(new TextDecoder().decode(a)), await gunzip(b)), rests());
}

// Places whose map came later have files of their own, data/floor-<key>.*, so that nobody else has to fetch them. Adds one to what loadFloor() gave; nothing to do when it is there or has none.
export const OWN = ['steamer', 'jaws', 'waimea', 'sunset', 'wedge', 'rincon'];
export async function ownFloor(data: FloorData, key: string, base = new URL('../data/', import.meta.url), { tick, signal }: { tick?: Tick; signal?: AbortSignal } = {}) {
  if (!OWN.includes(key) || data.breaks[key]) return false; const names = [`floor-${key}.json`, `floor-${key}.bin.gz`], of = tick && together(names, tick);
  const [a, b] = await Promise.all(names.map(f => pull(new URL(f, base), { tick: of?.(f), signal }))); addFloor(data, JSON.parse(new TextDecoder().decode(a)), await gunzip(b)); return true;
}
export const addFloor = (data: FloorData, info: FloorInfo, buffer: ArrayBuffer) => Object.assign(data.breaks, decodeFloor(info, buffer).breaks);

// Invented relief finer than a map cell: two TILE x TILE metre patterns that repeat, each mean 0 and rms 1, multiplied by the map's detail strength.
// Where the strength is positive the break's own pattern is used (ledges, grooves, pits, ripples); where it is negative, plain lumps. Interleaved: pattern, lumps.
// Values are whole 1/256ths, so every device and the GPU hold the same numbers.
export const makeTile = (def: TileAsk) => finish(tileSteps(def));
function* tileSteps({ style, grain = 0, seed = 1 }: TileAsk) {
  let s = seed * 0x9e3779b1 >>> 0; const rnd = () => { s = s + 0x6d2b79f5 >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const N = TILE, W = 2 * Math.PI / N, across = (grain + 90) * Math.PI / 180, out = new Float32Array(N * N * 2);
  // Whole-number waves, so the tile has no seam. spread: how far crests may stray from the grain, radians.
  const waves = (n: number, lo: number, hi: number, spread: number) => Array.from({ length: n }, (_, i) => { const L = lo * (hi / lo) ** ((i + rnd()) / n), d = across + spread * (2 * rnd() - 1), k = Math.round(Math.cos(d) * N / L), m = Math.round(Math.sin(d) * N / L); return [k * W, m * W, 6.2832 * rnd(), k || m ? 1 / Math.hypot(k, m) : 0]; });
  const sum = (list: number[][], x: number, z: number) => { let v = 0, a = 0; for (const w of list) { v += w[3] * Math.sin(w[0] * x + w[1] * z + w[2]); a += w[3] * w[3]; } return v / Math.sqrt(a / 2); };
  const bend = waves(5, 26, 64, Math.PI), gate = waves(6, 18, 50, Math.PI), fine = waves(20, 2.6, 11, Math.PI);
  const main = { ledges: waves(6, 4.5, 12, 0.5), grooves: waves(3, 9, 16, 0.2), pits: waves(12, 4, 10, Math.PI), ripples: waves(12, 4, 14, 0.5) }[style]; if (!main) throw new Error('unknown floor style ' + style);
  for (let z = 0, i = 0; z < N; z++) { if (!(z & 15)) yield; for (let x = 0; x < N; x++, i += 2) {
    const b = sum(bend, x, z), g = sum(gate, x, z), f = sum(fine, x, z); let v = 0;
    if (style === 'ledges') { main.forEach((w, n) => { const t = (w[0] * x + w[1] * z + w[2] + 1.3 * b) / 6.2832, q = t - Math.floor(t); v += ((q < 0.72 ? q / 0.72 : (1 - q) / 0.28) - 0.5) * (0.6 + 0.5 * Math.sin(1.7 * g + 2 * n)); }); v += 0.45 * f; } // tilted beds: a long back and a short broken face
    else if (style === 'grooves') { main.forEach((w, n) => { v -= Math.max(0, Math.sin(w[0] * x + w[1] * z + w[2] + 0.7 * b)) ** 6 * clamp(0.4 + 0.9 * Math.sin(1.8 * g + 2.1 * n), 0, 1.2); }); v += 0.12 * f + 0.1 * g; } // flat ridges cut by narrow grooves that start, stop and join
    else if (style === 'pits') { const n = sum(main, x, z); v = 0.6 * n + 0.3 * f - 1.1 * Math.max(0, n - 0.9); }                                 // small hollows eaten into limestone
    else v = sum(main, x, z);
    out[i] = v; out[i + 1] = f - 0.35 * Math.abs(f) + 0.3 * g;
  } }
  for (let c = 0; c < 2; c++) {
    yield; const at = (i: number, j: number) => out[((j % N) * N + i % N) * 2 + c]; let m = 0, e = 0; for (let i = c; i < out.length; i += 2) m += out[i] / (N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = at(i, j) - m, b = at(i + 1, j) - m, p = at(i, j + 1) - m, q = at(i + 1, j + 1) - m; e += (4 * (a * a + b * b + p * p + q * q) + 4 * (a * b + a * p + b * q + p * q) + 2 * (a * q + b * p)) / 36; } // mean square of the interpolated surface, exact for a bilinear patch
    const k = 256 / Math.sqrt(e / (N * N)); for (let i = c; i < out.length; i += 2) out[i] = clamp(Math.round((out[i] - m) * k), -1024, 1024) / 256;
  }
  return out;
}

const got = new Float64Array(FLOOR_CH), RING = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]);
function read(l: Layer, x: number, z: number, w: number) { // adds w times the layer's height and detail strength to got[]
  const u = clamp((x - l.x0) / l.cell, 0, l.w - 1), v = clamp((z - l.z0) / l.cell, 0, l.h - 1), i = Math.min(u | 0, l.w - 2), j = Math.min(v | 0, l.h - 2), f = u - i, g = v - j, D = l.data, a = (j * l.w + i) * FLOOR_CH, b = a + l.w * FLOOR_CH;
  const p = w * (1 - f) * (1 - g), q = w * f * (1 - g), r = w * (1 - f) * g, s = w * f * g;
  got[0] += p * D[a] + q * D[a + 4] + r * D[b] + s * D[b + 4]; got[1] += p * D[a + 1] + q * D[a + 5] + r * D[b + 1] + s * D[b + 5];
}
// How much a fine layer counts: 0 outside its box, 1 from l.blend metres inside, so there is no step at its edge.
export function cover(l: Layer, x: number, z: number) { const d = Math.min(x - l.x0, z - l.z0, l.x0 + (l.w - 1) * l.cell - x, l.z0 + (l.h - 1) * l.cell - z) / l.blend; return d <= 0 ? 0 : d >= 1 ? 1 : d * d * (3 - 2 * d); }

export function* floorSteps(data: FloorData, key: string) { data.tiles[key] ||= yield* tileSteps(data.breaks[key].tile); return new SeaFloor(data, key); }
export interface SeaFloor { data: FloorData; key: string; def: FloorData['breaks'][string]; place: Lie; tide: number; ax: number; az: number; c: number; s: number; base: Layer; fine: Layer | null; tile: Float32Array; top: number }
export class SeaFloor {
  constructor(data: FloorData, key = 'pipeline', place: Partial<Lie> = {}) { this.data = data; this.set(key, place); }
  set(key: string, place: Partial<Lie> = {}) { // place overrides at, turn or tide
    const b = this.data.breaks[key]; if (!b) throw new Error('no seafloor for ' + key);
    const s = { ...FLOORS[key], ...place }, a = s.turn * Math.PI / 180;
    this.key = key; this.def = b; this.place = s; this.tide = s.tide; this.ax = s.at[0]; this.az = s.at[1]; this.c = Math.cos(a); this.s = Math.sin(a);
    this.base = b.layers[0]; this.fine = b.layers[1] || null; this.tile = this.data.tiles[key] ||= makeTile(b.tile);
    this.top = Math.max(...b.layers.map(l => l.top)) - s.tide; return this;
  }
  // Two lines in the plan, x = a + b z and x = c + d z: seaward of either there is nowhere less water than `need`. A coast lies aslant to the waves, and one line of equal x left all the deep water beside it to be asked for its depth. Past the map see height(): there the edge goes on, at most until the bottom has sunk to `need`. [a, b, c, d]
  deepLines(need: number) {
    const S: number[] = [], B = 25, near = new Map<number, number>(); for (let q = -12; q <= 12; q++) S.push(q / 4); const at = S.map(() => 1e6), take = (x: number, z: number, dx = 0, dz = 0) => { for (let i = 0; i < S.length; i++) at[i] = Math.min(at[i], x - S[i] * z + Math.min(0, dx - S[i] * dz)); };
    for (const l of this.def.layers) { const far = l === this.base ? need / 0.012 : 0; for (let j = 0; j < l.h; j++) for (let i = 0; i < l.w; i++) { if (l.data[(j * l.w + i) * FLOOR_CH] - this.tide <= -need) continue;
      const u = i ? i < l.w - 1 ? 0 : far : -far, v = j ? j < l.h - 1 ? 0 : far : -far, X = l.x0 + i * l.cell - this.ax, Z = l.z0 + j * l.cell - this.az, x = this.c * X + this.s * Z, z = this.c * Z - this.s * X;
      if (u || v) { take(x, z, this.c * u, -this.s * u); take(x, z, this.s * v, this.c * v); take(x, z, this.c * u + this.s * v, this.c * v - this.s * u); } else { const k = Math.floor(z / B); if (!(near.get(k)! <= x)) near.set(k, x); } } }
    for (const [k, x] of near) { take(x, k * B); take(x, (k + 1) * B); } // the two ends of a strip hold all of it
    const seen = (i: number, j: number) => { let n = 0; for (let z = -600; z <= 600; z += 50) n += Math.min(500, Math.max(-400, at[i] + S[i] * z, at[j] + S[j] * z)); return n; }; let best = [12, 12], most = -Infinity; // the pair that leaves the least water round the break to be asked
    for (let i = 0; i < S.length; i++) for (let j = i; j < S.length; j++) { const n = seen(i, j); if (n > most) { most = n; best = [i, j]; } } return best.flatMap(i => [at[i], S[i]]);
  }
  mapX(x: number, z: number) { return this.ax + this.c * x - this.s * z; }
  mapZ(x: number, z: number) { return this.az + this.s * x + this.c * z; }
  // Height of the ground above still water: negative under water, positive on rocks and land.
  height(x: number, z: number) {
    const X = this.ax + this.c * x - this.s * z, Z = this.az + this.s * x + this.c * z, l = this.fine, w = l ? cover(l, X, Z) : 0; got[0] = got[1] = 0;
    if (w < 1) read(this.base, X, Z, 1 - w); if (w > 0) read(l!, X, Z, w);
    const i = Math.floor(X), j = Math.floor(Z), f = X - i, g = Z - j, T = this.tile, M = TILE - 1, n = got[1], k = n < 0 ? 1 : 0, a = (j & M) * TILE * 2 + k, b = (j + 1 & M) * TILE * 2 + k, p = (i & M) * 2, q = (i + 1 & M) * 2;
    // Past the map its edge goes on, but no land and no shallows: the bottom sinks by 12 m in each km, and land there is src/coast.js's. The same in floorBroad().
    const o = this.base, u = Math.max(0, o.x0 - X, X - o.x0 - (o.w - 1) * o.cell), v = Math.max(0, o.z0 - Z, Z - o.z0 - (o.h - 1) * o.cell); let y = got[0] - this.tide; if (u || v) { const d = Math.hypot(u, v), e = Math.min(1, d / 40); y += Math.min(0, -0.012 * d - y) * e * e * (3 - 2 * e); }
    return y + Math.abs(n) * ((T[a + p] * (1 - f) + T[a + q] * f) * (1 - g) + (T[b + p] * (1 - f) + T[b + q] * f) * g);
  }
  depth(x: number, z: number) { return -this.height(x, z); } // still water to the bottom; negative where the ground is dry
  normal(x: number, z: number, out = [0, 1, 0], e = 0.5) {
    const nx = this.height(x - e, z) - this.height(x + e, z), nz = this.height(x, z - e) - this.height(x, z + e), l = Math.sqrt(nx * nx + 4 * e * e + nz * nz);
    out[0] = nx / l; out[1] = 2 * e / l; out[2] = nz / l; return out;
  }
  kind(x: number, z: number) { const X = this.mapX(x, z), Z = this.mapZ(x, z), l = this.fine && cover(this.fine, X, Z) > 0.5 ? this.fine : this.base; return l.kind[clamp(Math.round((Z - l.z0) / l.cell), 0, l.h - 1) * l.w + clamp(Math.round((X - l.x0) / l.cell), 0, l.w - 1)]; }
  material(x: number, z: number) { return this.kind(x, z) & 3; }
  origin(x: number, z: number) { return this.kind(x, z) >> 2; } // how far to trust the spot; detail finer than a cell is always invented
  inside(x: number, z: number) { const X = this.mapX(x, z), Z = this.mapZ(x, z), l = this.base; return X >= l.x0 && Z >= l.z0 && X <= l.x0 + (l.w - 1) * l.cell && Z <= l.z0 + (l.h - 1) * l.cell; } // beyond the map see height()
  solid(x: number, y: number, z: number) { return y < this.height(x, z); } // the ground is a height field: no caves or overhangs
  // How far a ball of radius r sinks into the ground or into a wall beside it; 0 when clear. out gets the direction to push it.
  hit(x: number, y: number, z: number, r: number, out = [0, 1, 0]) {
    if (y - r > this.top) return 0;
    const over = this.height(x, z) - y; this.normal(x, z, out); if (over >= 0) return over * out[1] + r; // centre buried: follow the slope out
    let deep = r + over * out[1];
    for (const [c, s] of RING) if (this.height(x + r * c, z + r * s) > y) { let a = 0, b = r; for (let i = 0; i < 5; i++) { const m = (a + b) / 2; if (this.height(x + m * c, z + m * s) > y) b = m; else a = m; } if (r - a > deep) { deep = r - a; out[0] = -c; out[1] = 0; out[2] = -s; } }
    return Math.max(0, deep);
  }
}
