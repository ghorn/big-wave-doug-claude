// The moment he comes off for good: the world slows down, its colour drains away from the edges inward, the eye leans in, the sound goes dull, and one word lands on it. Then everything goes on, and he is under water. Our own words and colours; how the word is set stands in verdict.css and lettering() alone.
// Pictures only: the ride and the ocean run on the same step function, only fewer steps a second. With reduced motion there is the word and nothing else.
//   const verdict = new Verdict(root); engine.extras.push(verdict);   last of all, it changes what was drawn
//   verdict.show({ word, line, tone, done });    each frame, dt in real seconds: dt = verdict.step(dt);  cam = verdict.lean(cam, at);  dull = verdict.k
import { later, inTurn } from '../boot.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, f) => a + (b - a) * f;
export const VERDICT = { secs: 1.6, slow: 0.25, in: 0.2, out: 0.28, skip: 0.25, lean: 0.17 }; // real seconds it lasts; share of the speed; how fast it comes and goes; from when on a tap ends it; how much closer the eye comes
// What to call it. Everything is measured or known by the game: cause and reason as in words.js, tube 0 to 1, lip: metres the falling lip is behind him, high: how far up the wave he was, 0 to 1, shut: the wave ahead of him is broken too, hit: m/s down onto the water, secs of the ride.
export function verdictOf({ cause = '', reason = '', foil = false, tube = 0, lip = NaN, high = 0, shut = false, hit = 0, secs = 0, gentle = false } = {}) {
  if (cause === 'calm') return null; /* he only drifted */ if (reason === 'end' || reason === 'shore') return secs >= 8 ? { word: 'CLEAN', tone: 'good' } : null;
  if (gentle) return { word: 'SPLASH!', tone: 'play' }; if (/bail|jump/i.test(reason)) return { word: 'BAILED', tone: 'light' };
  const k = cause || reason, near = lip < 2.5 && lip > -3, hard = word => ({ word, tone: 'hard' }), took = k === 'swept' || k === 'under';
  if (took && tube > 0.35) return hard('EATEN'); if (k === 'lip' || near && took) return hard(high > 0.7 ? 'OVER THE FALLS' : 'CRUSHED'); if (took && shut) return hard('CLOSED OUT');
  if (k === 'nose') return hard('PEARLED'); if (k === 'behind') return hard('LEFT BEHIND'); if (foil && /stall|vent|breach|slow/.test(k)) return hard('STALLED'); if (/launch|legs|reef/.test(k) || hit > 7) return hard('SLAMMED'); return hard('WIPEOUT');
}
// One word as large as the picture allows. Every line is measured, so that no font can make it too wide. Other letters later: only this and the css change.
function lettering(word) { const h = document.createElement('div'); h.className = 'word'; for (const row of word.length > 10 ? word.split(/ (?=\S+$)/) : [word]) { const r = document.createElement('span'); r.textContent = row; h.append(r); } const m = document.createElement('canvas').getContext('2d'); queueMicrotask(() => { if (!h.isConnected) return; const F = getComputedStyle(h); m.font = `${F.fontWeight} 100px ${F.fontFamily}`; const wide = Math.max(...[...h.children].map(r => m.measureText(r.textContent).width / 100 + 0.09 * (r.textContent.length - 1))); h.style.setProperty('--wide', wide.toFixed(3)); }); return h; }
export class Verdict {
  constructor(root) { this.plain = false; /* the word only */ this.s = -1; this.k = 0; this.grey = 0; this.at = [0, 0, 0]; this.cam = { eye: [0, 0, 0], target: [0, 0, 0] }; this.calm = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; if (root) { this.box = document.createElement('div'); this.box.className = 'verdict'; this.box.setAttribute('aria-hidden', 'true'); root.append(this.box); } }
  get active() { return this.s >= 0; } // the game waits with what comes next; a word for a good end holds nothing up
  show({ word, line = '', tone = 'hard', done = null }) {
    this.stop(); this.tone = tone; const B = this.box; if (B) { B.dataset.tone = tone; const h = lettering(word), p = document.createElement('p'); p.textContent = line; B.replaceChildren(h, ...(line ? [p] : [])); B.classList.add('on'); }
    if (tone === 'good') { this.away = setTimeout(() => this.clear(), 1300); return; } this.s = 0; this.done = done; }
  clear() { clearTimeout(this.away); this.box?.classList.remove('on'); }
  end() { if (this.s < 0) return; this.s = -1; this.clear(); const f = this.done; this.done = null; f?.(); }
  stop() { this.done = null; this.s = -1; this.k = this.grey = 0; this.clear(); }
  skip() { if (this.s > VERDICT.skip && this.s < VERDICT.secs - VERDICT.out) { this.s = VERDICT.secs - VERDICT.out; return true; } return this.s >= 0; }
  step(dt) { if (this.s < 0) { this.k = this.grey = 0; return dt; } this.s += dt; const V = VERDICT, k = ss(0, V.in, this.s) * (1 - ss(V.secs - V.out, V.secs, this.s)); this.k = k; this.grey = this.calm || this.plain || this.tone === 'play' ? 0 : (this.tone === 'light' ? 0.75 : 1) * ss(0.02, 0.34, this.s) * (1 - ss(V.secs - V.out, V.secs, this.s)); this.close = this.calm || this.plain ? 0 : ss(0, V.secs, this.s); if (this.s > V.secs - V.out) this.clear(); if (this.s >= V.secs) { this.end(); this.k = this.grey = 0; } return this.calm || this.plain ? dt : dt * mix(1, V.slow, k); }
  lean(cam, at) { for (let i = 0; i < 3; i++) this.at[i] = at[i]; if (this.s < 0 || this.calm) return cam; const c = this.cam, f = Math.max(this.close, 0.8 * ss(0, 0.35, this.s)) * this.fade(), q = 0.55 * f; for (let i = 0; i < 3; i++) { c.eye[i] = cam.eye[i]; c.target[i] = mix(cam.target[i], at[i], q); } c.target[1] += 0.13 * f * Math.hypot(at[0] - cam.eye[0], at[1] - cam.eye[1], at[2] - cam.eye[2]); /* he sinks below the word */ c.fov = cam.fov * (1 - 1.6 * VERDICT.lean * f); c.roll = (cam.roll || 0) + 0.055 * f; c.near = cam.near; c.dry = cam.dry; return c; }
  fade() { return 1 - ss(VERDICT.secs - VERDICT.out, VERDICT.secs, this.s); }
  // Ready before the first fall, so that the moment itself does not stop the picture: src/boot.js
  prepare(e) { if (this.P || this.asked || this.calm) return; this.asked = true; const gl = e.gl; inTurn(e, () => { if (this.P || !this.asked) return; this.P = e.program(VS, FS, []); this.vao ||= gl.createVertexArray(); return later(e, [[this.P, () => { gl.bindVertexArray(this.vao); gl.drawArrays(gl.TRIANGLES, 0, 3); }, { depth: false }]]); }); } // frame() says what is wrong
  // The finished picture is copied once and drawn again without its colour; near him some of it stays. Only while it lasts.
  frame(e, t, cam, vp) {
    this.prepare(e); if (!(this.grey > 0.004)) return; const gl = e.gl, W = e.canvas.width, H = e.canvas.height, P = this.P ||= e.program(VS, FS, []), T = this.T ||= gl.createTexture(), a = this.at, w = vp[3] * a[0] + vp[7] * a[1] + vp[11] * a[2] + vp[15], x = (vp[0] * a[0] + vp[4] * a[1] + vp[8] * a[2] + vp[12]) / w, y = (vp[1] * a[0] + vp[5] * a[1] + vp[9] * a[2] + vp[13]) / w;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T); if (this.W !== W || this.H !== H) { gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGB, 0, 0, W, H, 0); this.W = W; this.H = H; for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); } else gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, W, H);
    gl.useProgram(P.p); gl.uniform1i(P.u.uT, 0); gl.uniform4f(P.u.uK, w > 0 ? x : 0, w > 0 ? y : 0, W / H, this.grey); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.disable(gl.BLEND); gl.bindVertexArray(this.vao ||= gl.createVertexArray()); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); }
  dispose(e) { this.stop(); this.box?.remove(); const gl = e.gl; if (this.T) gl.deleteTexture(this.T); if (this.P) gl.deleteProgram(this.P.p); if (this.vao) gl.deleteVertexArray(this.vao); this.T = this.P = this.vao = null; this.asked = false; }
}
const VS = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}`;
const FS = `#version 300 es
precision highp float;uniform sampler2D uT;uniform vec4 uK;out vec4 o; // x y of him in the picture, its shape, how far
void main(){ivec2 i=ivec2(gl_FragCoord.xy);vec2 s=vec2(textureSize(uT,0)),p=gl_FragCoord.xy/s*2.-1.;vec3 c=texelFetch(uT,i,0).rgb;float g=dot(c,vec3(.30,.59,.11)),r=length((p-uK.xy)*vec2(uK.z,1.)),k=uK.w*mix(.62,1.,smoothstep(.12,.75,r)),v=1.-.42*uK.w*smoothstep(.55,1.5,length(p*vec2(.85,1.)));
 vec3 ink=mix(vec3(.045,.065,.085),vec3(.70,.70,.68),smoothstep(-.05,1.02,g));float b=1.-.34*uK.w*smoothstep(.0,.45,p.y)*(1.-smoothstep(.72,1.25,p.y));o=vec4(mix(c,ink,k)*v*b,1);}`; // ink on paper, not plain grey, its whites held down behind the word
