// Small splashes as short films: design 2 of docs/WHITEWATER.md. Four shapes (finger fan, torn sheet, cluster, low tufts; the first two twice, thrown differently, for a fan that comes back is soon known), each thrown once from many beads under full gravity and kept as STAGES cut-out pictures in one texture array.
// The game does not use them yet. A card is 1 wide and 1 high, y up; its time unit is sqrt(G * size / 9.81) seconds, so a small splash is over sooner than a big one, as it should be.
// A texel: distance to the edge (.5 is the edge, SPREAD texels from there to 0 or 1), whiteness by the amount of water, slope across and up (.5 is none).
import type { Gpu } from './draw.js';
export const SIZE = 128, STAGES = 8, G = 2.4, SPREAD = 2, FROM = 0.3, TO = 0.8, SHAPES = ['fan', 'sheet', 'cluster', 'tufts', 'fan', 'sheet'] as const;
export const stageTime = (i: number) => FROM + (TO - FROM) * i / (STAGES - 1), seconds = (size: number) => Math.sqrt(G * size / 9.81); // seconds in one unit of card time, for a card of so many metres
// How each shape spreads: at time t a bead thrown up with speed v is at y = FOOT + v t - G t t / 2, and across at about .5 + (its start) (1 + wide t) + lean v t. burstAt() below and the shader that shows the cards use the same three numbers.
export const FOOT = 0.04, FLOW: Record<typeof SHAPES[number], { radial: number; wide: number; lean: number }> = { fan: { radial: 1, wide: 0, lean: 0 }, sheet: { radial: 0, wide: 0.16, lean: 0.19 }, cluster: { radial: 0.6, wide: 0, lean: 0 }, tufts: { radial: 0, wide: 0, lean: 0.14 } };
// Where the water that is at x y at time t was, or will be, at time s. Straight in x and y, so a card's corners are enough.
export function burstAt(kind: typeof SHAPES[number], x: number, y: number, t: number, s: number): [x: number, y: number] {
  const f = FLOW[kind], v = (y - FOOT + G * t * t / 2) / t, across = x - 0.5 - f.lean * v * t, k = f.radial * s / t + (1 - f.radial) * (1 + f.wide * s) / (1 + f.wide * t); return [0.5 + across * k + f.lean * v * s, FOOT + v * s - G * s * s / 2];
}
const SEEDS = [100, 241, 212, 213, 210, 211]; // chosen by eye: lopsided ones, for an even fan looks like a hand
const N = SIZE * 2, BEADS = 32000, DROPS = 420, THIN = 0.16, SHUTTER = 0.022, clamp = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x;
const dice = (seed: number) => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
interface Thrown { x: Float32Array; vx: Float32Array; vy: Float32Array; drop: { x: Float32Array; vx: Float32Array; vy: Float32Array; r: Float32Array; born: Float32Array } }
// The beads of one shape. Slow noise makes the fingers; the slope of a finer one, along the sheet, gathers it into threads with holes between.
function* thrown(kind: number, seed: number): Generator<void, Thrown> {
  const d = dice(seed), bell = () => Math.sqrt(-2 * Math.log(1 - d())) * Math.cos(6.2832 * d()), WAVES = 14;
  const line = (scale: number) => { const w = Array.from({ length: 9 }, () => [Math.max(1, Math.round(scale * (0.2 + 1.3 * d()))), 6.2832 * d()]); return (u: number) => { let s = 0; for (const [k, p] of w) s += Math.cos(6.2832 * k * u + p); return s / 2.12; }; };
  const cloth = (scale: number) => Array.from({ length: WAVES }, () => { const a = 6.2832 * d(), k = scale * (0.6 + 0.8 * d()); return [Math.cos(a), Math.sin(a), k, 6.2832 * d()]; });
  const fingers = line([5, 6, 4, 11][kind]), fine = line(17), sizes = [[6, 14, 30], [5, 12, 26], [12, 22, 38], [9, 20, 38]][kind], push = [[0.05, 0.035, 0.018], [0.055, 0.045, 0.022], [0.09, 0.06, 0.025], [0.05, 0.035, 0.018]][kind], cloths = sizes.map(cloth);
  const heads = Array.from({ length: 11 }, () => [1.5 * d() - 0.75, 0.55 + 0.6 * d(), 0.4 * d() - 0.2]), x = new Float32Array(BEADS), vx = new Float32Array(BEADS), vy = new Float32Array(BEADS), up = new Float32Array(BEADS);
  for (let i = 0; i < BEADS; i++) {
    if (i % 4000 === 3999) yield; let u = d(); const w = Math.pow(d(), 0.8), tall = clamp(1 + 0.27 * fingers(u) + 0.07 * fine(u), 0.3, 1.7); let s = w * tall, X = 0, a = 0, b = 0;
    if (kind === 0) { const q = (u - 0.5) * 1.15; s *= 1.55; X = (u - 0.5) * 0.1; a = Math.sin(q) * s; b = Math.cos(q) * s; }
    else if (kind === 1) { X = (u - 0.5) * 0.62 - 0.08; a = 0.24 * s + 0.1 * (u - 0.5); b = 1.28 * s; }
    else if (kind === 2) { const c = Math.floor(d() * 11), h = heads[c], q = h[0] + (u - 0.5) * 0.75; s *= h[1]; X = h[2]; a = 0.8 * Math.sin(q) * s; b = 1.15 * Math.cos(q) * s; u = (u + c) / 11; }
    else { X = (u - 0.5) * 0.86; a = 0.1 * s; b = 0.72 * s; }
    let du = 0, dw = 0; for (let j = 0; j < 3; j++) { let p = 0, q = 0; for (const [cx, cy, k, f] of cloths[j]) { const g = Math.sin(6.2832 * k * (cx * u + cy * w) + f); p += cx * g; q += cy * g; } du += push[j] * p * 0.535; dw += push[j] * q * 0.535; }
    const l = Math.hypot(a, b) + 1e-6, tx = a / l, ty = b / l; x[i] = X; vx[i] = a + tx * dw - ty * du; vy[i] = b + ty * dw + tx * du; up[i] = w;
  }
  const n = DROPS, drop = { x: new Float32Array(n), vx: new Float32Array(n), vy: new Float32Array(n), r: new Float32Array(n), born: new Float32Array(n) };
  for (let i = 0; i < n; i++) { let j = 0; do j = Math.floor(d() * BEADS); while (d() > up[j] ** 3 + 0.05); const k = d(), far = d() < 0.2 ? 3 : 1; drop.x[i] = x[j]; drop.vx[i] = vx[j] * (1 + 0.22 * k) + 0.055 * far * bell(); drop.vy[i] = vy[j] * (1 + 0.2 * k) + 0.055 * far * bell(); drop.r[i] = N * Math.min(0.011, 0.0036 * Math.pow(1 - d(), -1 / 2.6)); drop.born[i] = 0.6 * d(); } // many small, few large; the smallest nearly fills a texel
  return { x, vx, vy, drop };
}
const bell = (s: number) => { const r = Math.ceil(2.5 * s), k = new Float32Array(2 * r + 1); let sum = 0; for (let i = -r; i <= r; i++) sum += k[i + r] = Math.exp(-i * i / (2 * s * s)); return k.map(v => v / sum); };
// Blurs a into out; nothing comes in over the border
function blur(a: Float32Array, out: Float32Array, k: Float32Array, tmp: Float32Array, N = SIZE * 2) {
  const r = k.length >> 1; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0; for (let i = Math.max(-r, -x), e = Math.min(r, N - 1 - x); i <= e; i++) s += k[i + r] * a[y * N + x + i]; tmp[y * N + x] = s; }
  out.fill(0); for (let y = 0; y < N; y++) for (let i = Math.max(-r, -y), e = Math.min(r, N - 1 - y); i <= e; i++) { const f = k[i + r], p = (y + i) * N, q = y * N; for (let x = 0; x < N; x++) out[q + x] += f * tmp[p + x]; }
}
// Distance to the nearest cell with in[] = want, in cells, squared, no farther than far: first along the rows, then across them
function away(inside: Uint8Array, want: number, far: number, out: Float32Array, tmp: Float32Array) {
  const big = far * far; for (let y = 0; y < N; y++) { let d = far; for (let x = 0; x < N; x++) { d = inside[y * N + x] === want ? 0 : Math.min(far, d + 1); tmp[y * N + x] = d; } d = far; for (let x = N - 1; x >= 0; x--) { d = Math.min(tmp[y * N + x], d + 1); tmp[y * N + x] = d; } }
  out.fill(big); for (let y = 0; y < N; y++) for (let i = Math.max(-far, -y), e = Math.min(far, N - 1 - y); i <= e; i++) { const p = (y + i) * N, q = y * N, h = i * i; for (let x = 0; x < N; x++) { const v = tmp[p + x] ** 2 + h; if (v < out[q + x]) out[q + x] = v; } }
}
const FINE = bell(0.75), BODY = bell(1.15), FORM = bell(2), FAR = 2 * SPREAD;
// Where there is water in each picture, with room for the fine drops round it: left, foot, right, top, from 0 to 1. Filled as they are made; a card is cut to it, for its empty air costs as much as its water.
export const BOX = new Float32Array(SHAPES.length * STAGES * 4), ROOM = 0.11;
// All pictures, one after the other: STAGES of the first shape, then of the next, row 0 at the foot. Yields every few ms of work with how many are done.
export function* bakeBursts(): Generator<number, Uint8Array> {
  const all = new Uint8Array(SIZE * SIZE * 4 * STAGES * SHAPES.length), F = () => new Float32Array(N * N), sum = F(), fine = F(), body = F(), form = new Float32Array(SIZE * SIZE), half = new Float32Array(SIZE * SIZE), drops = F(), tmp = F(), a = F(), b = F(), inside = new Uint8Array(N * N); let at = 0;
  for (let kind = 0; kind < SHAPES.length; kind++) {
    const T = yield* function* () { const g = thrown(kind % 4, SEEDS[kind]); for (;;) { const r = g.next(); if (r.done) return r.value; yield at; } }();
    for (let i = 0; i < STAGES; i++) {
      const t = stageTime(i); sum.fill(0); drops.fill(0);
      for (let q = -2; q <= 2; q++) { const s = t + q * SHUTTER / 4, fall = FOOT - G * s * s / 2; for (let j = 0; j < BEADS; j++) { const y = fall + T.vy[j] * s, x = 0.5 + T.x[j] + T.vx[j] * s; if (y > 0 && y < 1 && x >= 0 && x < 1) sum[(y * N | 0) * N + (x * N | 0)] += 0.075; } }
      for (let j = 0; j < DROPS; j++) if (T.drop.born[j] < t) { const D = T.drop, r = D.r[j], R = Math.ceil(r + 1); for (let q = -1; q <= 1; q++) { const s = t + q * SHUTTER / 3, X = N * (0.5 + D.x[j] + D.vx[j] * s), Y = N * (FOOT + D.vy[j] * s - G * s * s / 2); if (Y < 2) continue; for (let y = Math.max(0, Math.floor(Y - R)); y <= Math.min(N - 1, Y + R); y++) for (let x = Math.max(0, Math.floor(X - R)); x <= Math.min(N - 1, X + R); x++) { const v = clamp(r + 0.5 - Math.hypot(x + 0.5 - X, y + 0.5 - Y), 0, 1); if (v > drops[y * N + x]) drops[y * N + x] = v; } } }
      yield at; blur(sum, fine, FINE, tmp); blur(sum, body, BODY, tmp); yield at; for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const j = 2 * y * N + 2 * x; half[y * SIZE + x] = (Math.min(2.5, body[j]) + Math.min(2.5, body[j + 1]) + Math.min(2.5, body[j + N]) + Math.min(2.5, body[j + N + 1])) / 4; } blur(half, form, FORM, tmp, SIZE); yield at;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const e = Math.min(x, N - 1 - x, N - 1 - y) / (0.05 * N), c = x / N * 512, foot = 0.035 + 0.028 * Math.sin(c * 0.061 + 1) + 0.022 * Math.sin(c * 0.173 + 2) + 0.018 * Math.sin(c * 0.41), keep = Math.min(clamp(((y + 0.5) / N - foot) / 0.1, 0, 1), clamp(e, 0, 1)), j = y * N + x; inside[j] = e > 0.25 && (body[j] * Math.pow(keep, 1.3) > THIN * (0.8 + 1.5 * (t - FROM)) || drops[j] > 0.5) ? 1 : 0; } // torn at the foot, clear at the border
      away(inside, 1, FAR, a, tmp); away(inside, 0, FAR, b, tmp); yield at;
      const o = at * SIZE * SIZE * 4; for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
        let d = 0, w = 0, n = 0; for (let k = 0; k < 4; k++) { const j = (2 * y + (k >> 1)) * N + 2 * x + (k & 1); d += Math.sqrt(b[j]) - Math.sqrt(a[j]); const v = Math.max(1 - Math.exp(-Math.pow(2.6 * fine[j], 1.05)), 0.75 * drops[j]) + 0.2 * clamp((fine[j] - body[j]) / (body[j] + 0.25), -0.6, 0.9), m = inside[j] ? 1 : 0.02; w += m * v; n += m; }
        const l = Math.max(0, x - 2), r = Math.min(SIZE - 1, x + 2), u = Math.min(SIZE - 1, y + 2), g = Math.max(0, y - 2), p = o + (y * SIZE + x) * 4, hold = (v: number) => Math.round(255 * clamp(v, 0, 1));
        all[p] = hold(0.5 + d / 4 / (2 * FAR)); all[p + 1] = hold(w / n); all[p + 2] = hold(0.5 + 1.2 * (form[y * SIZE + l] - form[y * SIZE + r])); all[p + 3] = hold(0.5 + 1.2 * (form[g * SIZE + x] - form[u * SIZE + x]));
      }
      { let x0 = SIZE, x1 = -1, y0 = SIZE, y1 = -1; for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) if (all[o + (y * SIZE + x) * 4] > 100) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = y; } BOX.set([x0 / SIZE - ROOM, y0 / SIZE - ROOM, (x1 + 1) / SIZE + ROOM, (y1 + 1) / SIZE + ROOM].map(v => clamp(v, 0, 1)), at * 4); }
      at++; yield at;
    }
  }
  return all;
}
// The same as a texture array for the loading steps (src/boot.js): calculated bit by bit, sent one picture at a time
export function* burstSteps(e: Gpu): Generator<{ did: string; more?: boolean }, WebGLTexture> {
  const g = bakeBursts(), { gl } = e, all = SHAPES.length * STAGES; let r = g.next(); while (!r.done) { yield { did: 'splashes: ' + r.value + ' of ' + all, more: true }; r = g.next(); }
  const t = gl.createTexture()!, n = SIZE * SIZE * 4, unit = () => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); }; unit(); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.log2(SIZE) + 1, gl.RGBA8, SIZE, SIZE, all);
  for (let i = 0; i < all; i++) { unit(); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, SIZE, SIZE, 1, gl.RGBA, gl.UNSIGNED_BYTE, r.value, i * n); if (i % 8 === 7) yield { did: 'splashes: sending', more: true }; }
  unit(); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, p, gl.CLAMP_TO_EDGE); gl.bindTexture(gl.TEXTURE_2D_ARRAY, null); yield { did: 'picture: splashes' }; return t;
}
