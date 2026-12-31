// How his rides end, all of them on this device: how many, how many with each word, how many bones. The owner's wish (31 December 2026): not metres, seconds and g after a ride, but this.
//   const tally = createTally({ storage });   at the end of a ride: tally.add(word)   word: as shown (life/verdict.js), '' for a ride that ended without one: it is a ride, and nothing else
//   tally.broke(n, had): n bones in this ride, had of them counted before    tally.row({ word, tone, gentle, most }) => [{ value, name, best: how this ride ended }], for the page after it
import type { Few } from './ring.js'; import { choice, FEW } from './ring.js';
type Shop = Pick<Storage, 'getItem' | 'setItem'>;
interface Book { rides: number; bones: number; ends: Record<string, number> }
const KEEP = 'ride-tally-1', ok = (x: unknown) => Number.isInteger(x) && (x as number) > 0 ? x as number : 0;
// What each word is called beside its number, one and many, in the order they stand in: the good one first, then how often each happens
export const ENDS: Record<string, [string, string]> = { CLEAN: ['clean', 'clean'], WIPEOUT: ['wipeout', 'wipeouts'], PEARLED: ['pearled', 'pearled'], BAILED: ['bailed', 'bailed'], EATEN: ['eaten', 'eaten'], CRUSHED: ['crushed', 'crushed'], 'OVER THE FALLS': ['over the falls', 'over the falls'], 'CLOSED OUT': ['closed out', 'closed out'], 'LEFT BEHIND': ['left behind', 'left behind'], SLAMMED: ['slammed', 'slammed'], STALLED: ['stalled', 'stalled'], 'SPLASH!': ['splash', 'splashes'] };
const HERS = ['CLEAN', 'SPLASH!']; // of a child only these are told, and no bones
export function createTally({ storage }: { storage?: Shop } = {}) {
  const shop = (): Shop | null => { try { return storage ?? globalThis.localStorage; } catch { return null; } };
  const load = (): Book => { let o: Partial<Book> | null = null; try { o = JSON.parse(shop()?.getItem(KEEP)!); } catch { /* not readable: from nothing */ } const ends: Book['ends'] = {}; for (const k of Object.keys(ENDS)) if (ok(o?.ends?.[k])) ends[k] = ok(o!.ends![k]); return { rides: ok(o?.rides), bones: ok(o?.bones), ends }; };
  const write = (D: Book) => { try { shop()?.setItem(KEEP, JSON.stringify(D)); } catch { /* not remembered */ } };
  return {
    get all() { return load(); },
    add(word = '') { const D = load(); D.rides++; if (ENDS[word]) D.ends[word] = (D.ends[word] || 0) + 1; write(D); },
    broke(n: number, had = 0) { if (n > had) { const D = load(); D.bones += n - had; write(D); } },
    // Rides, how this one ended and the bones always have their place; what is left goes to the ends he knows best. Clean is told from the first ride on, also while it is 0
    row({ word = '', gentle = false, most = FEW }: { word?: string; gentle?: boolean; most?: number } = {}): Few[] {
      const D = load(); if (!D.rides) return []; const L: Few[] = [{ value: String(D.rides), name: D.rides === 1 ? 'ride' : 'rides', best: false, worth: 100 }];
      for (const [k, [one, many]] of Object.entries(ENDS)) { const n = D.ends[k] || 0, now = k === word && n > 0; if (gentle && !HERS.includes(k) || !n && k !== 'CLEAN') continue; L.push({ value: String(n), name: n === 1 ? one : many, best: now, worth: now ? 95 : (k === 'CLEAN' ? 60 : 0) + 20 * n / D.rides }); }
      if (D.bones && !gentle) L.push({ value: String(D.bones), name: D.bones === 1 ? 'bone broken' : 'bones broken', best: false, worth: 90 }); return choice(L, most);
    }
  };
}
