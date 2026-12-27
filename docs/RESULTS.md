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
