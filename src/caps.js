// Whitecaps. Each is born on a steep crest of the drawn waves, runs ahead for a second or two as a breaking front, and leaves a patch of foam that the water carries and that fades. docs/SEA.md.
// There is no list to keep: time and the sea are cut into cells, and a cell's whole numbers decide whether a whitecap starts there, so any instant can be asked for by itself. The GPU works out the same ones.
// How many: cover follows the wind, W = 3.18e-5 (U - 3.70)^3 up to about 10 m/s and 4.82e-6 (U + 1.98)^3 above (Callaghan and others 2008), with U the lagged wind of the gust field at that very place and moment.
import { VIEW_GLSL, NMODE, gustOf } from './gust.js';
const G = 9.81, TAU = 2 * Math.PI, clamp = (x, a, b) => x < a ? a : x > b ? b : x, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const ONSET = 3.7, cover = U => U > ONSET ? 0.01 * Math.min(3.18e-3 * (U - ONSET) ** 3, 4.82e-4 * (U + 1.98) ** 3) : 0;
export const COVER_GLSL = `float cover(float u){return u>${ONSET}?.01*min(3.18e-3*pow(u-${ONSET},3.),4.82e-4*pow(u+1.98,3.)):0.;}`;
export const OTHERS = { 'Monahan & O\'Muircheartaigh 1980': U => 3.84e-6 * U ** 3.41, 'Schwendeman & Thomson 2015': U => U > 3.87 ? 2.81e-5 * (U - 3.87) ** 2.76 : 0 }; // to compare with
const SLOT = 2, STEEP = 1, NB = 24, SLIDE = 4, RISE = 0.425, WIDE = 0.8, SWEPT = 0.774 * 0.775, END = 1.5, KEEP = 3.2, TALL = 0.04;
// SLOT: s, length of a cell in time. STEEP: spreads; flatter crests never break. NB: waves that count. SLIDE: steps from a random point to the crest. RISE: how far a front runs if it kept its first speed, over wavelength: 0.85 of the
// wave's speed for half a period. WIDE: longest crest over wavelength. SWEPT: integral of crest length and speed over a life, times the mean of the soft edge. END, KEEP: when breaking stops, in lives, and when foam is gone, in fading times.
// TALL: how high the white water of a breaking front stands, over wavelength (chosen: about half the height of the wave that breaks, 10 to 60 cm). From low down that is nearly all one sees of a whitecap.
// 32-bit whole-number noise, the same to the last bit in both languages
const mixer = h => { h = Math.imul(h ^ (h >>> 16), 0x7feb352d); h = Math.imul(h ^ (h >>> 15), 0x846ca68b); return (h ^ (h >>> 16)) >>> 0; };
export const roll = (i, j, k, n) => (mixer(Math.imul(i, 0x8da6b343) ^ Math.imul(j, 0xd8163841) ^ Math.imul(k, 0xcb1ab31f) ^ Math.imul(n, 0x165667b1)) >>> 8) / 16777216;
const sizeOf = u => 0.55 + 1.35 * u ** 2.6, fadeOf = q => 2.5 * (0.65 + 0.5 * q), BIG = 1.9; // small ones are many; foam of a big one lasts longer (Callaghan 2012: 1.4 to 4.8 s, averages over periods)
const wideAt = s => -1.6 * s * s + 2.24 * s + 0.24; // length of the breaking crest through its life (Kleiss and Melville 2011)

