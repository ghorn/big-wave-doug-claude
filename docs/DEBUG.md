# Visible wind and debug views

**Adjust, Debug.** Two things live there: streaks that show the wind while you play, and views that show what the water, air, meshes and seafloor are doing. All of it is off until switched on, and off during a performance measurement. The wind setting is remembered on the device.

## Wind you can see

Thin, soft streaks, like fine spray caught by a slow shutter. `Natural` is meant to be left on. `Strong` is for study.

- **Where they go.** Each streak is carried by exactly `wind(x, y, z, t)` ([Wind](WIND.md)), in all three directions. Nothing is smoothed or limited.
- **How long they are.** Speed times exposure. The exposure is 0.12 (natural) or 0.30 (strong) of the wave's own time, sqrt(L / g): 0.12 s at Pipeline and 0.18 s at Nazaré for natural.
- **Method.** A few hundred particles on the CPU. Each asks the wind every 1/15 s of wave time and follows a smooth curve through the answers (cubic Hermite, right place and right velocity at both ends). Where the air changes fast, it corrects its guess and asks again, up to twice. The questions are spread evenly over the frames.
- **Water.** Each path is worked out four steps ahead. A streak that is going to meet water or ground has faded out first.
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

## Views

Combine them freely. They stay correct while paused, and nothing is worked out again while time stands still.

| View | Shows |
|---|---|
| Water on the surface | `field.contactMany()` on every sheet of water around the pocket |
| Slice through the wave | `field.water()` below the surface, at the place set by "Whitewater to open face", and optionally the wind above. Lines: water surface, real seafloor, and the bottom the flow was computed with (dashed) |
| Wind, level sheet | `wind()` at one height. Grey dots are places under water or ground |
| Surface error | How fast the drawn surface moves outward, less how fast the water at it does. Red: the surface outruns its water. Blue: water comes through the surface |
| Probe | Tap the water. Place, height, depth, tilt, turbulence, water and air velocity, and the last 4.5 s and next 1.5 s at that place |
| Water mesh | The same vertex shader as the water, drawn as lines, coloured by detail level |
| Ground and seafloor | The drawn ground mesh, and the bottom as the physics reads it |
| Culling boxes | Blocks drawn and skipped. "Hold culling" keeps the choice so you can look from elsewhere |

**An arrow is what the engine answered.** It starts where the question was asked and ends at that place plus velocity times the time written in the legend (0.20 s and up). A test checks this for every arrow. Orange is water, violet is air, lighter is faster. Colours stop at the top of the scale: anything faster is drawn **white and counted** in the legend, and its length is never cut. Faint arrows are inside or behind the water. The white arrow is the scale.

"Less the wave" subtracts one velocity from every arrow: that of the crest, or of the pocket, which also runs along the reef. The legend says how much.

Links: `?views=surface,slice,air,error,probe,wires,ground,boxes`, `&air=natural|strong`, `&frame=still|crest|pocket`, `&height=10`, `&seconds=0.3`, `&pin=x,z`.

## Draw your own forces

For boards, sails and foils. Nothing is made until the first call.

```js
engine.debug.arrows([{ at: [x, y, z], v: [fx, fy, fz], color: '#e76624' }], { name: 'fins', scale: 0.001 }); // scale: metres drawn per unit
engine.debug.lines([{ from: [0, 0, 0], to: [1, 2, 0], color: '#ffffff' }], { name: 'mast' });
engine.debug.points([{ at: [x, y, z], color: '#9887ef', size: 0.2 }]);
engine.debug.clear('fins'); // or clear() for all
```

A named set stays until the same name is given again. Options: `width` (m), `min` and `max` (thickness in CSS pixels), `through` (0 to 1, strength where something is in front). One draw call per set, two if it shows through water.

`engine.paint` is the old "show as" colouring of the water. It used to be called `engine.debug`.

For something with its own shader, push an object with `frame(engine, t, cam, vp)` to `engine.extras`. `engine.quiet = true` turns all of it off.

## What the views have shown

Measured on the third or fourth wave of the set. "Clock" is seconds after the lip lands (before it, if negative).

- **Surface against its water.** Half of all points agree within 0.1 m/s (Teahupo'o, Pipeline), 0.2 (Mavericks) and 0.3 (Nazaré). On the exposed surface, 95% are within 0.3 to 1.5 m/s. Part of that is chop, which moves the surface but is not in the water velocity.
- **The lip and closing tube are worse.** Single places are off by 10 to 20 m/s on the underside of the lip after it lands. Mavericks, t = 58.80 s, x 89.8, y 0.8, z 49.8: surface -14.8, water +3.9 m/s. Nazaré, t = 54.59, x 75.1, y 7.1, z -61: surface 20.1, water 4.4.
- **Air through the surface** is rare: 95% of points are within 0.14 m/s. Exceptions: Teahupo'o, t = 48.61, x 43.3, y 4.3, z -95.5 (6.7 m/s); Nazaré, t = 56.09, x 100.4, y 6.0, z -86 (12.7 m/s).
- **Water speed jumps** behind the landed lip, columns 148 to 154: Nazaré, t = 58.59, x 132.7, z -136, from (11.5, -3.6) to (22.8, 3.2) m/s in 1/60 s at one place. The cause has not been looked into; a steep front passing the place would do some of this by itself.
- **Two bottoms.** The flow was computed over a flat or gently sloping bottom, not the real one. Under the pocket: 2.5 m against 5 to 11 m at Teahupo'o, 7 m against 12 to 20 m at Mavericks, 7 to 11 m against 12 to 18 m at Nazaré. Pipeline is close, 2.4 against 2.5 to 4 m.

## Limits

- Surface error uses the CPU surface. The lumps the GPU adds to whitewater are not in it.
- Arrows stand on a grid, so something smaller than the grid can fall between them. Use the probe.
- A section can hold more arrows than a phone screen can show. The slice reads best from Channel or Follow.
- Views are for study. They cost 5 to 25 ms of CPU time per frame while playing on the machine above; the wind streaks are the only part meant to stay on.
