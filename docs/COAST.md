# The land behind the breaks

Real hills, in their true directions and at their true heights, from the edge of the [seafloor map](FLOOR.md) out to 42-48 km, where the last of them sink below the horizon. Ground colours are satellite measurements. Trees and houses stand where a land cover map has them, but each one is invented. The painted ridges are gone. **Not for navigation.**

```js
import { loadCoast } from './src/coast.js';
engine.addCoast(await loadCoast('teahupoo'));    // after setFloor(); once per break, any time
engine.field.coast.height(x, z);                 // ground above still water past the seafloor map, wave axes
```

The app fetches one break's file after the first frames and after the seafloor, and the others when they are picked. If a file does not load, the ground ends at the seafloor map's edge. In the single-file build it is `window.WAVE_COAST(key)`.

## Size and cost

| | Teahupo'o | Pipeline | Mavericks | Nazaré |
|---|---|---|---|---|
| Download, kB | 101 | 111 | 97 | 139 |
| Triangles, whole land: high / medium / low | 52k / 35k / 21k | 67k / 33k / 15k | 47k / 21k / 9k | 35k / 12k / 4k |
| Near ground, triangles, any quality (`src/ground.js`) | 17k | 9k | 23k | 27k |
| Most in one 42 degree view, medium | 20k | 21k | 11k | 7k |
| Trees and bushes (2 triangles each): high / medium / low | 2082 / 1448 / 634 | 4771 / 3477 / 1569 | 722 / 439 / 89 | 2600 / 1820 / 780 |
| Buildings and harbour walls, triangles: high / medium / low | 2.6k / 2.4k / 1.1k | 4.5k / 3.1k / 1.3k | 5.1k / 3.4k / 1.7k | 12.5k / 8.8k / 3.7k |

- **Per frame:** 3 or 4 draw calls (trees, houses, land in one or two runs), before the water, nearest first. No extra full-screen pass. Trees and houses are sent whole whenever any land is in view. All together, medium quality drew 5k-25k triangles of land in the app's own cameras; the widest view possible at Pipeline would be about 31k.
- **Per pixel of land:** 7 texture reads, 11 on bare steep rock; near ground 10. A tree pixel takes 1.
- **Once per break:** slopes, cast shadows and open sky are drawn into a 1025 x 513 texture (about 80 reads per pixel), and the land into the reflection map, twice.
- **Memory:** about 11 MB of textures for the break on show. About 7 MB of arrays stay for each break visited.
- **Time on the build machine, Chromium with a cold start, high quality, middle of 5 runs, not a phone:** about 180-230 ms in all: tree pictures 50 ms while the files load, unpacking and error map 75-90 ms, both stopping for a frame after every 20 ms or more of work, mesh with trees and houses 57-94 ms in one step (Pipeline is the longest). Frames can pass between steps. The mesh, trees and houses are kept for the next visit. The first land also compiles four programs, about 120 ms in one step. **Phones were not measured.**

## What is real

| | Source | Notes |
|---|---|---|
| Heights, Teahupo'o | Shom 2023 grid of Tahiti, about 21 m | The same survey as the reef. The free global model puts Tahiti's highest peak 400 m too low, so it was not used |
| Heights, Pipeline and Mavericks | USGS 3DEP, 1/3 arc-second, about 10 m | Bare ground. Small gaps from Copernicus GLO-30 |
| Heights, Nazaré | Copernicus GLO-30, about 30 m | A surface with trees and roofs in it, so the town and forest stand a few metres high and the cliff is softer than the real one. 2 m added to reach the map's zero |
| Colours | Sentinel-2, 2022-2025, 10 m near and 40 m far | 40th percentile of up to 9 clear passes per tile |
| Where trees and houses are | ESA WorldCover 2021, 10 m | Within 2.4 km |

Checked by `tests/coast.test.mjs` against raw source heights:

| Peak | Bearing here / source | Angle above the horizon here / source |
|---|---|---|
| Mont Orohena, 36 km from Teahupo'o | 318.8 / 319.1 | 3.23 / 3.39 |
| Mont Ronui, 6.3 km | 42.8 / 42.8 | 11.71 / 11.85 |
| Mount Ka'ala, 20 km from Pipeline | 208.1 / 207.9 | 3.45 / 3.49 |
| Konahuanui, 44 km | 141.4 / 141.0 | 0.99 / 1.07 |
| Montara Mountain, 8.1 km from Mavericks | 18.5 / 18.4 | 3.96 / 3.96 |
| Scarper Peak, 8.2 km | 59.4 / 59.4 | 4.04 / 4.08 |
| Pillar Point, 1.0 km | 43.9 / 44.1 | 2.92 / 3.01 |
| Sítio's cliff top, 1.9 km from Nazaré | 100.5 / 100.5 | 3.77 / 3.81 |

