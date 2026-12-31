// Every wait of both pages: a bar and a line of text that says what is being done and how far it is. The bar shows only what has really happened: bytes that came, files that came, steps that are over. No clock moves it.
// Two forms of one thing. start: the screen before the first picture, #loading in the page, whose data-steps names its steps and the share of the bar each gets, "code:15 wave:45 ...". wait(): a small strip for later waits,
// seen only when one lasts longer than 0.3 s, and then for at least 0.6 s. Loaded before the page's own code, so it can count that code coming in. It imports only the numbers of the files.
import { CODE } from './sizes.js'; import { doing as tell, told } from './doing.js';
type Id = string | number;
type Step = [id: Id, share: number];
export interface Plan { steps: { id: Id; share: number; done: number }[]; all: number; over: boolean; top: number }
// What the page writes by itself as text
interface Loose { setAttribute(name: string, value: string | number | boolean): void }
type Parts = [text: HTMLElement, bar: HTMLElement & Loose & { firstElementChild: HTMLElement }, foot: HTMLElement];
type Box = HTMLElement & { parts?: Parts };
// The strip and its waits; now: the one it shows
interface Strip { list: Wait[]; box: Box | null; since: number; timer: number; now?: Wait | null; was?: { text: string; at: number }; show(): void; gone(w: Wait): void }
// again: does the work once more; quit: gives it up. born: when it began; number: which wait of the page it is. The first screen alone: coded: all code is here; missing: some of it did not come; code() and lost() say so
export type Waiting = Wait;
type Told = Record<'at' | 'bytes', (...a: unknown[]) => unknown> & { again: (() => void) | null };
interface Wait { step?: Id; hears?: boolean; renew?(n: number, all: number): void; plan: Plan; box: Box | null; text: string; note: string; again: (() => void) | null; quit?: () => void; last: number; fetching: boolean; open: boolean; id: Id; bad?: boolean; born: number; number?: string; coded?: boolean; missing?: boolean; code(): Wait; lost(): void }
interface Work { tick(done: number, all: number): unknown; signal: AbortSignal }
const SOON = 300, LEAST = 600, QUIET = 8000, STAY = 12000, READY = 450, GONE = 350, clamp = (x: number) => x > 1 ? 1 : x > 0 ? x : 0;

// How far a plan of steps is. Shares are of the whole bar, each step fills its own from 0 to 1. The bar never goes back, and it is full only when finish() says that everything is over.
export class Plan {
  constructor(steps: Step[]) { this.steps = steps.map(([id, share]) => ({ id, share, done: 0 })); this.all = this.steps.reduce((n, s) => n + s.share, 0) || 1; this.over = false; this.top = 0; }
  at(id: Id, part: number) { const i = this.steps.findIndex(s => s.id === id); if (i < 0) return this; this.steps[i].done = Math.max(this.steps[i].done, clamp(part)); for (let k = 0; k < i; k++) this.steps[k].done = 1; return this; } // a step has begun: those before it are over
  finish() { this.over = true; return this; }
  get part() { return this.over ? 1 : this.top = Math.max(this.top, Math.min(0.99, this.steps.reduce((n, s) => n + s.share * s.done, 0) / this.all)); }
}
const thousands = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');
export const kB = (done: number, all: number) => all ? `${thousands(Math.min(done, all) / 1000)} of ${thousands(all / 1000)} kB` : `${thousands(done / 1000)} kB`;

const page = typeof document !== 'undefined', el = <K extends keyof HTMLElementTagNameMap>(tag: K, o: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: Node[]): HTMLElementTagNameMap[K] & Loose => { const n = Object.assign(document.createElement(tag), o); n.append(...kids); return n; };
// The next picture with the new text in it, before work that holds the page up. A hidden page draws none, so not for long.
export const shown = () => new Promise<void>(ok => { let gone = false; const go = () => { if (!gone) { gone = true; ok(); } }; requestAnimationFrame(() => setTimeout(go)); setTimeout(go, 120); });

