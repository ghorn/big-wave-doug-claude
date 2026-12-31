// How the starts before this one ended. The browser says nothing when it kills a page for want of memory, so what can be known is put together from what the page wrote down while it was there.
// Counted is only what the device did while the page was being looked at. A page that was closed, put away, opened again by itself for a new release, or lost its graphics in the background, as phones do to every page there, is none of its own doing.
//   const S = createStarts({ tell }); S.low -> why this one starts on the preset low, or ''; S.wait -> it does not start by itself; S.lost() -> true if it counts; S.done(); S.failed()
// Every end that nobody asked for is a line in the report that can be copied (src/watch.js), whether it counts or not.
export const AWAY = 3000 /* ms after he is back: a loss that comes then happened while he was away, a page that sleeps hears of it late */, MINUTE = 6e4, HOUR = 36e5, LOW = 2, WAIT = 3 /* in a row, or within the minute */;
const BEGUN = 'wave-lab:play-starts', LOST = 'wave-lab:play-lost', OPEN = 'wave-lab:play-open', ENDS = 'doug-ends', BEAT = 2000, SLOW = 15000;
type Timer = ReturnType<typeof setInterval> | number;
// What the page can say of itself
interface Told { text?: string | null; state?: string; place?: string; quality?: string; pixels?: string; rides?: number; places?: number }
interface Open extends Told { loaded: boolean; seen: boolean; born: number; t: number }
interface Kept { 'wave-lab:play-starts': { n: number; t: number }; 'wave-lab:play-lost': number[]; 'wave-lab:play-open': Open; 'doug-ends': string[] }
interface Asked { store?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>; doc?: Pick<Document, 'hidden' | 'addEventListener'>; win?: Pick<Window, 'addEventListener'>; now?: () => number; tell?: () => Told; every?: (f: () => void, ms: number) => Timer; stop?: (id: Timer) => void }
export function createStarts({ store = localStorage, doc = document, win = window, now = Date.now, tell = () => ({}), every = (f: () => void, ms: number) => setInterval(f, ms), stop = id => clearInterval(id) }: Asked = {}) {
  const get: <K extends keyof Kept>(k: K) => Kept[K] | null = k => { try { return JSON.parse(store.getItem(k)!); } catch { return null; } }, set = <K extends keyof Kept>(k: K, v: Kept[K] | null) => { try { if (v) store.setItem(k, JSON.stringify(v)); else store.removeItem(k); } catch { /* private browsing */ } };
  const cuts = () => { const s = get(BEGUN); return s && now() - s.t < HOUR ? s.n : 0; }, count: (n: number) => void = n => set(BEGUN, n ? { n, t: now() } : null), losses = () => (get(LOST) || []).filter(t => now() - t < MINUTE);
  const before = cuts(), born = now(), utc: (t: number) => string = t => new Date(t).toISOString().slice(0, 19).replace('T', ' '), log: (line: string) => void = line => set(ENDS, [...get(ENDS) || [], '! ' + line].slice(-20));
  let loaded = false, over = false /* it failed and says so, or the graphics are gone: the counting is done */, back = -1e12, seen = !doc.hidden, beat = 0 as Timer, was = '';
  const about: (o: Told) => string = o => [o.text && `at "${o.text}"`, o.state, o.place, o.quality, o.pixels, o.rides! >= 0 && `rides since it opened: ${o.rides}, places: ${o.places}`].filter(Boolean).join(', ');
  { const o = get(OPEN); if (o && o.seen) log(`the game was gone without a word ${o.loaded ? 'while it ran' : 'while it loaded'}, last heard of ${utc(o.t)} UTC, ${Math.round((o.t - o.born) / 1000)} s after it opened, and opened again ${Math.round((born - o.t) / 1000)} s later (a few seconds: the browser did it by itself; long: it may have been closed by hand); ${about(o)}`); }
  // Still here: what the next start is to know if this is the last that is heard. Every two seconds while it loads, later every quarter of a minute, and only when something is new.
  const note = () => { const o = { ...tell(), loaded, seen }, s = JSON.stringify(o); if (seen || s !== was) set(OPEN, { ...o, born, t: now() }); was = s; };
  const mark: (on: boolean) => void = on => { if (on !== seen) { if (on) back = now(); seen = on; note(); } if (!loaded && !over) count(before + (on ? 1 : 0)); }, pace: (ms: number) => void = ms => { stop(beat); beat = every(note, ms); };
  let left = false; win.addEventListener('pagehide', () => { mark(false); left = true; }); win.addEventListener('pageshow', () => { left = false; }); doc.addEventListener('visibilitychange', () => { if (!left) mark(!doc.hidden); }); // a page that is left hears of being hidden after that
  // In the list of open apps a page still counts as visible, and from there it is swiped away: it has lost the focus by then.
  win.addEventListener('blur', () => mark(false)); win.addEventListener('focus', () => { if (!left) mark(!doc.hidden); }); note(); if (!loaded) count(before + (seen ? 1 : 0)); pace(BEAT);
  return {
    before, get losses() { return losses().length; }, get wait() { return before >= WAIT; }, get spent() { return before >= WAIT || losses().length >= WAIT; },
    get low() { return losses().length >= LOW ? 'This device took the graphics memory away twice.' : before >= LOW ? 'Twice in a row this device closed the game while it was loading.' : ''; },
    // The graphics were taken. again: it had been told before.
    lost() { const away = doc.hidden || !seen || now() - back < AWAY; log(`the device took the graphics memory ${doc.hidden || !seen ? 'while the page was away' : away ? `${((now() - back) / 1000).toFixed(1)} s after the page was looked at again` : 'while the page was being looked at'}, ${utc(now())} UTC, ${Math.round((now() - born) / 1000)} s after it opened, ${away ? 'not counted' : `${losses().length + 1} within a minute`}; ${about(tell())}`); if (!loaded && !over) count(before + (away ? 0 : 1)); over = true; if (!away) set(LOST, [...losses(), now()]); return !away; },
    done() { loaded = true; count(0); note(); pace(SLOW); },
    failed() { if (!over) count(Math.min(before, LOW)); over = true; seen = false; note(); stop(beat); }, // it says what is wrong and stays: no end that has to be explained
  };
}
export const ended = (store: Pick<Storage, 'getItem' | 'removeItem'> = localStorage): string[] => { try { const L = JSON.parse(store.getItem(ENDS)!) || []; store.removeItem(ENDS); return L; } catch { return []; } }; // the lines, once