export class Breakers {
  // w: rows of kx kz k a sigma omega phase, crest at phase 0. head: where the wind goes. thin(x): share of the usual number at a place, for water in the lee of land.
  constructor({ w, gust, head, U, seed = 1, peak = 20, current = [0, 0], thin = null, size = 1 }) {
    const ca = Math.cos(head), sa = Math.sin(head), along = current[0] * ca + current[1] * sa, len = size * Math.min(0.8 * peak, 2.8 + 6 * ss(4, 17, U - along)), ka = i => w[i * 7 + 2] * w[i * 7 + 3];
    const ids = Array.from({ length: w.length / 7 }, (_, i) => i).filter(i => ka(i) && TAU / w[i * 7 + 2] > 0.6 * len).sort((a, b) => ka(b) - ka(a)).slice(0, NB); // the steepest waves that are not much shorter than those that break
    Object.assign(this, { ids, w, gust, ca, sa, seed, along, U: U - along, thin, on: false, g: {}, sig: Math.sqrt(ids.reduce((q, i) => q + ka(i) ** 2 / 2, 0)) }); if (!ids.length || cover(this.U + 3 * gust.sigma) < 2e-6) return;
    this.on = true; this.len = len; this.life = 0.5 * Math.sqrt(TAU * this.len / G); // length of the waves that break, m, and how long one of them breaks, s
    let I = 0; for (let i = 0; i < 64; i++) { const q = sizeOf((i + 0.5) / 64); I += RISE * WIDE * SWEPT * (this.len * q) ** 2 * fadeOf(q) * (1 - Math.exp(-KEEP)) / 64; } this.I = I; // m2 s of foam from one whitecap, on average
    const ref = Math.max(cover(this.U + 0.8 * gust.sigma + 0.3), 1e-6) * (thin?.most ?? 1); this.cell = clamp(Math.sqrt(0.1 * I / (ref * SLOT)), 3, 150); this.slots = Math.ceil((END * this.life * Math.sqrt(BIG) + KEEP * fadeOf(BIG)) / SLOT) + 1; this.drift = [0.03 * U * ca + current[0], 0.03 * U * sa + current[1]];
    // How steep the crests are that a random point slides to, measured once on this very sea, so that the right share breaks. A little is lost where the chance would pass 1; that is made up.
    const N = 600, h = Array.from({ length: N }, (_, i) => Math.max(0, this.crest(roll(i, 1, 0, 9) * 4000, roll(i, 2, 0, 9) * 4000, roll(i, 3, 0, 9) * 900).s - STEEP) ** 2), goal = ref / I * this.cell ** 2 * SLOT; let K = goal / (h.reduce((a, b) => a + b, 0) / N);
    for (let i = 0; i < 6; i++) K *= goal / Math.max(1e-12, h.reduce((a, b) => a + Math.min(1, K * b), 0) / N); this.K = K / ref; this.most = Math.max(0, ids.reduce((q, i) => q + ka(i), 0) / this.sig - STEEP) ** 2; // most: with every wave in step
  }
  // From (X, Z) along the wind to the nearest crest of the wave field weighted by steepness: where the water is squeezed most. s: how steep, in spreads. dx, dz: the way that crest faces.
  crest(X, Z, t) {
    const { w, ids, ca, sa } = this, big = 0.15 * this.len; let s = 0, fx = 0, fz = 0;
    for (let n = 0; n <= SLIDE; n++) { let a = 0, b = 0; s = fx = fz = 0; for (const i of ids) { const j = i * 7, kx = w[j], kz = w[j + 1], p = kx * X + kz * Z - w[j + 5] * t + w[j + 6], q = w[j + 2] * w[j + 3], c = q * Math.cos(p), u = kx * ca + kz * sa; s += c; a -= q * u * Math.sin(p); b -= c * u * u; fx += c * kx; fz += c * kz; }
      if (n < SLIDE) { const d = b < 0 ? clamp(-a / b, -big, big) : a < 0 ? -big : big; X += d * ca; Z += d * sa; } }
    const l = Math.hypot(fx, fz), d = l > 1e-9 ? (fx * ca + fz * sa) / l : 0, k = ss(0.2, 0.6, d); fx = ca + (l > 1e-9 ? fx / l - ca : 0) * k; fz = sa + (l > 1e-9 ? fz / l - sa : 0) * k; const m = Math.hypot(fx, fz); return { X, Z, s: s / this.sig, dx: fx / m, dz: fz / m };
  }
  // The whitecap of cell (i, j) in slot k, or null. X, Z: where the water rests that it starts on; t: when.
  cap(i, j, k) {
    const r = n => roll(i, j, k, n + 16 * this.seed), t = (k + r(0)) * SLOT, X = (i + r(1)) * this.cell, Z = (j + r(2)) * this.cell, p = this.K * cover(this.U + this.gust.at(X, Z, t, this.g).b) * (this.thin ? this.thin(X) : 1); if (r(3) >= p * this.most) return null; // the wind there and then rules out most cells near land before any wave is added up
    const c = this.crest(X, Z, t), h = Math.max(0, c.s - STEEP) ** 2; if (r(3) >= p * h) return null;
    const q = sizeOf(r(4)); return { ...c, t, q, run: RISE * this.len * q, wide: WIDE * this.len * q, life: this.life * Math.sqrt(q), fade: fadeOf(q), r5: r(5), r6: r(6) };
  }
  // Foam that whitecap c has at a resting place (X, Z) at time t, 0 to 1; o.hot: how much of it is the breaking front.
  foam(c, X, Z, t, o = {}) {
    o.hot = 0; const T = t - c.t; if (T < 0) return 0; const x = X - c.X - this.drift[0] * T, z = Z - c.Z - this.drift[1] * T, b = (z * c.dx - x * c.dz) / c.wide, p = (x * c.dx + z * c.dz) / c.run + 0.6 * b * b, s = Math.min(END, T / c.life), f = s - 0.2 * s * s; // the middle of the front runs ahead
    if (p < 0 || p > f) return 0; const sp = (1 - Math.sqrt(1 - 0.8 * p)) / 0.4, e = 1 + 0.25 * Math.sin(8 * p + TAU * c.r5 + 2 * Math.sign(b)) + 0.2 * Math.sin(19 * p + TAU * c.r6 - 3 * Math.sign(b)); const edge = ss(0, 0.45, 1 - Math.abs(b) / (0.5 * e * wideAt(sp))); if (!edge) return 0;
    const old = T - sp * c.life; if (old > KEEP * c.fade) return 0; o.hot = T < END * c.life ? edge * Math.exp(-(f - p) / 0.12) : 0; return edge * Math.exp(-old / c.fade);
  }
  // Every whitecap whose foam may still show at time t in a box of resting places.
  list(x0, z0, x1, z1, t) { const out = []; if (!this.on) return out; const m = this.len * 2 + 0.5 * this.slots * SLOT, c = this.cell, k1 = Math.floor(t / SLOT); for (let k = k1 - this.slots + 1; k <= k1; k++) for (let i = Math.floor((x0 - m) / c); i <= (x1 + m) / c; i++) for (let j = Math.floor((z0 - m) / c); j <= (z1 + m) / c; j++) { const q = this.cap(i, j, k); if (q && q.t <= t) out.push(q); } return out; }
}

