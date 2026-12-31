# Seafloor and rocks

Real survey maps for all four breaks, with the gaps and the small-scale relief filled in by hand. `src/floor.js` answers depth, normal, material and solid ground on the CPU. The water, the drawn shore, the underwater view and the cameras use it; the waves do not break on it. **Not for navigation.**

```js
import { loadFloor, SeaFloor } from './src/floor.js';
const floor = new SeaFloor(await loadFloor(), 'mavericks');   // optional third argument: { at, turn, tide }
floor.depth(x, z); floor.normal(x, z); MATERIALS[floor.material(x, z)]; ORIGINS[floor.origin(x, z)];
floor.solid(x, y, z);                                          // true inside the ground or a rock
const push = floor.hit(x, y, z, radius, n);                    // how far a ball is sunk in; n is the way out
```

Axes are the wave's: +x shoreward, +y up, +z right facing shore, y = 0 still water. Rocks are part of the height field, so there are no caves or overhangs. The map in the single-file build is `window.WAVE_FLOOR()`.

## Size and cost

136.3 kB compressed (8% on top of the waves). It loads after the first frames, which show a level bottom. The plan guessed 73 kB; the larger area, the material maps and the origin marks make the difference. On the build machine, not a phone: unpacking 28 ms, choosing a break about 30 ms, `height` 0.08 µs, `normal` 0.24 µs, `hit` under 0.8 µs.

## What is real

`origin()` reports this for any spot. Detail finer than a map cell is always invented, even where the map is surveyed.

| Break | Surveyed | Not surveyed |
|---|---|---|
| Teahupo'o, 10 m cells | Shelf, reef edge, pass, outer slope to 100 m, from a 21 m grid (Shom says some of its nodes are interpolated) | **Estimated:** deeper than 100 m. **By hand:** platform depth, 2.9 m at the rim, 1.3 m at 130 m inside it and 1-2 m further in, because sources range from dry to 3 m. The outer 130 m is 2.9 m deep at the rim and shoals to 1.3 m; from 8 to 175 m along the reef it is up to 1.3 m deeper, but never more than 3 m; further in 1-2 m. That is the deep end of what the sources say, chosen because films show water in front of the lip, not dry reef; ridges and grooves; a 2.7 m islet removed because satellite pictures show none |
| Pipeline, 3 m | All of it, from 1 m lidar (2013; sand moves with the seasons) | Only detail finer than the cells |
| Mavericks, 4 m; rocks 1 m | Reef, shoal, trench, sand channel (2 m sonar), rocks and Pillar Point's bluff (lidar) | **Interpolated:** the strip in front of and around the rocks, 11% of this map. The source fills it smoothly, which is false. Its broad depth is kept and relief copied from the reef next to it is laid on top. **By hand:** Sail Rock raised from the lidar's clipped 5.2 m to 10.3 m |
| Nazaré, 10 m; rocks 3 m | Shelf and canyon at about 100 m scale only; positions of the beach, stack and boulders from a 2 m shaded picture | **By hand:** sand bar, beach slope, 60-degree canyon wall, and every height of cliff, stack and boulder |

| Steamer Lane, 4 m; cliff 2 m | Outer reef, Cowell's, cliff and lawn, from the same 1 m map as Mavericks | **Interpolated:** a strip about 100 m wide under the cliff, 12% of the water on this map and just where the waves break. Its broad depth is the source's own smooth fill, relief is copied from the surveyed reef beside it, and the fill's ramp up the cliff is taken away: 0.7 m of water at its foot, 1.8 m from 18 m out. **Smoothed:** the ground behind the cliff's edge |

- **Sail Rock:** the chart says 32 ft above high water. That it is the rock at map (365, -132) is an inference.
- **Nazaré canyon edge:** placed where the survey has it, running about 255 degrees outward from the lighthouse. A 2026 preprint gives 228, then 251, then 266. Its first stretch puts the edge several hundred metres from the survey's; this is not resolved.
- **Materials** come from rules (smoothness, depth, hollows), and colours from written descriptions. Neither is mapped.
- **Fit to the surveys**, rms: Teahupo'o 0.04 m, Pipeline 0.09 m, Mavericks 0.22 m, Nazaré 0.16 m. With the invented detail on top: 0.24, 0.14, 0.32 and 0.16 m. The detail looks right on average and is wrong at any one point.
- **Limits:** the smallest bumps are about 2.6 m across, so a camera close to the bottom sees it smooth. Past the edge of a map the edge value goes on: `inside()` tells you, and at Mavericks it leaves false ground more than 730 m shoreward. The drawing lets that fall under water over the next 400 m (`end` in `src/ground.js`), so Pillar Point stops at its harbour.

## Where each wave sits

