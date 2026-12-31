// How light, haze and the edge of the water reach a thing: the sums, and the GLSL that figure, boards, ski and ropes share. src/play/sea.js fills it in from the engine.
// A view without .air is drawn as before: open sky, no haze, no water.
import { sub, add, scale, dot, cross, norm } from '../math.js'; import { LM, COLS } from '../layout.js'; import { feed } from './waterlight.js';
import type { Uniforms } from '../draw.js';
import type { Point, WaveField } from '../field.js';
import type { OpenSea } from '../sea.js';
export type Water = WaveField | OpenSea;
// The water round a thing as a bent plate. o: a place on it, n: its normal, X along and Z across the thing, k: its bend, half: how far it goes
export interface Sheet { o: number[]; n: number[]; X: number[]; Z: number[]; k: number[]; half: number[] }
// How a thing stands in the light. open: share of the sun and of the sky, low and high; y: from which height, and 1 / how far up; haze: 1 / metres
export interface Air { open: number[]; y: number[]; haze: number; t: number; wall: number[]; sheet: Sheet | null; env: WebGLTexture | null; foam?: number; soak?: number; deep?: number[] | null; dip?: number[]; roof?: Sheet | null }
// What everything drawn on the water is given
export interface View { vp: Float32Array | number[]; eye: number[]; t: number; sun: number[]; sunCol: number[]; sky: number[]; ground: number[]; exposure: number; air?: Air | null }
type Contact = (x: number, y: number, z: number) => { y: number; nx: number; ny: number; nz: number };
const clamp = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v, mix = (a: number, b: number, f: number) => a + (b - a) * f;

// ---------- light at a point
// The sky as seen from (x, y) inside a section: the outline of the water hides part of it. path: x, y, x, y, ... Returns [share of the sun, share of the sky], worked out as WATER_FS does: the sun over its angle +- 0.16, the sky over the cosine. Some light always gets in from the open end of a tube, which this one section does not show.
const BINS = 192, STEP = 2 * Math.PI / BINS, mask = new Uint8Array(BINS);
export function opening(path: ArrayLike<number>, x: number, y: number, sun: number[], n = path.length / 2) {
  mask.fill(0); let a = 0, was = false;
  for (let i = 0; i < n; i++) { const dx = path[2 * i] - x, dy = path[2 * i + 1] - y; if (dx * dx + dy * dy < 0.01) { was = false; continue; } const b = Math.atan2(dy, dx); if (was) { let d = b - a; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; const k = Math.max(1, Math.ceil(Math.abs(d) / STEP * 1.5)); for (let j = 0; j <= k; j++) mask[(Math.floor((a + d * j / k + 2 * Math.PI) / STEP) + BINS) % BINS] = 1; } a = b; was = true; }
  let sky = 0, all = 0, lit = 0, w = 0; const at = Math.atan2(sun[1], sun[0]);
  for (let i = 0; i < BINS / 2; i++) { const e = (i + 0.5) * STEP, c = Math.sin(e), o = mask[i] ? 0 : 1, d = Math.abs(e - at), k = Math.max(0, 1 - d / 0.24); sky += c * o; all += c; lit += k * o; w += k; }
  return [mix(w > 0 ? lit / w : 1, 1, sun[2] * sun[2] * 0.25), 0.20 + 0.80 * sky / all];
}
// The outline of the water at z, from the wave that covers x: every column near x, every second in the lip, every fourth elsewhere. A coarser line near x would now and then pass over the feet, and the light would blink.
const line = new Float64Array(2 * COLS + 4), spot = {} as Point;
export function section(F: Water, x: number, z: number, t: number) { if (F.open) return line.subarray(0, 0); /* no wave to stand under */ const { w, j } = F.owner(x, z, t), rag = F.ragged(w, j, z); let n = 0, near = false; for (let c = 0; c < COLS; c += near ? 1 : c > LM.crest - 6 && c < LM.cave + 6 ? 2 : 4) { F.spot ? F.spot(w, j, c, z, t, spot, rag) : F.point(w, j, c, z, t, spot, rag); if (Number.isFinite(spot.x)) { line[n++] = spot.x; line[n++] = spot.y; near = Math.abs(spot.x - x) < 14; } } return line.subarray(0, n); }