// The files on the server are of a newer version than the one that is running: that one is fetched and put in charge, and the page opens again by itself (src/stuck.js).
const newer = async () => { try { const r = await navigator.serviceWorker?.getRegistration(); if (!r) return; const go = (w: ServiceWorker | null) => { if (w?.state === 'installed') w.postMessage('update'); else w?.addEventListener('statechange', () => { if (w.state === 'installed') w.postMessage('update'); }); }; go(r.waiting || r.installing); r.addEventListener('updatefound', () => go(r.installing)); await r.update(); } catch { /* it is tried again */ } };

// box: an element with a text, a bar and a note in it. For a strip box is null: it is put into the page when it is needed.
class Wait {
  constructor(steps: Step[], box: Box | null, text = '') { this.plan = new Plan(steps); this.box = box; this.text = text; this.note = ''; this.again = null; this.last = page ? performance.now() : 0; this.fetching = false; this.open = true; this.id = steps[0]?.[0]; }
  // part: 0 to 1 of step id; or done and all, any two numbers.
  at(id: Id, part: number, text?: string) { if (!this.open) return this; this.step = id; if (this.hears) this.bad = false; this.plan.at(id, part); if (text) this.text = text; this.last = performance.now(); this.note = ''; this.fetching = false; this.show(); return this; }
  bytes(id: Id, what: string, done: number, all: number) { this.at(id, all ? done / all : 0, `${what}, ${kB(done, all)}`); this.fetching = true; return this; }
  // Says what comes next and lets it be drawn: for work during which the page cannot draw.
  async begin(id: Id, text: string) { this.at(id, 0, text); await shown(); return this; }
  // Does work({ tick, signal }), and when it fails says so and does it again when asked, or as soon as the line is back. what: for "could not be fetched".
  // mild: it can be done without. A strip, or a mild one, that failed goes by itself after a while, or when stop() is called: then trying() throws and the caller does without.
  async trying<T>(id: Id, what: string, work: (w: Work) => Promise<T>, { text = `Fetching ${what}`, then, mild = false }: { text?: string; then?: string; mild?: boolean } = {}): Promise<T> { // then: what is said once every byte is here and is being made into something
    const soon = this.box && !mild ? [1000, 3000, 9000] : []; for (;;) { const stop = new AbortController(); let retry!: () => void; const asked = new Promise<void>((ok, no) => { retry = ok; this.quit = () => no(new Error('given up')); }); asked.catch(() => {}); this.again = () => { stop.abort(); retry(); }; this.at(id, 0, text); this.fetching = true;
      try { const r = await work({ tick: (n, all) => stop.signal.aborted || (then && all && n >= all ? this.at(id, 1, then) : this.bytes(id, text, n, all)), signal: stop.signal }); this.again = null; this.at(id, 1); return r; }
      catch (e: any) { if (!stop.signal.aborted) { stop.abort(); /* the files that came with it */ console.info(what + ' did not come: ' + e.message); this.fetching = false; this.failed(`${what[0].toUpperCase()}${what.slice(1)} could not be fetched. ${navigator.onLine ? /HTTP \d+/.test(e.message) ? `The server answered ${/HTTP (\d+)/.exec(e.message)![1]}` : 'The connection broke off' : 'You are offline'}`); addEventListener('online', this.again!, { once: true }); const seen = () => { if (!document.hidden) this.again?.(); }; document.addEventListener('visibilitychange', seen); const own = navigator.onLine && soon.length ? setTimeout(() => this.again?.(), soon.shift()) : 0; if (this.box && /HTTP 409/.test(e.message)) newer(); /* by itself too: a failure often is over in a moment */ const gone = this.box && !mild ? 0 : setTimeout(this.quit!, STAY); try { await asked; } finally { clearTimeout(gone); clearTimeout(own); document.removeEventListener('visibilitychange', seen); removeEventListener('online', this.again!); } } this.bad = false; } }
  }
  // For a step that goes on beside an earlier one. It has at(), bytes() and again as this has; what it tells is kept, and from now() on, when the earlier one is over, shown: the last of it at once.
  beside() { const w = this as unknown as Told; let on = false, last: ['at' | 'bytes', unknown[]] | null = null, again: (() => void) | null = null; const say = (f: 'at' | 'bytes') => (...a: unknown[]) => { if (on) w[f](...a); else last = [f, a]; }; return { at: say('at') as Wait['at'], bytes: say('bytes') as Wait['bytes'], get again() { return again; }, set again(f) { again = f; if (on) w.again = f; }, now() { if (on) return; on = true; w.again = again; if (last) w[last[0]](...last[1]); } }; }
  stop() { this.finish(); this.quit?.(); }
  failed(text: string) { this.bad = true; this.text = text; this.note = ''; this.show(); }
  finish() { if (!this.open) return; this.plan.finish(); this.again = null; this.bad = false; this.note = ''; this.show(); this.open = false; close(this); }
  // The end of the first screen: the bar full and "Ready" for a moment, long enough to be read, over what was there; then done(), and the screen is gone. The page itself goes on meanwhile.
  ready(done = () => {}) { if (!this.open) return; this.text = 'Everything is here'; const b = this.box, word = b?.querySelector('.big b'); if (!b) { this.finish(); return done(); } if (word) word.textContent = 'Ready'; b.classList.add('ready'); this.plan.finish(); this.again = null; this.bad = false; this.note = ''; tell(''); this.show(); this.open = false; setTimeout(() => { b.classList.add('gone'); /* the word and the bar first, or they would stand over the menu */ setTimeout(done, 160); setTimeout(() => { if (full === this) { close(this); b.classList.remove('ready', 'gone'); if (word) word.innerHTML = BIG.slice(3, -4); } }, GONE); }, READY); }
  // What a smaller wait has to say while this screen covers it: its text, its way to try again, and how far it is, as the step that this one is at.
  hear(w: Wait) { this.plan.at(this.step ?? this.id, w.plan.part); this.text = w.text; this.note = w.note; this.bad = w.bad; this.again = w.again; this.last = w.last; this.show(); }
  // Nothing has come for a while: said, with a way to ask again. The bar stays where it is.
  look(now: number) { if (!this.fetching || !this.open || this.bad) return; const s = now - this.last; if (s > QUIET) { this.note = navigator.onLine ? `Nothing has come for ${Math.round(s / 1000)} s, trying again` : 'You are offline'; this.show(); } }
  show() { if (this.box) draw(this.box, this); else strip.show(); }
}
let waits = 0;
function draw(box: Box, w: Wait) { box.dataset.wait = w.number ||= ++waits as unknown as string; // which wait it is: each has a bar of its own
  const part = w.plan.part, p = Math.floor(100 * part + 1e-9), [text, bar, foot] = box.parts ||= fill(box); if (text.textContent !== w.text) text.textContent = w.text; box.classList.toggle('bad', !!w.bad);
  bar.setAttribute('aria-valuenow', p); bar.setAttribute('aria-valuetext', `${p}%. ${w.text}`); bar.firstElementChild.style.transform = `scaleX(${part.toFixed(4)})`; const [note, much, again] = foot.children as unknown as [HTMLElement, HTMLElement, HTMLButtonElement]; if (note.textContent !== w.note) note.textContent = w.note; much.textContent = p + '%'; again.hidden = !(w.again && (w.bad || w.note)); again.onclick = () => w.again?.();
}
const BIG = '<b>Loading<i>.</i><i>.</i><i>.</i></b>'; // as both pages have it before this file is here
function fill(box: Box): Parts {
  const text = el('p', { className: 'what' }), now = el('p', { className: 'now' }), bar = el('div', { className: 'bar' }, el('i')), much = el('b'), again = el('button', { type: 'button', textContent: 'Try again', hidden: true }), foot = el('div', { className: 'foot' }, el('span'), much, again);
  text.setAttribute('role', 'status'); bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-label', 'Loading'); bar.setAttribute('aria-valuemin', 0); bar.setAttribute('aria-valuemax', 100); much.setAttribute('aria-hidden', true); now.setAttribute('aria-hidden', true); const full = box.id === 'loading', big = el('p', { className: 'big' }); if (full) big.innerHTML = BIG; box.querySelector('.in')?.remove(); box.append(el('div', { className: 'in' }, ...(full ? [big] : []), text, ...(full ? [now] : []), bar, foot)); return [text, bar, foot] as unknown as Parts;
}
// The strip: one at a time, the oldest wait that is still going on. One that failed gives way to one that is at work.
const strip: Strip = { list: [], box: null, since: 0, timer: 0,
  show() { const now = performance.now(), w = strip.list.find(w => !w.bad && now - w.born >= SOON) || strip.list.find(w => w.bad); if (full?.open) { if (w && full.hears) full.hear(w); return; } if (!w) return; if (!strip.box) { strip.box = el('div', { className: 'loading strip' }); document.body.append(strip.box); } if (strip.box.hidden || !strip.since) { strip.box.hidden = false; strip.since = now; } clearTimeout(strip.timer); strip.now = w; draw(strip.box, w); },
  gone(w) { strip.list = strip.list.filter(x => x !== w); if (strip.now !== w) return; strip.was = { text: w.text, at: performance.now() }; strip.now = null; clearTimeout(strip.timer); strip.timer = setTimeout(() => { if (strip.list.length) strip.show(); if (!strip.now) { strip.box!.hidden = true; strip.since = 0; } }, Math.max(0, LEAST - (performance.now() - strip.since))); } };
