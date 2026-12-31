// The measuring screen: live numbers while it runs, then a table and one button that copies everything.
import { BREAKS, listed } from './breaks.js'; import { benchmark, report, MODES } from './bench.js'; import { verdict } from './sustain.js';
import type { Ask, Lab, News, Report, Run, Stats } from './bench.js';
// What the elements of the screen are, by their names in index.html. A number may be given where the browser makes text of it
interface Ids { labBar: HTMLElement & { firstElementChild: HTMLElement }; labGaps: HTMLCanvasElement; labText: HTMLTextAreaElement }
interface Loose { setAttribute(name: string, value: string | number): void }
const $ = <K extends string>(id: K) => document.getElementById(id) as unknown as Loose & (K extends keyof Ids ? Ids[K] : HTMLElement), cap = (s: string) => s[0].toUpperCase() + s.slice(1);
export async function runLab(wave: Lab, opts: Ask = {}) {
  let again = true; document.body.classList.add('measuring'); $('lab').hidden = false;
  try { while (again) {
    const stop = new AbortController(); show(true); table([]); $('labStop').onclick = $('labStop').onpointerdown = () => stop.abort(); /* at first touch: during very slow frames a tap turns into a long press, and no click comes */ $('labStop').focus({ preventScroll: true });
    let r: Report | null; try { r = wave.lastReport = await benchmark(wave, { ...opts, signal: stop.signal, onUpdate: live }); } catch (e: any) { if (e.name === 'AbortError') return; r = null; again = await finish(null, e.message); continue; }
    again = await finish(r);
  } } finally { document.body.classList.remove('measuring'); $('lab').hidden = true; }
}
// Where a frame goes: one group per mode, one row per break, milliseconds.
function split(r: Report | null) {
  const p = r?.parts || []; $('labParts').hidden = !p.length; if (!p.length) return; const f = (v: number) => Math.max(0, v).toFixed(1);
  $('labParts').innerHTML = `<caption>Where a frame goes, in ms</caption>${[...new Set(p.map(x => x.mode))].map(m => `<tbody><tr><th>${cap(m)}</th><th>Wave shape</th><th>Water shading</th><th>Spray</th><th>Sky</th></tr>${p.filter(x => x.mode === m).map(x => `<tr><td>${BREAKS[x.key].name}</td><td>${f(x.shape)}</td><td>${f(x.shading)}</td><td>${f(x.spray)}</td><td>${f(x.sky)}</td></tr>`).join('')}</tbody>`).join('')}`;
}
const show = (on: boolean) => { $('labParts').hidden = true; $('labRun').hidden = !on; $('labDone').hidden = $('labActions').hidden = on; $('labText').hidden = true; $('copied').textContent = ''; $('lab').scrollTop = 0; };
function live(u: News) {
  const p = Math.round(u.progress * 100), left = u.progress > 0.04 ? Math.ceil(u.elapsed! / u.progress * (1 - u.progress)) : null; $('labBar').firstElementChild.style.transform = `scaleX(${u.progress})`; $('labBar').setAttribute('aria-valuenow', p);
  $('labPhase').innerHTML = u.breaking ? `${u.phase}<br>${u.index} of ${u.count}${left === null ? '' : ` · ${left} s left`}` : u.index ? `${BREAKS[u.key!].name}, ${u.mode}<br>${u.index} of ${u.total}${left === null ? '' : ` · ${left} s left`}` : u.phase; $('labFps').textContent = u.fps ? u.fps.toFixed(0) : '–';
  const s: Partial<Stats> = u.stats || {}, rows = [['Display', u.refresh ? `${u.refresh.toFixed(0)} Hz` : '–'], ['Canvas', s.width ? `${s.width}×${s.height}` : '–'], ['Slowest gap', u.gaps.length ? `${Math.max(...u.gaps).toFixed(0)} ms` : '–'], ['Triangles', s.tris ? `${Math.round(s.tris / 1000)}k` : '–'], ['Full cost', u.cost ? `${u.cost.toFixed(1)} ms` : '–'], ['Spray', s.particles ? s.particles.toLocaleString() : '0']];
  $('labStats').innerHTML = rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); plot(u.gaps.slice(-120), 1000 / (u.refresh || 60)); if (u.runs.length || !u.breaking) table(u.runs, u);
}
function plot(g: number[], ideal: number) { // one bar per frame; the line is a frame delivered on time
  const c = $('labGaps'), d = devicePixelRatio || 1, W = c.clientWidth, H = 56; if (c.width !== Math.round(W * d)) { c.width = Math.round(W * d); c.height = H * d; } const x = c.getContext('2d')!; x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); const y = (v: number) => Math.min(H, v / (ideal * 3) * H), w = W / 120;
  g.forEach((v, i) => { x.fillStyle = v > ideal * 1.5 ? '#ff8a5c' : '#6fc3d4'; x.fillRect(i * w, H - y(v), Math.max(1, w - 1), y(v)); }); x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(0, H - y(ideal), W, 1);
}
function table(runs: Run[], now: Partial<News> = {}) {
  const at = (k: string, m: string) => runs.find(r => r.key === k && r.mode === m), cell = (k: string, m: string) => { const r = at(k, m); return r ? `<td>${r.fps.toFixed(0)} fps<small>${r.cost.toFixed(1)} ms</small></td>` : now.key === k && now.mode === m ? '<td class="live">measuring</td>' : '<td>·</td>'; };
  $('labTable').innerHTML = `<thead><tr><th>Break</th>${MODES.map(m => `<th>${cap(m)}</th>`).join('')}</tr></thead><tbody>${Object.entries(listed()).map(([k, b]) => `<tr><td>${b.name}</td>${MODES.map(m => cell(k, m)).join('')}</tr>`).join('')}</tbody>`;
}
function finish(r: Report | null, problem?: string) {
  show(false); $('copy').hidden = !r; $('labTable').hidden = !r;
  if (r?.long) { $('labTable').innerHTML = `<thead><tr><th>Minute</th><th>Frames a second</th><th>Late</th><th>Cost</th></tr></thead><tbody>${r.long.table.map(x => `<tr><td>${x.minute.toFixed(1)}</td><td>${x.fps.toFixed(0)}</td><td>${x.late}</td><td>${x.cost ? x.cost.toFixed(1) + ' ms' : '–'}</td></tr>`).join('')}</tbody>`; $('labSummary').textContent = verdict(r.long, r.refresh); }
  else if (r) { table(r.runs); const ok = MODES.filter(m => r.runs.filter(x => x.mode === m).every(x => x.p95 < 1.5 * 1000 / r.refresh)), best = ok[ok.length - 1], worst = r.runs.reduce((a, b) => b.cost > a.cost ? b : a);
    $('labSummary').textContent = (best ? `${cap(best)} keeps up with this ${r.refresh.toFixed(0)} Hz display on every break.` : `No mode keeps up with this ${r.refresh.toFixed(0)} Hz display on every break.`) + ` The heaviest frame is ${BREAKS[worst.key].name} in ${worst.mode}: about ${worst.cost.toFixed(1)} ms of work.` + (r.refresh < 45 ? ' The display is held near 30 Hz, which usually means Low Power Mode is on.' : ''); }
  else $('labSummary').textContent = problem!;
  split(r); const text = r && report(r); $('labText').value = text || '';
  $('copy').onclick = async () => { let ok = false; try { await navigator.clipboard.writeText(text!); ok = true; } catch { $('labText').hidden = false; $('labText').focus(); $('labText').select(); try { ok = document.execCommand('copy'); } catch { /* select by hand */ } } $('copied').textContent = ok ? 'Copied. Paste it into your chat.' : 'Select the text below and copy it.'; };
  $('share').hidden = !r || !navigator.share; $('share').onclick = () => navigator.share({ title: 'Big Wave Doug benchmark', text } as ShareData).catch(() => {});
  return new Promise<boolean>(done => { $('labClose').onclick = () => done(false); $('again').onclick = () => done(true); });
}
