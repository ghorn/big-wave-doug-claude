// The speed report: every frame that is not under a loading screen is timed, and one that comes late is written down with what was going on. Kept on the device in small numbered pieces, written between frames and never during a ride, never changed and never deleted, until the player copies it and sends it himself. Nothing is sent from here.
//   const speed = createWatch({ page: 'game', gl, state: () => 'ride', about: () => 'Nazare, Ella, wing', limit: () => 60, names: p => 'water' })
//   speed.tap(object, ['update'], 'rider')     the time of these functions goes to that part
//   in the loop: speed.tick(now) at every animation frame; speed.begin(now) and speed.end() around one that is drawn; speed.rest() where the loop leaves without drawing, so the next gap says nothing
//   speed.panel                                a page for sheet.panel
// play.html?watch=0 leaves it all out. A late frame shows only in the next gap, so all that happened from one begin() to the next belongs together. The names of programs and the text are found later, when the page is idle.
import { device } from './device.js'; import { ended } from './starts.js'; import { doing, work, start as opening } from './loading.js';
// What is known of a late frame. script, free: ms, of the page's own work and of what held it up between two frames. gl: the counts of SIZE. link0, first0: the programs built and first drawn with
export interface Facts { state: string; timed: boolean; script: number; parts: Float64Array; free: number; gl: Float64Array; usual: number; link0: WebGLProgram[]; first0: WebGLProgram[]; from: number; to: number; doing: string; work: string | null; workMs: number | null; change: string; since: number; sinceWhat: string; wrote: boolean }
export interface Hitch extends Facts { kind: 'hitch'; at: number; ms: number; sum: number; n: number; within?: boolean; also?: Hitch[]; link?: string[]; first?: string[]; files?: string[] }
export interface Slow { kind: 'slow'; at: number; n: number; sum: number; ms: number; late: number; script: number; parts: Float64Array; seen: number; state?: string; free?: number; p95?: number; mean?: number; since?: undefined; sinceWhat?: undefined; also?: undefined }
export type Entry = Hitch | Slow;
export interface Judge { out: (e: Entry) => void; limit: () => number; gaps: Float64Array; i: number; n: number; sum: number; late: number; beat: number; hist: Uint32Array; open: Hitch | null; good: number; slow: Slow | null; frames: number; lates: number; time: number; raw: Float64Array; rawN: number }
type Kept = Pick<Storage, 'length' | 'key' | 'getItem'> & { setItem(key: string, value: string | number): void };
export interface Pieces { store: Kept; full: boolean; last: number; used: number }
export interface Visit { id: string; lines: string[]; from: number }
interface Counted { hitches: number; slow: number; slowS: number; rides: number; worst: { ms: number; state: string } | null }
// One time the loading screen stood still, as src/stuck.js writes it down. What it says of the worker comes later, or never
export interface Stall { id: string; at: string; text: string; part: string; since: number; online: boolean; away: number; tries: number; page?: string; name?: string; secs?: number; end?: string; worker?: string; charge?: string; store?: string; ping?: string; release?: string }
interface Holder { p?: unknown }
interface Panel { label: string; build(host: HTMLElement): void; done(): void }
type Calls = (...a: number[]) => unknown;
// What createWatch() is given
export interface Watched { page?: string; gl?: WebGL2RenderingContext; state?(): string; about?(): string; limit?(): number; names?(p: WebGLProgram): string; store?: Kept; rides?(state: string): boolean }
export interface Speed { on: boolean; tick(t: number): void; begin(t: number): void; end(): void; rest(): void; tap<T extends object>(o: T | null | undefined, list: (keyof T)[], part: string): void; mark(what: string): void; flush(): void; panel: Panel | null; judge?: Judge; pieces?: Pieces; visit?: string; files?: PerformanceEntry[] }
export const PARTS = ['page', 'ride', 'rider', 'spray', 'camera', 'search', 'drawing']; // the ride's questions to the ocean are in 'ride': there are far too many to time each
const LATE = 1.5, SLOW = 1.25, STRETCH = 2000, SHARE = 0.3, BACK = 500, RING = 256, BINS = 500, GATHER = 2000, ALERT = 5000, ROOM = 1.5e6, NOTE = 60000, r = Math.round;
const SIZE = { LINKS: 0, TEX: 1, TEXB: 2, UP: 3, STORE: 4, WAIT: 5, FIRST: 6, READ: 7 }, N = 8; // what the graphics calls of one frame add up to
const size = (b: number) => b >= 1e6 ? (b / 1e6).toFixed(1) + ' MB' : r(b / 1000) + ' kB', secs = (ms: number) => (ms / 1000).toFixed(1) + ' s';

