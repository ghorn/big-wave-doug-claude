# Rincon

The step up from Steamer Lane: a long right point over cobble between Santa Barbara and Ventura, with a face of 2 to 3 m. Measured, computed and chosen are kept apart. An early look.

## Measured
- Bottom: USGS CoNED model of Southern California, 1 m (NOAA Digital Coast 8658). NOAA Digital Coast 2616, the same survey with its holes open, tells what was surveyed from what was filled in: near the breaking line about 79% was surveyed.
- Zero is mean sea level, 0.807 m above NAVD88 (NOAA station 9411340, Santa Barbara). Mean lower low water is 0.85 m below it, mean higher high water 0.79 m above.
- Slope across the breaking line, from 4 to 2.5 m of water, at eleven places over 200 m: 1 in 29 to 1 in 40, once 1 in 20.
- The reef line follows the 3.3 m line of the map: 45 degrees off the crests, within some 15 m, for the first 250 m; then it bends into the cove.

## Computed
- Sections `rincon-a` and `rincon-b`: the solver's own runs on slopes of 0.03 and 0.04. Energy drifts by 0.4%, mass by 0.9%. Made by `node tools/solve.mjs --only rincon-a,rincon-b`, then `node tools/bake.mjs rincon`.
- Where he begins, since release 43: behind the ski or pushed 13 to 24 m from where the wave breaks first, off the mouth of the creek (Rivermouth). Of the three places where people take off it is the uppermost at which this wave breaks: Indicator lies farther up and has no wave here, and from the top of the Cove three quarters of the wall is behind him. The seconds in the tables below are from the starts of before.
- At 100%, twelve waves of each kind. Face: trough to crest as it stands upright. Speed: of the landing lip along the wave, the middle one for each 50 m from the peak.

| kind | share | face, m | lip runs, s | speed along, m/s |
|---|---|---|---|---|
| point wall | 0.55 | 2.5 to 2.9 | 35 to 41 | 9.1, 8.0, 8.1, 6.5, 5.5, 4.5, 3.9 |
| soft shoulder | 0.20 | 2.1 to 2.7 | 38 to 44 | 10.7, 7.2, 7.2, 5.9, 5.7, 4.7, 4.0 |
| section to outrun | 0.15 | 2.5 to 3.2 | 21 to 24 | 9.7, 8.6, 8.5, 7.6, 11.1 |
| small one | 0.10 | 1.5 to 2.0 | 30 to 36 | 22.6, 7.8, 7.4, 6.6, 6.5, 5.1 |

  The first 50 m are where the peak goes over nearly at once. The fastest tenth is quicker: for the point wall 21, 12.6, 11.5 m/s in the first three stretches.
- The point wall breaks over 2.8 to 3.6 m of water on the map, 4.2 at its end; the section to outrun over 3.1 to 4.8 m. On the far side of the peak, where nobody rides, it is 2.2 to 3.6 m.

- Paddling in, to choose: from the top of the Cove, 225 to 257 m along from where the wave breaks first, and the page says so under Paddle in. That it lies there is our reading: three quarters of the wall are behind him, and the reef line bends into the cove after 250 m. Not from the Rivermouth, because there his arms get him in too late. At 100%, longboard, Expert under Bite, three simulated hands, 8 to 12 waves, seconds counted to 16, medians:

| start | m from the peak | lip after he stands, s | rides, s |
|---|---|---|---|
| on the rope | 23 | 3.5 | 11.6 |
| paddled | 0 to 80 | 1.4 to 1.5 | 4.8 to 5.3 |
| | 120 | 1.6 | 6.5 |
| | 180 | 2.1 | 10.5 |
| | 240 | 2.2 | 13.6 |

  Those numbers are from before the frame (docs/FRAME.md). Up to 120 m along he never stood sooner than 2.9 s before the lip (330 starts).
  The list (`src/play/paddles.js`) was searched on release 48.1: 378 starts, both boards, every size, 10 to 12 waves each. Five hands ride every one of them for 6 s or more, all but one with the thumb down from the first stroke: at Expert, "as the hill allows" on, the thumb right at the rim until he points 45 degrees along; three gentler ones aiming at 35, 40 and 50; and a still thumb at Learn. He stands at .67 of the height, 2.3 s before the lip (medians).
  Hands that had no part in the search, on 93 of these starts (both boards at 70, 100, 125 and 145%), 6 s or more: aiming at 30 degrees 93; at the rim until 60 degrees 86; at the rim, but only .6 s after he stands, 54; at Learn with no thumb at all 36. Before the rule for a slow, long board the thumb at the rim held in 33 of 90.

