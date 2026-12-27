# Measured results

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

Use these as shares, not absolute times: the totals are 1.6 to 2.1 times the medium cost measured earlier in the same run. The breakdown ran last, after the high-mode tests. The phone may have slowed down by then, or the method may add time; this run cannot tell which. The same doubt applies to high, which ran after medium. Later versions of the benchmark repeat medium after high to settle it.
