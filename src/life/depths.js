// What hangs in the water round a diver: drifting specks that show how he moves and how thick the water is, and, where it is stirred up, single bubbles of air that wobble upward. One draw call. No state: each has its place in a box that repeats round the eye.
// For engine.extras. It draws only while the eye is under water (engine.under). Pictures only.
import { TONE } from '../shaders.js'; import { later, inTurn } from '../boot.js';
export const DEPTHS = { high: 900, medium: 650, low: 350 }, BOX = 7; // specks and bubbles; metres from side to side
export const DEPTHS_VS = `#version 300 es
precision highp float;uniform mat4 uVP;uniform vec3 uRight,uUp,uEye;uniform vec4 uD;uniform vec3 uFlow; // time, how stirred up, surface over the eye, height of one pixel at 1 m | how far the water has carried them
out vec2 vQ;out vec4 vC;
vec4 h4(float n){vec4 p=fract(vec4(n)*vec4(.1031,.1030,.0973,.1099));p+=dot(p,p.wzxy+33.33);return fract((p.xxyz+p.yzzw)*p.zywx);}
void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float id=float(gl_InstanceID)+1.;vec4 h=h4(id),g=h4(id+917.3);bool air=g.x<.45;float s=air?.0018+.0085*g.y*g.y*g.y+.02*step(.985,g.w):.0012+.0022*g.y,up=air?.12+14.*s:-.012;
 vec3 b=h.xyz*${BOX}.+uFlow+vec3(.12*sin(uD.x*(.5+g.z)+h.w*6.3),up*uD.x,.12*cos(uD.x*(.4+g.w)+h.x*6.3));if(air){float w=uD.x*(5.+4.*g.z)+h.w*6.3;b.xz+=vec2(sin(w),cos(w*.83))*s*1.6;}
 vec3 r=mod(b-uEye+${BOX / 2},${BOX}.)-${BOX / 2},p=uEye+r;float d=length(r),px=uD.w*d,R=max(s,.75*px),edge=1.-smoothstep(${(BOX * 0.36).toFixed(2)},${(BOX * 0.5).toFixed(2)},d);gl_Position=vec4(2,2,2,1);vQ=c;
 float a=edge*smoothstep(.12,.5,d)*(s*s)/(R*R)*(air?smoothstep(h.w*.9,h.w*.9+.12,uD.y):.55);vC=vec4(a,air?1.:0.,d,R/px);if(a<.004||r.y>uD.z-.05)return;
 float q=air?1.+.22*sin(uD.x*9.+h.w*20.)*step(.004,s):1.;gl_Position=uVP*vec4(p+(uRight*c.x*q+uUp*c.y/q)*R,1);}`; // smaller than a pixel: drawn a pixel wide and thinner
export const DEPTHS_FS = `#version 300 es
precision highp float;in vec2 vQ;in vec4 vC;out vec4 o;uniform vec3 uSun,uSunCol,uZen,uHor,uAbs;uniform float uExp,uMk;
${TONE}
void main(){float r=dot(vQ,vQ);if(r>1.)discard;vec3 w=exp(-(uAbs*.8+uMk*vec3(.75,1.,1.2)*.7)*vC.z),L=(mix(uHor,uZen,.45)*.8+uSunCol*.8*uSun.y)*w;float big=smoothstep(1.5,4.,vC.w);
 float rim=smoothstep(.45,.95,r)*(1.-smoothstep(.95,1.,r)),spot=exp(-18.*dot(vQ-vec2(-.25,.45),vQ-vec2(-.25,.45))),glow=exp(-9.*dot(vQ-vec2(.1,-.55),vQ-vec2(.1,-.55))); // a bubble is a mirror: the bright window above, small, near its top, the edge light, the middle clear
 float a=vC.y>.5?mix(.8*(1.-r),clamp(.16+.55*rim*(.6+.4*vQ.y)+1.2*spot+.28*glow,0.,1.),big):.75*(1.-r);vec3 c=vC.y>.5?L*mix(vec3(.75),vec3(.45)+1.5*spot+.3*rim,big):L*vec3(.62,.66,.52);a*=vC.x;o=vec4(tone(c)*a,a);}`;
