// Short steep waves, 1 to 10 m long, riding on the big one: the lumps that make a jagged crest and a ridged face. docs/ROUGH.md says what is measured and what is assumed.
// The same maths for the CPU (src/field.js) and the GPU (SURFACE and WATER_FS in src/shaders.js). It lifts the surface straight up, so columns keep their x and nothing can fold.
// One tile of sharp-crested waves, made once from a list, is read twice through random patches (as in src/hex.js, but round ones): wavelets that run shoreward over the crest, and ridges that lie up the face.
// Both ride on the label, so the water carries them up. They slide past each other at the speed of waves of their length, under groups that move at half that, so no outline lasts.
import { hexAt, HEX } from './hex.js';
export const SEAT = { size: 32, n: 256, cap: 2.6, steepen: 2.2, sea: 0.5 }; // metres, samples across, steepest slope of either part at the very steepest point of the tile (a front about to break; the rms slope is a sixth of it), growth on a big wave beyond the squeeze, the highest that a saturated sea of this length gets (metres)
// Bands of the tile: wavelengths in metres, number of waves, spread of their headings (radians), sharpness of the crests, lean of the fronts. Heights as in a saturated sea: as steep at every length.
const PARTS = [[5, 10, 18, 1.05, 0.26, 0.45], [2.5, 5, 32, 1.2, 0.34, 0.55], [1.2, 2.5, 44, 1.35, 0.32, 0.5]];
// Layers: heading of the waves from the label axis (radians), how much longer they are along the label than in the tile, drift in m/s.
export const LAYERS = [{ turn: -0.35, long: 1, drift: 2.4 }, { turn: 0.95, long: 1.25, drift: 1.5 }];
// Groups: two long waves for each layer. k along the label and along z (1/m), rate (1/s), depth
export const GROUPS = [[0.09, 0.23, 0.31, 0.42], [0.06, -0.37, 0.43, 0.34], [-0.05, 0.19, 0.22, 0.38], [0.04, 0.33, -0.27, 0.3]], LEVEL = 0.85;
const TAU = 2 * Math.PI, clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, f) => a + (b - a) * f, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const hash = (i, k) => { const s = Math.sin(i * 91.7 + k * 217.3) * 43758.5453; return s - Math.floor(s); };

