// Whitecaps. Each is born on a steep crest of the drawn waves, runs ahead for a second or two as a breaking front, and leaves torn foam that the water carries and that opens into holes until it is gone. docs/SEA.md.
// There is no list to keep: time and the sea are cut into cells, and a cell's whole numbers decide whether a whitecap starts there, so any instant can be asked for by itself. The GPU works out the same ones.
// How many: cover follows the wind, W = 3.18e-5 (U - 3.70)^3 up to about 10 m/s and 4.82e-6 (U + 1.98)^3 above (Callaghan and others 2008), with U the lagged wind of the gust field at that very place and moment.
import { VIEW_GLSL, NMODE, gustOf } from './gust.js';
import type { WaveField } from './field.js';
import type { Felt, Gust } from './gust.js';
// Share of the usual number of whitecaps at x; most: the highest it gets, rule: the same for the GPU
type Thin = ((x: number) => number) & { rule?: [number, number, number]; most?: number };
export interface Cap { X: number; Z: number; s: number; dx: number; dz: number; t: number; wide: number; run: number; life: number; fade: number; r5: number; r6: number }
interface None { a: number; b: number; n: number; share: number; cell: number; K: number; slots?: undefined; pa?: undefined; pb?: undefined; reach?: undefined }
interface Some { a: number; b: number; cell: number; K: number; slots: number; share: number; pa: number; pb: number; reach: number }
export type Cells = None | Some;
// Where a map of the caps lies: its size, the eye's height; boxes and reach: of each class
interface MapBox { w: number; h: number; boxes?: number[][]; reach?: number[]; eye?: number; pixel?: number }
const TAU = 2 * Math.PI, clamp = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x, ss = (a: number, b: number, x: number) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const ONSET = 3.7, cover = (U: number) => U > ONSET ? 0.01 * Math.min(3.18e-3 * (U - ONSET) ** 3, 4.82e-4 * (U + 1.98) ** 3) : 0;
export const COVER_GLSL = `float cover(float u){return u>${ONSET}?.01*min(3.18e-3*pow(u-${ONSET},3.),4.82e-4*pow(u+1.98,3.)):0.;}`;
export const OTHERS = { 'Monahan & O\'Muircheartaigh 1980': (U: number) => 3.84e-6 * U ** 3.41, 'Schwendeman & Thomson 2015': (U: number) => U > 3.87 ? 2.81e-5 * (U - 3.87) ** 2.76 : 0 }; // to compare with
// How big: crest lengths follow a power law, many short ones and few long, cut off at a longest crest that grows with the same wind there and then. So a gust brings more of them and longer ones.
const SLOT = 2, STEEP = 1, NB = 24, SLIDE = 3, END = 1.5, KEEP = 3.2, POW = 1.9, NQ = 16, Q0 = 3, DQ = 1.75;
// SLOT: s, length of a cell in time. STEEP: spreads; flatter crests never break. NB: waves that count. SLIDE: steps from a random point to the crest. END, KEEP: when breaking stops, in lives, and when foam is gone, in fading times.
// POW: whitecaps longer than l go as l^-1.9, so that crests go as l^-2.4 with the cut at the long end: 2.45 to 2.54 in stereo pictures of the sea at 9 to 16 m/s. NQ, Q0, DQ: table of rates against wind.
export const CLASS = [[1.1, 2.2], [2.2, 5], [5, 22]]; // m of crest. Each class has its own cells: short ones are asked for near the eye only, long ones hundreds of metres out
export const longest = (U: number, cap: number) => Math.min(cap, 2.4 + 2.2 * (Math.max(0, U - ONSET) / 4) ** 2); // longest crest, m: 5 at 15 knots, 8 at 20, 14 at 25. cap: what the sea can hold
const runOf = (l: number) => 0.6 * l / (1 + l / 20), lifeOf = (l: number) => 0.12 + 0.4 * Math.sqrt(l), fadeOf = (l: number) => Math.min(3.8, 1.4 + 0.4 * l ** 0.8), thickOf = (l: number) => Math.min(0.9, 0.16 + 0.05 * l); // how far a front runs, m; its life, s; how fast foam fades, s; how thick the solid front is, m
const foamOf = (l: number) => 0.295 * l ** 2.15 / (1 + l / 25); // m2 s of foam that one of length l gives, on average over the shapes below: fitted to them, checked by tests/caps.test.mjs
const HOP = 2, NEAR = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]; // how far whitecaps look for a group, over the length of the waves that break; downwind and across
const cut = (r: number) => 1 - ss(0.7, 1.25, r);
// 32-bit whole-number noise, the same to the last bit in both languages
const mixer = (h: number) => { h = Math.imul(h ^ (h >>> 16), 0x7feb352d); h = Math.imul(h ^ (h >>> 15), 0x846ca68b); return (h ^ (h >>> 16)) >>> 0; };
export const roll = (i: number, j: number, k: number, n: number) => (mixer(Math.imul(i, 0x8da6b343) ^ Math.imul(j, 0xd8163841) ^ Math.imul(k, 0xcb1ab31f) ^ Math.imul(n, 0x165667b1)) >>> 8) / 16777216;
const wideAt = (s: number) => -1.6 * s * s + 2.24 * s + 0.24; // length of the breaking crest through its life (Kleiss and Melville 2011)
const sum = (a: number, b: number, f: (l: number) => number, n = 60) => { const la = Math.log(a), d = (Math.log(b) - la) / n; let q = 0; for (let i = 0; i < n; i++) { const l = Math.exp(la + (i + 0.5) * d); q += l * d * f(l); } return q; };

