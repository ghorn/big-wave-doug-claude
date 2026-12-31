// Break definitions. Coordinates: +x shoreward, +y up, +z to a surfer's right when facing shore.
// dir +1 = right-hander (peels to +z), -1 = left. angle = peel angle in degrees (0 = closeout).
// scale = metres per section unit; a breaking face is about 0.5-0.6 units crest to trough.
// seaward = metres further out a wave of twice the usual size breaks: a guess from depth growing with height over each reef's slope.
// Pipeline's peel angle (35-40 deg) has a field source, and Waimea's for its small waves (80 deg at 5 m); the others are art direction. See docs/SOURCES.md.
// water.absorb and water.murk: light lost per metre to the water and to what floats in it. Assumed, chosen for the look of each place: no optical survey was used. bed: depth drawn until the seafloor has loaded. swash: foam where the water ends, 0 to 1 (assumed).
// wrap: how fast the crest falls behind beside the reef, 1/m. lead: beside a deep channel it runs ahead instead: at most so many metres, 0.7 of them so far from the peak (Teahupo'o's pass; art direction, read off film).
// glass: 1 where the face is smooth, with fine lines drawn up it, 0 where it is rough, with streaks of foam. sky.sunAz: 0 is towards the shore, 90 to the right of it.
// curtain: the look of the thrown lip, read by the shaders of docs/SPIT.md.
// fringe: the torn edge of the lip, see src/fringe.js.
// pieces: 0 to 1, how uneven the white edge of a lip that crumbles is along the wave: a hand's breadth here, over a metre a few steps on. Foam on the water only, the wave itself is the same.
// surge: whitewater that runs on over a shallow bottom. hold: clock at which the broken shape stops changing and only shrinks. speed: m/s it settles to, about sqrt(g depth) for 7 to 10 m of water.
// last: seconds until it is gone. edge: from this z on, over 70 m, the bottom is too deep to keep it alive (Mavericks' sand channel). Sizes and times are assumed, speeds and edge read off the map.
// billows: the swelling lumps of a broken wave, see src/billows.js. size: how far the largest stand out, cell: how far apart they are, in wave units. roll: how high the water ahead of the landed lip is thrown up at once, as a share of the crest (assumed; at Pipeline white water stands at crest height within a second). life, run, keep, burst, foot, late, wide: how lively they are, see lively() there. Nazare's cell is read off film (docs/NAZARE.md), the others assumed, also size and the lively ones, chosen so that the roll keeps changing.
// gaps: how much of the old white water of a broken wave wears thin, in pieces some 20 to 60 m long, 0 to 1; only the picture (src/shaders.js, uGap). Where the lip falls in sections it is no even band.
// crowdNear: how far from the eye the heads of the splash (src/crowd.js) are gone and how far whole, in wave units, where that is closer than usual: at Pipeline the eye is 7 m from the landing, and without them the bare mesh of the splash stood there with sharp points and straight sides; at Teahupo'o 10 m, and half gone they were upright dashes in the sky. The third: how much more they are thrown to the sides, in sqrt(gL). Above 0 they are also drawn out less and end at the water. All assumed.
// plume: the bank of spray over a feathering crest, see src/plume.js. size: a multiplier for its height and thickness. dense: the closer, wind-torn bank of Mavericks.
// beach: the waterline as x = beach[0] + beach[1] z, its slope changing by beach[2] past z = 30, read off the map (at Pipeline its shape is within 2 m rms, and it lies 6 to 7 m up the sand from still water), where it lies within reach of the broken wave. Broken waves shrink over the last 45 m before it, others over the last 18 m, so none stands on dry sand.
// back: how the reef runs on the far side of the peak, against the riding side. 1: the lip runs that way too, as fast as the other. Above 1 slower, between 0 and 1 faster. Below 0 (a point): there the reef lies further out, so the wave has broken there before it reaches the peak, and white water runs one way only.
// farSide: how much sooner than on the riding side the reef ends there. A point ends at reach / (1 - 1.5 back). FAR_SIDE: the same in GLSL.
export const farSide = (back: number) => back < 0 ? 1 - 1.5 * back : 0.55 + 0.45 * back, FAR_SIDE = (b: string) => `(${b}<0.?1.-1.5*${b}:.55+.45*${b})`;
export const BREAKS: Record<string, Break> = {
  teahupoo: {
    name: "Teahupo'o", place: 'Tahiti · left · coral slab', sec: ['teahupoo-a', 'teahupoo-b'],
    dir: -1, angle: 33, back: 0.55, peakWidth: 14, reach: 150, channel: 22, trail: 5, wrap: 0.0016, lead: [75, 150], seaward: 12,
    crowd: [1.6, 1.1, 0.6, 0, 0.7, 0.45, 0.5], crowdNear: [0.06, 0.3, 0.6], billows: { size: 0.09, cell: 0.32, roll: 0.9 }, scale: 12.5, period: 15, setSize: 4, setDepth: 0.22, jitter: 0.10, hollow: 0.55, wind: 4,
    chop: { knots: [4, 20], light: [0, 0.24, 0.12, 0.072], windy: [0, 0.45, 0.28, 0.14], face: 0.4 }, leak: 0.0045, foamLife: 11, bed: 6.8, swash: 0.15, fringe: [0.10, 1.3, 0.55], glass: 1, curtain: 0.6, burst: 0.9,
    water: { deep: [0.002, 0.020, 0.032], scatter: [0.005, 0.082, 0.100], absorb: [0.42, 0.065, 0.060], murk: 0.02 },
    sky: { sunAz: 352, sunEl: 44, zenith: [0.045, 0.15, 0.42], horizon: [0.18, 0.33, 0.60], sun: [1.0, 0.95, 0.86], haze: 0.15, cloud: 0.4, land: 'tahiti' }, // where the sun stands at five past ten, solar time, in the middle of May: over the land, on the face
  },
  pipeline: {
    name: 'Pipeline', place: "O'ahu · left and right · limestone reef", sec: ['pipeline-a', 'pipeline-b'],
    dir: -1, angle: 38, back: 0.9, peakWidth: 10, reach: 165, channel: 20, wrap: 0.0004, seaward: 45,
    billows: { size: 0.15, cell: 0.3, roll: 0.85, late: 0.8 }, scale: 10.5, period: 14, setSize: 5, setDepth: 0.28, jitter: 0.14, hollow: 0.5, wind: 9,
    chop: { knots: [9, 20], light: [0, 0.28, 0.155, 0.09], windy: [0, 0.5, 0.32, 0.15], face: 0.55 }, boils: [[5, -10, 2.6, 0.16], [-1, -16, 2, 0.12]], foamLife: 14, lies: 1, bed: 4.3, swash: 0.8, beach: [140, -0.6, 0.37], curtain: 1, veil: 1, spikes: 1, crowd: [1.12, 1.6, 0.65, 0, 0.75, 1, 0.5], crowdNear: [0.06, 0.3, 0.6], fringe: [0.12, 1.5, 0.7], // see docs/SPIT.md
    water: { deep: [0.003, 0.022, 0.040], scatter: [0.014, 0.145, 0.185], absorb: [0.46, 0.09, 0.07], murk: 0.06 },
    sky: { sunAz: 106, sunEl: 17, zenith: [0.050, 0.155, 0.42], horizon: [0.235, 0.375, 0.58], sun: [1.0, 0.86, 0.65], haze: 0.16, cloud: 0.34, dim: [0.72, 0.75, 0.80], land: 'oahu' }, // ten to four, solar time, in late December: the sun stands in the south-west, along the beach, 17 degrees high. In winter it never stands out at sea here
  },
  mavericks: {
    name: 'Mavericks', place: 'California · right · deep reef', sec: ['mavericks-a', 'mavericks-b'],
    dir: 1, angle: 44, back: 0.8, peakWidth: 16, reach: 200, channel: 45, wrap: 0.0009, seaward: 60, most: 65, // most: only for the slider at its end. A slower wave would stand longer than the renderer has layers for
    crowd: [1.35, 0.9, 0.5, 0, 0.8, 0, 0.35], billows: { size: 0.14, cell: 0.32, life: 0.9, run: 0.36, keep: 1, burst: 0.2, foot: 0.04, roll: 0.9, late: 0.8, wide: 1 }, scale: 24, period: 18, setSize: 3, setDepth: 0.25, jitter: 0.12, hollow: 0.4, wind: 6, veil: 0.85, plume: { size: 0.6, dense: 1 },
    surge: { hold: 6, speed: 8.5, last: 44, edge: 100 }, // hold and last: slower sooner and lower sooner than elsewhere, as the shelf behind the ledge is only 6 to 9 m deep (docs/FLOOR.md)
    ledge: [0.38, -3.8, 0.6], slab: { foam: 0.05, torn: 0.4, streaks: 0.42, dark: 0.3 }, // see src/slab.js; fitted to film, see docs/KINDS.md
    chop: { knots: [6, 20], light: [0, 0.33, 0.15, 0.10], windy: [0, 0.62, 0.35, 0.16], face: 1.05 },
    shelf: { mark: 1.11, share: 0.25, windy: 2, height: [0.6, 1.8], width: [10, 15], skew: 0.3 }, boils: [[22, 7, 3.2, 0.25], [36, -14, 2.6, 0.2]], foamLife: 16 /* inferred: the same share of the 18 s between two waves as at Jaws, where it is measured */, bed: 9, swash: 1, leak: 0.06, fringe: [0.15, 0.7, 0.5],
    water: { deep: [0.039, 0.056, 0.044], scatter: [0.040, 0.095, 0.048], absorb: [0.55, 0.20, 0.22], murk: 0.22 },
    sky: { sunAz: 215, sunEl: 21, zenith: [0.195, 0.235, 0.30], horizon: [0.225, 0.27, 0.345], sun: [0.92, 0.92, 0.92], haze: 0.8, cloud: 0.72, dim: [0.52,0.56,0.61], land: 'pillar' },
  },
  nazare: {
    name: 'Nazaré', place: 'Portugal · left · canyon peak', sec: ['nazare-a', 'nazare-b'],
    // About 18 m crest to trough at 100%, 26 m at the top of the size slider: the largest wave ever measured there.
    // Usually ridden left, away from the cliff and lighthouse (+z here). The right is there too, but it closes out sooner.
    dir: -1, angle: 47, back: 0.7, peakWidth: 40, fall: 1, reach: 250, channel: 58, wrap: 0.0009, seaward: 90, wedge: 0.33, wedgeWidth: 150, feathers: true, // feathers: the crest smokes for seconds, the lip comes down torn, and old foam covers all behind it
    plume: { size: 1 }, spikes: 1, crowd: [1.3, 0.6, 0.5, 0, 0.6, 0.5, 1], crowdNear: [0.12, 0.35, 0.6], billows: { size: 0.2, cell: 0.36, life: 0.6, run: 0.45, keep: 1, burst: 0.3, foot: 0.06 }, scale: 29.5, period: 17, setSize: 3, setDepth: 0.25, jitter: 0.10, hollow: 0.35, wind: 7,
    surge: { hold: 8, speed: 10, last: 58, edge: 1e4 },
    chop: { knots: [2, 10], light: [0.5, 0.33, 0.15, 0.10], windy: [0.6, 0.62, 0.35, 0.16], face: 1, calm: 0.75, fine: 3 },
    shelf: { mark: 0.6, share: 0.5, windy: 1, height: [1, 2.5], width: [10, 25], skew: 0.8 }, fine: [150, 166] /* the foot of the broken wall: with only every second column of the mesh its lumps were panes with straight edges */, foamLife: 22, bed: 15, swash: 1, fringe: [0.12, 1, 0.7], leak: 0.15, // the lip falls in pieces and shuts little in: docs/SPIT.md
    water: { deep: [0.007, 0.036, 0.046], scatter: [0.009, 0.055, 0.064], absorb: [0.52, 0.17, 0.18], murk: 0.24 },
    sky: { sunAz: 100, sunEl: 25, zenith: [0.06, 0.125, 0.225], horizon: [0.25, 0.315, 0.365], sun: [1.0, 0.90, 0.74], haze: 0.5, cloud: 0.46, dim: [0.42, 0.45, 0.51], land: 'farol' },
  },
  jaws: { // Pe'ahi. The ground: docs/JAWS.md. The wave: docs/JAWS-WAVE.md
    name: 'Jaws', place: "Pe'ahi, Maui \u00b7 right and left \u00b7 deep reef", early: true, curtain: 0.7, sec: ['jaws-a', 'jaws-b'],
    // Right and left from one top. back: the left falls away at 58 degrees, as the 12, 15 and 18 m lines do on that side (57 to 61). reach: 200 yards to the end of the right (Maui Now, 13 October 2012), where those lines turn a corner. seaward: depth for depth down the ridge, where 30 m lie 300 m further out
    dir: 1, angle: 44, back: 1.7, peakWidth: 24, reach: 183, channel: 40, wrap: 0.0010, seaward: 300,
    crowd: [1.2, 0.9, 0.5, 0, 0.8], crowdEnd: 1.25, billows: { size: 0.14, cell: 0.32, life: 0.9, run: 0.36, keep: 1, burst: 0.2, foot: 0.04, roll: 0.9, late: 0.8 }, scale: 25, period: 17, setSize: 4, setDepth: 0.25, jitter: 0.11, hollow: 0.5, wind: 8, veil: 0.85, plume: { size: 0.6, dense: 1 },
    surge: { hold: 8, speed: 9, last: 50, edge: 1e4 },
    chop: { knots: [6, 20], light: [0, 0.33, 0.15, 0.10], windy: [0, 0.62, 0.35, 0.16], face: 1.05 }, foamLife: 15 /* about a fifth of the white is left when the next wave comes, 13 to 17 s later: Sentinel-2, 12 December 2019, 26 January 2020, 10 November 2025 */, bed: 13, swash: 1, beach: [700, 0, 0], onward: 98, leak: 0.02, fringe: [0.15, 0.7, 0.5],
    water: { deep: [0.002, 0.020, 0.036], scatter: [0.008, 0.095, 0.120], absorb: [0.43, 0.075, 0.065], murk: 0.04 },
    sky: { sunAz: 347, sunEl: 34, zenith: [0.050, 0.155, 0.42], horizon: [0.22, 0.36, 0.58], sun: [1.0, 0.92, 0.78], haze: 0.18, cloud: 0.38, land: 'maui' }, // half past nine in the morning, solar time, in the middle of January: over the cliff, on the face
  },
  waimea: { // The ground: docs/WAIMEA.md. The wave: docs/WAIMEA-WAVE.md
    name: 'Waimea Bay', place: "O'ahu \u00b7 right \u00b7 off the point", early: true, fall: 1, curtain: 0.7, sec: ['waimea-a', 'waimea-b'],
    dir: 1, angle: 45, back: 0.8, peakWidth: 16, reach: 125, channel: 40, wrap: 0.0006, seaward: 90, // reach: the reef ends 125 m from the peak, and beside it lie 15 m of water over sand
    crowd: [1.35, 0.8, 0.5, 0, 0.95], billows: { size: 0.14, cell: 0.32, life: 0.9, run: 0.36, keep: 1, burst: 0.2, foot: 0.04, roll: 0.9, late: 0.8 }, scale: 21, period: 16, setSize: 4, setDepth: 0.25, jitter: 0.12, hollow: 0.3, wind: 8, veil: 0.8, plume: { size: 0.5, dense: 1 },
    surge: { hold: 8, speed: 9, last: 45, edge: 110 },
    chop: { knots: [8, 20], light: [0, 0.32, 0.16, 0.10], windy: [0, 0.58, 0.34, 0.16], face: 0.95 }, foamLife: 14 /* inferred: the same share of the 16 s between two waves as at Jaws, where it is measured */, bed: 11, swash: 1, beach: [493, 2.8, -2.85], onward: 48, leak: 0.02, fringe: [0.15, 0.7, 0.5],
    water: { deep: [0.002, 0.020, 0.037], scatter: [0.010, 0.110, 0.140], absorb: [0.44, 0.080, 0.067], murk: 0.05 },
    sky: { sunAz: 11, sunEl: 34, zenith: [0.050, 0.155, 0.42], horizon: [0.22, 0.36, 0.58], sun: [1.0, 0.92, 0.78], haze: 0.17, cloud: 0.36, land: 'oahu' }, // half past nine in the morning, solar time, in the middle of January: over the valley, on the face
  },
  sunset: { // Sunset Beach: a wide peak off the point, a long wall along the reef, an inside bowl, and the channel. The ground, the reef line and what is chosen: docs/SUNSET.md
    name: 'Sunset Beach', place: "O'ahu \u00b7 right \u00b7 long wall over reef", early: true, sec: ['sunset-a', 'sunset-b'],
    dir: 1, angle: 55, back: -0.44, peakWidth: 18, reach: 320, channel: 45, wrap: 0.0004, seaward: 150, // with a swell from 336 the 5, 5.5 and 6 m lines of the survey run at 52, 49 and 47 degrees for some 320 m, then the sand channel. Walker, Palmer and Kukea (1972, table 1) measured a peel angle of 65 on a wave of 4.6 m here, and 40 on one of 5.5 m that nobody rode; 55 lies between the survey and the ridden one. back: beyond the peak they lie further out, half a metre for every metre. seaward: depth for depth, 8 m of water lie 70 m further out than 5.5
    gaps: 0.9, spikes: 1, crowd: [1, 1.2, 0.9, 0, 0.35, 0.1, 0.45], billows: { size: 0.15, cell: 0.33, life: 0.6, run: 0.4, keep: 1, burst: 0.1, foot: 0.04, roll: 0.75, late: 0.8, crest: 4 }, scale: 8.6, period: 15, setSize: 4, setDepth: 0.22, jitter: 0.13, hollow: 0.2, wind: 8, veil: 0.7, leak: 0.03, curtain: 0.7,
    surge: { hold: 8, speed: 7, last: 32, edge: 1e4 },
    chop: { knots: [7, 20], light: [0, 0.24, 0.13, 0.08], windy: [0, 0.48, 0.3, 0.15], face: 0.6 }, most: 60, foamLife: 12, bed: 5.6, swash: 0.9, beach: [430, 1.05, 0], fringe: [0.13, 1.1, 0.7],
    water: { deep: [0.002, 0.021, 0.038], scatter: [0.011, 0.122, 0.155], absorb: [0.45, 0.085, 0.068], murk: 0.05 },
    sky: { sunAz: 73, sunEl: 29, zenith: [0.055, 0.155, 0.38], horizon: [0.25, 0.37, 0.53], sun: [1.0, 0.93, 0.80], haze: 0.26, cloud: 0.34, land: 'pillar' }, // three in the afternoon, solar time, in the middle of January: the sun at 229 from true north, off the end of the wave, on the face
  },
  wedge: { // The Wedge: a peak where the swell meets its own echo from the jetty, short and close to the sand. The ground: docs/WEDGE.md. The lip is its own, solved over its own slope with the backwash in front: docs/WEDGE-WAVE.md. Lengths are chosen
    name: 'The Wedge', place: 'California \u00b7 left \u00b7 beside the jetty', early: true, sec: ['wedge-a', 'wedge-b'],
    dir: -1, angle: 36, back: 0.2, peakWidth: 8, reach: 110, channel: 18, wrap: 0.0006, seaward: 70, ledge: [0.38, -3.8, -0.3], wedge: 0.27, wedgeWidth: 25, jetty: [142, -0.458, 0.3], arm: { height: 0.12, from: 31, speed: 6.9, wide: 16, grow: 30, fade: [80, 135], sea: [-45, -10], sand: [45, 64], deep: 4 }, // ledge: the tall corner. It runs left 1.36 m for every metre the wave comes in, so it is where the wave breaks, and the crest left of it is 0.4 as high. wedge: right of the peak 0.73. arm: the side wave. All read off our runs: docs/WEDGE-WAVE.md
    crowd: [1.1, 0.8, 0.5, 0, 0.6], billows: { size: 0.15, cell: 0.3, roll: 1 }, curtain: 0.8 /* thick with sand and air: without it the lip was clear glass with white ribbons */, scale: 10.3, period: 16, setSize: 4, setDepth: 0.28, jitter: 0.14, hollow: 0.5, wind: 4, leak: 0.02, // leak: judgement, as at Jaws and Waimea: sand and air have torn holes in its lip. As a whole curtain it blew as hard as Pipeline: docs/WEDGE-WAVE.md
    chop: { knots: [6, 18], light: [0, 0.18, 0.11, 0.07], windy: [0, 0.4, 0.26, 0.13], face: 0.6 }, foamLife: 9, lies: 1, bed: 4.5, swash: 1, beach: [64, 0, 0], fringe: [0.12, 1.2, 0.7],
    water: { deep: [0.010, 0.036, 0.040], scatter: [0.022, 0.100, 0.088], absorb: [0.48, 0.11, 0.13], murk: 0.16 },
    sky: { sunAz: 101, sunEl: 51, zenith: [0.055, 0.155, 0.38], horizon: [0.24, 0.36, 0.54], sun: [1.0, 0.95, 0.86], haze: 0.28, cloud: 0.25, land: 'pillar' }, // half past nine in the morning, solar time, in the middle of August: over the jetty
  },
  steamer: { // Steamer Lane, the long right along the cliff. What has a source and what is chosen: docs/STEAMER.md
    name: 'Steamer Lane', place: 'California · right · soft point', sec: ['steamer-a', 'steamer-b'],
    dir: 1, angle: 54, back: -0.45, peakWidth: 12, reach: 300, channel: 40, wrap: 0.0004, seaward: 120, most: 59, easy: true, spill: 0.9, // back: past the peak the 3 m line of the map runs on seaward along the point, 180 m, then the water is deep. most: degrees, the largest peel angle: flatter still, and a wave of the slider's shortest period would break on while twenty more come in. easy: a soft wave: how rides start on it, and on which board, see EASY where the game looks for starts // reef line and angle: the 3 m line of the USGS map, 54 degrees for the first 180 m and 32 further in, within 11 m; seaward: depth for depth on that slope, 1 in 45
    crowd: 0 as unknown as number[] /* no thrown heads: so low a wave throws few, and those lay on the smooth white like stones */, billows: { size: 0.17, cell: 0.42, life: 0.6, run: 0.5, keep: 1, burst: -0.7, foot: 0.03 }, scale: 4.4, period: 14, setSize: 5, setDepth: 0.22, jitter: 0.12, hollow: 0.2, wind: 4,
    surge: { hold: 8, speed: 4.4, last: 20, edge: 1e4 },
    chop: { knots: [4, 18], light: [0, 0.10, 0.06, 0.04], windy: [0.1, 0.26, 0.18, 0.10], face: 0.5 }, foamLife: 8, bed: 3.1, swash: 0.6, beach: [150, 0.75, 0.95], fringe: [0.12, 0.9, 0.7],
    water: { deep: [0.013, 0.039, 0.039], scatter: [0.020, 0.080, 0.060], absorb: [0.48, 0.12, 0.17], murk: 0.16 },
    sky: { sunAz: 176, sunEl: 35, zenith: [0.060, 0.155, 0.36], horizon: [0.24, 0.36, 0.52], sun: [1.0, 0.92, 0.78], haze: 0.3, cloud: 0.3, land: 'pillar' }, // about ten in the morning, solar time, at the end of October
  },
  rincon: { // Rincon Point, the long right over cobble. What has a source and what is chosen: docs/RINCON.md
    name: 'Rincon', place: 'California · right · cobble point', sec: ['rincon-a', 'rincon-b'], early: true, level: 'Intermediate', // level: the word on its card, in place of the one that easy gives
    dir: 1, angle: 45, back: -0.28, peakWidth: 12, reach: 300, channel: 40, wrap: 0.0004, seaward: 90, most: 57, easy: true, spill: 0.6, // reef line and angle: the 3.3 m line of the USGS map, 45 degrees within some 15 m for the first 250 m from the creek, then 60 into the cove
    crowd: [1.1, 1.2, 0.8, 0.5, 0.15, 0, 0.3], billows: { size: 0.17, cell: 0.32, life: 0.65, run: 0.5, keep: 1, burst: -0.5, foot: 0.03 }, scale: 6, period: 15, setSize: 5, setDepth: 0.22, jitter: 0.12, hollow: 0.3, wind: 4, leak: 0.03, // leak: an estimate, as at Sunset. Its lip falls in pieces with gaps between them. With the usual value, that of a whole curtain, it blew three times a wave like Pipeline, up to 15 m/s: docs/RINCON.md
    surge: { hold: 8, speed: 4.6, last: 20, edge: 1e4 },
    chop: { knots: [4, 18], light: [0, 0.10, 0.06, 0.04], windy: [0.1, 0.26, 0.18, 0.10], face: 0.5 }, foamLife: 9, bed: 3, swash: 0.7, beach: [138, 0.45, 0.9], fringe: [0.12, 0.9, 0.7], pieces: 1,
    water: { deep: [0.0185, 0.0295, 0.0305], scatter: [0.031, 0.048, 0.0455], absorb: [0.44, 0.16, 0.20], murk: 0.22 }, // dark grey-green without a glow, as in photographs of Little Rincon, the next point down the coast: by eye
    sky: { sunAz: 123, sunEl: 30, zenith: [0.060, 0.155, 0.37], horizon: [0.27, 0.37, 0.50], sun: [1.0, 0.92, 0.78], haze: 0.24, cloud: 0.12, land: 'pillar' }, // ten in the morning, solar time, in late November
  },
  ditch: { // Doug's Ditch: a wave pulled along a straight canal by a machine. One section, one height, one speed, no end: every slice is the same but later. See docs/DITCH.md
    name: "Doug's Ditch", place: 'Salt flats, nowhere near the sea', sec: ['pipeline-a', 'pipeline-b'], early: true, made: true, set: { sets: 0, rough: 0, lull: 0 }, // made: no survey of the ground, no hills; the bottom is level and as deep for its size at every size
    dir: 1, angle: 45, back: 1, peakWidth: 1, reach: 9000, channel: 40, wrap: 0, seaward: 0,
    crowd: 0 as unknown as number[], billows: { size: 0.1, cell: 0.3, roll: 0.8 }, scale: 4, period: 900, setSize: 3, setDepth: 0, jitter: 0, hollow: 0.5, wind: 0,
    chop: { knots: [6, 20], light: [0, 0, 0, 0], windy: [0, 0, 0, 0], face: 0 }, foamLife: 9, bed: 4, swash: 0, fringe: [0.12, 0.9, 0.7], glass: 1,
    water: { deep: [0.004, 0.050, 0.062], scatter: [0.014, 0.095, 0.105], absorb: [0.30, 0.040, 0.036], murk: 0 },
    sky: { sunAz: 330, sunEl: 40, zenith: [0.030, 0.115, 0.38], horizon: [0.25, 0.36, 0.55], sun: [1.0, 0.94, 0.82], haze: 0.15, cloud: -0.4, land: '' }, // cloud below 0: no heaped ones at all, and fewer of the thin streaks
  },
};
// The breaks people may choose. early: offered as an early look, and marked so. hidden: not offered yet; a link with ?break=<key> opens it all the same.
export const listed = (asked?: string | null) => Object.fromEntries(Object.entries(BREAKS).filter(([k, b]) => !b.hidden || k === asked));
// The comments at the top say what each of them means; those with a question mark are left out where a place has no need of them
export interface Water { deep: number[]; scatter: number[]; absorb: number[]; murk: number }
export interface Sky { sunAz: number; sunEl: number; zenith: number[]; horizon: number[]; sun: number[]; haze: number; cloud: number; dim?: number[]; land: string }
export interface Billows { size: number; cell: number; roll?: number; life?: number; run?: number; keep?: number; burst?: number; foot?: number; late?: number; wide?: number; crest?: number }
export interface Surge { hold: number; speed: number; last: number; edge: number }
export interface Shelf { mark: number; share: number; windy: number; height: number[]; width: number[]; skew: number }
export interface Chop { knots: number[]; light: number[]; windy: number[]; face: number; calm?: number; fine?: number }
export interface Side { height: number; from: number; speed: number; wide: number; grow: number; fade: number[]; sea: [number, number]; sand: [number, number]; deep: number }
export interface Break {
  name: string; place: string; sec: string[]; dir: number; angle: number; back: number; peakWidth: number; reach: number; channel: number; most?: number; easy?: boolean; spill?: number; hidden?: boolean; made?: boolean; set?: Record<string, number>; trail?: number; wrap: number; lead?: number[]; seaward: number;
  billows: Billows; scale: number; period: number; setSize: number; setDepth: number; jitter: number; hollow: number; wind: number; wedge?: number; wedgeWidth?: number; feathers?: boolean; jetty?: [number, number, number]; arm?: Side; surge?: Surge; ledge?: number[]; slab?: { foam: number; torn: number; streaks: number; dark: number };
  chop: Chop; shelf?: Shelf; boils?: number[][]; plume?: { size: number; dense?: number }; crowd?: number[]; gaps?: number; pieces?: number; crowdEnd?: number; crowdNear?: number[]; leak?: number; foamLife: number; lies?: number; bed: number; swash: number; beach?: number[]; onward?: number; fine?: number[]; early?: boolean; level?: string; fringe: number[]; glass?: number; curtain?: number; veil?: number; fall?: number; spikes?: number; burst?: number;
  water: Water; sky: Sky;
}
