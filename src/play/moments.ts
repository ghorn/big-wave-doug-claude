// The whole state of a ride, kept and put back exactly: what makes "Back 5 s" and "Ride from here" come at once. No page in here.
//   const m = keep(roots, still)      everything the objects in roots reach: numbers, words, lists and what they point to. still: what never changes in a ride (the sea, the tables he learned) and is only pointed at
//   put(m)                            all of it as it was. The objects stay the same ones, so whoever holds one of them sees the old state in it
//   const M = new Moments(); M.clear(); M.add(n, m); M.before(n)     the last MOST of them by the count of steps: the newest one not after n, or null
// Functions are pointed at, never looked into: a state hidden in a closure is not kept. The ride has none, nor have the controls; the body that falls (bail.js) and the way back out (lineup.js) have, so nothing is kept after the end of a ride.
export const EVERY = 60, MOST = 61; // steps between two of them: half a second; how many: 30 s
export function keep(roots: unknown[], still: unknown[] = []): unknown[] {
  const seen = new Set(still), all: unknown[] = [], look = (o: unknown) => { if (o !== null && typeof o === 'object' && !seen.has(o)) { seen.add(o); wait.push(o as Any); } }, wait: Any[] = []; for (const o of roots) look(o);
  while (wait.length) { const o = wait.pop()!; if (ArrayBuffer.isView(o)) { all.push(o, null, o.slice()); continue; } if (Array.isArray(o)) { const c = o.slice(); for (let i = 0; i < c.length; i++) look(c[i]); all.push(o, null, c); continue; } const k = Object.keys(o), v = new Array(k.length); for (let i = 0; i < k.length; i++) { v[i] = o[k[i]]; look(v[i]); } all.push(o, k, v); }
  return all;
}
export function put(all: unknown[]) {
  for (let i = 0; i < all.length; i += 3) { const o = all[i] as Any, k = all[i + 1] as string[] | null, v = all[i + 2] as unknown[];
    if (k) { if (Object.keys(o).length !== k.length) { const had = new Set(k); for (const n of Object.keys(o)) if (!had.has(n)) o[n] = undefined; } /* came later: as if it were not there */ for (let j = 0; j < k.length; j++) o[k[j]] = v[j]; }
    else if (ArrayBuffer.isView(o)) o.set(v); else { o.length = v.length; for (let j = 0; j < v.length; j++) o[j] = v[j]; } }
}
export class Moments<M> {
  constructor() { this.list = []; }
  clear() { this.list.length = 0; }
  // Riding on from an older one, what was after it is gone
  add(n: number, m: M) { const L = this.list; while (L.length && L[L.length - 1].n >= n) L.pop(); L.push({ n, m }); if (L.length > MOST) L.shift(); }
  before(n: number) { const L = this.list; for (let i = L.length - 1; i >= 0; i--) if (L[i].n <= n) return L[i]; return null; }
}
// Whatever a ride is made of: a thing with names, a list or a row of numbers
type Any = Record<string, unknown> & { length: number; slice(): unknown[]; set(v: unknown[]): void; [i: number]: unknown };
export interface Moments<M> { list: { n: number; m: M }[] }