let tile = null;
// Height, slope along x, slope along z and where a crest tears, for a tile of significant height 1. Waves run toward +x.
export function seat() {
  if (tile) return tile; const N = SEAT.n, H = new Float64Array(N * N), E = new Float64Array(N * N), used = new Set(); let id = 0;
  for (const [lo, hi, n, fan, sharp, lean] of PARTS) {
    const C = new Float64Array(N * N), S = new Float64Array(N * N); let power = 0;
    for (let i = 0; i < n; i++, id++) {
      const l = hi * (lo / hi) ** ((i + 0.5) / n), k = SEAT.size / l; let p = 0, q = 0; for (let s = 0; s < 9; s++) { const a = fan * (hash(id, 3 + s) + hash(id, 23 + s) - 1); p = Math.round(k * Math.cos(a)); q = Math.round(k * Math.sin(a)); if (!used.has(p + ',' + q)) break; } used.add(p + ',' + q);
      const K = Math.max(1, Math.hypot(p, q)), a = l * Math.sqrt(Math.log(hi / lo) / n), f = TAU * hash(id, 1), w = TAU / N, cx = Math.cos(p * w), sx = Math.sin(p * w); power += a * a / 2;
      for (let z = 0, o = 0; z < N; z++) { let c = a * Math.cos(q * w * z + f), s = a * Math.sin(q * w * z + f); for (let x = 0; x < N; x++, o++) { C[o] += c; S[o] += s; const t = c * cx - s * sx; s = s * cx + c * sx; c = t; } }
    }
    const rms = Math.sqrt(power); // a wave is its height A and phase f. The phase runs faster ahead of the crest (steep front, long back), and the crest is sharpened
    for (let o = 0; o < N * N; o++) { const A = Math.hypot(C[o], S[o]), f = Math.atan2(S[o], C[o]), g = f + lean * (1 - Math.cos(f)); H[o] += A * (Math.cos(g) + sharp * Math.cos(2 * g) + 0.4 * sharp * Math.cos(3 * g)); const u = (f - 0.12) / (f > 0.12 ? 0.14 : 0.34); E[o] = Math.max(E[o], ss(1, 1.9, A / rms) * Math.exp(-u * u)); } // torn on the tallest waves: a hard edge in front, a trail behind
  }
  let m = 0, v = 0, e = 0; for (let o = 0; o < N * N; o++) { m += H[o] / N / N; e += E[o] / N / N; } for (let o = 0; o < N * N; o++) v += (H[o] - m) ** 2 / N / N; const g = 1 / (4 * Math.sqrt(v)), d = new Float32Array(N * N * 4), h = N / (2 * SEAT.size); let sx = 0, sz = 0, tx = 0, tz = 0;
  for (let z = 0, o = 0; z < N; z++) for (let x = 0; x < N; x++, o++) { const at = (i, j) => H[(z + j & N - 1) * N + (x + i & N - 1)], a = g * h * (at(1, 0) - at(-1, 0)), b = g * h * (at(0, 1) - at(0, -1)); d[o * 4] = g * (H[o] - m); d[o * 4 + 1] = a; d[o * 4 + 2] = b; d[o * 4 + 3] = E[o] - e; sx += a * a; sz += b * b; tx = Math.max(tx, Math.abs(a)); tz = Math.max(tz, Math.abs(b)); }
  return tile = { d, mean: e, sx: Math.sqrt(sx) / N, sz: Math.sqrt(sz) / N, tx, tz };
}
// Smaller and smaller averages of the tile, for the GPU: [size, numbers].
export function seatLevels() { const out = [[SEAT.n, seat().d]]; for (let n = SEAT.n; n > 1; n /= 2) { const a = out[out.length - 1][1], m = n / 2, b = new Float32Array(m * m * 4); for (let z = 0; z < m; z++) for (let x = 0; x < m; x++) for (let c = 0; c < 4; c++) b[(z * m + x) * 4 + c] = (a[(2 * z * n + 2 * x) * 4 + c] + a[(2 * z * n + 2 * x + 1) * 4 + c] + a[((2 * z + 1) * n + 2 * x) * 4 + c] + a[((2 * z + 1) * n + 2 * x + 1) * 4 + c]) / 4; out.push([m, b]); } return out; }

// Settings for one break and wind. hs: significant heights of the wind sea in the bands 6-12 and 3-6 m. from: where the wind sea comes from, radians. face: share of it that a clean face keeps.
export function makeRelief(hs, face, from) {
  const T = seat(), S = SEAT.size, H = SEAT.steepen * face * face * Math.min(SEAT.sea, Math.hypot(hs[0], 1.15 * hs[1])); // 1.15: with what is shorter than 3 m
  const L = LAYERS.map((l, i) => { const a = i ? l.turn : l.turn + 0.35 * from, c = Math.cos(a), s = Math.sin(a), d = 1 / l.long; return { a: c * d / S, b: s / S, c: -s * d / S, d: c / S, v: l.drift / S, along: Math.hypot(c * d * T.sx, s * d * T.sz), topL: Math.hypot(c * T.tx, s * T.tz) * d, topZ: Math.hypot(s * T.tx, c * T.tz) }; }); // waves of the wind sea turn toward the wave they ride on
  return { H, L, a: 0, b: 0, top: Math.min(4.5 * H, 3.2), t: NaN, p: new Float64Array(4), slide: new Float64Array(2) };
}
export function slides(Q, t) { if (Q.t !== t) { Q.t = t; GROUPS.forEach((g, i) => { Q.p[i] = (1.7 * i - g[2] * t) % TAU; }); LAYERS.forEach((l, i) => { Q.slide[i] = Q.L[i].v * t % (HEX.wrap / HEX.cells); }); } return Q; }

