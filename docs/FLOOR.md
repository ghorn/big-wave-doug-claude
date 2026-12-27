# Seafloor and rocks

Real survey maps for all four breaks, with the gaps and the small-scale relief filled in by hand. `src/floor.js` answers depth, normal, material and solid ground on the CPU. Nothing in the demo draws or uses it yet. **Not for navigation.**

```js
import { loadFloor, SeaFloor } from './src/floor.js';
const floor = new SeaFloor(await loadFloor(), 'mavericks');   // optional third argument: { at, turn, tide }
floor.depth(x, z); floor.normal(x, z); MATERIALS[floor.material(x, z)]; ORIGINS[floor.origin(x, z)];
floor.solid(x, y, z);                                          // true inside the ground or a rock
const push = floor.hit(x, y, z, radius, n);                    // how far a ball is sunk in; n is the way out
```

Axes are the wave's: +x shoreward, +y up, +z right facing shore, y = 0 still water. Rocks are part of the height field, so there are no caves or overhangs. The map in the single-file build is `window.WAVE_FLOOR()`.

## Size and cost

127.3 kB compressed (9% on top of the waves). The plan guessed 73 kB; the larger area, the material maps and the origin marks make the difference. On the build machine, not a phone: unpacking 28 ms, choosing a break about 30 ms, `height` 0.08 µs, `normal` 0.24 µs, `hit` under 0.8 µs.

## What is real

`origin()` reports this for any spot. Detail finer than a map cell is always invented, even where the map is surveyed.

| Break | Surveyed | Not surveyed |
|---|---|---|
| Teahupo'o, 10 m cells | Shelf, reef edge, pass, outer slope to 100 m, from a 21 m grid (Shom says some of its nodes are interpolated) | **Estimated:** deeper than 100 m. **By hand:** platform depth, 0.3-1 m at the rim and 1-2 m inside, because sources range from dry to 3 m; ridges and grooves; a 2.7 m islet removed because satellite pictures show none |
| Pipeline, 3 m | All of it, from 1 m lidar (2013; sand moves with the seasons) | Only detail finer than the cells |
| Mavericks, 4 m; rocks 1 m | Reef, shoal, trench, sand channel (2 m sonar), rocks (lidar) | **Interpolated:** the strip in front of and around the rocks, 11% of this map. The source fills it smoothly, which is false. Its broad depth is kept and relief copied from the reef next to it is laid on top. **By hand:** Sail Rock raised from the lidar's clipped 5.2 m to 10.3 m |
| Nazaré, 10 m; rocks 3 m | Shelf and canyon at about 100 m scale only; positions of the beach, stack and boulders from a 2 m shaded picture | **By hand:** sand bar, beach slope, 60-degree canyon wall, and every height of cliff, stack and boulder |

- **Sail Rock:** the chart says 32 ft above high water. That it is the rock at map (365, -132) is an inference.
- **Nazaré canyon edge:** placed where the survey has it, running about 255 degrees outward from the lighthouse. A 2026 preprint gives 228, then 251, then 266. Its first stretch puts the edge several hundred metres from the survey's; this is not resolved.
- **Materials** come from rules (smoothness, depth, hollows), and colours from written descriptions. Neither is mapped.
- **Fit to the surveys**, rms: Teahupo'o 0.04 m, Pipeline 0.09 m, Mavericks 0.22 m, Nazaré 0.16 m. With the invented detail on top: 0.24, 0.14, 0.32 and 0.16 m. The detail looks right on average and is wrong at any one point.
- **Limits:** the smallest bumps are about 2.6 m across, so a camera close to the bottom sees it smooth. Past the edge of a map the edge value goes on: `inside()` tells you, and at Mavericks it leaves false ground near the waterline more than 880 m shoreward.

## Where each wave sits

`FLOORS` in `src/floor.js` is plain data and needs no rebuild. `at` is the wave's origin on the map, `turn` rotates it clockwise, `tide` is still water above the map's zero.

| | at | turn | tide | Why |
|---|---|---|---|---|
| Teahupo'o | -41, -8 | 12 | 0 | Corrected break point (the first one was 40 m off); swell from 227 |
| Pipeline | 0, 0 | -17 | 0 | First reef, about 40 m uncertain; unturned, the line ends on the beach. Swell from 292 |
| Mavericks | -203, 35 | 0 | 0 | Take-off point checked against a published profile. The shoal at map (0, 0) is probably the Cauldron, not the take-off |
| Nazaré | 0, 0 | 0 | 2 | Estimated peak. The map counts from lowest tide; 2 m is the national chart convention, not a local tide record |