export interface Breakers {
  ids: number[]; w: Float64Array; gust: Gust; ca: number; sa: number; seed: number; along: number; U: number; thin: Thin | null; on: boolean; g: Felt; sig: number;
  len: number; cap0: number; drift: [number, number]; table: Float32Array; of: Cells[]; cell: number; slots?: number; // all these only while there are any: on
}
export class Breakers {
  // w: rows of kx kz k a sigma omega phase, crest at phase 0. head: where the wind goes. thin(x): share of the usual number at a place, for water in the lee of land. peak: length of the longest waves of the wind sea
  constructor({ w, gust, head, U, seed = 1, peak = 20, current = [0, 0], thin = null, size = 1 }: { w: Float64Array; gust: Gust; head: number; U: number; seed?: number; peak?: number; current?: number[]; thin?: Thin | null; size?: number }) {
    const ca = Math.cos(head), sa = Math.sin(head), along = current[0] * ca + current[1] * sa, len = size * Math.min(0.8 * peak, 2.8 + 6 * ss(4, 17, U - along)), ka = (i: number) => w[i * 7 + 2] * w[i * 7 + 3];
    const ids = Array.from({ length: w.length / 7 }, (_, i) => i).filter(i => ka(i) && TAU / w[i * 7 + 2] > 0.6 * len).sort((a, b) => ka(b) - ka(a)).slice(0, NB); // the steepest waves that are not much shorter than those that break
    Object.assign(this, { ids, w, gust, ca, sa, seed, along, U: U - along, thin, on: false, g: {}, sig: Math.sqrt(ids.reduce((q, i) => q + ka(i) ** 2 / 2, 0)) }); if (!ids.length || cover(this.U + 3 * gust.sigma) < 2e-6) return;
    this.on = true; this.len = len; this.cap0 = Math.max(1.2, 0.45 * size * peak); this.drift = [0.03 * U * ca + current[0], 0.03 * U * sa + current[1]]; // len: length of the waves that break, m
    // Against wind: births per m2 and s over l^-2.6, so that all the foam adds up to the cover; and the longest crest
    this.table = new Float32Array(NQ * 2); for (let i = 0; i < NQ; i++) { const u = Q0 + DQ * i, L = longest(u, this.cap0); this.table[i * 2] = 1 / sum(CLASS[0][0], CLASS[2][1], l => l ** (-POW - 1) * cut(l / L) * foamOf(l)); this.table[i * 2 + 1] = L; }
    // How steep the crests are that a random point slides to, measured once on this very sea, so that the right share breaks.
    const N = 600; let h = 0; for (let i = 0; i < N; i++) h += this.steep(this.crest(roll(i, 1, 0, 9) * 4000, roll(i, 2, 0, 9) * 4000, roll(i, 3, 0, 9) * 900).s) / N;
    const near = this.rate(this.U + 0.8 * gust.sigma + 0.3), high = this.rate(this.U + 2 * gust.sigma + 0.3), most = thin?.most ?? 1, whole = sum(CLASS[0][0], CLASS[2][1], l => l ** (-POW - 1) * cut(l / near.L) * foamOf(l));
    this.of = CLASS.map(([a, b]) => { const S = (a ** -POW - b ** -POW) / POW, top = longest(this.U + 3 * gust.sigma, this.cap0); if (1.25 * top < a) return { a, b, n: 0, share: 0, cell: 1e6, K: 0 };
      const area = Math.min(0.8 / near.r, 1.05 / high.r) * h / (S * SLOT * most), cell = clamp(Math.sqrt(area), 1.5, 150), big = Math.min(b, 1.25 * top);
      return { a, b, cell, K: cell * cell * SLOT * S / h, slots: Math.ceil((END * lifeOf(big) + KEEP * fadeOf(big)) / SLOT) + 1, share: sum(a, b, l => l ** (-POW - 1) * cut(l / near.L) * foamOf(l)) / whole, pa: a ** -POW, pb: b ** -POW, reach: big + (HOP + 0.6) * len }; });
    this.cell = this.of[0].cell; this.slots = this.of[0].slots;
  }
  steep(s: number) { return clamp((s - STEEP) / 0.7, 0, 1); } // chance that a crest breaks, by how steep it is
  rate(U: number) { const x = clamp((U - Q0) / DQ, 0, NQ - 1.001), i = Math.floor(x), f = x - i, T = this.table; return { r: cover(U) * (T[i * 2] + (T[i * 2 + 2] - T[i * 2]) * f), L: T[i * 2 + 1] + (T[i * 2 + 3] - T[i * 2 + 1]) * f }; }
  // Of (X, Z) and four places about it, the one where the waves in step make the strongest group. So whitecaps come together on the high waves of a set, as at sea, and leave the water between bare.
  group(X: number, Z: number, t: number) {
    const { w, ids, ca, sa } = this, q = HOP * this.len; let top = -1, x = X, z = Z; for (const [u, v] of NEAR) { const x1 = X + q * (u * ca - v * sa), z1 = Z + q * (u * sa + v * ca); let c = 0, s = 0; for (const i of ids) { const j = i * 7, p = w[j] * x1 + w[j + 1] * z1 - w[j + 5] * t + w[j + 6], a = w[j + 2] * w[j + 3]; c += a * Math.cos(p); s += a * Math.sin(p); }
      const e = c * c + s * s; if (e > top) { top = e; x = x1; z = z1; } } return [x, z];
  }
  // From the group nearest (X, Z) along the wind to the nearest crest of the wave field weighted by steepness: where the water is squeezed most. s: how steep, in spreads. dx, dz: the way that crest faces.
  crest(X: number, Z: number, t: number) {
    [X, Z] = this.group(X, Z, t); const { w, ids, ca, sa } = this, big = 0.15 * this.len; let s = 0, fx = 0, fz = 0;
    for (let n = 0; n <= SLIDE; n++) { let a = 0, b = 0; s = fx = fz = 0; for (const i of ids) { const j = i * 7, kx = w[j], kz = w[j + 1], p = kx * X + kz * Z - w[j + 5] * t + w[j + 6], q = w[j + 2] * w[j + 3], c = q * Math.cos(p), u = kx * ca + kz * sa; s += c; a -= q * u * Math.sin(p); b -= c * u * u; fx += c * kx; fz += c * kz; }
      if (n < SLIDE) { const d = b < 0 ? clamp(-a / b, -big, big) : a < 0 ? -big : big; X += d * ca; Z += d * sa; } }
    const l = Math.hypot(fx, fz), d = l > 1e-9 ? (fx * ca + fz * sa) / l : 0, k = ss(0.2, 0.6, d); fx = ca + (l > 1e-9 ? fx / l - ca : 0) * k; fz = sa + (l > 1e-9 ? fz / l - sa : 0) * k; const m = Math.hypot(fx, fz); return { X, Z, s: s / this.sig, dx: fx / m, dz: fz / m };
  }
  // The whitecap of cell (i, j) of class q in slot k, or null. X, Z: where the water rests that it starts on; t: when. wide: length of its crest, m; run: how far the front goes.
  cap(i: number, j: number, k: number, q = 0): Cap | null {
    const C = this.of[q]; if (!C.slots) return null; const r = (n: number) => roll(i, j, k, n + 16 * (4 * this.seed + q)), t = (k + r(0)) * SLOT, X = (i + r(1)) * C.cell, Z = (j + r(2)) * C.cell, W = this.rate(this.U + this.gust.at(X, Z, t, this.g).b), l = (C.pa + (C.pb - C.pa) * r(4)) ** (-1 / POW), p = C.K * W.r * cut(l / W.L) * (this.thin ? this.thin(X) : 1); if (r(3) >= p) return null; // the wind there and then rules out many before any wave is added up
    const c = this.crest(X, Z, t); if (r(3) >= p * this.steep(c.s)) return null; return { ...c, t, wide: l, run: runOf(l), life: lifeOf(l), fade: fadeOf(l), r5: r(5), r6: r(6) };
  }
  // Foam that whitecap c has at a resting place (X, Z) at time t, 0 to 1: the share of the water there that is white; o.hot: how much of it is the solid breaking front.
  foam(c: Cap, X: number, Z: number, t: number, o: { hot?: number } = {}) {
    o.hot = 0; const T = t - c.t; if (T < 0 || T > END * c.life + KEEP * c.fade) return 0; const x = X - c.X - this.drift[0] * T, z = Z - c.Z - this.drift[1] * T, l = c.wide, A = TAU * c.r5, B = TAU * c.r6, sin = Math.sin, th = thickOf(l), v = z * c.dx - x * c.dz, u = x * c.dx + z * c.dz, b = 2 * v / l; if (Math.abs(b) > 1.3 || u > c.run * 1.06 + 0.08 * l + 0.5 * th || u < -0.25 * l) return 0; const s = Math.min(END, T / c.life), f = s - 0.2 * s * s;
    const p = (u + l * (0.1 * b * b - 0.045 * sin(2.6 * b + A) - 0.028 * sin(5.9 * b + B)) - 0.5 * th * Math.abs(sin(v * Math.PI / (0.45 + 0.06 * l) + B + 0.9 * sin(2.1 * v + A)))) / c.run; if (p < 0 || p > f) return 0; // the middle runs ahead; rounded lobes in front with sharp dents between
    const sp = (1 - Math.sqrt(1 - 0.8 * p)) / 0.4, g = Math.sign(b), e = 1 + 0.12 * sin(8 * p + A + 2 * g) + 0.1 * sin(19 * p + B - 3 * g), edge = ss(0, 0.45, 1 - Math.abs(b) / (e * wideAt(sp))); if (!edge) return 0;
    const n = 1.5 + 0.35 * l, m = edge * ss(-0.95, -0.35, 0.6 * sin(TAU * v / n * 1.3 + B + 1.5 * sp) + 0.4 * sin(TAU * v / n * 3.1 + 3 * A) + 0.8 * ss(2.5, 1, l)); if (!m) return 0; // beads along the crest, with gaps between
    const old = T - sp * c.life; if (old > KEEP * c.fade) return 0; const a = 0.15 + 0.25 * l ** 0.7, V = v / a, H = u / a, q = 0.45 * sin(2.1 * V + 1.3 * sin(0.9 * H + A) + B) + 0.35 * sin(3.7 * V - 1.1 * H + A) + 0.3 * sin(5.9 * V + 2.3 * H + 2 * B + sin(3.1 * H)); // tears that stay put in the water, longer the way the front ran
    const thick = Math.max(0, 0.62 * Math.exp(-old / 0.7) + 0.33 * Math.exp(-old / (1.2 * c.fade)) - 0.0232) * (1 + Math.max(-1, q)), left = m * thick * (1 - 0.25 * thick); o.hot = T < END * c.life ? m * ss(1.25, 0.6, (f - p) * c.run / (th * (0.35 + 0.65 * edge))) * ss(1.5, 1.25, s) : 0; return Math.max(left, o.hot);
  }
  // Every whitecap whose foam may still show at time t in a box of resting places. size: of one class only
  list(x0: number, z0: number, x1: number, z1: number, t: number, size?: number) { const out: Cap[] = []; if (!this.on) return out; const k1 = Math.floor(t / SLOT); this.of.forEach((C, w) => { if (!C.slots || size !== undefined && size !== w) return; const m = C.reach + 0.5 * C.slots * SLOT, c = C.cell; for (let k = k1 - C.slots + 1; k <= k1; k++) for (let i = Math.floor((x0 - m) / c); i <= (x1 + m) / c; i++) for (let j = Math.floor((z0 - m) / c); j <= (z1 + m) / c; j++) { const q = this.cap(i, j, k, w); if (q && q.t <= t) out.push(q); } }); return out; }
}