// Heights at one column. w: wavelets, r: ridges, lip: 1 where the sheet is thin and in the air: only lumps that stand up are left there, so its two sides cannot cross. q: how much the water is squeezed, tx: how level the surface is.
// A crest may be steeper than the face. Squeezed waves grow with q, at most to twice their height, up to the limit on slope; what is on the lip as it throws stays. A steep face needs more lift for the same bump. They come up as the wave stands, and the whitewater swallows them once the lip is down.
export function rises(Q, c, te, td, q, tx, f, o) {
  o.w = o.r = o.lip = 0; if (c < 4 || c > 185 || f <= 0 || !Q.H) return o; const air = ss(-0.1, 0.35, te), on = ss(0, 0.3, f) * (1 - ss(td, td + 1.1, te) * ss(30, 50, c)) * (1 - ss(4, 9, te)) * mix(0.4, 1, ss(-4, -1.2, te)) * (1 - air * ss(76, 84, c) * (1 - ss(130, 146, c)));
  if (on <= 0) return o; o.lip = air * ss(40, 54, c) * (1 - ss(131, 146, c)); const top = SEAT.cap * (1 + 0.3 * ss(30, 44, c) * (1 - ss(90, 115, c))), a = Q.H * (1 - 0.3 * o.lip) * on * Math.min(2, Math.max(q, 1.9 * o.lip) ** 0.8) / Math.sqrt(0.25 + 0.75 * tx * tx), end = 1 - ss(158, 185, c), [A, B] = Q.L;
  o.w = Math.min(a * ss(4, 36, c) * mix(1, 0.45, ss(95, 135, c)), top / (q * A.topL + A.topZ)) * end; o.r = Math.min(a * (0.3 * ss(10, 40, c) + 0.55 * ss(75, 115, c)), top / (q * B.topL + B.topZ)) * end; return o;
}
const got = { h: 0, x: 0, z: 0 }; let ax = 0, az = 0;
function patch(dx, dz, g, gx, gz) { const T = seat().d, N = SEAT.n, X = (ax + dx) * N - 0.5, Z = (az + dz) * N - 0.5, i = Math.floor(X), k = Math.floor(Z), f = X - i, e = Z - k, a = (k & N - 1) * N, b = (k + 1 & N - 1) * N, c = i & N - 1, d = i + 1 & N - 1, A = (a + c) * 4, B = (a + d) * 4, C = (b + c) * 4, D = (b + d) * 4, p0 = (1 - f) * (1 - e), p1 = f * (1 - e), p2 = (1 - f) * e, p3 = f * e, h = p0 * T[A] + p1 * T[B] + p2 * T[C] + p3 * T[D];
  got.h += g * h; got.x += g * (p0 * T[A + 1] + p1 * T[B + 1] + p2 * T[C + 1] + p3 * T[D + 1]) + gx * h / SEAT.size; got.z += g * (p0 * T[A + 2] + p1 * T[B + 2] + p2 * T[C + 2] + p3 * T[D + 2]) + gz * h / SEAT.size; }
