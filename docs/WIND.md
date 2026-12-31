# Wind

`src/wind.js` gives the air velocity anywhere, for a wing, a sail, spray and the sea surface. It is a pure function: no state, same question, same answer. The wind streaks and the debug views in the demo show it: see [Debug views](DEBUG.md).

```js
import { makeWind, windFor, typical } from './src/wind.js';
const wind = windFor(engine.field);                          // the old slider: knots of offshore wind
const trades = makeWind(typical('pipeline', 'trades'), engine.field);   // or { speed: 8, dir: 122, gust: 1.5 }
wind(x, y, z, t, out);                                       // out[0..2] = u, v, w in m/s: shoreward, up, right facing shore
wind.surface                                                 // steady 10 m wind for chop and spray: u, w, knots, dir, ustar
```

Make a new one after `setBreak()` or `field.set()`: the old one throws, and so do settings that are not numbers. Keep and reuse `out`. Under the water the answer means nothing: ask `contact()` first. `field.set()` also accepts `windDir`, `gust`, `windSeed`. Pass no field for open air with no wave.

| Setting | Meaning |
|---|---|
| `speed` | mean at 10 m above the sea, m/s. Slider knots x 0.514 |
| `dir` | where the air goes: 0 onshore, 90 toward +z, **180 offshore (default)**, 270 toward -z. From a weather report: `dirFromCompass(from, 'pipeline')` |
| `gust` | 1 = open sea, 0 = steady. Default 2 for offshore and 1 for onshore, smooth between |

## What it does

- **Height.** Log profile over a sea whose roughness follows the wind (Charnock). At 10 m/s: 5.9 at 0.1 m, 8.6 at 2 m, 11.5 at 50 m.
- **Gusts.** 34 waves of air, 5 to 1500 m long, carried downwind at the 10 m speed. A big patch takes a minute or more to pass. Near the water, large eddies fade and small ones remain.
- **The wind picks up and dies down.** 12 slower waves of air, 3 to 60 minutes long, are added by `windFor()` (`slow: 0` leaves them out; `makeWind()` has them only if asked). The water shows the same gusts: [Open water](SEA.md).
- **Open water.** With an `OpenSea` as the field, the air follows the waves near the surface and there is no shelter or tube.
- **The wave moves the air, even with no wind.** What counts is wind minus wave speed. Waves here travel at 8 to 19 m/s, so an ordinary onshore wind is still slower than the wave and the face still meets air head-on. Air climbs the face, runs back over the crest, and is slow at the foot. Wind that keeps pace with the wave is hardly bent.
- **Shelter.** Past a steep or breaking crest the air lets go and travels with the wave for up to six crest heights, with extra turbulence. With offshore wind that is behind the wave; with onshore wind faster than the wave it is in front, over the face and trough.
- **In the tube** the air moves with the tube, down the line. This follows from volume if the tube keeps its shape. Once the lip has landed the tube shrinks, and the air is driven out of its open ends at the speed the lost volume asks for, up to 45 m/s: a rider in the opening feels the [spit](SPIT.md).
- **At the water** the air takes on the water's own motion, so nothing flows through and there is no slip.

Air along the wave, m/s, as the face goes vertical, no gusts, two peak-widths down the line (u: minus is offshore):

| | Crest speed | Calm: 2 m over crest | Calm: strongest updraught 2 m off the water | 5 m/s offshore: 2 m over crest | 5 m/s onshore: 2 m over crest |
|---|---|---|---|---|---|
| Teahupo'o | 11 | -3.2 | 8 | -9.8 | 3.4 |
| Pipeline | 11 | -3.0 | 6 | -9.3 | 3.3 |
| Mavericks | 17 | -4.7 | 11 | -11.4 | 2.0 |
| Nazaré | 19 | -4.6 | 11 | -11.4 | 2.3 |

## Tested, on the present atlas (`node --test tests/wind.test.mjs`)

- Mean at 10 m within 2%; spread within 10% of the ISO sea value; average 3 s gust in 10 minutes within 0.06 of the ISO factor. Up-and-down spread is half the along-wind spread, sideways 0.8.
- Flow through the surface, 2 cm off exposed water. Until the lip lands: 95% of points under 0.3 m/s, 99% under 0.8. After: 95% under 0.9. Single points in the closing tube reach 20 m/s.
- No jumps in x, y, z or t: 400,000 half-metre paths on this atlas, each searched down to its steepest step, and before that some on one baked with changed shapes. Three things once made one path in 14,000 jump, by up to 15 m/s: lumps of whitewater that stood out further than the nearest water was looked for, water that changed speed in a step at each stored moment of a section, and lumps on the face read in a copy that was not there. Change is still fast near thin water: up to 16 m/s in 5 cm, above 3 m/s in under 0.1% of steps.
- Against exact 2D flow of still air pushed by the same wave (`node tests/wind-exact.mjs`), from the crest forward: typical error 14 to 16% while the swell is smooth, 19 to 33% as it steepens, 39 to 61% from vertical to landing. **Just over the lip the updraught is then about twice too strong**: 8 for 4 m/s at Nazaré, 4.5 for 2.1 at Mavericks. Flow over a hill of known shape matches. At Mavericks the error is already 26% early on: the wave grows as it stands up on its ledge, wind.js lifts the air with it, and leaves out the sideways part of that growth. The Mavericks row of the table above is from before that ledge.
- Divergence, typical point: 1% of the velocity gradient in open air, 4 to 8% within 0.15 wave units of the water. A few outliers dominate the RMS, 5 to 36% and 13 to 61% depending on the sample. Gusts alone have none.
- Cost, JavaScript, busy 2.1 GHz Xeon: 0.9 µs with no wave, 4 to 6 µs above a wave, **17 to 23 µs right by the water**, 15 µs far out at Nazaré (finding the wave is the cost). `contact()` takes 3 to 4. First use of a break builds two tables: 60 to 360 ms and 2.7 MB; after that a new wind costs 1 ms. Not timed on a phone.

