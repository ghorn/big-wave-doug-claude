// What he stands on and holds: a longboard, a short surfboard, a big-wave gun, a tow board with straps, a foil board with mast and wings, and a hand wing. Each is one mesh and one draw call.
// Boards: origin at the middle of the deck, x to the nose, y up. Hand wing: origin at its middle, x to the leading edge, y away from the rider, z the span; the grips lie at x = 0.30 and -0.32, y = -0.20.
import { sub, add, scale, cross, norm } from '../math.js';
import { compile, paintCode, ss, SHADOW, SHADOW_IN } from './body.js'; import { AIR, WATER, setAir } from './air.js';
import { printCanvas } from './prints.js';
const HULL = 0, FIN = 1, RUBBER = 2, CARBON = 3, CLOTH = 4, TUBE = 5, GRIP = 6;
class Mesh { constructor() { this.pos = []; this.tri = []; this.tag = []; } get n() { return this.pos.length / 3; }
  at(part, w, ...p) { this.pos.push(...p); this.tag.push(part, w); return this.n - 1; }
  // rings of k points, one after the other; caps: close both ends
  loft(part, rings, caps = true, closed = true, w = () => 0) { const o = this.n, k = rings[0].length; rings.forEach((r, i) => r.forEach(p => this.at(part, w(i), ...p))); for (let i = 1; i < rings.length; i++) for (let j = 0; j < (closed ? k : k - 1); j++) { const a = o + (i - 1) * k + j, b = o + (i - 1) * k + (j + 1) % k; this.tri.push(a, b, a + k, b, b + k, a + k); }
    if (caps) for (const e of [0, rings.length - 1]) { const r = rings[e], c = this.at(part, w(e), ...scale(r.reduce(add, [0, 0, 0]), 1 / k)), f = this.n; r.forEach(p => this.at(part, w(e), ...p)); for (let j = 0; j < k; j++) e ? this.tri.push(c, f + j, f + (j + 1) % k) : this.tri.push(c, f + (j + 1) % k, f + j); } return this; }
  tube(part, path, r, k = 8) { let side = null; return this.loft(part, path.map((p, i) => { const d = norm(sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)])), u = norm(cross(d, side ? cross(side, d) : Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), v = cross(d, u), q = typeof r === 'function' ? r(i / (path.length - 1)) : r; side = u; return Array.from({ length: k }, (_, j) => { const a = j / k * 6.28318; return add(p, add(scale(u, q * Math.cos(a)), scale(v, q * Math.sin(a)))); }); })); }
  // a fin, mast or water wing: thin rounded sections along a path; x is the direction of the flow, t that of the thickness
  blade(part, path, chord, thick, t, k = 5) { return this.loft(part, path.map((p, i) => { const c = chord[i], h = thick[i], up = [], dn = []; for (let j = 0; j <= k; j++) { const s = (1 - Math.cos(j / k * Math.PI)) / 2, y = h * 2.6 * (0.2969 * Math.sqrt(s) - 0.126 * s - 0.3516 * s * s + 0.2843 * s ** 3 - 0.1036 * s ** 4) / 0.52, x = c * (0.35 - s); up.push(add(p, add([x, 0, 0], scale(t, y)))); if (j && j < k) dn.unshift(add(p, add([x, 0, 0], scale(t, -y)))); } return [...up, ...dn]; })); }
}
// ---------- hulls. half: half the width, wide: where it is widest, nose and tail: [power, fullness], cut: width left at the end of the tail, rock: rise of nose and tail
const RIM = [[-1, 0], [-0.985, 0.62], [-0.86, 0.93], [-0.45, 1], [0, 1.03], [0.45, 1], [0.86, 0.93], [0.985, 0.62], [1, 0], [0.90, -0.68], [0.5, -0.97], [0, -1], [-0.5, -0.97], [-0.90, -0.68]];
export const SPEC = {
  longboard: { L: 3.0, half: 0.29, thick: 0.075, wide: 0, nose: [2.5, 0.56], tail: [3.1, 0.56], cut: 0, rock: [0.115, 0.045], fins: [[-1.12, 0, 0.21, 0.20, 0.13]] },
  short: { L: 1.86, half: 0.250, thick: 0.062, wide: 0.02, nose: [2.0, 0.80], tail: [2.6, 1], cut: 0.50, rock: [0.125, 0.050], fins: [[-0.80, 0, 0.105, 0.105, 0.06], [-0.60, 0.165, 0.112, 0.108, 0.06], [-0.60, -0.165, 0.112, 0.108, 0.06]] },
  gun: { L: 3.05, half: 0.262, thick: 0.085, wide: 0.10, nose: [1.9, 0.92], tail: [1.9, 0.86], cut: 0.04, rock: [0.185, 0.085], fins: [[-1.31, 0, 0.13, 0.12, 0.075], [-1.08, 0.105, 0.13, 0.12, 0.075], [-1.08, -0.105, 0.13, 0.12, 0.075]] },
  tow: { L: 1.72, half: 0.205, thick: 0.044, wide: 0.04, nose: [2.1, 0.84], tail: [2.4, 1], cut: 0.46, rock: [0.105, 0.040], fins: [[-0.76, 0, 0.095, 0.10, 0.055], [-0.60, 0.13, 0.10, 0.10, 0.055], [-0.60, -0.13, 0.10, 0.10, 0.055]], straps: [[0.34, 0.35], [-0.36, 0.05]] },
  foil: { L: 1.42, half: 0.265, thick: 0.095, wide: 0.02, nose: [3.0, 0.62], tail: [3.6, 1], cut: 0.62, rock: [0.075, 0.030], fins: [], mast: -0.24 },
};
export const BOARDS = Object.keys(SPEC);
function hull(s) { const m = new Mesh(), n = 40, half = u => { const c = s.wide, front = u > c, t = front ? (u - c) / (1 - c) : (c - u) / (1 + c), [p, k] = front ? s.nose : s.tail; let w = Math.max(0, 1 - t ** p) ** k; if (!front && s.cut) w = s.cut + (1 - s.cut) * w - 0.22 * s.cut * ss(0.955, 1, t); return s.half * Math.max(0.001, w); }, rock = u => s.rock[0] * Math.max(0, u) ** 2.6 + s.rock[1] * Math.max(0, -u) ** 2.8, W = [], rings = [];
  for (let i = 0; i <= n; i++) { const u = -Math.cos(i / n * Math.PI) * 0.9995, w = half(u), h = s.thick / 2 * (0.30 + 0.70 * (1 - Math.abs(u) ** 2.6)) * Math.min(1, w / 0.05 + 0.15); W.push(w); rings.push(RIM.map(([z, y]) => [u * s.L / 2, rock(u) + y * h - s.thick / 2, z * w])); } m.loft(HULL, rings, true, true, i => W[i]);
  const deckY = (x, side) => { const u = 2 * x / s.L, h = s.thick / 2 * (0.30 + 0.70 * (1 - Math.abs(u) ** 2.6)); return rock(u) + (side > 0 ? 1.02 : -0.99) * h - s.thick / 2; };
  for (const [x, z, deep, base, rake] of s.fins) { const N = 5, path = [], c = [], t = []; for (let i = 0; i <= N; i++) { const v = i / N; path.push([x - rake * v ** 1.5, deckY(x, -1) + 0.008 - (deep + 0.008) * v, z * (1 + 0.10 * v)]); c.push(base * (1 - 0.62 * v ** 1.7) * (i === N ? 0.55 : 1)); t.push(base * 0.050 * (1 - 0.75 * v)); } m.blade(FIN, path, c, t, [0, 0, 1]); }
  for (const [x, turn] of s.straps || []) { const C = Math.cos(turn), S = Math.sin(turn), rings = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI, X = -0.080 * Math.cos(a), Y = 0.074 * Math.sin(a) ** 0.75, o = [-Math.cos(a), Math.sin(a)], w = 0.026 + 0.004 * Math.sin(a); rings.push([[w, 0.0035], [w, -0.0035], [-w, -0.0035], [-w, 0.0035]].map(([z, r]) => { const X1 = X + o[0] * r, z1 = z; return [x + X1 * C - z1 * S, deckY(x, 1) - 0.004 + Y + o[1] * r, X1 * S + z1 * C]; })); } m.loft(RUBBER, rings); }
  if (s.mast !== undefined) { const x = s.mast, y0 = deckY(x, -1), y1 = -0.86, X = x + 0.02; m.loft(CARBON, [0, 1].map(k => [[0.11, 0.045], [0.11, -0.045], [-0.11, -0.045], [-0.11, 0.045]].map(([a, b]) => [x + a, y0 + 0.004 - 0.014 * k, b])));
    m.blade(CARBON, [0, 0.25, 0.5, 0.75, 1].map(v => [X, y0 - 0.006 + (y1 - y0) * v, 0]), [0.135, 0.128, 0.122, 0.118, 0.115], [0.010, 0.009, 0.0085, 0.008, 0.008], [0, 0, 1]);
    m.tube(CARBON, [0.40, 0.385, 0.35, 0.25, 0, -0.30, -0.42].map(d => [X + d, y1, 0]), v => v < 0.05 ? 0.004 : v < 0.2 ? 0.012 : v < 0.4 ? 0.017 : 0.019 - 0.006 * v, 10);
    const wing = (at, y, half, c0, c1, th, sweep, droop) => { const N = 12, path = [], c = [], t = []; for (let i = 0; i <= N; i++) { const v = -Math.cos(i / N * Math.PI), a = Math.abs(v); path.push([at - sweep * a * a, y - droop * a * a, half * v]); const q = (c0 + (c1 - c0) * a ** 1.4) * Math.sqrt(Math.max(0.02, 1 - a ** 7)); c.push(q); t.push(q * th); } m.blade(CARBON, path, c, t, [0, 1, 0], 6); };
    wing(X + 0.26, y1 + 0.004, 0.47, 0.205, 0.085, 0.055, 0.085, 0.045); wing(X - 0.385, y1 + 0.018, 0.20, 0.080, 0.045, 0.045, 0.025, -0.012); }
  return m; }
