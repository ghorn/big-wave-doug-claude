// Today at this place with this craft: one sentence after the ride that compares. Only seconds, told as whole ones, so that it, the card and its stars (score.js, ring.js) never disagree. During a ride nothing is said: there is nothing he could do about it.
// It only reads the ride. Kept on this device, gone the next day; the numbers of the whole day are in day.js, the bests of all days in score.js.
//   const here = createHere({ storage });   here.begin('surf/steamer', { whole });   here.end(seconds, far) => a sentence or ''. far: for a small child, how far she came, in words: she is told only what is glad, a new longest or how far she rode, never what is short of another ride
//   whole: false for a ride taken up again from the middle: nothing is said and nothing kept
const KEEP = 'ride-here-1', date = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`, ok = (v: number | undefined) => Number.isFinite(v) && v! > 0 ? v! : 0, some = (n: number) => `${n} ${n === 1 ? 'second' : 'seconds'}`;
// What is kept: the day, and for each place with a craft the longest ride and the last one, s
interface Kept { day: string; at: Record<string, { best: number; last: number }> }
interface Asked { storage?: Pick<Storage, 'getItem' | 'setItem'>; now?: () => Date }
export function createHere({ storage, now = () => new Date() }: Asked = {}) {
  const shop = () => { try { return storage ?? globalThis.localStorage; } catch { return null; } };
  const load = (): Kept => { try { const o = JSON.parse(shop()?.getItem(KEEP)!) as Kept | null; if (o?.day === date(now()) && o.at && typeof o.at === 'object') return o; } catch { /* below */ } return { day: date(now()), at: {} }; };
  let key = '', on = false, best = 0, last = 0;
  return {
    begin(k: string, { whole = true }: { whole?: boolean; ever?: number } = {}) { const a = load().at[k]; key = k; on = whole; best = Math.round(ok(a?.best)); last = Math.round(ok(a?.last)); },
    end(seconds: number, far = null as string | null) {
      if (!on || !(seconds >= 1)) return far && seconds >= 1 ? `He rode ${far}.` : ''; on = false; const s = Math.round(seconds), D = load(), had = best; D.at[key] = { best: Math.max(ok(D.at[key]?.best), seconds), last: seconds }; try { shop()?.setItem(KEEP, JSON.stringify(D)); } catch { /* not remembered */ }
      if (far !== null && !(had && s > had)) return far ? `He rode ${far}.` : ''; if (!had) return ''; if (s > had) return `${some(s - had)} longer than any here today.`; if (s === had) return 'As long as the best here today.'; if (s > last) return `${some(s - last)} longer than the last one.`; return s * 2 >= had ? `${some(had - s)} short of the best here today.` : ''; // far shorter: nothing that would rub it in
    }
  };
}