const close = (w: Wait) => { if (w.box) { w.box.hidden = true; if (strip.list.length) strip.show(); } else strip.gone(w); };
// A wait after the first picture. steps: as in data-steps, one step called 'it' if there are none.
export function wait(text: string, steps: Step[] = [['it', 1]]) { const w = new Wait(steps, null, text); w.born = performance.now(); strip.list.push(w); setTimeout(() => { if (w.open) strip.show(); }, SOON); return w; }

// Work in small pieces: piece(ms) does at most ms of it and is true when all is done, at() says how far it is, { part, text }. Between two pieces a picture is drawn. off(): true to leave the rest undone. True when all is done.
export async function pieces(w: Waiting, id: Id, piece: (ms: number) => unknown, at: () => { part: number; text?: string } | null | undefined, off: () => unknown = () => false) { for (;;) { if (off()) return false; if (piece(60)) { w.at(id, 1); return true; } const a = at(); if (a) w.at(id, a.part, a.text); await shown(); } }

// For a wait of a single step, over when promise p is: during('Fetching the credits', fetch(...)). Returns p.
export const during = <T>(text: string, p: Promise<T>) => { const w = wait(text), over = () => w.finish(); p.then(over, over); return p; };

// Work that holds the page up, so that no strip could come while it goes on: it has to be drawn before. Whether it will be long is known from what the same kind of work took on this device the last time (or cost() told, from the start).
// jobs: [[text, function], ...], done in turn, with a picture between them. Where it is quick they are all done at once, before this returns, and nothing is shown. still(on): stop and go on drawing meanwhile. off(): true to leave the rest undone. slow: known to be long, whatever the last time took.
// What the page is waiting for just now, and the last work that held it up: for src/watch.js.
export const doing = (after: number) => strip.now ? strip.now.text : strip.was && strip.was.at >= after ? strip.was.text : '', work = { text: '', at: -1e9, ms: 0 };
const costs: Record<string, number> = {}; export const cost = (kind: string, ms: number) => { costs[kind] = ms; };
export function held(kind: string, jobs: [text: string, job: () => void][], { still = () => {}, off = () => false, slow = false }: { still?: (on: boolean) => void; off?: () => boolean | undefined; slow?: boolean } = {}) {
  let spent = 0; const run = (f: () => void, text: string) => { const t = performance.now(); try { f(); } finally { work.text = text; work.at = t; work.ms = performance.now() - t; spent += work.ms; } }, long = slow || costs[kind] > SOON; if (!long) { for (const [text, f] of jobs) run(f, text); costs[kind] = spent; return Promise.resolve(); }
  const w = wait(jobs[0][0], jobs.map((_, i) => [i, 1] as Step)); w.born = -1e9; return (async () => { still(true); try { for (const [i, [text, f]] of jobs.entries()) { await w.begin(i, text); if (off()) return; run(f, text); } costs[kind] = spent; } finally { still(false); w.finish(); } })();
}