// ---------- the water round a thing: height over it = (p - o).n - (a u^2 + b u v + c v^2), u and v along X and Z
// contact(x, y, z) -> { y, nx, ny, nz }. half: how far to look along X and Z. was: the sheet of the frame before; then the middle and the four sides are looked up afresh, each from its last answer, and the corners, which only carry the twist, when corners is set.
const SIDES = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 0], [0, 1], [1, -1], [1, 0], [1, 1]];
export function sheet(contact: Contact, p: number[], fwd: number[], half = [1.2, 0.45], was: Sheet | null = null, corners = true) {
  const s = contact(p[0], p[1], p[2]), y = s.y, n = norm([s.nx, s.ny, s.nz]); let X = sub(fwd, scale(n, dot(fwd, n))); X = Math.hypot(...X) < 1e-3 ? norm(cross(n, [0, 0, 1])) : norm(X); const Z = cross(X, n), h = new Float64Array(9); let twist = was ? was.k[1] * half[0] * half[1] * 4 : 0;
  for (let i = 0; i < 9; i++) { const [u, v] = SIDES[i]; if (!u && !v || was && u && v && !corners) continue; const a = u * half[0], b = v * half[1], x0 = p[0] + X[0] * a + Z[0] * b, y0 = y + X[1] * a + Z[1] * b, z0 = p[2] + X[2] * a + Z[2] * b; let e = was ? clamp(dot(was.n, n) > 0.9 ? was.k[0] * a * a + was.k[1] * a * b + was.k[2] * b * b - (dot(was.n, X) * a + dot(was.n, Z) * b) / dot(was.n, n) : 0, -0.6, 0.6) : 0;
    for (let k = was ? 1 : 2; k--;) { const Y = y0 + n[1] * e, c = contact(x0 + n[0] * e, Y, z0 + n[2] * e); e += clamp((c.y - Y) * n[1], -0.5, 0.5); } h[i] = clamp(e, -0.6, 0.6); }
  if (!was || corners) twist = h[8] - h[6] - h[2] + h[0]; const N = norm(sub(n, add(scale(X, (h[7] - h[1]) / 2 / half[0]), scale(Z, (h[5] - h[3]) / 2 / half[1])))); X = norm(sub(X, scale(N, dot(X, N)))); // tilted to the mean slope, so that only the bend is left over
  return { o: [p[0], y, p[2]], n: N, X, Z: cross(X, N), k: [(h[7] + h[1]) / 2 / half[0] ** 2, twist / 4 / (half[0] * half[1]), (h[5] + h[3]) / 2 / half[1] ** 2], half };
}
export const over = (s: Sheet, p: number[]) => { const d = sub(p, s.o), u = clamp(dot(d, s.X), -1.6 * s.half[0], 1.6 * s.half[0]), v = clamp(dot(d, s.Z), -1.6 * s.half[1], 1.6 * s.half[1]); return dot(d, s.n) - s.k[0] * u * u - s.k[1] * u * v - s.k[2] * v * v; };

