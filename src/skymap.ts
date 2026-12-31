// The clouds as a picture, so that a frame only looks them up. Drawn whole when the place or the hour changes; after that they drift by shifting where the frame looks, and now and then a fresh picture is made behind the scenes, a few rows a frame, because their light changes as they pass the sun.
// They go with the wind of the place, somewhat faster than it blows at the water, and by the time of the wave: the same moment, seen again, has the same sky. Who moves over the water sees them pass as well, so that the sun goes behind a cloud when its shadow comes.
import { KNOT } from './wind.js';
const SIZE: Record<string, number> = { ultra: 1536, high: 1536, medium: 1024, low: 768 }, STALE = 0.26, LEAD = 0.2, FAR = 0.6, PARTS = 48, FADE = 45; // px; shift at which a new one is begun, how far ahead it is drawn, and at which it is no use any more; frames to make one, and to fade it in
import type { Gpu, Target, Uniforms } from './draw.js';
import type { OpenSea } from './sea.js';
import type { WaveField } from './field.js';
type Pair = [number, number];
type Sheet = Target & { at: Pair };
// The map of the shadows. at: its middle, in units of the layer, cell: the same in points; data: cloud and average for each
interface Shade { t: WebGLTexture; at: number[]; cell: number[]; data: Uint8Array<ArrayBuffer> }
type Below = Gpu & { field: WaveField | OpenSea; under: boolean };
// A shift along x, or one along x and z
export type Shift = number & { toFixed(digits?: number): string; length?: undefined } | Pair;
// at: where he looks from, moved: how far the clouds have come, off: what is added after a leap, gone: that of the picture before. veil: cloud before the sun as he sees it; lit, seen: see step(); mean, dark: average cloud, and what a thick one takes. of: the light it was drawn in
export interface SkyMap { e: Below; at: Pair; off: Pair; gone?: Pair; moved: Pair; shade: Shade | null; coming: Shade | null; row: number; veil: number; mean: number; dark: number; lit: number; seen: number; of?: string; now: Sheet; next: Sheet | null; part: number; old: number; dirty: boolean; newSky: boolean; newShade: boolean }
const SPAN = 600, ALOFT = 1.4, LEAST = 3, TURN = 7200; // m on the ground that one unit of the layer is, for clouds some 750 m up; wind up there over the wind at 10 m; m/s, they never stand still; s after which their clock begins again, or the noise would run out of digits
const BOX = 7.5, PX = 128, CELL = BOX / PX, ROWS = 4, DARK = 0.65; // the map of their shadows: units wide, 4.5 km; px, 35 m each; rows of it worked out in a frame; share of the sun that a thick cloud takes
export class SkyMap {
  constructor(e: Below) { this.e = e; this.at = [0, 0]; this.off = [0, 0]; this.now = this.next = null!; this.shade = this.coming = null; this.row = -1; this.part = -1; this.old = 0; this.dirty = true; /* the light has changed: what of that is still to be done, */ this.newSky = this.newShade = true; this.veil = 0; this.mean = 0; this.dark = 0; this.moved = [0, 0]; }
  make(n: number): Sheet { const gl = this.e.gl, r = this.e.target(n, n, false); gl.bindTexture(gl.TEXTURE_2D, r.t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return { ...r, at: [0, 0] }; }
  drop(r: Sheet | null) { if (r) { this.e.gl.deleteTexture(r.t); this.e.gl.deleteFramebuffer(r.f); } }
  draw(r: Sheet, from: number, to: number) { const e = this.e, gl = e.gl, P = e.programs.clouds; gl.useProgram(P.p); e.sky(P.u, 0, true); gl.uniform2f(P.u.uDrift, r.at[0], r.at[1]); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, from, r.w, to - from); e.pass(P, r); gl.disable(gl.SCISSOR_TEST); }
  // Where the clouds are at time t, in units of their layer: what stands over the origin of the wave then.
  drift(t: number) { const s = this.e.field.s, w = s.wind || 0, a = ((s.windDir ?? 180) + (w < 0 ? 180 : 0)) * Math.PI / 180, k = -Math.max(LEAST, ALOFT * Math.abs(w) * KNOT) * (t - TURN * Math.floor(t / TURN)) / SPAN; this.moved[0] = k * Math.cos(a); this.moved[1] = k * Math.sin(a); return this.moved; }
  // Before the frame is drawn. eye: where it is seen from. x, z: whose sunlight this.lit is.
  step(t: number, eye: number[], x: number, z: number) {
    const L = this.e.L, n = SIZE[this.e.q.name] || SIZE.medium, d = this.drift(t), at = this.at; at[0] = d[0] + eye[0] / SPAN; at[1] = d[1] + eye[2] / SPAN;
    if (this.dirty) { this.dirty = false; this.newSky = this.newShade = true; /* each done when it is next wanted: under water the picture of the sky is not */ const q = Math.min(1, Math.max(0, (L.p[1] - 0.5) / 0.22)); this.dark = DARK * (1 - q * q * (3 - 2 * q)); /* a closed sky's light is that of the shade as it is */ let m = 0; for (let i = 0; i < 100; i++) m += veiled(L.sun, L.p[1], (i % 10) * 0.75 - 3.4, Math.floor(i / 10) * 0.75 - 3.4); this.mean = m / 100; }
    this.veil = veiled(L.sun, L.p[1], at[0], at[1]); if (this.dark) this.shadows(d, x, z); this.lit = this.sunAt(x, z); this.seen = 1 - (this.dark ? this.cover(x, z) : this.veil); /* how much of the sun itself he sees there, 1 to 0, under a closed sky too: for the shadow he throws */ if (this.e.under && this.now) return;
    if (this.now?.w !== n) { this.drop(this.now); this.drop(this.next); this.now = this.make(n); this.next = this.make(n); /* both at once: the second is wanted in the middle of a ride */ this.newSky = true; }
    if (this.newSky) { this.off[0] = this.off[1] = 0; const l = Math.hypot(d[0], d[1]) || 1; for (const r of [this.now, this.next!]) r.at = [at[0] + LEAD * d[0] / l, at[1] + LEAD * d[1] / l]; this.draw(this.now, 0, n); this.newSky = false; this.part = -1; this.old = 0; return; }
    let a = at[0] - this.now.at[0] + this.off[0], b = at[1] - this.now.at[1] + this.off[1], l = Math.hypot(a, b);
    if (l > FAR) { this.off[0] -= a; this.off[1] -= b; this.part = 0; this.old = 0; this.next!.at = [...at]; } // another moment or another place: the picture he has stays until the right one is ready. Drawing that at once would hold up a frame
    if (this.old > 0) { this.old = Math.max(0, this.old - 1 / FADE); return; }
    if (this.part < 0) { if (l < STALE) return; this.next!.at = [at[0] + LEAD * a / l, at[1] + LEAD * b / l]; this.part = 0; }
    this.draw(this.next!, Math.floor(this.part * n / PARTS), Math.floor((this.part + 1) * n / PARTS)); if (++this.part >= PARTS) { [this.now, this.next] = [this.next!, this.now]; this.gone = [this.off[0], this.off[1]]; this.off[0] = this.off[1] = 0; this.part = -1; this.old = 1; }
  }
  use(u: Uniforms) { const gl = this.e.gl, a = this.at, n = this.now.at, o = this.next!.at, g = this.gone || this.off; gl.uniform4f(u.uShift, a[0] - n[0] + this.off[0], a[1] - n[1] + this.off[1], a[0] - o[0] + g[0], a[1] - o[1] + g[1]); gl.uniform1f(u.uOld, this.old); }
  // The share of the sun's light that the clouds let through to a place at the moment that is drawn: 1 in the open, 0.35 under a thick one. sunAt() of src/clouds.glsl.js, line by line, out of the same bytes.
  sunAt(x: number, z: number) { return 1 - this.dark * this.cover(x, z); }
  cover(x: number, z: number) {
    const M = this.shade; if (!M || !this.dark) return 0; const X = (this.moved[0] + x / SPAN - M.at[0]) / BOX + 0.5, Z = (this.moved[1] + z / SPAN - M.at[1]) / BOX + 0.5, top = PX - 1, a = Math.min(top, Math.max(0, X * PX - 0.5)), b = Math.min(top, Math.max(0, Z * PX - 0.5)), i = Math.min(top - 1, Math.floor(a)), j = Math.min(top - 1, Math.floor(b)), D = M.data, k = 2 * (j * PX + i), l = k + 2 * PX;
    return mix(mix(mix(D[k], D[k + 2], a - i), mix(D[l], D[l + 2], a - i), b - j) / 255, D[1] / 255, ss(0.75, 0.98, Math.max(Math.abs(X * 2 - 1), Math.abs(Z * 2 - 1))));
  }
  // The map of the shadows: how much cloud stands between each place and the sun, and in its second half the average, for what lies beyond it. Worked out here and not on the chip, as each chip rounds the noise its own way and he would not be lit as the water round him is. The next one is made a few rows a frame once he or the clouds have come a sixth of its width; its points stay with the clouds, so nothing moves when it takes over. All at once only for a new place or a leap in time.
  shadows(d: number[], x: number, z: number) {
    const gl = this.e.gl, cx = d[0] + x / SPAN, cz = d[1] + z / SPAN, far = (M: Shade) => Math.max(Math.abs(cx - M.at[0]), Math.abs(cz - M.at[1])) / BOX, start = (M: Shade) => { M.cell = [Math.round(cx / CELL), Math.round(cz / CELL)]; M.at = M.cell.map(n => n * CELL); this.row = 0; };
    if (!this.shade) for (const k of ['shade', 'coming'] as const) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RG8, PX, PX); for (const [n, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, n, v); this[k] = { t, at: [0, 0], data: new Uint8Array(2 * PX * PX) } as Shade; }
    let rows = ROWS; if (this.newShade || far(this.shade!) > 0.33) { this.newShade = false; start(this.coming!); rows = PX; } else if (this.row < 0) { if (far(this.shade!) < 1 / 6) return; start(this.coming!); }
    const M = this.coming!, { sun, p } = this.e.L, mean = Math.round(255 * this.mean); for (const end = Math.min(PX, this.row + rows); this.row < end; this.row++) for (let i = 0, k = 2 * PX * this.row, v = (M.cell[1] + this.row + 0.5 - PX / 2) * CELL; i < PX; i++) { M.data[k++] = Math.round(255 * veiled(sun, p[1], (M.cell[0] + i + 0.5 - PX / 2) * CELL, v)); M.data[k++] = mean; }
    if (this.row < PX) return; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, M.t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, PX, PX, gl.RG, gl.UNSIGNED_BYTE, M.data); this.coming = this.shade; this.shade = M; this.row = -1;
  }
  // For a program with SUN_AT in it. x, z: the origin its places are measured from. on: false for one that must not have them, as the reflection map, which stays.
  cast(u: Uniforms, on = true, x = 0, z = 0) { if (!u.uShadeMap) return; const gl = this.e.gl, M = this.shade, d = this.moved; gl.activeTexture(gl.TEXTURE0 + 18); gl.bindTexture(gl.TEXTURE_2D, (M || this.now).t); gl.uniform1i(u.uShadeMap, 18); if (on && M && this.dark) gl.uniform4f(u.uShade, 1 / (BOX * SPAN), (d[0] + x / SPAN - M.at[0]) / BOX + 0.5, (d[1] + z / SPAN - M.at[1]) / BOX + 0.5, this.dark); else gl.uniform4f(u.uShade, 0, 0, 0, 0); }
}

