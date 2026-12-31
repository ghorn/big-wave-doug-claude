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

So it is the short waves that would throw him, 6 mm high and a metre long, if board and legs passed them on. The long ones hardly could. How much of the short ones a board takes away is question 2.

## Three questions, each with an answer that can be no

**1. The water (9).** Height by wave length, .3 to 20 m, along his way, on the steep face and in front of it, for the wind of each place; and its acceleration as he meets it at his speed. Against: measured slopes of the sea by wind (Cox and Munk) and spectra of short waves (Elfouhaily and others). Also: is a steep face under offshore wind smoother or rougher than the open sea, and does the chop ride along with the big wave or stand still in it? *True if* the slope for its wind is within a third of the measured one at every length that throws him.

**2. The board (9, with 13).** What a gun of 3 m passes on. A planing board does not rest on its length: at 16 m/s perhaps only the last metre is wet. Ride it at a held trim over single waves of 1 cm, lengths .3 to 10 m, 10 to 18 m/s: force up per cm, wet length. Is the water asked at places close enough, or does a short wave fall between them and come back as a long one? **Asked, and no:** the hull asks at 5 places along each rail (`GRID` in `src/ride/hull.ts`), .6 to .7 m apart, and 60 times a second (`WATER` in `src/ride/index.ts`), 29 cm of his way at Nazaré. Same starts, no thumb, Expert, time with the feet under .3 of his weight, and falls by 4 s:

| | as it is | 15 places | 16 stations | both | asked 2 times as often | 4 times | 2 times, with both |
|---|---|---|---|---|---|---|---|
| Nazaré, 24 | 18.0 %, 6 | 18.9, 6 | 18.4, 7 | 18.3, 7 | 20.0, 7 | 19.1, 7 | 19.0, 4 |
| Jaws, 16 | 12.2 %, 2 | 11.7, 2 | 13.2, 6 | 15.7, 8 | 13.1, 3 | 12.7, 3 | 13.3, 3 |
| Waimea, 24 | 4.7 %, 9 | 4.5, 9 | 4.7, 9 | 4.7, 9 | 4.5, 9 | 4.9, 9 | 5.6, 9 |

No false long waves, then: finer is not calmer, and asked twice as often a frame costs 1.5 to 1.7 times as much. More stations alone throw him more often at Jaws, 6 and 8 of 16 for 2, and not when he asks oftener: few starts, not explained. *Against*: measured planing plates in waves (Fridsma). *True if* halving the distance of the places changes the force by less than a tenth.

**3. The legs (13).** The deck moves up and down by a given amount, .5 to 10 Hz, he stands on it: how much of it reaches his hips, and the force under his feet. *Against*: measured people on shaking floors with bent knees, and skiers. Real legs let slow bumps through and take up quick ones; stroke some 40 cm. *True if* the share that gets through lies inside the spread of the measured people from 1 to 8 Hz.

**The judge (22).** The same starts, no thumb, Expert, with ONE piece made ideal at a time: water without waves under 1 m, then under 3 m, then under 10 m; a board that feels its mean over 3 m; legs that pass on a tenth. Time under .3 weights, and falls by 2 and 4 s. This says which of the three is worth mending, so it comes first.

## After it

Only what is found untrue is mended, toward what was measured, and never to make a ride easier. If water, board and legs are all true, then a gun at 16 m/s in that wind is this hard, and the page says so. Whether the help still has to fade after the rope is decided then.

Sources are named from memory here. Whoever takes a question reads the source and writes the number and the link in before using it.
