// The spray: drops off the rail and the splash of a fall, in proportion to the loads of the ride. Pictures only: nothing here is read by the ride or by the ocean. Shadow and track of the board are in marks.js.
import { later, inTurn } from '../boot.js';
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const DROPS = 420, D = 10; // drop: x y z u v w age life size alpha
export class Effects {
  constructor() { this.drops = new Float32Array(DROPS * D); this.draw = new Float32Array(DROPS * 5); this.reset(); }
  reset() { this.next = 0; this.owed = 0; this.live = 0; this.seed = 1; for (let i = 0; i < DROPS; i++) this.drops[i * D + 7] = 0; }
  rand() { this.seed = this.seed * 16807 % 2147483647; return this.seed / 2147483647; } // its own numbers, so a replay looks the same
  drop(x, y, z, u, v, w, size, life, alpha) { const d = this.drops, o = this.next * D; this.next = (this.next + 1) % DROPS; d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = u; d[o + 4] = v; d[o + 5] = w; d[o + 6] = 0; d[o + 7] = life; d[o + 8] = size; d[o + 9] = alpha; }
  splash(x, y, z, power) { const n = Math.min(150, 40 + 14 * power); for (let i = 0; i < n; i++) { const a = this.rand() * 6.283, r = this.rand(), s = (0.8 + 0.35 * power) * r; this.drop(x + 0.5 * r * Math.cos(a), y, z + 0.5 * r * Math.sin(a), s * Math.cos(a), (1.2 + 0.5 * power) * this.rand(), s * Math.sin(a), 0.05 + 0.13 * this.rand(), 0.5 + 0.8 * this.rand(), 0.55); } }
  // s: { p, nose, right, up (axes of the board), v (its velocity), water: { u, v, w }, load, lean, height above the water, speed, riding, wind }
  update(dt, t, s) {
    if (!(dt > 0)) return; const near = 1 - smooth(0.12, 0.5, s.height), hard = smooth(0.2, 1.4, s.load);
    // Spray off the rail that is in the water.
    if (s.riding && near > 0.05 && s.speed > 2) { this.owed += dt * near * Math.min(260, 8 * s.speed * hard * hard * 2.6 + 0.35 * s.speed * s.speed * 0.1); const side = Math.abs(s.lean) > 0.06 ? Math.sign(s.lean) : 0; while (this.owed > 1) { this.owed--; const e = side || (this.rand() < 0.5 ? 1 : -1), b = -0.7 + 0.9 * this.rand(), r = this.rand(), out = -e * (0.5 + 2.6 * hard * r), up = (0.5 + 2.6 * hard) * (0.35 + 0.65 * this.rand()), c = 0.62; this.drop(s.p[0] + s.nose[0] * b + s.right[0] * e * 0.24, s.p[1] + s.nose[1] * b + s.right[1] * e * 0.24, s.p[2] + s.nose[2] * b + s.right[2] * e * 0.24, s.v[0] * c + s.water.u * (1 - c) + s.right[0] * out, s.v[1] * c + up, s.v[2] * c + s.water.w * (1 - c) + s.right[2] * out, 0.02 + 0.07 * r * (0.5 + hard), 0.35 + 0.55 * this.rand() * (0.5 + hard), 0.34 + 0.3 * hard); } }
    const d = this.drops, w = s.wind, drag = Math.exp(-dt * 1.6); let m = 0; for (let i = 0; i < DROPS; i++) { const o = i * D; if (!(d[o + 7] > 0)) continue; d[o + 6] += dt; if (d[o + 6] >= d[o + 7]) { d[o + 7] = 0; continue; } d[o + 3] = w[0] + (d[o + 3] - w[0]) * drag; d[o + 4] = d[o + 4] * drag - 9.81 * dt * 0.85; d[o + 5] = w[2] + (d[o + 5] - w[2]) * drag; d[o] += d[o + 3] * dt; d[o + 1] += d[o + 4] * dt; d[o + 2] += d[o + 5] * dt; const a = d[o + 6] / d[o + 7], e = m++ * 5; this.draw[e] = d[o]; this.draw[e + 1] = d[o + 1]; this.draw[e + 2] = d[o + 2]; this.draw[e + 3] = d[o + 8] * (1 + 2.6 * a); this.draw[e + 4] = d[o + 9] * (1 - a) * Math.min(1, a * 12); } this.live = m;
  }
  build(e) {
    const gl = e.gl, G = this.gl = {};
    G.vao = gl.createVertexArray(); G.b = gl.createBuffer(); gl.bindVertexArray(G.vao); gl.bindBuffer(gl.ARRAY_BUFFER, G.b); gl.bufferData(gl.ARRAY_BUFFER, this.draw.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0); gl.vertexAttribDivisor(0, 1); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16); gl.vertexAttribDivisor(1, 1); gl.bindVertexArray(null);
    inTurn(e, () => { if (this.gl === G && !G.Q) return later(e, [[G.Q = e.program(DROP_VS, DROP_FS, []), () => { gl.bindVertexArray(G.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1); }, { blend: 'over', depth: false }]]); }); // used once before there is any spray, as in splash.js
  }
  light(e, P) { const gl = e.gl, L = e.L, u = P.u; gl.useProgram(P.p); gl.uniform3fv(u.uSunCol, L.sunCol); gl.uniform3fv(u.uZen, L.air.zen); gl.uniform3fv(u.uHor, L.air.hor); gl.uniform1f(u.uExp, e.exposure); return u; }
  frame(e, t, cam, vp) {
    if (!this.gl) this.build(e); const gl = e.gl, G = this.gl; if (!this.live || e.under || e.cuts?.has('splash')) return; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); { const u = this.light(e, G.Q ||= e.program(DROP_VS, DROP_FS, [])); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform2f(u.uPx, e.canvas.height / e.canvas.width, 1 / Math.tan(cam.fov * Math.PI / 360)); gl.bindVertexArray(G.vao); gl.bindBuffer(gl.ARRAY_BUFFER, G.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.draw, 0, this.live * 5); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.live); } gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }
  dispose(e) { const G = this.gl, gl = e.gl; if (!G) return; gl.deleteVertexArray(G.vao); gl.deleteBuffer(G.b); if (G.Q) gl.deleteProgram(G.Q.p); this.gl = null; }
}
const TONE = `uniform vec3 uSunCol,uZen,uHor;uniform float uExp;out vec4 o;vec3 tone(vec3 c){c*=uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}`;
const DROP_VS = `#version 300 es
precision highp float;layout(location=0)in vec4 aP;layout(location=1)in float aA;uniform mat4 uVP;uniform vec2 uPx;out vec2 vQ;out float vA;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vQ=c;vA=aA;vec4 p=uVP*vec4(aP.xyz,1);p.xy+=c*aP.w*vec2(uPx.x,1.)*uPx.y;gl_Position=p;}`;
const DROP_FS = `#version 300 es
precision highp float;in vec2 vQ;in float vA;${TONE}void main(){float r=dot(vQ,vQ);if(r>1.)discard;float a=vA*(1.-r)*(1.-r);vec3 c=mix(uHor,uZen,.35)*.8+uSunCol*(.45+.2*vQ.y);o=vec4(tone(c)*a,a);}`;