export class Depths {
  constructor() { this.on = true; this.plunge = null; this.flow = [0, 0, 0]; this.stir = 0; this.w = { brief: true }; this.t = NaN; this.count = 0; }
  prepare(e) { if (this.P || this.asked) return; this.asked = true; const gl = e.gl; inTurn(e, () => { if (this.P || !this.asked) return; this.P = e.program(DEPTHS_VS, DEPTHS_FS, []); this.vao ||= gl.createVertexArray(); return later(e, [[this.P, () => { gl.bindVertexArray(this.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1); }, { blend: 'over', depth: false }]]); }); } // before the first dive; frame() says what is wrong
  frame(e, t, cam, vp) {
    this.count = 0; this.prepare(e); if (!this.on || !e.under || e.cuts?.has('drift')) { this.t = NaN; return; } const gl = e.gl, P = this.P ||= e.program(DEPTHS_VS, DEPTHS_FS, []), u = P.u, W = e.field.water(cam.eye[0], cam.eye[1], cam.eye[2], t, this.w), dt = t - this.t, jump = !(dt >= 0 && dt < 0.5); this.t = t;
    const want = Math.max(this.plunge?.stir || 0, Math.min(1, 0.06 + 0.45 * (W.turbulence || 0))); if (jump) { this.stir = want; } else { this.stir += (want - this.stir) * (1 - Math.exp(-dt * (want > this.stir ? 5 : 0.7))); const v = [W.u, W.v, W.w]; for (let i = 0; i < 3; i++) this.flow[i] = (this.flow[i] + (Number.isFinite(v[i]) ? Math.max(-6, Math.min(6, v[i])) : 0) * dt) % (BOX * 1000); } // air stays in the water for a second or two after the roller has passed
    const L = e.L, w = e.field.def.water, f = [0, 1, 2].map(i => cam.target[i] - cam.eye[i]), l = Math.hypot(...f), h = Math.hypot(f[0], f[2]) || 1e-6, right = [-f[2] / h, 0, f[0] / h], up = [-f[1] * f[0] / h / l, h / l, -f[1] * f[2] / h / l]; gl.useProgram(P.p); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uRight, right); gl.uniform3fv(u.uUp, up); gl.uniform3fv(u.uEye, cam.eye);
    gl.uniform4f(u.uD, t % 4096, this.stir, Math.max(0, W.depth || 0), 2 * Math.tan(cam.fov * Math.PI / 360) / e.canvas.height); gl.uniform3fv(u.uFlow, this.flow); gl.uniform3fv(u.uSun, L.sun); gl.uniform3fv(u.uSunCol, L.sunCol); gl.uniform3fv(u.uZen, L.zen); gl.uniform3fv(u.uHor, L.hor); gl.uniform3fv(u.uAbs, w.absorb); gl.uniform1f(u.uMk, w.murk); gl.uniform1f(u.uExp, e.exposure);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(this.vao ||= gl.createVertexArray()); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.count = DEPTHS[e.q.name] || DEPTHS.medium); gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND);
  }
  dispose(e) { if (this.P) e.gl.deleteProgram(this.P.p); if (this.vao) e.gl.deleteVertexArray(this.vao); this.P = this.vao = null; this.asked = false; }
}
// Light for a man, a board or a leash drawn while the eye is under water: call once a frame, then pass every view through what it gives back. The thing fades into the colour of the water with distance instead of into the haze of the air, and nothing of it is above a waterline.
export function sunk(e, view, cam) {
  const gl = e.gl, L = e.L, w = e.field.def.water, D = Math.max(0, e.field.water(cam.eye[0], cam.eye[1], cam.eye[2], view.t, SUNK).depth || 0), G = [0.75, 1, 1.2], loss = w.absorb.map((a, i) => a * 0.8 + w.murk * G[i] * 0.7), day = i => (0.8 * (L.hor[i] * 0.55 + L.zen[i] * 0.45) + 0.8 * L.sunCol[i] * L.sun[1]), down = (i, d) => day(i) * Math.exp(-(w.absorb[i] + w.murk * G[i]) * 7.2 * (1 - Math.exp(-d / 6))), f = [0, 1, 2].map(i => cam.target[i] - cam.eye[i]), up = f[1] / (Math.hypot(...f) || 1), M = [0.3, 0.24, 0.17], sea = [0, 1, 2].map(i => (w.scatter[i] * 1.15 + w.deep[i] * 1.5 + w.murk * M[i]) * down(i, D * (1 - 0.6 * Math.max(0, up))) * (0.74 + 0.26 * up)); // the same sums as SEA in under.js
  const k = e.sunk ||= { t: gl.createTexture(), v: new Float32Array(4) }; k.v.set(sea); k.v[3] = 1; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, k.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 1, 1, 0, gl.RGBA, gl.FLOAT, k.v); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.activeTexture(gl.TEXTURE0);
  const sun = [0, 1, 2].map(i => L.sunCol[i] * 0.75 * down(i, 1) / Math.max(1e-6, day(i))), sky = [0, 1, 2].map(i => 0.55 * down(i, 2) + 0.9 * sea[i]), ground = sea.map((v, i) => 2 * v + 0.12 * down(i, 2)), S = [L.sun[0] * 0.75, 0, L.sun[2] * 0.75]; S[1] = Math.sqrt(1 - S[0] * S[0] - S[2] * S[2]); // ground: what the water below throws back up, or a rider seen from below is black. The light comes down steeper than in the air
  const deep = [0, 1, 2].map(i => (w.absorb[i] + w.murk * G[i]) * 1.2), dip = [S[0] / S[1], S[2] / S[1]]; deep.push(1);
  return v => ({ ...v, sun: S, sunCol: sun, sky, ground, air: { ...v.air, open: [1, 1, 1, 1], y: [0, 0], wall: sea, sheet: null, roof: v.air.sheet, deep, dip, env: k.t, haze: loss[1] * 0.85 } });
}
const SUNK = { brief: true };