`FLOORS` in `src/floor.js` is plain data and needs no rebuild. `at` is the wave's origin on the map, `turn` rotates it clockwise, `tide` is still water above the map's zero.

| | at | turn | tide | Why |
|---|---|---|---|---|
| Teahupo'o | -41, -8 | 12 | 0 | Corrected break point (the first one was 40 m off); swell from 227 |
| Pipeline | -38, 12 | -17 | 0 | First Reef, 40 m seaward of the first estimate: our choice, see below. Unturned, the line ends on the beach. Swell from 292 |
| Mavericks | -53, 35 | 0 | 0 | Over the ledge, where the survey climbs from 16 to 9 m, as the bed of the solved section does. No survey gives the peak itself, see below |
| Steamer Lane | 70, 0 | 0 | 0 | Off the lighthouse, where the bottom has risen to 3.3 m. +x bears 340: a 14 s west swell and a 15 s south swell, bent over this very bottom by travel time alone, both reach the reef heading 326 to 347 |
| Nazaré | 0, 0 | 0 | 2 | Estimated peak. The map counts from lowest tide; 2 m is the national chart convention, not a local tide record |

### Pipeline: what is survey and what is our choice

- **Survey:** the reef, the sand and the waterline, from the 2013 lidar. Nothing in the map was moved or reshaped.
- **Not known:** where on that map the wave breaks. The survey does not show it, and we have no surveyed position of the peak. The first estimate, map (0, 0), was good to about 40 m.
- **Our choice:** the line stands 40 m further out, straight against the swell, at the edge of that uncertainty. The first place left too little water for the wave's speed, and Backdoor ran onto the sand. The turn of -17 is a choice too.

| Medians of about 60 waves | Before | Now |
|---|---|---|
| Depth under the crest at First Reef as the lip is thrown | 2.9 m | 4.2 m |
| Wave speed against sqrt(g (depth + height)) | 1.15 | 1.08 |
| Backdoor: wall, and how long its lip runs | 65 m, 4.0 s | 86 m, 5.1 s |

A solitary wave runs at sqrt(g (depth + height)); it is a yardstick, not a law for a breaking wave. The move alone gave Backdoor 3 m more wall and no more time. The rest comes from letting it run 95 m instead of 80 and close out 95 to 130 m along instead of 50 to 90 (`src/kinds.js`, chosen), which the beach did not allow before. Closing out sooner, at 60 to 110 m, gives nearly the same wall, but then the game's planner seldom finds a start on it.

**Is Pipeline's wave too fast?** Hardly. Its crest runs at 9.7 m/s while the lip is thrown (0.94 to 0.96 of `C`, median of the breaking waves among 40), or 1.51 times sqrt(g depth) with the crest 0.81 of the depth high. A solver of our own, checked on published cases ([Varing, Filipot, Grilli et al.](https://par.nsf.gov/servlets/purl/10219137)), gives 1.45 to 1.49 at 0.82. That is 1 to 4 % fast, less than the doubt about depth and tide. `C` follows from the size of the wave alone, `sqrt(g L)`: to slow it for one place, the section would have to be solved again, as its water would outrun a slower crest.

### Mavericks: why the wave stands where it does

- **Survey:** the ledge. Straight in from the peak the bottom climbs from about 16 to 9 m, and past 100 m to the right of it there is no ledge, only 16 m and more. Nothing in the map was moved.
- **Solved wave:** its bed has a ledge too, and the lip belongs over it. Until release 48 the wave stood 150 m further out, over nearly level ground in 16 to 17 m, and grew from 7 to 12.5 m there with nothing in the survey to make it grow. An older note called that place checked against a published profile, without naming one; no source was found, so the note is gone: it could not be traced.
- **Now:** survey and section together. No survey gives the peak itself, and it could stand some 20 m further in or out.
- **Still wrong:** the solved bed climbs 1 in 2, the surveyed one 1 in 10 to 13. How a lip over the gentler climb would differ from ours was not compared.
- **Beside map (0, 0)**, about 50 m from the peak now, lies a shoal of 7 m. It may be the one called the Cauldron; we have no source for its place.

White water over the shelf, straight in from the peak, 50 waves at the usual size (crest over still water, median; from the landing of the lip):

| Metres in | 150 | 200 | 250 | 300 | 350 | 400 | 450 |
|---|---|---|---|---|---|---|---|
| Ground, m deep | 8.9 | 7.5 | 7.6 | 7.8 | 5.7 | 6.4 | 5.6 |
| White water, m high | 6.4 | 5.8 | 5.2 | 4.3 | 3.4 | 2.4 | 1.6 |
| After, s | 8 | 11 | 15 | 20 | 25 | 31 | 37 |