## Where the wave and the bottom disagree

The wave is authored and **does not respond to this floor**. It breaks along a fixed line whatever lies under it. Depth in metres under that line, for an average wave, where the lip starts to throw (`node tools/floor.mjs --peel` prints it in full):

| Metres along the reef | 0 | 50 | 100 | 150 | 200 | 250 | 300 | 350 | Wave, crest to trough |
|---|---|---|---|---|---|---|---|---|---|
| Teahupo'o | 6.9 | 11.1 | 7.8 | 5.7 | | | | | 8.2 |
| Pipeline | 3.4 | 3.5 | 2.9 | 2.7 | | | | | 5.0 |
| Mavericks | 13.5 | 18.4 | 15.8 | 21.9 | 24.4 | 24.5 | | | 13.4 |
| Nazaré | 18.5 | 17.7 | 16.4 | 14.4 | 12.7 | 11.3 | 10.2 | 9.3 | 28.8 falling to about 20 |

A real wave breaks when its height is roughly the depth.

- **Mavericks:** past about 175 m the line leaves the reef and a 13 m wave breaks in 24 m of water over flat sand. Moving the origin to (-200, -30) keeps it on the reef about 50 m longer but leaves the checked take-off point. Cutting `reach` from 286 to about 175 m is the honest fix.
- **Nazaré:** the wave is 1.6 to 2.2 times the depth. It should be smaller or break further out.
- **Teahupo'o:** the line dips into an 11-12 m hollow 50-75 m along. The real reef edge runs 45-50 degrees to the crest there; the authored peel is 33.
- **Pipeline:** the depth fits. The wave is 1.5 to 1.9 times the depth, which is high even for this reef.
- **Bailing at Mavericks:** 12-20 m of water within 40 m of the take-off, 6-14 m over the inner reef 160-480 m straight in. Rocks start 524 m shoreward, 87 to 245 m to the surfer's left. The plan measured the whitewater dying 260-320 m in, so reaching them needs an authored surge.

## On the GPU (ready, not wired in)

`src/floor.glsl.js` reads the same arrays. Add `FLOOR_GLSL` to a fragment or vertex shader, call `floorTextures(gl, floor)` once per break and `bindFloor(gl, program, floor, textures, unit)` each time the program is used; it needs three texture units. Then `floorRead(p, lod)` gives height, detail, sand and growth, `floorNormal(p, e, lod)` the slope and `floorAlbedo(g, p, lod)` a dry bottom colour. One read is 2 texture fetches, 3 near the rocks. `node tests/browser/floor.mjs` compares it with the CPU: worst 1.3 cm above 30 m depth on slopes under 45 degrees, in a software renderer. Phones filter less precisely and were not tested.

## Rebuild and credits

`node tools/floor.mjs SOURCES` takes about 3 s. The source grids are not in the repo; the folder must hold `seafloor-us/` (with the original lidar tiles in `raw_pipeline/`) and `seafloor-world/grids/`, and every file is checked against a hash. Changes made to all four: cropped, resampled, and edited as above. Show these credits wherever the floor is used.

- **Mavericks:** USGS CoNED topobathymetric model, Central Coast of California (NOAA Digital Coast 8657). **Pipeline:** US Army Corps of Engineers (USACE), JALBTCX, 2013 NCMP topobathy lidar, Oahu (NOAA Digital Coast 9365). US Government data; NOAA tags both "NLPL".
- **Teahupo'o:** Shom, 2023. [MNT topo-bathymétrique côtier de Tahiti (Projet Météo-France)](http://dx.doi.org/10.17183/MNT_COTIER_TAHITI_METEO-FRANCE_20m_WGS84), [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence).
- **Nazaré:** EMODnet Bathymetry Consortium (2024), [EMODnet Digital Bathymetry (DTM)](https://doi.org/10.12770/cf51df64-56f9-4a99-b1aa-36b8d7b743a1), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Positions read from Direção-Geral do Território's 2 m shaded relief (2011), CC BY.