// How much cloud stands before the sun, 0 to 1: cloudLayer() of src/clouds.glsl.js in the direction of the sun, for the sun's sparks on the water. About twenty reads of the noise a frame, a few millionths of a second.
const mix = (a: number, b: number, f: number) => a + (b - a) * f, ss = (a: number, b: number, x: number) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, fract = (x: number) => x - Math.floor(x);
const h21 = (x: number, y: number) => { let a = fract(x * 0.1031), b = fract(y * 0.1031), c = a; const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return fract((a + b) * c); };
const vn = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return mix(mix(h21(i, j), h21(i + 1, j), u), mix(h21(i, j + 1), h21(i + 1, j + 1), u), v); };
export function veiled(sun: number[], cloud: number, dx: Shift, dz = 0) {
  if (dx.length) [dx, dz] = dx; /* SkyMap.at as it is */ const [X, Y, Z] = sun; if (Y < 0.012) return 0; const closed = ss(0.5, 0.72, cloud), q = 0.6 * Y + 0.12, x = X / q + dx, y = Z / q + dz;
  const a = 0.95 * x, b = 0.95 * y + 3; let h = 0.94 * a - 0.34 * b, i = 0.34 * a + 0.94 * b; const n1 = vn(h * 0.8 + 7, i * 0.8 + 7), n2 = vn(h * 1.9 + 2, i * 1.9 + 2); h += 0.5 * n1; i += 0.42 * n2;
  const thin = ss(0.36, 1, (vn(h * 1.6, i * 3.6) * 0.5 + vn(h * 4.6, i * 10) * 0.3 + vn(h * 11, i * 27) * 0.2) * (0.5 + 0.8 * n1)) * 0.42 * ss(0.05, 0.3, Y) * (1 - closed) * Math.min(1, Math.max(0.3, 1 + cloud));
  const px = 1.5 * x, py = 1.5 * y; let u = px, v = py, n = 0.62 * vn(u, v), g = 0.24, t; for (let k = 0; k < 2; k++, g *= 0.5) { t = 1.7 * u - 1.1 * v; v = 1.1 * u + 1.7 * v; u = t; const p = 2 * vn(u * 0.9, v * 0.9) - 1; n += g * (1 - p * p); }
  let f = 0; u = 5 * px; v = 5 * py; g = 0.17; for (let k = 0; k < 4; k++, g *= 0.62) { f += g * (vn(u, v) - 0.5); t = 1.7 * u - 1.1 * v + 3.1; v = 1.1 * u + 1.7 * v + 3.1; u = t; }
  const w = vn(px * 0.23 + 4, py * 0.23 + 4), edge = 0.85 - mix(0.62, 1.02, closed) * cloud - 0.3 * (w - 0.5) * (1 - closed), k = ss(edge - 0.05, edge + mix(0.2, 0.5, closed), n + 0.03 + f) * ss(0.012, 0.1, Y) * 0.95 * (1 - Math.exp(-13 * Y) * 0.72 * (1 - 0.4 * closed));
  return 1 - (1 - 0.65 * thin) * (1 - k);
}