`surge` was set for this (`hold` 7 for 8, `last` 40 for 56; with `hold` 5 and 6 some kinds pass the limit of `tests/lineup.test.mjs` for lips that stand still in the air). With the old numbers it would have stood 4.3 m high in 5.7 m of water. By rule of thumb a broken wave keeps about half the depth; between 150 and 250 m ours is higher than that.

## Where the wave and the bottom disagree

The wave is authored and **does not respond to this floor**. It breaks along a fixed line whatever lies under it. Depth in metres under that line, for an average wave, where the lip starts to throw (`node tools/floor.mjs --peel` prints it in full):

| Metres along the reef | 0 | 50 | 100 | 150 | 200 | 250 | 300 | 350 | Wave, crest to trough |
|---|---|---|---|---|---|---|---|---|---|
| Teahupo'o | 6.9 | 10.8 | 9.6 | 5.0 | | | | | 7.0 |
| Pipeline | 4.5 | 4.3 | 3.6 | 4.1 | | | | | 5.2 |
| Mavericks | 9.9 | 10.3 | 12.9 | 19.0 | 20.3 | | | | 13.4 |
| Nazaré | 18.5 | 17.7 | 16.4 | 14.4 | 12.7 | 11.3 | 10.2 | 9.3 | 18 falling to about 10 |

A real wave breaks when its height is roughly the depth.

- **Mavericks:** the depth fits over the first 100 m. Past about 140 m along, the line leaves the reef and the wave breaks in 19 to 20 m of water over sand, higher than it should.
- **Nazaré:** the wave is about as high as the water is deep along the whole line.
- **Teahupo'o:** the line dips into an 11 m hollow 50-75 m along. The real reef edge runs 45-50 degrees to the crest there; the authored peel is 33, and the crest itself now bends round the reef, so the line runs at about 45 beyond 50 m. The trough in front of the wave is drawn down further than the water is deep over the shallow platform, so before the platform was lowered (see [Where waves end](#where-waves-end)) reef was laid bare there: 2,000 to 2,800 m² at a time on an everyday wave, 2,600 to 4,100 on a West bowl, counted within five wave lengths `L` of the crest. Real reef there does run nearly dry, but how much was not measured. The solved trough is twice as long as the one before it, which bared 1,900 m² at the start and next to nothing after four seconds. `contact()` gives a depth below zero in those places. They are drawn as reef under a thin film of streaked water (`LAND_FS` in `src/ground.js`: two foam reads and one of the sky, only in pixels of ground below still water that nothing covers), because dry brown ground in front of the wave looked like a beach. The film is drawn only.
- **Pipeline:** the depth fits. The wave, crest to trough, is 1.2 to 1.4 times the depth in this table.
- **Bailing at Mavericks:** 8 to 15 m of water within 40 m of the take-off, 5 to 14 m over the inner reef 100 to 350 m straight in. Rocks start 374 m shoreward, 116 to 210 m to the surfer's left; the nearest is 402 m from the take-off. White water reaches that distance after about half a minute, some 2 to 3 m high.

## Steamer Lane has a file of its own

`data/floor-steamer.*`, 58 kB, made by `python3 tools/steamer.py WORK` and fetched only when somebody goes there (`src/ownfloor.js`); `floor.bin.gz` is as it was. Where the bottom lies 3 and 4 m deep, metres along +x on the map, before the invented detail:

| z | 0 | 50 | 100 | 150 | 200 | 250 | 300 | 350 |
|---|---|---|---|---|---|---|---|---|
| 3 m | 85 | 170 | 232 | 291 | 348 | 381 | 405 | 444 |
| 4 m | 50 | 110 | 190 | 245 | 302 | 337 | 370 | 422 |

Two beds of kelp lie outside the waves, in 6 to 11 m of water (`src/kelp.js`). Where they are is chosen, not mapped. They take up to 65% of the height out of the chop and most of the ripples, by eye, and leave the swell alone; a board feels that too.

That is a reef line at about 52 degrees to the crest at first and 40 further in. Up to z = 300 these depths are the source's fill, not soundings. Mean sea level is 0.905 m above NAVD88 (NOAA station 9413450, Monterey). Three more surveys (NOAA Digital Coast 2616, 9438, 5189) were used to tell what was surveyed and to fill the northern end.

## How it is drawn

