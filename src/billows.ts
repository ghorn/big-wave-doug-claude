// Lumps of whitewater: swellings that burst out of a broken wave, grow, sink and are replaced. They move the drawn surface and everything on it, the same on the CPU and the GPU. docs/NAZARE.md
// Two sizes of lump, each on a grid of cells over S (along the section: forward from the crest and down the front) and z. A cell holds one lump at a time, at a place, width and strength drawn for each of its lives.
// The nine nearest lumps are joined by a smooth maximum: round heads with creases between them. Whole-number hashes, so that both sides draw the same numbers.
// Settings per break (src/breaks.js, billows): size: how far the largest stand out, in L; cell: width of a cell of the large ones, in L. All assumed, but for Nazare's, which are read off film.
import { LM, META } from './layout.js';
import type { Billows } from './breaks.js';
import type { WaveField, Wave, Joint } from './field.js';
const G2 = 0.42, W2 = 0.42, LEVEL = 0.52, LIFE = [2.3, 1.15], RUN = 0.3, C1 = 0.7548777, C2 = 0.5698403; // small lumps: their size and strength beside the large ones; what is taken off so that the mean surface stays; lives in sqrt(L / g); speed down the front in sqrt(gL)
const OUT = 0.7, NEAR = [0.25, 0.75], WIDE = [0.45, 0.92];
const clamp = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x, ss = (a: number, b: number, x: number) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const hash = (a: number, b: number, c: number) => { let h = Math.imul(a, 0x9E3779B1) ^ Math.imul(b, 0x85EBCA77) ^ Math.imul(c, 0xC2B2AE3D); h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D); h ^= h >>> 12; h = Math.imul(h, 0x297A2D39); return (h ^ h >>> 15) >>> 0; };
export const BILLOW_TOP = 9 ** 0.25 * (1 + W2) - LEVEL, BILLOW_FROM = LM.crest - 12; // nothing can stand out further than BILLOW_TOP times size, all nine at full strength on one spot (the usual most is 1); first column that has any
// The same, closer: of nine lumps with their middles somewhere in cells of their own, and none wider than a cell, not all can stand on one spot. Worst is a spot on the side of a cell: two on it, four half a cell away. Their fourth powers add up to 4.04 at most, not 9.
export const BILLOW_MOST = 4.1 ** 0.25 * (1 + W2) - LEVEL;
// Height of the lumps over size, about -LEVEL to BILLOW_TOP. S and z in L, T in sqrt(L / g).
export function heads(cell: number, seed: number, S: number, z: number, T: number) {
  let h = -LEVEL; for (let o = 0; o < 2; o++) { const l = o ? cell * G2 : cell, u = (S - RUN * T) / l, v = z / l, i0 = Math.floor(u), k0 = Math.floor(v); let sum = 0;
    for (let i = i0 - 1; i <= i0 + 1; i++) for (let k = k0 - 1; k <= k0 + 1; k++) {
      const f = i * C1 + k * C2, a = T / LIFE[o] + f - Math.floor(f), n = Math.floor(a), q = a - n, H = hash(i, k, seed * 131 + n * 2 + o), r = 0.75 + (H >>> 16 & 255) / 1020, x = u - i - (H & 255) / 255, y = v - k - (H >>> 8 & 255) / 255, d = (x * x + y * y) / (r * r); if (d >= 1) continue;
      const b = (0.6 + (H >>> 24) / 637.5) * (q < 0.3 ? ss(0, 0.3, q) : 1 - ss(0.3, 1, q)) * (1 - d * d * (3 - 2 * d)), c = b * b; sum += c * c; }
    h += (o ? W2 : 1) * Math.sqrt(Math.sqrt(sum)); } return h;
}
// The roller. Where the landed lip meets flat water the splash of the solved section comes late and low, so the water just ahead of the foot is lifted here towards the height of the crest: roll times that height at the full.
// UP: clock units after the landing between which it rises, DOWN: between which it is let go, when the wave itself has fallen into the front. FROM, TO: where it begins and ends, in L ahead of the foot.
const UP = [0.05, 0.75], DOWN = [1.9, 3.6], FROM = [-0.05, 0.26], TO = [0.14, 0.58];
// How high it gets at each place along the wave, as a share of the crest's height: level, then two waves of swing, turns per L, turns per clock unit, turns per wave. Without them its top is a table with a straight rim.
const TOP = [1.02, 0.19, 3.1, -0.9, 1.9, 0.1, 7.9, 1.3, 0.7], topAt = (z: number, T: number, i: number) => TOP[0] + TOP[1] * Math.sin(TOP[2] * z + TOP[3] * T + TOP[4] * i) + TOP[5] * Math.sin(TOP[6] * z + TOP[7] * T + TOP[8] * i);
export const ROLL_TOP = TOP[0] + TOP[1] + TOP[5]; // the highest it can get, in heights of the crest. The swing with time is the same along the whole wave at any instant, so it adds nothing to the slope (billowRoll.y); the speed of the water takes it from billow() itself, a moment later
// Settings of a break that change how lively they are. life: a factor on LIFE. run: speed down the front, instead of RUN. keep: share of their strength that is left from 9 units after the landing on; it falls from 3. burst: how much stronger they are in the splash, up to 2 to 4 units after the landing; below 0: how much weaker, where a wave only crumbles. foot: how much further down and ahead they reach, in L, so that the foot of the wall moves with them. late: how many clock units later than UP the roller is at the full: it begins at once, or a thin jet of the solved section would stand there bare, but climbs slowly, so that the falling water is seen to hit before its splash stands in front of it. wide: they reach further towards the shoulder (WIDE instead of NEAR, on the scale of j.open), where the wave has long broken there: without them its back was a smooth white hill.
// crest: clock units after the landing until they have grown on the crest and behind it, which is green water for a while yet; 0: at once.
export const lively = (b: Billows | null | undefined): [life: number, run: number, keep: number, burst: number, foot: number, late: number, near: [number, number], crest: number] => [b?.life ?? 1, b?.run ?? RUN, b?.keep ?? 0.55, b?.burst ?? 0, b?.foot ?? 0, b?.late ?? 0, b?.wide ? WIDE as [number, number] : NEAR as [number, number], b?.crest ?? 0];
// How strong they are. The first part belongs to the slice (billowing(), kept on the joints object j), the second to the place in it.
// None before the lip lands, none where lip and foot meet, or a slit would open there, none on the falling sheet while there is air under it (shut), and none ahead of the whitewater. lead: how far the whitewater reaches ahead of the foot of the lip, in L, from the atlas (META, 5).
export function billowing(field: WaveField, w: Wave, j: Joint) {
  j.billow = j.yc = j.fx = j.fy = j.lead = j.shut = j.roll = j.foot = 0; j.ripe = 1; const p = j.te - w.td; if (!field.billows || !(p > 0.05)) return;
  const m = (c: number) => field.fetch(META, j.row, j, c); j.billow = field.billows.size * (1 + lively(field.billows)[3] * (1 - ss(2, 4, p))) * ss(0.05, 0.6 - 0.6 * lively(field.billows)[3], p) * (1 - (1 - lively(field.billows)[2]) * ss(3, 9, p)) * j.push * (1 - ss(...lively(field.billows)[6], j.open));
  j.yc = w.L * j.amp * m(1); j.fx = j.crest + w.L * m(2); j.fy = w.L * j.amp * m(3); j.lead = m(5); j.foot = lively(field.billows)[4]; j.shut = ss(0.6, 1.4, p); j.ripe = lively(field.billows)[7] ? ss(0.4 * lively(field.billows)[7], lively(field.billows)[7], p) : 1; j.roll = (field.billows.roll || 0) * ss(UP[0], UP[1] + lively(field.billows)[5], p) * (1 - ss(DOWN[0], DOWN[1], p)) * j.push * (1 - ss(0.25, 0.75, j.open));
}
// How far the lumps move the surface at column c of a slice, along its normal, in metres. x, y: the smooth section there. On the fallen lip they only stand out, from creases that lie on it (OUT: how far, beside elsewhere; more than .74 would pass BILLOW_MOST): pressed in, it went deeper than it is thick, and the roof of the tube came up through it as a dark slab, like a rock.
export function billow(field: WaveField, w: Wave, j: Joint, c: number, x: number, y: number, z: number, t: number) {
  if (!strength(field, w, j, c, x, y)) return 0; const L = w.L, { A, R } = part, [life, run] = lively(field.billows), T = (t - w.T) / w.tu; let h = heads(field.billows!.cell, w.i + 7, (x - j.crest + j.yc - y) / L - (run - RUN / life) * T, z / L, T / life); if (c <= LM.tip) h += ss(LM.crest - 4, LM.crest + 6, c) * (OUT * (h + LEVEL) - h); return j.billow * Math.max(A, R) * L * h + R * Math.max(0, j.yc * topAt(z / L, T, w.i + 7) - y);
}
// The most they can move it there, whatever lump is on it.
export function billowMost(field: WaveField, w: Wave, j: Joint, c: number, x: number, y: number) { return strength(field, w, j, c, x, y) ? j.billow * Math.max(part.A, part.R) * w.L * BILLOW_MOST + part.R * Math.max(0, j.yc * ROLL_TOP - y) : 0; }
// The same without knowing how high the section is there, only that it is no more than 0.1 L under water, and its x only to within play: never less than billowMost(), and much cheaper. A question about one place throws most columns out with it, before their section is worked out.
export function billowCap(j: Joint, L: number, c: number, x: number, play: number) {
  if (c > LM.tip && c < 142 || c < BILLOW_FROM) return 0; const d = (x - play - j.fx) / L, g = (x + play - j.fx) / L, A = GROWN[c] * (c <= LM.tip ? j.ripe * (1 - JOINT[c] * (1 - j.shut)) : 1 - ss(j.lead - 0.3 + j.foot, j.lead + 0.12 + j.foot, d));
  const R = j.roll && c > 142 && g > FROM[0] && d < TO[1] ? j.roll * ROLLS[c] * ss(FROM[0], FROM[1], g) * (1 - ss(TO[0], TO[1], d)) : 0; return j.billow * Math.max(A, R) * L * BILLOW_MOST + R * Math.max(0, j.yc * ROLL_TOP + 0.1 * L);
}
const GROWN = Float64Array.from({ length: 512 }, (_, c) => ss(BILLOW_FROM, LM.crest + 6, c) * (c <= LM.tip ? 1 : ss(142, 147, c))), JOINT = Float64Array.from({ length: 512 }, (_, c) => ss(LM.crest - 4, LM.crest + 6, c)), ROLLS = Float64Array.from({ length: 512 }, (_, c) => ss(142, 146, c));
// Between what they lift it there, in metres: range[0] to range[1]. The roller is known at once, only the lump on it is not. top: rollAt().
export const range = [0, 0], rollAt = (w: Wave, j: Joint, z: number, t: number) => j.yc * topAt(z / w.L, (t - w.T) / w.tu, w.i + 7);
export function billowRange(field: WaveField, w: Wave, j: Joint, c: number, x: number, y: number, top: number) { if (!strength(field, w, j, c, x, y)) { range[0] = range[1] = 0; return; } const m = j.billow * Math.max(part.A, part.R) * w.L, r = part.R * Math.max(0, top - y); range[0] = r - m * LEVEL; range[1] = r + m * BILLOW_MOST; }
// Their share of the full strength (A) and that of the roller (R) at column c. False: neither.
const part = { A: 0, R: 0 };
function strength(field: WaveField, w: Wave, j: Joint, c: number, x: number, y: number) {
  if (!j.billow || c > LM.tip && c < 142 || c < BILLOW_FROM) return false; const L = w.L, ft = j.foot, d = (x - j.fx) / L, e = (y - j.fy) / L, A = ss(BILLOW_FROM, LM.crest + 6, c) * ss(0.01, 0.3, Math.sqrt(d * d + e * e)) * (c <= LM.tip ? j.ripe * (1 - ss(LM.crest - 4, LM.crest + 6, c) * (1 - j.shut)) : ss(142, 147, c) * (1 - ss(j.lead - 0.3 + ft, j.lead + 0.12 + ft, d)) * ss(-0.12 - 0.5 * ft, 0.08 - 0.5 * ft, y / L));
  const R = j.roll && c > 142 ? j.roll * ss(142, 146, c) * ss(FROM[0], FROM[1], d) * (1 - ss(TO[0], TO[1], d)) : 0; part.A = A; part.R = R; return A > 0 || R > 0;
}
const f = (x: number) => Number.isInteger(x) ? x + '.0' : String(x);
// Line for line the same on the GPU.
// p: the smooth section at column c, t: its direction. ago: how long before now, on the clock of the wave. Gives how far it is moved, in metres, and the slopes of that along the surface and along z.
export const BILLOWS_GLSL = `
uniform vec3 uBw;                        // lumps: size and cell, in L; strength of the roller
uniform vec4 uBx;                        // life, run, keep, crest: lively()
uniform vec4 uBy;                        // burst, foot, late, wide
vec2 billowRoll;                          // left by billows(): what the roller adds, in m, and how much more of it for each unit of the clock
float dsm(float a,float b,float x){x=(x-a)/(b-a);return x<=0.||x>=1.?0.:6.*x*(1.-x)/(b-a);}
vec3 billowHeads(float cell,int seed,float S,float z,float T){vec3 R=vec3(${f(-LEVEL)},0,0);
 for(int o=0;o<2;o++){float l=o>0?cell*${f(G2)}:cell,u=(S-${f(RUN)}*T)/l,v=z/l,life=o>0?${f(LIFE[1])}:${f(LIFE[0])},sum=0.;vec2 g=vec2(0);int i0=int(floor(u)),k0=int(floor(v));
  for(int m=0;m<9;m++){int i=i0+m/3-1,k=k0+m%3-1;float e=float(i)*${C1}+float(k)*${C2},a=T/life+fract(e),n=floor(a),q=a-n;
   uint H=uint(i)*0x9E3779B1u^uint(k)*0x85EBCA77u^uint(seed*131+int(n)*2+o)*0xC2B2AE3Du;H^=H>>15;H*=0x2C1B3C6Du;H^=H>>12;H*=0x297A2D39u;H^=H>>15;
   float r=.75+float(H>>16&255u)/1020.;vec2 x=vec2(u-float(i),v-float(k))-vec2(H&255u,H>>8&255u)/255.;float d=dot(x,x)/(r*r);if(d>=1.)continue;
   float w=(.6+float(H>>24)/637.5)*(q<.3?ss(0.,.3,q):1.-ss(.3,1.,q)),b=w*(1.-d*d*(3.-2.*d)),c=b*b*b;sum+=c*b;g+=c*w*-12.*d*(1.-d)/(r*r)*x;}
  if(sum>0.){float s=sqrt(sqrt(sum)),w=o>0?${f(W2)}:1.;R+=w*vec3(s,g/(s*s*s*l));}}
 return R;}
vec3 billows(J j,float c,vec2 p,float z,vec2 t,float ago,float lead){billowRoll=vec2(0);float P=j.te-uV[1].z;if(uBw.x<=0.||P<=.05||c>TIP&&c<142.||c<CREST-12.||c>LAST)return vec3(0);
 float L=uW[1].y,B=uBw.x*(1.+uBy.x*(1.-ss(2.,4.,P)))*ss(.05,.6-.6*uBy.x,P)*(1.-(1.-uBx.z)*ss(3.,9.,P))*j.push*(1.-(uBy.w>0.?ss(${f(WIDE[0])},${f(WIDE[1])},j.open):ss(${f(NEAR[0])},${f(NEAR[1])},j.open)));if(B<=0.)return vec3(0);vec2 e=(p-vec2(j.crest+L*j.meta.z,L*j.amp*j.meta.w))/L;float A=ss(CREST-12.,CREST+6.,c)*ss(.01,.3,length(e));
 if(c<=TIP){A*=1.-ss(CREST-4.,CREST+6.,c)*(1.-ss(.6,1.4,P));if(uBx.w>0.)A*=ss(.4*uBx.w,uBx.w,P);}else{A*=ss(142.,147.,c)*(1.-ss(lead-.3+uBy.y,lead+.12+uBy.y,e.x))*ss(-.12-.5*uBy.y,.08-.5*uBy.y,p.y/L);}float R=0.,Rs=0.,Rz=0.;if(uBw.z>0.&&c>142.){float u=ss(${f(UP[0])},${f(UP[1])}+uBy.z,P),n=1.-ss(${f(DOWN[0])},${f(DOWN[1])},P);billowRoll.y=u*n>1e-3?dsm(${f(UP[0])},${f(UP[1])}+uBy.z,P)/u-dsm(${f(DOWN[0])},${f(DOWN[1])},P)/n:0.;R=uBw.z*u*n*j.push*(1.-ss(.25,.75,j.open))*ss(142.,146.,c);float a=ss(${f(FROM[0])},${f(FROM[1])},e.x),b=1.-ss(${f(TO[0])},${f(TO[1])},e.x),hz=z/L,bT=uW[1].x/uW[1].z-ago,bi=float(int(uV[1].w)+7),s1=${f(TOP[2])}*hz+${f(TOP[3])}*bT+${f(TOP[4])}*bi,s2=${f(TOP[6])}*hz+${f(TOP[7])}*bT+${f(TOP[8])}*bi,yc=j.amp*j.meta.y,r=max(0.,yc*(${f(TOP[0])}+${f(TOP[1])}*sin(s1)+${f(TOP[5])}*sin(s2))-p.y/L);if(r>0.)Rz=R*a*b*yc*(${f(TOP[1] * TOP[2])}*cos(s1)+${f(TOP[5] * TOP[6])}*cos(s2));
  Rs=R*(r*t.x*(b*dsm(${f(FROM[0])},${f(FROM[1])},e.x)-a*dsm(${f(TO[0])},${f(TO[1])},e.x))-a*b*t.y);R*=a*b;A=max(A,R);R*=r;billowRoll=L*R*vec2(1,billowRoll.y);}if(A<=0.)return vec3(0);
 float bt=uW[1].x/uW[1].z-ago;vec3 h=billowHeads(uBw.y,int(uV[1].w)+7,(p.x-j.crest-p.y)/L+j.amp*j.meta.y-(uBx.y-${f(RUN)}/uBx.x)*bt,z/L,bt/uBx.x);if(c<=TIP){float k=ss(CREST-4.,CREST+6.,c);h=h*(1.-k*${f(1 - OUT)})+vec3(k*${f(OUT * LEVEL)},0,0);}return B*A*vec3(L*h.x,h.y*(t.x-t.y),h.z)+vec3(L*R,Rs,Rz);}
vec3 billows(J j,float c,vec2 p,float z,vec2 t,float ago){return billows(j,c,p,z,t,ago,c>TIP?atlas1(META,j.row,j.m).y:0.);}
vec3 billows(J j,float c,vec2 p,float z,vec2 t){return billows(j,c,p,z,t,0.);}
`;
