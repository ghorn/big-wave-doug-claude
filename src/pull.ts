// Fetches files and tells how much of them is here. No imports but the sizes of the files (src/sizes.js, written by tools/pages.mjs).
import { BYTES } from './sizes.js'; import { doing } from './doing.js';
// tick: bytes so far, bytes of the whole
export type Tick = (n: number, all: number) => void;
// A piece of work that says each time something came
type Work<T> = (signal: AbortSignal, came: () => void) => Promise<T>;
export interface Getting { tick?: Tick; signal?: AbortSignal }
// One file, with what has come of it told as it comes: tick(bytes so far, bytes of the whole). signal: to give up. The size is known beforehand; what the server says can be the size it was packed to for the way.
// A line can go dead without a word: a phone cuts what was open while the page was away, a worker falls asleep with the answer in its hands. So a file that brings nothing for a while is asked for again, by itself, each time with more patience; time during which the page is away or held up does not count.
const PATIENCE = [8, 12, 20, 30], BACK = 4; // s; BACK: after the page was away, for what was asked for before
const watched = <T>(work: Work<T>, secs: number, signal?: AbortSignal) => new Promise<T>((ok, no) => {
  const own = new AbortController(), page = typeof document === 'undefined' ? null : document; let quiet = 0, last = performance.now(), left = false; const over = () => { clearInterval(clock); signal?.removeEventListener('abort', stop); }, end = (e: unknown) => { over(); own.abort(); no(e); }, stop = () => end(new DOMException('Stopped', 'AbortError'));
  const clock = setInterval(() => { const now = performance.now(); if (page?.hidden) left = true; else quiet += Math.min(1.5, (now - last) / 1000); last = now; if (quiet > (left ? Math.min(BACK, secs) : secs)) end(Object.assign(new Error('nothing came'), { quiet: true })); }, 500);
  if (signal?.aborted) return stop(); signal?.addEventListener('abort', stop); work(own.signal, () => { quiet = 0; left = false; }).then(r => { over(); ok(r); }, e => { over(); no(e); });
});
export async function pull(url: URL, { tick, signal }: Getting = {}): Promise<ArrayBuffer> {
  const name = new URL(url).pathname.split('/').pop()!, all = BYTES['data/' + name as keyof typeof BYTES] || 0; tick?.(0, all);
  const once: Work<ArrayBuffer> = async (signal, came) => { const r = await fetch(url, { signal }); if (!r.ok) throw new Error(`${name}: HTTP ${r.status}`); came(); if (!r.body?.getReader) return r.arrayBuffer();
    const parts: Uint8Array[] = [], from = r.body.getReader(); let n = 0; for (;;) { const { done, value } = await from.read(); if (done) break; parts.push(value); n += value.length; came(); tick?.(n, all); const now = n; doing(() => `${name} · ${Math.round(now / 1000)}${all ? ` of ${Math.round(all / 1000)}` : ''} kB`); }
    const out = new Uint8Array(n); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out.buffer; };
  for (let n = 0, broke = 0;;) try { return await watched(once, PATIENCE[n], signal); } catch (e: any) { // a line that broke is tried again too, twice, but not what the server refused
    if (signal?.aborted || /HTTP/.test(e.message) || !(e.quiet ? ++n < PATIENCE.length : ++broke < 3 && globalThis.navigator?.onLine)) throw e; console.info(`${name}: ${e.message}, asked for again`); if (!e.quiet) await new Promise(r => setTimeout(r, 700 * broke)); }
}
// Several files as one: tick for each of them, told together. names: files of data/, whose sizes are known before the first byte.
export const together = (names: string[], tick: Tick) => { const got: Record<string, number> = {}, all = names.reduce((n, f) => n + (BYTES['data/' + f as keyof typeof BYTES] || 0), 0); return (name: string) => (n: number) => { got[name] = n; tick(Object.values(got).reduce((a, b) => a + b, 0), all); }; };
// Two fetches, one after the other, told as one: gives the { tick, signal } of each. rest: the files of the second, none if there is no second.
export const inTurn = ({ tick, signal }: Getting = {}, rest: string[] = []): Getting[] => { const more = rest.reduce((n, f) => n + (BYTES['data/' + f as keyof typeof BYTES] || 0), 0); let first = 0; return [{ signal, tick: tick && ((n: number, all: number) => tick(n, (first = all) + more)) }, { signal, tick: tick && ((n: number) => tick(first + n, first + more)) }]; };
