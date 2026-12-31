// What a rider costs the graphics chip: today's Doug and Ella and the ones on trial (?doug=new, ?ella=new), the same pose, light and size. The last part of Run everything (measure.js), and figure-speed.html.
// At ride distance eight of them stand side by side, close up there is one. Never several in one place: chips that sort out what is hidden (Apple's) would work out only the last, but not where a shader throws pixels away, and the comparison would be wrong.
// Many pictures are timed as one: a phone's clock knows only whole milliseconds. The time of empty pictures is taken off.
import { createFigure } from './doug.js'; import { perspective, lookAt, mul } from '../math.js';
const FOV = 0.9856, WAYS = [['ride', 10.5, 8], ['close', 2.6, 1]]; // m to the eye, how many
// A part of the look gone from the shader, in the new Doug only: where his time goes
const all = (s, a, b) => { const r = s.replace(a, () => b); if (r === s) throw new Error('figurebench.js: the shader has changed'); return r; };
export const CUTS = [
  ['new, one colour', ([v, f]) => [v, all(f, 'void main(){', 'void main(){o=vec4(vec3(.5)+.3*vN,1);return;')]],
  ['new, plain skin and hair', ([v, f]) => [v, all(f, '{sculpt();return;}', '{o=vec4(.5,.4,.3,1);return;}')]],
  ['new, hair never cut out', ([v, f]) => [v, all(f, 'if(a<.5)discard;', '')]],
];
const mid = q => { const s = [...q].sort((a, b) => a - b), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };
export async function figures(gl, { w = 1170, h = 2532, seconds = 24, signal, onUpdate = () => {} } = {}) {
  const tick = () => new Promise((ok, no) => { const id = setTimeout(go, 100); requestAnimationFrame(() => { clearTimeout(id); setTimeout(go); }); function go() { signal?.aborted ? no(new DOMException('Stopped', 'AbortError')) : ok(); } });
  const list = [], say = (phase, progress, left) => onUpdate({ phase, progress, left: Math.ceil(left) }); let fb = null, flat = null, bufs = [];
  const todo = [['doug', 'Doug', 'today', false], ['doug', 'Doug', 'new', true], ...CUTS.map(([n, c]) => ['doug', 'Doug', n, c]), ['ella', 'Ella', 'today', false], ['ella', 'Ella', 'new', true]];
  try {
    for (const [i, [rider, who, look, trial]] of todo.entries()) { say(`Riders: fetching ${who}, ${look}`, 0.4 * i / todo.length, seconds + 2 * (todo.length - i)); await tick(); try { list.push({ who, look, f: await createFigure(gl, { rider, shirt: 'tapa', trial }) }); } catch (e) { if (signal?.aborted) throw e; list.push({ who, look, bad: String(e.message).slice(0, 120) }); } }
    const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), store = (kind, many, at) => { const b = gl.createRenderbuffer(); bufs.push(b); gl.bindRenderbuffer(gl.RENDERBUFFER, b); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, many, kind, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, b); };
    fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); store(gl.RGBA8, n, gl.COLOR_ATTACHMENT0); store(gl.DEPTH_COMPONENT24, n, gl.DEPTH_ATTACHMENT); flat = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, flat); store(gl.RGBA8, 0, gl.COLOR_ATTACHMENT0);
    const px = new Uint8Array(4), sun = [0.25, 0.866, 0.433], pose = { q: [0, 0, 0, 1], hips: [-0.02, 0.50, -0.10], feet: [[0.36, 0, 0], [-0.36, 0, 0]], crouch: 0.8, mode: 'stand', effort: 0.4, mood: 'calm', wind: [-4, 0, 1] };
    // k pictures with this rider in them, or with none: ms until the chip has done them
    const time = (f, dist, many, k, turn) => {
      const b = 0.14, at = [0, 0.75, 0], eye = [dist * Math.cos(b) * Math.cos(turn), at[1] + dist * Math.sin(b), dist * Math.cos(b) * Math.sin(turn)], vp = mul(perspective(FOV, w / h, 0.05, 200), lookAt(eye, at)), light = { eye, sun, sunCol: [1.7, 1.55, 1.3], sky: [0.4, 0.55, 0.78], ground: [0.1, 0.18, 0.26], exposure: 0.92 }, across = many > 1 ? w < h ? 2 : 4 : 1, s = performance.now();
      for (let j = 0; j < k; j++) { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND); gl.colorMask(true, true, true, true); gl.depthMask(true); gl.clearColor(0.6, 0.75, 0.9, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
        for (let i = 0; f && i < many; i++) { const down = many / across, x = (2 * (i % across) + 1) / across - 1, y = (2 * Math.floor(i / across) + 1) / down - 1, own = [...vp]; for (let q = 0; q < 4; q++) { own[4 * q] += x * vp[4 * q + 3]; own[4 * q + 1] += y * vp[4 * q + 3]; } f.draw({ vp: own, ...light }, { ...pose, t: turn + j / 60 }); }
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, flat); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, flat); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - s; };
    const cases = WAYS.flatMap(([at, dist, many]) => list.map(l => ({ l, at, dist, many, k: 1, d: [], tris: 0 }))), good = cases.filter(c => c.l.f); say('Riders', 0.4, seconds);
    for (const c of good) { await tick(); time(c.l.f, c.dist, c.many, 1, 0); c.tris = c.l.f.triangles; for (; c.k < 64 && time(c.l.f, c.dist, c.many, c.k, 0) < 50; c.k *= 2) await tick(); }
    const from = performance.now(); for (let r = 0; r < 3 || r < 15 && performance.now() - from < seconds * 1000; r++) for (const c of r % 2 ? [...good].reverse() : good) { await tick(); const turn = 0.4 + 0.8 * r, a = time(null, c.dist, c.many, c.k, turn), v = time(c.l.f, c.dist, c.many, c.k, turn), b = time(null, c.dist, c.many, c.k, turn); c.d.push((v - (a + b) / 2) / c.k / c.many); const spent = (performance.now() - from) / 1000; say(`Riders: ${c.l.who}, ${c.l.look}, ${c.at}`, 0.4 + 0.6 * Math.min(1, spent / seconds), Math.max(1, seconds - spent)); }
    return cases.map(c => { if (!c.d.length) return { who: c.l.who, look: c.l.look, at: c.at, tris: 0, ms: null, sure: null, bad: c.l.bad }; const m = mid(c.d), off = mid(c.d.map(x => Math.abs(x - m))); return { who: c.l.who, look: c.l.look, at: c.at, tris: c.tris, ms: Math.round(1000 * m) / 1000, sure: Math.round(1000 * 3 * off / Math.sqrt(c.d.length)) / 1000 }; });
  } finally { for (const l of list) l.f?.dispose(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteFramebuffer(flat); for (const b of bufs) gl.deleteRenderbuffer(b); gl.bindRenderbuffer(gl.RENDERBUFFER, null); }
}
export const figureTable = rows => `Big Wave Doug, what a rider costs, ms each\n${''.padEnd(33)}triangles      ms   +/-\n${rows.map(r => `${`${r.who}, ${r.look}`.padEnd(32)}`.slice(0, 32) + (r.ms == null ? ` ${r.at}: did not load (${r.bad})` : ` ${String(r.tris).padStart(9)}${r.ms.toFixed(2).padStart(8)}${r.sure.toFixed(2).padStart(6)}   ${r.at}`)).join('\n')}\n\nride: as in a ride, 8 beside each other. close: one, over most of the picture. The lines after "new" are the new Doug with a part of his look left out.`;
