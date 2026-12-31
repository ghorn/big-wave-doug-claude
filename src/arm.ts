// The side wave of the Wedge: the arm that the tall corner of a wave leaves behind where the jetty has thrown part of the swell back. It runs left along the beach, square to it, behind its own wave and into the next one. docs/WEDGE-WAVE.md
// It depends on place and time alone, like a boil (src/rough.js), so no wave's strip needs to know of it and there is no joint. Its speed, height and place were read off the runs in docs/WEDGE.md; its outline across, and how it begins and fades, are chosen.
// def.arm: height: share of L. from: metres along the beach from the wave's peak to where it leaves the corner. speed, m/s. wide: half its foot, metres. grow, fade: metres run until it is whole; from where to where it dies away. sea, sand: x over which it begins, and ends on the beach. deep: metres of water it runs in, for the speed of its water
const clamp = (x: number) => x < 0 ? 0 : x > 1 ? 1 : x, ss = (a: number, b: number, x: number) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, dss = (a: number, b: number, x: number) => { x = (x - a) / (b - a); return x <= 0 || x >= 1 ? 0 : 6 * x * (1 - x) / (b - a); };
import type { Break, Side } from './breaks.js';
import type { Uniforms } from './draw.js';
import type { WaveField } from './field.js';
import type { Bump } from './rough.js';
export interface Arms extends Side { dir: number; now: Float64Array; n: number; t: number; top: number; at(t: number): Arms }
// armUniforms keeps its two rows on itself
declare global { interface Function { z?: Float32Array; h?: Float32Array } }
export const ARMS = 4; // at most, at one time
export function armsOf(F: WaveField) {
  const b = F.def, S = b.arm; if (!S) return null; const P = F.s.period, far = Math.min(S.fade[1], (ARMS - 1.6) * P * S.speed), q = far / S.fade[1], life = far / S.speed, A = { ...S, dir: b.dir, now: new Float64Array(ARMS * 3), n: 0, t: NaN, top: S.height * F.L * 1.4 } as Arms;
  A.at = t => { // z, height and its rate of change for each arm that is there now
    if (A.t === t) return A; A.t = t; A.n = 0; const near = S.from + life * S.speed;
    for (let i = Math.floor(t / P) + 2, end = i - 4 - Math.ceil((life + near * 2 / F.C) / P); i > end && A.n < ARMS; i--) {
      const w = F.wave(i); if (w.limit < 2 || w.dir !== b.dir) continue; const run = (t - w.T - S.from * w.tan / F.C) * S.speed; if (run <= 0 || run >= far) continue;
      const H = S.height * w.L, g = ss(0, S.grow, run), f = 1 - ss(q * S.fade[0], far, run), k = 3 * A.n++; A.now[k] = w.zp + b.dir * (S.from + run); A.now[k + 1] = H * g * f; A.now[k + 2] = H * S.speed * (dss(0, S.grow, run) * f - g * dss(q * S.fade[0], far, run));
    }
    return A; };
  return A;
}
// Height at (x, z). o collects what boil() does: slopes bl bz, rate bv, and bw, the speed of its water along the beach.
export function arm(A: Arms, x: number, z: number, t: number, o?: Bump | null) {
  const on = ss(A.sea[0], A.sea[1], x) * (1 - ss(A.sand[0], A.sand[1], x)); if (!on) return 0; A.at(t); let h = 0, r = 0, s = 0;
  for (let i = 0; i < A.n; i++) { const u = (z - A.now[3 * i]) / A.wide, q = 1 - u * u; if (q <= 0) continue; const e = q * q * q; h += A.now[3 * i + 1] * e; r += A.now[3 * i + 2] * e; s -= A.now[3 * i + 1] * 6 * u * q * q / A.wide; }
  if (o && h) { const c = A.dir * A.speed; o.bl += h * (dss(A.sea[0], A.sea[1], x) * (1 - ss(A.sand[0], A.sand[1], x)) - ss(A.sea[0], A.sea[1], x) * dss(A.sand[0], A.sand[1], x)); o.bz += on * s; o.bw = on * h * c / A.deep; o.bv += on * (r - c * s); }
  return on * h;
}
export function armUniforms(gl: WebGL2RenderingContext, u: Uniforms, A: Arms | null, t: number) { if (!u.uAz) return; const z = armUniforms.z ||= new Float32Array(4), h = armUniforms.h ||= new Float32Array(4); z.fill(0); h.fill(0); if (A) { A.at(t); for (let i = 0; i < A.n; i++) { z[i] = A.now[3 * i]; h[i] = A.now[3 * i + 1]; } gl.uniform4f(u.uAx, ...A.sea, ...A.sand); } gl.uniform4fv(u.uAz, z); gl.uniform4fv(u.uAh, h); gl.uniform1f(u.uAw, A && A.n ? 1 / A.wide : 0); }
// The same on the GPU. b: a Bump, W: its share here, as for the boils.
export const ARM_GLSL = `
uniform vec4 uAz,uAh,uAx;uniform float uAw; // side waves: where, how high | from and to in x | 1 / half width, 0 if there are none
vec3 arm(float x,float z){vec2 d=vec2(uAx.y-uAx.x,uAx.w-uAx.z),e=clamp((x-uAx.xz)/d,0.,1.),s=e*e*(3.-2.*e);vec4 u=(z-uAz)*uAw,q=max(vec4(0),1.-u*u),p=q*q*uAh;float h=dot(p,q);e=6.*e*(1.-e)/d;s.y=1.-s.y;return vec3(s.x*s.y*h,h*(e.x*s.y-s.x*e.y),-6.*uAw*s.x*s.y*dot(p,u));} // height, slope along x and z
`;
