import { loadAtlas } from './atlas.js'; import { WaveEngine } from './engine.js'; import { BREAKS } from './breaks.js';
import { CAMERAS, cameraAt, focusWave } from './cameras.js'; import { COLS, LM } from './layout.js';
const $ = id => document.getElementById(id), q = new URLSearchParams(location.search), num = (k, d) => q.has(k) && isFinite(+q.get(k)) ? +q.get(k) : d;
const SLIDERS = [
  ['size', 'Size', 0.5, 1.6, 0.01, v => `${Math.round(v * 100)}%`], ['period', 'Seconds between waves', 9, 24, 0.5, v => `${v.toFixed(1)} s`], ['angle', 'Peel angle', 22, 70, 1, v => `${v}°`],
  ['hollow', 'Hollowness', 0, 1, 0.01, v => `${Math.round(v * 100)}%`], ['sets', 'Set variation', 0, 1.5, 0.05, v => `${Math.round(v * 100)}%`], ['wind', 'Offshore wind', 0, 25, 1, v => `${v} kt`],
];
const state = { key: BREAKS[q.get('break')] ? q.get('break') : 'pipeline', cam: CAMERAS[q.get('cam')] ? q.get('cam') : 'follow', t: 0, playing: !q.has('paused'), speed: num('speed', 1), orbit: { yaw: num('yaw', 0), pitch: num('pitch', 0), zoom: num('zoom', 1) }, set: {}, tab: 'swell' };
const wave = window.wave = { frames: 0, state, scale: 1 };
const fail = e => { console.error(e); $('fail').hidden = false; $('fail').textContent = `The wave could not start. ${e.message}`; };
try { await start(); } catch (e) { fail(e); }

if ('serviceWorker' in navigator && (location.protocol === 'https:' || q.has('sw')) && !q.has('hold')) {
  const had = !!navigator.serviceWorker.controller; let going = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !going) { going = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js').then(r => { const offer = w => { $('update').hidden = false; $('update').onclick = () => w.postMessage('update'); }; if (r.waiting && had) offer(r.waiting); r.addEventListener('updatefound', () => { const w = r.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); }); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); }); }).catch(e => console.warn('offline copy unavailable', e));
}