// The cells of src/hex.js with round patches: (1 - 2 d^2)^2, d in cell sides. Weights that run straight across a triangle, as there, leave a crease along its edges; harmless on ripples, not on half a metre. 1.8 reads on average.
const W = new Float64Array(9), K = HEX.cells, SKEW = 0.57735027, TALL = 1.15470054;
function rounds(x, z) {
  const a = K * (x - SKEW * z), b = K * TALL * z, i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, n = f + g < 1 ? 0 : 1; let s = 0, sx = 0, sz = 0;
  for (let k = 0; k < 3; k++) { const u = f - (k ? k & 1 : n), v = g - (k ? k >> 1 : n), w = 1 - 2 * (u * u + u * v + v * v), o = k * 3; if (w <= 0) { W[o] = 0; continue; } const p = -4 * w * K * (2 * u + v), q = -4 * w * K * (u + 2 * v), A = W[o] = w * w, X = W[o + 1] = p, Z = W[o + 2] = TALL * q - SKEW * p; s += A * A; sx += A * X; sz += A * Z; }
  const l = 1 / Math.sqrt(s), m = l * l * l; for (let k = 0; k < 3; k++) { const o = k * 3, w = W[o]; if (w > 0) { const h = hexAt(i + (k ? k & 1 : n), j + (k ? k >> 1 : n)); patch((h & 65535) / 65536, (h >>> 16) / 65536, w * l, W[o + 1] * l - w * sx * m, W[o + 2] * l - w * sz * m); } }
}
// Height of the relief at a label and z, for the strengths in g (from rises()). With o also its slopes hl and hz and its rate ht, all at rest in the water.
export function relief(Q, l, z, t, g, o) {
  slides(Q, t); let hl = 0, hz = 0, ht = 0; const S = SEAT.size;
  Q.a = Q.b = 0; for (let i = 0; i < 2; i++) { const s = i ? g.r : g.w; if (s <= 0) continue; const L = Q.L[i], G = GROUPS[2 * i], J = GROUPS[2 * i + 1], u = G[0] * l + G[1] * z + Q.p[2 * i], v = J[0] * l + J[1] * z + Q.p[2 * i + 1], E = LEVEL + G[3] * Math.sin(u) + J[3] * Math.sin(v), e = s * E;
    ax = L.a * l + L.b * z - Q.slide[i]; az = L.c * l + L.d * z; got.h = got.x = got.z = 0; rounds(ax, az); if (i) Q.b = E * got.h; else Q.a = E * got.h; if (!o) continue;
    const a = s * G[3] * Math.cos(u) * got.h, b = s * J[3] * Math.cos(v) * got.h; hl += e * S * (L.a * got.x + L.c * got.z) + a * G[0] + b * J[0]; hz += e * S * (L.b * got.x + L.d * got.z) + a * G[1] + b * J[1]; ht -= e * S * L.v * got.x + a * G[2] + b * J[2]; }
  if (o) { const h = g.w * Q.a + g.r * Q.b, k = g.lip > 0 ? 1 - 0.5 * g.lip * (1 - h / Math.sqrt(h * h + (0.12 * (g.w + g.r)) ** 2)) : 1; o.hl = hl * k; o.hz = hz * k; o.ht = ht * k; } return again(Q, g);
}
// The height at the place last asked for, with other strengths.
export function again(Q, g) { const h = g.w * Q.a + g.r * Q.b; return g.lip > 0 ? mix(h, 0.5 * (h + Math.sqrt(h * h + (0.12 * (g.w + g.r)) ** 2)), g.lip) : h; }

