// Solid things of the craft pages: a hull, a mast, a paddle, a screw. Patches of points become triangles with smooth normals; one shader draws them in the same light, haze and wet edge as everything else on the water (air.js).
//   const s = new Solid(); s.patch(rows, { c: '#e8e4d8' }); s.tube([[0, 0, 0], [0, 1, 0]], 0.02, { c: '#222' }); const m = createMesh(gl, s); m.draw(view, { p, q, parts: [{ p, q }] })
// c: '#rrggbb', or a function of the point and its place in the patch. rough: 0 a mirror, 1 chalk. coat: 1 for lacquer and gelcoat. part: 0 stands still, 1 and up move by parts[part - 1] in the space of the thing. art: a place on it to paint (paint.js); c then gives the place in the painting
import { sub, cross, norm, add, scale } from '../math.js'; import { AIR, WATER, setAir } from '../play/air.js'; import { compile } from '../play/body.js'; import { artCode, words } from './paint.js';
import type { View } from '../play/air.js';
export type Colour = string | ((p: number[], i: number, j: number) => string | number[]);
export interface Coat { c?: Colour; rough?: number; coat?: number; part?: number; art?: number }
export interface Placed { p: number[]; q: number[]; parts?: { p?: number[]; q?: number[] }[]; print?: WebGLTexture | null }
export interface Solid { v: number[]; i: number[] }
export const PARTS = 6, STRIDE = 12; const lin: Record<string, number[]> = {}, rgb = (h: string) => lin[h] ||= [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
export class Solid {
  constructor() { this.v = []; this.i = []; }
  // rows of points, all of the same length. loop: the last point of a row joins the first; ends: the first and the last row are closed with a flat lid
  patch(rows: number[][][], { c = '#888888', rough = 0.5, coat = 0, part = 0, art = 0, loop = false, ends = false }: Coat & { loop?: boolean; ends?: boolean } = {}) {
    const n = rows[0].length, m = rows.length, N = rows.map(r => r.map(() => [0, 0, 0])), base = this.v.length / STRIDE, face = (a: number[], b: number[], d: number[]) => { const P = ([i, j]: number[]) => rows[i][j], f = cross(sub(P(b), P(a)), sub(P(d), P(a))); for (const [i, j] of [a, b, d]) for (let k = 0; k < 3; k++) N[i][j][k] += f[k]; if (f[0] || f[1] || f[2]) this.i.push(...[a, b, d].map(([i, j]) => base + i * n + j)); };
    for (let i = 0; i + 1 < m; i++) for (let j = 0; j < (loop ? n : n - 1); j++) { const k = (j + 1) % n; face([i, j], [i + 1, j], [i, k]); face([i, k], [i + 1, j], [i + 1, k]); }
    rows.forEach((r, i) => r.forEach((p, j) => this.put(p, norm(N[i][j]), typeof c === 'function' ? c(p, i / (m - 1), j / (n - 1)) : c, rough, coat, part, art)));
    if (ends) for (const i of [0, m - 1]) this.lid(rows[i], { c, rough, coat, part, art }); return this;
  }
  put(p: number[], n: number[], c: string | number[], rough: number, coat: number, part: number, art = 0) { const at = typeof c !== 'string'; this.v.push(...p, ...n, ...at ? c : rgb(c), at ? -rough : rough, at ? art + Math.min(coat, 0.9) * 0.5 : coat, part); }
  lid(ring: number[][], { c = '#888888', rough = 0.5, coat = 0, part = 0, art = 0 }: Coat = {}) { const n = ring.length, mid = scale(ring.reduce((a, p) => add(a, p), [0, 0, 0]), 1 / n), base = this.v.length / STRIDE; let N = [0, 0, 0]; for (let j = 0; j < n; j++) N = add(N, cross(sub(ring[j], mid), sub(ring[(j + 1) % n], mid))); N = norm(N); [mid, ...ring].forEach(p => this.put(p, N, typeof c === 'function' ? c(p, 0, 0) : c, rough, coat, part, art)); for (let j = 0; j < n; j++) this.i.push(base, base + 1 + j, base + 1 + (j + 1) % n); return this; }
  // Round (or flat, with wide) along a line. r: a number, or one for each point
  tube(line: number[][], r: number | number[], { sides = 10, wide = 1, ends = true, ...o }: Coat & { sides?: number; wide?: number; ends?: boolean } = {}) { let u: number[] | null = null; const rows = line.map((p, i) => { const d = norm(sub(line[Math.min(i + 1, line.length - 1)], line[Math.max(0, i - 1)])), h = u ? sub(u, scale(d, u[0] * d[0] + u[1] * d[1] + u[2] * d[2])) : cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]); u = norm(h); const w = cross(d, u!), q = Array.isArray(r) ? r[i] : r; return Array.from({ length: sides }, (_, k) => { const a = k / sides * 2 * Math.PI; return add(p, add(scale(u!, q * wide * Math.cos(a)), scale(w, q * Math.sin(a)))); }); }); return this.patch(rows, { loop: true, ends, ...o }); }
  // Turned about the x axis through (0, y, z): [x, radius] from one end to the other
  turned(line: number[][], [y, z]: number[], { sides = 14, ...o }: Coat & { sides?: number; ends?: boolean } = {}) { return this.patch(line.map(([x, r]) => Array.from({ length: sides }, (_, k) => { const a = k / sides * 2 * Math.PI; return [x, y + r * Math.cos(a), z + r * Math.sin(a)]; })), { loop: true, ...o }); }
}
const ROT = 'vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}', VS = `#version 300 es
precision highp float;layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec3 aC;layout(location=3)in vec3 aM;uniform mat4 uVP;uniform vec3 uAt,uEye;uniform vec4 uQ,uPq[${PARTS}];uniform vec3 uPp[${PARTS}];out vec3 vP,vR,vN,vC;out vec2 vM;
${WATER}
${ROT}
void main(){vec3 p=aP,n=aN;int k=int(aM.z+.5);if(k>0){p=rot(uPq[k-1],p)+uPp[k-1];n=rot(uPq[k-1],n);}vR=p;vC=aC;vM=aM.xy;vP=rot(uQ,p)+uAt;vN=rot(uQ,n);gl_Position=seen(uVP,vP,uEye,0.);}`, FS = (art = '') => `#version 300 es
precision highp float;in vec3 vP,vR,vN,vC;in vec2 vM;out vec4 o;uniform vec3 uEye,uSun,uSunCol,uSky,uGround;uniform float uExp,uClear;
${AIR}
${art}
void main(){vec2 M=vM;vec3 C=vC;${art ? 'if(vM.x<0.){int on=int(vM.y+.02);M=vec2(-vM.x,(vM.y-float(on))*2.);C=painted(vC,on,gl_FrontFacing);}' : ''}vec3 V=normalize(uEye-vP),N=normalize(vN),SC=uSunCol,SK=uSky,GR=uGround;if(dot(N,V)<0.)N=-N;light(vP,SC,SK,GR);float r=max(M.x,.05),coat=M.y*shine(vP),f0=.04;vec3 S=normalize(uSun),c=C*(1.-.25*damp(vP)),L=reflect(-V,N);
 float nl=max(dot(N,S),0.),nh=max(dot(N,normalize(S+V)),0.),a=max(r*r*r*r,2e-4),d=nh*nh*(a-1.)+1.,F=f0+(1.-f0)*pow(1.-max(dot(N,V),0.),5.)*(1.-r),through=uClear*max(dot(-N,S),0.);
 c=c*(SC*(nl+.75*through)+mix(GR,SK,.5+.5*N.y))+(min(SC*nl*a/(3.14*d*d)*f0*.3,vec3(6.))+mix(GR,SK*1.1,smoothstep(-.12,.12,L.y))*F*(1.-.9*r))*mix(.35,1.,coat);
 c=far(shore(c,vP,vR,SK*1.1+SC*(.26+.62*nl)),vP,uEye);c*=uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1);}`;
