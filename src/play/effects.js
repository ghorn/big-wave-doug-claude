// The spray: drops off the rail and the splash of a fall, in proportion to the loads of the ride. Pictures only: nothing here is read by the ride or by the ocean. Shadow and track of the board are in marks.js.
import { later, inTurn } from '../boot.js';
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const DROPS = 420, D = 11, V = 9; // drop: x y z u v w age life size alpha mist; what is drawn: x y z size, u v w seen from the board, alpha, mist
export class Effects {
  constructor() { this.drops = new Float32Array(DROPS * D); this.draw = new Float32Array(DROPS * V); this.reset(); }
  reset() { this.next = 0; this.owed = 0; this.live = 0; this.seed = 1; this.turn = 0; this.age = 0; this.was = null; for (let i = 0; i < DROPS; i++) this.drops[i * D + 7] = 0; }
  rand() { this.seed = this.seed * 16807 % 2147483647; return this.seed / 2147483647; } // its own numbers, so a replay looks the same
  drop(x, y, z, u, v, w, size, life, alpha, mist = 1) { const d = this.drops, o = this.next * D; this.next = (this.next + 1) % DROPS; d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = u; d[o + 4] = v; d[o + 5] = w; d[o + 6] = 0; d[o + 7] = life; d[o + 8] = size; d[o + 9] = alpha; d[o + 10] = mist; }
  splash(x, y, z, power) { const n = Math.min(150, 40 + 14 * power); for (let i = 0; i < n; i++) { const a = this.rand() * 6.283, r = this.rand(), s = (0.8 + 0.35 * power) * r; this.drop(x + 0.5 * r * Math.cos(a), y, z + 0.5 * r * Math.sin(a), s * Math.cos(a), (1.2 + 0.5 * power) * this.rand(), s * Math.sin(a), 0.05 + 0.13 * this.rand(), 0.5 + 0.8 * this.rand(), 0.55); } }
  // s: { p, nose, right, up (axes of the board), v (its velocity), water: { u, v, w }, load, lean, height above the water, speed, riding, wind }
  update(dt, t, s) {
    if (!(dt > 0)) return; const near = 1 - smooth(0.12, 0.5, s.height), hard = smooth(0.2, 1.4, s.load);
    // How hard he turns: speed through the water times the rate the nose swings round, in g, + to his right. That push is what throws the water.
    const N = s.nose, W = this.was, X = s.right, Y = s.up; if (W && dt < 0.1) { const k = ((N[0] - W[0]) * X[0] + (N[1] - W[1]) * X[1] + (N[2] - W[2]) * X[2]) / dt * s.speed / 9.81; this.turn += (clamp(k, -3, 3) - this.turn) * (1 - Math.exp(-dt / 0.09)); } this.was = W || [0, 0, 0]; for (let i = 0; i < 3; i++) this.was[i] = N[i];
    const T = Math.abs(this.turn), fan = smooth(0.12, 0.9, T) * smooth(2.5, 7, s.speed), fast = smooth(9, 16, s.speed); // fast: at the pace of a big wave the hull throws the water out to both sides, straight on too
    // Off the rail that is in the water: a little all the time, and in a turn a fan thrown to the outside, in strands, highest at the tail.
    if (s.riding && near > 0.05 && s.speed > 2) { this.owed += dt * near * Math.min(700, 5 * s.speed * hard * hard + 700 * fan + 460 * fast * (0.4 + 0.6 * hard)); const side = T > 0.08 ? Math.sign(this.turn) : Math.abs(s.lean) > 0.06 ? Math.sign(s.lean) : 0, g = this.age = (this.age + dt) % 600; while (this.owed > 1) { this.owed--;
      const e = side || (this.rand() < 0.5 ? 1 : -1), r = this.rand(), strand = Math.floor(9 * this.rand()), q = (strand + 0.5 * this.rand()) / 9, b = 0.15 - 0.95 * q, pulse = 0.72 + 0.28 * Math.sin(strand * 2.4 + g * (9 + strand)), mist = this.rand() < 0.16 + 0.34 * fast ? 1 : 0, back = this.rand() * dt, push = Math.min(5.5, 0.34 * s.speed) * Math.max(fan, 0.55 * fast) * pulse, out = -e * (0.35 + 0.5 * hard * r + push * (0.55 + 0.45 * r) * (mist ? 0.7 : 1)), up = (0.4 + 0.7 * hard) * (0.4 + 0.6 * this.rand()) + push * (0.35 + 0.55 * q) * (0.75 + 0.25 * r), c = 0.5 - 0.15 * q;
      const u = s.v[0] * c + s.water.u * (1 - c) + X[0] * out + Y[0] * up, w = s.v[2] * c + s.water.w * (1 - c) + X[2] * out + Y[2] * up; // back: when in this frame it left, or each frame would draw a row of its own
      this.drop(s.p[0] + N[0] * b + X[0] * e * 0.2 + (u - s.v[0]) * back, s.p[1] + N[1] * b + X[1] * e * 0.2, s.p[2] + N[2] * b + X[2] * e * 0.2 + (w - s.v[2]) * back, u, s.v[1] * c + (s.water.v || 0) * (1 - c) + X[1] * out + Y[1] * up, w, mist ? 0.06 + 0.08 * r : 0.008 + 0.018 * r * r, (0.3 + 0.35 * this.rand()) * (0.7 + 0.8 * fan), mist ? 0.16 + 0.2 * Math.max(fan, 1.3 * fast) : 0.95, mist); } }
    const d = this.drops, w = s.wind, drag = Math.exp(-dt * 1.6); let m = 0; for (let i = 0; i < DROPS; i++) { const o = i * D; if (!(d[o + 7] > 0)) continue; d[o + 6] += dt; if (d[o + 6] >= d[o + 7]) { d[o + 7] = 0; continue; } d[o + 3] = w[0] + (d[o + 3] - w[0]) * drag; d[o + 4] = d[o + 4] * drag - 9.81 * dt * 0.85; d[o + 5] = w[2] + (d[o + 5] - w[2]) * drag; d[o] += d[o + 3] * dt; d[o + 1] += d[o + 4] * dt; d[o + 2] += d[o + 5] * dt; const a = d[o + 6] / d[o + 7], e = m++ * V, f = d[o + 10]; this.draw[e] = d[o]; this.draw[e + 1] = d[o + 1]; this.draw[e + 2] = d[o + 2]; this.draw[e + 3] = d[o + 8] * (1 + 2.6 * a * f); for (let k = 0; k < 3; k++) this.draw[e + 4 + k] = d[o + 3 + k] - s.v[k]; this.draw[e + 7] = d[o + 9] * (f ? 1 - a : 1 - a * a) * Math.min(1, a * 12); this.draw[e + 8] = f; } this.live = m;
  }
  build(e) {
    const gl = e.gl, G = this.gl = {};
    G.vao = gl.createVertexArray(); G.b = gl.createBuffer(); gl.bindVertexArray(G.vao); gl.bindBuffer(gl.ARRAY_BUFFER, G.b); gl.bufferData(gl.ARRAY_BUFFER, this.draw.byteLength, gl.DYNAMIC_DRAW); [[4, 0], [3, 16], [2, 28]].forEach(([n, at], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 4 * V, at); gl.vertexAttribDivisor(i, 1); }); gl.bindVertexArray(null);
    inTurn(e, () => { if (this.gl === G && !G.Q) return later(e, [[G.Q = e.program(DROP_VS, DROP_FS, []), () => { gl.bindVertexArray(G.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1); }, { blend: 'over', depth: false }]]); }); // used once before there is any spray, as in splash.js
  }
  light(e, P) { const gl = e.gl, L = e.lit, u = P.u; gl.useProgram(P.p); gl.uniform3fv(u.uSunCol, L.sunCol); gl.uniform3fv(u.uZen, L.air.zen); gl.uniform3fv(u.uHor, L.air.hor); gl.uniform1f(u.uExp, e.exposure); return u; }
  frame(e, t, cam, vp) {
    if (!this.gl) this.build(e); const gl = e.gl, G = this.gl; if (!this.live || e.under || e.cuts?.has('splash')) return; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); { const u = this.light(e, G.Q ||= e.program(DROP_VS, DROP_FS, [])); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform2f(u.uPx, e.canvas.height / e.canvas.width, 1 / Math.tan(cam.fov * Math.PI / 360)); gl.bindVertexArray(G.vao); gl.bindBuffer(gl.ARRAY_BUFFER, G.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.draw, 0, this.live * V); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.live); } gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }
  dispose(e) { const G = this.gl, gl = e.gl; if (!G) return; gl.deleteVertexArray(G.vao); gl.deleteBuffer(G.b); if (G.Q) gl.deleteProgram(G.Q.p); this.gl = null; }
}
const TONE = `uniform vec3 uSunCol,uZen,uHor;uniform float uExp;out vec4 o;vec3 tone(vec3 c){c*=uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}`;
const DROP_VS = `#version 300 es
precision highp float;layout(location=0)in vec4 aP;layout(location=1)in vec3 aV;layout(location=2)in vec2 aA;uniform mat4 uVP;uniform vec2 uPx;out vec3 vQ;out float vA;
void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec4 p=uVP*vec4(aP.xyz,1),q=uVP*vec4(aV,0);vec2 v=(q.xy-p.xy/max(p.w,.1)*q.w)/(vec2(uPx.x,1.)*uPx.y);float l=length(v),r=max(aP.w,.0011*p.w),far=aP.w/r,s=1.+(1.-aA.y)*min(.016*l/r,7.); // clear drops are drawn as long as they fly in a shutter's time, seen from the board
 v=l>.01?v/l:vec2(0,1);vQ=vec3(c,aA.y);vA=aA.x*far*mix(1.,1./sqrt(s),1.-aA.y);c=vec2(c.x*v.y+c.y*v.x*s,-c.x*v.x+c.y*v.y*s);p.xy+=c*r*vec2(uPx.x,1.)*uPx.y;gl_Position=p;}`;
const DROP_FS = `#version 300 es
precision highp float;in vec3 vQ;in float vA;${TONE}void main(){float r=dot(vQ.xy,vQ.xy);if(r>1.)discard;float a=vA*(1.-r)*mix(1.,1.-r,vQ.z);vec3 c=mix(uHor,uZen,.35)*.8+uSunCol*(.45+.2*vQ.y);o=vec4(tone(c)*a,a);}`;