Names were matched to the tops in the data by position. The whole skyline from 1.2 km out, as seen from 5 m above the break in 361 directions, was compared with raw data once, by hand: 0.07 degrees rms at Teahupo'o (Shom), 0.07 at Mavericks and 0.03 at Nazaré (GLO-30). At Pipeline it is 0.21 against GLO-30, which includes the tree tops on the near bluff. Height error at 60 random places in view per break: 0.2-1.6 m rms within 4 km, at most 0.08 degrees as seen from the break at any distance.

## What is estimated, invented or chosen by eye

- **Hidden ground** is filled in smoothly: whatever cannot be seen from 6 to 400 m up, within about 1 km of the break. Fly further and the back of a hill is wrong.
- **Far crests** are raised a little toward the highest ground in their cell, or averaging would shave the skyline.
- **The waterline** outside the seafloor map is the land cover map's, rounded by about 10 m, with a made-up slope into the sea. Islets are dropped.
- **Colours are cleaned:** the satellite's own sun and shade are damped where plants grow, shaded pixels take the forest's middle colour, bright roofs and lots above 8-16 m are held down, sand mixed with leaves counts as sand, surf is replaced by the sand beside it, and leaves are warmed for blue air. Pipeline's plants are brightened, because the clear scenes there are dark. All by eye.
- **Relief finer than the map** (tree crowns, gullies, layered rock) is pattern, not data. So is each tree's spot, kind and size, and each house. No house stands within 130 m of the fort at Nazaré.
- **Pillar Point's bluff** is wrong in the land cover map, which shows trees and a village. Only what the satellite picture shows stands there: the station's buildings, two white domes and, below, the harbour's rock walls, each placed to about 10 m by eye. That the two white discs are domes, and all sizes, are estimates.
- **Fewer trees than there are:** the nearest few thousand at most. Behind them the forest is ground texture. Bushes along the top of the beach at Pipeline and Teahupo'o are invented.
- **Haze** is one formula for near and far (`src/haze.js`), with a length set by each break's `haze`: about 21 km at Teahupo'o's kind of air, 9 km in the haziest. It fades to the sky's colour at the horizon. Chosen by eye.
- **Cloud shadows** drift over the land. They do not follow the drawn clouds. There are no cloud caps on the peaks.
- **From the air** a faint change of shade shows where the near ground of Nazaré meets the hills behind; the heights meet exactly.
- **Lights, roads, boats, the marina and pier at Pillar Point, Nazaré's harbour and beach tents** are missing.

## How it works

- **Layout.** One grid per break: 1025 compass directions by 513 rings, rings about 9 m apart near the break and 300 m at the far end. A step is about 0.2 degrees either way at every distance, so bytes go where the eye can tell. The frame is the seafloor map's, turned by its `turn`.
- **Coding.** Heights and colours go through a 9/7 wavelet, rounded to steps that grow with distance, then gzip.
- **Mesh.** Right-angled triangles are halved until the ground between corners is off by less than an angle seen from the break: 0.0018 radians on medium. Skylines count in full, slopes a fifth, hidden ground almost nothing. A hole is cut for the near ground, and the two share every corner along it, so there is no crack and no land drawn twice.
- **Near ground.** The seafloor map's own mesh is thinned the same way, against every grid point and square centre a triangle would cover: 4 cm where dry (5 cm measured), 30 cm more for each metre under still water, where only a trough bares it. Its outer lines stay whole for the join. The rules are `FIT` in `src/ground.js`. It never changes with the camera, so nothing pops.
- **Earth's curve** lowers a point by r² / (2 x 7433 km), ordinary refraction included: 121 m at 42 km. The sea is drawn flat; at its horizon the difference is below a pixel.
- **Light** is the sea's: same sun, sky colours, exposure. Cast shadows and open sky are worked out once per sun.
- **Reflections.** The land is drawn into the 512 x 256 map that the water already reflects, as seen from the break. It has no parallax, so reflections of the beach are only roughly placed.
- **Past the seafloor map** the bottom sinks by 12 m per km and never rises above the water, so no false shallows or surf show there. A stand-in, not a depth.

The **Coast** camera looks in from out at sea. The others are unchanged: at Teahupo'o, Follow, Channel and Beach look away from the mountains, as they would there.

## Rebuild and credits

`python3 tools/coast.py WORK` needs numpy, Pillow and about 3 GB in `WORK`. Teahupo'o's source grid has to be put there by hand. Run again on kept downloads, it gave the same bytes for two breaks and files within 4 bytes for the others; the search for satellite scenes was not repeated. Everything was cropped, resampled, filtered and edited as above. The app shows the credits under Swell; show them wherever the land is used.

- **Shom**, 2023. [MNT topo-bathymétrique côtier de Tahiti (Projet Météo-France)](http://dx.doi.org/10.17183/MNT_COTIER_TAHITI_METEO-FRANCE_20m_WGS84), [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence).
- **USGS** 3D Elevation Program, 1/3 arc-second tiles n22w158, n22w159, n38w122, n38w123, n39w123. Public domain.
- **Copernicus DEM GLO-30**, [licence](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM): produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.
- **Sentinel-2:** contains modified Copernicus Sentinel data 2022-2025.
- **ESA WorldCover** 10 m 2021 v200, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium.
