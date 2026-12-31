// The wind, made visible for who rides with a hand wing: thin streaks that drift past with the true wind where he is, as spindrift does to a slow shutter. They go where it goes and as fast, and are as long as the way it makes in LONG seconds.
// Everything but the way of the wind is done in the vertex shader: a streak has a place in a box that goes with the picture, and lives there for a few seconds before it turns up elsewhere. So it costs the script nothing and the picture very little.
// No streak knows the air over the waves: all of them have the wind at his height, gusts and all. src/windviz.js has the full flow, for the lab.
import { inTurn, later } from '../boot.js';
export const N = 110, BOX = [44, 6.5, 44], LONG = 0.5, PARTS = 9; // streaks; metres; seconds; points along a streak
import type { BootGpu } from '../boot.js';
import type { Camera, Gpu, Prog } from '../draw.js';
type Engine = Gpu & { under: boolean };
export interface Breeze { asked?: boolean; on: boolean; way: number[]; w: number[]; at: number[]; low: number; t: number; program?: Prog; vao?: WebGLVertexArrayObject }
const VS = `#version 300 es
precision highp float;precision highp int;uniform mat4 uVP;uniform vec3 uMid,uWay,uW,uEye,uSun,uSunCol,uZen,uHor;uniform vec4 uPx;uniform float uT,uLow; // uMid: middle of the box; uWay: how far the wind has gone; uW: the wind, m/s; uPx: half the canvas, pixels to a CSS pixel, focal length; uLow: the water under him
out vec2 vQ;out vec4 vC;out vec3 vS;
float h(int i,int k){uint n=uint(i)*747796405u+uint(k)*2891336453u;n=((n>>((n>>28)+4u))^n)*277803737u;return float((n>>22)^n)/4294967296.;}
const vec3 BOX=vec3(${BOX.map(v => v.toFixed(1))});
void main(){int i=gl_InstanceID;float side=float(gl_VertexID&1)*2.-1.,u=float(gl_VertexID>>1)/${(PARTS - 1).toFixed(1)},life=2.2+2.4*h(i,0),c=uT/life+h(i,1),k=floor(c),a=c-k;int n=int(k)*7;
 vec3 r=vec3(h(i,n+2),h(i,n+3),h(i,n+4));float speed=length(uW),on=smoothstep(1.2,3.5,speed);vec3 dir=uW/max(speed,.01),off=normalize(vec3(-dir.z,0.,dir.x)+1e-5);
 vec3 q=r*BOX+uWay-uMid;q.xz=mod(q.xz,BOX.xz)-.5*BOX.xz;vec2 rim=smoothstep(.5,.36,abs(q.xz)/BOX.xz);vec3 p=vec3(uMid.x+q.x,uLow+.35+BOX.y*r.y*r.y,uMid.z+q.z);
 float back=(1.-u)*speed*${LONG.toFixed(2)}*(.6+.8*r.x),s=dot(p,dir)-back,f=6.28*r.z,e=.35+.65*r.y; // the bends stand in the air that carries them
 vec3 way=vec3(0);float g=s-dot(uWay,dir);p+=-dir*back+vec3(0,1,0)*e*(.16*sin(g*.9+f)+.06*sin(g*2.3+f*3.))+off*.18*sin(g*.7+f*2.);
 vec3 T=normalize(dir+vec3(0,1,0)*e*(.144*cos(g*.9+f)+.138*cos(g*2.3+f*3.))+off*.126*cos(g*.7+f*2.));
 vec4 C=uVP*vec4(p,1.),D=uVP*vec4(p+T*.1,1.);gl_Position=vec4(2,2,2,1);vQ=vec2(0);vC=vec4(0);vS=vec3(0);if(C.w<.4||D.w<.4||on<=0.)return;
 vec2 d=(D.xy/D.w-C.xy/C.w)*uPx.xy;float l=length(d);d=l>1e-4?d/l:vec2(1,0);vec3 V=p-uEye;float far=length(V);V/=far;float wisp=step(.25,h(i,n+6)),size=mix(.014,.05+.09*h(i,n+7)*h(i,n+7),wisp),px=size*uPx.w/C.w,w=max(px,1.1*uPx.z),thin=min(1.,px/w); // three in four are wisps: broad, faint and torn, as smoke is drawn out; the rest are threads, no finer than two pixels: hair-thin and hard they looked like scratches in the picture
 vec3 col=mix(uHor,uZen,.25)*1.0+uSunCol*(.20+1.2*pow(max(dot(V,uSun),0.),6.));
 float A=on*rim.x*rim.y*smoothstep(0.,.18,a)*smoothstep(1.,.72,a)*smoothstep(1.5,4.5,far)*exp(-far/70.)*mix(.5,1.,thin)*(.35+.65*h(i,n+5))*mix(.55,.80,wisp);vS=vec3(g*.11+f,h(i,n+8),wisp);
 vC=vec4(col,A);vQ=vec2(side,u);gl_Position=vec4(C.xy+vec2(-d.y,d.x)*side*(w+.5*uPx.z)/uPx.xy*C.w,C.zw);}`;
