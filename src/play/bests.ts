// The records of all days and all places on this device: what one tells the others about, the good and the bad. Where a ride was, how long, how far and how fast is in score.js, for each place by itself; today is in day.js.
//   const bests = createBests({ storage, units });   at the end of a ride: bests.ride({ wave, seconds, tube, g, end: endOf(...), place, gentle }) => { ridden: true, ... }, which of them are new
//   while he is in the water: bests.under(dt, deep) => seconds of the longest time without a breath so far; when he is done with it: bests.held() => { held: true } if it is a new one
//   bests.year      bones broken this year so far; bests.broke(n, had): n in this ride, had of them told before => { bones: true } if it is the most in one
//   or, if somebody else counts: bests.hold(seconds) => the same, as often as he comes up
//   bests.lines() => what the first page tells, one after the other: proud ones and one that is not
// A first one counts from the first ride on, but it is called new only when it beats another.
import { lengthText } from './meters.js';
const KEEP = 'ride-records-1', OLD = 'ride-bests-1', ok = (x: number | undefined) => Number.isFinite(x) && x! > 0 ? x! : 0;
export const CLEAN = 8, BREATH = 0.5; // s he has to stand on a wave to have ridden it, as for the word CLEAN; s his head has to be out for it to be a breath. Both chosen
// how fine it is told, from where on it counts
export const RECORDS = { ridden: [0.1, 0.5], wiped: [0.1, 0.5], held: [1, 3], tube: [0.1, 0.3], felt: [0.1, 1.2], bones: [1, 1] };
// How a wave ended for him. 'ridden': he stood CLEAN seconds or more and was not thrown: he rode out of it, it left him behind and he was still up, or he jumped off when he was done, not with the lip over him. 'wiped': it threw him. '': neither, a short one that came to nothing, or the wave went on without him and he fell in behind it (down).
const LOST = ['end', 'shore', 'slow', 'behind', 'calm'];
export function endOf({ reason = '', cause = '', seconds = 0, lip = false, down = false }: { reason?: string; cause?: string; seconds?: number; lip?: boolean; down?: boolean } = {}): End { const quiet = LOST.includes(cause || reason) || LOST.includes(reason) && !cause; if (!quiet && reason !== 'bail') return 'wiped'; if (down && reason !== 'bail') return ''; return seconds >= CLEAN && !(reason === 'bail' && lip) ? 'ridden' : ''; }

