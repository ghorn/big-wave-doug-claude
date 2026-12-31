// Other numbers for the rider and what he stands on, while the game is on: a strip with one of them at a time, beside the ride, best with the loop running (loop.js). What is changed is changed in the physics; nothing of it helps him in secret, and a ride on it counts for no best.
//   const tune = new Tune(kind => ({ gear, parts }))      what he would ride without it
//   tune.of(kind)                    { gear, parts }: with the changes laid over, for Game.choice; parts null when there are none
//   tune.dials(kind)                 those there are for it now; get(dial), real(dial), put(dial, value), clear(kind); tune.on(kind): is anything changed
//   tune.text(kind, more)            all that was changed, in lines to copy
//   new Study({ practise, knows, learned, worker })     learning to ride a new board, beside the page (learn.js), so that no picture waits: set(choice), step(ms) -> done; part, failed. still: the rest has to be done here, in pieces of up to a tenth of a second or more, and the ride had better stand still meanwhile. That is so where there is no worker
//   standAt(plan, at)                the start of a ride in the middle of a wave: the same place, way and speed, and he stands straight. at: { t, p, v, depth, mode }
//   createTuner(box, tune, o)        the strip. o: { kind(), others(): [{ name, options: [[key, name]], get(), put(key) }], changed(), copy(text), more() -> lines, off() }
// Only what was seen to change a ride is offered (docs/CONTROLS.md, "Tuning"). The strength of his legs and the rocker of the nose are not: from half to double of them changed nothing in the scenes.
import { gearFor, BOARDS_OF, takes } from './parts.js'; import { SLIDERS } from './workshop.js'; import { nameOf } from './rack.js';
import type { Board, FoilPart, Gear, Kind, Parts, Rider, WingPart } from '../ride/gear.js';
import type { Table as Trained } from '../ride/reflex.js';
import type { practise } from './parts.js';
import type { Plan } from './spots.js';
const FIN = 220, LAG = 40, clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), edge = (v: Dial['from'], g: Table) => typeof v === 'function' ? v(g) : v; // cm2 and ms: as src/ride/ has them (hull.js, rider.js) when nothing is said
const board = (key: string, name: string, unit: string, from: number, to: number, by: number, k: 'tail', f: number, says: string): Dial => ({ key, name, unit, from, to, by, get: g => g.board[k] * f, put: (g, v) => { g.board[k] = v / f; }, says }), foil = (key: string, name: string, unit: string, from: number, to: number, by: number, k: 'stab' | 'mast', f: number, says: string): Dial => ({ key, name, unit, from, to, by, get: g => g.foil![k] * f, put: (g, v) => { g.foil![k] = v / f; }, says });
const MAN: Dial[] = [
  { key: 'mass', name: 'His weight', unit: 'kg', from: 50, to: 110, by: 1, get: g => g.rider.mass, put: (g, v) => { g.own.mass = v; }, says: 'All his strength goes with it.' },
  { key: 'lag', name: 'Muscles', unit: 'ms', from: 10, to: 200, by: 10, get: g => (g.rider.lag ?? LAG / 1000) * 1000, put: (g, v) => { g.own.lag = v / 1000; }, says: 'How long they take to answer.' }];
