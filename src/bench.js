// Frame timing on whatever device opens the page. Gaps are animation-frame callbacks, not confirmed screen presentations.
import { BREAKS } from './breaks.js'; import { cameraAt } from './cameras.js';
const pct = (a, p) => a.length ? [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(p * a.length))] : null, mean = a => a.reduce((x, y) => x + y, 0) / a.length;
export async function benchmark(wave, { seconds = 5, cams = ['follow'], keys = Object.keys(BREAKS), warm = 30, onStep = () => {} } = {}) {
  const { engine: e, state } = wave, saved = { key: state.key, set: state.set, t: state.t, cam: state.cam }, runs = [], tick = () => new Promise(requestAnimationFrame); wave.hold = true; const old = e.onGpu;
  try { for (const key of keys) for (const cam of cams) {
    onStep(`Measuring ${BREAKS[key].name}…`); e.setBreak(key, {}); const F = e.field, w = F.wave(2), t0 = w.T, gpu = [], gaps = [], cpu = [], draw = f => { const c = performance.now(), m = cameraAt(F, cam, f); e.resize(e.canvas.clientWidth, e.canvas.clientHeight); e.focusZ = m.focus; e.render(f, m); return performance.now() - c; };
    for (let i = 0; i < warm; i++) { await tick(); draw(t0 + i / 60); } e.onGpu = v => gpu.push(v); const s = await tick(); let last = s, now = s;
    while (now - s < seconds * 1000) { cpu.push(draw(t0 + (now - s) / 1000)); now = await tick(); gaps.push(now - last); last = now; }
    runs.push({ key, cam, frames: gaps.length, fps: 1000 / mean(gaps), p50: pct(gaps, .5), p95: pct(gaps, .95), max: Math.max(...gaps), over16: gaps.filter(g => g > 17.7).length, cpu50: pct(cpu, .5), cpu95: pct(cpu, .95), gpu: pct(gpu, .5), gpu95: pct(gpu, .95), tris: e.stats.tris, particles: e.stats.particles });
  } } finally { e.onGpu = old; wave.hold = false; Object.assign(state, saved); e.setBreak(saved.key, saved.set); }
  const g = e.gl, x = g.getExtension('WEBGL_debug_renderer_info'); return { renderer: x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER), agent: navigator.userAgent, canvas: [e.canvas.width, e.canvas.height], dpr: devicePixelRatio, quality: e.q.name, runs };
}