// ---- the same on the GPU: every cell in view is an instance; those with a whitecap paint its foam into the view map (see VIEW_GLSL) ----
const f = (x: number) => Number.isInteger(x) ? x + '.0' : String(x);
const RULES = `
float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
${COVER_GLSL}
float wideAt(float s){return -1.6*s*s+2.24*s+.24;}`;
export const CAPS_VS = `#version 300 es
precision highp float;precision highp int;${RULES}${VIEW_GLSL}
in vec2 aP;
uniform vec4 uCx[6],uCz[6],uCk[6],uCp[6],uCo[6]; // of 24 waves: kx, kz, height times number, phase at this instant about the origin, omega
uniform vec4 uGa[${NMODE}],uGb[${NMODE}];uniform int uGn; // gusts, as in GUST_FS
uniform ivec4 uCi[3],uCj[3];uniform vec4 uCb[3],uCq[3]; // each class: first cell x z, how many across, instances before it | slots, slot now, seed | first cell's place from the origin, its size, K | l^-POW at both ends, reach
uniform vec2 uCt[${NQ}];              // rate and longest crest against wind
uniform vec4 uCa,uCc,uCd;             // time since this slot began, wavelength, 1 / spread of steepness, wind | heading, drift | thin: from, over, least; texels up
uniform vec4 uCe; // origin, texels across
uniform vec2 uCh; // height of the eye, m; angle one pixel covers
flat out vec4 vA,vB,vC,vD,vE; // vD: of a standing front: metres of sea hidden behind it, how much of a pixel it fills, its height, half its depth as drawn. vE: thickness of the front, a texel there, size of the tears
uint mixer(uint h){h=(h^(h>>16))*0x7feb352du;h=(h^(h>>15))*0x846ca68bu;return h^(h>>16);}
void main(){gl_Position=vec4(2,2,2,1);vA=vB=vC=vD=vE=vec4(0);
 int id=gl_InstanceID,w=id<uCi[1].w?0:id<uCi[2].w?1:2,n=id-uCi[w].w,ns=uCj[w].x,row=n/ns,di=row%uCi[w].z,dj=row/uCi[w].z,i=uCi[w].x+di,j=uCi[w].y+dj,k=uCj[w].y-n%ns;vec4 B=uCb[w],C=uCq[w];uint h0=uint(i)*0x8da6b343u^uint(j)*0xd8163841u^uint(k)*0xcb1ab31fu;float r[7];
 for(int q=0;q<7;q++)r[q]=float(mixer(h0^uint(q+16*(4*uCj[w].z+w))*0x165667b1u)>>8)/16777216.;
 float T=uCa.x+(float(n%ns)-r[0])*${f(SLOT)};if(T<0.)return; // seconds since it was born
 float l=pow(C.x+(C.y-C.x)*r[4],-1./${f(POW)}),life=.12+.4*sqrt(l),fade=min(3.8,1.4+.4*pow(l,.8)),run=.6*l/(1.+l/20.);if(T>1.5*life+${f(KEEP)}*fade)return;
 vec2 X=B.xy+(vec2(di,dj)+vec2(r[1],r[2]))*B.z,o=uCe.xy;float slack=l+${f(HOP + 0.6)}*uCa.y+.5*T;{vec2 e=X+o-uPv.xy;float d=length(e);if(d>C.z+slack||d>slack&&abs(atan(uPo.x*e.y-uPo.y*e.x,dot(uPo.xy,e)))*uPo.z>.5+asin(min(1.,slack/d))*uPo.z)return;} // out of view
 float g=0.;for(int m=0;m<uGn;m++){vec4 q=uGa[m];float p=dot(q.xy,X)+q.z+q.w*T;g+=sin(p)*uGb[m].z+cos(p)*uGb[m].w;}
 float U=uCa.w+g,x=clamp((U-${f(Q0)})/${f(DQ)},0.,${NQ - 1.001}),x0=floor(x);vec2 q0=mix(uCt[int(x0)],uCt[int(x0)+1],x-x0);
 float W=B.w*cover(U)*q0.x*(1.-ss(.7,1.25,l/q0.y))*(uCd.y>0.?mix(uCd.z,1.,ss(uCd.x,uCd.x-uCd.y,X.x+o.x)):1.);if(r[3]>=W)return; // the wind there and then rules out many before any wave is added up
 vec2 d=uCc.xy,F=vec2(0);float s=0.,big=.15*uCa.y;{float top=-1.;vec2 X0=X;for(int q=0;q<5;q++){vec2 x=X0+${f(HOP)}*uCa.y*(q==0?vec2(0):q==1?d:q==2?-d:q==3?vec2(-d.y,d.x):vec2(d.y,-d.x));float c=0.,e=0.;for(int m=0;m<6;m++){vec4 p=uCx[m]*x.x+uCz[m]*x.y+uCp[m]+uCo[m]*T;c+=dot(uCk[m],cos(p));e+=dot(uCk[m],sin(p));}e=c*c+e*e;if(e>top){top=e;X=x;}}} // to the strongest group near by
 for(int q=0;q<=${SLIDE};q++){float a=0.,b=0.;s=0.;F=vec2(0);for(int m=0;m<6;m++){vec4 p=uCx[m]*X.x+uCz[m]*X.y+uCp[m]+uCo[m]*T,c=uCk[m]*cos(p),u=uCx[m]*d.x+uCz[m]*d.y;s+=dot(c,vec4(1));a-=dot(uCk[m]*u,sin(p));b-=dot(c,u*u);F+=vec2(dot(c,uCx[m]),dot(c,uCz[m]));}
  if(q<${SLIDE})X+=d*(b<0.?clamp(-a/b,-big,big):a<0.?-big:big);}
 if(r[3]>=W*clamp((s*uCa.z-${f(STEEP)})/.7,0.,1.))return;
 float L=length(F),q=L>1e-9?dot(F,d)/L:0.;vec2 D=normalize(d+(L>1e-9?F/L-d:vec2(0))*ss(.2,.6,q));
 X+=o+uCc.zw*T;vec2 c=X+D*run*.5;float e=length(c-uPv.xy),tx=max(e/(uPo.z*uCe.z),(e+uPo.w)/(uPv.z*uCd.w)),grow=max(1.,1.5*tx/run),R=length(vec2(.63*l,.55*run+.18*l+.3))*grow+tx; // too small for the map's grain: drawn larger and fainter
 // over: height of the eye over the slope the front stands on. Far off that is the side of a swell and not flat water: taken for flat, a front hid 30 m of it and stood there as an upright white block
 vec2 m=polar(c)*2.-1.;float tall=.08*pow(l,.65),over=max(uCh.x-tall,.4)+.08*max(e-60.,0.),hide=T<1.5*life?min(tall*e/over,30.)*(1.-.55*ss(15.,40.,e)):0.,deep=e*e*uCh.y/over,thick=max(.35,.02*e);vD=hide>0.?vec4(max(hide,min(deep,60.)),min(1.,hide/max(deep,.01))/grow,tall,thick):vec4(0);
 float wx=e>R?asin(R/e)*uPo.z*2.:2.,v0=log(1.+max(0.,e-R-2.*vD.w)/uPo.w)*uPv.z,v1=log(1.+(e+R+vD.x+vD.w)/uPo.w)*uPv.z,fade1=ss(C.z,.67*C.z,e);
 vA=vec4(c-D*run*.5*grow,D);vB=vec4(T,life,fade,fade1/(grow*grow));vC=vec4(run*grow,l*grow,r[5]*6.2831853,r[6]*6.2831853);vD.yz*=fade1;vE=vec4(min(.9,.16+.05*l)*grow,tx,(.15+.25*pow(l,.7))*grow,ss(2.5,1.,l));gl_Position=vec4(e>R?m.x+wx*aP.x:aP.x*1.,mix(v0,v1,aP.y*.5+.5)*2.-1.,0,1);}`;