// ---- which frames are late. No page and no clock of its own, so it can be tested alone ----
// out(entry): { kind: 'hitch' | 'slow', at, ms (worst gap), n (late frames in a row), sum, script, parts, ... }
export class Judge {
  constructor(out: (e: Entry) => void, limit: () => number = () => 60) { this.out = out; this.limit = limit; this.gaps = new Float64Array(RING); this.i = this.n = 0; this.sum = 0; this.late = 0; this.beat = 1000 / 60; this.hist = new Uint32Array(BINS + 1); this.open = null; this.good = 0; this.slow = null; this.frames = this.lates = this.time = 0; this.raw = new Float64Array(40); this.rawN = 0; }
  get target() { return Math.max(this.beat, 1000 / (this.limit() || 60)); }
  // Every animation frame, drawn or not. The display's own beat is the quickest steady one seen. A slower one is believed only while nothing is drawn (idle): a chip with too much to do also keeps a steady 30.
  tick(gap: number, idle?: boolean) { if (!(gap > 2 && gap < 100)) return; const R = this.raw; R[this.rawN++] = gap; if (this.rawN < R.length) return; this.rawN = 0; R.sort(); const q = R[R.length >> 2], wide = R[30] - R[4], hz = [120, 90, 60, 30].find(h => Math.abs(q - 1000 / h) < 0.12 * 1000 / h); if (hz && wide < 4 && (1000 / hz < this.beat - 1 || idle)) this.beat = 1000 / hz; }
  // One gap between drawn frames. facts(): called only for a late one, gives what is known about it.
  gap(ms: number, at: number, facts: () => Facts) {
    const T = this.target, late = ms > LATE * T, k = this.i; this.frames++; this.time += ms; if (late) this.lates++;
    // the last two seconds
    if (this.n === RING) this.drop(); this.gaps[k] = late ? -ms : ms; this.i = (k + 1) % RING; this.n++; this.sum += ms; if (late) this.late++; while (this.n > 1 && this.sum - Math.abs(this.gaps[(this.i - this.n + RING) % RING]) >= STRETCH) this.drop();
    const full = this.sum >= STRETCH, dragging = full && this.sum / this.n > SLOW * T && this.late > SHARE * this.n && this.n > 3;
    if (this.slow) { const S = this.slow, big = ms > Math.max(100, 3 * S.sum / S.n); if (big) { const e = facts() as Hitch; e.kind = 'hitch'; e.at = at; e.ms = e.sum = ms; e.n = 1; e.within = true; this.out(e); } else this.add(S, ms, late ? facts() : null); if (!dragging) this.endSlow(); return; }
    if (dragging) { const S: Slow = this.slow = { kind: 'slow', at: at - this.sum, n: 0, sum: 0, ms: 0, late: 0, script: 0, parts: new Float64Array(PARTS.length), seen: 0 }; this.hist.fill(0); for (let q = 0; q < this.n - 1; q++) this.add(S, Math.abs(this.gaps[(this.i - this.n + q + RING) % RING]), null); this.add(S, ms, late ? facts() : null); S.late = this.late; if (this.open?.n! > 2) this.open = null; /* it was the beginning of this */ this.shut(); return; }
    if (late) { const e = facts() as Hitch, O = this.open; this.good = 0; if (!O) { e.kind = 'hitch'; e.at = at; e.ms = e.sum = ms; e.n = 1; this.open = e; } else { O.n++; O.sum += ms; if (ms > O.ms) { e.kind = 'hitch'; e.at = O.at; e.n = O.n; e.sum = O.sum; e.ms = ms; e.also = [...(O.also || []), O]; this.open = e; } else (O.also ||= []).push(e); } }
    else if (this.open && ++this.good > 1) this.shut();
  }
  add(S: Slow, ms: number, f: Facts | null) { S.n++; S.sum += ms; S.ms = Math.max(S.ms, ms); this.hist[Math.min(BINS, r(ms))]++; if (f) { S.late++; S.seen++; S.script += f.script; for (let i = 0; i < PARTS.length; i++) S.parts[i] += f.parts[i]; S.state ??= f.state; S.free = (S.free || 0) + f.free; } }
  drop() { const g = this.gaps[(this.i - this.n + RING) % RING]; this.n--; this.sum -= Math.abs(g); if (g < 0) this.late--; }
  shut() { const O = this.open; this.open = null; this.good = 0; if (O) this.out(O); }
  endSlow() { const S = this.slow; this.slow = null; if (!S) return; let n = 0; for (let i = 0; i <= BINS; i++) if ((n += this.hist[i]) >= 0.95 * S.n) { S.p95 = i; break; } S.mean = S.sum / S.n; const k = S.seen || 1; S.script /= k; S.free = (S.free || 0) / k; for (let i = 0; i < PARTS.length; i++) S.parts[i] /= k; this.out(S); }
  rest() { this.shut(); this.endSlow(); this.n = this.late = 0; this.sum = 0; } // the frames stop here
}