// ---- the same on the GPU: every cell in view is an instance; those with a whitecap paint its foam into the view map (see VIEW_GLSL) ----
const f = x => Number.isInteger(x) ? x + '.0' : String(x);
const RULES = `
float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
${COVER_GLSL}
float wideAt(float s){return -1.6*s*s+2.24*s+.24;}`;
export const CAPS_VS = `#version 300 es
precision highp float;precision highp int;${RULES}${VIEW_GLSL}
in vec2 aP;
uniform vec4 uCx[6],uCz[6],uCk[6],uCp[6],uCo[6]; // of 24 waves: kx, kz, height times number, phase at this instant about the origin, omega
uniform vec4 uGa[${NMODE}],uGb[${NMODE}];uniform int uGn; // gusts, as in GUST_FS
uniform float uCm;uniform ivec4 uCi;uniform ivec4 uCj;  // first cell x z, how many across, seed | slot now, slots, origin's cell x z
uniform vec4 uCa,uCb,uCc,uCd;         // cell, time since this slot began, wavelength, life | K, 1 / spread of steepness, wind, texels across | heading, drift | thin: from, over, least; texels up
uniform vec2 uCh; // height of the eye, m; angle one pixel covers
flat out vec4 vA,vB,vC;flat out vec4 vD; // vD: of a standing front: metres of sea hidden behind it, how much of a pixel it fills, its height, half its depth as drawn
uint mixer(uint h){h=(h^(h>>16))*0x7feb352du;h=(h^(h>>15))*0x846ca68bu;return h^(h>>16);}
void main(){gl_Position=vec4(2,2,2,1);vA=vB=vC=vD=vec4(0);
 int n=gl_InstanceID,row=n/uCj.y,i=uCi.x+row%uCi.z,j=uCi.y+row/uCi.z,k=uCj.x-n%uCj.y;uint h0=uint(i)*0x8da6b343u^uint(j)*0xd8163841u^uint(k)*0xcb1ab31fu;float r[7];
 for(int q=0;q<7;q++)r[q]=float(mixer(h0^uint(q+16*uCi.w)*0x165667b1u)>>8)/16777216.;
 float T=uCa.y+(float(n%uCj.y)-r[0])*${f(SLOT)};if(T<0.)return; // seconds since it was born
 float size=.55+1.35*pow(r[4],2.6),fade=2.5*(.65+.5*size),life=uCa.w*sqrt(size),run=${f(RISE)}*uCa.z*size,wide=${f(WIDE)}*uCa.z*size;if(T>1.5*life+${f(KEEP)}*fade)return;
 vec2 X=(vec2(i-uCj.z,j-uCj.w)+vec2(r[1],r[2]))*uCa.x,o=vec2(uCj.zw)*uCa.x;{vec2 e=X+o-uPv.xy;float l=length(e);if(l>uPv.w||(abs(atan(uPo.x*e.y-uPo.y*e.x,dot(uPo.xy,e)))*uPo.z>.5+uCa.z*3.*uPo.z/max(l,.1)&&l>uCa.z*3.))return;} // out of view
 float g=0.;for(int m=0;m<uGn;m++){vec4 q=uGa[m];float p=dot(q.xy,X)+q.z+q.w*T;g+=sin(p)*uGb[m].z+cos(p)*uGb[m].w;}
 float W=cover(uCb.z+g);W*=uCd.y>0.?mix(uCd.z,1.,ss(uCd.x,uCd.x-uCd.y,X.x+o.x)):1.;if(r[3]>=uCb.x*W*uCm)return; // the wind there and then rules out most cells before any wave is added up
 vec2 d=uCc.xy,F=vec2(0);float s=0.,big=.15*uCa.z;
 for(int q=0;q<=${SLIDE};q++){float a=0.,b=0.;s=0.;F=vec2(0);for(int m=0;m<6;m++){vec4 p=uCx[m]*X.x+uCz[m]*X.y+uCp[m]+uCo[m]*T,c=uCk[m]*cos(p),u=uCx[m]*d.x+uCz[m]*d.y;s+=dot(c,vec4(1));a-=dot(uCk[m]*u,sin(p));b-=dot(c,u*u);F+=vec2(dot(c,uCx[m]),dot(c,uCz[m]));}
  if(q<${SLIDE})X+=d*(b<0.?clamp(-a/b,-big,big):a<0.?-big:big);}
 float h=max(0.,s*uCb.y-${f(STEEP)});h*=h;
 if(r[3]>=uCb.x*W*h)return;
 float l=length(F),q=l>1e-9?dot(F,d)/l:0.;vec2 D=normalize(d+(l>1e-9?F/l-d:vec2(0))*ss(.2,.6,q));
 X+=o+uCc.zw*T;vec2 c=X+D*run*.35;float R=.5*length(vec2(run*1.1,wide*1.35)),e=length(c-uPv.xy),tx=max(e/(uPo.z*uCb.w),(e+uPo.w)/(uPv.z*uCd.w)),grow=max(1.,1.3*tx/min(run,wide)); // too small for the map's grain: drawn larger and fainter
 R=R*grow+tx;vec2 m=polar(c)*2.-1.;float tall=${f(TALL)}*uCa.z*size,hide=T<1.5*life?min(tall*e/max(uCh.x-tall,.4),30.):0.,deep=e*e*uCh.y/max(uCh.x-tall,.4),thick=max(.4,.02*e);vD=hide>0.?vec4(max(hide,min(deep,60.)),min(1.,hide/max(deep,.01))/grow,tall,thick):vec4(0);
 float wx=e>R?asin(R/e)*uPo.z*2.:2.,v0=log(1.+max(0.,e-R-2.*vD.w)/uPo.w)*uPv.z,v1=log(1.+(e+R+vD.x+vD.w)/uPo.w)*uPv.z;
 vA=vec4(c-D*run*.35*grow,D);vB=vec4(T,life,fade,1./(grow*grow));vC=vec4(run*grow,wide*grow,r[5]*6.2831853,r[6]*6.2831853);gl_Position=vec4(e>R?m.x+wx*aP.x:aP.x*1.,mix(v0,v1,aP.y*.5+.5)*2.-1.,0,1);}`;