export const CAPS_FS = `#version 300 es
precision highp float;precision highp int;${RULES}${VIEW_GLSL}
flat in vec4 vA,vB,vC,vD,vE;uniform vec2 uCs;out vec4 o; // uCs: size of the map. The shape is that of Breakers.foam()
float arc(float v){float b=2.*v/vC.y;return vC.y*(.1*b*b-.045*sin(2.6*b+vC.z)-.028*sin(5.9*b+vC.w));}
float beads(float v,float p,float sp,out float edge){float b=2.*v/vC.y,g=sign(b),e=1.+.12*sin(8.*p+vC.z+2.*g)+.1*sin(19.*p+vC.w-3.*g),n=6.2831853*v/(1.5+.35*vC.y);edge=ss(0.,.45,1.-abs(b)/(e*wideAt(sp)));return edge>0.?edge*ss(-.95,-.35,.6*sin(n*1.3+vC.w+1.5*sp)+.4*sin(n*3.1+3.*vC.z)+.8*vE.w):0.;}
void main(){vec2 q=gl_FragCoord.xy/uCs;float a=(q.x-.5)/uPo.z,r=uPo.w*(exp(q.y/uPv.z)-1.);vec2 X=uPv.xy+r*vec2(uPo.x*cos(a)-uPo.y*sin(a),uPo.y*cos(a)+uPo.x*sin(a))-vA.xy;
 float v=X.y*vA.z-X.x*vA.w,u=dot(X,vA.zw),run=vC.x,s=min(1.5,vB.x/vB.y),f=s-.2*s*s,th=max(vE.x,1.5*vE.y),weak=vE.x/th,hot=0.,D=0.,fresh=0.,edge; // a front thinner than the map's grain is drawn wider and fainter
 float p=(u+arc(v)-.5*vE.x*weak*abs(sin(v*3.1415927/(.45+.06*vC.y)+vC.w+.9*sin(2.1*v+vC.z))))/run;
 if(p>=0.&&p<=f){float sp=(1.-sqrt(1.-.8*p))/.4,m=beads(v,p,sp,edge)*vB.w,old=vB.x-sp*vB.y;if(m>0.&&old<${f(KEEP)}*vB.z){float V=v/vE.z,H=u/vE.z,n=.45*sin(2.1*V+1.3*sin(.9*H+vC.z)+vC.w)+.35*sin(3.7*V-1.1*H+vC.z)+.3*sin(5.9*V+2.3*H+2.*vC.w+sin(3.1*H));
  D=max(0.,.62*exp(-old/.7)+.33*exp(-old/(1.2*vB.z))-.0232)*(1.+max(-1.,n));D*=m*(1.-.25*D);fresh=1.-old/(${f(KEEP)}*vB.z);if(vB.x<1.5*vB.y)hot=weak*m*ss(1.25,.6,(f-p)*run/(th*(.35+.65*edge)))*ss(1.5,1.25,s);}}
 float up=0.;if(vD.x>0.){ // the breaking front stands up out of the water: how far along the line of sight is it from here? k: metres, less than 0 if it lies beyond
  vec2 V=normalize(X+vA.xy-uPv.xy);float dv=V.y*vA.z-V.x*vA.w,du=dot(V,vA.zw),k=0.,c=v,F=f*run-.4*vE.x;for(int i=0;i<3;i++){c=v-k*dv;float g=u-k*du+arc(c)-F,m=-du-.8*c/vC.y*dv;k=clamp(k-g*(m<0.?-1.:1.)/max(abs(m),.02),-2.*vD.w,vD.x);}
  c=v-k*dv;float q=(u-k*du+arc(c)-F)/max(th,.3),w=beads(c,f,s,edge)*exp(-q*q)*ss(1.5,1.,s);w*=(.12+.88*ss(1.,.25,abs(2.*c/vC.y)))*(.55+.27*sin(2.3*c+vC.z)+.23*sin(6.1*c+vC.w));up=w*exp(-k*k/(vD.w*vD.w));hot=max(hot,max(vD.y*ss(0.,.5,w-.9*max(k,0.)/vD.x)*step(0.,k),min(1.,.5*vD.x/vD.w)*up*ss(-.5,.1,k/vD.w)*vB.w));up*=vD.z;}
 if(hot+D+up<=.004)discard;o=vec4(hot,max(D,hot),fresh,up);}`;
