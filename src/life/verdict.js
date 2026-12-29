// The moment he comes off for good: the world slows down, its colour drains away from the edges inward, the eye leans in, the sound goes dull, and one word lands on it. Then everything goes on, he is under water, and the word stays until he does. A parody of the best known word of the kind, with our own words and letters; how it is set stands in verdict.css and lettering() alone.
// Pictures only: the ride and the ocean run on the same step function, only fewer steps a second. With reduced motion there is the word and nothing else.
//   const verdict = new Verdict(root); engine.extras.push(verdict);   last of all, it changes what was drawn
//   verdict.show({ word, line, tone, done });    each frame, dt in real seconds: dt = verdict.step(dt);  cam = verdict.lean(cam, at);  dull = verdict.k
import { later, inTurn } from '../boot.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, f) => a + (b - a) * f;
export const VERDICT = { secs: 1.6, slow: 0.25, in: 0.2, out: 0.28, skip: 0.25, lean: 0.17, stays: 0.5 }; // real seconds the slow moment lasts; share of the speed; how fast it comes and goes; from when on a tap ends it; how much closer the eye comes; how much of the grey stays with the word
// What to call it. Everything is measured or known by the game: cause and reason as in words.js, tube 0 to 1, lip: metres the falling lip is behind him, high: how far up the wave he was, 0 to 1, shut: the wave ahead of him is broken too, hit: m/s down onto the water, secs of the ride.
export function verdictOf({ cause = '', reason = '', foil = false, tube = 0, lip = NaN, high = 0, shut = false, hit = 0, secs = 0, gentle = false } = {}) {
  if (cause === 'calm') return null; /* he only drifted */ if (reason === 'end' || reason === 'shore') return secs >= 8 ? { word: 'CLEAN', tone: 'good' } : null;
  if (gentle) return { word: 'SPLASH!', tone: 'play' }; if (/bail|jump/i.test(reason)) return { word: 'BAILED', tone: 'light' };
  const k = cause || reason, near = lip < 2.5 && lip > -3, hard = word => ({ word, tone: 'hard' }), took = k === 'swept' || k === 'under';
  if (took && tube > 0.35) return hard('EATEN'); if (k === 'lip' || near && took) return hard(high > 0.7 ? 'OVER THE FALLS' : 'CRUSHED'); if (took && shut) return hard('CLOSED OUT');
  if (k === 'nose') return hard('PEARLED'); if (k === 'behind') return hard('LEFT BEHIND'); if (foil && /stall|vent|breach|slow/.test(k)) return hard('STALLED'); if (/launch|legs|reef/.test(k) || hit > 7) return hard('SLAMMED'); return hard('WIPEOUT');
}
// Our own letters, drawn here by hand for these words: heavy, narrow, with slits for holes and spurs at the ends of the stems. The capitals stand from 0 to 100; [width, path].
const LETTERS = {
  A: [66, 'M17 0H49L64 88L69 100H35L39 88L37 75H28L26 88L30 100H-5L1 88ZM32.5 22L29 58H36Z'], B: [63, 'M-5 0H34Q61 1 61 24V32Q60 45 50 49Q63 53 63 68V75Q62 99 34 100H-5L0 88V12ZM27 17V41Q35 40 35 33V25Q35 18 27 17ZM27 58V83Q36 82 36 74V67Q36 59 27 58Z'],
  C: [62, 'M31 -2Q60 -2 62 24V44L36 38V24Q31.5 13 27 24V76Q31.5 87 36 76V62L62 56V76Q60 102 31 102Q3 102 0 76V24Q3 -2 31 -2Z'], D: [63, 'M-5 0H34Q63 2 63 30V70Q63 98 34 100H-5L0 88V12ZM27 17V83Q36 82 36 70V30Q36 18 27 17Z'],
  E: [53, 'M-5 0H50L54 29L45 19H27V40H40L46 33V66L40 59H27V81H45L55 70L51 100H-5L0 88V12Z'], F: [51, 'M-5 0H50L54 29L45 19H27V41H40L46 34V67L40 60H27V88L32 100H-5L0 88V12Z'],
  H: [63, 'M-5 0H31L27 12V40H36V12L32 0H68L63 12V88L68 100H32L36 88V59H27V88L31 100H-5L0 88V12Z'], I: [27, 'M-5 0H32L27 12V88L32 100H-5L0 88V12Z'], L: [50, 'M-5 0H32L27 12V80H41L52 66L50 100H-5L0 88V12Z'],
  M: [92, 'M-5 0H30L46 44L62 0H97L92 12V88L97 100H61L65 88V50L52 86H40L27 50V88L31 100H-5L0 88V12Z'], N: [64, 'M-5 0H26L40 44V12L35 0H69L64 12V102H40L24 56V88L29 100H-5L0 88V12Z'],
  O: [63, 'M31.5 -2Q60 -2 63 24V76Q60 102 31.5 102Q3 102 0 76V24Q3 -2 31.5 -2ZM27 24V76Q31.5 87 36 76V24Q31.5 13 27 24Z'], P: [61, 'M-5 0H34Q62 1 62 27V36Q62 62 34 63H27V88L32 100H-5L0 88V12ZM27 17V47Q36 46 36 37V27Q36 18 27 17Z'],
  R: [63, 'M-5 0H34Q62 1 62 25V33Q61 48 51 52Q63 56 63 69V88L69 100H37V72Q37 62 27 61V88L32 100H-5L0 88V12ZM27 17V45Q36 44 36 36V26Q36 18 27 17Z'], S: [60, 'M30 -2Q57 -2 59 22V41L34 34V24Q30 13 26 24Q25 32 36 39Q60 52 60 74Q58 102 30 102Q2 102 0 78V58L26 65V76Q30 87 35 76Q36 66 24 59Q1 46 1 25Q2 -2 30 -2Z'],
  T: [62, 'M0 0H62L65 33L55 20H44.5V88L50 100H12L17.5 88V20H7L-3 33Z'], U: [63, 'M-5 0H31L27 12V76Q31.5 87 36 76V12L32 0H68L63 12V76Q60 102 31.5 102Q3 102 0 76V12Z'], V: [65, 'M-5 0H31L27 12L33 60L38 12L35 0H70L64 12L47 102H18L1 12Z'],
  W: [98, 'M-5 0H31L27 12L31 56L37 12L33 0H66L62 12L68 56L71 12L67 0H103L97 12L84 102H57L49.5 50L42 102H14L1 12Z'], '!': [30, 'M0 0H30L23 64H7ZM2 74H28V100H2Z'] };
