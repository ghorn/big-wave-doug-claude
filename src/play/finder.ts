// Looking for the next start, in a thread beside the page. To learn a board nobody has ridden yet, to try the starts and to ride the first ride for the title is a second or more of work on a computer and several on a phone; done in the page's own frames it left the sea empty for a quarter of a minute.
// The thread has a sea of its own from the same numbers, so it finds the very same start as the page would: it does not matter who is first, and where there is no such thread, or it says nothing for PATIENCE ms, the page looks for itself as before. A thread that has fallen silent, as a phone may end it while the page is in the background, is made anew once for each time it had spoken.
// The page sends { sea } when there is more of it to know, and { job, key, settings, bed, choice, plan, t, ride }; it gets { job, at: { part, text } } on the way, { job, learned, plan }, and with ride also { job, ride, done }, once or more often: each is better than the one before; { job } alone is a sign of life. A newer job goes before an older one.
import { WaveField } from '../field.js'; import { seaOf } from '../wake.js'; import { setWake, wakeTable } from '../waketable.js'; import { OPEN } from '../places.js'; import { SeaFloor } from '../floor.js'; import { windFor } from '../wind.js'; import { Game } from './game.js'; import { createShow } from './show.js'; import { learned } from './parts.js';
export const PATIENCE = 3000, NET = 15000 /* ms of pictures without a start, whatever the reason: then the page looks for itself too */, LEAST = 2; // LEAST: s of a ride that is still going on with which it is shown, if there is nothing else

// ---- the thread
const PIECE = 25; // ms after which it looks for a newer job
export function createSeeker(tell: (m: Told) => void) {
  const sea = { atlas: null as Atlas | null, floor: null as FloorData | null }; let waves = null as WaveField | null, open = null as OpenSea | null;
  const fieldOf = ({ key, settings, bed }: Task): WaveField | OpenSea => { if (OPEN[key]) return open = seaOf(key, settings, open); if (waves?.all !== sea.atlas) waves = new WaveField(sea.atlas!, key, settings); else waves.set(key, settings); waves.floor = bed && sea.floor?.breaks[key] ? new SeaFloor(sea.floor, key) : null; return waves; };
  return {
    know({ atlas, own, floor, wake }: More) { if (wake) setWake(wake); if (atlas) { sea.atlas = atlas; atlas.own ||= {}; } if (own) Object.assign(sea.atlas!.own!, own); if (floor) sea.floor = floor; },
    *run(d: Task): Generator<undefined, void> {
      const { job, choice, plan, t } = d, had = new Set(learned.keys()), field = fieldOf(d), air = windFor(field) as Air, game = new Game({ field, air }); game.set({ ...choice }); game.plan = plan as Plan | null; game.t = t; const show = d.ride ? createShow({ field, air, way: () => game.next?.dir || 0 }) : null; if (show) game.film = show.keeper(() => false);
      while (!game.think(PIECE)) { const s = game.lesson || game.search; tell({ job, at: { part: s.part, text: s.text } }); yield; }
      const { film, ...P } = game.next!, pack = (b: Best): Packed => ({ from: b.from, to: b.to, long: b.long, rest: b.rest, plan: (({ film, ...p }) => p)(b.plan), tape: b.tape.save() }); let sent = null as Best | null, till = 0 as number | undefined; tell({ job, learned: [...learned].filter(([k]) => !had.has(k)), plan: P }); if (!show) return;
      show.use(field, air, { ...choice }); show.seed({ ...P, film }); const say = () => { const b = show.best; if (b && (b !== sent || b.to !== till) && (!b.grows || !sent && b.long > LEAST) || show.done) { tell({ job, ride: b && (b !== sent || b.to !== till) ? pack(b) : null, done: show.done }); sent = b; till = b?.to; } };
      say(); while (!show.done) { tell({ job }); yield; show.think(PIECE); say(); }
    }
  };
}
if (typeof document === 'undefined' && typeof postMessage === 'function' && 'importScripts' in globalThis) { let run = null as Generator<undefined, void> | null, job = 0; const next = new MessageChannel(), S = createSeeker(m => postMessage(m)); // by turns with the post
  next.port1.onmessage = () => { if (!run) return; try { if (run.next().done) { run = null; return; } } catch (e: any) { run = null; postMessage({ job, failed: String(e?.message || e) }); return; } next.port2.postMessage(0); };
  onmessage = ({ data: d }: MessageEvent<Task & { sea?: More }>) => { if (d.sea) S.know(d.sea); if (!d.job) return; const idle = !run; job = d.job; run = S.run(d); if (idle) next.port2.postMessage(0); }; }