// ---- does the phone get warm? ----
// No page is told how hot a phone is. But a warm one runs its processor slower, and then the same work takes longer: the script of a picture in a ride rises from minute to minute, mostly long before pictures come late. A graphics chip alone that slows down shows only when they do. One line for each minute since the page opened with at least ENOUGH pictures of a ride: ~ minute, pictures, script and gap in the mean, share late.
const ENOUGH = 600, STEP = 0.1; // pictures, ms
export class Warmth {
  script: Uint32Array; gap: Uint32Array; minute: number; n: number; late: number;
  constructor() { this.script = new Uint32Array(501); this.gap = new Uint32Array(1001); this.minute = 0; this.n = this.late = 0; }
  // One picture of a ride. Answers with a line when a minute is over, else nothing
  add(script: number, gap: number, late: boolean, at: number): string { const m = Math.floor(at / 60000); let said = ''; if (m !== this.minute) { said = this.line(); this.script.fill(0); this.gap.fill(0); this.n = this.late = 0; this.minute = m; } this.script[Math.min(500, r(script / STEP))]++; this.gap[Math.min(1000, r(gap / STEP))]++; this.n++; if (late) this.late++; return said; }
  line(): string { return this.n < ENOUGH ? '' : `~ ${this.minute + 1} ${this.n} ${this.mid(this.script)} ${this.mid(this.gap)} ${r(100 * this.late / this.n)}`; }
  mid(H: Uint32Array): string { const a = 0.1 * this.n, b = 0.9 * this.n; let n = 0, sum = 0; for (let i = 0; i < H.length && n < b; i++) { const q = n + H[i]; sum += i * Math.max(0, Math.min(b, q) - Math.max(a, n)); n = q; } return (sum / (b - a) * STEP).toFixed(1); } // the mean of all but the tenth at each end: some browsers tell the time in whole ms only, and then the one in the middle would jump from 4 to 5
}
// The lines of one visit as a table, and in one sentence. Fewer than four minutes say nothing about heat.
export function warmth(lines: string[], short?: boolean): string[] {
  const M = lines.filter(l => l[0] === '~').map(l => l.slice(2).split(' ').map(Number)); if (!M.length) return []; const mean = (q: number[][], k: number) => q.reduce((a, b) => a + b[k], 0) / q.length, a = M.slice(0, 2), b = M.slice(-2), s = mean(b, 2) / Math.max(0.1, mean(a, 2)) - 1;
  const says = M.length < 4 ? 'Warmth: too few minutes of riding to tell.' : `Warmth: script of a picture ${mean(a, 2).toFixed(1)} ms in minutes ${a[0][0]} and ${a[1][0]}, ${mean(b, 2).toFixed(1)} ms in minutes ${b[0][0]} and ${b[1][0]} (${s < 0 ? '' : '+'}${r(100 * s)} %), late ${r(mean(a, 4))} % and ${r(mean(b, 4))} %. Only the same place and the same kind of ride can be compared.`;
  return short ? M.length < 4 ? [] : [says] : [says, 'minute  pictures  script ms  picture ms  late %', ...M.map(([m, n, c, g, l]) => String(m).padStart(6) + String(n).padStart(10) + c.toFixed(1).padStart(11) + g.toFixed(1).padStart(12) + String(l).padStart(8))];
}

