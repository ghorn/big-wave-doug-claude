# Waimea Bay, O'ahu

Offered since release 18, marked "Early look" (`early: true` in `src/breaks.js`). `?break=waimea` opens it. Its files are fetched only when somebody goes there: `data/floor-waimea.*` (58 kB) and `data/coast-waimea.bin.gz` (97 kB).

The sea bed, the shore, the hills and the line the reef breaks along are the place's own. The wave is a stand-in with the sections of Mavericks, until its own has been worked out.

## Map

- Origin of the map: UTM zone 4, E 596510, N 2393727. +x bears 125 degrees on the grid, 125.34 from true north, and the wave runs the same way.
- The wave's origin lies at (-25, -20) on that map, in 11 m (`FLOORS.waimea`).
- Why there and that way: a wave model (parabolic mild slope, one direction and period at a time, heights averaged over 10 degrees to either side, no loss before breaking) was run over this floor. Waves 5 to 7 m high offshore, 17 s long, from 310, 320 and 330 degrees break here going toward about 122, 129 and 135.
- Heights: US Army Corps of Engineers, JALBTCX, 2013 NCMP topobathy lidar of Oahu, 1 m, NOAA Digital Coast 9365. US Government data. Zero is local mean sea level.
- Not surveyed: about 1000 m2 of the sea, 0.07 %, in the shore break; the sea bed around each hole is carried across. And the river behind the beach, whose water the lidar did not see through: drawn as low wet ground at 0.3 m. `floor.origin()` says 'interpolated' for both.
- Sand where the bottom is smooth, reef where it is rough. The colours are by eye.

Two layers: everything at 4 m, 1244 x 1276 m, and the point's shore at 2 m. `python3 tools/waimea.py WORK` builds both.

## What the survey shows

x, in the wave's axes, where the water first gets shallower than so many metres, smoothed over 25 m; z is positive to the right, looking to the shore.

| z | -150 | -100 | -50 | 0 | 50 | 75 | 100 | 125 | 150 | 200 | 300 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 6 m | 83 | 86 | 72 | 139 | 216 | 470 | 469 | 470 | 469 | 467 | 466 |
| 10 m | -28 | -15 | 22 | 2 | 41 | 32 | 61 | 338 | 342 | 349 | 343 |
| 12 m | -43 | -38 | 5 | -9 | 31 | 17 | 36 | 224 | 230 | 258 | 242 |
| 16 m | -145 | -131 | -53 | -84 | -69 | -43 | -17 | 2 | 37 | 35 | 17 |

- The reef off the point ends in a ledge, nearly level across the wave, and stops 105 to 125 m to the right of the peak. Beside it lie 14 to 15 m of water over sand: the wave goes fat there. `reach: 125`, `channel: 40`. The reef line ends there too: past it a steep line is laid flatter, so that it stays seaward of the beach (`pastReef()` in `src/field.js`, for Jaws as well). Before, the line of the small waves, 62 to 68 degrees as the survey has it, was drawn on in a straight line and reached the sand 260 m from the peak: from there on they ran up the beach unbroken. Now they break 17 to 37 m from the waterline. With the slider for the peel angle at 60 and more a small wave's line still meets the beach within the reef, or nearly.
- In the model the biggest waves break first at the peak and to its left, and 4 to 5 s later at the ledge's end: about 28 to 32 degrees. `angle: 32`.
- Smaller waves pass the ledge and break further in, left of z = 50.
- Beyond the ledge the 16 m line runs level across the whole bay: waves large enough for that close it out. That is the kind `closeout`: about one wave in forty at 100 %, one in four at 145 %.

Median depth where the stand-in breaks, over 13 waves, z from -25 to 100: 7 to 9 m at 50 %, 9 to 13 m at 100 %, 14 to 15 m at 145 %.

The part of the wave right of the ledge runs on through the bay without breaking and breaks on the beach, 45 to 50 s after the peak: `onward: 48`, see docs/KINDS.md. At 100 % its crest stands 4 to 6 m above the still water there, some 40 m from the waterline in about 3 m of water. The shore break is known for being heavy; this height and place are the model's, not measured. In truth a wave loses height as it bends into the bay, so it may be too high.

White water ends at the beach: `beach` gives a line at x = 564 to 566 from z = 90 to 240, going back to 559 at 350. Between z = 120 and 350 it lies up to 11 m seaward of still water: a big wave draws the water down before it, and with the line further up the lip fell behind a strip of dry sand. To the left of that its line runs back over the rocks of the point, only roughly.

## The land

Hills from USGS 3DEP (1/3 arc second) and colours from Sentinel-2, as in docs/COAST.md, but from few pictures: four clear winter scenes near, two far, one square of the satellite's map. 23 % of the far land that can be seen, the hills east of 157.94 W and a strip just behind the coast, has no picture and got the middle colour of its kind of land cover. Mount Ka'ala stands 17 km off at bearing 207.

The road round the south side, the beach and the level ground above the road on the point are the survey's. By eye, or invented: the tower of the mission and that it stands on that ground, the people, all sizes, trees and houses.

## Light and wind

Half past nine in the morning, solar time, in the middle of January: the sun stands 34 degrees high over the valley and lights the face. Good wind blows out of the valley from the east-south-east; the trades come from the east-north-east. Both are a judgement.

## Open

- The wave itself: sections, kinds. The shore break has the usual lip, not one worked out for a steep beach, and little white water runs up the sand after it.
- Everything by eye above, beside photographs.