// ---- the page
// worker(): makes the thread. sea(): { atlas, floor } as they are now.
export function createFinder({ worker, sea, now = () => performance.now() }: Needs) {
  let hand = null as Hand | null, boat = null as Hand | null /* the thread that has the boat's wave */, dead = false, id = '', job = 0, silent = 0, was = 0, spoke = true, plan = null as Found | null, ride = null as Packed | null, at = null as At | null, over = false, rides = false, ended = false, given = false, lack = 0, base = null as Atlas | null, bed = null as FloorData | null; const own = new Set<string>(), end = () => { hand?.terminate?.(); hand = null; dead = true; };
  const start = () => { if (dead || hand) return !dead; try { hand = worker(); } catch { end(); return false; } hand.onerror = end; hand.onmessage = ({ data: d }: { data: Told }) => { if (d.job !== job) return; silent = 0; spoke = true; if (d.failed) { console.warn('the thread found no start:', d.failed); end(); return; } if (d.at) at = d.at; if (d.plan) { plan = d as Found; over = !rides; } if (d.ride) ride = d.ride; if (d.done) over = ended = true; }; return true; };
  const know = () => { const { atlas, floor } = sea(), more: More = {}; let any = false; if (atlas !== base) { const { info, data, stride, index, sections, flow } = atlas; more.atlas = { info, data, stride, index, sections, flow }; base = atlas; own.clear(); any = true; } for (const k in atlas.own || {}) if (!own.has(k)) { (more.own ||= {})[k] = atlas.own![k]; own.add(k); any = true; } if (floor && floor !== bed) { more.floor = floor; bed = floor; any = true; } if (wakeTable() && boat !== hand) { more.wake = wakeTable(); boat = hand; any = true; } if (any) hand!.postMessage({ sea: more }); };
  return {
    // Behind the loading screen: the thread is made and gets the sea, some 10 MB, so that no frame of the title has to do it.
    warm() { try { if (start()) know(); } catch (e) { console.warn('no thread for the starts', e); end(); } },
    // Call it in every picture as long as something is wanted: only pictures that are drawn count as waiting, and none for more than 100 ms, so an app that comes back from the background does not take its thread for dead.
    // what: a text that is another one whenever another start is wanted; make(): the job itself. need: whoever asks has no start; if this one was given already, and has been dropped since, it is looked for again
    want(what: string, make: () => Omit<Task, 'job'>, need = false) { if (dead) return; const n = now(), d = Math.min(100, Math.max(0, n - was)); silent += d; lack = need ? lack + d : 0; was = n; if (what === id && !(need && given)) { if (over || silent < PATIENCE) return; if (!spoke) return end(); /* the second one said nothing either */ spoke = false; hand!.terminate?.(); hand = base = bed = null; } try { if (!start()) return; id = what; plan = ride = at = null; over = ended = given = false; know(); silent = 0; const q = make(); rides = !!q.ride; hand!.postMessage({ ...q, job: ++job }); } catch (e) { console.warn('no thread for the starts', e); end(); } },
    get able() { return !dead; }, get late() { return dead || !over && silent >= PATIENCE || lack >= NET; }, // late: the page had better look for itself
    get at() { return dead || plan ? null : at; }, // how far it is, { part, text }
    get found() { return plan; }, // the start is there, and stays until plan() takes it
    plan() { const p = plan; plan = null; if (p) { given = true; lack = 0; } return p; }, ride() { const r = ride, e = ended; ride = null; ended = false; return r || e ? { ...r, done: over } : null; } // each is given once; { done: true } alone: it has tried enough, and the last ride was the best
  };
}
import type { Atlas } from '../atlas.js';
import type { FloorData } from '../floor.js';
import type { Settings } from '../field.js';
import type { SeaSettings, OpenSea } from '../sea.js';
import type { Air, Choice } from './game.js';
import type { Plan } from './spots.js';
import type { Best } from './show.js';
import type { Saved } from './replay.js';
import type { Table } from '../ride/reflex.js';
interface At { part: number; text: string }
interface More { atlas?: Atlas; own?: Record<string, Atlas>; floor?: FloorData; wake?: ReturnType<typeof wakeTable> }
export interface Task { job: number; key: string; settings: Partial<Settings> & Partial<SeaSettings>; bed: boolean; choice: Choice; plan?: Pick<Plan, 't' | 'wave' | 'open'> | null; t: number; ride: boolean }
export interface Packed { from: number; to: number; long: number; rest?: number; plan: Plan; tape: Saved }
interface Found { job: number; learned: [string, Table][]; plan: Plan }
export interface Told extends Partial<Omit<Found, 'job'>> { job: number; at?: At; ride?: Packed | null; done?: boolean; failed?: string }
interface Hand { postMessage(m: { sea: More } | Task): void; terminate?(): void; onerror: ((e: ErrorEvent) => unknown) | null; onmessage: ((e: MessageEvent<Told>) => unknown) | null }
interface Needs { worker(): Hand; sea(): { atlas: Atlas; floor?: FloorData | null }; now?(): number }