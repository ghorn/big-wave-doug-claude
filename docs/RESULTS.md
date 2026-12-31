# Measured results

## iPhone, the new water, 27 December 2026, evening

Version `bd694f851a0e` (the first playable build), same phone, screen, camera and order as below. Still the lab's test: the wave alone, without the rider, the ride or the game's cameras. The person playing reports that the game runs worse than this.

| Break | Low, fps / cost | Medium, fps / cost | High, fps / cost | Medium again after high, cost |
|---|---|---|---|---|
| Teahupo'o | 60.0 / 8.3 ms | 60.0 / 9.9 ms | 20.2 / 43.7 ms | 26.3 ms |
| Pipeline | 60.0 / 6.3 ms | 60.0 / 9.3 ms | 20.5 / 43.3 ms | 27.0 ms |
| Mavericks | 60.0 / 10.5 ms | 29.7 / 44.8 ms | 12.8 / 66.9 ms | 45.5 ms |
| Nazaré | 60.0 / 10.4 ms | 26.1 / 34.5 ms | 17.2 / 52.0 ms | 34.8 ms |

A medium frame taken apart, in ms, after the high runs:

| Break | Total | Wave shape | Water shading | Spray | Sky | Fixed | Total at half resolution |
|---|---|---|---|---|---|---|---|
| Teahupo'o | 26.0 | 4.6 | 18.4 | 1.7 | 0.6 | 0.8 | 14.2 |
| Pipeline | 27.0 | 4.3 | 18.3 | 3.3 | 0.5 | 0.7 | 14.7 |
| Mavericks | 43.6 | 5.5 | 34.1 | 3.1 | 0.1 | 0.8 | 23.6 |
| Nazaré | 33.5 | 5.3 | 24.9 | 2.0 | 0.5 | 0.8 | 16.3 |

- Against the table of version `664d1b9a9680`, taken in the same order, medium costs 2.7 to 3.8 times as much and its water shading 4.6 to 5.5 times. Counts of work on a computer had said 1.5 to 2.1 times: they understate it.
- Medium at Teahupo'o and Pipeline rose from about 10 to about 26 ms after the high runs. The phone's state changes the result by nearly three times, so a short cool run says little about a session of play.
- High is not usable on this phone at any break, medium not at Mavericks and Nazaré.

## iPhone, 27 December 2026

Reported from the in-app benchmark (Adjust, Performance, Measure this device). Apple GPU, 402 x 812 points at 3x, 60 Hz, installed on the home screen, Follow camera, 3.5 s per run, order low, medium, high.
`cost` is the time to draw one frame back to back with a forced finish. It shows the work behind the 60 fps ceiling and is an estimate.

Version `02ce2c2d1afe`, before the drawing-work reductions:

| Break | Low, fps / cost | Medium, fps / cost | High, fps / cost |
|---|---|---|---|
| Teahupo'o | 60.0 / 4.6 ms | 59.9 / 17.1 ms | 30.0 / 25.4 ms |
| Pipeline | 60.0 / 4.5 ms | 54.0 / 15.5 ms | 34.6 / 22.9 ms |
| Mavericks | 60.0 / 4.6 ms | 34.5 / 23.7 ms | 29.0 / 27.1 ms |
| Nazaré | 60.0 / 3.7 ms | 40.8 / 19.9 ms | 30.9 / 25.0 ms |
| Canvas | 402 x 812 | 603 x 1218 | 804 x 1624 |

Main-thread JavaScript was 1 ms median and 2 ms at the 95th percentile in every run (Safari rounds its clock to 1 ms), so the limit is the GPU.

## iPhone, after the drawing-work reductions

Same phone, screen, camera, order and run length. Version `664d1b9a9680`, one run.

| Break | Low, fps / cost | Medium, fps / cost | High, fps / cost |
|---|---|---|---|
| Teahupo'o | 60.0 / 4.2 ms | 60.0 / 4.7 ms | 60.0 / 14.7 ms |
| Pipeline | 60.0 / 4.0 ms | 60.0 / 4.9 ms | 60.0 / 14.7 ms |
| Mavericks | 60.0 / 3.6 ms | 60.0 / 6.3 ms | 41.0 / 19.0 ms |
| Nazaré | 60.0 / 5.9 ms | 60.0 / 6.0 ms | 52.8 / 15.5 ms |

- Medium went from 35-60 fps to 60 fps on every break; its cost fell by a factor of 3.2 to 3.8. High's cost fell by a factor of 1.4 to 1.7.
- Low on Nazaré cost more than before (3.7 to 5.9 ms) while the other three fell. One run cannot say whether that is noise.
- Main-thread JavaScript averaged about 1.3 to 1.9 ms a frame, the largest part (0.5 to 0.9 ms) being the visibility check.