- **Through the water** (`WATER_FS`): depth is the moving surface minus the floor. Light is lost exponentially along the bent path down and back, per colour, by `water.absorb` plus `water.murk`. Both are chosen by eye, not measured. Lost light uncovers the water's own colour, so only shallow pale bottom turns turquoise.
- **Dry and barely covered ground** (`src/ground.js`): a mesh on the CPU's heights, finer round rocks, drawn before the water so that hidden water is not shaded, and only the blocks in view. Wet band, swash foam, plants and building sizes are assumed. Nazaré's fort and lighthouse stand at the map's position. The station on Pillar Point is placed from memory, to about 100 m.
- **Under water** (`src/under.js`): when the eye is in the water, `engine.under` is true and a separate set of shaders draws the surface from below (refraction, with the mirror past 48.6 degrees), 73 x 73 points of seafloor, bubbles and murk. Light is dimmed by depth, exposure opens to make up for 60% of the green light lost, so it darkens when a wave goes over, and waves cast no shadows. The first dive compiles four programs. A camera with `dry: true` (Inside) never switches, because a collapsing lip passes over it for a few frames of most rides. Camera: Under.
- **Behind and beside it** the real hills start where this map ends: [the coastlines](COAST.md). Past the map's edge the floor sinks by 12 m per km and never rises above water; that is a stand-in, not a depth.

| Texture reads per pixel | Before | Now |
|---|---|---|
| Bottom, where it is too deep or murky to see | 2 (0 further out than 4 `L` seaward) | 1 |
| Bottom, where it can be seen | 2 | 4 |
| Same, inside the fine box (rocks) | 2 | 6 |
| Water less than about 1 m deep | | 3 more, for foam |
| Drawn ground | | 9, two of them for the satellite's colours and to hide the pattern's repeat, and no water behind it |

No full-screen pass was added. Under water the murk pass replaces the sky and bubbles replace spray.

`src/floor.glsl.js` reads the same arrays as the CPU: `floorTextures(gl, floor)` once per break, `bindFloor(gl, program, floor, textures, unit)` with each program, then `floorBroad`, `floorRead`, `floorNormal` and, after `floorRead`, `floorAlbedo`. `node tests/browser/floor.mjs` compares it with the CPU: worst 1.3 cm above 30 m depth on slopes under 45 degrees, in a software renderer. Phones filter less precisely and were not tested.

## Where waves end

- **Surge** (`surge` in `src/breaks.js`, Mavericks and Nazaré): 8 clock units after breaking (7 at Mavericks), the shape stops changing and runs on, shrinking to nothing in about a minute. At Mavericks it is some 2 to 3 m high as far in as the rocks. It dies past z = 100 to 170, over the sand channel. Size and duration are authored. Past a line on the inner reef every crest slows from swell speed to 8.5 or 10 m/s over about 60 m. That speed depends on the place, not on the wave, as it does in shallow water, so waves of different kinds and sizes cannot overtake each other there.
- **Beach** (`beach`, Pipeline): waves shrink to nothing at a line fitted to the waterline (its bend within 2 m rms). It lies 6 to 7 m up the sand from still water. The last lips off the end of the reef fall late, 30 to 90 m further in than the reef line, so they shrink 30 m sooner (`EARLY` in `src/field.js`, chosen): no lip above half a metre lands on sand. Water and momentum are lost there, not returned: no backwash.
- Rocks do not block, split or splash the water; it passes through them and foams where it is thin.
- **Teahupo'o's platform is at the deep end of what the sources allow.** The trough of a breaking wave is 1.5 to 3 m below still water there. With 0.3-1 m over the reef it laid up to 50 m of it dry, which looked like a brown beach in front of the lip; films show dark water. `deepen()` in `tools/floor.mjs` lowers the outer 130 m (`--deepen` does it to the map as it is, without the surveys). The other cure, a shallower trough, would have changed the solved wave. Bigger waves than usual can still bare a spot. Up the reef from the peak (z 8 to 175 m) a strip was deepened by up to 1.3 m more, to about 4 m: deeper than any source says, for the picture only, because the trough bared it before the wave broke.

## Rebuild and credits

`node tools/floor.mjs SOURCES` takes about 3 s. The source grids are not in the repo; the folder must hold `seafloor-us/` (with the original lidar tiles in `raw_pipeline/`) and `seafloor-world/grids/`, and every file is checked against a hash. Changes made to all four: cropped, resampled, and edited as above. Show these credits wherever the floor is used.

- **Mavericks:** USGS CoNED topobathymetric model, Central Coast of California (NOAA Digital Coast 8657). **Pipeline:** US Army Corps of Engineers (USACE), JALBTCX, 2013 NCMP topobathy lidar, Oahu (NOAA Digital Coast 9365). US Government data; NOAA tags both "NLPL".
- **Teahupo'o:** Shom, 2023. [MNT topo-bathymétrique côtier de Tahiti (Projet Météo-France)](http://dx.doi.org/10.17183/MNT_COTIER_TAHITI_METEO-FRANCE_20m_WGS84), [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence).
- **Nazaré:** EMODnet Bathymetry Consortium (2024), [EMODnet Digital Bathymetry (DTM)](https://doi.org/10.12770/cf51df64-56f9-4a99-b1aa-36b8d7b743a1), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Positions read from Direção-Geral do Território's 2 m shaded relief (2011), CC BY.