export const CAPS_FS = `#version 300 es
precision highp float;precision highp int;${RULES}${VIEW_GLSL}
flat in vec4 vA,vB,vC;flat in vec4 vD;uniform vec2 uCs;out vec4 o; // uCs: size of the map
float edge(float b,float p,float sp){float e=1.+.25*sin(8.*p+vC.z+2.*sign(b))+.2*sin(19.*p+vC.w-3.*sign(b));return ss(0.,.45,1.-abs(b)/(.5*e*wideAt(sp)));} // ragged ends
void main(){vec2 q=gl_FragCoord.xy/uCs;float a=(q.x-.5)/uPo.z,r=uPo.w*(exp(q.y/uPv.z)-1.);vec2 X=uPv.xy+r*vec2(uPo.x*cos(a)-uPo.y*sin(a),uPo.y*cos(a)+uPo.x*sin(a))-vA.xy;
 float s=min(1.5,vB.x/vB.y),f=s-.2*s*s,b=(X.y*vA.z-X.x*vA.w)/vC.y,u=dot(X,vA.zw)/vC.x,p=u+.6*b*b,hot=0.,D=0.,fresh=0.;
 if(p>=0.&&p<=f){float sp=(1.-sqrt(1.-.8*p))/.4,w=edge(b,p,sp)*vB.w,old=vB.x-sp*vB.y;if(old<${f(KEEP)}*vB.z){D=exp(-old/vB.z)*w;fresh=1.-old/(${f(KEEP)}*vB.z);if(vB.x<1.5*vB.y)hot=exp(-(f-p)/.12)*w;}}
 float up=0.;if(vD.x>0.){ // the breaking front stands up out of the water: how far along the line of sight is it from here? k: metres, less than 0 if it lies beyond
  vec2 V=normalize(X+vA.xy-uPv.xy);float db=(V.y*vA.z-V.x*vA.w)/vC.y,du=dot(V,vA.zw)/vC.x,k=0.,c=b;for(int i=0;i<3;i++){c=b-k*db;float g=u-k*du+.6*c*c-f+.06,m=-du-1.2*c*db;k=clamp(k-g*(m<0.?-1.:1.)/max(abs(m),.02),-2.*vD.w,vD.x);}
  c=b-k*db;float q=u-k*du+.6*c*c,w=edge(c,f-.06,s)*exp(-pow((q-f+.06)/.14,2.))*ss(1.5,1.,vB.x/vB.y);w*=min(1.,1.6-1.6*abs(c)/max(.1,wideAt(s)))*(.66+.2*sin(9.*c+vC.z)+.14*sin(23.*c+vC.w));up=w*exp(-k*k/(vD.w*vD.w));hot=max(hot,max(vD.y*ss(0.,.5,w-.9*max(k,0.)/vD.x)*step(0.,k),min(1.,.5*vD.x/vD.w)*up));up*=vD.z;}
 if(hot+D+up<=.004)discard;o=vec4(hot,D,fresh,up);}`;