Taking a medium frame apart, by leaving parts out:

| Break | Total | Wave shape | Water shading | Spray | Sky | Fixed | Total at half resolution |
|---|---|---|---|---|---|---|---|
| Teahupo'o | 9.7 | 2.3 | 4.0 | 0.4 | 2.0 | 1.0 | 5.1 |
| Pipeline | 8.5 | 2.0 | 3.3 | 0.3 | 2.0 | 0.9 | 4.3 |
| Mavericks | 11.5 | 2.4 | 6.8 | 0.0 | 1.7 | 0.7 | 6.4 |
| Nazaré | 9.5 | 1.7 | 5.5 | 0.3 | 1.3 | 0.8 | 5.0 |

Use these as shares, not absolute times: the totals are 1.6 to 2.1 times the medium cost measured earlier in the same run. The breakdown ran last, after the high-mode tests. The phone may have slowed down by then, or the method may add time; this run cannot tell which. The same doubt applied to high, which ran after medium. The next run settled it.

## iPhone, same drawing code, later the same day

Version `f87618bb771b`. Only the benchmark itself changed from `664d1b9a9680`.

| Break | Low, fps / cost | Medium, fps / cost | High, fps / cost | Medium again after high, cost |
|---|---|---|---|---|
| Teahupo'o | 60.0 / 4.7 ms | 60.0 / 5.8 ms | 57.4 / 4.7 ms | 5.7 ms |
| Pipeline | 60.0 / 4.3 ms | 60.0 / 6.1 ms | 60.0 / 6.2 ms | 5.5 ms |
| Mavericks | 60.0 / 5.5 ms | 60.0 / 7.1 ms | 60.0 / 7.2 ms | 6.8 ms |
| Nazaré | 60.0 / 4.9 ms | 60.0 / 6.3 ms | 60.0 / 7.4 ms | 7.0 ms |

- High cost 14.7 to 19.0 ms in the previous run and 4.7 to 7.4 ms in this one, with the same drawing code. The phone's own state changed the result by a factor of 2 to 3. Heat, charging and clock speed are candidates; nothing here identifies which.
- Medium did not slow down after high this time.
- Low, medium and high cost nearly the same although high draws four times the pixels of low. The likely reason is that the GPU lowers its clock when it has little to do, so a cost in ms does not measure work on its own.
- Teahupo'o in high had one 110 ms gap and six late frames. It was the first run after the switch to high.

Share of a high frame, in ms:

| Break | Total | Wave shape | Water shading | Spray | Sky | Fixed |
|---|---|---|---|---|---|---|
| Teahupo'o | 5.2 | 1.1 | 2.1 | 0.5 | 1.0 | 0.5 |
| Pipeline | 5.3 | 1.3 | 2.2 | 0.6 | 0.8 | 0.5 |
| Mavericks | 5.5 | 1.2 | 2.8 | 0.5 | 0.8 | 0.3 |
| Nazaré | 6.0 | 1.3 | 2.7 | 0.7 | 0.8 | 0.6 |

What follows: plan for the slow state, not the good one. A frame that costs 6 ms on a good day must be assumed to cost up to about 18 ms on a bad one. A four-minute test is now in the app (Adjust, Performance, Four-minute test) and has not been run on a phone yet.

### Changed since that run, not measured on a phone

Measured in Node on a shared, busy computer; read them as before against after.

- Working out which water is in view: 0.41 to 0.84 ms a frame before, 0.12 to 0.29 after. Each crest is computed once instead of three times.
- Building the high mesh: about 15 ms before, 10 after, with the same triangles. It is now kept, so later switches build nothing. Whether this was the 110 ms gap is not known.
- The game measures itself (`src/play/measure.js`, Options, or `play.html?bench=1`, `short` or `compare`): the frame a player gets, with a scripted thumb and a fixed seed, in every preset and then warm with the player's own settings, and each graphics option on its own against those settings.
- Nothing about the picture changes by itself any more: the automatic resolution is gone from both pages. What is drawn follows from the graphics options alone (`src/graphics.js`): preset, sharpness, frame limit, mesh, spray, and switches that leave a part out of the water's shader or a pass out of the frame. In a software renderer, not a phone, on medium: without fine foam a frame costs 20 to 25% less, without fine ripples 20 to 23%, without hiding repeats 25 to 34%, without all of them and the rest 68 to 71%.
