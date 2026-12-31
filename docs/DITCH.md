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
- He begins three quarters down the front, where the slope is gentler. At the start his board is level across the slope; with Bite and no thumb it lies down flat on the water within half a second, and the less slope there is, the less that throws him. Over 5 s at expert with Bite, 40 and 60 degrees, no thumb and a simple steering one: from 4 m of face up every start holds; at 2 m most do for 3 to 5 s; at 1 m and less he mostly falls within 1 to 2 s from any height on the face. With the older lean controls and no thumb he stayed up at 0.8 m, so that is the controls on small waves. First setting: 4 m, 40 degrees, the least hollow.
- `src/play/ditch.js`: the four dials and what they say. In the address: `face` (m, 0.5 to 15), `near` (clock units before the lip, 5 to 0.5), `angle` (65 to 25 degrees), `hollow` (0 to 1).
- `canal(F)` in `src/play/ditch.js`: where the canal lies, for the place built around it. Highest water anywhere 0.82 of the face over still water, at the lip; lowest 0.23 under it (hollow 0 to 1, 25 to 65 degrees).
- One wave comes every 900 s and the wall is 9 km long. The earlier one is kilometres further in.

## The slope without a picture

`tools/sheet.mjs`, for node only: water running up a slope that stands still, for the controls and the hull. `new Sheet({ slopes, speed, round, crest, deep })` is a field like any other to the game and the ride; `stand(F, { ahead, heading, high, speed, board })` gives the game with him on it. The words for each are at the top of the file.

- Slopes of constant angle, one or several above each other, with round bends between them: `[[15, 1.5], [40, 6]]` is 15 degrees up to 1.5 m, then 40 up to 6 m. No lip, no foam, no wind; the same along the whole length and for ever.
- The water loses speed uphill as a thrown body does. Below the surface it is the same as on it, which is wrong in tight bends of deep water.
- Start him with `ahead: 1.5`, on the level water before the foot. He falls back, comes up the round foot and settles there by himself: with no thumb he stays for 8 s and more at 30, 45 and 60 degrees. Put straight onto 45 degrees (`high`) he falls within a second: that start is not settled.
- The foot decides how heavy he gets. A radius of 2 m at 10 m/s costs him his legs; left to itself it is as wide as the height allows.