// ---------- for the shaders
// light(p, sun, sky, ground) dims the three lights at p; shore(c, p, q, up) lays the wet edge and foam where p is near the water, q: a place that moves with the thing, for the pattern; far(c, p) is the haze of the water beside it. Colours before the tone curve.
// WATER is for a vertex shader too: the height over the sheet of water, and seen(), where a point is drawn. The engine draws the hollow of a wave in flat facets, which stand a little before the true surface and would cover the middle of a board; so what is above the water is tested against depth a hand's breadth nearer, on the same line of sight. more: metres nearer still.
export const WATER = `uniform vec3 uSO,uSN,uSX,uSK,uSH;
float water(vec3 p){vec3 d=p-uSO,Z=cross(uSX,uSN);float u=clamp(dot(d,uSX),-uSH.x*1.6,uSH.x*1.6),v=clamp(dot(d,Z),-uSH.y*1.6,uSH.y*1.6);return dot(d,uSN)-uSK.x*u*u-uSK.y*u*v-uSK.z*v*v;}
vec4 seen(mat4 m,vec3 p,vec3 eye,float more){if(uSH.z>0.){vec3 e=eye-p;float d=length(e);p+=e/d*min(d*.3,smoothstep(-.03,.01,water(p))*(.10+.012*d)+more);}return m*vec4(p,1);}`;
export const AIR = `${WATER}
uniform vec4 uOpen,uAir,uDeep;uniform vec2 uDip;uniform vec3 uWall;uniform sampler2D uEnv;
float lapH(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float lapN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(lapH(i),lapH(i+vec3(1,0,0)),f.x),mix(lapH(i+vec3(0,1,0)),lapH(i+vec3(1,1,0)),f.x),f.y),mix(mix(lapH(i+vec3(0,0,1)),lapH(i+vec3(1,0,1)),f.x),mix(lapH(i+vec3(0,1,1)),lapH(i+vec3(1,1,1)),f.x),f.y),f.z);}
// Eye under water: uDeep: how much of each colour a metre of depth takes, and 1; uDip: how far the light leans. Daylight fades with the depth of each place, and the ripples above gather the sun into a net of soft bright lines that wander over what faces up.
void light(vec3 p,inout vec3 sun,inout vec3 sky,inout vec3 ground){vec2 k=mix(uOpen.xy,uOpen.zw,clamp((p.y-uAir.x)*uAir.y,0.,1.));sun*=k.x;sky=mix(uWall,sky,k.y);ground=mix(uWall*.6,ground,k.y);
 if(uDeep.w>0.){float d=clamp(-water(p),0.,8.);vec3 e=exp(-uDeep.rgb*(d-.5));sky*=e;vec2 q=p.xz+uDip*d;float t=uAir.w,w=abs(lapN(vec3(q*3.6+vec2(.21,.13)*t,t*.55))-lapN(vec3(q.yx*4.7-vec2(.17,.26)*t,7.-t*.45)));sun*=e*(1.+(2.3*exp(-13.*w)-.62)*exp(-.16*d)*smoothstep(0.,.25,d));}}
// How much of its shine a thing keeps: under water next to none, for the water at its skin bends light nearly as much as the skin does.
float shine(vec3 p){return uDeep.w>0.?.07:uSH.z>0.?mix(.07,1.,smoothstep(-.06,-.01,water(p))):1.;}
float damp(vec3 p){return uSH.z>0.?1.-smoothstep(.02,.16,water(p)):0.;}
vec3 shore(vec3 c,vec3 p,vec3 q,vec3 lit){if(uSH.z<=0.)return c;float h=water(p),n=.6*lapN(q*42.+uAir.w)+.4*lapN(q*110.-uAir.w),e=fwidth(h)*.7,g=length(vec2(dFdx(h),dFdy(h)))/max(length(vec2(length(dFdx(p)),length(dFdy(p)))),1e-6);return mix(c,.9*lit,(1.-smoothstep(-.012-e,.016+e+.03*n,h+.028*(1.-n)))*(.12+.73*smoothstep(-.08,-.005,h))*mix(.3,1.,smoothstep(.08,.35,g))*smoothstep(.2,.5,n+.3*uSH.z));}
vec3 far(vec3 c,vec3 p,vec3 eye){if(uAir.z<=0.)return c;vec3 V=p-eye;float d=length(V);vec3 f=normalize(vec3(V.x/d,.012,V.z/d));return mix(c,textureLod(uEnv,vec2(atan(f.z,f.x)*.15915494+.5,asin(f.y)*.31830989+.5),1.5).rgb,1.-exp(-pow(d*uAir.z,1.35)));}`;
export const NONE: Air = { open: [1, 1, 1, 1], y: [0, 0], haze: 0, t: 0, wall: [0, 0, 0], sheet: null, env: null, deep: null, roof: null }; // deep: set by sunk() of life/depths.js while the eye is under water; roof: the sheet of water over the thing then, which wets no edge
// Every draw call of a figure, board, leash, ski or rope goes through here: solid, tested against depth and written to it, whatever was drawn before. Only the lap of sea.js then turns blending on and depth writing off, and puts both back.
export function setAir(gl: WebGL2RenderingContext, u: Uniforms, view: { air?: Air | null }) { const a = view.air || NONE, s = a.sheet || a.deep && a.roof; feed(gl, u, a.sheet); if (a.deep) { gl.uniform4fv(u.uDeep, a.deep); gl.uniform2fv(u.uDip, a.dip!); } else gl.uniform4f(u.uDeep, 0, 0, 0, 0); gl.uniform4fv(u.uOpen, a.open); gl.uniform4f(u.uAir, a.y[0], a.y[1], a.env ? a.haze : 0, a.t); gl.uniform3fv(u.uWall, a.wall); gl.uniform3f(u.uSH, s ? s.half[0] : 1, s ? s.half[1] : 1, a.sheet ? a.foam! : 0); if (s) { gl.uniform3fv(u.uSO, s.o); gl.uniform3fv(u.uSN, s.n); gl.uniform3fv(u.uSX, s.X); gl.uniform3fv(u.uSK, s.k); } gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE1); if (a.env) gl.bindTexture(gl.TEXTURE_2D, a.env); gl.uniform1i(u.uEnv, 1); gl.activeTexture(gl.TEXTURE0); }