// ---- the first screen ----
const box = page && document.getElementById('loading'), stepsOf = (b: HTMLElement) => (b.dataset.steps || 'code:1').split(' ').map(s => s.split(':')).map(([id, n]) => [id, +n] as Step);
export const start = box ? new Wait(stepsOf(box), box, 'Fetching the game') : null;
let full = start; // the screen that is up, the first one or a later one
// The same screen again, for a wait after the first picture that may cover it. hears: it covers many small ones, and says what each of them says.
export function screen(text: string, steps: Step[] = [['it', 1]], hears = false) { if (!box) return wait(text, steps); full = new Wait(steps, box, text); full.hears = hears; if (strip.box) { strip.box.hidden = true; strip.since = 0; } /* one bar at a time */ box.classList.remove('ready', 'gone'); const word = box.querySelector('.big b'); if (word) word.innerHTML = BIG.slice(3, -4); box.hidden = false; full.show(); live(); return full; }
// The quiet line under the text: the files as they come, each with its size, and between them what is being done (src/doing.js). Ten times a second at most, and only when it has something new: a line written for every picture cost a fiftieth of the whole time in software, for each new word has the page drawn again.
const base = page ? new URL('.', location.href).href : '', came: [name: string, at: number][] = []; let alive = false; const EVERY = 100; // ms
const live = () => { if (alive || !page) return; alive = true; came.length = 0; tell(''); const files = new PerformanceObserver(l => { for (const e of l.getEntries() as PerformanceResourceTiming[]) if (e.name.startsWith(base)) came.push([e.name.slice(base.length).split('?')[0] + (e.decodedBodySize ? ` · ${kB(e.decodedBodySize, 0)}` : ''), e.responseEnd]); }); files.observe({ type: 'resource' });
  const step = () => { const line = (box as HTMLElement).querySelector('.now'); if (!full?.open) { alive = false; files.disconnect(); if (line) line.textContent = ''; return; } setTimeout(step, EVERY); if (!line) return; /* many at once: one of them is shown each time, and so many are left out that they are through in four; what came longer ago is no news */ while (came.length && performance.now() - came[0][1] > 600) came.shift(); const text = came.length ? came.splice(0, Math.ceil(came.length / 4)).at(-1)![0] : told(); if (line.textContent !== text) line.textContent = text; }; setTimeout(step, EVERY); };
