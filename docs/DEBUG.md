# Visible wind and debug views

**Adjust, Debug.** Two things live there: streaks that show the wind while you play, and views that show what the water, air, meshes and seafloor are doing. All of it is off until switched on, and off during a performance measurement. The wind setting is remembered on the device.

## Wind you can see

Thin, soft streaks, like fine spray caught by a slow shutter. `Natural` is meant to be left on. `Strong` is for study.

- **Where they go.** Each streak is carried by exactly `wind(x, y, z, t)` ([Wind](WIND.md)), in all three directions. Nothing is smoothed or limited.
- **How long they are.** Speed times exposure. The exposure is 0.12 (natural) or 0.30 (strong) of the wave's own time, sqrt(L / g): 0.12 s at Pipeline and 0.18 s at Nazaré for natural.
- **Method.** A few hundred particles on the CPU. Each asks the wind every 1/15 s of wave time and follows a smooth curve through the answers (cubic Hermite, right place and right velocity at both ends). Where the air changes fast, it corrects its guess and asks again, up to twice. The questions are spread evenly over the frames.
- **Water.** Each path is worked out four steps ahead. A streak that is going to meet water or ground has faded out first. The head is never in the water. The older end shows where the air was a moment ago, and in 2 to 7% of places the wave has since risen over it: that part is hidden behind the surface, like anything else in the water.
- **Chosen by eye:** number, width, brightness, exposure, and the blur that hides streaks close to the lens. Real clean air is invisible; this is a picture of the model's wind, not of a photographed thing.

Measured with the Follow camera for 8 s of wave time, between the steps, where the curve is at its worst:

| | Speed error, half / 95% / 99% of streaks, m/s | 95% as a share of the speed | Heads found under water |
|---|---:|---:|---:|
| Teahupo'o | 0.02 / 0.27 / 1.0 | 4.5% | 0 of 22,204 |
| Pipeline | 0.02 / 0.20 / 0.9 | 3.3% | 0 of 22,148 |
| Mavericks | 0.02 / 0.32 / 1.6 | 4.5% | 0 of 21,762 |
| Nazaré | 0.03 / 0.55 / 2.7 | 4.8% | 0 of 21,733 |

The worst single errors are 8 to 24 m/s (36 with the strong setting), in the few places where the wind itself jumps within a step: beside the lip and in a closing tube. The length of a streak is within 2% of speed times exposure for 95% of them. `tests/debug.test.mjs` repeats a shorter version of this and fails above 12% (95%) or if any head is under water.

| Cost per frame | Natural | Strong |
|---|---:|---:|
| Streaks | 300 | 640 |
| Questions to the wind | 103 to 117 | 218 to 245 |
| Triangles, one draw call | 3,000 | 6,400 |
| Bytes sent to the GPU | 24,000 | 51,200 |
| CPU time, shared desktop machine under load | 2 to 3 ms | 4 to 6 ms |

There are no texture reads in its shaders. Turning it on takes 0.2 to 0.6 s once on that machine, while the air tables are built. **The cost on a phone has not been measured.**


## Where arrows stand

- **During a ride** (`src/play/flows.js`) every arrow stands on a fixed place on the ground and only goes up and down with the water. The net is laid out once for a ride. It used to follow the measured height of the wave, which made every origin jump by 10 to 80 cm in each frame.
- **In the lab** the rows on the surface go with the crest, within a centimetre a frame, and the net of wind stands still.
- **Coming and going** is by fading, at the edge and right beside the rider.
- **Up and down** the heights are steadied over about 0.05 s of running time (`Steady` in `src/draw.js`), so that lumps passing under an arrow do not shake it. With time stopped they are exact.

## Views

Combine them freely. They stay correct while paused, and nothing is worked out again while time stands still.

