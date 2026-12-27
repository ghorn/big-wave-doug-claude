# The map

A small live map sits under the break's name. Tap it for the large one. `src/chart.js` paints the seafloor and does the geometry (no page needed, runs under Node); `src/minimap.js` holds the page, the live drawing and the fingers. **Not for navigation.**

The shore is at the top on both maps, because the engine, the cameras and a surfer's "left" and "right" all work facing the shore. North is therefore somewhere else on each map: the N badge and the compass show where.

## What is on it

| | From | Notes |
|---|---|---|
| Depth colours, shading, shoreline | `floor.height` | One run from turquoise to navy, darker all the way down. Light from the top left. Relief is exaggerated about 4 to 10 times in the shading only |
| Contours, labelled on the large map | same, smoothed over about one survey cell | Finer detail is invented (docs/FLOOR.md), so it is left out of lines and shading at every zoom. Closed loops under about 15 pixels round are dropped, so **a single small rock or hole may have no line** |
| Dries at low water | `tides` in `CHARTS` | See below. Teahupo'o's reef also bares in deep troughs; that is not marked |
| Hatched, dotted | `floor.origin` | Hatched: estimated or made by hand. Dotted: interpolated. Large map only |
| Dark, blank | `floor.inside` | No survey. Pipeline's map is turned, so its corners are blank |
| Crest lines | `field.crestX` for every wave in view | Fainter where the wave is lower. They fade out at the sides, where the reef no longer shapes them |
| White | break clock past the lip's landing | Paler as the wave dies, and gone below about 0.1 to 0.5 m. The pale area behind is foam, about `foamLife` long. Its length is judgement |
| Amber dot and arrow | `field.peelZ` | Where the lip is half way through its throw, and which way that place moves |
| White pointer and wedge | the camera | As wide as the picture. At the edge of the map it points to a camera that is off it |
| Wind | `windFor(field)` | The arrow goes where the air goes; the words say where it comes **from** |
| Swell | +x | All four breaks send their waves along +x |

**Large map.** Tap: depth, material, origin and wind at that point. Drag, pinch, wheel, or arrow keys, `+`, `-`, Enter. `m` opens and closes it. **Look from here** stands the camera there at eye height, facing the wave; drag to turn, pinch to zoom, pick any camera to leave. Layers: contours; wind (pale patches are gusts, dark ones lulls, streaks run with the air and are longer in a gust, all at 3 m up from `wind.gustAt`); the line where each wave of one set throws its lip. The seafloor is repainted sharply after each zoom. Changing the break clears the tapped point. Upright screens under 600 pixels high leave out the colour scale and the wind line to make room.

Gust patches are averages over about 30 pixels, since one pixel covers several metres and many small gusts. They leave out what the waves do to the air.

"Small map" in the Swell panel switches the small one off. That and the layers are remembered. `?map=0` leaves the map out, `?map=large` opens it.

## Compass

Bearings come from the survey: `floor.def.x` (compass bearing of the data's own +x) plus the wave's `turn`. That gives 47, 112, 90 and 100 degrees for +x at Teahupo'o, Pipeline, Mavericks and Nazaré, and swell from 227 and 292 at the first two, as in docs/FLOOR.md. `SHOREWARD` in `src/wind.js` says 45, 125, 90 and 100: it was read off best-wind reports, good to 20 degrees. **At Pipeline they differ by 13 degrees**, so a weather report turned with `dirFromCompass(from, 'pipeline')` shows 13 degrees out here. Pass the survey's number instead: `dirFromCompass(from, shorewardOf(key, floor))`.

## A new place

Add a row to `CHARTS` in `src/chart.js`: the areas to show, tides, contour depths, names. Without one the whole seafloor is shown. It works with no wave (no crests are drawn), and with no seafloor (waves on plain blue).

```js
const wing = wave.map.add({ kind: 'wing', x: -120, z: 40, heading: 30, trail: 200 });  // rider, foil, wing or buoy
wing.x += 1; wing.heading = 35;      // degrees as in src/wind.js: 0 along +x, 90 along +z
wave.map.remove(wing);
wave.map.wind = makeWind({ speed: 9, dir: 40 });   // shows this wind instead of the slider's
```

`ChartView.turn` turns the map, for a place where north or upwind should be up. The page does not use it yet, and the map does not follow a rider yet.

## Cost

Script time on the build machine (four busy cores, not a phone), 3 pixels per point:

| | |
|---|---|
| Live redraw, 12 times a second at most | small 0.2 ms, large 0.2 to 0.5 ms |
| Large, wind and break lines on | 0.4 to 0.7 ms, and about 3 ms four times a second for the gust patches |
| Painting the seafloor, once per break, tide, size or zoom | small 40 to 70 ms over about 13 frames, large 170 to 200 ms over about 27 |
| Most painted in one frame | 3 ms small, 5 ms large, or 18% of a slow frame. The last step, putting the picture up, cannot be split: about 2 ms small, 5 to 10 ms large, once |
| Download | 22 kB compressed, after the first frames |

Phone cost is unmeasured, and the browser's own time to rasterise and lay the canvases over the wave is not in these numbers. Canvas memory on such a phone: about 1.6 MB small, about 7 MB large, returned when it closes. While nothing moves, or the map is off, nothing is drawn. During the benchmark it is hidden and not called.

## Measured, sourced, chosen

- **Sourced:** depths and their credits (docs/FLOOR.md). Tides at Mavericks (Pillar Point Harbor, station 9414131: -0.91 to +0.80 m about mean sea level) and Pipeline (Waialua Bay, 1612668: -0.28 to +0.31) are NOAA's mean lower low and higher high water, 1983-2001, US Government data.
- **General knowledge, not looked up:** tides at Teahupo'o (0.3 m in all) and Nazaré (0.4 to 3.6 m above the map's zero); the names, and their positions to about 100 m. "Pass" is placed on the channel in the depth data.
- **By eye:** colours, areas shown, contour depths, line widths, foam length. Marks have a dark edge and their own shape, so none depends on colour alone.

`node --test tests/map.test.mjs` checks the geometry, bearings, crests against `contact()`, and painted colours and lines against the floor. `node tests/browser/map.mjs` drives it with touches, upright and on its side.