// ---------- hand wing: a blown-up leading edge and middle strut, and cloth bellied out by the wind
const WING = { half: 1.55, le: s => 0.80 - 0.62 * Math.abs(s) ** 2.3, te: s => -0.80 + 0.66 * Math.abs(s) ** 2.6, y: s => -0.46 * Math.abs(s) ** 1.9 };
function handWing() { const m = new Mesh(), W = WING, N = 32, K = 9, at = (s, c) => { const a = W.le(s), b = W.te(s), belly = 0.155 * (0.22 + 0.78 * ss(0, 0.34, Math.abs(s))) * (1 - 0.55 * s * s) * Math.sin(Math.PI * Math.min(1, c) ** 0.72); return [a + (b - a) * c, W.y(s) + belly * (a - b) / 1.6, W.half * s]; };
  const rings = []; for (let i = 0; i <= N; i++) { const s = Math.sin((i / N - 0.5) * Math.PI) * 0.995; rings.push(Array.from({ length: K + 1 }, (_, j) => at(s, j / K))); } m.loft(CLOTH, rings, false, false, i => i / N);
  m.tube(TUBE, Array.from({ length: 29 }, (_, i) => { const s = (i / 14 - 1) * 0.995, p = at(s, 0); return [p[0], p[1] - 0.02, p[2]]; }), v => 0.040 + 0.055 * (1 - Math.abs(2 * v - 1) ** 2.2), 12);
  m.tube(TUBE, [0.76, 0.6, 0.3, 0, -0.3, -0.6, -0.74, -0.785].map(x => { const p = at(0, (0.80 - x) / 1.6); return [x, p[1] - 0.045, 0]; }), v => v > 0.97 || v === 0 ? 0.012 : 0.058 - 0.022 * v, 12);
  for (const x of [0.30, -0.32]) m.tube(GRIP, [[0.115, -0.045], [0.112, -0.12], [0.098, -0.178], [0.070, -0.20], [0, -0.20], [-0.070, -0.20], [-0.098, -0.178], [-0.112, -0.12], [-0.115, -0.045]].map(([a, y]) => [x + a, y, 0]), 0.0145, 8);
  return m; }
