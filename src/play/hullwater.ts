// The water a boat's hull throws: the sheet that shoots out from under its bow on both sides, tears and falls back, and the drops it tears into. docs/WAKE.md.
// Nothing here is kept from picture to picture: where the boat is at any time is known (src/wake.js), and with it all of this; so a replay shows the same. It only reads the water. The white it leaves lying is in the foam table (src/waketable.js).
//   The bottom comes down on the water ahead of it like a wedge. Along the line where the two meet, the water turns off as from a mirror: seen from the boat it keeps its speed, along that line it runs on as before, across it it goes the other way, up the bottom and out. The wedge heaps the water up, so that it is wet pi/2 times as wide as the still water would make it (Wagner 1932).
//   What is not worked out but estimated or chosen: SHARE, KEEPS, LIP, the 25 kg/s at which a metre of sheet looks full, and how it tears.
import { BOTTOM, BOAT, spotOn } from './boat.js'; import { CONTACT } from '../field.js'; import { DROP_VS, DROP_FS, SHEET_VS, TONE } from './effects.js';
import type { Camera, Gpu, Prog } from '../draw.js';
import type { Under, WakeSea } from '../wake.js';
type Placed = ReturnType<typeof import('./boat.js').place>;
// One place along the hull. x: m ahead; deep, rim: m of the keel under the water and of the edge over it; f: share of the bottom that is wet; kg: water thrown, a second and metre; q: how full; K, C, root: keel, edge and wet line there; p, v: where the sheet leaves and how fast; fly: s until it is down; y: height of the water
interface Station extends Record<'x' | 'q' | 'f' | 'deep' | 'rim' | 'kg' | 'fly' | 'y', number>, Record<'root' | 'p' | 'v' | 'K' | 'C', number[]> {}
interface Made { sheet: WebGLVertexArrayObject; drops: WebGLVertexArrayObject; sb: WebGLBuffer; ib: WebGLBuffer; db: WebGLBuffer; n: number; S: Prog; D: Prog }
export const N = 13, AGES = 9, LONG = 2.1; // stations along the hull; ages of the sheet; how far back from where the bow meets the water it is followed, m
const DROPS = 420, Q = 8, V = 9, G = 9.81;
const SHARE = 0.10; // of the water that a wedge pushes aside: what goes into the thin sheet, for a bottom that rises by 20 to 35 degrees [estimate]
const KEEPS = 0.70; // of the speed it gains over the lying water: what rubbing along the bottom and the air leave of it [estimate]
const LIP = 0.80; // of the way up: what is left behind the edge of the bottom, which turns the water down and out [estimate]
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), smooth = (a: number, b: number, x: number) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], hash = (x: number) => { x = Math.sin(x * 12.9898) * 43758.5453; return x - Math.floor(x); };
// Under a bow as slow and broad as this no clear sheet stands as at the rail of a board: it is full of air at once, a white curl that falls apart into strands along its flight, then into flakes. vF: m astern of where the bow meets the water; vS: age, how full, m above the water, m of way at birth
const CURL_FS = `#version 300 es
precision highp float;in vec3 vP;in vec4 vS;in float vF,vD;uniform vec3 uSun,uEye;${TONE}
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float n(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float a=vS.x,m=vS.w,x=vF,px=1.-smoothstep(.4,1.4,max(fwidth(x*85.),fwidth(m*34.))),big=n(vec2(x*5.,m*2.3)),th=n(vec2(x*24.+big*2.,m*8.+9.)),fine=mix(.5,n(vec2(x*85.,m*34.+5.)),px),s=.26*big+.38*th+.36*fine;
 float full=vS.y*smoothstep(0.,.35,x+.2*(big-.5))*smoothstep(1.9,.9,x+.5*(big-.5)),t=mix(.20,.62,a)+.30*(1.-full),e=max(fwidth(s),.045),on=smoothstep(t-e,t+e,s)*smoothstep(1.,.62,a+.25*(th-.5))*smoothstep(1.,.7,a)*smoothstep(0.,.12,full)*smoothstep(-.005,.045,vS.z-.03*fine);if(on<.01)discard;
 vec3 N=normalize(cross(dFdx(vP),dFdy(vP))),V=normalize(vP-uEye);if(dot(N,V)>0.)N=-N;N=normalize(N+.7*vec3(th-.5,fine,big-.5));float face=clamp(.5+.5*dot(N,uSun),0.,1.),back=pow(max(dot(V,uSun),0.),5.),k=on*mix(.92,.62,a);vec3 c=mix(uHor,uZen,.4)*(.70+.2*fine)+uSunCol*(.14+.44*face+.5*back);o=vec4(tone(c)*k,k);}`;
