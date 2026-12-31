// Fries that leave the cone: a few when it is thrown about, in a hard turn or a landing, and most of them when he comes off. They fly, slowed by the air, and float where the water carries them until it has them. One draw for all, at most MOST of them; nothing at all while none is loose or he is far away.
//   const S = createSpill(gl);  S.step(t, { field, hips, rim, axis, wind, loose, eye })  once a picture;  S.draw(view);  S.dispose()
// wind: the air past him; rim, axis: the middle of the cone's rim and the way it opens, in the world; loose: he is off his board; field: layers(x, z, t) tells the water. fill: how much is left in the cone, 1 to 0. S.out(p, axis, v): one more from there, v its speed in the world; S.gale: a gust on top of the wind, m/s; S.list: those that are out, any may be taken away. They look and do nothing else: nobody is pushed by a fry.
import { add, sub, scale, dot, cross, norm } from '../math.js'; import { AIR, WATER, setAir } from './air.js'; import { clamp, ss, facing, compileLater, paintCode } from './body.js';
import type { Prog } from '../draw.js';
import type { Seen } from './body.js';
export const MOST = 40, BURST = 28, FEW = 12; // at once; in a fall; at once while he rides
const G = 9.81, FALLS = 8.5, FLOATS = 13, GOES = 1.6, SEEN = 120, SMALL = 1.2; // m/s2; m/s, how fast one falls in still air (5 g, 9 mm thick); s on the water; s in which the water takes it; m, farther off there are none; px, shorter ones are not drawn
const HOLDS = { side: 8, up: 2.5, all: 24 }; // m/s2: what the cone can be thrown sideways, along itself, and in all, before the first one leaves
// A sheet of the water, as the field tells of it
interface Sheet { y: number; nx: number; ny: number; nz: number; u: number; v: number; w: number; turbulence?: number; up?: boolean }
export interface Water { layers(x: number, z: number, t: number): Sheet[] }
// One that is out. p, v, d: place, speed and which way it points; s: how it spins; l: half its length; wet: s on the water, under 0 in the air; a: its own beat; at: when the water under it was read last, x, z: where, w: what was there
export interface Fry { p: number[]; v: number[]; d: number[]; s: number[]; l: number; wet: number; a: number; at: number; x?: number; z?: number; w: Sheet | null; by?: object }
interface Now { field: Water; hips: number[]; rim: number[] | null; axis: number[] | null; wind?: number[]; loose?: boolean; eye?: number[] | null; fill?: number }
export interface Spill { list: Fry[]; gale: number[]; warm?: number; readonly loose: number; out(p: number[], axis: number[], v: number[]): void; clear(): void; step(t: number, now: Now): void; draw(view: Seen): void; prepare(): void; dispose(): void }
const quick = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
// How badly the cone is shaken: 0 as long as nothing leaves it. f: what he feels, his acceleration and his weight
export const shaken = (f: number[], axis: number[]) => { const along = dot(f, axis), side = Math.sqrt(Math.max(0, dot(f, f) - along * along)); return Math.max(0, side - HOLDS.side) / 8 + Math.max(0, HOLDS.up - along) / 6 + Math.max(0, Math.hypot(...f) - HOLDS.all) / 14; };
// The water he floats on: of all sheets over that place the one nearest to him that faces up
export const under = (field: Water, p: number[], t: number) => { let best = null as Sheet | null, d = 1e9; for (const l of field.layers(p[0], p[2], t)) if (l.up !== false) { const e = Math.abs(l.y - p[1]); if (e < d) { d = e; best = l; } } return best; };
// Reading the water is most of the work, so only the ASKS longest unread places are read in a picture; in between the water there goes on as it went: with its own speed, and along its slope.
const ASKS = 4;
const read = (L: Fry[], field: Water, t: number) => { for (let n = 0; n < ASKS; n++) { let f = null as Fry | null; for (const g of L) if (!f || g.at < f.at) f = g; if (!f || f.at >= t) return; f.at = t; f.x = f.p[0]; f.z = f.p[2]; f.w = under(field, f.p, t); } };
const level = (f: Fry, t: number) => { const w = f.w!, s = t - f.at; return w.y + w.v * s - (w.nx * (f.p[0] - f.x! - w.u * s) + w.nz * (f.p[2] - f.z! - w.w * s)) / Math.max(0.2, w.ny); };
export function createSpill(gl: WebGL2RenderingContext): Spill {
  const L: Fry[] = [], R = quick(4711), r = () => 2 * R() - 1, data = new Float32Array(MOST * 8); let last = NaN, was = null as number[] | null, v = [0, 0, 0], a = [0, 0, 0], pot = 0, off = true, first = true, D = null as Prog | null, vao = null as WebGLVertexArrayObject | null, ib = null as WebGLBuffer | null, vb = null as WebGLBuffer | null, far = 0;
  const let_ = (rim: number[], axis: number[], speed: number[]) => { if (L.length >= MOST) L.shift(); L.push({ p: add(rim, [0.03 * r(), 0.02 * r(), 0.03 * r()]), v: speed, d: norm(add(axis, [0.5 * r(), 0.5 * r(), 0.5 * r()])), s: [3.1 * r(), 3 * r(), 3 * r()].map(x => 3 * x), l: 0.030 + 0.016 * R(), wet: -1, a: 6.28 * R(), at: -1e9, w: null }); };
  const S: Spill = {
    list: L, gale: [0, 0, 0], out: (p, axis, v) => let_(p, axis, [...v]), get loose() { return L.length; },
    clear() { L.length = 0; was = null; pot = 0; off = true; last = NaN; },
    step(t, { field, hips, rim, axis, wind = [0, 0, 0], loose = false, eye = null, fill = 1 }) {
      const dt = t - last; if (dt === 0) return; const cut = !(dt > 0 && dt < 0.25); last = t; if (cut) { L.length = 0; was = null; pot = 0; } far = eye ? Math.hypot(...sub(eye, hips)) : 0; if (far > SEEN) { L.length = 0; was = null; return; }
      if (was && !cut) { const u = scale(sub(hips, was), 1 / dt); if (first) { v = u; first = false; } if (Math.hypot(...sub(u, v)) > 14) was = null; /* he was put somewhere else */ else { const k = 1 - Math.exp(-dt / 0.07), n = v.map((x, i) => x + (u[i] - x) * k); a = a.map((x, i) => x + ((n[i] - v[i]) / dt - x) * k); v = n; } } else { a = [0, 0, 0]; first = true; S.warm = t + 0.5; }
      if (rim && was && t > S.warm!) {
        if (loose && !off) for (let i = 0; i < Math.round(BURST * clamp(fill, 0, 1)); i++) let_(rim, axis!, [v[0] * (0.55 + 0.5 * R()) + 1.7 * r(), v[1] * 0.4 + 1.2 + 2.4 * R(), v[2] * (0.55 + 0.5 * R()) + 1.7 * r()]);
        if (!loose) { pot = Math.max(0, pot - 0.5 * dt) + Math.min(4, shaken(add(a, [0, G, 0]), axis!)) * 7 * dt; while (pot > 1) { pot -= 0.6 + 0.8 * R(); if (fill > 0 && L.length < FEW) let_(rim, axis!, add(v, add(scale(axis!, 0.8 + 0.8 * R()), [0.5 * r(), 0.4 * r(), 0.5 * r()]))); } }
      }
      off = loose || t < S.warm!; was = [...hips];
      read(L, field, t); for (let i = L.length; i--;) { const f = L[i], w = f.w; let y = w ? level(f, t) : 0;
        if (f.wet < 0) { const e = f.v.map((x, k) => x - wind[k] - v[k] - S.gale[k]), q = Math.hypot(...e) * G / FALLS ** 2; for (let k = 0; k < 3; k++) { f.v[k] += (-e[k] * q / (1 + q * dt) - (k === 1 ? G : 0)) * dt; f.p[k] += f.v[k] * dt; } y = w ? level(f, t) : 0; if (w && f.p[1] < y && f.p[1] > y - 1.5) f.wet = 0; else if (w && f.p[1] < y - 1.5) { L.splice(i, 1); continue; } }
        else { f.wet += dt; if (!w || f.wet > FLOATS + GOES || Math.abs(y - f.p[1]) > 1.2) { L.splice(i, 1); continue; } const k = 1 - Math.exp(-4 * dt), N = [w.nx, w.ny, w.nz], wild = Math.min(1, (w.turbulence || 0) / 2); f.v[0] += (w.u - f.v[0]) * k; f.v[2] += (w.w - f.v[2]) * k; f.p[0] += f.v[0] * dt; f.p[2] += f.v[2] * dt; const bob = 0.0025 - wild * 0.03 * (1 + Math.sin(7 * t + f.a)) - 0.12 * ss(FLOATS, FLOATS + GOES, f.wet); f.p[1] = level(f, t) + bob; f.s = f.s.map((x, j) => x * Math.exp(-3 * dt) + (j === 1 ? (0.25 + 3 * wild) * Math.sin(f.a) * 3 * dt : 0)); f.d = norm(sub(f.d, scale(N, dot(f.d, N) * (1 - Math.exp(-7 * dt))))); }
        const n = Math.hypot(...f.s) * dt; if (n > 1e-6) { const x = norm(f.s), c = Math.cos(n), s = Math.sin(n); f.d = norm(add(add(scale(f.d, c), scale(cross(x, f.d), s)), scale(x, dot(x, f.d) * (1 - c)))); }
      }
    },
    draw(view) {
      if (!gl || !L.length || 0.08 * gl.drawingBufferHeight * Math.hypot(view.vp[1], view.vp[5], view.vp[9]) < 2 * SMALL * far) return; if (!vao) make(); if (!D) return; const { p, u } = D; L.forEach((f, i) => { const o = 8 * i, q = facing(Math.abs(f.d[1]) > 0.98 ? [1, 0, 0] : [0, 1, 0], f.d); data.set([...f.p, f.l, ...q], o); });
      gl.useProgram(p); gl.uniformMatrix4fv(u.uVP, false, view.vp); gl.uniform3fv(u.uEye, view.eye); gl.uniform3fv(u.uSun, view.sun); gl.uniform3fv(u.uSunCol, view.sunCol); gl.uniform3fv(u.uSky, view.sky); gl.uniform3fv(u.uGround, view.ground); gl.uniform1f(u.uExp, view.exposure ?? 0.92); setAir(gl, u, view);
      gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, 8 * L.length); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, L.length); gl.disable(gl.CULL_FACE); gl.bindVertexArray(null);
    },
    prepare() { if (gl && !vao) make(); },
    dispose() { if (vao) gl.deleteVertexArray(vao); if (ib) gl.deleteBuffer(ib); if (vb) gl.deleteBuffer(vb); if (D) gl.deleteProgram(D.p); D = vao = ib = vb = null; L.length = 0; }
  };
  const make = () => { compileLater(gl, ...spillCode()).then(P => { D = P; }, () => {}); vao = gl.createVertexArray(); gl.bindVertexArray(vao); vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, box(), gl.STATIC_DRAW); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, 12 * i); } ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); for (const i of [2, 3]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, 16 * (i - 2)); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null); };
  return S;
}
// A stick from -1 to 1 along y, 1 thick to either side: place and normal of 36 corners
const box = () => { const o: number[] = []; for (let k = 0; k < 3; k++) for (const s of [1, -1]) { const n = [0, 0, 0], u = [0, 0, 0], v = [0, 0, 0]; n[k] = s; u[(k + 1) % 3] = 1; v[(k + 2) % 3] = s; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) o.push(...[0, 1, 2].map(i => n[i] + a * u[i] + b * v[i]), ...n); } return new Float32Array(o); };
const VS = `#version 300 es
precision highp float;layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aAt;layout(location=3) in vec4 aQ;uniform mat4 uVP;uniform vec3 uEye;out vec3 vP,vN,vR;
${WATER}
vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){float w=.0050;vec3 r=aP*vec3(w,aAt.w,w);vR=r*1000.+float(gl_InstanceID)*37.;vP=aAt.xyz+rot(aQ,r);vN=rot(aQ,aN);gl_Position=seen(uVP,vP,uEye,0.);}`;
const FS = `#version 300 es
precision highp float;in vec3 vP,vN,vR;uniform vec3 uEye,uSun,uSunCol,uSky,uGround;uniform float uExp;out vec4 o;
float h3(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
${AIR}
void main(){vec3 N=normalize(vN),SC=uSunCol,SK=uSky,GR=uGround;light(vP,SC,SK,GR);vec3 c=mix(#f0a01a,#ffd04c,noise(vR*.16));c=mix(c,#b8701a,smoothstep(.62,.85,noise(vR*.09+3.))*.4);float nl=clamp((dot(N,uSun)+.25)/1.25,0.,1.);c*=SC*nl+mix(GR,SK,.5+.5*N.y);c=far(c,vP,uEye)*uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);}`;
export const spillCode = (): [string, string] => [VS, paintCode(FS)];