// ---------- paint. q: along the board from the middle, z: from its centre line, w: half its width here, deck: 1 above and 0 below
const DESIGN = {
  longboard: `float q=abs(x)+.35*z*z*(x>0.?1.:-.4);c=mix(c,#0d5561,inside(1.02,1.10,q));c=mix(c,#d2602c,inside(1.115,1.155,q));c=mix(c,#dfa132,inside(1.17,1.19,q));c=mix(c,#0d5561,step(1.40,q)*step(0.,x));c=mix(c,#d9822f,inside(.026,.032,w-z)*(1.-step(1.40,q)*step(0.,x)));c=mix(c,PRINT(vR.xz/.5),inside(1.205,1.385,q)*deck);c=mix(c,WOOD,inside(-.0055,.0055,vR.z)*(1.-inside(1.02,2.,q)));wax=deck*ss(1.0,.7,abs(x))*ss(.02,.07,w-z);`,
  short: `float q=x-1.5*z*z;c=#e4e0d6;c=mix(c,PRINT(vR.xz/.42),inside(.40,.72,q));c=mix(c,#d2602c,inside(.355,.385,q));c=mix(c,#0d5561,inside(.735,.80,q));c=mix(c,#0d5561,ss(.020,.020-aa,w-z));c=mix(c,WOOD,inside(-.0028,.0028,vR.z)*step(q,.35));PAD(-.84,-.56,.165,#23282e);wax=deck*step(-.53,x)*ss(.34,.25,q)*ss(.02,.05,w-z);`,
  gun: `float q=x+.9*z*z;c=#d98a1c;vec3 navy=#16264a;c=mix(c,navy,ss(.034,.034-aa,w-z));c=mix(c,#efe3c8,inside(.040,.047,w-z));c=mix(c,navy,inside(.565,.60,x));c=mix(c,WOOD,inside(-.006,.006,vR.z)*step(x,.56));vec2 u=vec2(vR.z,x-.86)/.075;float r=length(u),k=fwidth(r);u.y+=.1;if(deck>.5&&x>.62&&x<1.05){float an=atan(u.x,max(u.y,1e-3)),wv=u.y+.10*sin(u.x*4.5),ray=ss(.42,.30,abs(fract(an/.52+.5)-.5)*2.)*ss(1.12,1.12+k,r)*ss(1.62+k,1.62,r);c=mix(c,#b5361b,max(ray,ss(1.+k,1.,r))*step(0.,wv));c=mix(c,navy,ss(.07+k,.07,abs(wv+.16))*step(abs(u.x),1.35));}wax=deck*ss(.55,.40,x)*ss(-1.25,-1.,x)*ss(.03,.06,w-z);`,
  tow: `float q=x+2.*z*z;c=#1d2126;c=mix(c,#c23a1c,step(.50,q));c=mix(c,#e9dcc0,inside(.462,.482,q));c=mix(c,#c23a1c,inside(.42,.446,q));c=mix(c,#c23a1c,inside(.010,.018,w-z));PAD(-.72,.40,w-.024,#33383e);if(deck<.5)c=mix(c,#e9dcc0,step(-.5,x)*step(x,.35)*step(z,.055));`,
  foil: `float q=x+.8*z*z;c=#e6e1d4;c=mix(c,#12606b,step(.44,q));c=mix(c,#e08a2a,inside(.395,.425,q));c=mix(c,#12606b,step(q,-.62));c=mix(c,#12606b,ss(.018,.018-aa,w-z));PAD(-.60,.375,w-.032,#2c4a50);`,
  wing: ``,
};
const VS = `#version 300 es
precision highp float;layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aT;uniform mat4 uVP;uniform vec3 uAt,uEye;uniform vec4 uQ;${WATER}
out vec3 vP,vR,vN,vL;out float vW;flat out int vK;vec3 turn(vec3 v){return v+2.*cross(uQ.xyz,cross(uQ.xyz,v)+uQ.w*v);}void main(){vR=aP;vL=aN;vK=int(aT.x);vW=aT.y;vP=uAt+turn(aP);vN=turn(aN);gl_Position=seen(uVP,vP,uEye,0.);}`;
const FS = kind => `#version 300 es
precision highp float;in vec3 vP,vR,vN,vL;in float vW;flat in int vK;out vec4 o;uniform vec3 uEye,uSun,uSunCol,uSky,uGround;uniform float uExp,uRider;uniform sampler2D uPrint;${SHADOW_IN}
#define ss smoothstep
#define PRINT(u) textureLod(uPrint,u,log2(max(1.,length(fwidth(vR))*1500.))).rgb
#define WOOD mix(#7d4f2c,#a5744a,noise(vec2(x*9.,vR.z*900.)))
#define PAD(a,b,h,col) {float in_=inside(a,b,x)*ss(h+aa,h-aa,z)*deck;vec2 g=abs(fract(vec2(x*70.+vR.z*70.,x*70.-vR.z*70.))-.5);float gr=ss(.36,.5,max(g.x,g.y))*ss(.004,.001,aa);c=mix(c,(col)*(1.-.45*gr),in_);pad=max(pad,in_);}
${SHADOW}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float inside(float a,float b,float x){float e=fwidth(x)+1e-5;return ss(a-e,a+e,x)*(1.-ss(b-e,b+e,x));}
${AIR}
void main(){vec3 SC=uSunCol,SK=uSky,GR=uGround;light(vP,SC,SK,GR);vec3 N=normalize(vN),V=normalize(uEye-vP),c=#ddcba6;bool back=dot(N,V)<0.;if(back)N=-N;float x=vR.x,z=abs(vR.z),w=vW,aa=length(fwidth(vR))*.7+1e-5,deck=step(0.,vL.y),wax=0.,pad=0.,sh=1.,oc=1.,r=.13,f0=.04,thru=0.;if(uRider>.5){sh=shade(vP+N*.004,uSun);oc=near(vP,N);}
 if(vK==${HULL}){${DESIGN[kind]}c=mix(c,c*.90+.07,wax*(.35+.65*ss(.3,.7,noise(vR.xz*70.))));r=mix(mix(.13,.55,wax*.8),.75,pad);f0=mix(.04,.02,pad);}
 else if(vK==${FIN}){c=${kind === 'longboard' ? '#0e5b63' : kind === 'gun' ? '#16264a' : kind === 'tow' ? '#c23a1c' : '#d9822f'};r=.2;}
 else if(vK==${RUBBER}){c=#1b1e22;r=.6;f0=.03;}
 else if(vK==${CARBON}){vec2 t=vec2(vR.x,vR.y+vR.z)*160.;c=#15171a*(1.+.5*step(.5,fract(floor(t.x)*.5+floor(t.y)*.5))*ss(.004,.001,aa));r=.22;}
 else if(vK==${CLOTH}){float s=vR.z/${WING.half.toFixed(2)},a=abs(s),le=.80-.62*pow(a,2.3),te=-.80+.66*pow(a,2.6),t=(le-x)/max(le-te,.01);c=#e6dcc6;c=mix(c,#c8481f,ss(.26,.26-aa,t-.10*a));c=mix(c,#e0962a,inside(.275,.315,t-.10*a));c=mix(c,#12606b,ss(.72,.72+aa,a+.10*t));c=mix(c,PRINT(vR.zx/.9),inside(.13,.30,a)*inside(.34,.93,t));
   c*=1.-.25*inside(-.004,.004,min(abs(a-.31),abs(a-.70))*${WING.half.toFixed(2)})-.18*ss(.012,.0,(1.-t)*(le-te));c*=.94+.06*noise(vR.xz*vec2(14.,5.));float wv=sin(z*38.)*ss(.7,1.,t)*.05;N=normalize(N+vec3(0,0,wv));r=.55;f0=.03;thru=.38;}
 else if(vK==${TUBE}){float a=abs(vR.z);c=a<.06&&x<.74?#e6dcc6:#1b2c4d;c=mix(c,#e0962a,inside(.60,.66,a)+inside(1.10,1.16,a));r=.4;}
 else{c=#17191c;c*=.8+.3*step(.5,fract(vR.x*90.));r=.7;f0=.02;}
 vec3 L=reflect(-V,N);float nl=max(dot(N,uSun),0.),bl=max(-dot(N,uSun),0.),nh=max(dot(N,normalize(uSun+V)),0.),a=max(r*r*r*r,2e-4),d=nh*nh*(a-1.)+1.,F=f0+(1.-f0)*pow(1.-max(dot(N,V),0.),5.)*(1.-r);
 c=c*(SC*nl*sh+mix(GR,SK,.5+.5*N.y)*oc)+c*c*SC*bl*thru*1.6+SC*nl*sh*a/(3.14*d*d)*f0*.3+mix(GR,SK,ss(-.2,.3,L.y))*F*(1.-r*.9);
 if(vK!=${CLOTH}&&vK!=${TUBE})c=shore(c,vP,vR,SK*1.1+SC*(.26+.62*max(dot(N,uSun),0.)));c=far(c,vP,uEye);c*=uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1);}`;