**Not tested against any measurement:** speeds over an actual breaking wave. The crest speed-up is small-slope theory with a thin-wing correction, used well past its proper range; shelter size and strength are judgement, guided by the papers below.

**Left out:** pressure on the water and wave growth, stability and thermals, cliffs and headlands, wakes of riders, the pull of the spit on the air around it, shear stress (gusts up and along are uncorrelated), and any speed limit: settings beyond the sliders can give hundreds of m/s.

## Typical wind (`TYPICAL`, `SHOREWARD`)

Shoreward bearings (Teahupo'o 47, Pipeline 112.35, Mavericks 90.3, Nazaré 100) come from the axes of the seafloor survey. Published best-wind directions, good to about 20 degrees, agree: 45 and 125 at the first two. Speeds marked * are my judgement. All pages were read except where marked excerpt.

| Break | Winds | Source |
|---|---|---|
| Pipeline | clean SE 8 kt*; trades ENE 16 kt, side-offshore | "Moderate to breezy ENE wind 14-18kts"; "Side-offshore wind" ([WSL](https://worldsurfleague.com/posts/369668/surfline-forecast-volcom-pipe-pro)); "offshore winds from the southeast" ([Surf-Forecast](https://www.surf-forecast.com/breaks/Pipeline_1)) |
| Teahupo'o | morning NE 5 kt*; trades ESE 12 kt; maraamu SSE 22 kt* | "ESE-SE trades 9-12kts", side-offshore ([WSL](https://worldsurfleague.com/posts/519696/surfline-tahiti-dawn-patrol)); "SE trade winds still creating clean conditions" ([WSL](https://www.worldsurfleague.com/posts/266359/what-makes-teahupoo-tick)); maraamu "blows from the south to southeast", May to October ([travel blog](https://farandawayadventures.com/?p=153704)) |
| Mavericks | clean E 6 kt*; NNW 20 kt* | "offshore winds from the east" ([Surf-Forecast](https://www.surf-forecast.com/breaks/Mavericks)); "extremely sensitive to wind", no contest with 20 kt forecast ([CBS](https://www.cbsnews.com/sanfrancisco/news/massive-waves-strong-winds-mavericks-surf-contest)); prevailing NNW (Surf-Forecast, excerpt) |
| Nazaré | clean ESE 7 kt*; NW 15 kt* | "light SE to ESE through the morning (offshore at Nazare)" ([WSL](https://worldsurfleague.com/posts/496092/official-surfline-forecast-swell-coming-for-tudor-nazar-tow-surfing-challenge-presented-by-jogos-santa-casa)); "wind from NW won't be favorable" ([Nazaré Waves](https://nazarewaves.com/en/news/123)) |

**Physics, read:** hills speed wind up by about 2 x height / half-length on ridges, with measured crest values of 0.68 to 0.72 and separation once slopes pass 0.27 to 0.32 ([Lubitz and White](https://research.engineering.ucdavis.edu/wind/wp-content/uploads/sites/17/2014/03/lubitz-2007.pdf)). Over wind waves, "a region of negative velocity on the lee side"; separation on "nearly 100 %" of crests at 16.6 m/s ([Buckley, Veron and Yousefi](https://dx.doi.org/10.1017/jfm.2020.760)). Before breaking, "the flow reverses and recirculates, with negative velocity up to 1.5u*" seen from the wave ([simulation](https://arxiv.org/pdf/2411.03415)). Sea gustiness and gust factor: ISO 19901-1 as quoted in [this preprint](https://wes.copernicus.org/preprints/wes-2023-35/wes-2023-35.pdf). Coastal 3 s gusts in 10 minutes: 1.52 offshore, 1.38 onshore, 1.23 at sea ([WMO](https://www.systemsengineeringaustralia.com.au/download/WMO_TC_Wind_Averaging_27_Aug_2010.pdf)).
**Excerpt only:** a breaking crest acts like a backward-facing step ([Reul et al.](https://hal.science/hal-00193129)); air circulates over the crest even without wind ([Xie](https://etheses.whiterose.ac.uk/id/eprint/939/)); the gust spectrum's along-wind constants ([NIST](https://www.itl.nist.gov/div898/winds/pdf_files/Simiu2019_Article_DeterminingLongitudinalIntegra.pdf)). The vertical ones, and Charnock's 0.011 for these coasts, are from general knowledge and excerpts.

## Chop

Heading and strength of the chop follow the wind: `makeRough()` in `src/rough.js` reads `surfaceWind()`. See [Bumps](ROUGH.md).