// Uniforms for CAPS_VS at time t; returns how many instances there are. box: of resting places. map: w h, texels; eye, pixel; boxes and reach, one for each class, if not all are to be drawn as far out.
export function capUniforms(gl: WebGL2RenderingContext, u: Record<string, WebGLUniformLocation>, B: Breakers, box: number[], t: number, map: MapBox) {
  const kx = new Float32Array(24), kz = new Float32Array(24), a = new Float32Array(24), p = new Float32Array(24), w = new Float32Array(24), ox = Math.round((box[0] + box[2]) / 2), oz = Math.round((box[1] + box[3]) / 2), slot = Math.floor(t / SLOT), I = new Int32Array(12), J = new Int32Array(12), P = new Float32Array(12), Q = new Float32Array(12);
  B.ids.forEach((i: number, n: number) => { const j = i * 7; kx[n] = B.w[j]; kz[n] = B.w[j + 1]; a[n] = B.w[j + 2] * B.w[j + 3]; w[n] = B.w[j + 5]; p[n] = (B.w[j] * ox + B.w[j + 1] * oz - B.w[j + 5] * t + B.w[j + 6]) % TAU; });
  gl.uniform4fv(u.uCx, kx); gl.uniform4fv(u.uCz, kz); gl.uniform4fv(u.uCk, a); gl.uniform4fv(u.uCp, p); gl.uniform4fv(u.uCo, w); const A = new Float32Array(NMODE * 4), C = new Float32Array(NMODE * 4), g = B.gust; gl.uniform1i(u.uGn, g.pack(ox, oz, t, A, C, [])); gl.uniform4fv(u.uGa, A); gl.uniform4fv(u.uGb, C);
  let n = 0; B.of.forEach((q, i: number) => { const [i0, j0, nx, nz] = cellsOf(q, map.boxes?.[i] || box); I.set([i0, j0, Math.max(1, nx), n], i * 4); J.set([Math.max(1, q.slots || 0), slot, B.seed, 0], i * 4); P.set([i0 * q.cell - ox, j0 * q.cell - oz, q.cell, q.K], i * 4); Q.set([q.pa ?? 1, q.pb ?? 1, map.reach?.[i] ?? 1e6, 0], i * 4); n += nx * nz * (q.slots || 0); });
  gl.uniform4iv(u.uCi, I); gl.uniform4iv(u.uCj, J); gl.uniform4fv(u.uCb, P); gl.uniform4fv(u.uCq, Q); gl.uniform2fv(u.uCt, B.table); gl.uniform4f(u.uCa, t - slot * SLOT, B.len, 1 / B.sig, B.U); gl.uniform4f(u.uCc, B.ca, B.sa, ...B.drift); const T = B.thin?.rule || [0, 0, 1]; gl.uniform4f(u.uCd, ...T, map.h); gl.uniform4f(u.uCe, ox, oz, map.w, 0); gl.uniform2f(u.uCh, map.eye ?? 1e3, map.pixel ?? 0); return n;
}
// First cell and how many each way, of one class over a box
export const cellsOf = (q: Cells, [x0, z0, x1, z1]: number[]) => { if (!q.slots) return [0, 0, 0, 0]; const m = q.reach + 0.5 * q.slots * SLOT, c = q.cell, i = Math.floor((x0 - m) / c), j = Math.floor((z0 - m) / c); return [i, j, Math.floor((x1 + m) / c) - i + 1, Math.floor((z1 + m) / c) - j + 1]; };