const FS = `#version 300 es
precision highp float;in vec2 vQ;in vec4 vC;in vec3 vS;out vec4 o;uniform float uExp;uniform sampler2D uFoam;
vec3 tone(vec3 c){c*=uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
void main(){float q=1.-vQ.x*vQ.x,a=vC.a*q*q*smoothstep(0.,.75,vQ.y)*smoothstep(1.,mix(.9,.7,vS.z),vQ.y);if(vS.z>.5){float n=texture(uFoam,vec2(vS.x,vS.y+vQ.x*.035)).a;a*=clamp((n-.36)*3.4+.5*q-.1,0.,1.);}if(a<.004)discard;o=vec4(tone(vC.rgb)*a,a);}`; // faint at the tail, bright near the head: it says which way
export class Breeze { // an entry of engine.extras
  // For the first ride with the wing, so that it does not stop for the program: src/boot.js
  prepare(e: BootGpu) { if (this.asked || this.program) return; this.asked = true; inTurn(e, async () => { const P = e.program(VS, FS, []); await later(e, [[P, gl => { gl.bindVertexArray(this.vao ||= gl.createVertexArray()); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1); }, { blend: 'over', depth: false }]]); this.program ||= P; }, 'streaks of wind'); }
  constructor() { this.on = false; this.way = [0, 0, 0]; this.w = [0, 0, 0]; this.at = [0, 0, 0]; this.low = 0; this.t = NaN; }
  // Every frame of the game: whether they show, the true wind [m/s] at him, where he is, the water under him, the time of the wave.
  follow(on: boolean, wind: ArrayLike<number>, at: ArrayLike<number>, low: number, t: number) { this.on = on; const dt = t - this.t, go = dt > 0 && dt < 0.5, k = go ? 1 - Math.exp(-dt / 0.25) : 1; this.t = t; for (let i = 0; i < 3; i++) { this.w[i] += (wind[i] - this.w[i]) * k; if (go) this.way[i] += this.w[i] * dt; this.at[i] = at[i]; } this.w[1] = 0; this.way[1] = 0; this.low += (low - this.low) * (go ? 1 - Math.exp(-dt / 0.8) : 1); for (const i of [0, 2]) if (Math.abs(this.way[i]) > 40 * BOX[i]) this.way[i] %= BOX[i]; }
  frame(e: Engine, t: number, cam: Camera, vp: Float32Array) {
    if (!this.on || e.under) return; const gl = e.gl, W = e.canvas.width, H = e.canvas.height, L = e.L, P = this.program ||= e.program(VS, FS, []), u = P.u, f = [cam.target[0] - cam.eye[0], cam.target[2] - cam.eye[2]], l = Math.hypot(...f) || 1, ahead = Math.min(l, 0.3 * BOX[0]);
    gl.useProgram(P.p); gl.bindVertexArray(this.vao ||= gl.createVertexArray()); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3f(u.uMid, cam.eye[0] + f[0] / l * (ahead + 6), 0, cam.eye[2] + f[1] / l * (ahead + 6)); gl.uniform3fv(u.uWay, this.way); gl.uniform3fv(u.uW, this.w); gl.uniform1f(u.uT, t % 3600); gl.uniform1f(u.uLow, this.low);
    gl.uniform4f(u.uPx, W / 2, H / 2, W / ((e.shown?.[0] ?? e.canvas.clientWidth) || W), H / 2 / Math.tan(cam.fov * Math.PI / 360)); gl.uniform3fv(u.uEye, cam.eye); gl.uniform3fv(u.uSun, L.sun); gl.uniform3fv(u.uSunCol, L.sunCol); gl.uniform3fv(u.uZen, L.air.zen); gl.uniform3fv(u.uHor, L.air.hor); gl.uniform1f(u.uExp, e.exposure); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, e.tex.foam); gl.uniform1i(u.uFoam, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 2 * PARTS, N); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }
}
