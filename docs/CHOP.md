# Chop at the giants: a plan before any number is changed

The question (31 December 2026): at Waimea, Jaws and Nazaré, Expert, he falls also without a thumb. Is the chop there true at 15 to 18 m/s, does the board average it out as a real gun does, and do his legs take the rest as real legs do? Led by 13, with 9 and 22. **Nobody changes a number before the three answers are on this page.**

## What is measured so far (13)

Expert, no thumb, up to 12 starts, .5 to 2.5 s after he stands. Chop: heights along his board's line, 8 m, less a smooth curve of third order, so waves longer than some 5 m are NOT in it. "Over 3 m": the same averaged over the length of a gun. Feet: their push on the deck in his own weights.

| | speed, m/s | chop, cm rms, half / 90 % | over 3 m, cm | its slope, degrees rms | feet, 5 % / half / 95 % | time under .3 |
|---|---|---|---|---|---|---|
| Nazaré, rope | 16.9 | 2.4 / 3.8 | .6 | 4.8 | 0 / .94 / 2.10 | 15 % |
| Jaws, rope | 18.1 | 1.8 / 2.9 | .4 | 3.0 | .02 / .99 / 2.03 | 14 % |
| Waimea, paddled | 15.0 | 1.5 / 2.5 | .4 | 3.0 | .32 / .96 / 1.56 | 5 % |
| Sunset, rope | 12.0 | 1.0 / 1.9 | .3 | 1.7 | .62 / .99 / 1.30 | 0 |
| Rincon | 11.0 | .3 / .6 | .1 | .5 | .96 / 1.04 / 1.20 | 0 |

So: the bumps are small, 2 cm. At Nazaré and Jaws they still take his feet off the board for a seventh of the time. A board that rested on 3 m of water would feel 5 mm. Known before: without chop he stays up nearly always (`RIDE.md`, "Chop"), and with help `smooth()` in `src/ride/index.ts` takes up to three quarters of the small bumps out of what the board feels. That is why Helped works there and Expert does not.

The table cannot say which of the three is to blame. By length, as a point meets the water that goes straight on at his speed, height in cm rms and how hard it throws up and down, in g rms:

| | .6 to 1.5 m | 1.5 to 3 m | 3 to 6 m | 6 to 15 m |
|---|---|---|---|---|
| Nazaré, 17.6 m/s | .6, 5.5 g | .9, 2.8 g | 1.4, 1.2 g | 3.4, .5 g |
| Jaws, 18.0 | .5, 4.3 g | .7, 2.4 g | 1.2, 1.1 g | 2.8, .5 g |
| Waimea, 14.0 | .4, 2.5 g | .6, 1.3 g | 1.1, .6 g | 2.3, .2 g |
| Sunset, 12.1 | .3, 1.2 g | .4, .6 g | .6, .3 g | 1.2, .1 g |
| Rincon, 10.6 | .1, .35 g | .1, .2 g | .3, .1 g | 1.2, .04 g |

How hard the water throws is not how hard he is thrown: the short waves throw hardest here, but taken out they change nothing (the judge, below). The board does not pass them on. What throws him is 3 to 10 m long.

## Three questions, each with an answer that can be no

**1. The water (9).** Height by wave length, .3 to 20 m, along his way, on the steep face and in front of it, for the wind of each place; and its acceleration as he meets it at his speed. Against: measured slopes of the sea by wind (Cox and Munk) and spectra of short waves (Elfouhaily and others). Also: is a steep face under offshore wind smoother or rougher than the open sea, and does the chop ride along with the big wave or stand still in it? *True if* the slope for its wind is within a third of the measured one at every length that throws him.

**Answered for the open sea (9):** buoys, swell of 4 m or more and 13 s or more, wind 6 to 9 knots, significant height in waves of 6 to 12 m, m:

| | measured (spectra) | ours, by 22 |
|---|---|---|
| 3 m buoys off California and Oregon | .21 (3013); wind off the land .20 (75) | |
| Point Reyes | .25 (1039) | |
| Nazaré | no buoy | .27 |
| Pauwela, off Jaws | .29 (233) | .18 |
| Waimea | .30 (332) | .16 |