| View | Shows |
|---|---|
| Water on the surface | `field.contactMany()` around the pocket: the highest sheet of water, and the lowest where a lip hangs over. The underside of the lip is in the slice and the surface error |
| Slice through the wave | `field.water()` below the surface, at the place set by "Whitewater to open face", and optionally the wind above. Lines: water surface, real seafloor, and the bottom the flow was computed with (dashed), below which there are no arrows |
| Wind, level sheet | `wind()` at one height. Grey dots are places under water or ground. A thick arrow at each open end of the tube is the air driven out of it, with speed and area in the legend ([Spit](SPIT.md)) |
| Surface error | How fast the drawn surface moves outward, less how fast the water at it does. Red: the surface outruns its water. Blue: water comes through the surface. The scale is narrow, 5 m/s either way at normal size, because most errors are small. What is beyond it is dark red or dark blue, and counted |
| Probe | Tap the water. Place, height, depth, tilt, turbulence, water and air velocity, and the last 4.5 s and next 1.5 s at that place. "Keep it beside the pocket" holds its distance from the pocket from then on. A pin goes when the break changes |
| Water mesh | The same vertex shader as the water, drawn as lines, coloured by detail level |
| Ground and seafloor | The drawn ground mesh, and the bottom as the physics reads it |
| Culling boxes | Blocks drawn and skipped. "Hold culling" keeps the choice so you can look from elsewhere |

**An arrow is what the engine answered.** It starts where the question was asked and ends at that place plus velocity times the time written in the legend (0.20 s and up). A test checks this for every arrow, to 0.005 m/s. Orange is water, violet is air, lighter is faster. Colours stop at the top of the scale: anything faster is drawn **white and counted** in the legend, and its length is never cut. Faint arrows are inside or behind the water. The white arrow is the scale.

"Less the wave" subtracts one velocity from every arrow: that of the crest, or of the pocket, which also runs along the reef. The legend says how much. The breaking point starts at the peak infinitely fast, so "less the pocket" is large and changes quickly for its first half second: 40 to 70 m/s along the reef, then about 20.

Links: `?views=surface,slice,air,error,probe,wires,ground,boxes`, `&air=natural|strong`, `&frame=still|crest|pocket`, `&height=10`, `&seconds=0.3`, `&pin=x,z`.

## On open water

The same tab, with what makes sense where no wave breaks (`src/seaviews.js`). Everything is asked of the sea and the wind a board and a wing ask, or read from what the GPU drew.

| View | Shows |
|---|---|
| Water on the surface | `contactMany()` on a level grid around the place you look at |
| Slice along the wind | `at()` for the surface, `water()` under it, `wind()` over it. Seen best from Side: other cameras look along it |
| Wind, level sheet | `wind()` at one height. The arrow is the whole wind. Its colour is how much harder (red) or weaker (blue) it blows than the mean at that height |
| Gusts and whitecaps | From straight above, with you in the middle and upwind at the top. Drawn by the same two GPU passes that darken and whiten the water, and in the same colours as the wind |
| Water mesh | The vertex shader, corners and numbers of the frame just drawn |
| Probe | Height, slope, water and air velocity, the wind at 10 m, the gust there now, and the gust as ripples and whitecaps feel it, which is later |

- **Two lengths of arrow.** Wind is about ten times faster than the water, so each has its own time, written in the legend. The squares of the grid, and with them the arrows, grow with the distance to what you look at. `Arrow length` multiplies both.
- **The map of gusts** smooths away patches finer than 3% of their distance from you, as the water does. Whitecaps are drawn one by one inside the dashed ring only; beyond it the map shows none, though there are some. Measured against `gust.at()` with the same smoothing: within .6 m/s at 13 m/s of wind, correlation .994 or better.
- **Wind and gust field are not the same thing higher up.** Gusts arrive earlier aloft and the air tumbles, so at 10 m the wind less its mean follows the field at the water with a correlation of .81, at 2 m .89 (8 m/s).
- **The Section tab** shows the slice along the wind too, true to scale, with the numbers at its middle. The slider sets how wide it is.
- Not there, for there is nothing to show: surface error, seafloor, culling boxes, speeds less the wave's.

