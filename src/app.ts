import { createHour } from './hour.js'; import { start as opening, wait, during, cost, shown as drawn } from './loading.js';
import { atlasFor, needAtlas, hasAtlas } from './atlas.js'; import { OWN } from './floor.js'; import { layOut, floorFor } from './ownfloor.js'; import { loadCoast } from './coast.js'; import { WaveEngine } from './engine.js'; import { BREAKS, listed } from './breaks.js'; import { KINDS, swellName } from './kinds.js';
import { CAMERAS, cameraAt, focusWave, pullBack } from './cameras.js'; import { OPEN } from './places.js'; import { SEACAMS, place } from './seacam.js'; import { edgeZ } from './edge.js'; import { createGraphics } from './graphics.js'; import { COLS, LM } from './layout.js'; import { warm, readyWater } from './boot.js'; import { Horizon } from './horizon.js'; import { early, ready, readyOthers } from './ready.js';
import { fresh, parting, toGame } from './nav.js'; import { createWatch, nameOf } from './watch.js'; import { watchSize } from './size.js';
import type { Crowd } from './life/crowd.js';
import type { Dolphins } from './life/dolphins.js';
import type { Atlas } from './atlas.js';
import type { Ask, Engine, Lab } from './bench.js';
import type { Orbit, Shot } from './cameras.js';
import type { CoastData } from './coast.js';
import type { Point, Wave, WaveField } from './field.js';
import type { FloorData } from './floor.js';
import type { Graphics } from './graphics.js';
import type { MiniMap } from './minimap.js';
import type { ReadyGpu } from './ready.js';
type Wait = ReturnType<typeof wait>;
import type { OpenSea } from './sea.js';
import type { drawSeaSection } from './seasection.js';
import type { Speed } from './watch.js';
type Water = WaveField | OpenSea;
interface Loose { setAttribute(name: string, value: string | number | boolean): void }
// A control of the panel. A number may be given where the browser makes text of it
type Control = Omit<HTMLElement, 'oninput' | 'onchange'> & Loose & { value: string | number; oninput(e: { target: HTMLInputElement }): void; onchange(e: { target: HTMLInputElement }): void };
type Row = Omit<HTMLElement, 'children'> & { children: Iterable<HTMLElement & Loose> };
interface Ids { gl: HTMLCanvasElement; section: HTMLCanvasElement; breaks: Row; cams: Row; debug: Control; probeZ: Omit<Control, 'value'> & { value: number } }
type Found<K extends string> = string extends K ? Control : K extends keyof Ids ? Ids[K] : HTMLElement & Loose;
type Slider = [key: string, name: string, lo: number, hi: number, step: number, say: (v: number, key: string) => string, note?: string];
interface Saved { key?: string; cam?: string; set?: Record<string, number>; map?: Partial<MiniMap['prefs']> }
// What is shown. t: seconds of the sea's clock; focus: the wave being watched
interface State { key: string; cam: string; t: number; focus?: number; playing: boolean; speed: number; orbit: Orbit; set: Record<string, number | string>; tab: string }
interface Sea extends Omit<Engine, 'field'>, Omit<ReadyGpu, 'field' | keyof Engine> { field: Water; begin(atlas: Atlas): void; useFloor(): void; floorData?: FloorData; focusZ: number; atlasBytes: number; paint: number; envDirty: boolean; lighting(): void; sprayOn: boolean; readonly waterId: string; cut(names: string[]): void; skyOver?: { key?: string } | null; setSky(o: { sunEl: number; key: string }): void; setFloor(data: FloorData): void; addCoast(data: CoastData): void }
// The page's wave. The tests and the console reach it as window.wave
interface Page {
  frames: number; state: State; view(F: Water, cam: string, t: number, focus?: number, orbit?: Orbit): Shot; engine: Sea; graphics: Graphics; atlas: Atlas; map?: MiniMap; cam?: Shot; hold?: boolean; crowd?: Crowd; pods?: Dolphins; birds?: object; depths?: object; focusIndex(): number; focusOf(t: number, i?: number): number; debugPane?: Promise<unknown> | null; frame(t: number): void;
  seaSection?: typeof drawSeaSection | null; speed?: Speed; readout?(now: number): void; benchmark(o?: Ask): Promise<object>; measure(o?: Ask): Promise<void>;
}
declare global { interface Window { wave: Page; WAVE_ATLAS?(): Promise<Atlas>; WAVE_FLOOR?(): Promise<FloorData>; WAVE_COAST?(key: string): Promise<CoastData> } function addEventListener(type: 'keydown', f: (e: KeyboardEvent & { target: Element }) => void): void }
const $ = <K extends string>(id: K) => document.getElementById(id) as unknown as Found<K>, q = new URLSearchParams(location.search), num = (k: string, d?: number) => q.has(k) && isFinite(+q.get(k)!) ? +q.get(k)! : d as number;
import { LAG } from './gust.js'; if (q.get('caplag')) LAG.most = Math.min(120, Math.max(0, num('caplag', LAG.most))); // ?caplag=8: whitecaps answer a gust sooner than physics suggests, to compare. Before any sea is made. docs/SEA.md
const SLIDERS: Slider[] = [
  ['size', 'Size', 0.5, 1.45, 0.01, v => `${Math.round(v * 100)}%`], ['wind', 'Wind', 0, 35, 1, v => `${v} knots`],
  ['windDir', 'Wind blows', -180, 180, 5, v => { const a = Math.abs(v), side = v < 0 ? 'left' : 'right'; return a > 157 ? 'Out to sea' : a < 23 ? 'Onto the shore' : a > 112 ? `Out and to the ${side}` : a < 68 ? `In and to the ${side}` : `To the ${side}, along the shore`; }],
  ['swell', 'Swell angle', -1, 1, 0.05, (v, k) => swellName(k, v)], ['period', 'Seconds between waves', 9, 24, 0.5, v => `${v.toFixed(1)} s`], ['angle', 'Peel angle', 22, 70, 1, v => `${v}°`, 'How fast the break runs along the wave: smaller is faster'],
  ['hollow', 'Hollowness', 0, 1, 0.01, v => `${Math.round(v * 100)}%`, 'Low: it crumbles down the face. High: it throws a tube'], ['sets', 'Difference between waves', 0, 1.5, 0.05, v => `${Math.round(v * 100)}%`],
];
// Open water has its own sliders and cameras. A place may narrow a slider's range (src/places.js).
const PLACES = { ...listed(q.get('break')), ...OPEN }, KT = 1.943844, across = (v: number) => v === 0 ? 'With the swell' : Math.abs(v) === 180 ? 'Against the swell' : `${Math.abs(v)}° ${v < 0 ? 'left' : 'right'} of the swell`, SEA_SLIDERS: Slider[] = [
  ['ms', 'Wind', 0, 18, 0.5, v => `${v.toFixed(1)} m/s · ${Math.round(v * KT)} knots`], ['windDir', 'Wind blows', -180, 180, 5, across], ['gust', 'Gustiness', 0, 2, 0.05, v => `${Math.round(v * 100)}%`],
  ['fetch', 'Open water upwind', 1, 300, 1, v => `${v} km`], ['swellH', 'Swell height', 0, 4, 0.1, v => v ? `${v.toFixed(1)} m` : 'None'], ['swellT', 'Swell period', 5, 18, 0.5, v => `${v.toFixed(1)} s`],
], slidersOf = (k: string) => OPEN[k] ? SEA_SLIDERS.map(([n, name, lo, hi, ...r]) => [n, name, ...(OPEN[k].ranges?.[n] || [lo, hi]), ...r] as unknown as Slider) : SLIDERS, camsOf = (k: string) => OPEN[k] ? SEACAMS : CAMERAS;
// The last break, camera and settings come back on relaunch. A link with parameters wins.
const KEY = 'wave-lab:view', saved = (() => { try { return location.search ? {} : JSON.parse(localStorage.getItem(KEY)!) || {}; } catch { return {}; } })() as Saved, pick = (o: object, ...k: (string | null | undefined)[]) => k.find(x => Object.hasOwn(o, x || ''));
const state = { key: pick(PLACES, q.get('break'), saved.key) || 'pipeline', cam: pick({ ...CAMERAS, ...SEACAMS }, q.get('cam'), saved.cam) || 'follow', t: 0, focus: undefined, playing: !q.has('paused') && !matchMedia('(prefers-reduced-motion: reduce)').matches, speed: num('speed', 1), orbit: { yaw: num('yaw', 0), pitch: num('pitch', 0), zoom: num('zoom', 1) }, set: {}, tab: 'swell' } as State;
if (!camsOf(state.key)[state.cam]) state.cam = Object.keys(camsOf(state.key))[0];
const wave = window.wave = { frames: 0, state, view: (F, cam, t, focus, orbit) => { const m = cam === 'look' ? wave.map!.viewFrom(F, t, orbit!, focus) : cameraAt(F, cam, t, orbit, focus), C = $('gl'); m.fov = fitFov(m.fov, C.clientWidth / C.clientHeight); wave.engine.focusZ = m.focus; return m; } } as Page;
const fail = (e: Error) => { console.error(e); $('fail').hidden = false; $('failText').textContent = `The wave stopped. ${e.message}`; opening?.finish(); };
$('reload').onclick = () => location.reload(); toGame($('toMenu'), wait); parting(() => { if (wave.engine) save(); }, () => wave.engine?.gl);
try { await start(); } catch (e) { fail(e as Error); }

