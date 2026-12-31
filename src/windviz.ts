// Wind you can see: thin soft streaks carried by wind(x, y, z, t) from src/wind.js, as fine spray or dust looks to a camera with a slow shutter.
// How: advected on the CPU, a few hundred particles. Each one asks wind() and the water at its own steps, every STEP seconds of wave time, a little ahead of what is shown. Between two answers it follows the
// one smooth curve (cubic Hermite) that leaves the first place at the first answer and arrives at the second place at the second, so at every step it moves exactly as wind() said. tests/debug.test.mjs measures
// the difference in between. A streak is that path while the shutter is open: its length is speed x exposure. Nothing is smoothed or limited.
import { windFor } from './wind.js'; import { G } from './field.js'; import { gaze } from './seacam.js';
import type { Shot } from './cameras.js';
import type { BreakGpu, Prog } from './draw.js';
import type { Water, Wave, WaveField } from './field.js';
import type { OpenSea } from './sea.js';
import type { Wind, WindSettings } from './wind.js';
// n: particles. shutter: how long it is open, as a share of the wave's own time sqrt(L / g), so 0.12 s for natural at Pipeline and 0.18 s at Nazaré; a picture of a bigger wave is taken from further off. alpha: strength. px: least thickness, CSS pixels. cm: true thickness, for a wave with L = 10 m.
export const LEVELS: Record<string, { n: number; shutter: number; alpha: number; px: number; cm: number }> = { natural: { n: 300, shutter: 0.12, alpha: 0.6, px: 1.5, cm: 1.6 }, strong: { n: 640, shutter: 0.30, alpha: 0.75, px: 1.6, cm: 2.5 } };
export const STEP = 1 / 15, AHEAD = 4, KEEP = 16, TRAIL = 6; // steps worked out beyond the one on show, so that a streak about to touch the water has faded first; steps remembered; points along a streak
const FADE_IN = 0.35, FADE_OUT = 0.5, BLUR = 0.07, LEAVE = (AHEAD - 1) * STEP, CLEAR = 0.12, NEAR = 1.2, SLIP = 0.01; // seconds; seconds; seconds of notice before the water; share of the distance to the pocket where streaks are blurred away; metres off the water, metres from the eye; metres
const winds = new WeakMap<object, Wind>(); export const windOf = (F: WaveField | OpenSea) => { let w = winds.get(F.s); if (!w) winds.set(F.s, w = windFor(F)); return w; }; // field.set() makes new settings, and with them a new wind

