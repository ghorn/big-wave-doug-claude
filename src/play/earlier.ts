// The lines he rode on this same wave before, to ride against. The sea is a function of time, so the same start gives the same wave, and where he was then, at this moment, is where the pale board lies now. Only something to look at: nothing here is read by the ride or the sea.
//   earlier.keep(t0, from, dir)          a new start at t0. The same t0 as the last one: that ride becomes the last line, and the best one if it was better; its part before `from` also counts as ridden this time. Another t0: nothing to show. dir: the way the wave runs along z, 0 on open water
//   earlier.push(t, p, up, tube)         while he rides. up: he is on the wave. tube: he is inside it
//   earlier.show = 'last'                which of them: 'last', 'best' or 'off'
//   earlier.place(t, field, pace, p, L)  each picture, before it is drawn. pace: speed of the wave toward the shore, 0 on open water. p: where he is now. L: length of the pale board, m
//   engine.extras.push(earlier)          before him and his board, which are then drawn over it. The water hides it; it writes no depth
import { CONTACT } from '../field.js'; import { inTurn, later } from '../boot.js';
import type { BootGpu } from '../boot.js';
import type { Camera, Gpu, Prog } from '../draw.js';
interface Line { t0: number; n: number; d: Float32Array; tube: number; far: number }
interface Spot { far?: boolean; x: number; y: number; z: number; up: boolean }
interface Water { contactMany(points: Float64Array, t: number, out: Float64Array<ArrayBuffer>, n: number, side: number): unknown }
interface Made { vao: WebGLVertexArrayObject; b: WebGLBuffer; Q?: Prog }
export type Show = 'last' | 'best' | 'off';
export interface Earlier { now: Line; was: Line; best: Line; show: Show; P: Float64Array<ArrayBuffer>; C: Float64Array<ArrayBuffer>; A: Float32Array; q: Spot; data: Float32Array<ArrayBuffer>; n: number; mark: number; gl: Made | null; of?: Earlier }
const EVERY = 0.1, ROOM = 2400, K = 5, BACK = 0.8, AHEAD = 3.2, N = Math.round((BACK + AHEAD) / EVERY) + 1, S = CONTACT.stride, ROUND = 32, V = 11; // s between points; points; numbers of each; how much of the line is shown, s before and after now; points around the board; numbers of a corner
export const SHOWS: Show[] = ['last', 'best', 'off'], TUBE = 0.3; // s in the tube from where on it counts, as on the card (score.js)
const newLine = (): Line => ({ t0: NaN, n: 0, d: new Float32Array(ROOM * K), tube: 0, far: 0 });
export class Earlier {
  // An older line behind this one, fainter and without his board: Earlier.behind(e) draws with the program of e; e passes its own on to it with e.hand(older)
  static behind(e: Earlier) { const o = new Earlier(); o.of = e; return o; }
  hand(o: Earlier) { const f = this.was, l = o.was; l.t0 = f.t0; l.n = f.n; l.d.set(f.d.subarray(0, f.n * K)); } // a copy: the next start takes the list itself
  forget() { this.was.n = 0; this.n = this.mark = 0; }
  constructor() { this.now = newLine(); this.was = newLine(); this.best = newLine(); this.show = 'last'; this.P = new Float64Array((N + 1) * 3); this.C = new Float64Array((N + 1) * S); this.A = new Float32Array(N); this.q = {} as Spot; this.data = new Float32Array((N + ROUND + 1) * 2 * V); this.n = 0; /* points of the line to draw */ this.mark = 0; /* how strong the board */ this.gl = null; }
  get length() { return this.was.n; }
  get shown() { return this.n > 1; }
  get line() { return this.show === 'best' ? this.best : this.was; }
  keep(t0: number, from = -Infinity, dir = 0) {
    this.n = this.mark = 0; const a = this.now; if (a.t0 !== t0) { a.t0 = t0; a.n = this.was.n = this.best.n = 0; this.was.t0 = this.best.t0 = NaN; return; }
    if (a.n) { this.now = this.was; this.was = a; judge(a, dir); if (!this.best.n || better(a, this.best)) { const b = this.best; b.d.set(a.d.subarray(0, a.n * K)); b.n = a.n; b.t0 = t0; b.tube = a.tube; b.far = a.far; } } /* nothing ridden since: the line before stays */
    const b = this.now, w = this.was; b.t0 = t0; b.n = 0; if (from > t0) { while (b.n < w.n && t0 + w.d[b.n * K] < from) b.n++; b.d.set(w.d.subarray(0, b.n * K)); }
  }
  push(t: number, p: ArrayLike<number>, up: boolean, tube = false) { const a = this.now, s = t - a.t0; if (!(s >= 0) || a.n === ROOM || a.n && s - a.d[(a.n - 1) * K] < EVERY - 1e-3) return; const o = a.n++ * K; a.d[o] = s; a.d[o + 1] = p[0]; a.d[o + 2] = p[1]; a.d[o + 3] = p[2]; a.d[o + 4] = up ? tube ? 2 : 1 : 0; }
  // Where he was at t on the line that is shown, or null: before its start, after its end.
  at(t: number, o = {} as Spot) { const { d, n, t0 } = this.line, s = t - t0; if (!n || !(s >= d[0] - EVERY) || s > d[(n - 1) * K]) return null; let a = 0, b = n - 1; while (b - a > 1) { const m = a + b >> 1; if (d[m * K] <= s) a = m; else b = m; } const i = a * K, j = b * K, f = d[j] > d[i] ? Math.min(1, Math.max(0, (s - d[i]) / (d[j] - d[i]))) : 0; o.x = d[i + 1] + (d[j + 1] - d[i + 1]) * f; o.y = d[i + 2] + (d[j + 2] - d[i + 2]) * f; o.z = d[i + 3] + (d[j + 3] - d[i + 3]) * f; o.up = d[i + 4] > 0 && d[j + 4] > 0; return o; }
  // As the wave carries it: each point stands on the face where he crossed it, not over the ground, where the water by now is flat. Its height is that of the water there now; how high he was only says which sheet of it, under the lip or on top.
  place(t: number, field: Water, pace: number, p: ArrayLike<number> | null = null, L = 1.9) {
    this.n = this.mark = 0; if (this.show === 'off' || !this.line.n) return; const { P, C, A, q } = this, t0 = this.line.t0, first = Math.ceil((t - BACK - t0) / EVERY); let n = 0; // at fixed times of that ride, so that the points do not slide along the line
    for (let i = 0; i < N; i++) { const s = t0 + (first + i) * EVERY, u = s - t; if (u > AHEAD) break; if (!this.at(s, q) || !q.up) { if (n) break; continue; } P[n * 3] = q.x - pace * u; P[n * 3 + 1] = q.y + 1; P[n * 3 + 2] = q.z; A[n++] = u < 0 ? 0.45 * (1 + u / BACK) : Math.min(1, 2 * (1 - u / AHEAD)); }
    const here = this.at(t, q) && q.up; if (n < 2) return; if (here) { P[n * 3] = q.x; P[n * 3 + 1] = q.y + 1; P[n * 3 + 2] = q.z; } field.contactMany(P, t, C, here ? n + 1 : n, 0);
    const D = this.data; for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), y = C[i * S], tx = P[b * 3] - P[a * 3], ty = C[b * S] - C[a * S], tz = P[b * 3 + 2] - P[a * 3 + 2], nx = C[i * S + CONTACT.nx], ny = C[i * S + CONTACT.ny], nz = C[i * S + CONTACT.nz]; let sx = ty * nz - tz * ny, sy = tz * nx - tx * nz, sz = tx * ny - ty * nx; const l = Math.hypot(sx, sy, sz) || 1; sx /= l; sy /= l; sz /= l; corner(D, i * 2, P[i * 3], y, P[i * 3 + 2], sx, sy, sz, -1, A[i], tx, ty, tz); corner(D, i * 2 + 1, P[i * 3], y, P[i * 3 + 2], sx, sy, sz, 1, A[i], tx, ty, tz); }
    this.n = n; if (this.of) { for (let k = 0; k < n * 2; k++) D[k * V + 7] *= 0.45; return; } if (!here) return; const o = n * S, y = C[o], nx = C[o + CONTACT.nx], ny = C[o + CONTACT.ny], nz = C[o + CONTACT.nz], d = p ? Math.hypot(p[0] - q.x, p[2] - q.z) : 9; this.mark = Math.min(1, Math.max(0, (d - 0.5) / 1)); if (!this.mark) return; // he is where he was: one board is enough
    // The board, flat on the water, pointing where he went over the ground: the line itself is carried by the wave and runs another way
    const mx = q.x, mz = q.z; let hx = 1, hz = 0; if (this.at(t + EVERY, q) || this.at(t, q)) { hx = q.x; hz = q.z; } if (this.at(t - EVERY, q) || this.at(t, q)) { hx -= q.x; hz -= q.z; } if (!hx && !hz) hx = 1; const m = hx * nx + hz * nz; let ax = hx - m * nx, ay = -m * ny, az = hz - m * nz; const l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l; const bx = ay * nz - az * ny, by = az * nx - ax * nz, bz = ax * ny - ay * nx, half = 0.14 * L;
    for (let i = 0; i <= ROUND; i++) { const w = i / ROUND * 2 * Math.PI, c = Math.cos(w), e = Math.sin(w), u = Math.sign(c) * Math.abs(c) ** 0.9 * L / 2, v = Math.sign(e) * Math.abs(e) ** 1.15 * half * (1 - 0.12 * c), h = Math.hypot(c * half, e * L / 2) || 1, U = c * half / h, W = e * L / 2 / h, X = mx + ax * u + bx * v, Y = y + ay * u + by * v, Z = mz + az * u + bz * v, k = (N + i) * 2; corner(D, k, X, Y, Z, ax * U + bx * W, ay * U + by * W, az * U + bz * W, -1, 1, bx * U - ax * W, by * U - ay * W, bz * U - az * W); corner(D, k + 1, X, Y, Z, ax * U + bx * W, ay * U + by * W, az * U + bz * W, 1, 1, bx * U - ax * W, by * U - ay * W, bz * U - az * W); }
  }
  hide() { this.n = this.mark = 0; }
  // Its program is made beside the page and used once before there is a line, so that the first one does not wait for it, as in effects.js.
  build(e: Gpu) {
    const gl = e.gl, G: Made = this.gl = { vao: gl.createVertexArray(), b: gl.createBuffer() }; gl.bindVertexArray(G.vao); gl.bindBuffer(gl.ARRAY_BUFFER, G.b); gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, i < 2 ? 4 : 3, gl.FLOAT, false, 4 * V, 16 * i); } gl.bindVertexArray(null);
    if (!this.of) inTurn(e as BootGpu, async () => { if (this.gl !== G) return; const Q = e.program(VS, FS, []); await later(e as BootGpu, [[Q, () => { gl.bindVertexArray(G.vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }, { blend: 'over', depth: false }]]); if (this.gl === G) G.Q = Q; else gl.deleteProgram(Q.p); }, undefined, 'program: the ride before');
  }
  frame(e: Gpu & { under: boolean }, t: number, cam: Camera, vp: Float32Array) { // engine.extras calls this
    if (!this.gl) this.build(e); const gl = e.gl, G = this.gl!; if (this.of) G.Q = this.of.gl?.Q; if (this.n < 2 || e.under || !G.Q) return; const u = G.Q.u, E = cam.eye; gl.useProgram(G.Q.p); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3f(u.uEye, E[0], E[1], E[2]); const c = this.show === 'best' ? GOLD : PALE; gl.uniform3f(u.uInk, c[0], c[1], c[2]);
    gl.uniform1f(u.uPx, 2 * Math.tan(cam.fov * Math.PI / 360) / ((e.shown?.[1] ?? e.canvas.clientHeight) || 800)); // metres of a CSS pixel, one metre away
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.bindVertexArray(G.vao); gl.bindBuffer(gl.ARRAY_BUFFER, G.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data);
    gl.uniform3f(u.uK, 0.04, 0.6, 0.8); gl.drawArrays(gl.TRIANGLE_STRIP, 0, this.n * 2); if (this.mark) { gl.uniform3f(u.uK, 0.03, 0.95 * this.mark, 1.1); gl.drawArrays(gl.TRIANGLE_STRIP, N * 2, (ROUND + 1) * 2); } gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }
  dispose(e: Gpu) { const G = this.gl, gl = e.gl; if (!G) return; gl.deleteVertexArray(G.vao); gl.deleteBuffer(G.b); if (G.Q && !this.of) gl.deleteProgram(G.Q.p); this.gl = null; }
}
const PALE = [0.97, 0.98, 0.95], GOLD = [1, 0.85, 0.5];
function corner(D: Float32Array, k: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, side: number, a: number, tx: number, ty: number, tz: number) { // place, which side; the way across, how strong; the way along
  k *= V; D[k] = x; D[k + 1] = y; D[k + 2] = z; D[k + 3] = side; D[k + 4] = sx; D[k + 5] = sy; D[k + 6] = sz; D[k + 7] = a; D[k + 8] = tx; D[k + 9] = ty; D[k + 10] = tz; }