// Uniforms for CAPS_VS at time t about cell-aligned origin; returns how many instances there are.
export function capUniforms(gl, u, B, box, t, map, most) {
  const c = B.cell, kx = new Float32Array(24), kz = new Float32Array(24), a = new Float32Array(24), p = new Float32Array(24), w = new Float32Array(24), m = B.len * 2; let [x0, z0, x1, z1] = box; const i0 = Math.floor((x0 - m) / c), j0 = Math.floor((z0 - m) / c), nx = Math.floor((x1 + m) / c) - i0 + 1, nz = Math.floor((z1 + m) / c) - j0 + 1, oi = Math.round((x0 + x1) / 2 / c), oj = Math.round((z0 + z1) / 2 / c), slot = Math.floor(t / SLOT);
  B.ids.forEach((i, n) => { const j = i * 7; kx[n] = B.w[j]; kz[n] = B.w[j + 1]; a[n] = B.w[j + 2] * B.w[j + 3]; w[n] = B.w[j + 5]; p[n] = (B.w[j] * oi * c + B.w[j + 1] * oj * c - B.w[j + 5] * t + B.w[j + 6]) % TAU; });
  gl.uniform4fv(u.uCx, kx); gl.uniform4fv(u.uCz, kz); gl.uniform4fv(u.uCk, a); gl.uniform4fv(u.uCp, p); gl.uniform4fv(u.uCo, w); const A = new Float32Array(NMODE * 4), C = new Float32Array(NMODE * 4), g = B.gust; gl.uniform1i(u.uGn, g.pack(oi * c, oj * c, t, A, C, [])); gl.uniform4fv(u.uGa, A); gl.uniform4fv(u.uGb, C);
  gl.uniform4i(u.uCi, i0, j0, nx, B.seed); gl.uniform4i(u.uCj, slot, B.slots, oi, oj); gl.uniform4f(u.uCa, c, t - slot * SLOT, B.len, B.life); gl.uniform1f(u.uCm, B.most); gl.uniform4f(u.uCb, B.K, 1 / B.sig, B.U, map.w); gl.uniform4f(u.uCc, B.ca, B.sa, ...B.drift); const T = B.thin?.rule || [0, 0, 1]; gl.uniform4f(u.uCd, ...T, map.h); gl.uniform2f(u.uCh, map.eye ?? 1e3, map.pixel ?? 0); return nx * nz * B.slots;
}
export const SLOTS = SLOT;