fresh($('update'), save, () => wait('Opening the new version'));

function save() { if (!location.search) try { localStorage.setItem(KEY, JSON.stringify({ key: state.key, cam: state.cam, set: state.set, map: wave.map?.prefs || saved.map })); } catch { /* private browsing */ } }

async function start() {
  opening!.code(); watchSize(); const coming = window.WAVE_ATLAS ? window.WAVE_ATLAS() : opening!.trying('wave', 'the wave', o => atlasFor(state.key, OWN.includes(state.key), o), { then: 'Unpacking the wave' }), mobile = matchMedia('(pointer: coarse)').matches, C = $('gl');
  // iOS drops the graphics context of apps left in the background, and may do so before the first frame. Reloading is quick because the site is cached.
  // Lost again within a minute of coming back, the memory is short: the next start is on low and says so, and after a third loss the page waits for a tap.
  const LOST = 'wave-lab:lost', losses = (n?: number) => { try { if (n === undefined) return +sessionStorage.getItem(LOST)! || 0; sessionStorage.setItem(LOST, n as unknown as string); } catch { /* private browsing */ } return n || 0; }, tight = losses() > 1, graphics = wave.graphics = createGraphics({ canvas: $('gl'), usual: mobile ? 'medium' : 'high', low: tight, q }); let lost = 0; setTimeout(() => losses(0), 6e4);
  C.addEventListener('webglcontextlost', e => { e.preventDefault(); wave.hold = true; lost = losses(losses() + 1); if (wave.engine) save(); fail(new Error('iOS took the graphics memory back.')); }); C.addEventListener('webglcontextrestored', () => { if (lost < 3) location.reload(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (wave.engine) save(); } else if (lost || wave.engine?.gl.isContextLost()) location.reload(); }); // no engine yet: nothing new to save
  await drawn(); const began = performance.now(); const engine = new WaveEngine($('gl'), null, { break: state.key, ...graphics.start() }) as Sea; cost('graphics', 2 * (performance.now() - began)); graphics.attach(engine); graphics.redraw = () => { if (wave.cam) engine.render(state.t, wave.cam); }; if (!q.has('bare')) Promise.all([import('./life/crowd.js'), import('./life/depths.js'), import('./life/birds.js'), q.get('dolphins') === '1' ? import('./life/dolphins.js') : null]).then(([a, b, c, d]) => { if (d) { engine.extras.push(wave.pods = new d.Dolphins()); wave.pods.day = d.podOf(41, 7); wave.pods.others = () => wave.crowd!.all; } engine.extras.push(wave.crowd = new a.Crowd(), wave.birds = new c.Birds(), wave.depths = new b.Depths()); }).catch(e => console.warn('nobody about', e)); /* people, craft and what drifts under water; the wave does without them */ if (tight) graphics.lowered('This device took the graphics memory away twice.');
  if (q.has('boot')) { engine.bootLog = []; coming.catch(() => {}); (await import('./startup.js')).watch(wave, engine); } // ?boot=1: how the start went
  const building = opening!.beside(); // told once the wave is here
  const [atlas] = await Promise.all([coming.then(async a => { await needAtlas(a, state.key); building.now(); return a; }), warm(engine, (n, all) => building.at('build', n / all, `Building the wave, ${n} of ${all} steps`))]); if (engine.gl.isContextLost()) return; engine.begin(atlas); wave.engine = engine;
  let F = engine.field; wave.atlas = atlas; let floorAt = Infinity;
  for (const [k, , lo, hi] of slidersOf(state.key)) { const v = q.has(k) ? num(k) : saved.set?.[k]; if (Number.isFinite(v)) state.set[k] = Math.min(hi, Math.max(lo, v!)); }
  if (KINDS[state.key]?.kinds.some(k => k.key === q.get('kind'))) state.set.kind = q.get('kind')!; // every wave of one kind, for looking at it
  if (q.has('lull')) state.set.lull = Math.max(0, +q.get('lull')! || 0); // ?lull=0: the waves as chance has them, however long the wait
  const watch = (i: number, lead = 1.5) => { if (F.open) { state.focus = 0; state.t = Math.max(0, F.front(0, 0, 60) - 45); return; } const w = F.wave(i); state.focus = i; state.t = w.T - lead * w.tu; }, firstWave = () => watch(1 + Math.round(F.def.setSize! / 2), 1.2), focus = () => focusWave(F, state.t, state.focus).w; wave.focusIndex = () => focus().i; wave.focusOf = (t, i) => focusWave(F, t, i).w.i;
  // The land behind the break: one file per break, fetched when that break is first shown and the seafloor is in.
  const LAND: [string, number][] = [['it', 80], ['laid', 20]], haze = q.has('hold') ? { until: <T>(p: Promise<T>) => p } : new Horizon(engine), lands: Record<string, boolean> = {}, files: Record<string, Promise<CoastData> | null> = {}; let landJob: Wait & { key?: string } | null = null; // the strip of a land's file stays until that land stands
  const coastOf = (k: string) => { if (landJob && landJob.key !== k) landJob.stop(); if (files[k]) return files[k]; const w: ReturnType<typeof wait> & { key?: string } = landJob = wait('Fetching the land', LAND); w.key = k; files[k] = window.WAVE_COAST ? window.WAVE_COAST(k) : w.trying('it', 'the land', o => loadCoast(k, undefined, undefined, o), { then: 'Laying out the land' }); files[k].catch(() => { files[k] = null; w.finish(); }); return files[k]; };
  const land = async (k: string) => { if (landJob && landJob.key !== k) { landJob.stop(); landJob = null; } if (lands[k] || !engine.floorData || !BREAKS[k]) return; lands[k] = true; try { const c = await coastOf(k), w = landJob?.key === k ? landJob : (landJob?.stop(), landJob = Object.assign(wait('Fetching the land', LAND), { key: k })); /* one strip at a time: who goes to a second place and back at once has two lands on the way, and the strip that gave way would stay for good */ await layOut(engine, k, w); w.at('it', 1, 'Laying out the land'); await ready(engine, engine.floorData, c); engine.addCoast(c); } catch (e) { lands[k] = false; console.warn('no coast', e); } if (landJob?.key === k) landJob.finish(); };
  const apply = () => { engine.setBreak(state.key, state.set); F = engine.field; haze.until(land(state.key)); if (q.has('sun') && engine.skyOver?.key !== state.key) engine.setSky({ sunEl: num('sun'), key: state.key }); };
  const labels = () => {
    $('name').textContent = F.def.name; $('place').textContent = F.def.place;
    for (const b of $('breaks').children) b.setAttribute('aria-pressed', b.dataset.k === state.key); for (const b of $('cams').children) b.setAttribute('aria-pressed', b.dataset.k === state.cam);
    $('play').textContent = state.playing ? '❚❚' : '▶'; $('play').setAttribute('aria-label', state.playing ? 'Pause' : 'Play'); $('speed').textContent = `${state.speed}×`;
    for (const [k, , , , , f] of slidersOf(F.key)) { $('s-' + k).value = F.s[k as 'wind']; $('o-' + k).textContent = f(F.s[k as 'wind'], F.key); }
  };
  const reveal = () => { for (const id of ['breaks', 'cams']) { const h = $(id), b = h.querySelector<HTMLElement>('[aria-pressed=true]'); if (b) h.scrollLeft += b.getBoundingClientRect().left + b.offsetWidth / 2 - h.getBoundingClientRect().left - h.clientWidth / 2; h.dispatchEvent(new Event('scroll')); } }; addEventListener('resize', reveal); // the chosen one may lie in the part scrolled away
  let wanted: string; const pickBreak = async (k: string) => { wanted = k; const w = hasAtlas(atlas, k) ? null : wait('Fetching the wave'), wet = readyWater(engine, k, (n: number, all: number) => b?.at('it', n / all, `Building the water, ${n} of ${all} steps`)), b = wet && wait('Building the water'); wet?.finally(() => b!.finish()); if (w) { try { await w.trying('it', 'the wave', o => needAtlas(atlas, k, o), { then: 'Unpacking the wave' }); } catch (e) { console.warn('no wave', e); return; } finally { w.finish(); } if (wanted !== k) return; /* another was picked meanwhile */ } if (wet) { await wet; if (wanted !== k) return; } if (state.cam === 'look') state.cam = 'follow'; state.key = k; state.set = {}; if (!camsOf(k)[state.cam]) { state.cam = Object.keys(camsOf(k))[0]; state.orbit = { yaw: 0, pitch: 0, zoom: 1 }; } build(k); apply(); firstWave(); labels(); reveal(); save(); };
  const pickCam = (k: string) => { state.cam = k; state.orbit = { yaw: 0, pitch: 0, zoom: 1 }; labels(); reveal(); save(); };
  let hush: number | undefined; const say = (text: string) => { const e = $('camHint'); e.textContent = text; e.style.bottom = `${innerHeight - Math.min(...['breaks', 'cams'].map(i => $(i).getBoundingClientRect().top).filter(y => y > innerHeight / 2)) + 10}px`; e.classList.add('on'); clearTimeout(hush); hush = setTimeout(() => e.classList.remove('on'), 2000) as unknown as number; }; // what a camera shows: a phone has no hover
  for (const h of document.querySelectorAll<HTMLElement>('.seg')) { const more = () => { const l = h.scrollLeft, r = h.scrollWidth - h.clientWidth - l; h.style.setProperty('--more-l', `${Math.min(44, Math.max(0, l))}px`); h.style.setProperty('--more-r', `${r < 1 ? 0 : Math.min(44, r)}px`); }; h.addEventListener('scroll', more); new ResizeObserver(more).observe(h); h.addEventListener('click', e => { if (e.target === h) h.scrollBy({ left: h.clientWidth * (e.clientX < h.getBoundingClientRect().left + h.clientWidth / 2 ? -0.7 : 0.7), behavior: 'smooth' }); }); } // a row with more in it: its arrows
  const button = (host: { append(b: Node): void }, k: string, text: string, fn: () => void, title?: string) => { const b = document.createElement('button'); b.textContent = text; b.dataset.k = k; if (title) b.title = title; b.onclick = fn; host.append(b); };
  for (const [k, b] of Object.entries(PLACES)) button($('breaks'), k, b.name, () => pickBreak(k)); let built: string | undefined;
  const build = (to: string) => { const kind = OPEN[to] ? to : 'break'; $('swellNote').hidden = kind !== 'break'; $('pane-section').classList.toggle('sea', kind !== 'break'); if (built === kind) return; built = kind; const jump = OPEN[to] ? 'Gust' : 'Wave'; $('prev').textContent = '‹ ' + jump; $('nextw').textContent = jump + ' ›'; $('prev').setAttribute('aria-label', 'Previous ' + jump.toLowerCase()); $('nextw').setAttribute('aria-label', 'Next ' + jump.toLowerCase()); $('cams').replaceChildren(); $('sliders').replaceChildren(); for (const [k, c] of Object.entries(camsOf(to))) button($('cams'), k, c.name, () => { pickCam(k); say(c.hint); }, c.hint);
  for (const [k, name, lo, hi, step, , note] of slidersOf(to)) { const l = document.createElement('label'); l.className = 'row'; l.innerHTML = `${name} <output id="o-${k}"></output>${note ? `<small>${note}</small>` : ''}<input id="s-${k}" type="range" min="${lo}" max="${hi}" step="${step}">`; $('sliders').append(l);
    $('s-' + k).oninput = e => { // keep the wave being watched in place while its shape changes
      const w = focus(), phase = (state.t - w.T) / w.tu; state.set[k] = +e.target.value; apply(); if (F.open) return labels(); const n = F.wave(w.i); state.focus = w.i; state.t = n.T + phase * n.tu; labels(); }; $('s-' + k).onchange = save; } }; build(state.key);
  const show = () => $('breaks').querySelector('[aria-pressed=true]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' }); requestAnimationFrame(show); // five names are wider than a phone
  $('reset').onclick = () => pickBreak(state.key);
  const toggle = () => { state.playing = !state.playing; labels(); }, step = (d: number) => { if (F.open) { state.t = Math.max(0, F.front(...place(F, state.cam, state.t) as [number, number], state.t + (d > 0 ? 25 : 0), d) - 20); return; } watch(Math.max(0, focus().i + d)); }; // in open water: to 20 s before the next gust
  $('play').onclick = toggle; $('prev').onclick = () => step(-1); $('nextw').onclick = () => step(1); $('speed').onclick = () => { state.speed = { 1: 0.5, 0.5: 0.25, 0.25: 0.1 }[state.speed as 1] || 1; labels(); };
  const panel = (on: boolean) => { $('panel').hidden = !on; $('tune').setAttribute('aria-expanded', on); }; $('tune').onclick = () => panel($('panel').hidden as boolean); $('closePanel').onclick = () => { panel(false); $('tune').focus(); };
  // Debug views and visible wind (src/views.js): fetched when the tab is first opened, or at the start if the wind was left on or the link asks for a view.
  const debug = () => wave.debugPane ||= during('Fetching the debug views', import('./views.js')).then(m => m.debugPane(wave as unknown as Lab, $('pane-debug'), $('readout'), q)).catch(e => { wave.debugPane = null; console.warn('no debug views', e); });
  const tab = (k: string) => { state.tab = k; for (const b of document.querySelectorAll<HTMLElement & Loose>('[data-tab]')) b.setAttribute('aria-selected', b.dataset.tab === k); for (const p of document.querySelectorAll<HTMLElement>('[data-pane]')) p.hidden = p.dataset.pane !== k; if (k === 'debug') debug(); };
  for (const b of document.querySelectorAll<HTMLElement>('[data-tab]')) b.onclick = () => tab(b.dataset.tab!);
  $('debug').onchange = e => { engine.paint = +e.target.value; }; createHour(engine).panel($('hour')); graphics.panel($('graphics'));
  addEventListener('keydown', e => { if (wave.hold || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT/.test(e.target.tagName)) return; const k = e.key.toLowerCase(), bk = Object.keys(PLACES), ck = Object.keys(camsOf(state.key));
    if (k === ' ' && e.target.tagName !== 'BUTTON') { toggle(); e.preventDefault(); } else if (+k >= 1 && +k <= bk.length) pickBreak(bk[k as unknown as number - 1]); else if (k === 'c') pickCam(ck[(ck.indexOf(state.cam) + 1) % ck.length]); else if (k === 'arrowright') state.t += state.playing ? 1 : 0.05; else if (k === 'arrowleft') state.t -= state.playing ? 1 : 0.05; else if (k === 'escape') panel(false); });
  // look around
  const pts = new Map<number, PointerEvent>(); let pinch = 0;
  // iOS can swallow the end of a touch (a system gesture, a notification). The first finger of a new touch clears anything left behind.
  const drop = (e: PointerEvent) => { pts.delete(e.pointerId); pinch = 0; }; C.onpointerup = C.onpointercancel = C.onlostpointercapture = drop; addEventListener('blur', () => pts.clear());
  C.onpointerdown = e => { if (e.isPrimary) pts.clear(); pts.set(e.pointerId, e); pinch = 0; try { C.setPointerCapture(e.pointerId); } catch { /* already released */ } };
  C.onpointermove = e => { const p = pts.get(e.pointerId); if (!p) return; if (e.pointerType === 'mouse' && !e.buttons) return drop(e); pts.set(e.pointerId, e); if (pts.size === 1) { state.orbit.yaw += (e.clientX - p.clientX) * 0.005; state.orbit.pitch += (e.clientY - p.clientY) * 0.004; } else { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch && d) zoom(pinch / d); pinch = d; } };
  for (const g of ['gesturestart', 'gesturechange']) document.addEventListener(g, e => e.preventDefault(), { passive: false }); // Safari's own page zoom
  const zoom = (f: number) => { state.orbit.zoom = Math.max(0.25, Math.min(pullBack(state.cam), state.orbit.zoom * f)); }; C.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.001)); }, { passive: false });
  apply(); firstWave(); if (q.has('t')) { state.t = num('t', state.t); state.focus = undefined; } labels(); reveal(); engine.paint = num('debug', 0); $('debug').value = engine.paint;
  if (q.has('panel')) { panel(true); tab(q.get('panel') || 'swell'); } if (q.has('bare')) for (const e of document.querySelectorAll<HTMLElement>('header,footer')) e.style.display = 'none'; if (q.has('z')) $('probeZ').value = num('z');

  if (q.has('views') || q.has('air') || !location.search && localStorage.getItem('wave-lab:air')) await debug();
  const frame = wave.frame = t => { engine.resize(C.clientWidth, C.clientHeight, graphics.dpr); { const w = focusWave(F, t, state.focus).w, name = F.open ? airNow(F, t) : w.name; state.focus = w.i; if ($('kind').textContent !== name) $('kind').textContent = name; } engine.render(t, wave.cam = wave.view(F, state.cam, t, state.focus, state.orbit)); if (!wave.frames++) opening!.ready(); if (q.has('hold') && wave.frames >= 2 && wave.frames > floorAt) wave.hold = true; };
  let last = performance.now(), gaps: number[] = [], cpu: number[] = [], gpu: number[] = [], ui = 0; engine.onGpu = v => { gpu.push(v); if (gpu.length > 120) gpu.shift(); };
  const speed = wave.speed = createWatch({ page: 'Wave Lab', gl: engine.gl, limit: () => graphics.s.fps, state: () => state.playing ? 'lab' : 'still', rides: () => false, about: () => `${state.key}, view ${state.cam}; ${graphics.name}, ${C.width}x${C.height}, dpr ${graphics.dpr}, at most ${graphics.s.fps}${graphics.cuts.length ? `, without ${graphics.cuts.join(' ')}` : ''}`, names: p => nameOf(p, { '': engine.programs, engine, ...Object.fromEntries(engine.extras.map(x => [(x.constructor?.name || 'part').toLowerCase(), x])) }) }); speed.tap(engine, ['render'], 'drawing'); // late pictures are written down, src/watch.js; the page to copy them is in the game's options
  const loop = (now: number) => {
    requestAnimationFrame(loop); speed.tick(now); if (!graphics.due(now)) return; const gap = now - last; last = now; if (wave.hold || engine.gl.isContextLost()) { speed.rest(); return; } speed.begin(now); // asked for first, so no error below can stop the wave for good
    gaps.push(gap); if (gaps.length > 120) gaps.shift(); if (state.playing) state.t += Math.min(0.1, gap / 1000) * state.speed; graphics.tick(gap);
    const c0 = performance.now(); try { frame(state.t); } catch (e) { wave.hold = true; fail(e as Error); return; } cpu.push(performance.now() - c0); if (cpu.length > 120) cpu.shift();
    try { wave.map?.tick(now); } catch (e) { console.error(e); wave.map!.halt(); } // the map must never stop the wave
    if (!$('panel').hidden && now - ui > 90) { ui = now; if (state.tab === 'section') { if (!F.open) drawSection(engine as unknown as Engine, state.t, focus()); else if (wave.seaSection) wave.seaSection(engine as unknown as Parameters<typeof drawSeaSection>[0], state.t); else if (wave.seaSection !== null) { wave.seaSection = null; import('./seasection.js').then(m => { wave.seaSection = m.drawSeaSection; }, e => { wave.seaSection = undefined; console.warn('no section', e); }); } } if (state.tab === 'perf') drawPerf(engine, gaps, cpu, gpu); }
    if (!engine.quiet) wave.readout?.(now); speed.end();
  };
  requestAnimationFrame(loop);
  // The seafloor follows once the wave is on screen. Without it (an old cache, a lost connection) the bottom stays level and everything else works.
  let shown!: (v?: unknown) => void; haze.until(new Promise(r => { shown = r; })); // while the land comes
  requestAnimationFrame(() => setTimeout(async () => { const w = wait('Fetching the sea bed', LAND); if (!F.open) early(engine); requestAnimationFrame(() => setTimeout(() => { if (BREAKS[state.key]) coastOf(state.key).catch(() => {}); /* met in land() */ })); try { const f = await (window.WAVE_FLOOR ? window.WAVE_FLOOR() : w.trying('it', 'the sea bed', o => floorFor(state.key, o), { then: 'Laying out the sea bed' })); await ready(engine, f); if (engine.gl.isContextLost()) return; /* the page was left meanwhile */ engine.setFloor(f); } catch (e) { console.warn('no seafloor', e); landJob?.stop(); } finally { w.finish(); } await land(state.key); shown(); if (q.has('hold')) await engine.turn; /* a still picture has everything in it */ floorAt = wave.frames; if (engine.floorData) await readyOthers(engine, engine.floorData, Object.keys(BREAKS)).catch(e => console.warn(e)); }));
  // The map (src/minimap.js) loads after the first frame too. ?map=0 leaves it out, ?map=large opens it.
  if (q.get('map') !== '0') requestAnimationFrame(() => setTimeout(async () => { try { const { MiniMap } = await import('./minimap.js'); wave.map = new MiniMap(wave as unknown as Lab & Page & { engine: Engine }, { host: document.querySelector('header')!, panel: $('pane-swell'), prefs: saved.map || {}, go: { look: () => pickCam('look'), save } }); if (q.get('map') === 'large') wave.map.show(true); } catch (e) { console.warn('no map', e); } }));
  wave.benchmark = async (o?: Ask) => { const was = engine.quiet; engine.quiet = true; try { return await (await import('./bench.js')).benchmark(wave as unknown as Lab, o); } finally { engine.quiet = was; } }; // quiet: no debug views, no wind streaks
  const measure = wave.measure = async (o?: Ask) => { const { runLab } = await during('Fetching the measurement', import('./lab.js')); panel(false); await engine.turn; /* what is still being got ready would be measured too */ engine.quiet = true; try { await runLab(wave as unknown as Lab, o); } finally { engine.quiet = false; } graphics.apply(); gaps = []; labels(); }; $('bench').onclick = () => measure(); $('benchGame').onclick = () => location.assign('play.html?bench=short'); $('longtest').onclick = () => measure({ long: 4 }); if (q.has('bench')) measure({ seconds: num('bench', 3.5) || 3.5 });
}
// Wind where the viewer is, twice a second, in words for under the name.
function airNow(F: OpenSea, t: number) { const v = F.local(...place(F, state.cam, t) as [number, number], Math.round(t * 2) / 2); return `${v.toFixed(1)} m/s · ${Math.round(v * KT)} kt here now`; }
// Portrait screens keep enough width to show the pocket.
function fitFov(fov: number, aspect: number) { return aspect >= 1.25 ? fov : Math.max(fov, Math.min(78, 2 * Math.atan(Math.tan(fov * Math.PI / 360) * 1.25 / aspect) * 180 / Math.PI)); }
function pct(a: number[], p: number) { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; }
function drawPerf(e: Sea, gaps: number[], cpu: number[], gpu: number[]) {
  const s = e.stats, f = (v: number, u: string) => isFinite(v) ? v.toFixed(2) + u : 'not exposed', rows = [['Frames per second', (1000 * gaps.length / gaps.reduce((a, b) => a + b, 0)).toFixed(1)], ['Frame gap, 95th percentile', f(pct(gaps, .95), ' ms')], ['Main thread, median', f(pct(cpu, .5), ' ms')], ['GPU, median', f(pct(gpu, .5), ' ms')], ['Triangles', s.tris.toLocaleString()], ['Spray sprites', s.particles.toLocaleString()], ['Canvas', `${s.width} × ${s.height}`], ['Wave atlas on GPU', (e.atlasBytes / 1e6).toFixed(1) + ' MB']];
  $('perf').innerHTML = rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
}
function drawSection(e: Engine, t: number, w: Wave) { // the same query a game would use for contact
  const F = e.field, z = edgeZ(F, w, t, w.td * 0.72 + 3.2 * (0.5 - $('probeZ').value) * 2, { min: 0, max: w.reach }), j = F.joints(w, z, t), c = $('section'), d = devicePixelRatio || 1, W = c.clientWidth, H = c.clientHeight || 190; // lower on a low screen, at the same scale
  if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); } const g = c.getContext('2d')!; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
  const k = W / (2.6 * w.L), X = (x: number) => W * 0.52 + (x - j.crest) * k, Y = (y: number) => H * 0.80 - y * k, P: Point[] = []; for (let i = 0; i < COLS; i++) P.push(F.point(w, j, i, z, t, {} as Point));
  g.beginPath(); g.moveTo(0, H); for (const p of P) g.lineTo(X(p.x), Y(p.y)); g.lineTo(W, H); g.closePath(); g.fillStyle = '#2b7f95'; g.fill();
  g.strokeStyle = '#0b2b36'; g.lineWidth = 1.5; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(X(p.x), Y(p.y)) : g.moveTo(X(p.x), Y(p.y))); g.stroke();
  g.strokeStyle = '#c2410c'; g.lineWidth = 1; g.beginPath(); for (let i = 40; i < LM.toe; i += 5) { const p = P[i]; g.moveTo(X(p.x), Y(p.y)); g.lineTo(X(p.x) + p.u * k * 0.12 * w.tu, Y(p.y) - p.v * k * 0.12 * w.tu); } g.stroke();
  const px = P[LM.tip].x - 0.12 * w.L, L = F.layers(px, z, t); g.setLineDash([4, 4]); g.strokeStyle = '#0b2b36'; g.beginPath(); g.moveTo(X(px), 0); g.lineTo(X(px), H); g.stroke(); g.setLineDash([]); g.fillStyle = '#ffd479'; for (const l of L) { g.beginPath(); g.arc(X(px), Y(l.y), 4.5, 0, 7); g.fill(); g.stroke(); }
  $('zOut').textContent = `${Math.abs(z - w.zp).toFixed(0)} m ${w.dir < 0 ? 'left' : 'right'} of the peak`; $('layers').innerHTML = L.map((l, i) => `<tr><td>${L.length > 1 ? ['Top of lip', 'Roof', 'Face'][i] || 'Lower' : 'Surface'}</td><td>${l.y.toFixed(1)}</td><td>${l.u.toFixed(1)}</td><td>${l.v.toFixed(1)}</td></tr>`).join('');
  $('sectionNote').textContent = j.te <= w.td ? 'Computed: potential-flow section, up to lip touchdown.' : 'Authored: after the lip lands the tube collapse and whitewater are shaped by hand.';
}
export { SLIDERS };