So the chop is not too rough: Nazaré about right, 8 to 35 % above the first two rows, Jaws and Waimea rather low. In 4.6 to 6 m alone the three single buoys have .11 to .14; ours for all of 3 to 6 m .14, .11 and .10. Even in a wind of 0 to 3 knots .17 to .23 is left. Length from frequency by the law of deep water. NOT covered: the steep face itself, for which no measurement was found; the lee of a cliff; Hawaii's wind is read on land. Sources: [NDBC spectra](https://www.ndbc.noaa.gov/data/historical/swden/) of 46012, 46013, 46014, 46022, 46026, 46029, 46042 and 46050, 2012 to 2023; [CDIP](https://thredds.cdip.ucsd.edu/thredds/dodsC/cdip/archive/187p1/187p1_historic.nc) 187p1, 106p1 and 029p1.

**2. The board (9, with 13).** What a gun of 3 m passes on. A planing board does not rest on its length: at 16 m/s perhaps only the last metre is wet. Ride it at a held trim over single waves of 1 cm, lengths .3 to 10 m, 10 to 18 m/s: force up per cm, wet length. Is the water asked at places close enough, or does a short wave fall between them and come back as a long one? **Asked, and no:** the hull asks at 5 places along each rail (`GRID` in `src/ride/hull.ts`), .6 to .7 m apart, and 60 times a second (`WATER` in `src/ride/index.ts`), 29 cm of his way at Nazaré. Same starts, no thumb, Expert, time with the feet under .3 of his weight, and falls by 4 s:

| | as it is | 15 places | 16 stations | both | asked 2 times as often | 4 times | 2 times, with both |
|---|---|---|---|---|---|---|---|
| Nazaré, 24 | 18.0 %, 6 | 18.9, 6 | 18.4, 7 | 18.3, 7 | 20.0, 7 | 19.1, 7 | 19.0, 4 |
| Jaws, 16 | 12.2 %, 2 | 11.7, 2 | 13.2, 6 | 15.7, 8 | 13.1, 3 | 12.7, 3 | 13.3, 3 |
| Waimea, 24 | 4.7 %, 9 | 4.5, 9 | 4.7, 9 | 4.7, 9 | 4.5, 9 | 4.9, 9 | 5.6, 9 |

No false long waves, then: finer is not calmer, and asked twice as often a frame costs 1.5 to 1.7 times as much. More stations alone throw him more often at Jaws, 6 and 8 of 16 for 2, and not when he asks oftener: few starts, not explained. *Against*: measured planing plates in waves (Fridsma). *True if* halving the distance of the places changes the force by less than a tenth.

**A fault found (9), 31 December:** a held board got a push for every place that a bump wetted and gave nothing back where it dried. So small waves carried it: chop of 1 cm at 14 m/s up to 1.23 of the push on smooth water. With the missing half .97 to 1.05. The mend waits for the lead's word. Rides with it, no thumb, Expert, 32 from 8 waves a place, falls by 4 s and by 8 s:

| | Nazaré | Jaws | Waimea |
|---|---|---|---|
| before | 11, 15 | 5, 13 | 0, 19 |
| mended | 4, 9 | 0, 17 | 0, 16 |

A hint, no more: two versions of the mend that hardly differ were 3 falls apart at Nazaré, and by 8 s Jaws has more falls, not fewer. The board free to pitch over one clean wave 7 m long, 5.6 cm up and down, 17 m/s, 4 s, with a first version of the mend: under .3 weights 15 % of the time before, 5 % after; it never fell. So one clean wave throws nobody; at Nazaré it is the sum of several, or the face.

**Still open:** whether our board swings too far near 2.5 Hz (its deck moves 1.45 to 1.6 times the water there). Fridsma's report could not be had; [Zarnick 1978](https://www.archive.org/download/nonlinearmathema00zarn/nonlinearmathema00zarn_bw.pdf) plots his points and is not read yet.

**3. The legs (13).** The deck moves up and down by a given amount, .5 to 10 Hz, he stands on it: how much of it reaches his hips, and the force under his feet. *Against*: measured people on shaking floors with bent knees, and skiers. Real legs let slow bumps through and take up quick ones; stroke some 40 cm. *True if* the share that gets through lies inside the spread of the measured people from 1 to 8 Hz.