const f = x => { const s = String(+x.toFixed(8)); return /[.e]/.test(s) ? s : s + '.'; }, G4 = c => `vec4(${GROUPS.map(g => f(g[c])).join(',')})`;
// The GPU's side. relHex: value and slopes, no clamping, as the tile is stored in floating point. In a vertex shader give the level of detail; in a fragment shader the gradients.
export const RELIEF_GLSL = `
uniform highp sampler2D uRel;uniform vec4 uRl[2],uRs,uRph;uniform vec4 uRc; // rows of the two layers; slides, height, tear mean; phases of the groups; slope limits
vec2 relAt(ivec2 c){c.x=((c.x%${HEX.wrap})+${HEX.wrap})%${HEX.wrap};uint n=(uint(c.x)*1597334677u)^(uint(c.y)*3812015801u);n=(n^(n>>15u))*2246822519u;n^=n>>13u;return vec2(n&65535u,n>>16u)/65536.;}
vec2 relUv(int i,vec2 p){return vec2(dot(uRl[i].xy,p)-uRs[i],dot(uRl[i].zw,p));}
vec2 relSize(vec2 p){vec4 s=${G4(3)}*sin(${G4(0)}*p.x+${G4(1)}*p.y+uRph);return ${f(LEVEL)}+vec2(s.x+s.y,s.z+s.w);} // groups
#define REL_HEX(READ) highp vec2 k=${f(HEX.cells)}*vec2(p.x-.57735027*p.y,1.15470054*p.y),i=floor(k),f=k-i;ivec2 c=ivec2(i);bool up=f.x+f.y<1.;vec2 u=up?f:f-1.,v=f-vec2(1,0),q=f-vec2(0,1);vec3 w=max(1.-2.*vec3(dot(u,u)+u.x*u.y,dot(v,v)+v.x*v.y,dot(q,q)+q.x*q.y),0.);w*=w;vec4 r=vec4(0);vec2 o;if(w.x>0.){o=p+relAt(c+(up?ivec2(0):ivec2(1)));r+=w.x*READ;}if(w.y>0.){o=p+relAt(c+ivec2(1,0));r+=w.y*READ;}if(w.z>0.){o=p+relAt(c+ivec2(0,1));r+=w.z*READ;}return r/length(w);
`;
export const RELIEF_VS = `${RELIEF_GLSL}
vec4 relLod(vec2 p,float lod){REL_HEX(textureLod(uRel,o,lod))}
vec3 rises(float c,float te,float td,float q,float tx,float fd){ // rises() of src/relief.js
 if(c<4.||c>185.||fd<=0.||uRs.z<=0.)return vec3(0);float air=ss(-.1,.35,te),a=ss(0.,.3,fd)*(1.-ss(td,td+1.1,te)*ss(30.,50.,c))*(1.-ss(4.,9.,te))*mix(.4,1.,ss(-4.,-1.2,te))*(1.-air*ss(76.,84.,c)*(1.-ss(130.,146.,c)));
 float lip=air*ss(40.,54.,c)*(1.-ss(131.,146.,c)),end=1.-ss(158.,185.,c),top=${f(SEAT.cap)}*(1.+.3*ss(30.,44.,c)*(1.-ss(90.,115.,c)));a*=uRs.z*(1.-.3*lip)*min(2.,pow(max(q,1.9*lip),.8))/sqrt(.25+.75*tx*tx);
 return vec3(min(a*ss(4.,36.,c)*mix(1.,.45,ss(95.,135.,c)),top/(q*uRc.x+uRc.y))*end,min(a*(.3*ss(10.,40.,c)+.55*ss(75.,115.,c)),top/(q*uRc.z+uRc.w))*end,lip);}
float relief(vec2 p,vec3 g,float lod){float h=0.;if(g.x+g.y<=0.)return h;vec2 e=relSize(p)*g.xy;if(g.x>0.)h+=e.x*relLod(relUv(0,p),lod).x;if(g.y>0.)h+=e.y*relLod(relUv(1,p),lod).x;float r=.12*(g.x+g.y);return mix(h,.5*(h+sqrt(h*h+r*r)),g.z);}
`;
// p: label and z. g: strengths. Gives the slopes along the label and along z, height, and how torn. The slope of the groups themselves is left out: they are 17 m long and more.
export const RELIEF_FS = `${RELIEF_GLSL}
vec4 relG(vec2 p,vec2 dx,vec2 dy){REL_HEX(textureGrad(uRel,o,dx,dy))}
vec4 relShade(vec2 p,vec2 px,vec2 py,vec3 g){vec2 e=relSize(p)*g.xy;vec4 r=vec4(0);
 for(int i=0;i<2;i++){float s=i==0?e.x:e.y;if(s<=.001)continue;vec2 d=uRl[i].xz,b=uRl[i].yw;vec4 v=relG(relUv(i,p),d*px.x+b*px.y,d*py.x+b*py.y);r.z+=s*v.x;r.xy+=s*${f(SEAT.size)}*vec2(dot(d,v.yz),dot(b,v.yz));if(i==0)r.w=(v.w+uRs.w)*s;}
 float n=.12*(g.x+g.y),l=sqrt(r.z*r.z+n*n)+1e-6;r.xy*=1.-.5*g.z*(1.-r.z/l);return r;}
`;
