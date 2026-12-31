# Sunset Beach

The step between Steamer Lane and Rincon on one side and Pipeline and Waimea on the other: a long right over reef with faces of 4 to 5 m, a wall that stands up and folds, a wide shoulder, and a channel to end in. Measured, said and chosen are kept apart below.

## Measured
- Bottom: USACE JALBTCX lidar of 2013, 1 m, local mean sea level (NOAA Digital Coast 9365, US Government data). 0.5% of the map had holes and is filled. The map's +x bears 150 from true north; (0, 0) lies at 21.681968 N, 158.041132 W, on the corner of the reef off the point.
- The reef line: the 5, 5.5 and 6 m lines run at 46, 43 and 41 degrees to a swell from 330, so at 52, 49 and 47 degrees to one from 336, over some 320 m; then comes the sand channel. The waves here run toward 156 (`turn` 6). `angle` is 55, a little more: see the next line.
- J. R. Walker, R. Q. Palmer and J. K. Kukea, Recreational surfing on Hawaiian reefs (1972), table 1 (https://icce-ojs-tamu.tdl.org/icce/article/download/2894/2558/12435; read by a colleague of this work, not by the writer of this page): at Sunset a breaker of 15 ft (4.6 m), 16 s, had a peel angle of 65 degrees, the surfer made 33 ft/s (10 m/s), and it plunged and spilled by turns; one of 18 ft had 40 degrees and was not ridden. 55 lies between the survey's line and that ride.
- Depth under that line: 4.8 to 5.9 m, shallowest from 150 to 250 m along, which is where the inside bowl is put.
- Past the peak, toward the point, the line lies further out, 0.41 m for every metre along; `back` is -0.44. So the wave breaks there first and white water runs one way only, as at Steamer Lane.

## Said
- Surfline's guide (https://www.surfline.com/travel/zones/north-shore-oahu/surf-guide/sunset-beach-oahu-north-shore/5842041f4e65fad6a770888d), read through a search and not on the page itself: best with a swell from 300 to 340; swell from further west feeds the West Peak; the Inside Bowl is an end section some 200 m offshore.
- No measured length of ride was found.

## Computed
- Sections `sunset-a` and `sunset-b` (tools/sections.mjs), the solver's own runs. In the everyday one the lip lands about half way down the face. The `hollow` of a wave mixes the two.
- Height of the face, trough to crest, over 13 waves: 3.5 to 5.2 m on the usual wall, 3.8 to 5.9 m at the west peak, 2.4 to 3.1 m on the small ones between sets.
- Speed: the crest runs at 9.2 m/s. The break moves along the crest at 6 to 7 m/s, 8 to 10 in the first 40 m, and over the ground at 10.4 to 11.3 m/s, 12 to 13 in the first 40 m. The surfer of 1972 made 10. For 10 the angle would have to be 67.
- A wave breaks for 44 to 51 s along the reef, 30 s from the west peak.

## Chosen, without a source
The kinds of wave, their shares and sizes; how uneven the wave is (the lumps of the 5.5 m line of the map, a third as high, and the rest by eye); water, wind and chop; how long the foam lasts; how long the small tube stays open (`PROFILE`), how high the splash goes; how much air gets out through the torn lip (`leak` 0.03: a weak puff of spit on one wave in five, where a tube as tight as at Pipeline blew three times on every wave, as hard as Waimea); the crowd and the birds. The light is three in the afternoon in the middle of January.

## Riding it
A pilot that steers for the marked line, help on Learn, semi-gun, 24 waves at each of two strengths of the thumb, rides cut off at 30 s: towed in 20 s (from 7 to 30), lying down 22 s (from 7 to 30). With the angle at 51 it was 20 and 13: the break caught him after a lying start. The gun and the shortboard stood 22 and 19 s towed. Suggested: the semi-gun behind the ski, the gun 9'0" with his own arms, for on the semi-gun he gets into the wave but seldom stays up. A start may not lie in the last 60% of the way to the channel (`AHEAD` in src/play/spots.js), or a ride is over before it has begun.

## Files
`python3 tools/sunset.py WORK`, then `node tools/sunset.mjs WORK`, for data/floor-sunset.json and .bin.gz: 26 MB of map tiles are fetched into WORK.
`node tools/solve.mjs --only sunset-a,sunset-b`, then `node tools/bake.mjs sunset`, for data/sections-sunset.bin.gz and data/flow-sunset.bin.gz.

## Open
An early look. Not yet checked: the played motion on a real phone, and the cost on a real graphics chip. There is no list of waves for paddling in (src/play/paddles.js).