async function start() {
  const atlas = await (window.WAVE_ATLAS ? window.WAVE_ATLAS() : loadAtlas()), mobile = matchMedia('(pointer: coarse)').matches;
  const engine = wave.engine = new WaveEngine($('gl'), atlas, { break: state.key, quality: ['high', 'medium', 'low'].includes(q.get('quality')) ? q.get('quality') : mobile ? 'medium' : 'high', antialias: q.get('aa') !== '0' });
  const F = engine.field; wave.atlas = atlas;
  for (const [k] of SLIDERS) if (q.has(k)) state.set[k] = num(k);
  const firstWave = () => { const w = F.wave(1 + Math.round(F.def.setSize / 2)); return w.T - 1.2 * w.tu; };
  const apply = () => { engine.setBreak(state.key, state.set); if (q.has('sun')) engine.setSky({ sunEl: num('sun') }); };
  const labels = () => {
    $('name').textContent = F.def.name; $('place').textContent = F.def.place;
    for (const b of $('breaks').children) b.setAttribute('aria-pressed', b.dataset.k === state.key); for (const b of $('cams').children) b.setAttribute('aria-pressed', b.dataset.k === state.cam);
    $('play').textContent = state.playing ? '❚❚' : '▶'; $('play').setAttribute('aria-label', state.playing ? 'Pause' : 'Play'); $('speed').textContent = `${state.speed}×`;
    for (const [k, , , , , f] of SLIDERS) { $('s-' + k).value = F.s[k]; $('o-' + k).textContent = f(F.s[k]); }
  };
  const pickBreak = k => { state.key = k; state.set = {}; apply(); state.t = firstWave(); labels(); };
  const pickCam = k => { state.cam = k; state.orbit = { yaw: 0, pitch: 0, zoom: 1 }; labels(); };
  const button = (host, k, text, fn, title) => { const b = document.createElement('button'); b.textContent = text; b.dataset.k = k; if (title) b.title = title; b.onclick = fn; host.append(b); };
  for (const [k, b] of Object.entries(BREAKS)) button($('breaks'), k, b.name, () => pickBreak(k)); for (const [k, c] of Object.entries(CAMERAS)) button($('cams'), k, c.name, () => pickCam(k), c.hint);
  for (const [k, name, lo, hi, step] of SLIDERS) { const l = document.createElement('label'); l.className = 'row'; l.innerHTML = `${name} <output id="o-${k}"></output><input id="s-${k}" type="range" min="${lo}" max="${hi}" step="${step}">`; $('sliders').append(l);
    $('s-' + k).oninput = e => { // keep the wave being watched in place while its shape changes
      const w = focusWave(F, state.t).w, phase = (state.t - w.T) / w.tu; state.set[k] = +e.target.value; apply(); const n = F.wave(w.i); state.t = n.T + phase * n.tu; labels(); }; }
  $('reset').onclick = () => pickBreak(state.key);
  const toggle = () => { state.playing = !state.playing; labels(); }, step = d => { const w = focusWave(F, state.t).w, n = F.wave(Math.max(0, w.i + d)); state.t = n.T - 1.5 * n.tu; };
  $('play').onclick = toggle; $('prev').onclick = () => step(-1); $('nextw').onclick = () => step(1); $('speed').onclick = () => { state.speed = { 1: 0.5, 0.5: 0.25, 0.25: 0.1 }[state.speed] || 1; labels(); };
  const panel = on => { $('panel').hidden = !on; $('tune').setAttribute('aria-expanded', on); }; $('tune').onclick = () => panel($('panel').hidden); $('closePanel').onclick = () => { panel(false); $('tune').focus(); };
  const tab = k => { state.tab = k; for (const b of document.querySelectorAll('[data-tab]')) b.setAttribute('aria-selected', b.dataset.tab === k); for (const p of document.querySelectorAll('[data-pane]')) p.hidden = p.dataset.pane !== k; };
  for (const b of document.querySelectorAll('[data-tab]')) b.onclick = () => tab(b.dataset.tab);
  $('debug').onchange = e => { engine.debug = +e.target.value; }; $('quality').value = engine.q.name; $('quality').onchange = e => { engine.setQuality(e.target.value); wave.scale = 1; }; $('auto').onchange = () => { wave.scale = 1; };
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT/.test(e.target.tagName)) return; const k = e.key.toLowerCase(), bk = Object.keys(BREAKS), ck = Object.keys(CAMERAS);
    if (k === ' ' && e.target.tagName !== 'BUTTON') { toggle(); e.preventDefault(); } else if (+k >= 1 && +k <= 4) pickBreak(bk[k - 1]); else if (k === 'c') pickCam(ck[(ck.indexOf(state.cam) + 1) % ck.length]); else if (k === 'arrowright') state.t += state.playing ? 1 : 0.05; else if (k === 'arrowleft') state.t -= state.playing ? 1 : 0.05; else if (k === 'escape') panel(false); });
  // look around
  const pts = new Map(); let pinch = 0; const C = $('gl');
  C.onpointerdown = e => { pts.set(e.pointerId, e); C.setPointerCapture(e.pointerId); pinch = 0; }; C.onpointerup = C.onpointercancel = e => { pts.delete(e.pointerId); pinch = 0; };
  C.onpointermove = e => { const p = pts.get(e.pointerId); if (!p) return; pts.set(e.pointerId, e); if (pts.size === 1) { state.orbit.yaw += (e.clientX - p.clientX) * 0.005; state.orbit.pitch += (e.clientY - p.clientY) * 0.004; } else { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) zoom(pinch / d); pinch = d; } };
  const zoom = f => { state.orbit.zoom = Math.max(0.25, Math.min(4, state.orbit.zoom * f)); }; C.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.001)); }, { passive: false });
  C.addEventListener('webglcontextlost', e => { e.preventDefault(); fail(new Error('The graphics context was lost. Reload the page.')); });
  C.addEventListener('webglcontextrestored', () => location.reload()); // iOS drops the context of apps left in the background

  apply(); state.t = num('t', firstWave()); labels(); engine.debug = num('debug', 0); $('debug').value = engine.debug;
  if (q.has('panel')) { panel(true); tab(q.get('panel') || 'swell'); } if (q.has('bare')) for (const e of document.querySelectorAll('header,footer')) e.style.display = 'none'; if (q.has('z')) $('probeZ').value = num('z');

  const frame = wave.frame = t => { engine.resize(C.clientWidth, C.clientHeight, q.has('dpr') ? num('dpr') : Math.min(devicePixelRatio || 1, engine.q.dpr) * wave.scale); const cam = wave.cam = cameraAt(F, state.cam, t, state.orbit); cam.fov = fitFov(cam.fov, C.clientWidth / C.clientHeight); engine.focusZ = cam.focus; engine.render(t, cam); wave.frames++; if (q.has('hold') && wave.frames >= 2) wave.hold = true; };
  let last = performance.now(), gaps = [], cpu = [], gpu = [], ui = 0; engine.onGpu = v => { gpu.push(v); if (gpu.length > 120) gpu.shift(); };
  const loop = now => {
    if (wave.hold) { requestAnimationFrame(loop); last = now; return; }
    const dt = Math.min(0.1, (now - last) / 1000); gaps.push(now - last); if (gaps.length > 120) gaps.shift(); last = now; if (state.playing) state.t += dt * state.speed;
    if (gaps.length >= 60 && $('auto').checked && !document.hidden) { const slow = pct(gaps, .5) > 19 && wave.scale > 0.5; if (slow) { wave.scale = Math.max(0.5, wave.scale * 0.85); gaps = []; } }
    const c0 = performance.now(); try { frame(state.t); } catch (e) { fail(e); return; } cpu.push(performance.now() - c0); if (cpu.length > 120) cpu.shift();
    if (!$('panel').hidden && now - ui > 90) { ui = now; if (state.tab === 'section') drawSection(engine, state.t); if (state.tab === 'perf') drawPerf(engine, gaps, cpu, gpu); }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  const { benchmark } = await import('./bench.js'); wave.benchmark = o => benchmark(wave, o);
  $('bench').onclick = async () => { $('bench').disabled = true; const r = await wave.benchmark({ seconds: 5, onStep: s => { $('benchOut').textContent = s; } }); $('benchOut').textContent = r.runs.map(x => `${BREAKS[x.key].name}: ${x.fps.toFixed(1)} fps, p95 ${x.p95.toFixed(1)} ms${x.gpu ? `, GPU ${x.gpu.toFixed(1)} ms` : ''}`).join(' · '); $('copy').hidden = false; $('copy').onclick = async () => { const s = JSON.stringify(r); try { await navigator.clipboard.writeText(s); $('copy').textContent = 'Copied'; } catch { prompt('Copy these results', s); } }; $('bench').disabled = false; labels(); };
}
// Portrait screens keep enough width to show the pocket.
function fitFov(fov, aspect) { return aspect >= 1.25 ? fov : Math.max(fov, Math.min(78, 2 * Math.atan(Math.tan(fov * Math.PI / 360) * 1.25 / aspect) * 180 / Math.PI)); }
const pct = (a, p) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
function drawPerf(e, gaps, cpu, gpu) {
  const s = e.stats, f = (v, u) => isFinite(v) ? v.toFixed(2) + u : 'not exposed', rows = [['Frames per second', (1000 * gaps.length / gaps.reduce((a, b) => a + b, 0)).toFixed(1)], ['Frame gap, 95th percentile', f(pct(gaps, .95), ' ms')], ['Main thread, median', f(pct(cpu, .5), ' ms')], ['GPU, median', f(pct(gpu, .5), ' ms')], ['Triangles', s.tris.toLocaleString()], ['Spray sprites', s.particles.toLocaleString()], ['Canvas', `${s.width} × ${s.height}`], ['Wave atlas on GPU', (e.atlasBytes / 1e6).toFixed(1) + ' MB']];
  $('perf').innerHTML = rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
}
function drawSection(e, t) { // the same query a game would use for contact
  const F = e.field, w = focusWave(F, t).w, b = F.def, z = F.peelZ(w, t, w.td * 0.72 + 3.2 * (0.5 - $('probeZ').value) * 2, { min: 0, max: b.reach }), j = F.joints(w, z, t), c = $('section'), d = devicePixelRatio || 1, W = c.clientWidth, H = 190;
  if (c.width !== Math.round(W * d)) { c.width = Math.round(W * d); c.height = H * d; } const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
  const k = W / (2.6 * w.L), X = x => W * 0.52 + (x - j.crest) * k, Y = y => H * 0.80 - y * k, P = []; for (let i = 0; i < COLS; i++) P.push(F.point(w, j, i, z, t, {}));
  g.beginPath(); g.moveTo(0, H); for (const p of P) g.lineTo(X(p.x), Y(p.y)); g.lineTo(W, H); g.closePath(); g.fillStyle = '#2b7f95'; g.fill();
  g.strokeStyle = '#0b2b36'; g.lineWidth = 1.5; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(X(p.x), Y(p.y)) : g.moveTo(X(p.x), Y(p.y))); g.stroke();
  g.strokeStyle = '#c2410c'; g.lineWidth = 1; g.beginPath(); for (let i = 40; i < LM.toe; i += 5) { const p = P[i]; g.moveTo(X(p.x), Y(p.y)); g.lineTo(X(p.x) + p.u * k * 0.12 * w.tu, Y(p.y) - p.v * k * 0.12 * w.tu); } g.stroke();
  const px = P[LM.tip].x - 0.12 * w.L, L = F.layers(px, z, t); g.setLineDash([4, 4]); g.strokeStyle = '#0b2b36'; g.beginPath(); g.moveTo(X(px), 0); g.lineTo(X(px), H); g.stroke(); g.setLineDash([]); g.fillStyle = '#ffd479'; for (const l of L) { g.beginPath(); g.arc(X(px), Y(l.y), 4.5, 0, 7); g.fill(); g.stroke(); }
  $('zOut').textContent = `${Math.abs(z - w.zp).toFixed(0)} m ${b.dir < 0 ? 'left' : 'right'} of the peak`; $('layers').innerHTML = L.map((l, i) => `<tr><td>${L.length > 1 ? ['Top of lip', 'Roof', 'Face'][i] || 'Lower' : 'Surface'}</td><td>${l.y.toFixed(1)}</td><td>${l.u.toFixed(1)}</td><td>${l.v.toFixed(1)}</td></tr>`).join('');
  $('sectionNote').textContent = j.te <= w.td ? 'Computed: potential-flow section, up to lip touchdown.' : 'Authored: after the lip lands the tube collapse and whitewater are shaped by hand.';
}
export { SLIDERS };