export const boardMesh = kind => kind === 'wing' ? handWing() : hull(SPEC[kind]);
// kind: 'longboard', 'short', 'gun', 'tow', 'foil' or 'wing'. shirt: the print its emblems follow (longboard, short and wing). draw(view, { p, q, rider }): rider is the figure whose shadow falls on it; draw that figure first.
export function createBoard(gl, { kind = 'longboard', shirt = 'hibiscus' } = {}) {
  if (!Object.hasOwn(DESIGN, kind)) throw new Error('no such board: ' + kind);
  const m = boardMesh(kind), P = compile(gl, VS, paintCode(FS(kind))), n = m.n, N = new Float32Array(3 * n), v = new Float32Array(8 * n), V = i => m.pos.slice(3 * i, 3 * i + 3); for (let i = 0; i < m.tri.length; i += 3) { const [a, b, c] = m.tri.slice(i, i + 3), k = cross(sub(V(b), V(a)), sub(V(c), V(a))); for (const j of [a, b, c]) for (let e = 0; e < 3; e++) N[3 * j + e] += k[e]; } for (let i = 0; i < n; i++) { v.set(V(i), 8 * i); v.set(norm([...N.slice(3 * i, 3 * i + 3)]), 8 * i + 3); v.set(m.tag.slice(2 * i, 2 * i + 2), 8 * i + 6); }
  const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(), tex = P.u.uPrint ? gl.createTexture() : null, wear = name => { if (!tex) return; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, printCanvas(name)); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }; wear(shirt); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(m.tri), gl.STATIC_DRAW); for (const [i, k, o] of [[0, 3, 0], [1, 3, 12], [2, 2, 24]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, 32, o); } gl.bindVertexArray(null);
  return { kind, wear, triangles: m.tri.length / 3, draw(view, { p, q, rider = null }) { const u = P.u; gl.useProgram(P.p); gl.uniformMatrix4fv(u.uVP, false, view.vp); gl.uniform1f(u.uRider, rider ? 1 : 0); if (rider) rider.shadow(gl, u); gl.uniform3fv(u.uAt, p); gl.uniform4fv(u.uQ, q); gl.uniform3fv(u.uEye, view.eye); gl.uniform3fv(u.uSun, norm(view.sun)); gl.uniform3fv(u.uSunCol, view.sunCol); gl.uniform3fv(u.uSky, view.sky); gl.uniform3fv(u.uGround, view.ground); gl.uniform1f(u.uExp, view.exposure ?? 0.92); setAir(gl, u, view); if (tex) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u.uPrint, 0); } gl.disable(gl.CULL_FACE); gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, m.tri.length, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null); }, dispose() { gl.deleteVertexArray(vao); gl.deleteBuffer(vb); gl.deleteBuffer(ib); if (tex) gl.deleteTexture(tex); gl.deleteProgram(P.p); } };
}
