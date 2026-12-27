// Frame timing on whatever device opens the page: every break in every graphics mode.
// Gaps are animation-frame callbacks, not confirmed screen presentations, and cannot beat the display's refresh rate.
// "cost" gets past that ceiling: it draws frames back to back and reads a pixel after each, which makes the GPU finish.
import { BREAKS } from './breaks.js'; import { QUALITY } from './engine.js';
export const MODES = ['low', 'medium', 'high'];
const pct = (a, p) => a.length ? [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(p * a.length))] : null, mean = a => a.reduce((x, y) => x + y, 0) / a.length, r2 = v => v == null ? null : +v.toFixed(2);
export async function benchmark(wave, { seconds = 3.5, modes = MODES, keys = Object.keys(BREAKS), cam = 'follow', warm = 24, costFrames = 24, signal, onUpdate = () => {} } = {}) {
  const { engine: e, state } = wave, gl = e.gl, saved = { q: e.q.name, key: state.key, set: { ...state.set }, t: state.t }, old = e.onGpu, runs = [], total = modes.length * keys.length;
  let hidden = false; const hide = () => { if (document.hidden) hidden = true; }; document.addEventListener('visibilitychange', hide);
  const tick = async () => { const t = await new Promise(requestAnimationFrame); if (signal?.aborted) throw new DOMException('Stopped', 'AbortError'); if (hidden) throw new Error('The app went to the background, so the timings would be wrong. Run it again and leave it open.'); return t; };
  let lock = null; try { lock = await navigator.wakeLock?.request('screen'); } catch { /* the screen may dim; harmless for a one-minute run */ }
  wave.hold = true; const began = performance.now();
  try {
    onUpdate({ phase: 'Checking the display', progress: 0, runs, total, gaps: [] });
    const idle = []; let l = await tick(); for (let i = 0; i < 40; i++) { const n = await tick(); if (i > 8) idle.push(n - l); l = n; } const refresh = 1000 / mean(idle);
    for (const mode of modes) { e.setQuality(mode); for (const key of keys) {
      e.setBreak(key, {}); const F = e.field, w = F.wave(2), t0 = w.T, gaps = [], cpu = [], gpu = [], base = runs.length, at = (f, live = {}) => onUpdate({ phase: `${BREAKS[key].name} · ${mode}`, mode, key, index: base + 1, progress: (base + f) / total, runs, total, refresh, gaps, stats: e.stats, elapsed: (performance.now() - began) / 1000, ...live });
      const draw = t => { const c = performance.now(); e.resize(e.canvas.clientWidth, e.canvas.clientHeight); e.render(t, wave.view(F, cam, t, w.i)); return performance.now() - c; };
      at(0); const f0 = performance.now(); draw(t0); const px = new Uint8Array(4), finish = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); finish(); const first = performance.now() - f0; for (let i = 1; i < warm; i++) { await tick(); draw(t0 + i / 60); }
      e.onGpu = v => gpu.push(v); const s = await tick(); let last = s, now = s, ui = 0;
      while (now - s < seconds * 1000) { cpu.push(draw(t0 + (now - s) / 1000)); now = await tick(); gaps.push(now - last); last = now; if (now - ui > 100) { ui = now; at(0.1 + 0.75 * Math.min(1, (now - s) / (seconds * 1000)), { fps: 1000 / mean(gaps.slice(-45)) }); } }
      e.onGpu = null; let spent = 0, n = 0; const limit = Math.min(900, seconds * 400); while (n < costFrames && spent < limit) { await tick(); const c = performance.now(); for (let i = 0; i < 4 && n < costFrames; i++, n++) { draw(t0 + 1.5 + n / 60); finish(); } spent += performance.now() - c; at(0.85 + 0.15 * n / costFrames, { fps: 1000 / mean(gaps), cost: spent / n }); }
      runs.push({ mode, key, w: e.canvas.width, h: e.canvas.height, frames: gaps.length, fps: r2(1000 / mean(gaps)), p50: r2(pct(gaps, .5)), p95: r2(pct(gaps, .95)), max: r2(Math.max(...gaps)), late: gaps.filter(g => g > 1.5 * 1000 / refresh).length, cost: r2(spent / n), costFrames: n, cpu50: r2(pct(cpu, .5)), cpu95: r2(pct(cpu, .95)), gpu50: r2(pct(gpu, .5)), first: r2(first), tris: e.stats.tris, spray: e.stats.particles });
    } }
    const x = gl.getExtension('WEBGL_debug_renderer_info'), version = await (async () => { try { return (await caches.keys()).find(k => k.startsWith('wave-lab-')) || 'uncached'; } catch { return 'uncached'; } })();
    return { test: 'wave-lab-bench-2', version, renderer: x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER), agent: navigator.userAgent, installed: !!(navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches), screen: [innerWidth, innerHeight], dpr: devicePixelRatio, refresh: r2(refresh), cores: navigator.hardwareConcurrency, seconds, took: r2((performance.now() - began) / 1000), cam, order: modes, caps: modes.map(m => QUALITY[m].dpr), runs };
  } finally { document.removeEventListener('visibilitychange', hide); lock?.release().catch(() => {}); e.onGpu = old; e.setQuality(saved.q); e.setBreak(saved.key, saved.set); state.t = saved.t; wave.hold = false; }
}
// What gets pasted back: a table people can read, then the full numbers on one line.
export function report(r) {
  const c = (v, n) => String(v).padStart(n), rows = r.runs.map(x => `${x.key.padEnd(10)}${x.mode.padEnd(8)}${c(x.fps.toFixed(1), 6)}${c(x.p95.toFixed(1), 8)}${c(x.late, 6)}${c(x.cost.toFixed(1), 9)}   ${x.w}x${x.h}`);
  return `Wave Lab benchmark\n${r.renderer} · ${r.screen.join('x')} at ${r.dpr}x · display ${r.refresh.toFixed(0)} Hz · ${r.installed ? 'home screen app' : 'browser'} · ${r.version}\n\nbreak     mode       fps  p95 ms  late  cost ms   canvas\n${rows.join('\n')}\n\n${JSON.stringify(r)}`;
}
