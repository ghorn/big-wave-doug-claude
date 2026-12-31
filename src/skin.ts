// What the wind does to the skin of the sea, for everything in view: two small maps drawn once a frame and read by the water's shaders, at the breaks (src/shaders.js) and in open water (src/open.glsl.js).
// uGust: wind above or below its mean, over the mean: now, as ripples feel it, as breaking feels it. uCaps: foam of whitecaps: breaking front, foam left behind, how fresh, how high the front stands (m). Both use the layout of VIEW_GLSL. docs/SEA.md.
import { GUST_FS, NMODE, gustOf } from './gust.js'; import { CAPS_VS, CAPS_FS, capUniforms, cellsOf, Breakers } from './caps.js'; import { SKY_VS } from './shaders.js';
import type { Camera, Gpu, Prog, Target, Uniforms, Unit } from './draw.js';
import type { Gust } from './gust.js';
// What the eye sees of the sea, as a fan: from x z along c s, half wide to each side, from r0 out to R metres
export interface View { x: number; z: number; c: number; s: number; half: number; r0: number; R: number }
// How far out, in metres, the sea in the picture goes, if all of it is near; and how far whitecaps of each class are drawn from a height of h metres: short ones are lost to the eye sooner from low down
export const seenOf = (cam: Camera, aspect: number) => { const d = [0, 1, 2].map(i => cam.target[i] - cam.eye[i]), l = Math.hypot(...d), f = d.map(v => v / l), h = Math.hypot(f[0], f[2]) || 1e-6, T = Math.tan(cam.fov * Math.PI / 360), A = T * aspect, a = Math.abs(cam.roll || 0), up = T + A * a, across = A + T * a, y = f[1] + h * up; return y > -0.03 ? 1e9 : (cam.eye[1] + 3) * Math.max(...[-1, 1].map(q => Math.hypot(h - f[1] * up * q, across) / -(f[1] + h * up * q))) + 10; }, reachOf = (h: number) => [clamp(40 + 8 * h, 50, 130), clamp(130 + 20 * h, 150, 380), REACH];
const clamp = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x;
export const GUST_MAP = [160, 256], CAPS_MAP = [512, 1024], REACH = 1100; // texels across and up; metres to which the longest whitecaps are drawn one by one
export const BUDGET: Record<string, number> = { high: 17000, medium: 16000, low: 9000 }; // most cells asked per frame. In a storm the reach shrinks to fit and the far sea is whitened evenly
// Middle direction, half angle and nearest scale that hold all of the sea a camera sees.
export function viewOf(cam: Camera, aspect: number, reach: number): View {
  const d = [0, 1, 2].map(i => cam.target[i] - cam.eye[i]), l = Math.hypot(...d), f = d.map(v => v / l), h = Math.hypot(f[0], f[2]) || 1e-6, az = Math.atan2(f[2], f[0]), T = Math.tan(cam.fov * Math.PI / 360), A = T * aspect, r = [-f[2] / h, 0, f[0] / h], u = [-f[1] * f[0] / h, h, -f[1] * f[2] / h], roll = Math.abs(cam.roll || 0); let half = 0;
  const down = Math.asin(Math.min(1, -f[1])) + Math.atan(Math.hypot(T, A * Math.min(1, roll + 0.3))); if (down > 1.35 || roll > 0.6) half = Math.PI; else for (const y of [-1, 0, 1]) { const v = [0, 1, 2].map(i => f[i] + r[i] * A + u[i] * T * y); half = Math.max(half, Math.abs(Math.atan2(v[2] * Math.cos(az) - v[0] * Math.sin(az), v[0] * Math.cos(az) + v[2] * Math.sin(az)))); }
  half = Math.min(Math.PI, half + 0.12 + roll); return { x: cam.eye[0], z: cam.eye[2], c: Math.cos(az), s: Math.sin(az), half, r0: Math.max(3, 0.35 * cam.eye[1]), R: reach };
}
// Box round the part of the circle of radius r that lies in view
export function boxOf(v: View, r: number) { const p: number[][] = [[v.x, v.z]], n = 16; for (let i = 0; i <= n; i++) { const a = Math.atan2(v.s, v.c) + v.half * (2 * i / n - 1); p.push([v.x + r * Math.cos(a), v.z + r * Math.sin(a)]); } const X = p.map(q => q[0]), Z = p.map(q => q[1]); return [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)]; }
export interface SeaSkin { e: Gpu; gustP: Prog; gustT: Target; capsP: Prog; capsT: Target | null; a: Float32Array; b: Float32Array; c: Float32Array; enc: [number, number]; shown: number; reach: number; far: [number, number, number]; share: [number, number, number]; view: View; t: number; on: boolean }
export class SeaSkin {
  constructor(engine: Gpu) {
    this.e = engine; const e = engine; this.gustP = e.program(SKY_VS, GUST_FS, ['aP']); this.capsP = e.program(CAPS_VS, CAPS_FS, ['aP']); this.gustT = e.target(...GUST_MAP as [number, number], true); this.capsT = null; this.a = new Float32Array(NMODE * 4); this.b = new Float32Array(NMODE * 4); this.c = new Float32Array(NMODE); this.enc = e.hdr ? [1, 0] : [0.5, 0.5]; this.shown = 0; this.reach = REACH; this.far = [REACH, REACH, REACH]; this.share = [0, 0, 0];
  }
  // For uniforms of any shader that uses VIEW_GLSL
  put(u: Uniforms) { const gl = this.e.gl, v = this.view; gl.uniform4f(u.uPo, v.c, v.s, 1 / (2 * v.half), v.r0); gl.uniform4f(u.uPv, v.x, v.z, 1 / Math.log(1 + v.R / v.r0), v.R); }
  // caps: a Breakers, or null. The whitecap map is left alone, and costs nothing, while no gust of this wind can make one.
  draw(t: number, cam: Camera, aspect: number, gust: Gust, caps: Breakers | null, wide = 12000) { // wide: metres to which gusts are drawn
    this.t = t; const e = this.e, gl = e.gl, v = this.view = viewOf(cam, aspect, wide), P = this.gustP, u = P.u; gl.useProgram(P.p); this.put(u); const n = gust.pack(v.x, v.z, t, this.a, this.b, this.c);
    gl.uniform1i(u.uGn, n); gl.uniform4fv(u.uGa, this.a); gl.uniform4fv(u.uGb, this.b); gl.uniform1fv(u.uGc, this.c); gl.uniform4f(u.uGo, v.x, v.z, gust.U ? this.enc[0] / gust.U : 0, this.enc[1]); e.pass(P, this.gustT); this.shown = 0; this.on = !!caps?.on && !e.cuts.has('caps'); if (!this.on) return;
    this.capsT ||= e.target(...CAPS_MAP as [number, number], false); const most = BUDGET[e.q.name] || BUDGET.high; const seen = seenOf(cam, aspect), want = reachOf(cam.eye[1]).map(r => Math.min(r, seen)); let f = 1, boxes!: number[][]; for (let i = 0; i < 40; i++, f *= 0.93) { this.far = want.map(r => r * f) as [number, number, number]; boxes = this.far.map(r => boxOf(v, r)); if (caps!.of.reduce((n, q, i) => { const c = cellsOf(q, boxes[i]); return n + c[2] * c[3] * (q.slots || 0); }, 0) <= most) break; } this.share = caps!.of.map(q => q.share) as [number, number, number]; const r = this.reach = this.far[2], box = boxes[2];
    const [w, h] = CAPS_MAP, Q = this.capsP; v.R = r; gl.bindFramebuffer(gl.FRAMEBUFFER, this.capsT.f); gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(Q.p); this.put(Q.u); gl.uniform2f(Q.u.uCs, w, h); const k = capUniforms(gl, Q.u, caps!, box, t, { w, h, boxes, reach: this.far, eye: cam.eye[1], pixel: 2 * Math.tan(cam.fov * Math.PI / 360) / e.canvas.height });
    gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(e.quad); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, k); gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.shown = k; v.R = wide;
  }
  // Both maps for a water shader. uPc: how to turn the gust map's height into the whitecap map's, its reach, whether there is one, and a clock.
  bind(u: Uniforms, unit: number) {
    const gl = this.e.gl, v = this.view; this.put(u); gl.uniform4f(u.uPc, 1 / Math.log(1 + this.reach / v.r0), this.reach, this.on ? 1 : 0, this.t % 512); gl.uniform2f(u.uPe, ...this.enc); gl.uniform3f(u.uCapR, ...this.far); gl.uniform3f(u.uCapS, ...this.share); [['uGust', this.gustT.t] as Unit, ['uCaps', this.capsT?.t || this.gustT.t] as Unit].forEach(([n, x], i) => { if (!u[n]) return; gl.activeTexture(gl.TEXTURE0 + unit + i); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(u[n], unit + i); }); gl.activeTexture(gl.TEXTURE0);
  }
}
export { gustOf, Breakers };
