# Doug's Ditch, the place

A straight canal through a salt desert. An old steam locomotive runs beside it and pulls a plough through the water; the plough makes the wave. All invented: no real wave park, railway or builder is meant. The wave itself is worker 5's (`src/play/ditch.js`); this is what stands round it.

| File | What |
|---|---|
| `src/life/ditch.ts` | Ground, light, steam, shadows. One entry of `engine.extras`, loaded for this place only |
| `src/life/ditch-things.ts` | The meshes: engine, train, plough with its arm, dial wagon, palm, pole; the picture of dial and sign |
| `ditch.html`, `src/life/ditch-page.ts` | Test page: `ditch.html?view=water&face=2&angle=45&t=30` (views water, air, side, dial, back; or `eye=` and `look=`: metres from the plough along, up, across) |

Frame: s along the canal, the way the engine runs, y up from still water, q across, + to the bank with the track. `lie()` tells how it lies, once for each size, and makes meshes: only while loading. `at(t)` says where the plough is. Everything else is a function of the time, so a replay shows the same.

## Size

- Width 38 m up to a face of 2 m, then 19 times the face. Water 1.15 m under the edge up to a face of 1.3 m, then 0.9 times the face: the highest water is 0.82 times the face (worker 5). For a big wave the canal is dug deeper; engine, palms and poles keep their size, so one sees how big it is.
- On the wall is a dark row of tiles for every metre over still water and a red one at 6 m: a ruler for the wave.
- **How many engines.** Estimate, our own: per metre of canal the wave carries off rho g H²/8 times the width, pulled at the speed of the engine; one old engine gives 750 kW at the hook [chosen]. 2 m at 8.9 m/s: 2. 15 m: some thousands. The sign says the number; at most 40 are drawn, the rest is out of sight.

## Cost

Drawn only here. No new target, 2 pictures (256 x 256 salt, 512 x 853 dial), 4 programs. Numbers: `window.done` of the test page. Nothing was measured on a phone.
