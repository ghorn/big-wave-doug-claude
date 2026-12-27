# Wave Lab

A real-time breaking wave for a browser game. It evokes four breaks: Teahupo'o, Pipeline, Mavericks and Nazaré. Plain JavaScript and WebGL2, no runtime dependencies.

**[Open the lab](https://ghorn.github.io/big-wave-doug-claude/)** · on an iPhone: Share, then Add to Home Screen. It also works offline.

## How it works

1. **Solve offline.** `tools/bem.mjs` computes overturning waves in a 2D tank (fully nonlinear potential flow, boundary elements). There are eight runs, two per break, each with a different reef slope, depth and wave height.
2. **Bake.** `tools/bake.mjs` lines the runs up on crest, lip, cavity and trough, and stores surface shape and water velocity in a 1.7 MB atlas.
3. **Sweep at run time.** A break clock runs along the reef, so each position reads the atlas at its own moment. That makes the wave peel. Two sections blend to vary hollowness.

The wave is a pure function of time. There is no simulation state, so seeking, replay and network sync are exact.

**What is computed and what is authored.** The section is computed until the lip lands. The tube collapse, splash, whitewater, spray, peel path and wave-to-wave variation are authored. Nothing couples neighbouring sections, so this is not a 3D fluid solution of any real break.

## Run it

```
node tools/serve.mjs                   # http://127.0.0.1:8931
node --test tests/*.test.mjs           # atlas, surface, contact, cameras, seafloor
node tests/query-bench.mjs             # cost of a contact query, against the brute-force one
node tests/browser/parity.mjs          # GPU surface against CPU surface
node tests/browser/pwa.mjs             # offline start and updates
node tests/browser/ui.mjs              # every control, with real touch events
node tests/browser/map.mjs             # the map, with real touch events (about 2 minutes)
node tests/browser/bench.mjs 5 1280x720 1 high
node tools/solve.mjs && node tools/bake.mjs && node tools/pages.mjs   # rebuild the waves (several minutes)
node tests/browser/floor.mjs           # GPU seafloor against CPU seafloor
node tools/floor.mjs --peel            # real depth under each peel line
node tools/bundle.mjs                  # single file: dist/wave-engine.html
```

Needs Node 22. Browser tests use a Chrome already on the machine, or `CHROME=/path`. Run `tools/pages.mjs` before pushing any change to the demo: it stamps the offline version.

## Use it in a game

```js
import { loadAtlas } from './src/atlas.js';
import { WaveEngine } from './src/engine.js';
const engine = new WaveEngine(canvas, await loadAtlas(), { break: 'pipeline' });
engine.setBreak('mavericks', { size: 1.1, period: 18, angle: 44, hollow: 0.6, wind: 6 });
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

`CONTACT` also names `nx ny` (surface normal), `u v` (water velocity), `tau` (break clock) and `col` (place on the section, -1 on open water). Points with the same `z` are cheaper next to each other.

`engine.field.water(x, y, z, t)` gives the water at any depth: velocity in three directions, turbulence, depth, or air. See [water velocity](docs/FLOW.md).

`+x` is shoreward, `+y` up, `+z` to the right facing shore. Units are metres and seconds.

The real seafloor, shore and rocks are drawn, above and below water. Give them to the engine with `engine.setFloor(await loadFloor())`; then `engine.floor` answers depth and collisions, and `engine.under` says whether the camera is in the water. See [Seafloor](docs/FLOOR.md).

The corner map shows real depths, the waves now standing, the camera and the wind, and takes markers for riders and buoys. See [Map](docs/MAP.md).

[Water velocity](docs/FLOW.md) · [Wind](docs/WIND.md) · [Seafloor](docs/FLOOR.md) · [Map](docs/MAP.md) · [Solver](docs/RUST.md) · [Later spots](docs/ROADMAP.md) · [Results and limits](docs/RESULTS.md) · [Sources](docs/SOURCES.md)