// ---- what is written ----
// One line for an entry. e.why is put together from what was counted, the surest first; what cannot be known is said as such.
export function why(e: Hitch) {
  const W: string[] = [], g = e.gl || [], u = e.usual || 0; if (e.link?.length) W.push(`program built: ${e.link.join(', ')}`); else if (g[SIZE.LINKS]) W.push(`${g[SIZE.LINKS]} programs built`); if (g[SIZE.WAIT] >= 5) W.push(`waited ${r(g[SIZE.WAIT])} ms for the graphics to answer`); if (e.first?.length) W.push(`first drawn with: ${e.first.join(', ')}`);
  if (g[SIZE.TEX]) W.push(`${g[SIZE.TEX]} texture${g[SIZE.TEX] > 1 ? 's' : ''} made, ${size(g[SIZE.TEXB])}`); if (g[SIZE.STORE]) W.push('picture buffers made anew'); if (g[SIZE.UP] > 2 * u + 64e3) W.push(`${size(g[SIZE.UP])} sent to the graphics${u > 1e3 ? `, usually ${size(u)}` : ''}`); if (e.work) W.push(`"${e.work}" took ${r(e.workMs!)} ms`); if (e.files?.length) W.push(`came in: ${e.files.join(', ')}`); if (e.doing) W.push(`during "${e.doing}"`); if (e.change) W.push(e.change); if (e.wrote) W.push('this report was being written');
  if (e.parts?.[PARTS.indexOf('search')] > 8) W.push('looking for a wave');
  const sure = W.length > (e.change ? 1 : 0) + (e.doing ? 1 : 0); if (!sure) { const rest = e.ms - e.script; W.push(e.script > 0.5 * e.ms ? `the script itself, most in ${PARTS[top(e.parts)]}` : e.free > 0.4 * e.ms ? 'the page was busy outside the frame: memory clean-up, layout or a touch' : rest > 0 ? e.timed ? 'little script: the graphics chip or the phone itself' : 'little script: memory clean-up, the graphics chip or the phone itself' : 'not known'); } return W;
}
const top = (p: ArrayLike<number>) => { let b = 0; for (let i = 1; i < p.length; i++) if (p[i] > p[b]) b = i; return b; };
const parts = (p: Iterable<number>) => [...p].map((v, i) => [v, PARTS[i]] as [number, string]).filter(x => x[0] >= 1).sort((a, b) => b[0] - a[0]).slice(0, 4).map(([v, n]) => `${n} ${r(v)}`).join(', ');
export function line(e: Entry) {
  const from = e.since! >= 0 ? `, ${secs(e.since!)} after ${e.sinceWhat}` : '';
  if (e.kind === 'slow') return `${secs(e.at)} ${e.state || ''}: slow for ${secs(e.sum)}, mean ${e.mean!.toFixed(1)} ms, 95% ${e.p95! >= BINS ? 'not even ' : ''}under ${e.p95}, worst ${r(e.ms)}; ${e.late} of ${e.n} late; script ${r(e.script)}${parts(e.parts) ? ` (${parts(e.parts)})` : ''}; ${e.script > 0.7 * e.mean! ? 'the script' : Math.abs(e.mean! - 33.3) < 1.5 && e.p95! < 37 ? 'a steady 30 a second: a phone that saves power, or the graphics chip' : e.free! > 0.4 * e.mean! ? 'the page outside the frame' : 'the graphics chip, most likely'}`;
  const W = why(e); for (const o of e.also || []) for (const w of why(o)) if (!W.some(x => x.replace(/[\d.]+ ?/g, '') === w.replace(/[\d.]+ ?/g, '')) && !/^(the script itself|little script|the page was|not known)/.test(w)) W.push(w);
  return `${secs(e.at)} ${e.state}${from}: ${r(e.ms)} ms${e.n > 1 ? `, ${e.n} late in a row, ${r(e.sum)} ms` : ''}${e.within ? ', within a slow stretch' : ''}; script ${r(e.script)}${parts(e.parts) ? ` (${parts(e.parts)})` : ''}; ${W.join('; ')}`;
}