## Riding it
Seconds he stands, at most 30 were counted, at 100% with help at Learn, a computer's thumb. Towed: 36 waves, tools/steer.mjs. Paddled: 20 waves, half a thumb held along the wave.

| board | towed, steering: mean, 20 s or more | towed, full thumb held: mean | paddled: mean |
|---|---|---|---|
| longboard | 26.8, 28 of 36 | 26.7 | 22.9 |
| funboard | 26.8, 29 of 36 | 26.8 | 23.3 |
| shortboard | 22.8, 20 of 36 | 24.2 | 16.4 |

Other sizes, with Learn, 24 waves towed and 16 paddled, mean seconds. Towed is steering / full thumb held.

| size | longboard, towed | funboard, towed | shortboard, towed | paddled: longboard, funboard, shortboard |
|---|---|---|---|---|
| 60% | 23.9 / 24.4 | 25.6 / 24.7 | - | 17.1, 18.0, 12.0 |
| 80% | - | 27.2 / 27.3 | - | - |
| 130% | - | 26.3 / 26.5 | 22.4 / 22.9 | - |
| 160% (the slider ends at 145%) | - | 23.2 / 24.3 | 17.5 / 17.3 | 16.7, 16.8, 14.9 |

At 100% with less help, 24 waves towed. Ride: longboard 26.4 / 26.8, funboard 26.5 / 26.6, shortboard 23.2 / 25.0. Raw and Expert: 2.5 to 3.2 on every board, but the computer's thumb only knows how to steer with help, so that says little about a player.

`easy` in src/breaks.js is on, as at Steamer Lane: rides start further from the lip and more along the wave, and he lets the smaller waves pass. Without it the steering longboard stood 11.7 s (12 waves). Forces on board and rider are those of every other place.

## Chosen, without a source
The peel angle within its few degrees, kinds of wave and their shares, where the fast section lies, sizes and sets, how uneven the line is, H and low of the tank runs, whitewater after the landing (`bore`, `tumble`, `tube`), colours, wind, foam life, stone or sand on the bottom (no public map says which). Direction of the waves: west to north-west swell, bent round the point, arriving towards 27 degrees true. How the swell bends was not computed.

**Air out of the tube** (`leak: 0.03`, an estimate: nothing on spit at Rincon was found). It is the open share of the lip that has fallen, through which the air gets out without a blast (docs/SPIT.md); the value is Sunset's. Before, Rincon had none of its own and got 0.008, that of a whole curtain: 3.1 blasts a wave, up to 15 m/s, drawn as a big soft cloud over the crest. Now none in 16 waves, and at most 4 m/s. The rider feels the same air: of 96 towed rides at 100% (longboard and funboard, 16 waves each on Expert without a thumb, on Ride without and with a third of the thumb) 83 stayed the same to the last bit, 12 ended less than 0.1 m from where they had, one went on 0.3 s longer.

## Open
No measured peel angle or peel speed of Rincon itself was found. At Little Rincon, the next point down the same coast, a 2023 report gives 55 to 70 degrees along one ride on 6 January 2023 (4.4 to 4.8 m at the buoy, 16 to 17 s; wave 9.1 m/s, break point 11.3 m/s) and 42 to 65 degrees from satellite pictures, with rides of 270 to 580 m (docs/SOURCES.md). The 45 degrees here lie at the fast end of that; a slower peel would fit too.

Surfers tell that the wave falls to about half its height along the ride. Here it keeps its height, apart from its natural unevenness. Riding without any help by somebody who can balance, and paddled starts without Learn, were not measured.
