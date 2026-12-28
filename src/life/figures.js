// Small things seen from some way off, all drawn alike: people on boards, skis, a boat, a helicopter. One mesh a kind, one draw call a kind, whatever their number. Pictures only.
//   const F = new Figures(); F.kind('sit', () => mesh, 16);  each frame: F.begin(); F.put('sit', x, y, z, yaw, nx, nz, size, seed, t); F.draw(engine, t, cam, vp);
// mesh: Mesh below. nx, nz: slope of the water it lies on. A mesh is built on the first use of its kind.
import { createAir } from '../play/sea.js'; import { AIR, setAir } from '../play/air.js'; import { paintCode } from '../play/body.js'; import { later, inTurn, use } from '../boot.js'; import { linked } from '../steps.js';
export const FIX = 0, SUIT = 1, BOARD = 2, SKIN = 3, HAIR = 4, LEGS = 5; // whose colour: the mesh's own, or one of the person's
export const STILL = 0, ARM_L = 1, ARM_R = 2, ROTOR = 3, TAIL = 4, HEAD = 5; // what moves
const N = 12; // numbers an instance
const V3 = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f), sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
export class Mesh {
  constructor() { this.v = []; this.c = []; this.i = []; }
  get n() { return this.v.length / 6; } get tris() { return this.i.length / 3; }
  // Rings of points, each a closed line, joined to a skin with smooth normals; ends closed with a cap. rgb: 0 to 255.
  loft(rings, rgb, own = FIX, part = STILL, { caps = true, sharp = false } = {}) {
    const k = rings[0].length, P = rings.flat(), T = []; for (let i = 1; i < rings.length; i++) for (let j = 0; j < k; j++) { const a = (i - 1) * k + j, b = (i - 1) * k + (j + 1) % k; T.push([a, b, a + k], [b, b + k, a + k]); }
    if (caps) for (const e of [0, rings.length - 1]) { const c = P.length; P.push(rings[e].reduce((s, p) => s.map((v, i) => v + p[i] / k), [0, 0, 0])); for (let j = 0; j < k; j++) { const a = e * k + j, b = e * k + (j + 1) % k; T.push(e ? [c, a, b] : [c, b, a]); } }
    return this.skin(P, T, rgb, own, part, sharp); }
  skin(P, T, rgb, own = FIX, part = STILL, sharp = false) {
    let vol = 0; for (const [a, b, c] of T) { const x = cross(P[b], P[c]); vol += P[a][0] * x[0] + P[a][1] * x[1] + P[a][2] * x[2]; } if (vol < 0) T = T.map(([a, b, c]) => [a, c, b]); // outward, however the rings ran
    if (sharp) { const Q = [], U = []; for (const t of T) { U.push([Q.length, Q.length + 1, Q.length + 2]); for (const i of t) Q.push(P[i]); } P = Q; T = U; } const M = P.map(() => [0, 0, 0]), o = this.n; for (const [a, b, c] of T) { const n = cross(sub(P[b], P[a]), sub(P[c], P[a])); for (const i of [a, b, c]) for (let q = 0; q < 3; q++) M[i][q] += n[q]; this.i.push(o + a, o + b, o + c); }
    P.forEach((p, i) => { const col = typeof rgb === 'function' ? rgb(p) : [...rgb, own]; this.v.push(...p, ...unit(M[i])); this.c.push(col[0], col[1], col[2], (col[3] ?? own) * 16 + part); }); return this; }
  tube(path, r, rgb, own, part, k = 7) { let u = null; const L = path.length - 1; return this.loft(path.map((p, i) => { const d = unit(sub(path[Math.min(i + 1, L)], path[Math.max(i - 1, 0)])); u = unit(cross(d, u ? cross(u, d) : Math.abs(d[1]) > 0.8 ? [0, 0, 1] : [0, 1, 0])); const v = cross(d, u), q = typeof r === 'number' ? r : r[i], [a, b] = /* across; for an upright one: fore and aft, across */ Array.isArray(q) ? q : [q, q]; return Array.from({ length: k }, (_, j) => { const w = j / k * 2 * Math.PI, c = Math.cos(w) * a, s = Math.sin(w) * b; return p.map((x, m) => x + u[m] * c + v[m] * s); }); }), rgb, own, part); }
  ball(o, r, rgb, own, part, k = 8) { const R = Array.isArray(r) ? r : [r, r, r], m = Math.max(3, k >> 1); return this.loft(Array.from({ length: m + 1 }, (_, i) => { const a = Math.PI * (0.06 + 0.88 * i / m); return Array.from({ length: k }, (_, j) => { const b = j / k * 2 * Math.PI; return [o[0] + R[0] * Math.sin(a) * Math.cos(b), o[1] - R[1] * Math.cos(a), o[2] + R[2] * Math.sin(a) * Math.sin(b)]; }); }), rgb, own, part); }
  box(a, b, rgb, own, part) { const P = [[a[0], a[1], a[2]], [b[0], a[1], a[2]], [b[0], a[1], b[2]], [a[0], a[1], b[2]], [a[0], b[1], a[2]], [b[0], b[1], a[2]], [b[0], b[1], b[2]], [a[0], b[1], b[2]]]; return this.loft([P.slice(0, 4), P.slice(4)], rgb, own, part, { sharp: true }); }
}
const VS = `#version 300 es
precision highp float;layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aC;layout(location=3)in vec4 aI;layout(location=4)in vec4 aJ;layout(location=5)in vec4 aK;uniform mat4 uVP;uniform vec3 uEye;uniform vec4 uPv[6];out vec3 vN,vP,vC;out float vG;
vec3 pick(float s,vec3 a,vec3 b,vec3 c,vec3 d){s=fract(s)*4.;return s<1.?a:s<2.?b:s<3.?c:d;} // aI x y z yaw, aJ slope x z, size, seed, aK time, how cold, lean, -
void main(){float g=floor(aC.a*255.+.5),own=floor(g/16.),part=g-own*16.,sd=aJ.w;vec3 p=aP,n=aN;
 if(part>.5){vec4 v=uPv[int(part)];float a=part<2.5?-mod(aK.x*2.4,6.28318)+(part>1.5?3.1416:0.):part<4.5?aK.x*v.w:.5*sin(aK.x*.31+sd*9.)+.35*sin(aK.x*.13+sd*31.);float c=cos(a),s=sin(a);p-=v.xyz;if(part<2.5||part>3.5&&part<4.5){p.xy=mat2(c,s,-s,c)*p.xy;n.xy=mat2(c,s,-s,c)*n.xy;}else{p.xz=mat2(c,s,-s,c)*p.xz;n.xz=mat2(c,s,-s,c)*n.xz;}p+=v.xyz;}
 p*=aJ.z;{float c=cos(aK.z),s=sin(aK.z);p.zy=mat2(c,-s,s,c)*p.zy;n.zy=mat2(c,-s,s,c)*n.zy;} float c=cos(aI.w),s=sin(aI.w);vec3 U=normalize(vec3(aJ.x,1.,aJ.y)),X=vec3(c,0,s);X=normalize(X-U*dot(X,U));vec3 Z=cross(X,U);p=mat3(X,U,Z)*p;n=mat3(X,U,Z)*n;
 float h=dot(p,U);p+=aI.xyz;vec3 e=uEye-p;float d=length(e);vec3 q=p+e/d*min(d*.3,smoothstep(-.03,.02,h)*(.10+.012*d)); // what is over the water is tested a little nearer than it is: the drawn water is a net of flat pieces
 vC=pow(aC.rgb,vec3(2.2));if(own>4.5)vC=mix(pick(sd*13.7,vec3(.02,.05,.12),vec3(.16,.03,.025),vec3(.015),vec3(.06,.13,.14)),vec3(.012,.013,.016),aK.y);else if(own>3.5)vC=mix(pick(sd*7.9,vec3(.025,.016,.010),vec3(.09,.05,.022),vec3(.012),vec3(.30,.20,.09)),vec3(.012,.013,.016),aK.y);else if(own>2.5)vC=pick(sd*5.3,vec3(.42,.23,.14),vec3(.20,.095,.05),vec3(.30,.15,.085),vec3(.50,.30,.20));
 else if(own>1.5)vC*=pick(sd*3.1,vec3(.80,.78,.70),vec3(.78,.70,.42),vec3(.72,.78,.80),vec3(.75,.30,.16));else if(own>.5)vC=mix(pick(sd*11.3,vec3(.02,.06,.11),vec3(.014),vec3(.38,.20,.12),vec3(.42,.43,.42)),vec3(.012,.013,.016),aK.y);
 vG=own>.5&&own<2.5?.6:.35;vN=n;vP=p;gl_Position=uVP*vec4(q,1);}`;