// ---- where it is kept ----
// Piece n is written once, under its own number, and holds the lines of one visit: its first line names the visit. Two pages open at once take numbers in turn.
// What src/stuck.js wrote down about a loading screen that stood still: a line each, taken over into the report once.
export const stood = (s: Stall) => `! loading stood still for ${s.secs} s${s.end ? '' : ' or more'} at "${s.text}", ${s.part}, ${s.since} s after the page opened, ${s.at} UTC; ${s.online ? 'online' : 'offline'}; ${s.worker ? `worker ${s.worker}, ${s.charge}; kept files answer: ${s.store}; a fetch: ${s.ping}` : 'no answer yet about the worker'}; ${s.name || ''} ${s.release || 'nothing kept'}; page was away ${s.away} times; ${s.tries} starts again before; ${s.end || 'it was closed like this'}`;
const stalls = () => { try { const L = JSON.parse(localStorage.getItem('doug-stalls')!) || []; localStorage.removeItem('doug-stalls'); return [...L.map(stood), ...ended()]; } catch { return ended(); } };
export const KEY = 'doug-speed/', COPIED = 'doug-speed-copied';
export class Pieces {
  constructor(store: Kept) { this.store = store; this.full = false; this.last = this.used = 0; for (const n of this.numbers()) { this.last = n; this.used += store.getItem(KEY + n)!.length; } }
  numbers() { const out: number[] = []; try { for (let i = 0; i < this.store.length; i++) { const k = this.store.key(i)!; if (k.startsWith(KEY)) out.push(+k.slice(KEY.length)); } } catch { this.full = true; } return out.sort((a, b) => a - b); }
  // The place on the device is shared with the game's own settings, so the report leaves them some: about 3 of the usual 5 MB, some eight thousand lines.
  add(visit: string, lines: string[]) { if (this.full ||= this.used > ROOM) return false; try { let n = this.last + 1; while (this.store.getItem(KEY + n) !== null) n++; const t = visit + '\n' + lines.join('\n'); this.store.setItem(KEY + n, t); this.used += t.length; this.last = n; return true; } catch { this.full = true; return false; } }
  // Visits in the order they began: { id, lines, from }. after: only pieces with a higher number.
  visits(after = 0): Visit[] { const by = new Map<string, Visit>(); for (const n of this.numbers()) { if (n <= after) continue; const [id, ...l] = (this.store.getItem(KEY + n) || '').split('\n'), v = by.get(id) || { id, lines: [] as string[], from: n }; v.lines.push(...l); by.set(id, v); } return [...by.values()]; }
  get copied() { try { return +this.store.getItem(COPIED)! || 0; } catch { return 0; } } set copied(n: number) { try { this.store.setItem(COPIED, n); } catch { /* full: the next copy brings these once more */ } }
}
const HIT = /^([\d.]+) s ([^,:]*).*?: (\d+) ms/, DRAG = /^([\d.]+) s ([^,:]*).*?: slow for ([\d.]+) s/, TALLY = /^= .*? (\d+) rides?/;
export function count(visits: Visit[]): Counted { const c: Counted = { hitches: 0, slow: 0, slowS: 0, rides: 0, worst: null }; for (const v of visits) { let rides = 0; for (const l of v.lines) { const t = TALLY.exec(l), d = DRAG.exec(l), h = !d && HIT.exec(l); if (t) rides = +t[1]; else if (d) { c.slow++; c.slowS += +d[3]; } else if (h) { c.hitches++; if (!c.worst || +h[3] > c.worst.ms) c.worst = { ms: +h[3], state: h[2] }; } } c.rides += rides; } return c; }
export const plain = (c: Counted) => !c.hitches && !c.slow ? 'No hitches so far' : [c.hitches ? `${c.hitches} hitch${c.hitches > 1 ? 'es' : ''}` : '', c.slow ? `${c.slow} slow stretch${c.slow > 1 ? 'es' : ''}, ${r(c.slowS)} s in all` : ''].filter(Boolean).join(' and ') + (c.rides ? ` in ${c.rides} ride${c.rides > 1 ? 's' : ''}` : '') + (c.worst ? `. The worst took ${c.worst.ms} ms, ${{ ride: 'during a ride', ready: 'before the start', over: 'after a fall', card: 'on the card after a ride', title: 'on the title', setup: 'in the menu', film: 'in the replay' }[c.worst.state] || 'at "' + c.worst.state + '"'}` : '');
// The newest visit in full, the older ones by their five worst.
export function text(visits: Visit[], full?: boolean) {
  const out = [`Big Wave Doug speed report. ${plain(count(visits))}.${full ? ' The storage of this device is full: nothing newer could be written.' : ''}`]; visits.forEach((v, i) => { out.push(''); if (i === visits.length - 1) { out.push(...v.lines.filter(l => l[0] !== '~'), ...warmth(v.lines)); return; } const heads = v.lines.filter(l => l[0] === '#'), sums = v.lines.filter(l => l[0] === '='), rest = v.lines.filter(l => !/^[#=@~]/.test(l)), much = (l: string) => { const d = DRAG.exec(l); return d ? +d[3] * 100 : +HIT.exec(l)?.[3]! || 0; }, keep = new Set([...rest].sort((a, b) => much(b) - much(a)).slice(0, 5)); out.push(...heads, ...rest.filter(l => keep.has(l))); if (rest.length > keep.size) out.push(`and ${rest.length - keep.size} smaller ones`); if (sums.length) out.push(sums.at(-1)!); out.push(...warmth(v.lines, true)); }); return out.join('\n');
}

// ---- on the page ----
// The name under which an object keeps a program { p }, looked for two steps deep, and only for the report.
export function nameOf(p: WebGLProgram, places: Record<string, object | null | undefined>) { for (const [at, o] of Object.entries(places)) { if (!o) continue; for (const [k, v] of Object.entries(o as Record<string, Holder | null>)) { if (!v || typeof v !== 'object' || ArrayBuffer.isView(v)) continue; if (v.p === p) return at ? `${at} ${k}` : k; if (Array.isArray(v) && v.length > 40) continue; for (const [n, w] of Object.entries(v as Record<string, Holder | null>)) if (w && w.p === p) return `${at ? at + ' ' : ''}${k} ${n}`; } } return ''; }
const NONE: Speed = { on: false, tick() {}, begin() {}, end() {}, rest() {}, tap() {}, mark() {}, flush() {}, panel: null };
const wanted = () => new URLSearchParams(location.search).get('watch') !== '0';
export function createWatch({ page = 'game', gl, state = () => String(), about = () => '', limit = () => 60, names = () => '', store, rides = (s: string) => s === 'ride' }: Watched = {}): Speed {
  if (!wanted()) return NONE; try { store ||= localStorage as unknown as Kept; } catch { return NONE; }
  const now = () => performance.now(), P = new Float64Array(PARTS.length), P0 = new Float64Array(PARTS.length), stack = new Int8Array(32), G = [new Float64Array(N), new Float64Array(N)], links: WebGLProgram[][] = [[], []], firsts: WebGLProgram[][] = [[], []], files: PerformanceResourceTiming[] = [], wait: Entry[] = []; let depth = 0, mark = 0, inside = false, g = 0, before = -1, last = 0, lastTick = 0, began = 0, ended = 0, script = 0, free = 0, quiet = 0, usual = 0, now0 = '', change = '', changed = -1e9, play0 = -1, playWhat = '', wrote = false, written = 0, said = '', rideCount = 0, told = 0, headed = false, version = '', awaiting = false, over = false;
  const pieces = new Pieces(store!), visit = Date.now().toString(36), born = now(), judge = new Judge(e => wait.push(e), limit), warm = new Warmth(), minutes: string[] = [];

  // Each part is charged only for its own time. Nothing is made here, not even an array.
  const charge = () => { const n = now(); P[stack[depth]] += n - mark; mark = n; };
  const tap = <T extends object>(o: T | null | undefined, list: (keyof T)[], part: string) => { const k = PARTS.indexOf(part); for (const name of list) { const f = o?.[name]; if (typeof f !== 'function') continue; o![name] = function (this: T, a: unknown, b: unknown, c: unknown, d: unknown, e: unknown, h: unknown, i: unknown, j: unknown) { if (!inside || depth > 30) return f.call(this, a, b, c, d, e, h, i, j); charge(); stack[++depth] = k; try { return f.call(this, a, b, c, d, e, h, i, j); } finally { charge(); depth--; } } as T[keyof T]; } };

  // The graphics calls that can cost a frame. Counted, and timed only where the page has to wait for an answer.
  const drawn = new WeakSet(); let fresh: WebGLProgram | null = null; if (gl) {
    const hook = <A extends unknown[] = number[]>(k: string, f: (own: (...a: A) => unknown) => (...a: A) => unknown) => { const own = gl[k as 'finish']; if (typeof own === 'function') gl[k as 'finish'] = f(own as unknown as (...a: A) => unknown) as () => void; }, bytes = (a: IArguments) => { const d = a[a.length - 1]; return d?.byteLength || (typeof a[3] === 'number' && typeof a[4] === 'number' ? a[3] * a[4] * 4 : 0); };
    hook<[WebGLProgram]>('linkProgram', f => p => { G[g][SIZE.LINKS]++; links[g].push(p); const t = now(); f.call(gl, p); G[g][SIZE.WAIT] += now() - t; });
    for (const k of ['getProgramParameter', 'getShaderParameter', 'getProgramInfoLog', 'getUniformLocation', 'getActiveUniform', 'readPixels', 'getError', 'finish', 'checkFramebufferStatus']) hook(k, f => function () { const t = now(), v = f.apply(gl, arguments as unknown as number[]); G[g][SIZE.WAIT] += now() - t; return v; });
    hook<[WebGLProgram | null]>('useProgram', f => p => { f.call(gl, p); fresh = p && !drawn.has(p) ? p : null; }); const first = () => { drawn.add(fresh!); firsts[g].push(fresh!); fresh = null; };
    hook('drawArrays', f => (a, b, c) => { if (fresh) first(); f.call(gl, a, b, c); }); hook('drawElements', f => (a, b, c, d) => { if (fresh) first(); f.call(gl, a, b, c, d); }); hook('drawArraysInstanced', f => (a, b, c, d) => { if (fresh) first(); f.call(gl, a, b, c, d); }); hook('drawElementsInstanced', f => (a, b, c, d, e) => { if (fresh) first(); f.call(gl, a, b, c, d, e); });
    hook('texStorage2D', f => (a, l, i, w, h) => { G[g][SIZE.TEX]++; G[g][SIZE.TEXB] += w * h * 4 * (l > 1 ? 4 / 3 : 1); f.call(gl, a, l, i, w, h); }); hook('texStorage3D', f => (a, l, i, w, h, d) => { G[g][SIZE.TEX]++; G[g][SIZE.TEXB] += w * h * d * 4; f.call(gl, a, l, i, w, h, d); }); hook('texSubImage3D', f => function () { G[g][SIZE.UP] += arguments[10]?.byteLength || 0; f.apply(gl, arguments as unknown as number[]); }); hook('texImage2D', f => function (a, l) { if (!l) G[g][SIZE.TEX]++; G[g][SIZE.TEXB] += bytes(arguments); f.apply(gl, arguments as unknown as number[]); }); hook('texSubImage2D', f => function () { G[g][SIZE.UP] += arguments[arguments.length - 1]?.byteLength || arguments[4] * arguments[5] * 4 || 0; f.apply(gl, arguments as unknown as number[]); });
    hook<[number, ArrayBufferView | null]>('bufferData', f => function (a, d) { G[g][SIZE.UP] += d?.byteLength ?? 0; f.apply(gl, arguments as unknown as [number, ArrayBufferView | null]); }); hook<[number, number, ArrayBufferView & { BYTES_PER_ELEMENT?: number }, number, number]>('bufferSubData', f => function (a, o, d, s, l) { G[g][SIZE.UP] += l ? l * (d.BYTES_PER_ELEMENT || 1) : d?.byteLength || 0; f.apply(gl, arguments as unknown as [number, number, ArrayBufferView, number, number]); }); hook('renderbufferStorage', f => (a, b, c, d) => { G[g][SIZE.STORE]++; f.call(gl, a, b, c, d); }); hook('renderbufferStorageMultisample', f => (a, b, c, d, e) => { G[g][SIZE.STORE]++; f.call(gl, a, b, c, d, e); });
  }
  try { new PerformanceObserver(l => { for (const e of l.getEntries() as PerformanceResourceTiming[]) { files.push(e); if (files.length > 60) files.shift(); } }).observe({ type: 'resource' }); } catch { /* an old browser */ }
  // Whether the page itself was free between two frames: a timer that should ring every 6 ms. How late it rings is how long something else held the page: memory clean-up, layout, a touch. In time, and the frame late all the same: then it was not the page. A timer costs more than all the rest here, so it is set only for a while after a change or a late frame, where most of them are.
  let due = 0, armed = 0, timed = false; const RINGS = 6, ring = () => { const n = now(); free = Math.max(free, n - due); awaiting = false; if (!inside && timed && before >= 0 && n - ended < 400) wind(); }, wind = () => { awaiting = true; due = now() + RINGS; setTimeout(ring, RINGS); };

  // Called for a late frame alone, so here things may be made. The counts are those of the two gaps up to now: a chip often stalls one frame after what it was asked for.
  const facts = (): Facts => { const a = G[g], b = G[1 - g], sum = new Float64Array(N); for (let i = 0; i < N; i++) sum[i] = a[i] + b[i]; sum[SIZE.UP] = a[SIZE.UP]; const w = work.at >= before - 5 ? work : null, n = last; return { state: now0, timed, script, parts: P.slice(), free: awaiting ? Math.max(free, n - Math.max(due, ended)) : free, gl: sum, usual, link0: [...links[1 - g], ...links[g]], first0: [...firsts[1 - g], ...firsts[g]], from: before - 60, to: n, doing: doing(before), work: w && w.text, workMs: w && w.ms, change: n - changed < 700 ? change : '', since: play0 >= 0 ? n - play0 : -1, sinceWhat: playWhat, wrote }; };
  const swap = () => { usual += (Math.min(G[g][SIZE.UP], 4 * usual + 64e3) - usual) * 0.05; g = 1 - g; G[g].fill(0); if (links[g].length) links[g].length = 0; if (firsts[g].length) firsts[g].length = 0; wrote = false; };
  const rest = () => { if (over) return; over = true; judge.rest(); before = -1; swap(); swap(); };

  const speed: Speed = { on: true, tap, judge, pieces, visit, files,
    tick(t: number) { judge.tick(t - lastTick, over); lastTick = t; },
    begin(t: number) {
      const s = state(); last = now(); if (s !== now0) { armed = last + ALERT; const was = now0; now0 = s; change = `${was || 'start'} > ${s}`; changed = last; if (rides(s)) rideCount += was === 'film' ? 0 : 1; if (was === 'title' || was === 'setup') { play0 = last; playWhat = 'Play'; } else if (s === 'over') { play0 = last; playWhat = 'the fall'; } else if (rides(s) && !(playWhat === 'Play' && last - play0 < 10000)) { play0 = last; playWhat = 'the start'; } }
      if (opening?.open) { rest(); return; } if (before >= 0 && last > quiet) { const late = t - began > LATE * judge.target; judge.gap(late ? Math.max(t - began, last - before) : t - began, last - born, facts); if (late) armed = last + ALERT; if (rides(s)) { const m = warm.add(script, late ? Math.max(t - began, last - before) : t - began, late, last - born); if (m) minutes.push(m); } } swap(); began = t; before = last; over = false; P.fill(0); depth = 0; stack[0] = 0; mark = last; inside = true; free = 0;
    },
    end() { if (!inside) return; charge(); inside = false; depth = 0; ended = mark; script = ended - last; if ((wait.length || minutes.length) && !rides(now0) && last - written > GATHER) { written = last; setTimeout(flush, 0, false); } timed = awaiting || mark < armed; if (!awaiting && timed) wind(); }, // the script time and the parts stay until the next begin(), which shows how late it was
    rest() { rest(); if (wait.length && !inside) flush(); },
    mark(what: string) { change = what; changed = now(); },
    flush: () => flush(), panel: null };

  const tally = () => `= ${r(judge.time / 1000)} s measured, ${judge.frames} frames, ${judge.lates} late, ${rideCount} ride${rideCount === 1 ? '' : 's'}, display ${r(1000 / judge.beat)} Hz`;
  function flush(end?: boolean) {
    const lines: string[] = minutes.splice(0), at = about(), t = now(); if (!headed) { headed = true; lines.unshift(`# ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC, ${page}, ${window.RELEASE || ''} ${version || 'version not known'}, ${device()}, ${innerWidth}x${innerHeight} of ${globalThis.screen?.width}x${globalThis.screen?.height} at ${devicePixelRatio}`, ...stalls()); } if (at !== said) { said = at; lines.push('@ ' + at); }
    for (const e of wait.splice(0)) { for (const o of [e, ...e.also || []] as Hitch[]) { if (!o.link0) continue; o.link = [...new Set(o.link0.map(name))]; o.first = [...new Set(o.first0.filter(p => !o.link0.includes(p)).map(name))]; o.files = files.filter(f => f.responseEnd >= o.from && f.startTime <= o.to && f.responseEnd <= o.to + 5).map(f => f.name.split(/[?#]/)[0].split('/').pop()!).slice(-4); } lines.push(line(e)); }
    if (judge.time - told > NOTE || end && judge.time > told + 1000) { told = judge.time; lines.push(tally()); } if (lines.length) { pieces.add(visit, lines); wrote = true; } written = t; }
  const name = (p: WebGLProgram) => { try { const n = names(p); if (n) return n; if (!gl!.isProgram(p)) return 'one used once and thrown away'; const u: string[] = [], all = gl!.getProgramParameter(p, gl!.ACTIVE_UNIFORMS); for (let i = 0; i < all && u.length < 5; i++) u.push(gl!.getActiveUniform(p, i)!.name); return `one with ${u.join(' ')}`; } catch { return 'one without a name'; } }; // a program nobody keeps by name: what it is given tells which
  const away = () => { rest(); flush(true); }; document.addEventListener('visibilitychange', () => { if (document.hidden) away(); else quiet = now() + BACK; rest(); }); addEventListener('pagehide', away);
  try { caches.keys().then(k => { version = k.find(x => x.startsWith('wave-lab-')) || 'not kept on the device'; }, () => {}); } catch { /* no caches here */ }

  // The page of the options. Text to copy also stands there, for a browser that does not let a page copy.
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, o: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
  speed.panel = { label: 'Speed report', build(host: HTMLElement) {
    rest(); flush(true); const all = pieces.visits(), says = el('p', { className: 'quiet' }), old = el('textarea', { readOnly: true, rows: 9, hidden: true }), some = el('button', { type: 'button', className: 'btn go' }), every = el('button', { type: 'button', className: 'btn', textContent: 'Copy all' }); old.setAttribute('aria-label', 'The report'); old.style.cssText = 'width:100%;box-sizing:border-box;font:12px/1.4 ui-monospace,Menlo,monospace;user-select:text;-webkit-user-select:text'; says.setAttribute('role', 'status');
    const look = () => { const n = pieces.visits(pieces.copied).length; some.disabled = !n; some.textContent = n ? 'Copy what is new' : 'Nothing new to copy'; }, copy = async (after: number) => { const upTo = pieces.last, t = text(pieces.visits(after), pieces.full); old.value = t; try { await navigator.clipboard.writeText(t); says.textContent = `Copied, ${size(t.length)} of text. Paste it into a message.`; pieces.copied = upTo; } catch { old.hidden = false; old.focus(); old.select(); says.textContent = 'This browser does not let the game copy. Hold the text below to copy it.'; } look(); };
    some.onclick = () => copy(pieces.copied); every.onclick = () => copy(0); look(); host.append(el('p', { textContent: plain(count(all)) + '.' }), el('p', { className: 'quiet', textContent: 'The game notes every picture that comes late, and why, as far as it can tell. Loading screens do not count. It all stays on this device, and nothing is sent anywhere until you paste it somewhere.' }), ...(pieces.full ? [el('p', { textContent: 'The storage for this page is full, so nothing new is being noted. Copy it all first.' })] : []), some, every, says, old, ...(all.at(-1)?.lines.filter(l => !/^[#=@!]/.test(l)).slice(-6).reverse().map(l => el('p', { className: 'quiet', textContent: l })) || []));
  }, done() {} };
  return speed;
}