**The judge (22).** The same starts, no thumb, Expert, with ONE piece made ideal at a time: water without waves under 1 m, then under 3 m, then under 10 m; a board that feels its mean over 3 m; legs that pass on a tenth. Time under .3 weights, and falls by 2 and 4 s. This says which of the three is worth mending, so it comes first.

**Answered (22):** tree of this branch, 10 waves a place, 4 moments of letting go, no thumb, Expert, help 0 from .6 s, semigun, from the rope at all three. Time under .3 weights, falls by 2 / 4 s of 36 to 40:

| | Nazaré | Jaws | Waimea |
|---|---|---|---|
| as it is | 20.5 %, 13 / 14 | 6.7 % | 5.5 %, 4 / 4 |
| without waves under 1 m | 21.2, 13 / 14 | 6.7 | 5.5, 4 / 4 |
| under 3 m | 20.9, 12 / 16 | 7.3 | 5.1, 0 |
| under 5 m | 15.9, 4 / 4 | 3.2 | 3.0, 0 |
| under 7 m | 12.8, 0 | 1.8 | 0, 0 |
| under 10 m | 10.2, 2 / 2 | .8 | 0, 0 |
| no bumps at all | 0, 0 | 0 | 0, 0 |
| board feels its mean over 3 m | 13.2, 4 / 4 | 2.5 | 1.9, 0 |
| legs: a tenth of the damping | 17.1, 13 / 18 | 5.0 | 3.9, 4 / 5 |
| legs: that and a quarter of the spring | 8.0, 17 / 25 | .2, 0 / 2 | 3.3, 14 / 15 |

It is the wind chop of 3 to 10 m. The ten waves at Jaws are nearly one start.

## The legs, answered as far as sources allow (13)

*Measured people.* Force under the feet against the shaking of the floor is greatest at 5.5 Hz upright and at 2.75 Hz with bent legs, 12 people ([Matsumoto and Griffin](https://wbldb.lievers.net/10147247.html)); at about 3 Hz with 120 degrees at the knee ([Subashi and others, 2008](https://www.sciencedirect.com/science/article/abs/pii/S0022460X08002496)). Held knee bends give a damping ratio of .34 ([reflex stiffness in kneebends](https://www.sciencedirect.com/science/article/abs/pii/0021929079900563)). Read in abstracts and search results only, not in the papers: the share that reaches the hips at each frequency is still missing, so the test of question 3 is not done in full.

*His legs* (`STIFF` 1 Hz, `DAMP` .25 in `src/ride/rider.ts`), on level water that goes up and down as a whole with .1 g, semigun, 16 m/s. Hips against deck:

| Hz | .5 | 1 | 1.5 | 2 | 2.5 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|---|---|
| his, 1 Hz | 1.43 | 1.21 | .62 | .35 | .25 | .19 | .14 | .10 |
| tried: 2.75 Hz, .34 | 1.21 | 1.16 | .88 | .74 | .64 | .55 | .41 | .30 |

So his legs are NOT too stiff. They are softer than those of people who stand on a shaking floor, and pass on a quarter of a shaking of 2.5 Hz. Nearer to the measured spring the same rides get worse. Time under .3 weights, falls by 4 s:

| | as it is | 2 Hz, .3 | 2.75 Hz, .34 |
|---|---|---|---|
| Nazaré, 24 | 18.0 %, 6 | 43.3 %, 20 | 49.8 %, 19 |
| Jaws, 16 | 12.2 %, 2 | 29.6 %, 4 | 38.4 %, 13 |
| Waimea, 24 | 4.7 %, 9 | 20.6 %, 11 | 36.6 %, 17 |

With care: his reflexes were learnt with the soft legs, so part of these falls may be theirs. And people on a shaking floor stand still, while a surfer lets his legs give on purpose; no measurement of that is found yet. No reason, then, to make them softer still, and none here to make them stiffer. The open sea is as rough as ours, so what is left is the board, where one fault is found (above), and the chop on the face itself. The numbers of this section are from before that mend.

## After it

Only what is found untrue is mended, toward what was measured, and never to make a ride easier. If water, board and legs are all true, then a gun at 16 m/s in that wind is this hard, and the page says so. Whether the help still has to fade after the rope is decided then.

Sources without a link are named from memory. Whoever takes a question reads the source and writes the number and the link in before using it.