const MORE: Record<'surf' | 'foil', Dial[]> = {
  surf: [board('tail', 'Tail rocker', 'cm', 2, 12, 0.5, 'tail', 100, 'More of it turns tighter and is slower.'), { key: 'fin', name: 'Fins', unit: 'cm\u00b2', from: 40, to: 400, by: 10, get: g => (g.board.fin ?? FIN / 1e4) * 1e4, put: (g, v) => { g.board.fin = v / 1e4; }, says: 'All of them together. Fewer slide and are faster.' }],
  foil: [foil('stab', 'Tail wing', 'cm\u00b2', 80, 500, 10, 'stab', 1e4, 'Larger steadies him and is slower.'), foil('mast', 'Mast', 'cm', 50, 110, 5, 'mast', 100, 'Longer leaves more room to lean.')]
};
export const DIALS: Record<Kind, Dial[]> = { surf: [...MORE.surf, ...SLIDERS.surf, ...MAN], surffoil: [...SLIDERS.surffoil, ...MORE.foil, ...MAN], wing: [...SLIDERS.wing, ...MORE.foil, ...MAN] };
export class Tune {
  constructor(base: Tune['base']) { this.base = base; this.kept = {}; }
  own(kind: Kind) { return this.kept[kind] ||= { gear: '', sizes: {} }; }
  on(kind: Kind) { const o = this.kept[kind]; return !!o && (!!o.gear || Object.keys(o.sizes).length > 0); }
  usual(kind: Kind) { const o = this.own(kind), b = this.base(kind), gear = o.gear || b.gear, g = gearFor(kind, o.gear ? gear : b.parts || gear); return { gear, parts: o.gear ? null : b.parts || null, P: this.table(g, o.gear ? null : b.parts?.rider) }; }
  table(g: Gear, own?: Partial<Rider> | null): Table { const P = { board: { ...g.board }, foil: g.foil && { ...g.foil }, wing: g.wing && { ...g.wing }, own: { ...own } } as Table; P.rider = new Proxy(g.rider, { get: (r, k) => P.own[k as 'mass'] ?? r[k as 'mass'] }); return P; }
  of(kind: Kind): Usual { const o = this.own(kind), u = this.usual(kind), keys = Object.keys(o.sizes); if (!keys.length) return { gear: u.gear, parts: u.parts }; const P = this.lay(kind, u.P); return { gear: u.gear, parts: { set: u.gear, ...u.parts, board: P.board, ...(P.foil ? { foil: P.foil } : {}), ...(P.wing ? { wing: P.wing } : {}), ...(Object.keys(P.own).length ? { rider: P.own } : {}) } }; }
  lay(kind: Kind, P: Table) { const S = this.own(kind).sizes; for (const d of DIALS[kind]) if (d.key in S) d.put(P, clamp(S[d.key], edge(d.from, P), edge(d.to, P))); return P; } // in the order of the list: the volume last of the board's sizes
  dials(kind: Kind) { return DIALS[kind]; }
  real(kind: Kind, d: Dial) { return d.get(this.usual(kind).P); }
  look(kind: Kind, d: Dial) { const P = this.lay(kind, this.usual(kind).P); return { value: d.get(P), from: Math.min(edge(d.from, P), d.get(P)), to: Math.max(edge(d.to, P), d.get(P)) }; }
  put(kind: Kind, d: Dial, v: number) { const S = this.own(kind).sizes; if (Math.abs(v - this.real(kind, d)) < d.by / 2) delete S[d.key]; else S[d.key] = v; }
  gear(kind: Kind, key: string) { const o = this.own(kind); o.gear = key === this.base(kind).gear ? '' : key; o.sizes = Object.fromEntries(Object.entries(o.sizes).filter(([k]) => MAN.some(d => d.key === k))); } // another board has its own sizes
  clear(kind: Kind) { delete this.kept[kind]; }
  copy(kind: Kind) { return structuredClone(this.own(kind)); } back(kind: Kind, was: Changes) { this.kept[kind] = was; }
  say(d: Dial, v: number) { return `${d.by < 1 ? Math.round(v * 10) / 10 : Math.round(v)} ${d.unit}`; }
  // The changes in few words, for the table of the tries
  short(kind: Kind) { const o = this.own(kind), S = o.sizes, L = [...(o.gear ? [nameOf(o.gear)] : []), ...DIALS[kind].filter(d => d.key in S).map(d => `${d.name} ${this.say(d, S[d.key])}`)]; return L.length ? L.length > 2 ? `${L.slice(0, 2).join(', ')} and ${L.length - 2} more` : L.join(', ') : 'As usual'; }
  text(kind: Kind, more: string[] = []) { const u = this.usual(kind), S = this.own(kind).sizes; return ['Tuned ride', ...more, `Board: ${nameOf(u.gear)}`, ...DIALS[kind].filter(d => d.key in S).map(d => `${d.name}: ${this.say(d, S[d.key])} (usual ${this.say(d, this.real(kind, d))})`)].join('\n'); }
}
export class Study {
  constructor({ practise, knows = () => false, learned = null, worker = null }: Pick<Study, 'practise'> & Partial<Pick<Study, 'knows' | 'learned' | 'worker'>>) { Object.assign(this, { practise, knows, learned, worker }); this.job = null; this.failed = this.still = false; this.part = 1; this.n = this.of = this.id = 0; this.hand = null; this.away = false; }
  set({ kind, gear, parts }: Usual & { kind: Kind }) { const what = { kind, gear: parts || gear }; this.stop(); this.job = this.practise(what); this.failed = this.still = false; this.part = this.n = this.of = 0; let known = false; try { known = this.knows(what); } catch { /* it is told below */ } if (known || !this.worker) return; try { this.hand ||= this.worker(); } catch { return; }
    const id = ++this.id, here = () => { this.hand?.terminate(); this.hand = this.worker = null; this.away = false; }; this.away = true; this.hand.onerror = here; this.hand.onmessage = ({ data: d }: MessageEvent<News>) => { if (d.id !== this.id || !this.away) return; if (d.of) { this.n = d.at!; this.of = d.of; this.part = d.at! / d.of; } else { this.away = false; if (d.failed) { this.job = null; this.failed = true; } else for (const [k, t] of d.learned!) if (!this.learned!.has(k)) this.learned!.set(k, t); } }; this.hand.postMessage({ id, ...what }); }
  stop() { this.id++; this.job = null; this.away = this.still = false; }
  get done() { return !this.job; }
  step(ms: number, now = () => performance.now()) {
    if (this.failed) return true; if (!this.job) return true; if (this.away) return false; const end = now() + ms;
    try { do { const r = this.job.next(); if (r.done) { this.job = null; this.still = false; this.part = 1; return true; } this.still = true; this.n = Math.floor(r.value.at); this.of = r.value.of; this.part = r.value.of ? r.value.at / r.value.of : 0; } while (now() < end); } catch { this.job = null; this.still = false; this.failed = true; return true; } return false; // a board that carries nobody at any speed throws
  }
}
export const SET = ['stand', 'kneel', 'prone']; // from these he can be set down; behind the ski or halfway up the way there is ridden
export function standAt(plan: Plan, { t, p, v, depth, mode }: Stood): Plan { const { film, ...P } = plan; return { ...P, t, release: mode === 'prone' ? Math.max(t, P.release) : t, start: { ...P.start, x: p[0], y: p[1], z: p[2], heading: Math.atan2(v[2], v[0]), speed: Math.hypot(...v), start: mode, ...(mode === 'stand' && depth > 0 ? { depth } : {}) } }; }
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, o: object = {}, ...kids: (Node | string)[]) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
export function createTuner(box: HTMLElement, tune: Tune, { kind, others = () => [], changed, copy, more = () => [], off, tell = s => s }: Asks): Tuner {
  const b = (text: string, label: string, onclick: () => unknown, cls = 'btn'): Key => el('button', { type: 'button', className: cls, textContent: text, onclick, ariaLabel: label }), name = el('b'), out = el('output'), slide = el('input', { type: 'range' }), track = el('div', { className: 'track' }, slide, el('i')), seg = el('div', { className: 'pick1' }), said = el('small'), bar = el('i'), wait = el('div', { className: 'learns', hidden: true }, el('span'), el('div', { className: 'bar' }, bar)), usual = b('Usual', 'Back to the usual value', () => { const d = now(); if (d.dial) tune.put(kind(), d.dial, tune.real(kind(), d.dial)); else d.reset?.(); done(); }), all = b('Reset all', '', () => { tune.clear(kind()); done(); }), text = b('Copy settings', '', async () => { const s = tune.text(kind(), more()); text.textContent = await copy(s) ? 'Copied' : 'Copy settings'; if (text.textContent !== 'Copied') said.replaceChildren(el('textarea', { value: s, readOnly: true, rows: 3, onfocus: (e: { target: HTMLTextAreaElement }) => e.target.select() })); });
  const gears = () => { const k = kind(), start = tune.start?.(); return BOARDS_OF(k).map(g => g.key).filter(g => takes(k, g, start!) && (g !== 'wake' || tune.base(k).gear === 'wake')); }; let at = 0; // the board for behind a boat only where it is the suggested one
  const list = (): Row[] => { const k = kind(), u = tune.usual(k), L = gears(); return [
    ...others(),
    ...(L.length ? [{ name: 'Board', step: true, options: L.map(x => [x, nameOf(x)]), get: () => u.gear, put: (v: string) => tune.gear(k, v), reset: () => tune.gear(k, tune.base(k).gear) }] : []), ...tune.dials(k).map(dial => ({ name: dial.name, dial, says: dial.says }))]; }, now = () => { const L = list(); at = (at + L.length) % L.length; return L[at]; };
  const done = () => { text.textContent = 'Copy settings'; draw(); changed(); };
  const draw = () => { const d = now(), k = kind(); name.textContent = tell(d.name); said.textContent = tell(d.says || ''); track.hidden = !d.dial; seg.hidden = !!d.dial; all.disabled = !tune.on(k);
    if (d.dial) { const v = tune.look(k, d.dial), r = tune.real(k, d.dial); Object.assign(slide, { min: v.from, max: v.to, step: d.dial.by }); slide.value = v.value as unknown as string; slide.ariaLabel = d.name; slide.style.setProperty('--at', `${100 * clamp((v.value - v.from) / (v.to - v.from), 0, 1)}%`); track.style.setProperty('--real', clamp((r - v.from) / (v.to - v.from), 0, 1) as unknown as string); out.textContent = tune.say(d.dial, v.value); const same = Math.abs(v.value - r) < d.dial.by / 2; usual.disabled = same; usual.textContent = same ? 'Usual' : `Usual ${tune.say(d.dial, r)}`; slide.ariaValueText = out.textContent; }
    else { const v = d.get(); out.textContent = d.step ? '' : ''; usual.disabled = !d.reset || !tune.on(k); usual.textContent = 'Usual'; const i = d.options.findIndex(([q]) => q === v), go = (q: string) => { d.put(q); done(); };
      seg.replaceChildren(...(d.step ? [b('\u2039', 'The one before', () => go(d.options[(i - 1 + d.options.length) % d.options.length][0])), el('span', { textContent: d.options[i]?.[1] || nameOf(v) }), b('\u203a', 'The next one', () => go(d.options[(i + 1) % d.options.length][0]))] : d.options.map(([q, n]) => { const e = b(n, '', () => go(q)); e.setAttribute('aria-pressed', q === v); return e; }))); } };
  slide.oninput = () => { const d = now().dial!; tune.put(kind(), d, +slide.value); const v = tune.look(kind(), d); out.textContent = tune.say(d, v.value); slide.style.setProperty('--at', `${100 * (v.value - v.from) / (v.to - v.from)}%`); }; slide.onchange = () => { done(); slide.blur(); /* the arrow keys steer again */ };
  const step = (n: number) => { at += n; draw(); }; box.replaceChildren(el('div', { className: 'top1' }, b('\u2039', 'The setting before', () => step(-1)), el('p', {}, name, ' ', out), b('\u203a', 'The next setting', () => step(1)), b('\u00d7', 'Close', () => { T.close(); off?.(); })), track, seg, said, wait, el('div', { className: 'foot1' }, usual, all, text));
  const T: Tuner = { get open() { return !box.hidden; }, show() { box.hidden = false; document.body.classList.add('tuning'); draw(); }, close() { box.hidden = true; document.body.classList.remove('tuning'); }, draw,
    // How far he is with learning the new board, or null
    learns(study) { wait.hidden = !study; if (study) { wait.firstElementChild!.textContent = study.of ? `Learning to balance on it: speed ${Math.min(study.of, study.n + 1)} of ${study.of}` : 'Learning to balance on it'; bar.style.width = `${Math.round(100 * study.part)}%`; } }, say(s) { said.textContent = s; } };
  T.close(); return T;
}
// What a dial reads and turns: the parts now, and of the rider only what is his own
interface Table { board: Board; foil: FoilPart | null; wing: WingPart | null; own: Partial<Rider>; rider: Rider }
interface Dial { key: string; name: string; unit: string; from: number | ((g: Table) => number); to: number | ((g: Table) => number); by: number; get(g: Table): number; put(g: Table, v: number): void; says: string }
interface Changes { gear: string; sizes: Record<string, number> }
interface Usual { gear: string; parts?: Parts | null }
export interface Tune { base(kind: Kind): Usual; kept: Partial<Record<Kind, Changes>>; start?(): string }
interface News { id: number; at?: number; of?: number; failed?: boolean; learned?: [string, Trained][] }
export interface Study { practise: typeof practise; knows(what: { kind: Kind; gear: string | Parts }): boolean; learned: Map<string, Trained> | null; worker: (() => Worker) | null; job: ReturnType<typeof practise> | null; failed: boolean; still: boolean; part: number; n: number; of: number; id: number; hand: Worker | null; away: boolean; want?: Tuned | null; kept?: Changes; good?: Changes }
// What he rides instead of the usual, and its name in the table of the tries
export interface Tuned extends Usual { name: string }
interface Stood { t: number; p: number[]; v: number[]; depth: number; mode: string }
type Key = HTMLButtonElement & { setAttribute(name: string, value: unknown): void };
interface Choose { name: string; options: string[][]; get(): string; put(v: string): void; reset?(): void; says?: string; step?: boolean; dial?: undefined }
type Row = Choose | { name: string; dial: Dial; says: string; options?: undefined; reset?: undefined };
interface Asks { kind(): Kind; others?(): Choose[]; changed(): void; copy(text: string): Promise<boolean>; more?(): string[]; off?(): void; tell?(s: string): string }
export interface Tuner { readonly open: boolean; show(): void; close(): void; draw(): void; learns(study: Study | null): void; say(s: string): void }