const SLIM = 0.88, GAP = 7, SPACE = 26, EDGE = 14; // how much narrower they are set, between letters, between words, room for the black edge
// One word as large as the picture allows; a long one in two rows, and in one for a phone on its side: verdict.css shows the one that fits
const lettering = word => word.length > 10 ? [set(word.split(/ (?=\S+$)/), 'two'), set([word], 'one')] : [set([word], '')];
function set(rows, how) {
  const N = 'http://www.w3.org/2000/svg', svg = document.createElementNS(N, 'svg'), wide = rows.map(r => [...r].reduce((x, c) => x + (c === ' ' ? SPACE : LETTERS[c][0] * SLIM + GAP), -GAP)), W = Math.max(...wide), H = 118 * rows.length - 18; svg.setAttribute('class', 'word ' + how); svg.setAttribute('viewBox', `${-EDGE} ${-EDGE} ${W + 2 * EDGE} ${H + 2 * EDGE}`); svg.style.setProperty('--shape', ((W + 2 * EDGE) / (H + 2 * EDGE)).toFixed(3)); svg.style.setProperty('--rows', rows.length);
  const edge = document.createElementNS(N, 'g'), fill = document.createElementNS(N, 'g'); edge.setAttribute('class', 'edge'); /* all edges first, or each would cut into the letter before it */
  rows.forEach((r, i) => { let x = (W - wide[i]) / 2; for (const c of r) { if (c === ' ') { x += SPACE; continue; } const p = document.createElementNS(N, 'path'); p.setAttribute('d', LETTERS[c][1]); p.setAttribute('transform', `translate(${x} ${118 * i}) scale(${SLIM} 1)`); fill.append(p); x += LETTERS[c][0] * SLIM + GAP; } }); for (const p of fill.children) edge.append(p.cloneNode()); svg.append(edge, fill); return svg; }
