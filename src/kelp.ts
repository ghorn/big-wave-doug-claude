// Beds of giant kelp that reach the surface: x, z, half width across and along the coast, metres in wave axes. Where they lie is chosen: 6 to 11 m of water, outside the waves. See docs/FLOOR.md.
// The fronds take the short chop and the ripples out of the water and leave the swell as it is. kelpAt() is the one shape for the CPU and, as KELP_GLSL, for both water shaders. 0 at once where there is none.
import { TILES } from './tiles.js';
export const KELP: Record<string, number[][]> = { steamer: [[-75, 90, 24, 50], [-8, 222, 27, 58]] };
export const DAMP = 0.65; // share of the chop's height gone where the canopy is closed: by eye
const ss = (a: number, b: number, x: number) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function kelpAt(K: number[][] | null | undefined, x: number, z: number) {
  if (!K) return 0; let m = 9; for (const b of K) { const u = (x - b[0]) / b[2], v = (z - b[1]) / b[3]; m = Math.min(m, u * u + v * v); } if (m > 1.9) return 0;
  return ss(1.3, 0.5, m + 0.3 * (Math.sin(0.21 * x + 0.9 * Math.sin(0.067 * z)) + Math.sin(0.13 * z - 0.11 * x + 2)));
}
export const kelpUniform = (gl: WebGL2RenderingContext, u: Record<string, WebGLUniformLocation>, key: string) => { const K = KELP[key], T = TILES[key]; if (u.uKp) gl.uniform4fv(u.uKp, new Float32Array(T || (K ? K.flatMap(b => [b[0], b[1], 1 / b[2], 1 / b[3]]) : 8 as unknown as number[]))); };
export const KELP_GLSL = `
uniform vec4 uKp[2];                     // kelp beds: x z 1/half widths, src/kelp.js
float kelp(vec2 p){if(uKp[0].z<=0.)return 0.;vec2 a=(p-uKp[0].xy)*uKp[0].zw,b=(p-uKp[1].xy)*uKp[1].zw;float m=min(dot(a,a),dot(b,b));return m>1.9?0.:ss(1.3,.5,m+.3*(sin(.21*p.x+.9*sin(.067*p.y))+sin(.13*p.y-.11*p.x+2.)));}
`;
