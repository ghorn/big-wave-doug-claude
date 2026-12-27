// Break definitions. Coordinates: +x shoreward, +y up, +z to a surfer's right when facing shore.
// dir +1 = right-hander (peels to +z), -1 = left. angle = peel angle in degrees (0 = closeout).
// scale = metres per section unit; a breaking face is about 0.5-0.6 units crest to trough.
// seaward = metres further out a wave of twice the usual size breaks: a guess from depth growing with height over each reef's slope.
// Only Pipeline's peel angle (35-40 deg) has a field source; the others are art direction. See docs/SOURCES.md.
// water.absorb and water.murk: light lost per metre to the water and to what floats in it. Assumed, chosen for the look of each place: no optical survey was used. bed: depth drawn until the seafloor has loaded. swash: foam where the water ends, 0 to 1 (assumed).
// surge: whitewater that runs on over a shallow bottom. hold: clock at which the broken shape stops changing and only shrinks. speed: m/s it settles to, about sqrt(g depth) for 7 to 10 m of water.
// last: seconds until it is gone. edge: from this z on, over 70 m, the bottom is too deep to keep it alive (Mavericks' sand channel). Sizes and times are assumed, speeds and edge read off the map.
// beach: the waterline as x = beach[0] + beach[1] z, read off the map, where it lies within reach of the broken wave. Broken waves shrink over the last 45 m before it, others over the last 18 m, so none stands on dry sand.
export const BREAKS = {
  teahupoo: {
    name: "Teahupo'o", place: 'Tahiti · left · coral slab', sec: ['teahupoo-a', 'teahupoo-b'],
    dir: -1, angle: 33, back: 0.55, peakWidth: 14, reach: 150, channel: 22, wrap: 0.0016, seaward: 12,
    scale: 12.5, period: 15, setSize: 4, setDepth: 0.22, jitter: 0.10, hollow: 0.55, wind: 4,
    chop: { knots: [4, 20], light: [0, 0.24, 0.12, 0.072], windy: [0, 0.45, 0.28, 0.14], face: 0.4 }, foamLife: 5.5, bed: 6.8, swash: 0.15,
    water: { deep: [0.002, 0.020, 0.044], scatter: [0.012, 0.150, 0.205], absorb: [0.42, 0.075, 0.055], murk: 0.02 },
    sky: { sunAz: 205, sunEl: 34, zenith: [0.10, 0.27, 0.62], horizon: [0.62, 0.78, 0.92], sun: [1.0, 0.93, 0.80], haze: 0.35, cloud: 0.42, land: 'tahiti' },
  },
  pipeline: {
    name: 'Pipeline', place: "O'ahu · left and right · limestone reef", sec: ['pipeline-a', 'pipeline-b'],
    dir: -1, angle: 38, back: 0.9, peakWidth: 10, reach: 165, channel: 20, wrap: 0.0004, seaward: 45,
    scale: 10.5, period: 14, setSize: 5, setDepth: 0.28, jitter: 0.14, hollow: 0.5, wind: 9,
    chop: { knots: [9, 20], light: [0, 0.28, 0.155, 0.09], windy: [0, 0.5, 0.32, 0.15], face: 0.55 }, boils: [[-2, -6, 2.6, 0.16], [5, -17, 2, 0.12]], foamLife: 6.5, bed: 3.4, swash: 0.8, beach: [100, -0.6],
    water: { deep: [0.003, 0.022, 0.040], scatter: [0.014, 0.145, 0.185], absorb: [0.46, 0.09, 0.07], murk: 0.06 },
    sky: { sunAz: 160, sunEl: 17, zenith: [0.12, 0.25, 0.50], horizon: [0.88, 0.70, 0.52], sun: [1.0, 0.78, 0.50], haze: 0.42, cloud: 0.38, land: 'oahu' },
  },
  mavericks: {
    name: 'Mavericks', place: 'California · right · deep reef', sec: ['mavericks-a', 'mavericks-b'],
    dir: 1, angle: 44, back: 0.8, peakWidth: 26, reach: 200, channel: 45, wrap: 0.0009, seaward: 60,
    scale: 24, period: 18, setSize: 3, setDepth: 0.25, jitter: 0.12, hollow: 0.4, wind: 6,
    surge: { hold: 8, speed: 8.5, last: 56, edge: 100 },
    chop: { knots: [6, 20], light: [0, 0.33, 0.15, 0.10], windy: [0, 0.62, 0.35, 0.16], face: 0.9 },
    shelf: { mark: 0.49, share: 0.25, windy: 2, height: [0.6, 1.8], width: [10, 15], skew: 0.3 }, boils: [[22, 7, 3.2, 0.25], [36, -14, 2.6, 0.2]], foamLife: 11, bed: 9, swash: 1,
    water: { deep: [0.006, 0.030, 0.036], scatter: [0.022, 0.135, 0.115], absorb: [0.55, 0.20, 0.22], murk: 0.22 },
    sky: { sunAz: 215, sunEl: 21, zenith: [0.16, 0.25, 0.37], horizon: [0.55, 0.61, 0.66], sun: [1.0, 0.86, 0.66], haze: 0.62, cloud: 0.50, land: 'pillar' },
  },
  nazare: {
    name: 'Nazaré', place: 'Portugal · left · canyon peak', sec: ['nazare-a', 'nazare-b'],
    // About 18 m crest to trough at 100%, 26 m at the top of the size slider: the largest wave ever measured there.
    // Usually ridden left, away from the cliff and lighthouse (+z here). The right is there too, but it closes out sooner.
    dir: -1, angle: 47, back: 0.7, peakWidth: 28, reach: 250, channel: 58, wrap: 0.0009, seaward: 90, wedge: 0.33, wedgeWidth: 150,
    scale: 29.5, period: 17, setSize: 3, setDepth: 0.25, jitter: 0.10, hollow: 0.35, wind: 10,
    surge: { hold: 8, speed: 10, last: 58, edge: 1e4 },
    chop: { knots: [2, 10], light: [0.5, 0.33, 0.15, 0.10], windy: [0.6, 0.62, 0.35, 0.16], face: 1 },
    shelf: { mark: 0.87, share: 0.5, windy: 1, height: [1, 2.5], width: [10, 25], skew: 0.8 }, foamLife: 14, bed: 15, swash: 1,
    water: { deep: [0.007, 0.036, 0.046], scatter: [0.026, 0.150, 0.135], absorb: [0.52, 0.17, 0.18], murk: 0.24 },
    sky: { sunAz: 200, sunEl: 26, zenith: [0.14, 0.27, 0.50], horizon: [0.60, 0.69, 0.76], sun: [1.0, 0.90, 0.74], haze: 0.5, cloud: 0.46, land: 'farol' },
  },
};
