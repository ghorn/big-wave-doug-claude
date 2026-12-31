# Doug's Ditch

A wave pulled along a straight canal by a machine: always the same height, the same shape and the same speed, no wind, no chop, no sets and no second wave in view. For trying out boards, physics and controls, and for fun. Open it with `play.html?break=ditch`; it is hidden from the list until the place around it is built.

The wave is ours, not a copy of any wave pool. Everything here is chosen, nothing is measured on a real pool.

## Why it can stand still

A wave runs toward the shore at `C` and breaks along the crest at `C / tan(angle)`. Somebody who moves with both sees the same water shape for as long as the canal lasts. In the numbers of `src/field.js` this holds within 1 cm over 5 minutes, at faces of 0.5, 2 and 8 m and at 30, 45 and 60 degrees; `tests/ditch.test.mjs` checks it. The centimetre comes from the rounded beginning of the reef line and shrinks the further along he is.

So the slope under him depends only on how far ahead of the lip he stays. The steepest part of the face, degrees from level, by the distance from where the lip lets go, in units of the wave's scale (the face is half of that), at medium hollow (`node tools/ditch.mjs`):

| angle | at the lip | 0.5 | 1 | 1.5 | 2 | 3 | 4 |
|---|---|---|---|---|---|---|---|
| 30, fast | 58 | 74 | 58 | 50 | 42 | 31 | 25 |
| 45 | 47 | 67 | 49 | 37 | 29 | 22 | 18 |
| 60, slow | 48 | 60 | 37 | 26 | 21 | 17 | 19 |

Everything grows with the size by Froude's rule: lengths with the height, speeds with its root. A 2 m face at 45 degrees runs along the canal's crest at 8.9 m/s, one of 8 m at 17.7.

## In the code

- `made: true` in `src/breaks.js`: no survey and no hills are fetched; the bottom is level, and as deep for the wave at every size. `set`: no sets, no roughness, no lulls.
- `LINEUP.ditch` in `src/lineup.js`: every lump is 0, so no two metres differ.
- The two solved sections are Pipeline's.
- `Scout.made()` in `src/play/spots.js`: nothing is searched. Every start is alike: 40 s after the wave began, some clock units before the lip, with the speed and the heading at which the shape itself moves. Who holds those has the picture stand still.
- `src/play/ditch.js`: the four dials and what they say. In the address: `face` (m, 0.5 to 15), `near` (clock units before the lip, 5 to 0.5), `angle` (65 to 25 degrees), `hollow` (0 to 1).
- `canal(F)` in `src/play/ditch.js`: where the canal lies, for the place built around it. Highest water anywhere 0.82 of the face over still water, at the lip; lowest 0.23 under it (hollow 0 to 1, 25 to 65 degrees).
- One wave comes every 900 s and the wall is 9 km long. The earlier one is kilometres further in.