// Where the lens looks: ahead, to the right and up; half width and height of the picture at 1 m; how far one can see and is in focus
interface Lens { f: number[]; r: number[]; up: number[]; tx: number; ty: number; far: number; focus: number; L?: number; w?: Wave & { x?: number }; mid?: number }
export interface Streaks extends Required<Lens> {
  level: string; q: { n: number; shutter: number; alpha: number; px: number; cm: number }; n: number; node: Float64Array; first: Int32Array; last: Int32Array; born: Float64Array; dies: Float64Array; stop: Float64Array; gap: Float64Array; w6: Float64Array; out: Float32Array; t: number; asked: number; v: Float64Array<ArrayBuffer>; o: Water; seed: number;
  F: WaveField; cam: Shot; vp: Float32Array; exposure: number; wind: Wind; of?: object; eye: number[]; look: number[];
}
export class Streaks { // the particles alone, without graphics
  constructor(level = 'natural') { this.set(level); }
  set(level: string) { this.level = level; const q = this.q = LEVELS[level], n = this.n = q.n; this.node = new Float64Array(n * KEEP * 6); this.first = new Int32Array(n); this.last = new Int32Array(n); this.born = new Float64Array(n); this.dies = new Float64Array(n).fill(-Infinity); this.stop = new Float64Array(n); this.gap = new Float64Array(n); this.w6 = new Float64Array(6); this.out = new Float32Array(n * 20); this.t = NaN; this.asked = 0; this.v = new Float64Array(3); this.o = {} as Water; this.seed = 1; }
  rnd() { this.seed = this.seed + 0x6d2b79f5 | 0; let s = Math.imul(this.seed ^ this.seed >>> 15, 1 | this.seed); s = s + Math.imul(s ^ s >>> 7, 61 | s) ^ s; return ((s ^ s >>> 14) >>> 0) / 4294967296; }
  // Height over the water below, or minus one in water or ground.
  over(x: number, y: number, z: number, t: number) { const o = this.F.water(x, y, z, t, this.o), g = this.F.floor; if (!o.air) return -1; return g && y < g.height(x, z) + CLEAR ? -1 : -o.depth; }
  put(i: number, k: number, x: number, y: number, z: number, t: number) { const o = (i * KEEP + k % KEEP) * 6, N = this.node, v = this.wind(x, y, z, t, this.v); this.asked++; N[o] = x; N[o + 1] = y; N[o + 2] = z; N[o + 3] = v[0]; N[o + 4] = v[1]; N[o + 5] = v[2]; }
  time(i: number, k: number) { return (k + i / this.n) * STEP; } // each particle has its own moments, which spreads the work evenly over the frames
  // Whether the way between two places, both in the air, is dry. Looks half way, as a falling lip can pass between two looks, and then wherever the height over the water changes faster than the particle moves: it has passed over the edge of a lip, or through one.
  dry(i: number, s0: number, g0: number, s1: number, g1: number, fast: number, n: number): boolean { if (n > 6 || n && Math.abs(g1 - g0) < 2 * fast + 0.1) return true; const s = (s0 + s1) / 2, o = this.at(i, s, this.w6), g = this.over(o[0], o[1], o[2], s); return g >= CLEAR / 3 && this.dry(i, s0, g0, s, g, fast / 2, n + 1) && this.dry(i, s, g, s1, g1, fast / 2, n + 1); }
  step(i: number) { // one more step: predict from the last two answers and ask there; where the air changes so fast that the guess was more than SLIP off, correct it with the new answer and ask again, twice at most
    const N = this.node, k = this.last[i], a = (i * KEEP + k % KEEP) * 6, b = (i * KEEP + (k + KEEP - 1) % KEEP) * 6, two = k > this.first[i], h = (c: number) => two ? 1.5 * N[a + c] - 0.5 * N[b + c] : N[a + c], t = this.time(i, k + 1), c = (i * KEEP + (k + 1) % KEEP) * 6; let x = N[a] + STEP * h(3), y = N[a + 1] + STEP * h(4), z = N[a + 2] + STEP * h(5); this.put(i, k + 1, x, y, z, t);
    for (let n = 0; n < 2; n++) { const X = N[a] + STEP / 2 * (N[a + 3] + N[c + 3]), Y = N[a + 1] + STEP / 2 * (N[a + 4] + N[c + 4]), Z = N[a + 2] + STEP / 2 * (N[a + 5] + N[c + 5]); if (Math.hypot(X - x, Y - y, Z - z) < SLIP) break; x = X; y = Y; z = Z; this.put(i, k + 1, x, y, z, t); }
    let gap = this.over(x, y, z, t); this.last[i] = k + 1; const was = this.gap[i], fast = STEP * Math.hypot(N[c + 3], N[c + 4], N[c + 5]); this.gap[i] = gap;
    if (gap >= CLEAR && !this.dry(i, t - STEP, was, t, gap, fast, 0)) gap = -1;
    const m = this.vp, W = m[3] * x + m[7] * y + m[11] * z + m[15], X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13];
    if (gap < CLEAR || !Number.isFinite(x + y + z)) this.stop[i] = Math.min(this.stop[i], this.time(i, k)); // gone by the last good step
    else if (W < 0 || Math.abs(X) > 1.35 * W + 2 || Math.abs(Y) > 1.35 * W + 2) this.stop[i] = Math.min(this.stop[i], this.time(i, k)); // out of the picture: use it elsewhere
  }
  // Half around the pocket, half anywhere in view, spread evenly over the picture. False if no free place turned up; it tries again next frame.
  spawn(i: number, t: number, aged: boolean) {
    const { cam, L } = this, R = () => this.rnd(); for (let n = 0; n < 6; n++) {
      let x, y, z; if (R() < 0.5) { z = this.mid + (R() - 0.5) * 5 * L; x = this.F.crestX(this.w, z, t) + (R() * 3.6 - 1.5) * L; y = 1.5 * L * R() ** 1.6 - 0.1 * L; }
      else { const u = 2 * R() - 1, v = 2 * R() - 1, a = Math.max(2.5, 2 * BLUR * this.focus), d = a * (this.far / a) ** R(), { r, up, f, tx, ty } = this; x = cam.eye[0] + d * (f[0] + u * tx * r[0] + v * ty * up[0]); y = cam.eye[1] + d * (f[1] + u * tx * r[1] + v * ty * up[1]); z = cam.eye[2] + d * (f[2] + u * tx * r[2] + v * ty * up[2]); if (y > 1.8 * L) continue; }
      const m = this.vp, W = m[3] * x + m[7] * y + m[11] * z + m[15]; if (W < 0.5 || Math.abs(m[0] * x + m[4] * y + m[8] * z + m[12]) > W || Math.abs(m[1] * x + m[5] * y + m[9] * z + m[13]) > W) continue;
      const k = Math.floor(t / STEP - i / this.n) - (aged ? Math.ceil(this.exposure / STEP) : 0); if ((this.gap[i] = this.over(x, y, z, this.time(i, k))) < 2 * CLEAR) continue;
      const life = 1.6 + 2.2 * R(); this.first[i] = this.last[i] = k; this.put(i, k, x, y, z, this.time(i, k)); this.born[i] = aged ? t - 0.7 * life * R() : t + this.exposure; this.dies[i] = this.born[i] + life; this.stop[i] = Infinity; return true;
    } this.dies[i] = -Infinity; return false;
  }
  // Place and velocity on the path at time s. o: x y z, then dx dy dz per second.
  at(i: number, s: number, o: Float64Array) {
    const g = s / STEP - i / this.n, k = Math.max(this.first[i], Math.min(this.last[i] - 1, Math.floor(g))), f = Math.max(0, Math.min(1, g - k)), N = this.node, a = (i * KEEP + k % KEEP) * 6, b = (i * KEEP + (k + 1) % KEEP) * 6, f2 = f * f, f3 = f2 * f, h00 = 2 * f3 - 3 * f2 + 1, h10 = (f3 - 2 * f2 + f) * STEP, h01 = 1 - h00, h11 = (f3 - f2) * STEP, d = 6 * (f2 - f) / STEP, d1 = 3 * f2 - 4 * f + 1, d2 = 3 * f2 - 2 * f;
    for (let c = 0; c < 3; c++) { const p = N[a + c], v = N[a + 3 + c], q = N[b + c], w = N[b + 3 + c]; o[c] = h00 * p + h10 * v + h01 * q + h11 * w; o[c + 3] = d * (p - q) + d1 * v + d2 * w; } return o;
  }
  strength(i: number, t: number) { const s = Math.min(1, (t - this.born[i]) / FADE_IN, (this.dies[i] - t) / FADE_OUT, (this.stop[i] - t) / LEAVE); return s > 0 ? s * s * (3 - 2 * s) : 0; }
  turned(cam: Shot, f: number[]) { return f[0] * this.look[0] + f[1] * this.look[1] + f[2] * this.look[2] < 0.93 || Math.hypot(...cam.eye.map((v: number, i: number) => v - this.eye[i])) > 0.7 * this.L; } // looking elsewhere while time stands still
  // Brings every particle to time t. A jump in time (a seek, another break) starts them again, part way through their lives.
  update(F: WaveField, t: number, cam: Shot, vp: Float32Array, lens: Lens) {
    this.F = F; this.cam = cam; this.vp = vp; this.L = F.L; this.w = cam.wave; this.mid = cam.focus; Object.assign(this, lens); this.exposure = this.q.shutter * Math.sqrt(this.L / G); this.wind = windOf(F); this.asked = 0;
    const jump = !(t >= this.t - 1e-9 && t - this.t < 3.5 * STEP) || this.of !== F.s || t === this.t && this.turned(cam, lens.f); this.of = F.s; if (jump || t !== this.t) { this.eye = [...cam.eye]; this.look = lens.f; } if (jump) this.seed = Math.round(t * 1000) | 0; this.t = t; let shown = 0;
    for (let i = 0; i < this.n; i++) { if (jump || t >= this.dies[i] || t >= this.stop[i]) if (!this.spawn(i, t, jump)) continue; const k = Math.floor(t / STEP - i / this.n) + AHEAD; while (this.last[i] < k) this.step(i); if (this.strength(i, t) > 0) shown++; }
    return shown;
  }
}
const S_VS = `#version 300 es
precision highp float;layout(location=0)in vec4 a0;layout(location=1)in vec4 a1;layout(location=2)in vec4 a2;layout(location=3)in vec4 a3;layout(location=4)in vec4 a4;
uniform mat4 uVP;uniform vec4 uPx;uniform vec3 uEye,uSun,uSunCol,uZen,uHor;uniform vec4 uS;uniform float uNear; // half canvas, pixels per CSS pixel, focal length | least pixels, metres, haze distance, brightness
out vec2 vQ;out vec4 vC;
void main(){vec3 p[6]=vec3[6](a0.xyz,vec3(a0.w,a1.xy),vec3(a1.zw,a2.x),a2.yzw,a3.xyz,vec3(a3.w,a4.xy));int i=gl_VertexID>>1;float side=float(gl_VertexID&1)*2.-1.;gl_Position=vec4(2,2,2,1);vQ=vec2(0);vC=vec4(0);if(a4.z<.003)return;
 vec4 A=uVP*vec4(p[max(i-1,0)],1),B=uVP*vec4(p[min(i+1,5)],1),C=uVP*vec4(p[i],1);if(A.w<.2||B.w<.2||C.w<.2)return;vec2 d=(B.xy/B.w-A.xy/A.w)*uPx.xy;float l=length(d);d=l>1e-3?d/l:vec2(1,0);
 float px=uS.y*uPx.w/C.w,w=max(px,uS.x*uPx.z),thin=min(1.,px/w);vec3 V=p[i]-uEye;float dist=length(V);V/=dist; // thinner than a pixel means fainter, not thicker
 vec3 c=mix(uHor,uZen,.35)*.8+uSunCol*(.16+1.1*pow(max(dot(V,uSun),0.),7.)); // the light of the sky, and brighter against the sun, as mist is
 vC=vec4(c,a4.z*a4.w*uS.w*mix(.62,1.,thin)*exp(-dist/uS.z)*smoothstep(uNear,uNear*3.,dist));vQ=vec2(side,float(i)/5.);gl_Position=vec4(C.xy+vec2(-d.y,d.x)*side*(w+.5*uPx.z)/uPx.xy*C.w,C.zw);}`;