// ---- at a breaking wave ----
// Whitecaps on the water round a break, for a WaveField. The chop of src/rough.js is what breaks. Wind off the land needs a kilometre or two of water before it can raise any.
export function shoreCaps(F: WaveField) {
  const R = F.R, A = F.air, w = new Float64Array(R.w.length * 7), least = 1 - 0.95 * A.share, thin: Thin = x => least + (1 - least) * ss(-100, -2600, x); R.w.forEach((m, i: number) => w.set([m.kx, m.kz, m.k, R.on ? m.a : 0, m.om, m.om, m.p - Math.PI / 2], i * 7)); thin.rule = [-100, 2500, least]; thin.most = thin(-1300); // the most that can be in reach: with fewer to come, fewer cells need asking
  return new Breakers({ w, gust: gustOf(F), head: Math.atan2(R.sin, R.cos), U: A.kn * 0.514444, seed: F.s.seed, peak: 14, thin });
}
// Share of the white that is not in the map at r metres from the eye: each class of whitecaps is drawn only so far out. uCapR: how far. uCapS: its share of the cover.
export const BEYOND_GLSL = `uniform vec3 uCapR,uCapS;float beyond(float r){return 1.-dot(uCapS,1.-smoothstep(.67*uCapR,uCapR,vec3(r)));}`;
// For the water's pixel shader: how much more or less rippled the water at p is than usual, foam left by whitecaps, breaking fronts, and how white the sea is beyond the map. One read, two while whitecaps are about.
export const WIND_GLSL = `${VIEW_GLSL}uniform highp sampler2D uGust,uCaps;uniform vec4 uPc,uSk;uniform vec2 uPe; // uSk: wind m/s, thin: from, over, least
${BEYOND_GLSL}
float wss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
${COVER_GLSL}
vec4 windOn(vec2 p){vec2 q=polar(p),g=(textureLod(uGust,clamp(q,.002,.998),0.).yz-uPe.y)/uPe.x;vec4 a=vec4(clamp(1.+g.x,.15,2.4),0,0,0);if(uPc.z<.5)return a;
 float w=wss(.98,.86,length(p-uPv.xy)/uPc.y);if(w>0.){vec4 k=textureLod(uCaps,vec2(q.x,q.y*uPc.x/uPv.z),0.);a.yz=k.gr*w;}a.w=beyond(length(p-uPv.xy))*cover(uSk.x*(1.+g.y))*mix(uSk.w,1.,wss(uSk.y,uSk.y-uSk.z,p.x));return a;}`;
