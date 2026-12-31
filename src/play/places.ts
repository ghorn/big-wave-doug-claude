// The places to choose from, read from the engine's own lists, so that a new one appears here by itself.
import { BREAKS, listed } from '../breaks.js'; import { OPEN } from '../places.js'; import { INTO, into } from './spots.js';import type { Load } from '../places.js'; import { asSettings } from './ditch.js';
export interface Place { key: string; use: string; name: string; where: string; open: boolean; calm?: boolean; sea?: boolean; easy?: boolean | number; early?: boolean; level?: string; wake?: boolean; sizes?: Load[]; set: Record<string, number>; made?: boolean }
type Named = Record<string, { name: string; place?: string; easy?: boolean; early?: boolean; level?: string; hidden?: boolean; made?: boolean; set?: Record<string, number>; wake?: { sizes?: Load[] } }>;
const KNOT = 0.514444;
const asked = (k: string) => typeof location !== 'undefined' && new URLSearchParams(location.search).get('place') === k; // a place still being built is listed only for who asks for it by name in the address
// Where each one lies, for its card, which always says it. One without an entry shows the first part of its place in src/breaks.js.
export const WHERE: Record<string, string> = { teahupoo: 'Tahiti, French Polynesia', pipeline: "North Shore, O'ahu", mavericks: 'Half Moon Bay, California', nazare: 'Praia do Norte, Portugal', jaws: "Pe'ahi, Maui", waimea: "North Shore, O'ahu", sunset: "North Shore, O'ahu", wedge: 'Newport Beach, California', steamer: 'Santa Cruz, California', rincon: 'Santa Barbara, California' };
// In which order the waves stand: the easy one, the two in between, then the giants, the tallest last. One that is not named here comes after them.
export const ORDER = ['steamer', 'rincon', 'sunset', 'wedge', 'pipeline', 'teahupoo', 'waimea', 'mavericks', 'jaws', 'nazare', 'ditch']; const rank = (k: string) => (ORDER.indexOf(k) + 1 || ORDER.length + 1);
// Flat lagoon, the place to learn (its key is still practice): the one named flat in src/places.js, or the first open-water place with hardly any swell, and just enough room for the wind to raise a small sea. Without open water it is the first break with its waves turned down to ripples.
export function places(waves: Named = listed(), open: Named = OPEN): Place[] {
  const w = Object.keys(waves), o = Object.keys(open || {}), row = (list: Named, isOpen: boolean) => (k: string) => ({ key: k, use: k, name: list[k].name, where: WHERE[k] || String(list[k].place || '').split(' · ')[0], open: isOpen, easy: !!list[k].easy, level: list[k].level || '', early: !!list[k].early, set: list[k].set || {}, made: !!list[k].made });
  const flat = o.includes('flat') ? 'flat' : o[0], calm: Pick<Place, 'use' | 'sea' | 'set'> = o.length ? { use: flat, sea: true, set: { ms: 7 * KNOT, swellH: 0.1, swellT: 7 } } : { use: w[0], sea: false, set: { size: 0.03, sets: 0, wind: 7 } };
  return [{ key: 'practice', name: 'Flat lagoon', where: 'Smooth water. Learn to fly here', open: true, calm: true, ...calm }, ...w.map(row(waves, false) as unknown as (k: string) => Place & { easy: number }).sort((a, b) => b.easy - a.easy || rank(a.key) - rank(b.key)), /* the easy ones first */ ...o.filter(k => k !== 'flat' && (!open[k].hidden || asked(k))).map(k => ({ ...row(open, true)(k), sea: true, set: open[k].wake ? {} as Record<string, number> : { swellH: 1.5, swellT: 11 }, ...(open[k].wake && { where: open[k].place!, wake: true, sizes: open[k].wake.sizes || [] }) }))];
}
// Where a new player starts: a wave, not the flat water.
// EASY_FIRST: true lets somebody new begin on the easy wave instead. Who has been here before keeps the place he had.
export const EASY_FIRST = true;
export const FIRST = (list: Place[], want = EASY_FIRST ? list.find(p => p.easy)?.key : 'pipeline') => (list.find(p => p.key === want) || list.find(p => !p.open) || list[0]).key;
// Settings the player may change. At a break: the size of the waves and the wind across the lab's range. On open water: the swell in metres, and wind from 6 knots,
// because the engine draws no water at all where the wind sea is too short (a wave left at k = 0 in makeWaves() of src/sea.js gives 0 / 0 in the shader). Practice water keeps clear of that by its fetch, in km. When that is mended: air = wind, and a fetch of 1.
// Behind the boat there is no swell to set, and its wave is only good in little wind (lake).
export const RANGE: Record<'size' | 'swell' | 'wind' | 'air' | 'lake', [lo: number, hi: number, step: number]> = { size: [0.5, 1.45, 0.05], swell: [0, 3, 0.1], wind: [0, 25, 1], air: [6, 25, 1], lake: [1, 8, 1] };
export const airOf = (p: Pick<Place, 'wake' | 'sea'>) => RANGE[p.wake ? 'lake' : p.sea ? 'air' : 'wind'];
// How big the waves will be, in metres, and how strong the wind, in knots, with settings s: known before the engine is
export const outlook = (p: Place, s: { size?: number; ms?: number; wind?: number }) => ({ big: p.sea ? 0 : BREAKS[p.use].scale * (p.made ? asSettings(BREAKS[p.use].scale).size : s.size ?? 1), wind: Math.abs(p.sea ? (s.ms ?? OPEN[p.use].wind) / KNOT : s.wind ?? BREAKS[p.use].wind) });
// size: the size slider's number, or none. wind: knots, or none. start: the one start that brings a wind of its own, whatever is asked for (INTO in spots.js)
export function settings(p: Place, size: number, wind: number, kind?: string, start?: string, side?: number) { // side: behind the boat, 1 is its right, -1 its left
  if (p.made) return { ...p.set, ...asSettings(BREAKS[p.use].scale), wind: 0 }; // everything there is set at its own dials, and no wind blows
  const within = (v: number, [a, b]: number[]) => Math.min(b, Math.max(a, v)); size = within(size, RANGE[p.sea ? 'swell' : 'size']); wind = within(wind, airOf(p)); // none (NaN) stays none; a link can ask for anything
  const o = { ...p.set }, air = Number.isFinite(wind) ? wind : p.calm && kind === 'wing' ? 18 : NaN; if (!p.calm && !p.wake && Number.isFinite(size)) o[p.sea ? 'swellH' : 'size'] = size; if (Number.isFinite(air)) o[p.sea ? 'ms' : 'wind'] = p.sea ? Math.max(airOf(p)[0], air) * KNOT : air; if (p.wake && side) o.side = side; if (p.wake && p.sizes!.some(z => z.load === size)) o.load = size; /* there the size is one of the boat's own (src/places.js) */ if (p.calm && p.sea) o.fetch = 58 / o.ms; if (into(p.key, kind, start)) { o.wind = INTO.wind; o.windDir = INTO.dir; } return o;
}