const S_FS = `#version 300 es
precision highp float;in vec2 vQ;in vec4 vC;out vec4 o;uniform float uExp;
vec3 tone(vec3 c){c*=uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
void main(){float q=1.-vQ.x*vQ.x,a=vC.a*q*q*smoothstep(0.,.6,vQ.y)*smoothstep(1.,.75,vQ.y);if(a<.002)discard;o=vec4(tone(vC.rgb)*a,a);}`;
export interface WindViz { streaks: Streaks; shown: number; engine: BreakGpu; tmp: Float64Array; ms?: number; program?: Prog | null; vao?: WebGLVertexArrayObject | null; buf?: WebGLBuffer; size?: number }
export class WindViz { // engine.extras entry
  constructor(engine: BreakGpu, level?: string) { this.streaks = new Streaks(level); this.shown = 0; this.engine = engine; this.tmp = new Float64Array(6); }
  set(level: string) { this.streaks.set(level); }
  frame(e: BreakGpu & { under?: unknown }, t: number, cam: Shot, vp: Float32Array) {
    this.shown = 0; if (e.under || !cam.wave) return; const F = e.field, S = this.streaks, gl = e.gl, W = e.canvas.width, H = e.canvas.height, ty = Math.tan(cam.fov * Math.PI / 360), tx = ty * W / H, sub = (a: number[], b: number[]) => a.map((v, i) => v - b[i]), nm = (a: number[]) => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, cr = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const f = nm(sub(cam.target, cam.eye)), r = nm(cr(f, [0, 1, 0])), up = cr(r, f), g = F.open ? gaze(cam) : null, pocket = g ? g.d : Math.hypot(cam.wave ? F.crestX(cam.wave, cam.focus, t) - cam.eye[0] : 0, cam.focus - cam.eye[2]), c0 = performance.now();
    const shown = S.update(F, t, cam, vp, { f, r, up, tx, ty, far: Math.max(5 * F.L, (g ? 3 : 1.4) * pocket), focus: pocket, ...g && { L: Math.max(F.L, Math.min(60, g.d / 4)), w: { ...cam.wave, x: g.x }, mid: g.z } }), out = S.out, o = this.tmp; let n = 0; if (!shown) return;
    for (let i = 0; i < S.n; i++) { const a = S.strength(i, t); if (!a) continue; for (let k = 0; k < TRAIL; k++) { S.at(i, t - S.exposure * (1 - k / (TRAIL - 1)), o); out[n * 20 + k * 3] = o[0]; out[n * 20 + k * 3 + 1] = o[1]; out[n * 20 + k * 3 + 2] = o[2]; } out[n * 20 + 18] = a; out[n * 20 + 19] = 0.3 + 0.7 * ((i * 0.618034) % 1) ** 2; n++; }
    this.ms = performance.now() - c0; this.shown = n; const P = this.program ||= e.program(S_VS, S_FS, []), u = P.u, L = e.L, dpr = W / (e.canvas.clientWidth || W); gl.useProgram(P.p); if (!this.vao) { this.vao = gl.createVertexArray(); this.buf = gl.createBuffer(); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 80, i * 16); gl.vertexAttribDivisor(i, 1); } }
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf!); if (this.size !== out.byteLength) { gl.bufferData(gl.ARRAY_BUFFER, out.byteLength, gl.DYNAMIC_DRAW); this.size = out.byteLength; } gl.bufferSubData(gl.ARRAY_BUFFER, 0, out, 0, n * 20);
    gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform4f(u.uPx, W / 2, H / 2, dpr, H / 2 / ty); gl.uniform4f(u.uS, S.q.px / 2, S.q.cm / 200 * S.L / 10, 60 * S.L, S.q.alpha); gl.uniform3fv(u.uEye, cam.eye); gl.uniform3fv(u.uSun, L.sun); gl.uniform3fv(u.uSunCol, L.sunCol); gl.uniform3fv(u.uZen, L.zen); gl.uniform3fv(u.uHor, L.hor); gl.uniform1f(u.uExp, e.exposure); gl.uniform1f(u.uNear, Math.max(NEAR, BLUR * pocket)); // what is close to the lens is too far out of focus to show
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 12, n); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }
  free() { const gl = this.engine.gl; if (this.vao) { gl.deleteVertexArray(this.vao); gl.deleteBuffer(this.buf!); gl.deleteProgram(this.program!.p); } this.vao = this.program = null; this.size = 0; }
}
