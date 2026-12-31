# Jaws (Peʻahi), Maui

Offered since release 18, marked "Early look" (`early: true` in `src/breaks.js`). `?break=jaws` opens it. Its files are fetched only when somebody goes there: `data/floor-jaws.*` (81 kB) and `data/coast-jaws.bin.gz` (105 kB).

The sea bed, the cliffs, the hills and the line the reef breaks along are the place's own. The wave is a stand-in with the sections of Mavericks, until its own has been worked out.

## Map

- Origin of the map: UTM zone 4, E 780945, N 2318374 (20.9445 N, 156.2985 W). +x bears 139 degrees on the grid, 139.97 from true north.
- The wave's origin lies at (-378, -159) on that map, in 15 m, and the wave runs 10.03 degrees to the right of the map's +x: toward 150 true (`FLOORS.jaws`).
- Why there and that way: a wave model (parabolic mild slope, one direction and period at a time, no loss before breaking) was run over this floor. Swell that the buoys see come from 326 at 17 s first breaks within about 50 m of this point once it is 6 to 8 m high offshore, and goes toward 155 there; further west along the front it goes toward 146 to 137, for the reef bends it in from both sides. From 318 the first goes toward 144, from 334 toward 163. So 150 is the middle of a wide range. Smaller waves break first 80 to 130 m further west and 150 to 300 m further in.
- Heights: US Army Corps of Engineers, JALBTCX, 2013 NCMP topobathy lidar of Maui, 1 m, [NOAA Digital Coast 9337](https://www.fisheries.noaa.gov/inport/item/64845). US Government data. Stated error: 9.5 cm on open land, 12.5 cm under plants, 20 cm in shallow water. Zero is local mean sea level. Tides from NOAA station 1615680, Kahului: lowest and highest daily water at -0.34 and +0.35 m.
- Not surveyed: 1.2 hectares, 0.7 % of the water of the working grid, all of it in the white water at the foot of the cliff. Filled from the sea bed around each hole, with relief copied from the reef further out. Beyond the lidar, in more than 25 m of water in the north-west corner, 10.6 hectares come from NOAA's coarser map (CUDEM, 3.4 m), the step between the two (1.1 m at most) taken up. `floor.origin()` says 'interpolated' for both.
- No sand was found: nowhere is the bottom smooth enough. Where it is rock and where growth covers it, and the colours of both, are by eye.

Two layers: the reef at 4 m, 1340 x 1220 m, and the middle of the cliff with its foot at 2 m. `python3 tools/jaws.py WORK` builds both. `tools/reef.py` holds what the next such place will need too.

## What the survey shows

A ridge runs out from the cliff for about 700 m and ends in a blunt front with two corners. The table gives x, in the wave's axes, where the water first gets shallower than 12, 15 and 18 m, smoothed over 25 m; z is positive to the right, looking to the shore.

| z | -300 | -200 | -100 | -50 | 0 | 50 | 100 | 150 | 200 | 250 | 300 | 400 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 12 m | 529 | 482 | 307 | 230 | 122 | 62 | 108 | 109 | 153 | 350 | 500 | 462 |
| 15 m | 485 | 337 | 162 | 91 | 5 | 40 | -4 | 24 | 87 | 231 | 399 | 411 |
| 18 m | 399 | 270 | 74 | -21 | -33 | -58 | -78 | -1 | 61 | 153 | 286 | 337 |

- To the left the reef runs back at once, about 60 degrees to the crest, and the bed falls to 25 m and more at the side. No channel and no wall end the left; it runs out over deep water.
- To the right the front stays level for some 130 m, then comes the western corner, and behind it the reef runs back at about 70 degrees into the bay, 21 to 29 m deep. From the peak to that corner are 150 to 180 m: about the 200 yards that an account of the place gives (Maui Now, 13 October 2012) between the peak and the west bowl.

The stand-in wave goes right only: `angle: 35` for the front, then three times as steep from 140 to 170 m on (`fast` and `after` in `src/kinds.js`). `LINEUP.jaws` holds the small lumps of the 15 m line, without the two corners, at 0.3 of their size so that the line never runs backwards.

`seaward: 300`: a wave twice as high breaks where it is twice as deep; the 30 m line lies about 300 m outside the 15 m line. Median depth where it breaks, over 13 waves, z from 0 to 200:

| Size | Depth |
|---|---|
| 50 % | 8 to 12 m |
| 100 % | 12 to 14 m |
| 145 % | 19 to 20 m |

Beside the reef the wave runs on unbroken over the deep water and breaks before the foot of the cliff, some 65 m from the waterline in 3 to 5 m of water, its crest 3 to 6 m above the still water at 100 % (`onward: 98`, see docs/KINDS.md). Chosen, not calculated.

White water runs on over the ridge and ends at the foot of the cliff: `beach` puts the waterline at x = 700, which is right to 45 m between z = -60 and 380.

## The land

Hills from USGS 3DEP (1/3 arc second) and colours from Sentinel-2, as in docs/COAST.md: five clear winter scenes near, two for each tile far. For many scenes the catalogue is wrong about whether ESA's offset of 1000 has been taken off; `tools/coast.py` now looks at the darkest pixels instead. The cliffs face north and lay in shade every time, so where the ground is steep they get the brightness of the plants around them. Haleakalā stands 27 km off at bearing 169, 3053 m in our map and 3055 m in truth; Puʻu Kukui of West Maui 30 km off at 258, 1759 m and 1764 m.

The cliffs are 33 to 55 m high. The people and trucks on top are invented; the rim they stand along is the survey's. Few trees stand near the rim, more in the gulches. Kinds and sizes by eye.

## Light and wind

Half past nine in the morning, solar time, in the middle of January: the sun stands 34 degrees high over the land and lights the face, and the cliffs, which look north, lie in shade. Good wind blows off the land from the south-east; the trades come from the east-north-east, along the wave. Directions from descriptions, speeds are a judgement.

## Open

- The wave itself: sections, kinds, the left, the bend of the crest along the front.
- Everything by eye above, beside photographs; first the cliffs, which may still be too dark and too green in the morning shade: bare red-brown earth shows on them in places.