// at: both sides, the starboard one first; ask, got: the water asked about; net, pts: the sheet and the drops as they are drawn; from: where the keel comes out of the water; when: the time all this is for
export interface HullWater { at: { to: number; wet: number; s: Station[] }[]; ask: Float64Array<ArrayBuffer>; got: Float64Array<ArrayBuffer>; net: Float32Array<ArrayBuffer>; pts: Float32Array<ArrayBuffer>; live: number; when: number; from: number; gl?: Made | null }
export class HullWater {
  constructor() { this.at = [1, -1].map(to => ({ to, wet: 0, s: Array.from({ length: N }, () => ({ x: 0, q: 0, f: 0, deep: 0, kg: 0, root: [0, 0, 0], p: [0, 0, 0], v: [0, 0, 0], fly: 0 })) as Station[] })); this.ask = new Float64Array(2 * N * 3); this.got = new Float64Array(2 * N * CONTACT.stride); this.net = new Float32Array(2 * N * AGES * Q); this.pts = new Float32Array(DROPS * V); this.live = 0; this.when = NaN; }
  // F: the sea with the boat's wave; P: how the boat lies (place()); b: F.boat(t)
  work(F: WakeSea, P: Placed, b: Under, t: number) {
    if (t === this.when) return; this.when = t; const U = b.v, c = F.run.c, s = F.run.s, go = [c * U, 0, s * U], { ask, got } = this; let j = 0;
    for (const e of [0, 1]) { const o = spotOn(P, [5.6, 0, e ? -0.9 : 0.9]); ask[e * 3] = o[0]; ask[e * 3 + 1] = o[1] + 2; ask[e * 3 + 2] = o[2]; } F.contactMany(ask, t, got, 2); const y0 = (got[0] + got[CONTACT.stride]) / 2, high = (x: number) => spotOn(P, [x, BOTTOM.keel(x), 0])[1] - y0; let lo = 3.6, hi = 6.85; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (high(m) < 0) lo = m; else hi = m; } const top = this.from = lo, at = (i: number) => top + 0.02 - LONG * (N - 1 - i) / (N - 1); // where the keel comes out of the water
    for (const S of this.at) for (let i = 0; i < N; i++) { const x = at(i), o = spotOn(P, [x, 0, S.to * (BOTTOM.edge(x) + 0.2)]); ask[j++] = o[0]; ask[j++] = o[1] + 2; ask[j++] = o[2]; } F.contactMany(ask, t, got, 2 * N);
    this.at.forEach((S, k) => { let last = 0, full = false, ahead = null as Station | null;
      for (let i = N - 1; i >= 0; i--) { const o = S.s[i], x = o.x = at(i), y = got[(k * N + i) * CONTACT.stride], K = spotOn(P, [x, BOTTOM.keel(x), 0]), C = spotOn(P, [x, BOTTOM.chine(x), S.to * BOTTOM.edge(x)]); o.deep = y - K[1]; o.rim = C[1] - y; const calm = o.deep <= 0 ? 0 : o.rim <= 0 ? 1 : o.deep / (o.deep + o.rim); o.f = Math.min(1, 1.571 * calm); o.K = K; o.C = C; o.y = y; for (let a = 0; a < 3; a++) o.root[a] = K[a] + (C[a] - K[a]) * o.f; }
      for (let i = N - 1; i >= 0; i--) { const o = S.s[i], A = S.s[Math.min(N - 1, i + 1)], B = S.s[Math.max(0, i - 1)], d = A.x - B.x, sinks = Math.max(0, (B.deep - A.deep) / d) * U; o.kg = o.q = o.fly = 0; for (let a = 0; a < 3; a++) { o.p[a] = o.root[a]; o.v[a] = go[a]; } if (o.deep <= 0 || U < 0.5) continue;
        // along the wet line T, out across it in the bottom M; the water comes at I, seen from the boat
        const T = [0, 1, 2].map(a => A.root[a] - B.root[a]), l = Math.hypot(...T) || 1; for (let a = 0; a < 3; a++) T[a] /= l; const M = [0, 1, 2].map(a => o.C[a] - o.K[a]), m0 = dot(M, T); for (let a = 0; a < 3; a++) M[a] -= T[a] * m0; const m = Math.hypot(...M) || 1; for (let a = 0; a < 3; a++) M[a] /= m; const I = [-go[0], 0, -go[2]], along = dot(I, T), over = Math.abs(dot(I, M)), J = [0, 1, 2].map(a => along * T[a] + over * M[a]);
        // While the line runs out over the bottom it throws; once it has reached the edge there is only what the edge still pushes aside, less and less
        const breadth = Math.hypot(o.root[0] - o.K[0], o.root[2] - o.K[2]); full ||= o.f >= 1; last = full ? (last || 1) * Math.exp(-d / 2 / 0.9) : 1; // the first place counts: where the trough beside him bares the bottom once more, nothing new is thrown
        o.kg = 1000 * SHARE * sinks * breadth * last; o.q = (1 - Math.exp(-o.kg / 25)) * smooth(1.5, 3.5, U);
        // It climbs the bottom to the edge, or as high as its speed carries it, and is carried astern meanwhile
        const up = Math.max(0, J[1]), rise = Math.min(Math.max(0, o.C[1] - o.root[1]), 0.8 * up * up / (2 * G)), way = o.C[1] - o.root[1] > 0.01 ? clamp(rise / (o.C[1] - o.root[1]), 0, 1) : 1, left = Math.sqrt(Math.max(0, up * up - 2 * G * rise)), u = 2 * rise / Math.max(0.3, up + left);
        for (let a = 0; a < 3; a++) { o.p[a] = o.root[a] + (o.C[a] - o.root[a]) * way + (a === 1 ? 0 : (J[a] - dot(J, M) * M[a]) * u); o.v[a] = (a === 1 ? 0 : go[a]) + KEEPS * (a === 1 ? left * LIP : J[a]) + (1 - KEEPS) * (a === 1 ? 0 : -go[a]); }
        if (full && ahead) for (let a = 0; a < 3; a++) o.v[a] += (ahead.v[a] - o.v[a]) * 0.75; ahead = o; if (full) o.p[1] = Math.max(o.p[1], o.y + 0.05); // over the edge that is under already, the heaped water still rolls out the way it began [estimate]
        o.p[0] += M[0] * 0.04; o.p[2] += M[2] * 0.04; const h = Math.max(0, o.p[1] - o.y + 0.03); o.fly = (o.v[1] + Math.sqrt(o.v[1] * o.v[1] + 2 * G * h)) / G; } });
  }
  // The sheet as it stands beside the hull: each point left the bottom `old` s ago, where the boat then was. m: how far the boat had come, so that rents and threads fly along with the water
  weave(b: Under, c: number, s: number) {
    const n = this.net, go = [c * b.v, 0, s * b.v]; let j = 0, most = 0; for (const S of this.at) for (let a = 0; a < AGES; a++) for (let i = 0; i < N; i++) { const o = S.s[i], age = a / (AGES - 1), old = age * o.fly * 1.08, m = b.S - b.v * old, gust = 1 + 0.16 * Math.sin(5.1 * m + 1.9 * i) + 0.12 * Math.sin(11.3 * m - 2.7 * i); most = Math.max(most, o.q);
      n[j++] = o.p[0] + (o.v[0] * gust - go[0]) * old; n[j++] = o.p[1] + o.v[1] * gust * old - G / 2 * old * old; n[j++] = o.p[2] + (o.v[2] * gust - go[2]) * old; n[j++] = this.from - o.x; n[j++] = age; n[j++] = o.q; n[j++] = o.p[1] - o.y + o.v[1] * gust * old - G / 2 * old * old; n[j++] = m; }
    return most > 0.02;
  }
  // Drops and swarms of small ones, each again and again: number i starts for the k-th time at a time, a place and with a push that follow from i and k alone
  scatter(b: Under, c: number, s: number, t: number) {
    const d = this.pts, go = [c * b.v, 0, s * b.v]; let n = 0; for (let i = 0; i < DROPS; i++) { const long = 0.34 + 0.12 * hash(i + 0.5), u = t / long + hash(i + 0.7), k = Math.floor(u) % 4096, old = (u - Math.floor(u)) * long, r = (z: number) => hash(i * 7.31 + k * 1.117 + z), S = this.at[i & 1].s, f = r(0.1) * (N - 1.001), a = Math.floor(f), w = f - a, A = S[a], B = S[a + 1]; if (r(0.2) > (A.q + (B.q - A.q) * w) * 1.1) continue;
      const far = 0.75 + 0.6 * r(0.3), up = 0.7 + 0.95 * r(0.4), vy = (A.v[1] + (B.v[1] - A.v[1]) * w) * up + 0.35 * r(0.5), h = A.p[1] - A.y + (B.p[1] - B.y - A.p[1] + A.y) * w; if (h + vy * old - G / 2 * old * old < -0.03) continue; const o = n * V, swarm = r(0.6) < 0.55, z = r(0.7);
      for (let q = 0; q < 3; q++) { const p = A.p[q] + (B.p[q] - A.p[q]) * w, v = q === 1 ? vy : (A.v[q] + (B.v[q] - A.v[q]) * w) * far; d[o + q] = p + (v - go[q]) * old - (q === 1 ? G / 2 * old * old : 0); d[o + 4 + q] = v - go[q] - (q === 1 ? G * old : 0); }
      d[o + 3] = swarm ? 0.05 + 0.08 * z : 0.003 + 0.004 * z * z; d[o + 7] = (swarm ? 0.55 : 0.95) * smooth(0, 0.05, old); d[o + 8] = swarm ? 2 + 0.9 * r(0.8) : 0; n++; }
    return this.live = n;
  }
  build(e: Gpu) {
    const gl = e.gl, X = this.gl = {} as Made, vao = (b: 'sb' | 'db', size: number, at: () => void) => { const a = gl.createVertexArray(), B = X[b] = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, B); gl.bufferData(gl.ARRAY_BUFFER, size, gl.DYNAMIC_DRAW); at(); return a; }, put = (L: number[][], step: number, each?: boolean) => L.forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 4 * step, o); if (each) gl.vertexAttribDivisor(i, 1); });
    X.sheet = vao('sb', this.net.byteLength, () => put([[4, 0], [4, 16]], Q)); const ix: number[] = []; for (let two = 0; two < 2; two++) for (let j = 0; j < AGES - 1; j++) for (let i = 0; i < N - 1; i++) { const a = (two * AGES + j) * N + i; ix.push(a, a + 1, a + N, a + 1, a + N + 1, a + N); } X.ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, X.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); X.n = ix.length; X.drops = vao('db', this.pts.byteLength, () => put([[4, 0], [3, 16], [2, 28]], V, true)); gl.bindVertexArray(null);
    X.S = e.program(SHEET_VS, CURL_FS, []); X.D = e.program(DROP_VS, DROP_FS, []); // the drops are those of the rider's spray
  }
  light(e: Gpu, P: Prog, vp: Float32Array, cam: Camera) { const gl = e.gl, L = e.lit, u = P.u; gl.useProgram(P.p); gl.uniform3fv(u.uSunCol, L.sunCol); gl.uniform3fv(u.uZen, L.air.zen); gl.uniform3fv(u.uHor, L.air.hor); gl.uniform1f(u.uExp, e.exposure); gl.uniform3fv(u.uSun, L.sun || e.L.sun); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uEye, cam.eye); return u; }
  draw(e: Gpu & { under: boolean }, t: number, cam: Camera, vp: Float32Array, F: WakeSea, P: Placed) {
    if (!this.gl) this.build(e); const b = F.boat(t); if (b.v < 1.5 || e.under || e.cuts?.has('splash')) return; this.work(F, P, b, t); const { c, s } = F.run, gl = e.gl, X = this.gl!; if (!this.weave(b, c, s)) return;
    gl.disable(gl.CULL_FACE); /* never ask gl whether it was on: on a phone the page then waits for the graphics chip. Whoever culls turns it on himself, and off again */ gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    const u = this.light(e, X.S, vp, cam); gl.uniform1f(u.uShade, 0); gl.bindVertexArray(X.sheet); gl.bindBuffer(gl.ARRAY_BUFFER, X.sb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.net); gl.drawElements(gl.TRIANGLES, X.n, gl.UNSIGNED_SHORT, 0);
    const n = this.scatter(b, c, s, t); if (n) { const u = this.light(e, X.D, vp, cam); gl.uniform2f(u.uPx, e.canvas.height / e.canvas.width, 1 / Math.tan(cam.fov * Math.PI / 360)); gl.bindVertexArray(X.drops); gl.bindBuffer(gl.ARRAY_BUFFER, X.db); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.pts, 0, n * V); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }
    gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }
  dispose(gl: WebGL2RenderingContext) { const X = this.gl; if (X) { [X.sheet, X.drops].forEach(a => gl.deleteVertexArray(a)); [X.sb, X.ib, X.db].forEach(b => gl.deleteBuffer(b)); } this.gl = null; }
}
