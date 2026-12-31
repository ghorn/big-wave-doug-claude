// Draws a place with no breaking wave: one mesh round the eye, finer near it, over the waves of an OpenSea (src/sea.js). Made on the first visit; WaveEngine.render() hands over to frame().
import { OPEN_LIT_VS, OPEN_LIT_FS, RIPPLE_SEA_FS, LACE_FS } from './open.glsl.js'; import { SKY_VS } from './shaders.js'; import { TILE, NW, DRIFT } from './sea.js'; import { viewOf } from './skin.js'; import { HEX } from './hex.js'; import { WakeView } from './wakeview.js';
import type { Camera, Gpu, Prog, Target, Uniforms } from './draw.js';
import type { OpenSea } from './sea.js';
import type { WakeSea } from './wake.js';
import type { SeaSkin } from './skin.js';
import type { SkyMap } from './skymap.js';
export type SeaGpu = Gpu & { field: OpenSea & Partial<Pick<WakeSea, 'table'>>; skin: SeaSkin; skyMap: Pick<SkyMap, 'cast'>; standing(u: Uniforms, dx?: number, dz?: number): void };
interface Mesh { vao: WebGLVertexArrayObject; bufs: WebGLBuffer[]; n: number; na: number; nr: number }
// How each picture lies on the water: turn from x (from: 'wind' or 0), repeats per metre along and across, and how fast it moves: with the foam, or metres a second downwind.
const LOOKS: [string, number, number, number, number | 'foam'][] = [['wind', 0.31, 0.21, 0.24, 'foam'], ['wind', -0.23, 0.53, -0.53, 'foam'], ['wind', 0.03, 0.03, 0.43, 'foam'], ['wind', 0, 0.415, 0.415, 0.5], ['wind', -0.63, 1.15, 1.15, 0.36]];
const MESH: Record<string, number[]> = { high: [152, 360], medium: [120, 288], low: [88, 208] }, HIGH = 60, TAU = 2 * Math.PI, wrap = (v: number, n = 1) => v - n * Math.floor(v / n);
export { HIGH }; export const farOf = (h: number) => 14000 * Math.min(8, Math.max(1, h / 300)); // m, where the mesh ends for an eye h m up. From higher one sees further, with the same triangles
export interface OpenView { e: SeaGpu; lace: WebGLTexture; rip: Prog; tile: Target; enc: [number, number]; w: Float32Array[]; r: Float32Array; m?: Mesh; meshOf?: string; far?: number; looks?: Float32Array; behind?: WakeView }
export class OpenView {
  constructor(engine: SeaGpu) {
    const e = this.e = engine; this.water; { const P = e.program(SKY_VS, LACE_FS, ['aP']); this.lace = e.bakeTex(1024, 1024, P); e.gl.deleteProgram(P.p); } this.rip = e.program(SKY_VS, RIPPLE_SEA_FS, ['aP']); this.tile = e.target(256, 256, true, true); const gl = e.gl, x = gl.getExtension('EXT_texture_filter_anisotropic'); gl.bindTexture(gl.TEXTURE_2D, this.tile.t); if (x) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    this.enc = e.hdr ? [1, 0] : [0.12, 0.5]; this.w = [0, 1, 2, 3].map(() => new Float32Array(NW)); this.r = new Float32Array(TILE.n * 4);
  }
  get water() { return this.wake ? (this.behind ||= new WakeView(this.e)).water : this.e.variant('open', OPEN_LIT_VS, OPEN_LIT_FS, ['aG']); } get wake() { return !!this.e.field?.table; } // behind a boat the same water with its wave in it, a program of its own
  mesh(q: string): Mesh {
    if (this.meshOf === q) return this.m!; const gl = this.e.gl, [na, nr] = MESH[q] || MESH.high; if (this.m) { gl.deleteVertexArray(this.m.vao); this.m.bufs.forEach(b => gl.deleteBuffer(b)); }
    const v = new Float32Array((na + 1) * (nr + 1) * 2), ix = new Uint32Array(na * nr * 6), B = 12; let k = 0; for (let j = 0; j <= nr; j++) for (let i = 0; i <= na; i++) { v[k++] = i / na * 2 - 1; v[k++] = j / nr; } k = 0; for (let c = 0; c < na; c += B) for (let j = 0; j < nr; j++) for (let i = c; i < Math.min(na, c + B); i++) { const a = j * (na + 1) + i, b = a + na + 1; ix.set([a, a + 1, b, a + 1, b + 1, b], k); k += 6; } // narrow strips, so corners are reused
    this.meshOf = q; return this.m = { vao: this.e.vao([[0, v, 2]], ix), bufs: this.e.made, n: ix.length, na, nr };
  }
  // Waves about the point (x, z), in double precision
  waves(u: Uniforms, F: OpenSea, x: number, z: number, t: number) { const gl = this.e.gl, w = F.w, d = this.w; for (let i = 0; i < NW; i++) { const j = i * 7; d[0][i] = w[j]; d[1][i] = w[j + 1]; d[2][i] = w[j + 3]; d[3][i] = (w[j] * x + w[j + 1] * z - w[j + 5] * t + w[j + 6]) % TAU; } [u.uWx, u.uWz, u.uWa, u.uWp].forEach((l, i) => l && gl.uniform4fv(l, d[i])); gl.uniform1f(u.uLift, F.lift); }
  ripples(F: OpenSea, t: number) { const e = this.e, gl = e.gl, P = this.rip; F.ripples.forEach(([p, q, kx, kz, h, m, f], i: number) => this.r.set([p, q, h * Math.hypot(kx, kz), (f - m * t) % TAU], i * 4)); gl.useProgram(P.p); gl.uniform4fv(P.u.uRa, this.r); gl.uniform2f(P.u.uRe, ...this.enc); e.pass(P, this.tile); gl.bindTexture(gl.TEXTURE_2D, this.tile.t); gl.generateMipmap(gl.TEXTURE_2D); }
  // Draws the sea; returns the triangles. The sky, and all that is the same everywhere, stays with the engine.
  // sky: draws the sky. From HIGH m up it goes first, so that the end of the water can fade into it; from lower down it goes last, to be worked out only where no water is.
  frame(t: number, cam: Camera, vpOf: (from: number[]) => Float32Array, sky?: (() => void) | false | null) {
    const e = this.e, gl = e.gl, F = e.field, W = e.canvas.width, H = e.canvas.height, m = this.mesh(e.q.name), FAR = farOf(cam.eye[1]), v = viewOf(cam, W / H, FAR), log = Math.log(1 + FAR / v.r0), ox = Math.round(v.x / 240) * 240, oz = Math.round(v.z / 240) * 240; this.ripples(F, t); e.skin.draw(t, cam, W / H, F.gust, F.caps, FAR * 6 / 7);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); if (sky) { sky(); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); } const P = this.water, u = P.u; gl.useProgram(P.p);
    e.bind(P, [['uEnv', e.env.t], ['uFoam', this.lace], ['uDet', e.tex.detail], ['uTile', this.tile.t]]); e.sky(u, t); e.standing(u, ox, oz); e.skyMap.cast(u, true, ox, oz); gl.uniform1f(u.uExp, e.exposure); gl.uniformMatrix4fv(u.uVP, false, vpOf([ox, 0, oz])); gl.uniform3f(u.uEye, cam.eye[0] - ox, cam.eye[1], cam.eye[2] - oz); this.waves(u, F, ox, oz, t);
    gl.uniform4f(u.uMe, v.c, v.s, v.half, v.r0); gl.uniform4f(u.uMf, v.x - ox, v.z - oz, log, Math.max(log / m.nr, 2 * v.half / m.na)); const w = F.def.water, s = F.s, a = F.head; gl.uniform3fv(u.uDeep, w.deep); gl.uniform3fv(u.uScat, w.scatter);
    e.skin.view.x -= ox; e.skin.view.z -= oz; e.skin.bind(u, 5); e.skin.view.x += ox; e.skin.view.z += oz; // the maps too are looked up from the origin
    const R = new Float32Array(16), lay = (i: number, c: number, s: number, x: number, z: number) => { const p = c * x + s * z, q = c * z - s * x, a = HEX.cells * (p - 0.57735027 * q), b = HEX.cells * 1.15470054 * q; R.set([c, s, 0, 0, wrap(a), wrap(b), wrap(Math.floor(a), HEX.wrap), Math.floor(b)], i * 8); }; lay(0, Math.cos(a) / TILE.size, Math.sin(a) / TILE.size, ox, oz); { const [, turn, n, , v] = LOOKS[3] as [string, number, number, number, number], b = a + turn; lay(1, Math.cos(b) * n, Math.sin(b) * n, ox - v * t * Math.cos(a), oz - v * t * Math.sin(a)); } gl.uniform4fv(u.uRi, R); gl.uniform4f(u.uRs, F.mss.ripple, F.mss.fine, ...this.enc);
    gl.uniform4f(u.uSe, s.ms, sky ? FAR : 0, e.L.p[0], F.hs * 0.5); gl.uniform4f(u.uSf, Math.cos(a), Math.sin(a), 2 * Math.tan(cam.fov * Math.PI / 360) / H, this.far ?? 1); // far = 0: no white beyond the reach of single whitecaps (tests/browser/sea.mjs)
    const T = this.looks ||= new Float32Array(LOOKS.length * 6); LOOKS.forEach(([from, turn, p, q, move], i) => { const b = (from ? a : 0) + turn, c = Math.cos(b), S = Math.sin(b), v = (move === 'foam' ? DRIFT * s.ms : move) * t, X = ox - v * Math.cos(a), Z = oz - v * Math.sin(a); T.set([c * p, -S * q, S * p, c * q, wrap((c * X + S * Z) * p, 64), wrap((c * Z - S * X) * q, 64)], i * 6); }); gl.uniformMatrix3x2fv(u.uTx, false, T); { const L = 200 * Math.PI, c = Math.cos(a), S = Math.sin(a), m = (x: number) => x - L * Math.floor(x / L); gl.uniform2f(u.uRow, m(ox * c + oz * S - DRIFT * s.ms * t), m(oz * c - ox * S)); } // the rows of streaks repeat after 628 m
    if (this.wake) this.behind!.bind(u, F as WakeSea, t, ox, oz, 8); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); gl.disable(gl.BLEND); return m.n / 3;
  }
}
