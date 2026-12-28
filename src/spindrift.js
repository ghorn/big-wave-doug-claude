// The offshore veil where it is the main spray of the break (breaks.js, veil): a curtain of mist as high as the wave, blown up and back off the whole crest. It is made of many large, faint streaks (SPRAY_VS, mist), a good many of them behind
// each other where one looks along the crest: far too much to shade for a phone. So they are drawn before everything else into a small picture, SMALL times narrower and lower, which holds how bright and how dense the mist is and how far
// away it stands; and that is laid over the finished sea once, at its own depth, so the crest in front still cuts it off sharply. Needs the table of the spray (GRAIN_FS); a phone without it gets the sheets of src/veil.glsl.js.
import { SPRAY_GRAINS, TONE } from './shaders.js';
export const SMALL = 4;
const DRIFT_FS = `#version 300 es
precision highp float;in vec4 vQ;in vec4 vC;out vec4 o;uniform sampler2D uFoam;
void main(){float r=dot(vQ.xy,vQ.xy);if(r>1.)discard;vec4 n=texture(uFoam,vQ.xy*vec2(.07,.13)+vC.yz*7.);float a=min(.95,vC.x*smoothstep(0.,.85,(1.-r)*(.15+1.25*n.a*n.a+.5*n.r)-.12));o=vec4(n.a,gl_FragCoord.w,0.,1.)*a;}`; // gl_FragCoord.w: one over the distance
const LAY_VS = `#version 300 es
in vec2 aQ;uniform vec4 uBox;out vec2 vU;void main(){vec2 p=mix(uBox.xy,uBox.zw,aQ*.5+.5);vU=p*.5+.5;gl_Position=vec4(p,0,1);}`;
const LAY_FS = `#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uDrift;uniform vec2 uFar;uniform vec3 uSunCol,uZen,uHor;uniform float uExp;
${TONE}
void main(){vec4 h=texture(uDrift,vU);if(h.a<.006)discard;float n=h.r/h.a;gl_FragDepth=clamp(.5+.5*(uFar.x+uFar.y*h.g/h.a),0.,1.);o=vec4(tone(onFoam(mix(uHor,uZen,.35))*(.72+.34*n)+uSunCol*(.34+.31*n))*h.a,h.a);}`;
// Where on the screen the mist of these waves can be: rows of tiles, each as left, bottom, right, top, -1 to 1. A wave runs past the camera: what is beside it is put where it leaves the screen.
const TX = 24, TY = 12;
function tilesOf(e, jobs, t, vp) {
  const F = e.field, M = new Uint8Array(TX * TY), out = [], tile = (q, n) => Math.floor((q * 0.5 + 0.5) * n);
  for (const { wv, runs } of jobs) for (const [c, n] of runs) { let last = null; for (let k = c; k <= c + n; k++) {
    const L = wv.L, z = wv.zp + 1.05 * wv.reach * (2 * k / 32 - 1), x = F.crestX(wv, z, t), B = [9, 9, -9, -9]; let ahead = false;
    for (const dx of [0.4, -2.4]) for (const y of [0.3, 2.3]) { const X = x + dx * L, Y = y * L, d = vp[3] * X + vp[7] * Y + vp[11] * z + vp[15], w = Math.max(d, 0.15 * L), px = (vp[0] * X + vp[4] * Y + vp[8] * z + vp[12]) / w, py = (vp[1] * X + vp[5] * Y + vp[9] * z + vp[13]) / w; ahead ||= d > 0; B[0] = Math.min(B[0], px); B[1] = Math.min(B[1], py); B[2] = Math.max(B[2], px); B[3] = Math.max(B[3], py); }
    const now = { B, ahead }; if (last && (ahead || last.ahead)) { const lo = i => Math.max(0, tile(Math.min(B[i], last.B[i]) - 0.02, i ? TY : TX)), hi = i => Math.min((i ? TY : TX) - 1, tile(Math.max(B[i + 2], last.B[i + 2]) + 0.02, i ? TY : TX)); for (let j = lo(1); j <= hi(1); j++) for (let i = lo(0); i <= hi(0); i++) M[j * TX + i] = 1; } last = now; } }
  for (let j = 0; j < TY; j++) for (let i = 0; i < TX; i++) if (M[j * TX + i]) { const a = i; while (i < TX && M[j * TX + i]) i++; out.push([2 * a / TX - 1, 2 * j / TY - 1, 2 * i / TX - 1, 2 * (j + 1) / TY - 1]); } return out.length ? out : null;
}
// Draws the mist of the spray jobs into the small picture. Returns where on the screen it is.
export function fillDrift(e, jobs, t, vp, view, W, H) {
  jobs = jobs.filter(J => J.sel === 0.2); const tiles = jobs.length ? tilesOf(e, jobs, t, vp) : null; if (!tiles) return null; const gl = e.gl, w = Math.ceil(W / SMALL), h = Math.ceil(H / SMALL), Z = e.drift ||= { P: e.program(SPRAY_GRAINS, DRIFT_FS, ['aQ']), Q: e.program(LAY_VS, LAY_FS, ['aQ']), f: gl.createFramebuffer() };
  gl.bindFramebuffer(gl.FRAMEBUFFER, Z.f); if (Z.w !== w || Z.h !== h) { gl.deleteTexture(Z.t); Z.t = gl.createTexture(); Z.w = w; Z.h = h; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, Z.t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, Z.t, 0); }
  gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const u = Z.P.u; gl.useProgram(Z.P.p); e.bind(Z.P, [['uFoam', e.tex.foam], ...e.grains.t.map((x, i) => ['uG' + i, x])]); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3f(u.uRight, view[0], view[4], view[8]); gl.uniform3f(u.uUp, view[1], view[5], view[9]); gl.bindVertexArray(e.quad);
  for (const J of jobs) for (const [c, n] of J.runs) { gl.uniform1f(u.uL, J.wv.L); gl.uniform4i(u.uAt, J.x, J.y, c, J.per); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n * J.per); } gl.disable(gl.BLEND); return tiles;
}
// Lays it over the sea. uFar: depth in the depth buffer from one over the distance.
export function drawDrift(e, tiles, m) {
  const gl = e.gl, { Q, t } = e.drift, u = Q.u, a = (m[2] * m[3] + m[6] * m[7] + m[10] * m[11]) / (m[3] * m[3] + m[7] * m[7] + m[11] * m[11]); gl.useProgram(Q.p); e.bind(Q, [['uDrift', t]]); gl.uniform2f(u.uFar, a, m[14] - a * m[15]);
  gl.uniform3fv(u.uSunCol, e.L.sunCol); gl.uniform3fv(u.uZen, e.L.zen); gl.uniform3fv(u.uHor, e.L.hor); gl.uniform1f(u.uExp, e.exposure); gl.bindVertexArray(e.quad); for (const B of tiles) { gl.uniform4f(u.uBox, ...B); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
}