if (start) { live();
  // The code itself: how many of its files are here. Counted as the browser reports them, so also when they come from its own store.
  const main = start.box!.dataset.page!, all = CODE[main as keyof typeof CODE] || 0, got = new Set<string>(), see = (list: PerformanceEntryList) => { for (const e of list) if (/\/src\/.*\.js$/.test(new URL(e.name).pathname) && !/\/(loading|sizes|whole)\.js$/.test(new URL(e.name).pathname)) got.add(e.name); if (start.id === 'code' && !start.coded) { start.at('code', all ? got.size / all : 0, `Fetching the game, ${all ? `${Math.min(got.size, all)} of ${all}` : got.size} files`); start.fetching = true; } };
  start.again = () => location.reload(); const watch = new PerformanceObserver(l => see(l.getEntries())); watch.observe({ type: 'resource', buffered: true }); see(performance.getEntriesByType('resource'));
  start.code = () => { start.coded = true; start.again = null; watch.disconnect(); return start.at('code', 1); }; // called by the page's code, once it runs
  start.renew = (n, all) => { start.coded = true; start.at('code', n / all, `Fetching the new version, ${n} of ${all} files`); }; // an old installed version makes itself new
  start.lost = () => { start.coded = start.missing = true; watch.disconnect(); start.again = () => location.reload(); start.failed(`The game could not be fetched. ${navigator.onLine ? 'A part of it did not come' : 'You are offline'}`); };
  for (const s of document.querySelectorAll('script[type=module]')) s.addEventListener('error', () => start.lost()); addEventListener('online', () => { if (start.missing) start.again!(); });
}
if (page) setInterval(() => { const now = performance.now(); if (start?.open) start.look(now); for (const w of strip.list) w.look(now); }, 1000);