const FS = `#version 300 es
precision highp float;in vec3 vN,vP,vC;in float vG;out vec4 o;uniform vec3 uEye,uSun,uSunCol,uSky,uGround;uniform float uExp;
${AIR}
void main(){vec3 N=normalize(vN),V=normalize(uEye-vP);float nl=max(dot(N,uSun),0.),nh=max(dot(N,normalize(uSun+V)),0.),f=pow(1.-max(dot(N,V),0.),4.);
 vec3 c=vC*(uSunCol*nl+mix(uGround,uSky,.5+.5*N.y))+vG*(uSunCol*nl*pow(nh,40.)*.25+mix(uGround,uSky,.5+.5*reflect(-V,N).y)*(.02+.25*f));c=far(c,vP,uEye);c*=uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1);}`; // the light of the man and his board (src/play)
export class Figures {
  constructor() { this.kinds = {}; this.drawn = 0; this.tris = 0; this.pivots = new Float32Array(24); }
  kind(name, make, most, moves = {}) { const d = new Float32Array(most * N); this.kinds[name] = { make, most, d, n: 0, moves }; return this; }
  begin() { for (const k in this.kinds) this.kinds[k].n = 0; }
  put(name, x, y, z, yaw, nx, nz, size, seed, t, cold = 0, lean = 0) { const k = this.kinds[name], o = k.n * N, d = k.d; if (k.n >= k.most) return; k.n++; d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = yaw; d[o + 4] = nx; d[o + 5] = nz; d[o + 6] = size; d[o + 7] = seed; d[o + 8] = t; d[o + 9] = cold; d[o + 10] = lean; }
  build(gl, k) { const m = k.make(), at = (l, b, n, s, o, div, type = gl.FLOAT, norm = false) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, type, norm, s, o); gl.vertexAttribDivisor(l, div); }, buf = (data, to = gl.ARRAY_BUFFER, use = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(to, b); gl.bufferData(to, data, use); return b; };
    k.vao = gl.createVertexArray(); gl.bindVertexArray(k.vao); const v = buf(new Float32Array(m.v)), c = buf(new Uint8Array(m.c)); k.ib = buf(k.d.byteLength, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); at(0, v, 3, 24, 0, 0); at(1, v, 3, 24, 12, 0); at(2, c, 4, 4, 0, 0, gl.UNSIGNED_BYTE, true); for (let i = 0; i < 3; i++) at(3 + i, k.ib, 4, N * 4, i * 16, 1); const e = buf(new Uint16Array(m.i), gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); k.count = m.i.length; k.bufs = [v, c, k.ib, e]; }
  // They come into the picture when all is ready, a mesh a frame, instead of stopping it.
  prepare(e) { if (this.P || this.coming) return; this.coming = true; inTurn(e, () => { if (!this.coming) return; const gl = e.gl, P = this.P = e.program(VS, paintCode(FS), []), all = Object.values(this.kinds), live = f => () => { if (this.P === P) f(); };
    return linked(e, [P]).then(() => later(e, [...all.map(k => live(() => { if (!k.vao) this.build(gl, k); })), live(() => { use(e, P, () => { gl.bindVertexArray(all[0].vao); gl.drawElementsInstanced(gl.TRIANGLES, 3, gl.UNSIGNED_SHORT, 0, 1); }); this.coming = false; })])).catch(() => { this.coming = false; }); }); }
  draw(e, t, cam, vp) {
    this.drawn = this.tris = 0; this.prepare(e); if (this.coming) return; let any = false; for (const k in this.kinds) any ||= this.kinds[k].n > 0; if (!any || e.under) return; const gl = e.gl, P = this.P ||= e.program(VS, paintCode(FS), []), u = P.u, v = (this.air ||= createAir(e)).view(t, cam, vp); gl.useProgram(P.p);
    gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uEye, cam.eye); gl.uniform3fv(u.uSun, v.sun); gl.uniform3fv(u.uSunCol, v.sunCol); gl.uniform3fv(u.uSky, v.sky); gl.uniform3fv(u.uGround, v.ground); gl.uniform1f(u.uExp, v.exposure); setAir(gl, u, v); gl.disable(gl.CULL_FACE);
    for (const name in this.kinds) { const k = this.kinds[name]; if (!k.n) continue; if (!k.vao) this.build(gl, k); this.pivots.fill(0); for (const i in k.moves) this.pivots.set(k.moves[i], i * 4); gl.uniform4fv(u.uPv, this.pivots); gl.bindVertexArray(k.vao); gl.bindBuffer(gl.ARRAY_BUFFER, k.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, k.d, 0, k.n * N); gl.drawElementsInstanced(gl.TRIANGLES, k.count, gl.UNSIGNED_SHORT, 0, k.n); this.drawn++; this.tris += k.count / 3 * k.n; } gl.bindVertexArray(null);
  }
  dispose(e) { const gl = e.gl; for (const n in this.kinds) { const k = this.kinds[n]; if (k.vao) { gl.deleteVertexArray(k.vao); k.bufs.forEach(b => gl.deleteBuffer(b)); k.vao = null; } } if (this.P) gl.deleteProgram(this.P.p); this.P = this.air = null; this.coming = false; }
}
