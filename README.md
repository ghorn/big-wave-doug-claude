# Big Wave Doug

A real-time breaking wave for a browser game. It evokes four breaks: Teahupo'o, Pipeline, Mavericks and Nazaré. Plain JavaScript and WebGL2, no runtime dependencies.

**[Open the lab](https://ghorn.github.io/big-wave-doug-claude/)** · on an iPhone: Share, then Add to Home Screen. It also works offline.

## How it works

1. **Solve offline.** `tools/bem.mjs` computes overturning waves in a 2D tank (fully nonlinear potential flow, boundary elements). There are eight runs, two per break, each with its own reef slope, depth, wave height and dip of the water around the wave.
2. **Bake.** `tools/bake.mjs` lines the runs up on crest, lip, cavity and trough, and stores surface shape and water velocity in a 1.8 MB atlas.
3. **Sweep at run time.** A break clock runs along the reef, so each position reads the atlas at its own moment. That makes the wave peel. Two sections blend to vary hollowness, differently at every place along the wave, and the edge runs over lumps in the reef and the swell, so its outline keeps changing. See [the line-up](docs/LINEUP.md).

The wave is a pure function of time. There is no simulation state, so seeking, replay and network sync are exact.

**What is computed and what is authored.** The section is computed until the lip lands, with no reshaping by hand. The tube collapse, splash, whitewater, spray, peel path and wave-to-wave variation are authored; the broken shape keeps its volume and its water moves with it (`tools/broken.mjs`). Nothing couples neighbouring sections, so this is not a 3D fluid solution of any real break.

**Open simplification: the weight behind a rider's spray.** How much water a board throws is worked out from the forces of the ride, but always as for 85 kg, rider and board together. For a grown man that is close. A small child on a boogie board weighs about 18 kg in all, so that spray is drawn several times too strong. The ride itself uses the true weight; only the picture of the spray does not (`MASS` in `src/play/carve.js`, and the same number in `src/play/effects.js`).

## Run it

```
node tools/serve.mjs                   # http://127.0.0.1:8931
node tools/check.mjs                   # names, files, ids and data that code loaded later will want; ten seconds, before every push
node tools/types.mjs                   # where there is an x.ts: does it still agree with its x.js? back: after a change in the .js, make: after one in the .ts
node tools/test.mjs                    # every node test, four at a time; add a word to run only the files with it in their name
node tests/query-bench.mjs             # cost of a contact query, against the brute-force one
node tests/browser/parity.mjs          # GPU surface against CPU surface
node tests/browser/programs.mjs        # every shader at every level, and all that loads later (about 13 minutes; one part: water, lab, game or riders)
node tests/browser/pwa.mjs             # offline start and updates
node tests/browser/ui.mjs              # every control, with real touch events
node tests/browser/samplers.mjs        # no two textures of one shader on one unit, at every break
node tests/browser/map.mjs             # the map, with real touch events (about 2 minutes)
node tests/browser/bench.mjs 5 1280x720 1 high
node tools/solve.mjs && node tools/bake.mjs && node tools/pages.mjs   # rebuild the waves (several minutes). First read docs/FLOW.md: this does not give the shipped waves back
node tests/browser/floor.mjs           # GPU seafloor against CPU seafloor
node tools/floor.mjs --peel            # real depth under each peel line
python3 tools/coast.py WORK            # rebuild the land behind the breaks (about 3 GB of downloads)
node tools/bundle.mjs                  # single file: dist/wave-engine.html
```

`?boot=1` on either page shows how the start went on that device, with a button to copy the numbers: `docs/START.md`.

Needs Node 22. Browser tests use a Chrome already on the machine, or `CHROME=/path`. Run `tools/pages.mjs` before pushing any change to the demo: it stamps the offline version.

## Use it in a game

```js
import { loadAtlas } from './src/atlas.js';
import { WaveEngine } from './src/engine.js';
const engine = new WaveEngine(canvas, await loadAtlas(), { break: 'pipeline' });
engine.setBreak('mavericks', { size: 1.1, period: 18, angle: 44, hollow: 0.6, wind: 6, swell: 0.5 }); // swell: angle, -1 to 1
engine.render(t, { eye, target, fov });
const hit = engine.field.contact(x, y, z, t); // surface under a body, roof above it, water velocity, inside-the-barrel flag
engine.disturb(label, z);                     // local ripples and foam that ride on the water
```

For many bodies, ask once per step with flat arrays. It gives the same answers as `contact()` without creating an object for each:

```js
import { CONTACT } from './src/field.js';
const points = new Float64Array(3 * n), out = new Float64Array(CONTACT.stride * n);   // keep and reuse both
// fill points with x, y, z, x, y, z, ...
engine.field.contactMany(points, t, out);
const o = CONTACT.stride * i, height = out[o + CONTACT.y], roof = out[o + CONTACT.roof]; // roof is Infinity unless body i is inside the barrel
```

`CONTACT` also names `nx ny nz` (surface normal), `u v` (velocity of the water, bumps included), `depth` (surface to sea floor), `tau` (break clock) and `col` (place on the section, -1 on open water). Points with the same `z` are cheaper next to each other.

`engine.field.water(x, y, z, t)` gives the water at any depth: velocity in three directions, turbulence, depth, or air. See [water velocity](docs/FLOW.md).

`engine.setBreak('open', { ms: 7.5, windDir: 25, fetch: 40 })` shows open water with no breaking wave: a wind sea, swell, gusts you can see coming and whitecaps, with the same questions and answers. See [open water](docs/SEA.md).

Waves break in different ways, some of them the other way along the reef: `engine.field.wave(i)` names the kind. See [kinds of wave](docs/KINDS.md).

`+x` is shoreward, `+y` up, `+z` to the right facing shore. Units are metres and seconds.

The real seafloor, shore and rocks are drawn, above and below water. Give them to the engine with `engine.setFloor(await loadFloor())`; then `engine.floor` answers depth and collisions, and `engine.under` says whether the camera is in the water. See [Seafloor](docs/FLOOR.md). The hills behind come from `engine.addCoast(await loadCoast(key))`, one file per break. See [Coastlines](docs/COAST.md). To start sooner, make the engine with `null` in place of the atlas, which starts its shader programs, and call `engine.begin(atlas)` when that has loaded.

The corner map shows real depths, the waves now standing, the camera and the wind, and takes markers for riders and buoys. See [Map](docs/MAP.md).

[Birds and a sea lion](docs/LIFE.md) · [Kinds of wave](docs/KINDS.md) · [Line-up](docs/LINEUP.md) · [Teahupo'o](docs/TEAHUPOO.md) · [Water velocity](docs/FLOW.md) · [Nazaré](docs/NAZARE.md) · [Bumps](docs/ROUGH.md) · [Wind](docs/WIND.md) · [Spit and spray](docs/SPIT.md) · [Open water](docs/SEA.md) · [Debug views](docs/DEBUG.md) · [Seafloor](docs/FLOOR.md) · [Tiling](docs/TILING.md) · [Map](docs/MAP.md) · [Coastlines](docs/COAST.md) · [Solver](docs/RUST.md) · [Later spots](docs/ROADMAP.md) · [Waits](docs/LOADING.md) · [Results and limits](docs/RESULTS.md) · [Sources](docs/SOURCES.md)

## Licence

BSD 3-Clause, see [LICENSE](LICENSE). Maps and measured data that went into `data/` belong to their sources and keep their own terms; they are named in the credits in the app.
