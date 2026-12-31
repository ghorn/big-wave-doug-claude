# Pe'ahi (Jaws): the wave

Its ground, coast and chart: docs/JAWS.md. Hidden for now: `index.html?break=jaws`, `play.html?break=jaws`. x points 150 degrees true, z to the right as seen from the sea.

## Right and left from one top

- **Said:** "It is an A-frame peak and the left and right are ride-able"; the right peels "about 200 yards until it hits the west bowl end section" (Maui Now, 13 October 2012, https://mauinow.com/2012/10/13/worlds-best-paddle-huge-jaws-for-2-days-in-a-row/). `reach` is 183 m.
- **Measured:** left of the top the 12, 15 and 18 m lines run in at 57 to 61 degrees to the crest for 200 m, and beyond that the bed only goes on falling: no channel and no wall. Right of it they lie almost level for 130 m, turn a corner at 150 to 180 m and end in a bay 21 to 29 m deep.
- **So:** `back: 1.7` lets the left fall away at 58 degrees. The right starts at 38 to 48 and runs faster from 90 to 120 m on. No kind is made for the left: every wave breaks to both sides. Middle of 46 waves of the main kind at 100%: the right breaks 160 m in 7.9 s, the left 120 m in 10.3 s.
- **Not found:** a source for the length, the end or the speed of the left.

## The solved sections

`jaws-a` and `jaws-b` in `tools/sections.mjs`: slope 1 in 8, as the lidar has it over the last wave length L (25 m) before the lip is thrown. Wave height and the dip of the water ahead are chosen, out of some 500 trials, so that the lip is thrown over the climb and comes down as one clean sheet.

| When the lip lands | jaws-a | jaws-b | mavericks-a | mavericks-b |
|---|---|---|---|---|
| Tube, length to width | 2.07 | 1.83 | 2.27 | 2.35 |
| Width, in crest-to-trough heights | 0.46 | 0.51 | 0.40 | 0.39 |
| Area, in heights squared | 0.30 | 0.33 | 0.25 | 0.25 |

- Mead and Black (2001), as quoted at https://escholarship.org/content/qt6h72j1fz/qt6h72j1fz.pdf, give length to width = 0.065 X + 0.821 on a bed that climbs 1 in X: 1.3 to 1.9 here. The real tube may be rounder still. No measured tube of Jaws was found.
- The tank's shelf is 0.50 and 0.43 L deep, the reef's 0.58 to 0.62. On a deeper shelf the tube came out narrower, or the wave did not break on the climb.
- After the landing nothing is solved. How long the tube stays open (`PROFILE`) is assumed.
- Own files, 0.37 MB together, fetched when somebody picks this place. Channels are rounded as for Steamer Lane.

## Size

At 100% the wave stands about 13 m from crest to trough as the lip is thrown. Rides start on a face of 9 m at 70%, 12 m at 100%, 17 m at 140% (middle of 6 seeds each).

## Chosen

Shares, sizes and angles of the five kinds; the size at 100%; how uneven the lip is (`LINEUP`, but for the lumps of the reef, which are the map's); chop, foam, colours, crowd. Swell (317 to 347 degrees for 10 to 90% of the big days at the Pauwela buoy) and the trade wind (65 degrees, Kahului harbour) are measured.

## Known limits

- Peel angle under 26 degrees, largest size, west swell: a clean wave is over in under 3 s, so the rule that ends a lull with a wave worth riding cannot be kept. The slider rests at 44.
- Just before it breaks, the water on the left runs 15 degrees off the line of the crest, 7 when the lip is thrown. The surface still moves with the water within 1.4%.
- In the last tenth of the time before the tube shuts, its roof and its floor pass through each other's place at up to 2 m/s against the water they show: 7% of the surface's own motion, 2 to 5% at any other moment. It is inside the closed tube.

## Building the data

```
node tools/solve.mjs --only jaws-a,jaws-b && node tools/bake.mjs jaws
```
