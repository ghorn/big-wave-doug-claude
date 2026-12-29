// Open water: places with no breaking wave. Each is data only, read by src/sea.js; docs/SEA.md says what every number does and how to add a place.
// +x is where the first swell goes. wind: m/s at 10 m. windDir: where the air goes, in degrees from the swell's own heading (0 with it, 180 against it). fetch: km of water the wind has blown over.
// swell: up to three trains, h significant height in m, T period in s, dir where it goes in degrees. current: the water's own speed along x and z, m/s; a stream against the waves shortens and steepens them.
// ranges, if given, replaces a slider's limits: { fetch: [1, 8] }. sky and water as in src/breaks.js.
export const OPEN = {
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
};
