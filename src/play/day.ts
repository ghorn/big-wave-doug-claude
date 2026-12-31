// The rides of today: how many waves, and the longest, the farthest and the fastest of them. Measured from his own rides (score.js), kept on this device only, gone the next day. The bests of all days, for each place, are in score.js.
//   const day = createDay();   day.add(numbers) => [{ value, name, fresh }, ...] for the card, from the second wave on     fresh: this ride set it     day.line: today in a few words, '' before the first wave
//   wave: false for a ride taken up again from the middle: it is not another wave, and no whole one
import { speedText, lengthText, SPEEDS } from './meters.js';
type Part = 'seconds' | 'far' | 'speed';
type Bests = Record<Part, number>;
// What is kept: the day, how many waves, and its bests
type Kept = Bests & { day: string; waves: number };
// Where it is kept, and in which units it is told: keys of SPEEDS and LENGTHS
type Shop = Pick<Storage, 'getItem' | 'setItem'>;
interface Asked { storage?: Shop | null; now?: () => Date; units?: { speed?: string; len?: string } }
// Of the numbers of a ride (score.js) those that count here
interface Ridden { seconds: number; along?: number | null; metres?: number; speed?: number }
// One of the day's numbers for the card. fresh: this ride set it
export interface Best { value: string; name: string; fresh?: boolean }
const KEEP = 'ride-day-1', PARTS: Part[] = ['seconds', 'far', 'speed'], today = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
export function createDay({ storage, now = () => new Date(), units = {} }: Asked = {}) {
  const shop = () => { try { return storage ?? globalThis.localStorage; } catch { return null; } }, none = (): Kept => ({ day: today(now()), waves: 0, seconds: 0, far: 0, speed: 0 });
  const load = () => { try { const o = JSON.parse(shop()?.getItem(KEEP) as string), d = none(); if (o?.day !== d.day) return d; for (const k of ['waves', ...PARTS] as const) if (Number.isFinite(o[k]) && o[k] > 0) d[k] = o[k]; return d; } catch { return none(); } };
  const told: Record<Part, (v: number) => string> = { seconds: v => `${Math.round(v)} s`, far: v => lengthText(Math.round(v), units.len), speed: v => `${speedText(v, units.speed)} ${SPEEDS[units.speed || 'kmh'][0]}` };
  return {
    add(N: Ridden | null | undefined, { wave = true } = {}): Best[] {
      if (!N || !wave || !(N.seconds >= 1)) return []; const D = load(), was = { ...D }, ride: Bests = { seconds: N.seconds, far: N.along ?? N.metres ?? 0, speed: N.speed || 0 }; D.waves++; for (const k of PARTS) D[k] = Math.max(D[k], ride[k]);
      try { shop()?.setItem(KEEP, JSON.stringify(D)); } catch { /* not remembered */ } if (D.waves < 2) return []; // the first is the best of the day anyway
      return [{ value: String(D.waves), name: 'waves today' }, ...[['seconds', 'longest'] as const, ['far', 'farthest'] as const, ['speed', 'fastest'] as const].map(([k, name]) => ({ value: told[k](D[k]), name, fresh: told[k](D[k]) !== told[k](was[k]) }))]; // a best that reads the same is none
    },
    get line() { const D = load(); return D.waves ? `Today ${D.waves} ${D.waves === 1 ? 'wave' : 'waves'}, the longest ${told.seconds(D.seconds)}` : ''; }
  };
}