export class Verdict {
  constructor(root) { this.plain = false; /* the word only */ this.s = -1; this.k = this.close = 0; this.grey = 0; this.at = [0, 0, 0]; this.cam = { eye: [0, 0, 0], target: [0, 0, 0] }; this.calm = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; if (root) { this.box = document.createElement('div'); this.box.className = 'verdict'; this.box.setAttribute('aria-hidden', 'true'); root.append(this.box); } }
  get active() { return this.s >= 0; } // the game waits with what comes next; a word for a good end holds nothing up
  show({ word, line = '', tone = 'hard', done = null }) {
    this.stop(); this.tone = tone; const B = this.box; if (B) { B.dataset.tone = tone; const p = document.createElement('p'); p.textContent = line; B.replaceChildren(...lettering(word), ...(line ? [p] : [])); B.classList.add('on'); }
    this.held = 0; if (tone === 'good') return; this.s = this.close = 0; /* or its first picture leans in as far as the last word's did */ this.done = done; }
  clear() { this.box?.classList.remove('on'); }
  end() { if (this.s < 0) return; this.s = -1; const f = this.done; /* the word stays until stop(), when he goes on */ this.done = null; f?.(); }
  stop() { this.done = null; this.s = -1; this.k = this.grey = this.held = 0; this.clear(); }
  skip() { if (this.s > VERDICT.skip && this.s < VERDICT.secs - VERDICT.out) { this.s = VERDICT.secs - VERDICT.out; return true; } return this.s >= 0; }
  step(dt) { if (this.s < 0) { this.k = 0; this.grey = this.held; return dt; } this.s += dt; const V = VERDICT, k = ss(0, V.in, this.s) * (1 - ss(V.secs - V.out, V.secs, this.s)); this.k = k; this.grey = this.calm || this.plain || this.tone === 'play' ? 0 : (this.tone === 'light' ? 0.75 : 1) * ss(0.02, 0.34, this.s) * mix(1, V.stays, ss(V.secs - V.out, V.secs, this.s)); this.close = this.calm || this.plain ? 0 : ss(0, V.secs, this.s); if (this.s >= V.secs) { this.held = this.grey; this.end(); this.k = 0; } return this.calm || this.plain ? dt : dt * mix(1, V.slow, k); }
  lean(cam, at) { for (let i = 0; i < 3; i++) this.at[i] = at[i]; if (this.s < 0 || this.calm) return cam; const c = this.cam, f = Math.max(this.close, 0.8 * ss(0, 0.35, this.s)) * this.fade(), q = 0.55 * f; for (let i = 0; i < 3; i++) { c.eye[i] = cam.eye[i]; c.target[i] = mix(cam.target[i], at[i], q); } c.target[1] += 0.13 * f * Math.hypot(at[0] - cam.eye[0], at[1] - cam.eye[1], at[2] - cam.eye[2]); /* he sinks below the word */ c.fov = cam.fov * (1 - 1.6 * VERDICT.lean * f); c.roll = (cam.roll || 0) + 0.055 * f; c.near = cam.near; c.dry = cam.dry; return c; }
  fade() { return 1 - ss(VERDICT.secs - VERDICT.out, VERDICT.secs, this.s); }
  // Ready before the first fall, so that the moment itself does not stop the picture: src/boot.js
  prepare(e) { if (this.P || this.asked || this.calm) return; this.asked = true; const gl = e.gl; inTurn(e, () => { if (this.P || !this.asked) return; this.P = e.program(VS, FS, []); this.vao ||= gl.createVertexArray(); return later(e, [[this.P, () => { gl.bindVertexArray(this.vao); gl.drawArrays(gl.TRIANGLES, 0, 3); }, { depth: false }]]); }); } // frame() says what is wrong
  // The finished picture is copied once and drawn again without its colour; near him some of it stays. Only while it lasts.
  frame(e, t, cam, vp) {
    this.prepare(e); if (!(this.grey > 0.004) || document.body.classList.contains('film')) return; /* the replay has its colours */ const gl = e.gl, W = e.canvas.width, H = e.canvas.height, P = this.P ||= e.program(VS, FS, []), T = this.T ||= gl.createTexture(), a = this.at, w = vp[3] * a[0] + vp[7] * a[1] + vp[11] * a[2] + vp[15], x = (vp[0] * a[0] + vp[4] * a[1] + vp[8] * a[2] + vp[12]) / w, y = (vp[1] * a[0] + vp[5] * a[1] + vp[9] * a[2] + vp[13]) / w;
    if (e.extras.at(-1) === this) gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH]); /* the arrows of the flow come after it and need the depth */ gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T); if (this.W !== W || this.H !== H) { gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGB, 0, 0, W, H, 0); this.W = W; this.H = H; for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); } else gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, W, H);
    gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.COLOR]); /* The copy ends the pass on a phone, and without a word all its samples would be stored and fetched again, though every pixel is written anew here */
    gl.useProgram(P.p); gl.uniform1i(P.u.uT, 0); gl.uniform4f(P.u.uK, w > 0 ? x : 0, w > 0 ? y : 0, W / H, this.grey); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.disable(gl.BLEND); gl.bindVertexArray(this.vao ||= gl.createVertexArray()); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); }
  dispose(e) { this.stop(); this.box?.remove(); const gl = e.gl; if (this.T) gl.deleteTexture(this.T); if (this.P) gl.deleteProgram(this.P.p); if (this.vao) gl.deleteVertexArray(this.vao); this.T = this.P = this.vao = null; this.asked = false; }
}
const VS = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}`;
const FS = `#version 300 es
precision highp float;uniform sampler2D uT;uniform vec4 uK;out vec4 o; // x y of him in the picture, its shape, how far
void main(){ivec2 i=ivec2(gl_FragCoord.xy);vec2 s=vec2(textureSize(uT,0)),p=gl_FragCoord.xy/s*2.-1.;vec3 c=texelFetch(uT,i,0).rgb;float g=dot(c,vec3(.30,.59,.11)),r=length((p-uK.xy)*vec2(uK.z,1.)),k=uK.w*mix(.62,1.,smoothstep(.12,.75,r)),v=1.-.42*uK.w*smoothstep(.55,1.5,length(p*vec2(.85,1.)));
 vec3 ink=mix(vec3(.045,.065,.085),vec3(.70,.70,.68),smoothstep(-.05,1.02,g));float b=1.-.34*uK.w*smoothstep(.0,.45,p.y)*(1.-smoothstep(.72,1.25,p.y));o=vec4(mix(c,ink,k)*v*b,1);}`; // ink on paper, not plain grey, its whites held down behind the word
