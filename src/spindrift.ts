// The offshore veil where it is the main spray of the break (breaks.js, veil): a curtain of mist as high as the wave, blown up and back off the whole crest. It is made of many large, faint streaks (SPRAY_VS, mist), a good many of them behind
// each other where one looks along the crest: far too much to shade for a phone. So they are drawn before everything else into a small picture, SMALL times narrower and lower, which holds how bright and how dense the mist is and how far
// away it stands; and that is laid over the finished sea once, at its own depth, so the crest in front still cuts it off sharply. It is laid in tiles of 2^LEVEL small pixels: the copy of the picture reduced to one pixel a tile tells which are empty, and those cost nothing. Needs the table of the spray (GRAIN_FS); a phone without it gets the sheets of src/veil.glsl.js.
import { SPRAY_GRAINS, TONE } from './shaders.js';
import type { BreakGpu, Gpu, Prog, Unit } from './draw.js';
import type { Wave } from './field.js';
// One kind of spray of one wave, as sprayJobs() in src/engine.js makes them. sel: which kind; per: grains in each cell; runs: first cell and how many; x y: its place in the picture of the grains
export interface Job { wv: Wave; sel: number; per: number; first: number; runs: number[][]; x: number; y: number }
export interface Drift { P: Prog; Q: Prog; f: WebGLFramebuffer; t: WebGLTexture; w: number; h: number }
type DriftGpu = BreakGpu & { grains: { t: WebGLTexture[] }; drift?: Drift };
export const SMALL: Record<string, number> = { high: 4, medium: 4, low: 6 }, LEVEL = 2;
// All but the giants, whose smoke stands high over the wave (GRAIN, uFan). Its puffs are smaller, so its picture may be twice as fine, and grain is to be seen in it.
export const fan = (b: { veil?: number; plume?: object }) => !!b.veil && !b.plume;
const DRIFT_FS = `#version 300 es
precision highp float;in vec4 vQ;in vec4 vC;out vec4 o;uniform sampler2D uFoam;uniform vec3 uLx,uLy,uLz;uniform vec2 uPix;uniform float uFan; // the axes of the view, the two across scaled to the edge of the picture; two over its size
void main(){float r=dot(vQ.xy,vQ.xy);if(r>1.)discard;vec2 s=gl_FragCoord.xy*uPix-1.;float thin=1.-.9*smoothstep(-.06,uFan>0.?.07:.22,-normalize(uLx*s.x+uLy*s.y-uLz).y); // looked down upon it thins out, as the veil does (VEIL_VS): from above or behind, as in a fall, its streaks stood over the sea as blurred pillars
vec4 n=texture(uFoam,vQ.xy*vec2(.07,.13)+vC.yz*7.);float a=thin*min(.95,vC.x*smoothstep(0.,.85,(1.-r)*(.15+1.25*n.a*n.a+.5*n.r)-.12));if(uFan>0.){float q=vC.w,g=texture(uFoam,vQ.xy*.34+vC.zy*9.).a,e=(1.-r)*sqrt(1.-r),T=mix(.10,.62,sqrt(q));a=thin*min(.80,vC.x*e*smoothstep(T,T+.30,.35*n.a+.65*g+.22*(e-.5)));if(a<.004)discard;} // whole at first, then only its grain is left
o=vec4(n.a,gl_FragCoord.w,0.,1.)*a;}`; // gl_FragCoord.w: one over the distance
const LAY_VS = `#version 300 es
in vec2 aQ;uniform highp sampler2D uDrift;out vec2 vU;void main(){ivec2 n=textureSize(uDrift,${LEVEL}),i=ivec2(gl_InstanceID%n.x,gl_InstanceID/n.x);vU=(vec2(i)+aQ*.5+.5)/vec2(n);gl_Position=texelFetch(uDrift,i,${LEVEL}).a<.006?vec4(2,2,2,1):vec4(vU*2.-1.,0,1);}`;
const LAY_FS = `#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform highp sampler2D uDrift;uniform vec2 uFar;uniform vec3 uSunCol,uZen,uHor;uniform float uExp,uGrey;
${TONE}
void main(){vec4 h=textureLod(uDrift,vU,0.);float a=h.a*smoothstep(.005,.07,h.a);if(a<.004)discard;a*=1.-.3*uGrey*a;float n=h.r/h.a;gl_FragDepth=clamp(.5+.5*(uFar.x+uFar.y*h.g/h.a),0.,1.);o=vec4(tone(onFoam(mix(uHor,uZen,.35))*(.72+.34*n)+uSunCol*(.34+.31*n))*(1.+uGrey*(1.5*n-1.05))*a,a);}`;
// Its two programs and its picture's frame. After warm() (src/boot.js) they are there soon after the first picture, and the mist is drawn from then on.
export const makeDrift = (e: Gpu) => ({ P: e.program(SPRAY_GRAINS, DRIFT_FS, ['aQ']), Q: e.program(LAY_VS, LAY_FS, ['aQ']), f: e.gl.createFramebuffer() } as Drift);
// Draws the mist of the spray jobs into the small picture. Returns the number of tiles.
export function fillDrift(e: DriftGpu, jobs: Job[], t: number, vp: Float32Array, view: Float32Array, W: number, H: number) {
  jobs = jobs.filter(J => J.sel === 0.2); if (!jobs.length) return 0; const gl = e.gl, T = 1 << LEVEL, s = (SMALL[e.q.name] || 4) / (fan(e.field.def) ? 2 : 1), w = Math.ceil(W / s / T) * T, h = Math.ceil(H / s / T) * T, Z = e.drift ||= makeDrift(e);
  gl.bindFramebuffer(gl.FRAMEBUFFER, Z.f); if (Z.w !== w || Z.h !== h) { gl.deleteTexture(Z.t); Z.t = gl.createTexture(); Z.w = w; Z.h = h; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, Z.t); gl.texStorage2D(gl.TEXTURE_2D, LEVEL + 1, gl.RGBA16F, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, Z.t, 0); }
  gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const u = Z.P.u; gl.useProgram(Z.P.p); e.bind(Z.P, [['uFoam', e.tex.foam], ...e.grains.t.map((x, i) => ['uG' + i, x] as Unit)]); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3f(u.uRight, view[0], view[4], view[8]); gl.uniform3f(u.uUp, view[1], view[5], view[9]); { const a = 1 / Math.hypot(vp[0], vp[4], vp[8]), b = 1 / Math.hypot(vp[1], vp[5], vp[9]); gl.uniform3f(u.uLx, a * view[0], a * view[4], a * view[8]); gl.uniform3f(u.uLy, b * view[1], b * view[5], b * view[9]); gl.uniform3f(u.uLz, view[2], view[6], view[10]); gl.uniform2f(u.uPix, 2 / w, 2 / h); gl.uniform1f(u.uFan, fan(e.field.def) ? 1 : 0); } gl.bindVertexArray(e.quad);
  for (const J of jobs) for (const [c, n] of J.runs) { gl.uniform1f(u.uL, J.wv.L); gl.uniform4i(u.uAt, J.x, J.y, c, J.per); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n * J.per); } gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, Z.t); gl.generateMipmap(gl.TEXTURE_2D); return w * h / T / T;
}
// Lays it over the sea. uFar: depth in the depth buffer from one over the distance. uGrey: 1 at the big cold-water breaks (dense), where on film the smoke is hardly brighter than the sky behind it and never hides all of that.
export function drawDrift(e: DriftGpu, tiles: number, m: Float32Array) {
  const gl = e.gl, { Q, t } = e.drift!, u = Q.u, a = (m[2] * m[3] + m[6] * m[7] + m[10] * m[11]) / (m[3] * m[3] + m[7] * m[7] + m[11] * m[11]); gl.useProgram(Q.p); e.bind(Q, [['uDrift', t]]); gl.uniform2f(u.uFar, a, m[14] - a * m[15]);
  gl.uniform3fv(u.uSunCol, e.lit.sunCol); gl.uniform3fv(u.uZen, e.L.air.zen); gl.uniform3fv(u.uHor, e.L.air.hor); gl.uniform1f(u.uExp, e.exposure); gl.uniform1f(u.uGrey, e.field.def.plume?.dense ? 1 : 0); gl.bindVertexArray(e.quad); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, tiles);
}
