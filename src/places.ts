// Open water: places with no breaking wave. Each is data only, read by src/sea.js; docs/SEA.md says what every number does and how to add a place.
// +x is where the first swell goes. wind: m/s at 10 m. windDir: where the air goes, in degrees from the swell's own heading (0 with it, 180 against it). fetch: km of water the wind has blown over.
// swell: up to three trains, h significant height in m, T period in s, dir where it goes in degrees. current: the water's own speed along x and z, m/s; a stream against the waves shortens and steepens them.
// ranges, if given, replaces a slider's limits: { fetch: [1, 8] }. sky and water as in src/breaks.js.
export const OPEN: Record<string, OpenPlace> = {
  open: {
    name: 'Open ocean', place: 'Far from land · rolling swell and wind sea',
    wind: 7.5, windDir: 25, gust: 1, fetch: 40, swell: [{ h: 0.9, T: 10, dir: 0 }], current: [0, 0], bed: 300,
    water: { deep: [0.0020, 0.012, 0.028], scatter: [0.008, 0.080, 0.110], absorb: [0.42, 0.085, 0.060], murk: 0.04 },
    sky: { sunAz: 138, sunEl: 34, zenith: [0.060, 0.175, 0.460], horizon: [0.62, 0.74, 0.86], sun: [1.0, 0.93, 0.82], haze: 0.34, cloud: 0.26, land: '' },
  },
  // A sheltered lagoon: the wind has only a few kilometres to raise a sea, no swell comes in, and pale sand under a few metres of clear water lights it from below. The colours are chosen, not measured.
  flat: {
    name: 'Flat lagoon', place: 'Sheltered · small chop, no swell',
    wind: 8, windDir: 25, gust: 0.8, fetch: 7, swell: [{ h: 0.1, T: 7, dir: 0 }], current: [0, 0], bed: 300,
    water: { deep: [0.004, 0.075, 0.090], scatter: [0.016, 0.170, 0.175], absorb: [0.40, 0.070, 0.055], murk: 0.04 },
    sky: { sunAz: 138, sunEl: 42, zenith: [0.070, 0.200, 0.500], horizon: [0.66, 0.78, 0.88], sun: [1.0, 0.95, 0.86], haze: 0.28, cloud: 0.18, land: '' },
  },
  // Behind a surf boat, on a lake in the evening: hardly any wind, no swell. wake: the boat's wave is part of this sea (src/wake.js, docs/WAKE.md); side 1 is starboard, load is the boat's weight over 4600 kg, heading in radians from x. Colours chosen.
  boat: {
    name: 'Behind the boat', place: 'On a lake', wake: { side: 1, load: 1.2, heading: 0, sizes: [{ key: 'small', name: 'Small', load: 0.85 }, { key: 'medium', name: 'Medium', load: 1 }, { key: 'big', name: 'Big', load: 1.2, note: 'Suggested', best: true }] }, // sizes: for the menu; the setting is `load`; note: said under the name
    wind: 1.2, windDir: 25, gust: 0.8, fetch: 2, swell: [], current: [0, 0], bed: 300,
    water: { deep: [0.003, 0.026, 0.030], scatter: [0.012, 0.085, 0.075], absorb: [0.50, 0.11, 0.12], murk: 0.05 },
    sky: { sunAz: 62, sunEl: 17, zenith: [0.070, 0.170, 0.420], horizon: [0.78, 0.74, 0.72], sun: [1.0, 0.90, 0.74], haze: 0.36, cloud: 0.16, land: '' },
  },
};
import type { Sky, Water } from './breaks.js';
// A train of swell, and a place of open water
export interface Train { h: number; T: number; dir: number }
export interface OpenPlace { name: string; place: string; wind: number; windDir: number; gust: number; fetch: number; swell: Train[]; current: number[]; bed: number; water: Water; sky: Sky; ranges?: Record<string, number[]>; setSize?: undefined; hidden?: boolean; wake?: { side?: number; load?: number; heading?: number; sizes?: Load[] } }
// How heavy the boat is, which is how big its wave: for the menu
export interface Load { key: string; name: string; load: number; note?: string; best?: boolean }