export function createBests({ storage, units = {}, name = k => k, now: now_ = () => new Date() }: { storage?: Shop; units?: { len?: string }; name?: (place: string) => string; now?: () => Date } = {}) {
  const shop = (): Shop | null => { try { return storage ?? globalThis.localStorage; } catch { return null; } }, read = <T>(k: string): T | null => { try { const o = JSON.parse(shop()?.getItem(k)!); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch { return null; } };
  // What was kept before there were records: the longest tube and the highest wave he stood on for three seconds, whatever became of him. That last one keeps its own name: it is not known that he rode it out.
  const older = () => { const all = read<Record<string, Older>>(OLD) || {}, out: Book = {}; for (const [from, to] of [['tube', 'tube'], ['wave', 'stood']] as const) for (const [k, b] of Object.entries(all)) if (ok(b?.[from]) > (out[to]?.v || 0)) out[to] = { v: b![from]!, at: k.split('/')[1] || '' }; return out; };
  const load = () => { const had = read<Book>(KEEP); return had || older(); }, write = (D: Book) => { try { shop()?.setItem(KEEP, JSON.stringify(D)); } catch { /* not remembered */ } };
  const put = (list: Partial<Record<Kind, number>>, at: string) => { const D = load(), fresh: Won = {}; for (const [k, v] of Object.entries(list) as [Kind, number][]) { const [fine, least] = RECORDS[k], was = ok(D[k]?.v); if (!(v >= least)) continue; const more = Math.round(v / fine) > Math.round(was / fine); if (v > was) D[k] = { v, at: more ? at : D[k]!.at }; if (was && more) fresh[k] = true; } write(D); return fresh; };
  let now = 0, out = 0, most = 0, where = '', counts = false, before = 0, worst = 0; // worst: the most bones in one ride before this one; before: the longest without air when this ride ended
  const far = (v: number) => lengthText(v, units.len), place = (r: Mark) => r.at && name(r.at) ? `, ${name(r.at)}` : '';
  return {
    get all() { return load(); },
    // gentle: a child. Her falls are no records.
    ride({ wave = 0, seconds = 0, tube = 0, felt = 0, end = '', place = '', gentle = false, whole = true }: { wave?: number; seconds?: number; tube?: number; felt?: number; end?: End; place?: string; gentle?: boolean; whole?: boolean } = {}) { /* whole: false when he went back in it. Then it is a ride, but none of it is a record */ now = out = most = 0; where = place; counts = !gentle && whole; before = ok(load().held?.v); worst = ok(load().bones?.v); if (!whole) return {}; const L: Partial<Record<Kind, number>> = { tube, felt }; if (wave && end === 'ridden') L.ridden = wave; if (wave && end === 'wiped' && counts) L.wiped = wave; return put(L, place); },
    under(dt: number, deep: boolean) { if (!(dt > 0) || dt > 1) return most; if (deep) { now += dt + (now ? out : 0); out = 0; } else if (now && (out += dt) >= BREATH) now = out = 0; return most = Math.max(most, now); }, // a face washed clear for a moment is no breath: that moment counts as under
    get longest() { return most; },
    // How long he was without air, measured elsewhere (held.js). It may be told several times in one ride, longer each time: new is what beats the rides before, not his own hold a moment ago
    hold(v: number): Won { if (!counts || !(v >= RECORDS.held[1])) return {}; put({ held: v }, where); return before && Math.round(v) > Math.round(before) ? { held: true } : {}; },
    held() { const v = most; now = out = most = 0; return counts ? put({ held: v }, where) : {}; },
    get year() { const Y = load().year; return Y?.of === now_().getFullYear() ? ok(Y.n) : 0; },
    broke(n: number, had = 0): Won { if (!counts || !(n > had)) return {}; const y = now_().getFullYear(), sum = this.year + n - had, D = (put({ bones: n }, where), load()); D.year = { of: y, n: sum }; write(D); return worst && n > worst ? { bones: true } : {}; },
    lines() {
      const D = load(), L: string[] = [], say = (r: Mark | undefined, text: (r: Mark) => string) => { if (ok(r?.v)) L.push(text(r!)); };
      if (ok(D.ridden?.v)) say(D.ridden, r => `Biggest wave ridden: ${far(r.v)}${place(r)}`); else say(D.stood, r => `Biggest wave stood on: ${far(r.v)}${place(r)}`);
      say(D.tube, r => `Longest tube: ${r.v.toFixed(1)} s${place(r)}`);
      const bad = [ok(D.wiped?.v) && `Eaten by ${far(D.wiped!.v)} of ${name(D.wiped!.at) || 'wave'}`, ok(D.held?.v) && `${Math.round(D.held!.v)} s without air${place(D.held!)}`, this.year > 0 && `Bones broken this year: ${this.year}`].filter(Boolean) as string[]; if (bad.length) L.push(bad[turn++ % bad.length]); return L;
    }
  };
}
let turn = 0;
// 'stood' is only carried over from older versions
type Kind = keyof typeof RECORDS;
interface Mark { v: number; at: string }
// year: bones broken, of: in which
type Book = Partial<Record<Kind | 'stood', Mark>> & { year?: { of: number; n: number } };
type Older = Partial<Record<'tube' | 'pull' | 'wave', number>> | undefined;
type Shop = Pick<Storage, 'getItem' | 'setItem'>;
export type End = 'ridden' | 'wiped' | '';
// Which records a ride has set
export type Won = Partial<Record<Kind, boolean>>;