Links: `?break=open&views=surface,slice,air,gusts,wires,probe`, `&long=2` (length of arrows), and `air`, `height`, `pin` as above.

## Draw your own forces

For boards, sails and foils. Nothing is made until the first call.

```js
engine.debug.arrows([{ at: [x, y, z], v: [fx, fy, fz], color: '#e76624' }], { name: 'fins', scale: 0.001 }); // scale: metres drawn per unit
engine.debug.lines([{ from: [0, 0, 0], to: [1, 2, 0], color: '#ffffff' }], { name: 'mast' });
engine.debug.points([{ at: [x, y, z], color: '#9887ef', size: 0.2 }]);
engine.debug.clear('fins'); // or clear() for all
```

A named set stays until the same name is given again. Options: `width` (m), `min` and `max` (thickness in CSS pixels), `through` (0 to 1, strength where something is in front), `top` (sets with a higher number are drawn over the others). One draw call per set, two if it shows through water.

`engine.paint` is the old "show as" colouring of the water. It used to be called `engine.debug`.

For something with its own shader, push an object with `frame(engine, t, cam, vp)` to `engine.extras`. `engine.quiet = true` turns all of it off.

## What the views have shown

Measured on the third or fourth wave of the set, then again a second way: the surface as a height that changes with time, rather than by the columns of the mesh. Speeds are along the surface normal.

- **Surface against its water: real, mostly small.** On the top sheet, half of all points agree within 0.05 m/s (Teahupo'o), 0.07 (Pipeline), 0.16 (Mavericks) and 0.31 (Nazaré); 95% within 0.29, 0.34, 0.50 and 0.88. Part of that is chop, which moves the surface but is not in the water velocity.
- **The lip and closing tube are worse: real.** Single places are off by 10 to 20 m/s after the lip lands. Mavericks, t = 58.80 s, x 89.8, y 0.8, z 49.8: surface -14.8, water +2.9 to +3.9 m/s. Nazaré, t = 54.59, x 75.1, y 7.1, z -61: surface 19 to 20, water 4.
- **Seaward edge at landing: real.** Around column 6 the surface drops with little water moving. Nazaré, t = 52.59, x -56.9, y 2.0, z 14: surface -11.7, water -1.6.
- **Air through the surface: only in slivers.** 95% of points are within 0.14 m/s (first way only). The exceptions are gaps of a few centimetres as the tube shuts (Nazaré, t = 56.09, x 100.3, z -86), the foot of the landed lip (Nazaré, t = 55.34, x 79.7, y 2.7, z 64: 11 m/s) and the lip's face (Teahupo'o, t = 48.61, x 43.3, y 4.3, z -95.5: 6.6 m/s).
- **Water speed behind the landed lip: steep, not a jump.** Between columns 148 and 151 the speed changes by about 15 m/s across half a metre, and smoothly: Nazaré, t = 58.59, x 132.7, z -136. A place it passes over sees that in 1/60 s. At Teahupo'o, t = 49.61, x 64.9, z -80.5, it does jump, because the front edge of the landed lip passes and the top of the water becomes another sheet (column 150 to 74, 0.3 m higher).
- **Two bottoms: real.** The flow was computed over a flat or gently sloping bottom, not the real one. Under the pocket: 2.5 m against 5 to 11 m at Teahupo'o, 7 m against 12 to 20 m at Mavericks, 9 to 11 m against 15 to 18 m at Nazaré. Pipeline differs least, 2.4 against 2.7 to 5.2 m.

## Limits

- Surface error uses the CPU surface, with the lumps on whitewater. The finest roughness the GPU adds to whitewater (0.02 L) is not in it.
- Arrows stand on a grid, so something smaller than the grid can fall between them. Use the probe.
- A section can hold more arrows than a phone screen can show. The slice reads best from Channel or Follow; from Drone, arrows are dots and only the ground and the surface error are worth showing. On a phone held sideways, the probe's card covers part of the wave.
- Views are for study. They cost 5 to 25 ms of CPU time per frame while playing on the machine above; the wind streaks are the only part meant to stay on.