export const meshCode = (art?: string | null): [vs: string, fs: string] => [VS, FS(art ? artCode(art) : '')];
const programs = new WeakMap<WebGL2RenderingContext, { made: Record<string, ReturnType<typeof compile>>; words: Record<string, WebGLTexture> }>(), REST = { p: [0, 0, 0], q: [0, 0, 0, 1] };
// moves: its points are told anew by set(v), a Float32Array of the same length; clear: how much light comes through from behind, as in a sail; art: the rider whose painting is on it, from artOf()
export function createMesh(gl: WebGL2RenderingContext, solid: Solid, { moves = false, clear = 0, art = null }: { moves?: boolean; clear?: number; art?: string | null } = {}) {
  let all = programs.get(gl); if (!all) programs.set(gl, all = { made: {}, words: {} }); const P = all.made[art || ''] ||= compile(gl, meshCode(art)[0], meshCode(art)[1]), tex = art ? all.words[art] ||= words(gl, art) : null; const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(), n = solid.i.length, pq = new Float32Array(4 * PARTS), pp = new Float32Array(3 * PARTS);
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(solid.v), moves ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(solid.i), gl.STATIC_DRAW); for (let k = 0; k < 4; k++) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 3, gl.FLOAT, false, 4 * STRIDE, 12 * k); } gl.bindVertexArray(null);
  return { triangles: n / 3, set(v: Float32Array<ArrayBuffer>) { gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, v); },
    draw(view: View, { p, q, parts = [], print = null }: Placed) { const u = P.u; gl.useProgram(P.p); gl.uniformMatrix4fv(u.uVP, false, view.vp); gl.uniform3fv(u.uAt, p); gl.uniform4fv(u.uQ, q); for (let k = 0; k < PARTS; k++) { const t = parts[k] || REST; pq.set(t.q || REST.q, 4 * k); pp.set(t.p || REST.p, 3 * k); } gl.uniform4fv(u.uPq, pq); gl.uniform3fv(u.uPp, pp); gl.uniform3fv(u.uEye, view.eye); gl.uniform3fv(u.uSun, view.sun); gl.uniform3fv(u.uSunCol, view.sunCol); gl.uniform3fv(u.uSky, view.sky); gl.uniform3fv(u.uGround, view.ground); gl.uniform1f(u.uExp, view.exposure ?? 0.92); gl.uniform1f(u.uClear, clear); setAir(gl, u, view); if (tex) { gl.uniform1i(u.uPrint, 0); gl.uniform1i(u.uWords, 2); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tex); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, print); } gl.disable(gl.CULL_FACE); gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, 0); gl.bindVertexArray(null); },
    dispose() { gl.deleteVertexArray(vao); gl.deleteBuffer(vb); gl.deleteBuffer(ib); } };
}
