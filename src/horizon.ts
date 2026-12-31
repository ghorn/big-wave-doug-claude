// Haze over the horizon while the land behind a break is still on its way, so that it comes out of the haze and does not jump into view. An engine.extras entry that takes itself out when it is not needed.
//   const haze = new Horizon(engine); haze.until(promise);
import { invert } from './math.js'; import { SKY_FN, SKY_VS, TONE } from './shaders.js';
import type { Camera, Gpu } from './draw.js';
interface Hazed extends Gpu { field: { open?: boolean; L: number }; extras: object[]; under?: boolean }
export interface Horizon { e: Hazed; k: number; waits: number; fresh: boolean; at: number }
const FS = `#version 300 es
precision highp float;in vec2 vP;out vec4 o;uniform mat4 uInv;uniform float uExp,uK;${SKY_FN.slice(0, SKY_FN.indexOf('float cloudK'))}${TONE}
void main(){vec4 a=uInv*vec4(vP,1,1);vec3 d=normalize(a.xyz/a.w);float h=d.y/(d.y>0.?.075:.02),k=uK*exp(-h*h);if(k<.004)discard;o=vec4(tone(skyBase(d))*k,k);}`;
const VS = SKY_VS.replace('out vec2 vP;', 'out vec2 vP;uniform float uZ;').replace('vec4(aP,1.,1.)', 'vec4(aP,uZ,1.)'), FULL = 0.9, IN = 400, OUT = 1500; // thickest; ms to come and to clear
export const hazeProgram = (e: Gpu) => e.programs.haze ||= e.program(VS, FS, ['aP']); // src/boot.js starts it
export class Horizon {
  constructor(engine: Hazed) { this.e = engine; this.k = 0; this.waits = 0; this.fresh = true; }
  until<T>(p: Promise<T>) { if (this.e.field.open) return p; this.waits++; if (!this.e.extras.includes(this)) { this.e.extras.unshift(this); this.at = performance.now(); } if (this.fresh) this.k = 1; this.fresh = false; const end = () => { this.waits--; }; p.then(end, end); return p; } // there from the first picture on; later it draws in
  frame(e: Hazed, t: number, cam: Camera, vp: Float32Array) {
    const now = performance.now(), dt = Math.min(100, now - this.at); this.at = now; this.k = Math.min(1, Math.max(0, this.k + (this.waits ? dt / IN : -dt / OUT))); if (!this.k && !this.waits) { e.extras = e.extras.filter(x => x !== this); return; } if (e.under || e.field.open) return;
    const { gl } = e, P = hazeProgram(e), u = P.u, E = cam.eye, f = cam.target.map((v, i) => v - E[i]), l = Math.hypot(...f), D = 12 * e.field.L, q = E.map((v, i) => v + f[i] / l * D), row = (r: number) => vp[r] * q[0] + vp[4 + r] * q[1] + vp[8 + r] * q[2] + vp[12 + r]; // behind the wave, in front of the shore
    gl.useProgram(P.p); e.sky(u, t, true); gl.uniform1f(u.uExp, e.exposure); gl.uniform1f(u.uK, FULL * this.k * this.k * (3 - 2 * this.k)); gl.uniform1f(u.uZ, row(2) / row(3)); gl.uniformMatrix4fv(u.uInv, false, invert(vp)); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(e.tri); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); gl.depthMask(true); gl.bindVertexArray(null);
  }
}
