# Waimea Bay: the wave

Its ground, coast and chart: docs/WAIMEA.md. Hidden for now: `index.html?break=waimea`, `play.html?break=waimea`. x points 125.34 degrees true, z to the right as seen from the sea.

## A drop, a shoulder, a channel

- **Measured (the map):** off the point a ledge 9 to 14 m deep lies nearly level across the wave for some 150 m and stops 105 to 125 m right of the peak. Beside it lie 14 to 15 m of water over sand. So `reach` is 125 and `channel` 40, and the wave goes fat there.
- **Computed:** in the wave model of docs/WAIMEA.md the biggest waves reach the ledge's end 4 to 5 s after the peak. Here the middle of 45 waves of the main kind takes 5.2 s for 120 m.
- **Measured (the buoy):** hours with 4 m of swell or more and a peak period of 12 s or more, NDBC 51201 off Waimea, 2017 to 2024: from 306, 321 and 345 degrees at 10, 50 and 90%. That is `swell`.
- **Read:** breakers at Waimea are "roughly 30% lower than in zones of maximum refraction on outer reefs" (University of Hawaii Sea Level Center, https://uhslc.soest.hawaii.edu/outreach/vary/why_surf_varies.html).
- **Only from summaries of a web search, the pages themselves could not be opened** (Surfline, Red Bull, Yeti, Surfer Today): the ledge makes a late drop that is nearly a free fall; after it comes a flat shoulder; it is a right, and a left that goes towards the rocks is hardly ever ridden; the contest there wants 20 feet on the Hawaiian scale, some 30 feet of face and more.
- **Not found:** the length or duration of a ride, and the size at which the bay closes out.

## The closeout

Beyond the ledge the 16 m line runs level across the whole bay. The solved lip is thrown over a depth of about the wave's own height from crest to trough, so a wave of some 16 m closes out the bay. That is inferred, not reported. The kind `closeout` makes up 1.5% of the waves at 100% and grows to 21% at 145%, at the usual swell.

## The solved sections

`waimea-a` and `waimea-b` in `tools/sections.mjs`: slope 1 in 10, the mean of five lines across the ledge between 14 and 10 m of depth. Shelf, height and the dip of the water ahead are chosen out of 36 trials. `toe` puts the landing of both lips on the same column.

| When the lip lands | waimea-a | waimea-b |
|---|---|---|
| Tube, length to width | 2.53 | 2.32 |
| Width, in crest-to-trough heights | 0.32 | 0.39 |
| Area, in heights squared | 0.18 | 0.25 |

- After the landing nothing is solved. How long the tube stays open (`PROFILE`) and how high the splash goes (`SPLASH`: as high as at Jaws, in units of L) are assumed.
- Own files, 0.36 MB together, fetched when somebody picks this place.

## Size

At 100% the wave stands about 12 m from crest to trough as its face goes upright, over about as much water. Rides start on a face of 7.5 m at 70%, 10 m at 100%, 15 m at 140% (middle of 6 seeds each). Towed in, with Learn and no hand on the controls, a rider stood 8.5 to 9.2 s over 112 to 141 m (middle of 16 starts, two seeds at each of 70, 100 and 140%); 84 of 96 went right.

## Chosen

Shares, sizes and angles of the kinds; the size at 100%; how uneven the lip is (`LINEUP`, but for the lumps of the reef, which are the map's); foam and spray.

## Known limits

- Peel angle under 30 degrees, largest size, west swell: the reef is only 125 m long and a clean wave is over in under 3.5 s, so the rule that ends a lull with a wave worth riding cannot always be kept. The slider rests at 32.
- The shore break at the beach is not made yet.

## Building the data

```
node tools/solve.mjs --only waimea-a,waimea-b && node tools/bake.mjs waimea
```