// What a ride was: seconds in the tube, and how far along the wave (over the water where there is none).
function judge(a: Line, dir: number) { const d = a.d; let tube = 0, from = NaN, last = 0, way = 0, x = 0; for (let i = 0; i < a.n; i++) { const o = i * K; if (!d[o + 4]) continue; if (d[o + 4] === 2) tube += EVERY; if (from !== from) from = d[o + 3]; else way += Math.hypot(d[o + 1] - x, d[o + 3] - last); x = d[o + 1]; last = d[o + 3]; } a.tube = tube > TUBE - 1e-6 ? tube : 0; a.far = dir ? Math.max(0, dir * (last - from)) || 0 : way; }
const better = (a: Line, b: Line) => a.tube || b.tube ? a.tube > b.tube + 1e-6 : a.far > b.far; // the tube before everything else, as on the card
const VS = `#version 300 es
precision highp float;layout(location=0)in vec4 aP;layout(location=1)in vec4 aS;layout(location=2)in vec3 aT;uniform mat4 uVP;uniform vec3 uEye;uniform float uPx;uniform vec3 uK;out vec2 vQ;out float vR;
void main(){vec3 e=uEye-aP.xyz;float d=length(e),low=max(.12,abs(dot(aS.xyz,normalize(cross(aT,e)+vec3(0,1e-6,0))))),px=uPx*d/low,r=max(uK.x,uK.z*px),w=r+1.2*px;vR=r/w;vQ=vec2(aP.w,aS.w);vec3 p=aP.xyz+aS.xyz*aP.w*w;gl_Position=uVP*vec4(p+e/d*min(d*.3,.3+.04*d)+vec3(0,.03,0),1);}`; // drawn nearer than it is: the drawn water is a net of flat pieces with bumps on it, and seen flat they would cut it into dots
const FS = `#version 300 es
precision highp float;in vec2 vQ;in float vR;uniform vec3 uInk;uniform vec3 uK;out vec4 o;
void main(){float y=abs(vQ.x),s=max(fwidth(y),1e-4),k=1.-smoothstep(vR-s,vR+s*.5,y),rim=.4*(1.-smoothstep(vR,1.,y)),a=max(k,rim)*vQ.y*uK.y;if(a<.004)discard;o=vec4(mix(vec3(.02,.07,.10),uInk,k)*a,a);}`; // uK: least half width in m, how strong, least half width in CSS pixels, however flat it is seen. A dark rim: in the sun a pale line alone is lost