// ---- at a breaking wave ----
// Whitecaps on the water round a break, for a WaveField. The chop of src/rough.js is what breaks. Wind off the land needs a kilometre or two of water before it can raise any.
export function shoreCaps(F) {
  const R = F.R, A = F.air, w = new Float64Array(R.w.length * 7), least = 1 - 0.95 * A.share, thin = x => least + (1 - least) * ss(-100, -2600, x); R.w.forEach((m, i) => w.set([m.kx, m.kz, m.k, R.on ? m.a : 0, m.om, m.om, m.p - Math.PI / 2], i * 7)); thin.rule = [-100, 2500, least]; thin.most = thin(-1300); // the most that can be in reach: with fewer to come, fewer cells need asking
  return new Breakers({ w, gust: gustOf(F), head: Math.atan2(R.sin, R.cos), U: A.kn * 0.514444, seed: F.s.seed, peak: 14, thin });
}
// For the water's pixel shader: how much more or less rippled the water at p is than usual, foam left by whitecaps, breaking fronts, and how white the sea is beyond the map. One read, two while whitecaps are about.
export const WIND_GLSL = `${VIEW_GLSL}uniform sampler2D uGust,uCaps;uniform vec4 uPc,uSk;uniform vec2 uPe; // uSk: wind m/s, thin: from, over, least
float wss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
${COVER_GLSL}
vec4 windOn(vec2 p){vec2 q=polar(p),g=(textureLod(uGust,clamp(q,.002,.998),0.).yz-uPe.y)/uPe.x;vec4 a=vec4(clamp(1.+g.x,.15,2.4),0,0,0);if(uPc.z<.5)return a;
 float w=wss(.98,.86,length(p-uPv.xy)/uPc.y);if(w>0.){vec4 k=textureLod(uCaps,vec2(q.x,q.y*uPc.x/uPv.z),0.);a.yz=k.gr*w;}a.w=(1.-w)*cover(uSk.x*(1.+g.y))*mix(uSk.w,1.,wss(uSk.y,uSk.y-uSk.z,p.x));return a;}`;
